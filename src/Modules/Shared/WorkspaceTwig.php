<?php

declare(strict_types=1);

namespace App\Modules\Shared;

use Twig\Extension\AbstractExtension;
use Twig\TwigFunction;

final class WorkspaceTwig extends AbstractExtension
{
    public function __construct(private readonly WorkspaceSections $sections) {}

    public function getFunctions(): array
    {
        return [new TwigFunction('workspace_sections', $this->sections->snapshot(...))];
    }
}
