<?php

declare(strict_types=1);

namespace App\Modules\MealPlanning;

use App\Modules\Accounts\Account;
use App\Modules\Shared\Input;
use App\Modules\Shared\InvalidPayload;
use App\Modules\Shared\PersonalSection;
use App\Modules\Shared\WorkspaceStore;

abstract class MealSection extends PersonalSection
{
    public function __construct(protected readonly WorkspaceStore $store) {}

    public function initial(Account $account): array
    {
        return [];
    }

    public function validate(mixed $value, Account $account): array
    {
        $recipes = array_column($this->store->read('recipes', 0)['value'] ?? [], 'published', 'id');
        $oldMeals = array_column($this->store->read($this->name(), $account->id)['value'] ?? [], 'recipe', 'id');
        $result = [];
        foreach (Input::list($value, 5000) as $item) {
            $meal = Input::object($item);
            $id = Input::id($meal['id'] ?? null);
            $recipe = Input::id($meal['recipe'] ?? null);
            if (isset($result[$id]) || !isset($recipes[$recipe])) {
                throw new InvalidPayload('Repas ou recette indisponible.');
            }
            $portions = Input::decimal($meal['portions'] ?? null, 0.5, 100);
            if (floor($portions * 2) !== $portions * 2) {
                throw new InvalidPayload('Les portions sont choisies par demi-portion.');
            }
            $normalized = [
                'id' => $id,
                'date' => Input::date($meal['date'] ?? null),
                'slot' => Input::choice($meal['slot'] ?? null, ['Petit-déjeuner', 'Déjeuner', 'Dîner', 'Collation']),
                'recipe' => $recipe,
                'portions' => $portions,
            ];
            $link = $this->link($normalized + $meal, $account);
            if (!$recipes[$recipe] && ($oldMeals[$id] ?? null) !== $recipe && !isset($link['planId'])) {
                throw new InvalidPayload('Repas ou recette indisponible.');
            }
            $result[$id] = $normalized + $link;
        }

        return array_values($result);
    }

    protected function link(array $meal, Account $account): array
    {
        return [];
    }
}
