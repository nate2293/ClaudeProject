<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Search\ProductSearch;
use App\Support\Media;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

/**
 * Live suggestions for the header search: the best few products for what's
 * been typed so far, matched the same way as the shop's search results.
 */
class SearchSuggestionController extends Controller
{
    /** Fewer characters than this match too much to be useful. */
    public const MIN_LENGTH = 2;

    public const LIMIT = 6;

    public function __invoke(Request $request, ProductSearch $search): JsonResponse
    {
        $term = Str::limit(trim((string) $request->query('q', '')), 100, '');

        if (mb_strlen($term) < self::MIN_LENGTH) {
            return response()->json(['products' => [], 'total' => 0]);
        }

        $query = Product::active();
        $ranked = $search->constrain($query, $term);
        $total = (clone $query)->count();

        $this->order($query, $term, $ranked);

        $products = $query->limit(self::LIMIT)->get(['id', 'slug', 'name', 'type', 'price', 'compare_at_price', 'image', 'swatch', 'colours']);

        return response()->json([
            'products' => $products->map(fn (Product $product) => [
                'id' => $product->id,
                'name' => $product->name,
                'type' => $product->type,
                'price' => $product->price,
                'compareAtPrice' => $product->compare_at_price,
                'image' => Media::url($product->image),
                'swatch' => $product->colours[0]['hex'] ?? $product->swatch,
                'href' => route('products.show', $product),
            ]),
            'total' => $total,
        ]);
    }

    /**
     * The search engine's order when it ranks; otherwise names that start with
     * the term, then names with a word that does ("lin" finds Linen before
     * Wellington), then names containing it anywhere, then matches only in the
     * type or description, newest first within each.
     *
     * @param  Builder<Product>  $query
     * @param  list<int>|null  $ranked
     */
    private function order(Builder $query, string $term, ?array $ranked): void
    {
        if ($ranked) {
            $cases = collect($ranked)->map(fn (int $id, int $i) => "when {$id} then {$i}")->implode(' ');
            $query->orderByRaw('case '.$query->getQuery()->getGrammar()->wrap('id')." {$cases} end");

            return;
        }

        $name = 'lower('.$query->getQuery()->getGrammar()->wrap('name').')';
        $escaped = str_replace(['!', '%', '_'], ['!!', '!%', '!_'], mb_strtolower($term));
        $query->orderByRaw(
            "case when {$name} like ? escape '!' then 0 when {$name} like ? escape '!' then 1 when {$name} like ? escape '!' then 2 else 3 end",
            [$escaped.'%', '% '.$escaped.'%', '%'.$escaped.'%'],
        )
            ->latest('id');
    }
}
