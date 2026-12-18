<?php

declare(strict_types=1);

namespace App\Modules\Recipes;

use App\Modules\Accounts\Account;
use App\Modules\FoodCatalogue\FoodSection;
use App\Modules\Nutrition\RecipeNutrition;
use App\Modules\Shared\Input;
use App\Modules\Shared\InvalidPayload;
use App\Modules\Shared\SharedSection;
use App\Modules\Shared\WorkspaceStore;
use Doctrine\DBAL\Connection;

final class RecipeSection extends SharedSection
{
    public function __construct(private readonly WorkspaceStore $store, private readonly Connection $connection) {}

    public function name(): string
    {
        return 'recipes';
    }

    public function initial(Account $account): array
    {
        return [];
    }

    public function present(mixed $value, Account $account): array
    {
        $foods = array_column(array_map(FoodSection::withUnitWeights(...), $this->store->read('foods', 0)['value'] ?? []), null, 'id');
        $value = array_map(static fn (array $recipe): array => array_replace($recipe, RecipeNutrition::perPortion($recipe, $foods)), $value);
        if ($account->administrator) {
            return $value;
        }

        $retained = [];
        foreach (['plan', 'journal'] as $section) {
            foreach ($this->store->read($section, $account->id)['value'] ?? [] as $meal) {
                $retained[$meal['recipe']] = true;
            }
        }

        return array_values(array_filter($value, fn (array $recipe): bool => $recipe['published'] || isset($retained[$recipe['id']])));
    }

    public function validate(mixed $value, Account $account): array
    {
        $foods = array_column($this->store->read('foods', 0)['value'] ?? [], 'id', 'id');
        $recipes = [];
        foreach (Input::list($value, 300) as $item) {
            $recipe = Input::object($item);
            $id = Input::id($recipe['id'] ?? null);
            if (isset($recipes[$id])) {
                throw new InvalidPayload('Une recette figure plusieurs fois.');
            }
            $items = array_map(function ($item) use ($foods): array {
                $item = Input::object($item);
                $food = Input::id($item['ingredient'] ?? null);
                if (!isset($foods[$food])) {
                    throw new InvalidPayload('Aliment inconnu.');
                }

                return [
                    'ingredient' => $food,
                    'qty' => Input::decimal($item['qty'] ?? null, 0.1, 10000),
                    'unit' => Input::choice($item['unit'] ?? null, FoodSection::UNITS),
                ];
            }, Input::list($recipe['items'] ?? [], 100));
            $steps = array_map(fn ($step) => Input::text($step, 400), Input::list($recipe['steps'] ?? [], 100));
            if (!$items || !$steps) {
                throw new InvalidPayload('Ajoutez des ingrédients et au moins une instruction.');
            }
            $record = [
                'id' => $id,
                'name' => Input::text($recipe['name'] ?? null, 100),
                'description' => Input::text($recipe['description'] ?? null, 500),
                'category' => Input::choice($recipe['category'] ?? null, ['Plat principal', 'Entrée', 'Accompagnement', 'Petit-déjeuner']),
                'prep' => Input::decimal($recipe['prep'] ?? null, 0, 600),
                'cook' => Input::decimal($recipe['cook'] ?? null, 0, 600),
                'servings' => Input::decimal($recipe['servings'] ?? null, 1, 100),
                'published' => Input::flag($recipe['published'] ?? null),
                'image' => $this->image($recipe['image'] ?? ''),
                'items' => $items,
                'steps' => $steps,
            ];
            $recipes[$id] = $record;
        }

        foreach ($this->store->read('recipes', 0)['value'] ?? [] as $old) {
            if (!isset($recipes[$old['id']]) && $this->connection->fetchOne(
                "SELECT 1 FROM workspace_section WHERE section IN ('plan', 'journal') AND JSON_CONTAINS(payload, JSON_OBJECT('recipe', ?)) LIMIT 1",
                [$old['id']],
            )) {
                throw new InvalidPayload('Cette recette figure dans un planning ou un journal.');
            }
        }

        return array_values($recipes);
    }

    private function image(mixed $value): string
    {
        if ($value === '' || is_string($value) && preg_match('/\A[a-z0-9-]+\.webp\z/', $value)) {
            return $value;
        }
        if (!is_string($value) || strlen($value) > 5_600_000
            || !preg_match('~\Adata:(image/(?:jpeg|png|webp|gif));base64,~', $value, $match)) {
            throw new InvalidPayload('Image invalide. Utilisez JPEG, PNG, WebP ou GIF, dans la limite de 4 Mo.');
        }
        $bytes = base64_decode(substr($value, strlen($match[0])), true);
        if (!$bytes || (new \finfo(FILEINFO_MIME_TYPE))->buffer($bytes) !== $match[1]) {
            throw new InvalidPayload('Image invalide.');
        }

        return $value;
    }
}
