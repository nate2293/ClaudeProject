<?php

namespace App\Queries;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductRating;
use App\Models\StockLevel;
use App\Search\ProductSearch;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * Builds the filtered, sorted product listing used by the shop pages.
 */
class CatalogueQuery
{
    private readonly ProductSearch $search;

    /** @var list<int>|null Search results in relevance order, when the engine ranks them. */
    private ?array $ranked = null;

    public function __construct(
        private readonly ?Category $category,
        private readonly CatalogueFilters $filters,
        ?ProductSearch $search = null,
    ) {
        $this->search = $search ?? app(ProductSearch::class);
    }

    /** @return LengthAwarePaginator<int, Product> */
    public function paginate(int $perPage): LengthAwarePaginator
    {
        $query = $this->scoped()->with('category', 'stockLevels')->withStockStatus()->withRatingSummary();

        $query
            ->when($this->filters->type, fn (Builder $q, string $type) => $q->where('type', $type))
            ->when($this->filters->colour || $this->filters->size, fn (Builder $q) => $q->whereHas('stockLevels', fn (Builder $level) => $this->matchVariant($level)))
            ->when($this->filters->min !== null, fn (Builder $q) => $q->where('price', '>=', $this->filters->min * 100))
            ->when($this->filters->max !== null, fn (Builder $q) => $q->where('price', '<=', $this->filters->max * 100));

        $this->applySort($query, $this->filters->sort);

        return $query->paginate($perPage)->withQueryString();
    }

    /**
     * Product types available in the current scope (category, search and sale),
     * ignoring the type filter itself so every option stays selectable.
     *
     * @return Collection<int, string>
     */
    public function availableTypes(): Collection
    {
        return $this->scoped()->distinct()->orderBy('type')->pluck('type');
    }

    /**
     * Colours in the current scope, with a swatch each, by name.
     *
     * @return Collection<int, array{name: string, hex: string}>
     */
    public function availableColours(): Collection
    {
        return $this->scoped()->pluck('colours')
            ->flatten(1)
            ->filter(fn ($colour) => is_array($colour) && isset($colour['name'], $colour['hex']))
            ->unique('name')
            ->sortBy('name')
            ->values()
            ->map(fn (array $colour) => ['name' => $colour['name'], 'hex' => $colour['hex']]);
    }

    /**
     * Sizes in stock in the current scope, smallest first.
     *
     * @return Collection<int, string>
     */
    public function availableSizes(): Collection
    {
        $productIds = $this->scoped()->select('id');

        return StockLevel::query()
            ->whereIn('product_id', $productIds)
            ->whereColumn('on_hand', '>', 'reserved')
            ->distinct()
            ->pluck('size')
            ->sortBy(fn (string $size) => self::sizeOrder($size))
            ->values();
    }

    /**
     * Cheapest and dearest price in the current scope, in whole pounds.
     *
     * @return array{min: int, max: int}|null
     */
    public function priceRange(): ?array
    {
        $min = $this->scoped()->min('price');
        $max = $this->scoped()->max('price');

        return $min === null ? null : ['min' => intdiv((int) $min, 100), 'max' => (int) ceil($max / 100)];
    }

    /** Sizes sort as a shopper reads them: XS to XXL, then UK shoe sizes by number, then anything else. */
    public static function sizeOrder(string $size): array
    {
        $letters = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
        $position = array_search(strtoupper($size), $letters, true);

        return match (true) {
            $position !== false => [0, $position, $size],
            (bool) preg_match('/(\d+(?:\.\d+)?)/', $size, $number) => [1, (float) $number[1], $size],
            default => [2, 0, $size],
        };
    }

    /**
     * A stock level matching the colour and size filters. A size must be in
     * stock to count; a colour only needs to exist.
     *
     * @param  Builder<StockLevel>  $level
     */
    private function matchVariant(Builder $level): void
    {
        $level
            ->when($this->filters->colour, fn (Builder $q, string $colour) => $q->where('colour', $colour))
            ->when($this->filters->size, fn (Builder $q, string $size) => $q->where('size', $size)->whereColumn('on_hand', '>', 'reserved'));
    }

    /** @return Builder<Product> */
    private function scoped(): Builder
    {
        return Product::query()
            ->active()
            ->when($this->category, fn (Builder $q, Category $c) => $q->whereBelongsTo($c))
            ->when($this->filters->sale, fn (Builder $q) => $q->onSale())
            ->when($this->filters->q, function (Builder $q, string $term) {
                $this->ranked = $this->search->constrain($q, $term);
            });
    }

    /** @param Builder<Product> $query */
    private function applySort(Builder $query, string $sort): void
    {
        // The default order becomes "best match" when the search engine ranks results.
        // IDs and positions are integers we cast, so they're inlined: bound values
        // would leave the CASE result untyped, and PostgreSQL would sort it as text.
        if ($sort === 'featured' && $this->ranked) {
            $cases = collect($this->ranked)->map(fn (int $id, int $position) => 'when '.(int) $id.' then '.(int) $position)->implode(' ');
            $query->orderByRaw('case '.$query->getQuery()->getGrammar()->wrap('id')." {$cases} end");

            return;
        }

        match ($sort) {
            'newest' => $query->latest('id'),
            'price-asc' => $query->orderBy('price')->orderBy('id'),
            'price-desc' => $query->orderByDesc('price')->orderBy('id'),
            // Highest average first, more ratings breaking ties, unrated pieces last. Subqueries
            // with coalesce rather than the withAvg alias, so unrated pieces sort the same on
            // every database (PostgreSQL puts nulls first when sorting descending).
            'rating' => $query
                ->orderByDesc(ProductRating::selectRaw('coalesce(avg(rating), 0)')->whereColumn('product_id', 'products.id'))
                ->orderByDesc(ProductRating::selectRaw('count(*)')->whereColumn('product_id', 'products.id'))
                ->orderBy('id'),
            default => $query->orderByDesc('is_featured')->orderBy('id'),
        };
    }
}
