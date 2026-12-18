<?php

declare(strict_types=1);

namespace App\Modules\Accounts;

use App\Modules\Shared\Input;
use App\Modules\Shared\PersonalSection;

final class ProfileSection extends PersonalSection
{
    public function name(): string
    {
        return 'profile';
    }

    public function initial(Account $account): array
    {
        return ['name' => $account->name, 'email' => $account->email, 'city' => '', 'diet' => 'Omnivore', 'allergens' => []];
    }

    public function validate(mixed $value, Account $account): array
    {
        $profile = Input::object($value);

        return [
            'name' => Input::text($profile['name'] ?? null, 80),
            'email' => $account->email,
            'city' => Input::text($profile['city'] ?? '', 80, false),
            'diet' => Input::choice($profile['diet'] ?? null, ['Omnivore', 'Végétarien', 'Végétalien', 'Pescétarien']),
            'allergens' => array_map(fn ($allergen) => Input::text($allergen, 40), Input::list($profile['allergens'] ?? [], 30)),
        ];
    }
}
