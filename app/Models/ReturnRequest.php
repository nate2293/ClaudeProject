<?php

namespace App\Models;

use App\Enums\ReturnStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

/** A customer's request to send items back from an order. */
class ReturnRequest extends Model
{
    protected $fillable = ['order_id', 'user_id', 'status', 'note', 'staff_note', 'received_at', 'resolved_at'];

    protected $attributes = ['status' => 'requested'];

    protected function casts(): array
    {
        return ['status' => ReturnStatus::class, 'received_at' => 'datetime', 'resolved_at' => 'datetime'];
    }

    protected static function booted(): void
    {
        static::creating(function (self $return) {
            do {
                $return->reference = 'R-'.Str::upper(Str::random(8));
            } while (static::where('reference', $return->reference)->exists());
        });
    }

    /** @return BelongsTo<Order, $this> */
    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }

    /** @return HasMany<ReturnRequestItem, $this> */
    public function items(): HasMany
    {
        return $this->hasMany(ReturnRequestItem::class);
    }
}
