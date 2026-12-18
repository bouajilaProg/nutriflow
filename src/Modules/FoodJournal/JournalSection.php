<?php

declare(strict_types=1);

namespace App\Modules\FoodJournal;

use App\Modules\Accounts\Account;
use App\Modules\MealPlanning\MealSection;
use App\Modules\Shared\Input;

final class JournalSection extends MealSection
{
    public function name(): string
    {
        return 'journal';
    }

    protected function link(array $meal, Account $account): array
    {
        if (!isset($meal['planId'])) {
            return [];
        }
        $id = Input::id($meal['planId']);
        foreach ($this->store->read('plan', $account->id)['value'] ?? [] as $plan) {
            if ($id === $plan['id'] && $meal['date'] === $plan['date'] && $meal['recipe'] === $plan['recipe'] && $meal['slot'] === $plan['slot']) {
                return ['planId' => $id];
            }
        }

        return [];
    }
}
