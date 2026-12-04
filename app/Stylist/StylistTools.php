<?php

namespace App\Stylist;

use App\Models\Category;
use App\Models\Product;
use App\Search\ProductSearch;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * The tools the stylist can call, all on the shop's own information:
 * `search_products` reads the catalogue, `show_outfit` puts real products on
 * the shopper's screen, and `look_up_shop_info` returns the shop's policies
 * and help answers (delivery, returns, sizing...). Claude never sees or
 * invents anything else, and nothing here changes the cart or places an order.
 */
class StylistTools
{
    /** Most products one search returns to the model. */
    private const MAX_RESULTS = 20;

    /** Most pieces in one outfit. */
    public const MAX_ITEMS = 6;

    /** Most outfits shown in one reply. */
    public const MAX_OUTFITS = 3;

    /** @var list<array{title: string, note: string, items: list<array{product_id: int, colour: ?string, reason: string}>}> */
    private array $outfits = [];

    public function __construct(private readonly ProductSearch $search) {}

    /**
     * Tool definitions for the Messages API. Strict, so inputs always match the
     * schema; optional values are nullable rather than left out.
     *
     * @return list<array<string, mixed>>
     */
    public function definitions(): array
    {
        return [
            [
                'name' => 'search_products',
                'description' => 'Search the Loom & Lane catalogue. Returns matching products with their id, department, type, '
                    .'price in pounds, colours, sizes, materials, whether they are in stock, and colours_in_stock (the colours '
                    .'that can be bought: only pick one of those). Use it before suggesting anything: '
                    .'only products it returns exist. Filters are combined; pass null for any you don\'t need. Search several '
                    .'times with different filters to build a full outfit (for example once per type).',
                'strict' => true,
                'inputSchema' => [
                    'type' => 'object',
                    'properties' => [
                        'keyword' => ['type' => ['string', 'null'], 'description' => 'One word matched against name, type and description, e.g. "merino", "coat", "linen". Null for none.'],
                        'department' => ['type' => ['string', 'null'], 'description' => 'Department name, e.g. "Women", "Men", "Accessories". Null for all.'],
                        'type' => ['type' => ['string', 'null'], 'description' => 'Product type, e.g. "Knitwear", "Outerwear". Null for all.'],
                        'max_price' => ['type' => ['number', 'null'], 'description' => 'Highest price in pounds. Null for no limit.'],
                        'in_stock_only' => ['type' => 'boolean', 'description' => 'True to leave out sold-out products.'],
                    ],
                    'required' => ['keyword', 'department', 'type', 'max_price', 'in_stock_only'],
                    'additionalProperties' => false,
                ],
            ],
            [
                'name' => 'show_outfit',
                'description' => 'Show the shopper an outfit as product cards they can open and add to their cart. Call it once per outfit, '
                    .'with product ids from search_products. This is how the shopper sees your picks: products only mentioned in '
                    .'text are not shown. Up to '.self::MAX_ITEMS.' pieces per outfit and '.self::MAX_OUTFITS.' outfits per reply.',
                'strict' => true,
                'inputSchema' => [
                    'type' => 'object',
                    'properties' => [
                        'title' => ['type' => 'string', 'description' => 'A short name for the outfit, e.g. "Weekend in the Lakes".'],
                        'note' => ['type' => 'string', 'description' => 'One or two sentences on how to wear it together.'],
                        'items' => [
                            'type' => 'array',
                            'description' => 'The pieces, in the order to show them.',
                            'items' => [
                                'type' => 'object',
                                'properties' => [
                                    'product_id' => ['type' => 'integer', 'description' => 'An id returned by search_products.'],
                                    'colour' => ['type' => ['string', 'null'], 'description' => 'Which of the product\'s colours to show, or null for its default.'],
                                    'reason' => ['type' => 'string', 'description' => 'A few words on why this piece, e.g. "warm layer for cold mornings".'],
                                ],
                                'required' => ['product_id', 'colour', 'reason'],
                                'additionalProperties' => false,
                            ],
                        ],
                    ],
                    'required' => ['title', 'note', 'items'],
                    'additionalProperties' => false,
                ],
            ],
            [
                'name' => 'look_up_shop_info',
                'description' => 'Look up Loom & Lane\'s own policies and help answers before replying to any question about them, '
                    .'so you quote the shop exactly rather than guessing. Topics: '
                    .collect(ShopHelp::TOPICS)->map(fn (string $covers, string $topic) => "{$topic} ({$covers})")->join('; ')
                    .'. Call it once per topic you need.',
                'strict' => true,
                'inputSchema' => [
                    'type' => 'object',
                    'properties' => [
                        'topic' => ['type' => 'string', 'enum' => array_keys(ShopHelp::TOPICS), 'description' => 'Which topic to look up.'],
                    ],
                    'required' => ['topic'],
                    'additionalProperties' => false,
                ],
            ],
        ];
    }

