<?php

declare(strict_types=1);

namespace App\Modules\Accounts;

use Doctrine\DBAL\Connection;
use Symfony\Component\Security\Core\Exception\UnsupportedUserException;
use Symfony\Component\Security\Core\Exception\UserNotFoundException;
use Symfony\Component\Security\Core\User\UserInterface;
use Symfony\Component\Security\Core\User\UserProviderInterface;

final readonly class AccountRepository implements UserProviderInterface
{
    public function __construct(private Connection $connection) {}

    public function loadUserByIdentifier(string $identifier): Account
    {
        $row = $this->connection->fetchAssociative('SELECT id, email, name, password, administrator FROM account WHERE email = ? AND active = TRUE', [strtolower(trim($identifier))]);
        if (!$row) {
            $exception = new UserNotFoundException();
            $exception->setUserIdentifier($identifier);
            throw $exception;
        }

        return new Account((int) $row['id'], $row['email'], $row['name'], $row['password'], (bool) $row['administrator']);
    }

    public function refreshUser(UserInterface $user): Account
    {
        if (!$user instanceof Account) {
            throw new UnsupportedUserException();
        }

        return $this->loadUserByIdentifier($user->email);
    }

    public function supportsClass(string $class): bool
    {
        return $class === Account::class;
    }

    public function directory(): array
    {
        $rows = $this->connection->fetchAllAssociative('SELECT id, name, email, administrator, active, created_at FROM account ORDER BY created_at DESC, id DESC');

        return array_map(static fn (array $row): array => [
            'id' => (string) $row['id'],
            'name' => $row['name'],
            'email' => $row['email'],
            'role' => $row['administrator'] ? 'Administrateur' : 'Membre',
            'active' => (bool) $row['active'],
            'date' => $row['created_at'],
        ], $rows);
    }

    public function setActive(int $id, bool $active): bool
    {
        if (!$this->connection->fetchOne('SELECT 1 FROM account WHERE id = ?', [$id])) {
            return false;
        }
        $this->connection->update('account', ['active' => (int) $active], ['id' => $id]);

        return true;
    }

    public function changePassword(int $id, string $hash): void
    {
        $this->connection->update('account', ['password' => $hash], ['id' => $id]);
    }

    public function create(string $name, string $email, string $hash, bool $administrator = false): void
    {
        $this->connection->insert('account', [
            'name' => $name,
            'email' => strtolower(trim($email)),
            'password' => $hash,
            'administrator' => (int) $administrator,
            'created_at' => date('Y-m-d'),
        ]);
    }
}
