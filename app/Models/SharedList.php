<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/**
 * A copy of someone's saved items at the moment they shared them, opened by
 * anyone with the link. It holds product ids and a first name, nothing else.
 */
class SharedList extends Model
{
    use MassPrunable;

    /** Links stop working this long after they were made. */
    public const KEEP_DAYS = 180;

    protected $fillable = ['product_ids', 'from_name'];

    protected function casts(): array
    {
        return ['product_ids' => 'array'];
    }

    protected static function booted(): void
    {
        static::creating(fn (self $list) => $list->token ??= Str::random(32));
    }

    public function getRouteKeyName(): string
    {
        return 'token';
    }

    /**
     * The pieces still on sale, in the order they were shared.
     *
     * @return Collection<int, Product>
     */
    public function products(): Collection
    {
        $ids = array_map('intval', $this->product_ids ?? []);

        return Product::active()
            ->whereKey($ids)
            ->with('category', 'stockLevels')
            ->withStockStatus()
            ->withRatingSummary()
            ->get()
            ->sortBy(fn (Product $product) => array_search($product->id, $ids, true))
            ->values();
    }

    public function prunable(): Builder
    {
        return static::where('created_at', '<', now()->subDays(self::KEEP_DAYS));
    }
}