    /**
     * Run one tool call.
     *
     * @param  array<string, mixed>  $input
     * @return array{content: string, isError: bool}
     */
    public function run(string $name, array $input): array
    {
        return match ($name) {
            'search_products' => $this->searchProducts($input),
            'show_outfit' => $this->showOutfit($input),
            'look_up_shop_info' => ($help = ShopHelp::topic((string) ($input['topic'] ?? ''))) !== null
                ? self::result($help)
                : self::error('Unknown topic. Use one of: '.implode(', ', array_keys(ShopHelp::TOPICS)).'.'),
            default => self::error("Unknown tool: {$name}."),
        };
    }

    /**
     * Outfits shown so far in this reply.
     *
     * @return list<array{title: string, note: string, items: list<array{product_id: int, colour: ?string, reason: string}>}>
     */
    public function outfits(): array
    {
        return $this->outfits;
    }

    /** @param  array<string, mixed>  $input */
    private function searchProducts(array $input): array
    {
        $products = $this->matchingProducts($input);

        if ($products->isEmpty()) {
            return self::result('No products match. Try fewer filters or another keyword.');
        }

        return self::result(json_encode($products->map(fn (Product $product) => self::describe($product))->all(), JSON_UNESCAPED_UNICODE));
    }

    /**
     * Active products matching the search filters, at most MAX_RESULTS.
     *
     * @param  array<string, mixed>  $input
     * @return Collection<int, Product>
     */
    private function matchingProducts(array $input): Collection
    {
        $keyword = self::cleanText($input['keyword'] ?? null, 60);
        $department = self::cleanText($input['department'] ?? null, 60);
        $type = self::cleanText($input['type'] ?? null, 60);
        $maxPrice = is_numeric($input['max_price'] ?? null) ? (int) round((float) $input['max_price'] * 100) : null;
        $inStockOnly = ($input['in_stock_only'] ?? false) === true;

        $query = Product::active()->with('category', 'stockLevels')->withStockStatus()
            ->when($keyword !== '', fn (Builder $q) => $this->search->constrain($q, $keyword))
            ->when($department !== '', fn (Builder $q) => $q->whereHas('category', fn (Builder $c) => $c->whereRaw('lower(name) = ?', [mb_strtolower($department)])))
            ->when($type !== '', fn (Builder $q) => $q->whereRaw('lower(type) = ?', [mb_strtolower($type)]))
            ->when($maxPrice !== null, fn (Builder $q) => $q->where('price', '<=', $maxPrice));

        // Fetch a little more than needed, so dropping sold-out products still leaves a full page.
        return $query->orderBy('name')->limit(self::MAX_RESULTS * 2)->get()
            ->when($inStockOnly, fn (Collection $products) => $products->filter(fn (Product $product) => (bool) $product->in_stock))
            ->take(self::MAX_RESULTS)
            ->values();
    }

