<?php

namespace App\Enums;

enum ReturnReason: string
{
    case TooSmall = 'too_small';
    case TooBig = 'too_big';
    case NotAsDescribed = 'not_as_described';
    case ChangedMind = 'changed_mind';
    case Faulty = 'faulty';
    case WrongItem = 'wrong_item';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::TooSmall => 'Too small',
            self::TooBig => 'Too big',
            self::NotAsDescribed => 'Not as described',
            self::ChangedMind => 'Changed my mind',
            self::Faulty => 'Faulty or damaged',
            self::WrongItem => 'Wrong item sent',
            self::Other => 'Something else',
        };
    }

    /** @return list<array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(fn (self $reason) => ['value' => $reason->value, 'label' => $reason->label()], self::cases());
    }
}
