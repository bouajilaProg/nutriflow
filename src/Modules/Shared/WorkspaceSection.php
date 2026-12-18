<?php

declare(strict_types=1);

namespace App\Modules\Shared;

use App\Modules\Accounts\Account;
use Symfony\Component\DependencyInjection\Attribute\AutoconfigureTag;

#[AutoconfigureTag('nutriflow.section')]
interface WorkspaceSection
{
    public function name(): string;
    public function owner(Account $account): int;
    public function canWrite(Account $account): bool;
    public function initial(Account $account): mixed;
    public function validate(mixed $value, Account $account): mixed;
    public function present(mixed $value, Account $account): mixed;
}
