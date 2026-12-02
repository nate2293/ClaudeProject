<?php

namespace App\Enums;

/** Where a return is: requested by the customer, then handled by staff (shop:return). */
enum ReturnStatus: string
{
    case Requested = 'requested';
    case Received = 'received';
    case Refunded = 'refunded';
    case Rejected = 'rejected';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Requested => 'Waiting for your parcel',
            self::Received => 'Received, being checked',
            self::Refunded => 'Refunded',
            self::Rejected => 'Not accepted',
            self::Cancelled => 'Cancelled',
        };
    }

    /** Whether its items still count as on their way back (so can't be returned twice). */
    public function holdsItems(): bool
    {
        return ! in_array($this, [self::Rejected, self::Cancelled], true);
    }
}
