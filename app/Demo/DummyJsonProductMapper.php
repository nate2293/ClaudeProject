<?php

namespace App\Demo;

use Illuminate\Support\Str;

/**
 * Turns a DummyJSON product into the shop's product attributes and stock.
 * Pure: no database, network or storage, so every rule can be tested alone.
 */
class DummyJsonProductMapper
{
    public const SLUG_PREFIX = 'demo-';

    /**
     * DummyJSON category => [department, product type, sizes].
     *
     * @var array<string, array{0: string, 1: string, 2: list<string>}>
     */
    public const CATEGORIES = [
        'tops' => ['Women', 'Tops', ['XS', 'S', 'M', 'L', 'XL']],
        'womens-dresses' => ['Women', 'Dresses', ['XS', 'S', 'M', 'L', 'XL']],
        'womens-shoes' => ['Women', 'Shoes', ['UK 3', 'UK 4', 'UK 5', 'UK 6', 'UK 7', 'UK 8']],
        'mens-shirts' => ['Men', 'Shirts', ['S', 'M', 'L', 'XL', 'XXL']],
        'mens-shoes' => ['Men', 'Shoes', ['UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11', 'UK 12']],
        'womens-bags' => ['Accessories', 'Bags', ['One size']],
        'sunglasses' => ['Accessories', 'Sunglasses', ['One size']],
        'womens-jewellery' => ['Accessories', 'Jewellery', ['One size']],
    ];

    /** Colour words found in product names, with a swatch for each. */
    private const COLOURS = [
        'black' => '#1f1f1f', 'white' => '#f2f0ea', 'navy' => '#28324a', 'blue' => '#2f4f7f',
        'red' => '#a3302c', 'green' => '#3f5446', 'brown' => '#6b4a2f', 'grey' => '#8a8a8a',
        'gray' => '#8a8a8a', 'pink' => '#d9a5a8', 'yellow' => '#d8b54a', 'beige' => '#d8cbb6',
        'cream' => '#e8e0cf', 'gold' => '#b8913a', 'golden' => '#b8913a', 'silver' => '#b7b7b7',
        'orange' => '#c8692c', 'purple' => '#6b4f7a',
    ];

    /** Spellings shown to shoppers for colour words that have a British or simpler form. */
    private const COLOUR_NAMES = ['gray' => 'grey', 'golden' => 'gold'];

    private const UNKNOWN_COLOUR = ['As pictured', '#c8c3bb'];

    /** DummyJSON discounts at or above this are shown as sale prices, so "Reduced" can be tested. */
    private const SALE_THRESHOLD_PERCENT = 12;

    /** @param  array<string, mixed>  $item */
    public static function slugFor(array $item): string
    {
        return self::SLUG_PREFIX.Str::slug((string) $item['title']).'-'.$item['id'];
    }

    /**
     * Product attributes, without the image (that needs a download).
     *
     * @param  array<string, mixed>  $item
     * @param  list<string>  $sizes
     * @return array<string, mixed>
     */
    public static function attributes(array $item, int $categoryId, string $type, array $sizes): array
    {
        [$colourName, $hex] = self::colourFor((string) $item['title']);
        $price = self::pence((float) $item['price']);
        $compareAt = self::compareAtPrice($price, (float) ($item['discountPercentage'] ?? 0));

        return [
            'category_id' => $categoryId,
            'name' => $item['title'],
            'type' => $type,
            'description' => (string) ($item['description'] ?? ''),
            'materials' => null,
            'price' => $price,
            'compare_at_price' => $compareAt,
            'badge' => $compareAt ? 'sale' : null,
            'colours' => [['name' => $colourName, 'hex' => $hex]],
            'sizes' => $sizes,
            'swatch' => $hex,
            'is_active' => true,
        ];
    }

    /**
     * The first colour named in a title, with its swatch: "Blue & Black Check Shirt" is blue.
     *
     * @return array{0: string, 1: string}
     */
    public static function colourFor(string $title): array
    {
        $earliest = null;

        foreach (self::COLOURS as $word => $hex) {
            $position = self::wordPosition($title, $word);
            if ($position !== null && ($earliest === null || $position < $earliest['position'])) {
                $earliest = ['word' => $word, 'hex' => $hex, 'position' => $position];
            }
        }

        if ($earliest === null) {
            return self::UNKNOWN_COLOUR;
        }

        return [Str::ucfirst(self::COLOUR_NAMES[$earliest['word']] ?? $earliest['word']), $earliest['hex']];
    }

    /** The original price for a sale, rounded to whole pounds, or null when it isn't one. */
    public static function compareAtPrice(int $price, float $discountPercent): ?int
    {
        if ($discountPercent < self::SALE_THRESHOLD_PERCENT || $discountPercent >= 100) {
            return null;
        }

        $original = (int) (round($price / (1 - $discountPercent / 100) / 100) * 100);

        return $original > $price ? $original : null;
    }

    /** Spread a stock count over the sizes: at least one each when there's any stock. */
    public static function stockPerSize(int $stock, int $sizeCount): int
    {
        if ($stock <= 0 || $sizeCount <= 0) {
            return 0;
        }

        return max(1, intdiv($stock, $sizeCount));
    }

    private static function pence(float $pounds): int
    {
        return (int) round($pounds * 100);
    }

    private static function wordPosition(string $text, string $word): ?int
    {
        return preg_match('/\b'.preg_quote($word, '/').'\b/i', $text, $match, PREG_OFFSET_CAPTURE) ? $match[0][1] : null;
    }
}
