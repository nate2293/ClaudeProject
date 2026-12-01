<?php

namespace App\Stylist;

use App\Models\Category;
use App\Models\Product;
use App\Search\ProductSearch;
use Illuminate\Support\Collection;

/**
 * The tools the stylist can call. Both work only on the shop's own catalogue:
 * `search_products` reads it, and `show_outfit` puts real products on the
 * shopper's screen. Claude never sees or invents anything else, and nothing
 * here changes the bag or places an order.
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
                'description' => 'Show the shopper an outfit as product cards they can open and add to their bag. Call it once per outfit, '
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
            default => ['content' => "Unknown tool: {$name}.", 'isError' => true],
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
        $query = Product::active()->with('category', 'stockLevels')->withStockStatus();

        if (filled($keyword = $input['keyword'] ?? null)) {
            $this->search->constrain($query, mb_substr(trim((string) $keyword), 0, 60));
        }
        if (filled($department = $input['department'] ?? null)) {
            $query->whereHas('category', fn ($q) => $q->whereRaw('lower(name) = ?', [mb_strtolower(trim((string) $department))]));
        }
        if (filled($type = $input['type'] ?? null)) {
            $query->whereRaw('lower(type) = ?', [mb_strtolower(trim((string) $type))]);
        }
        if (is_numeric($maxPrice = $input['max_price'] ?? null)) {
            $query->where('price', '<=', (int) round((float) $maxPrice * 100));
        }

        $products = $query->orderBy('name')->limit(self::MAX_RESULTS * 2)->get();

        if (($input['in_stock_only'] ?? false) === true) {
            $products = $products->filter(fn (Product $p) => (bool) $p->in_stock);
        }

        $products = $products->take(self::MAX_RESULTS)->values();

        if ($products->isEmpty()) {
            return ['content' => 'No products match. Try fewer filters or another keyword.', 'isError' => false];
        }

        return ['content' => json_encode($products->map(fn (Product $p) => [
            'id' => $p->id,
            'name' => $p->name,
            'department' => $p->category?->name,
            'type' => $p->type,
            'price' => $p->price / 100,
            'was' => $p->compare_at_price ? $p->compare_at_price / 100 : null,
            'colours' => collect($p->colours ?? [])->pluck('name')->values(),
            'sizes' => $p->sizes ?? [],
            'materials' => $p->materials,
            'in_stock' => (bool) $p->in_stock,
            'colours_in_stock' => $p->stockLevels->filter(fn ($level) => $level->available() > 0)->pluck('colour')->unique()->values(),
        ])->all(), JSON_UNESCAPED_UNICODE), 'isError' => false];
    }

    /** @param  array<string, mixed>  $input */
    private function showOutfit(array $input): array
    {
        if (count($this->outfits) >= self::MAX_OUTFITS) {
            return ['content' => 'You have already shown '.self::MAX_OUTFITS.' outfits in this reply. Finish with a short message.', 'isError' => true];
        }

        $items = collect($input['items'] ?? [])->filter(fn ($item) => is_array($item) && is_numeric($item['product_id'] ?? null))->take(self::MAX_ITEMS);
        $products = Product::active()->with('stockLevels')->whereKey($items->pluck('product_id')->map(fn ($id) => (int) $id)->all())->get()->keyBy('id');

        $valid = $items->filter(fn (array $item) => $products->has((int) $item['product_id']))->map(fn (array $item) => [
            'product_id' => (int) $item['product_id'],
            'colour' => $this->matchColour($products[(int) $item['product_id']], $item['colour'] ?? null),
            'reason' => mb_substr(trim((string) ($item['reason'] ?? '')), 0, 160),
        ])->values();

        $unknown = $items->pluck('product_id')->map(fn ($id) => (int) $id)->diff($products->keys())->values();

        if ($valid->isEmpty()) {
            return ['content' => 'None of those product ids exist. Use ids returned by search_products.', 'isError' => true];
        }

        $this->outfits[] = [
            'title' => mb_substr(trim((string) ($input['title'] ?? 'Your outfit')), 0, 80) ?: 'Your outfit',
            'note' => mb_substr(trim((string) ($input['note'] ?? '')), 0, 400),
            'items' => $valid->all(),
        ];

        return [
            'content' => 'Shown to the shopper: '.$valid->count().' pieces.'
                .($unknown->isNotEmpty() ? ' Left out unknown ids: '.$unknown->join(', ').'.' : ''),
            'isError' => false,
        ];
    }

    /**
     * The colour to show: the one asked for (matched by name, any case) if it can
     * be bought, otherwise the first colour that can, so a card never opens on a
     * sold-out colourway when another is available. Null leaves the default.
     */
    private function matchColour(Product $product, mixed $colour): ?string
    {
        $inStock = $product->stockLevels->filter(fn ($level) => $level->available() > 0)->pluck('colour')->unique()->values();
        $asked = is_string($colour) && $colour !== ''
            ? collect($product->colours ?? [])->first(fn (array $c) => strcasecmp($c['name'], trim($colour)) === 0)['name'] ?? null
            : null;

        if ($inStock->isEmpty() || ($asked !== null && $inStock->contains($asked))) {
            return $asked;
        }

        return $inStock->first();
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
