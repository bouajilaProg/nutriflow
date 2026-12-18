<?php

declare(strict_types=1);

namespace App\Modules\FoodCatalogue;

use App\Modules\Accounts\Account;
use App\Modules\Shared\Input;
use App\Modules\Shared\InvalidPayload;
use App\Modules\Shared\SharedSection;
use App\Modules\Shared\WorkspaceStore;

final class FoodSection extends SharedSection
{
    public const UNITS = ['g', 'ml', 'pièce', 'c. à café', 'c. à soupe'];

    public function __construct(private readonly WorkspaceStore $store) {}

    public function name(): string
    {
        return 'foods';
    }

    public function initial(Account $account): array
    {
        return [];
    }

    public static function withUnitWeights(array $food): array
    {
        // Estimated weights for the bundled demonstration foods, in grams.
        $pieces = ['egg' => 50, 'pepper' => 120, 'merguez' => 50, 'pastry' => 20, 'orange' => 130];
        $densities = ['oil' => 0.91, 'cumin' => 0.42];

        return $food + [
            'gramsPerPiece' => $pieces[$food['id']] ?? null,
            'gramsPerMl' => $densities[$food['id']] ?? null,
        ];
    }

    public function present(mixed $value, Account $account): array
    {
        return array_map(self::withUnitWeights(...), $value);
    }

    public function validate(mixed $value, Account $account): array
    {
        $foods = [];
        foreach (Input::list($value) as $item) {
            $food = Input::object($item);
            $id = Input::id($food['id'] ?? null);
            if (isset($foods[$id])) {
                throw new InvalidPayload('Un aliment figure plusieurs fois.');
            }
            $record = [
                'id' => $id,
                'name' => Input::text($food['name'] ?? null, 80),
                'unit' => Input::choice($food['unit'] ?? null, self::UNITS),
                'description' => Input::text($food['description'] ?? '', 500, false),
                'allergens' => array_map(fn ($allergen) => Input::text($allergen, 40), Input::list($food['allergens'] ?? [], 30)),
            ];
            foreach (['kcal', 'protein', 'carbs', 'fat'] as $key) {
                $record[$key] = Input::decimal($food[$key] ?? null, 0, 10000);
            }
            $food = self::withUnitWeights($food);
            foreach (['gramsPerPiece', 'gramsPerMl'] as $key) {
                $record[$key] = $food[$key] === null ? null : Input::decimal($food[$key], 0.001, 10000);
            }
            $foods[$id] = $record;
        }
        foreach ($this->store->read('recipes', 0)['value'] ?? [] as $recipe) {
            foreach ($recipe['items'] as $ingredient) {
                if (!isset($foods[$ingredient['ingredient']])) {
                    throw new InvalidPayload('Cet aliment figure dans une recette.');
                }
            }
        }

        return array_values($foods);
    }
}
