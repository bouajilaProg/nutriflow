<?php

declare(strict_types=1);

namespace App\Modules\Shared;

use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;

final readonly class WorkspaceStore
{
    public function __construct(private Connection $connection) {}

    public function read(string $section, int $owner): ?array
    {
        $row = $this->connection->fetchAssociative(
            'SELECT payload, revision FROM workspace_section WHERE owner_id = ? AND section = ?',
            [$owner, $section],
        );

        return $row ? ['value' => json_decode($row['payload'], true, flags: JSON_THROW_ON_ERROR), 'revision' => (int) $row['revision']] : null;
    }

    public function write(string $section, int $owner, mixed $value, int $revision): bool
    {
        $payload = json_encode($value, JSON_THROW_ON_ERROR);
        if ($revision === 0) {
            try {
                $this->connection->insert('workspace_section', [
                    'owner_id' => $owner, 'section' => $section, 'payload' => $payload, 'revision' => 1,
                ]);

                return true;
            } catch (UniqueConstraintViolationException) {
                return false;
            }
        }

        return 1 === $this->connection->executeStatement(
            'UPDATE workspace_section SET payload = ?, revision = revision + 1 WHERE owner_id = ? AND section = ? AND revision = ?',
            [$payload, $owner, $section, $revision],
        );
    }
}