    /**
     * What the model sees about a product: prices in pounds, colours that can be bought.
     *
     * @return array<string, mixed>
     */
    private static function describe(Product $product): array
    {
        return [
            'id' => $product->id,
            'name' => $product->name,
            'department' => $product->category?->name,
            'type' => $product->type,
            'price' => $product->price / 100,
            'was' => $product->compare_at_price ? $product->compare_at_price / 100 : null,
            'colours' => collect($product->colours ?? [])->pluck('name')->values(),
            'sizes' => $product->sizes ?? [],
            'materials' => $product->materials,
            'in_stock' => (bool) $product->in_stock,
            'colours_in_stock' => $product->coloursInStock(),
        ];
    }

    /** @param  array<string, mixed>  $input */
    private function showOutfit(array $input): array
    {
        if (count($this->outfits) >= self::MAX_OUTFITS) {
            return self::error('You have already shown '.self::MAX_OUTFITS.' outfits in this reply. Finish with a short message.');
        }

        $requested = self::requestedItems($input);
        $products = Product::active()->with('stockLevels')->whereKey($requested->pluck('product_id')->all())->get()->keyBy('id');
        $pieces = $requested->filter(fn (array $item) => $products->has($item['product_id']))
            ->map(fn (array $item) => [...$item, 'colour' => self::colourToShow($products[$item['product_id']], $item['colour'])])
            ->values();

        if ($pieces->isEmpty()) {
            return self::error('None of those product ids exist. Use ids returned by search_products.');
        }

        $this->outfits[] = [
            'title' => self::cleanText($input['title'] ?? null, 80) ?: 'Your outfit',
            'note' => self::cleanText($input['note'] ?? null, 400),
            'items' => $pieces->all(),
        ];

        $unknownIds = $requested->pluck('product_id')->diff($products->keys())->values();

        return self::result('Shown to the shopper: '.$pieces->count().' pieces.'
            .($unknownIds->isNotEmpty() ? ' Left out unknown ids: '.$unknownIds->join(', ').'.' : ''));
    }

    /**
     * The outfit's items as the model sent them, tidied: whole-number ids, trimmed text, at most MAX_ITEMS.
     *
     * @param  array<string, mixed>  $input
     * @return Collection<int, array{product_id: int, colour: ?string, reason: string}>
     */
    private static function requestedItems(array $input): Collection
    {
        return collect($input['items'] ?? [])
            ->filter(fn ($item) => is_array($item) && is_numeric($item['product_id'] ?? null))
            ->take(self::MAX_ITEMS)
            ->map(fn (array $item) => [
                'product_id' => (int) $item['product_id'],
                'colour' => is_string($item['colour'] ?? null) ? $item['colour'] : null,
                'reason' => self::cleanText($item['reason'] ?? null, 160),
            ])
            ->values();
    }

    /**
     * The colour to show: the one asked for if it can be bought, otherwise the
     * first colour that can, so a card never opens on a sold-out colourway when
     * another is available. Null leaves the product's default.
     */
    private static function colourToShow(Product $product, ?string $asked): ?string
    {
        $named = $product->colourNamed($asked);
        $inStock = $product->coloursInStock();

        if ($inStock->isEmpty() || ($named !== null && $inStock->contains($named))) {
            return $named;
        }

        return $inStock->first();
    }

    /** Trimmed text cut to a length; empty for anything that isn't text. */
    private static function cleanText(mixed $value, int $maxLength): string
    {
        return is_scalar($value) ? mb_substr(trim((string) $value), 0, $maxLength) : '';
    }

    /** @return array{content: string, isError: bool} */
    private static function result(string $content): array
    {
        return ['content' => $content, 'isError' => false];
    }

    /** @return array{content: string, isError: bool} */
    private static function error(string $content): array
    {
        return ['content' => $content, 'isError' => true];
    }

    /**
     * Departments and product types in the catalogue, for the system prompt.
     *
     * @return array{departments: Collection<int, string>, types: Collection<int, string>}
     */
    public static function catalogueOutline(): array
    {
        return [
            'departments' => Category::query()->orderBy('name')->pluck('name'),
            'types' => Product::active()->distinct()->orderBy('type')->pluck('type'),
        ];
    }
}
