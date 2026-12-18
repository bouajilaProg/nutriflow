<?php

declare(strict_types=1);

namespace App\Modules\Accounts;

use App\Modules\Shared\InvalidPayload;
use App\Modules\Shared\PersonalSection;

final class DirectorySection extends PersonalSection
{
    public function __construct(private readonly AccountRepository $accounts) {}

    public function name(): string
    {
        return 'users';
    }

    public function canWrite(Account $account): bool
    {
        return false;
    }

    public function initial(Account $account): array
    {
        return [];
    }

    public function present(mixed $value, Account $account): array
    {
        return $account->administrator ? $this->accounts->directory() : [];
    }

    public function validate(mixed $value, Account $account): never
    {
        throw new InvalidPayload('Section en lecture seule.');
    }
}
