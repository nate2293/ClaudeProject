<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

/** A request to be emailed once when a "coming soon" piece goes on sale. */
class LaunchAlert extends Model
{
    use MassPrunable;

    protected $fillable = ['email', 'product_id'];

    protected function casts(): array
    {
        return ['notified_at' => 'datetime'];
    }

    protected static function booted(): void
    {
        static::creating(fn (self $alert) => $alert->token ??= Str::random(64));
    }

    /** @return BelongsTo<Product, $this> */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /** @param  Builder<self>  $query */
    public function scopePending(Builder $query): void
    {
        $query->whereNull('notified_at');
    }

    /** Sent alerts are kept 30 days, and unsent ones a year. */
    public function prunable(): Builder
    {
        return static::query()
            ->where(fn (Builder $q) => $q->where('notified_at', '<', now()->subDays(30)))
            ->orWhere('created_at', '<', now()->subYear());
    }
}
