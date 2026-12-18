<?php

declare(strict_types=1);

namespace App\Modules\Shopping;

use App\Modules\Accounts\Account;
use App\Modules\FoodCatalogue\FoodSection;
use App\Modules\Shared\Input;
use App\Modules\Shared\PersonalSection;
use App\Modules\Shared\WorkspaceStore;

final class ShoppingSection extends PersonalSection
{
    public function __construct(private readonly WorkspaceStore $store) {}

    public function name(): string
    {
        return 'lists';
    }

    public function initial(Account $account): array
    {
        return [];
    }

    public function validate(mixed $value, Account $account): array
    {
        $lists = [];
        foreach (Input::list($value, 3660) as $item) {
            $list = Input::object($item);
            $day = Input::date($list['day'] ?? null);
            $items = [];
            foreach (Input::list($list['items'] ?? []) as $raw) {
                $line = Input::object($raw);
                $id = Input::id($line['id'] ?? null);
                $items[$id] = [
                    'id' => $id,
                    'name' => Input::text($line['name'] ?? null, 80),
                    'unit' => Input::choice($line['unit'] ?? null, FoodSection::UNITS),
                    'done' => Input::flag($line['done'] ?? false),
                ];
            }
            $lists[$day] = $this->day($day) + ['items' => array_values($items)];
        }

        return array_values($lists);
    }

    public function present(mixed $value, Account $account): array
    {
        $days = array_column($value, null, 'day');
        $foods = array_column($this->store->read('foods', 0)['value'] ?? [], 'name', 'id');
        $recipes = array_column($this->store->read('recipes', 0)['value'] ?? [], null, 'id');
        $planned = [];
        foreach ($this->store->read('plan', $account->id)['value'] ?? [] as $meal) {
            $recipe = $recipes[$meal['recipe']] ?? null;
            if (!$recipe) {
                continue;
            }
            $date = $meal['date'];
            $days[$date] ??= $this->day($date) + ['items' => []];
            foreach ($recipe['items'] as $ingredient) {
                $name = $foods[$ingredient['ingredient']] ?? null;
                if (!$name) {
                    continue;
                }
                $unit = $ingredient['unit'];
                $key = $this->key($name, $unit);
                $planned[$date][$key] ??= ['name' => $name, 'unit' => $unit, 'qty' => 0];
                $planned[$date][$key]['qty'] += $ingredient['qty'] * $meal['portions'] / $recipe['servings'];
            }
        }

        foreach ($days as $date => &$list) {
            $remaining = $planned[$date] ?? [];
            $items = [];
            foreach ($list['items'] as $line) {
                $key = $this->key($line['name'], $line['unit']);
                if (!isset($remaining[$key])) {
                    continue;
                }
                $items[] = $remaining[$key] + ['id' => $line['id'], 'done' => $line['done']];
                unset($remaining[$key]);
            }
            unset($list['excluded']);
            uasort($remaining, fn (array $a, array $b): int => strnatcasecmp($a['name'], $b['name']));
            foreach ($remaining as $key => $line) {
                $items[] = $line + ['id' => substr(hash('sha256', $date.'/'.$key), 0, 32), 'done' => false];
            }
            $list['items'] = $items;
        }
        unset($list);

        return array_values($days);
    }

    private function day(string $date): array
    {
        $week = (new \DateTimeImmutable($date))->modify('monday this week')->format('Y-m-d');

        return ['id' => 'jour-'.$date, 'name' => 'Courses du '.(new \DateTimeImmutable($date))->format('d/m/Y'), 'day' => $date, 'date' => $date, 'week' => $week];
    }

    private function key(string $name, string $unit): string
    {
        return mb_strtolower(preg_replace('/\s+/u', ' ', trim($name))).'/'.$unit;
    }
}
