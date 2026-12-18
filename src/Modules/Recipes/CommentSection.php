<?php

declare(strict_types=1);

namespace App\Modules\Recipes;

use App\Modules\Accounts\Account;
use App\Modules\Shared\Input;
use App\Modules\Shared\InvalidPayload;
use App\Modules\Shared\PersonalSection;
use App\Modules\Shared\WorkspaceStore;
use Doctrine\DBAL\Connection;

final class CommentSection extends PersonalSection
{
    public function __construct(private readonly Connection $connection, private readonly WorkspaceStore $store) {}

    public function name(): string
    {
        return 'comments';
    }

    public function initial(Account $account): array
    {
        return [];
    }

    public function present(mixed $value, Account $account): object
    {
        $comments = [];
        $rows = $this->connection->fetchAllAssociative(
            "SELECT w.owner_id, w.payload, a.name FROM workspace_section w JOIN account a ON a.id = w.owner_id
             WHERE w.section = 'comments' AND a.active = TRUE ORDER BY a.id",
        );
        foreach ($rows as $row) {
            $groups = json_decode($row['payload'], true, flags: JSON_THROW_ON_ERROR);
            foreach ($groups as $recipe => $items) {
                foreach ($items as $item) {
                    $comments[$recipe][] = $item + ['name' => $row['name'], 'own' => (int) $row['owner_id'] === $account->id];
                }
            }
        }

        return (object) $comments;
    }

    public function validate(mixed $value, Account $account): array
    {
        $result = [];
        $recipes = array_column($this->store->read('recipes', 0)['value'] ?? [], 'published', 'id');
        $existing = $this->store->read('comments', $account->id)['value'] ?? [];
        foreach (Input::object($value) as $recipeId => $comments) {
            $recipe = Input::id((string) $recipeId);
            if (!isset($recipes[$recipe])) {
                continue;
            }
            if (!$recipes[$recipe]) {
                $result[$recipe] = $existing[$recipe] ?? [];
                continue;
            }
            foreach (Input::list($comments) as $comment) {
                $comment = Input::object($comment);
                if (($comment['own'] ?? false) !== true) {
                    continue;
                }
                $rating = Input::decimal($comment['rating'] ?? null, 1, 5);
                if (floor(2 * $rating) !== 2 * $rating) {
                    throw new InvalidPayload('Choisissez une note par demi-étoile.');
                }
                $id = Input::id($comment['id'] ?? null);
                $result[$recipe][$id] = ['id' => $id, 'rating' => $rating, 'text' => Input::text($comment['text'] ?? null, 500)];
            }
            if (isset($result[$recipe])) {
                $result[$recipe] = array_values($result[$recipe]);
            }
        }

        return $result;
    }
}
