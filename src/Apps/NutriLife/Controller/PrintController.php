<?php

declare(strict_types=1);

namespace App\Apps\NutriLife\Controller;

use App\Modules\Accounts\Account;
use App\Modules\Shared\Input;
use App\Modules\Shared\InvalidPayload;
use App\Modules\Shared\WorkspaceSections;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

final class PrintController extends AbstractController
{
    #[Route('/impression/{screen}.html', name: 'nutriflow_print', requirements: ['screen' => 'planning|journal|courses'], methods: ['GET'])]
    public function __invoke(string $screen, Request $request, #[CurrentUser] Account $account, WorkspaceSections $sections): Response
    {
        $data = $sections->snapshot($account);
        $date = $this->date($request->query->getString('date'));
        $week = (new \DateTimeImmutable($this->date($request->query->getString('week'), $date)))->modify('monday this week');
        $period = $date;
        $titles = ['planning' => 'Planning des repas', 'journal' => 'Journal alimentaire', 'courses' => 'Liste de courses'];

        if ($screen === 'courses') {
            $id = $request->query->getString('id');
            if (str_starts_with($id, 'jour-')) {
                $period = $this->date(substr($id, 5), $date);
            }
            $lists = array_column($data['lists']['value'] ?? [], 'items', 'day');
            $rows = array_map(static fn (array $item): array => [
                $item['done'] ? '✓' : '—', $item['name'], round($item['qty'], 2).' '.$item['unit'],
            ], $lists[$period] ?? []);
            $columns = ['Acheté', 'Article', 'Quantité'];
        } else {
            $recipes = array_column($data['recipes']['value'] ?? [], null, 'id');
            $columns = ['Date', 'Repas', 'Recette', 'Portions', 'Calories', 'Protéines', 'Glucides', 'Lipides'];
            $rows = [];
            $meals = $data[$screen === 'planning' ? 'plan' : 'journal']['value'] ?? [];
            $weekEnd = $week->modify('+6 days')->format('Y-m-d');
            if ($screen === 'planning') {
                $period = $week->format('d/m/Y').' – '.$week->modify('+6 days')->format('d/m/Y');
            }
            usort($meals, static fn (array $a, array $b): int => $a['date'] <=> $b['date']);
            foreach ($meals as $meal) {
                $day = $meal['date'];
                $recipe = $recipes[$meal['recipe']] ?? null;
                $included = $screen === 'planning' ? $day >= $week->format('Y-m-d') && $day <= $weekEnd : $day === $date;
                if (!$recipe || !$included) {
                    continue;
                }
                $portions = $meal['portions'];
                $rows[] = [
                    (new \DateTimeImmutable($day))->format('d/m/Y'), $meal['slot'], $recipe['name'], $portions,
                    $this->nutrient($recipe['kcal'], $portions, 'kcal'),
                    $this->nutrient($recipe['protein'], $portions, 'g'),
                    $this->nutrient($recipe['carbs'], $portions, 'g'),
                    $this->nutrient($recipe['fat'], $portions, 'g'),
                ];
            }
        }

        return $this->render('apps/nutrilife/print.html.twig', [
            'title' => $titles[$screen], 'period' => $period, 'columns' => $columns, 'rows' => $rows,
            'back' => $this->generateUrl('nutrilife', ['screen' => $screen, 'date' => $screen === 'courses' ? $period : $date] + ($screen === 'planning' ? ['week' => $week->format('Y-m-d')] : [])),
        ]);
    }

    private function nutrient(?float $value, float $portions, string $unit): string
    {
        return $value === null ? '—' : round($value * $portions, $unit === 'kcal' ? 0 : 1).' '.$unit;
    }

    private function date(string $value, ?string $fallback = null): string
    {
        try {
            return Input::date($value);
        } catch (InvalidPayload) {
            return $fallback ?? date('Y-m-d');
        }
    }
}
