<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Ratings\Ratings;
use App\Shop\RecentlyViewed;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    private const RELATED_COUNT = 4;

    /** How long a product's related-product picks are cached. */
    private const RELATED_CACHE_SECONDS = 3600;

    /** Cache key for a product's related-product picks. */
    public static function relatedCacheKey(int $productId): string
    {
        return "products.{$productId}.related";
    }

    /** Drop every product's cached related picks, e.g. after products are added or removed in bulk. */
    public static function forgetRelatedCaches(): void
    {
        Product::query()->pluck('id')->each(fn (int $id) => Cache::forget(self::relatedCacheKey($id)));
    }

    public function show(Product $product, Ratings $ratings, RecentlyViewed $recentlyViewed): Response
    {
        abort_unless($product->isAvailable(), 404);

        // Read before adding this one, so the row shows where they've been, not where they are.
        $viewedBefore = $recentlyViewed->products(except: [$product->id]);
        $recentlyViewed->add($product);

        $product->load('category', 'stockLevels');

        return Inertia::render('products/show', [
            'product' => new ProductResource($product),
            'related' => ProductResource::collection($this->related($product)),
            'rating' => $ratings->summary($product),
            'reviews' => $ratings->reviews($product),
            'recentlyViewed' => ProductResource::collection($viewedBefore),
        ]);
    }

    /**
     * Other products from the same category: the same type first (more jumpers
     * for a jumper), then featured, then newest. The IDs are cached per product,
     * but the products are loaded fresh, so price changes show at once and a
     * deactivated product drops out straight away.
     *
     * @return Collection<int, Product>
     */
    private function related(Product $product): Collection
    {
        $ids = Cache::remember(self::relatedCacheKey($product->id), self::RELATED_CACHE_SECONDS, fn () => Product::active()
            ->whereBelongsTo($product->category)
            ->whereKeyNot($product->id)
            ->orderByRaw('case when type = ? then 0 else 1 end', [$product->type])
            ->orderByDesc('is_featured')
            ->orderByDesc('id')
            ->limit(self::RELATED_COUNT)
            ->pluck('id')
            ->all());

        return Product::active()
            ->whereKey($ids)
            ->with('category', 'stockLevels')
            ->withStockStatus()
            ->withRatingSummary()
            ->get()
            ->sortBy(fn (Product $related) => array_search($related->id, $ids, true))
            ->values();
    }
}
