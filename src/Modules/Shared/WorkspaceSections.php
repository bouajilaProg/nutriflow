<?php

declare(strict_types=1);

namespace App\Modules\Shared;

use App\Modules\Accounts\Account;
use Symfony\Component\DependencyInjection\Attribute\AutowireIterator;

final readonly class WorkspaceSections
{
    public function __construct(
        private WorkspaceStore $store,
        #[AutowireIterator('nutriflow.section')] private iterable $sections,
    ) {}

    public function snapshot(Account $account): array
    {
        $data = [];
        foreach ($this->sections as $section) {
            $name = $section->name();
            $record = $this->store->read($name, $section->owner($account));
            $data[$name] = [
                'value' => $section->present($record ? $record['value'] : $section->initial($account), $account),
                'revision' => $record['revision'] ?? 0,
                'writable' => $section->canWrite($account),
            ];
        }

        return $data;
    }

    public function find(string $name): ?WorkspaceSection
    {
        foreach ($this->sections as $section) {
            if ($section->name() === $name) {
                return $section;
            }
        }

        return null;
    }
}
