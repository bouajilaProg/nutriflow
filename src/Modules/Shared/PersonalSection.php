<?php

declare(strict_types=1);

namespace App\Modules\Shared;

use App\Modules\Accounts\Account;

abstract class PersonalSection implements WorkspaceSection
{
    public function owner(Account $account): int
    {
        return $account->id;
    }

    public function canWrite(Account $account): bool
    {
        return true;
    }

    public function present(mixed $value, Account $account): mixed
    {
        return $value;
    }
}
