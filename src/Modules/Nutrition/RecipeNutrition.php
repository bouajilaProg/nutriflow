<?php

declare(strict_types=1);

namespace App\Modules\Nutrition;

final class RecipeNutrition
{
    public const KEYS = ['kcal', 'protein', 'carbs', 'fat'];

    public static function perPortion(array $recipe, array $foods): array
    {
        $totals = array_fill_keys(self::KEYS, 0.0);
        foreach ($recipe['items'] as $item) {
            $food = $foods[$item['ingredient']] ?? null;
            $grams = $food ? self::unitWeight($food, $item['unit']) : null;
            if ($grams === null) {
                return array_fill_keys(self::KEYS, null);
            }
            $factor = $item['qty'] * $grams / (100 * $recipe['servings']);
            foreach ($totals as $key => &$total) {
                $total += $food[$key] * $factor;
            }
            unset($total);
        }

        return $totals;
    }

    private static function unitWeight(array $food, string $unit): ?float
    {
        $density = $food['gramsPerMl'] ?? null;

        return match ($unit) {
            'g' => 1.0,
            'pièce' => $food['gramsPerPiece'] ?? null,
            'ml' => $density,
            'c. à café' => $density !== null ? 5 * $density : null,
            'c. à soupe' => $density !== null ? 15 * $density : null,
            default => null,
        };
    }
}
