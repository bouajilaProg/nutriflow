<?php

declare(strict_types=1);

namespace App\Modules\Shared;

final class Input
{
    public static function object(mixed $value): array
    {
        if (!is_array($value)) {
            throw new InvalidPayload('Objet attendu.');
        }

        return $value;
    }

    public static function list(mixed $value, int $limit = 500): array
    {
        if (!is_array($value) || !array_is_list($value) || count($value) > $limit) {
            throw new InvalidPayload('Liste invalide.');
        }

        return $value;
    }

    public static function text(mixed $value, int $max, bool $required = true): string
    {
        if (!is_string($value) || mb_strlen($value) > $max || ($required && trim($value) === '')) {
            throw new InvalidPayload('Texte invalide.');
        }

        return trim($value);
    }

    public static function id(mixed $value): string
    {
        if (!is_string($value) || !preg_match('/\A[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}\z/', $value) || $value === 'constructor') {
            throw new InvalidPayload('Identifiant invalide.');
        }

        return $value;
    }

    public static function decimal(mixed $value, float $min, float $max): float
    {
        if ((!is_int($value) && !is_float($value)) || !is_finite((float) $value) || $value < $min || $value > $max) {
            throw new InvalidPayload('Valeur numérique invalide.');
        }

        return (float) $value;
    }

    public static function choice(mixed $value, array $choices): string
    {
        if (!in_array($value, $choices, true)) {
            throw new InvalidPayload('Choix invalide.');
        }

        return $value;
    }

    public static function date(mixed $value): string
    {
        if (!is_string($value) || !preg_match('/\A(\d{4})-(\d{2})-(\d{2})\z/', $value, $parts)
            || !checkdate((int) $parts[2], (int) $parts[3], (int) $parts[1])) {
            throw new InvalidPayload('Date invalide.');
        }

        return $value;
    }

    public static function flag(mixed $value): bool
    {
        if (!is_bool($value)) {
            throw new InvalidPayload('Valeur booléenne attendue.');
        }

        return $value;
    }
}
