<?php

namespace App\Shop;

use App\Models\Product;
use Illuminate\Contracts\Session\Session;
use Illuminate\Database\Eloquent\Collection;

/**
 * The pieces a shopper has looked at lately, newest first, kept in their
 * session (so guests have it too, and nothing is stored about them).
 */
class RecentlyViewed
{
    private const SESSION_KEY = 'recently_viewed';

    /** Most pieces remembered. */
    public const LIMIT = 12;

    public function __construct(private readonly Session $session) {}

    public function add(Product $product): void
    {
        $ids = array_values(array_diff($this->ids(), [$product->id]));
        array_unshift($ids, $product->id);
        $this->session->put(self::SESSION_KEY, array_slice($ids, 0, self::LIMIT));
    }

    /** @return list<int> */
    public function ids(): array
    {
        return array_map('intval', (array) $this->session->get(self::SESSION_KEY, []));
    }

    /**
     * The pieces still on sale, in the order they were viewed, leaving out
     * those given (e.g. the one being looked at now).
     *
     * @param  list<int>  $except
     * @return Collection<int, Product>
     */
    public function products(array $except = []): Collection
    {
        $ids = array_values(array_diff($this->ids(), $except));
        if ($ids === []) {
            return new Collection;
        }

        return Product::active()
            ->whereKey($ids)
            ->with('category', 'stockLevels')
            ->withStockStatus()
            ->withRatingSummary()
            ->get()
            ->sortBy(fn (Product $product) => array_search($product->id, $ids, true))
            ->values();
    }
}
