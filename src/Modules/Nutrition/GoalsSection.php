<?php

declare(strict_types=1);

namespace App\Modules\Nutrition;

use App\Modules\Accounts\Account;
use App\Modules\Shared\Input;
use App\Modules\Shared\PersonalSection;

final class GoalsSection extends PersonalSection
{
    public function name(): string
    {
        return 'goals';
    }

    public function initial(Account $account): array
    {
        return ['weight' => 68, 'height' => 168, 'age' => 27, 'activity' => 'Modérément actif', 'objective' => 'Maintenir mon poids'] + self::targets('Maintenir mon poids');
    }

    public static function targets(string $objective): array
    {
        return match ($objective) {
            'Perdre du poids' => ['kcal' => 1750, 'protein' => 105, 'carbs' => 195, 'fat' => 63],
            'Prendre du poids' => ['kcal' => 2300, 'protein' => 125, 'carbs' => 250, 'fat' => 75],
            'Maintenir mon poids' => ['kcal' => 2000, 'protein' => 110, 'carbs' => 235, 'fat' => 69],
        };
    }

    public function validate(mixed $value, Account $account): array
    {
        $goals = Input::object($value);
        $result = [
            'weight' => Input::decimal($goals['weight'] ?? null, 25, 400),
            'height' => Input::decimal($goals['height'] ?? null, 80, 260),
            'age' => Input::decimal($goals['age'] ?? null, 18, 120),
            'activity' => Input::choice($goals['activity'] ?? null, ['Sédentaire', 'Peu actif', 'Modérément actif', 'Très actif']),
            'objective' => Input::choice($goals['objective'] ?? null, ['Perdre du poids', 'Maintenir mon poids', 'Prendre du poids']),
        ];
        foreach (['kcal', 'protein', 'carbs', 'fat'] as $key) {
            $result[$key] = Input::decimal($goals[$key] ?? null, 1, 10000);
        }

        return $result;
    }
}
