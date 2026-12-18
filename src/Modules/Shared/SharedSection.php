<?php

declare(strict_types=1);

namespace App\Modules\Shared;

use App\Modules\Accounts\Account;

abstract class SharedSection extends PersonalSection
{
    public function owner(Account $account): int
    {
        return 0;
    }

    public function canWrite(Account $account): bool
    {
        return $account->administrator;
    }
}
