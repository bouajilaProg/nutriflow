<?php

declare(strict_types=1);

namespace App\Modules\MealPlanning;

final class PlanSection extends MealSection
{
    public function name(): string
    {
        return 'plan';
    }
}
