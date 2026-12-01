<?php

namespace App\Console\Commands;

use App\Http\Controllers\Shop\ProductController;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Console\Command;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

/**
 * Fills the shop with sample clothing from DummyJSON (https://dummyjson.com), a
 * free fake-data API, for testing with real-looking photos. These products are
 * not real and their photos aren't licensed for a live shop: use this on test
 * and local environments only.
 *
 * Demo products are marked by a "demo-" slug prefix so they can be removed again.
 */
class ImportDemoProducts extends Command
{
    protected $signature = 'shop:import-demo
        {--fresh : Remove previously imported demo products first}
        {--remove : Only remove demo products, then stop}
        {--feature=6 : How many demo products to feature on the home page (0 for none)}';

    protected $description = 'Import sample clothing from the DummyJSON test API (testing only)';

    private const API = 'https://dummyjson.com';

    public const SLUG_PREFIX = 'demo-';

    /**
     * DummyJSON category => [department, product type, sizes].
     *
     * @var array<string, array{0: string, 1: string, 2: list<string>}>
     */
    private const CATEGORIES = [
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

    public function handle(): int
    {
        if (app()->isProduction() && ! $this->confirm('This adds fake products to a production shop. Continue?')) {
            return self::FAILURE;
        }

        if ($this->option('fresh') || $this->option('remove')) {
            $removed = $this->removeDemoProducts();
            $this->info("Removed {$removed} demo products.");
            ProductController::forgetRelatedCaches();

            if ($this->option('remove')) {
                return self::SUCCESS;
            }
        }

        $imported = 0;
        $failed = 0;

        foreach (self::CATEGORIES as $source => [$department, $type, $sizes]) {
            try {
                $items = Http::timeout(20)->retry(2, 500)->get(self::API."/products/category/{$source}", ['limit' => 0])
                    ->throw()->json('products', []);
            } catch (ConnectionException|RequestException $e) {
                $this->warn("Skipped {$source}: {$e->getMessage()}");
                $failed++;

                continue;
            }

            $category = Category::firstOrCreate(['slug' => Str::slug($department)], ['name' => $department]);

            foreach ($items as $item) {
                $this->importProduct($item, $category, $type, $sizes);
                $imported++;
            }

            $this->line(sprintf('  %-18s %d products', $source, count($items)));
        }

        $this->featureDemoProducts((int) $this->option('feature'));
        // Product pages cache their "you might also like" picks: refresh them to include the new products.
        ProductController::forgetRelatedCaches();

        $this->info("Imported {$imported} demo products from DummyJSON.".($failed ? " {$failed} categories failed." : ''));

        return $failed > 0 && $imported === 0 ? self::FAILURE : self::SUCCESS;
    }

    /**
     * @param  array<string, mixed>  $item
     * @param  list<string>  $sizes
     */
    private function importProduct(array $item, Category $category, string $type, array $sizes): void
    {
        $slug = self::SLUG_PREFIX.Str::slug($item['title']).'-'.$item['id'];
        [$colourName, $hex] = $this->colourFor((string) $item['title']);

        $price = (int) round(((float) $item['price']) * 100);
        $discount = (float) ($item['discountPercentage'] ?? 0);
        // Show DummyJSON's bigger discounts as sale prices, so "Reduced" can be tested too.
        $compareAt = $discount >= 12 ? (int) (round($price / (1 - $discount / 100) / 100) * 100) : null;

        $product = Product::updateOrCreate(['slug' => $slug], [
            'category_id' => $category->id,
            'name' => $item['title'],
            'type' => $type,
            'description' => (string) ($item['description'] ?? ''),
            'materials' => null,
            'price' => $price,
            'compare_at_price' => $compareAt && $compareAt > $price ? $compareAt : null,
            'badge' => $compareAt && $compareAt > $price ? 'sale' : null,
            'colours' => [['name' => $colourName, 'hex' => $hex]],
            'sizes' => $sizes,
            'image' => $this->downloadImage($item['images'][0] ?? $item['thumbnail'] ?? null, $slug),
            'swatch' => $hex,
            'is_active' => true,
        ]);

        // Spread DummyJSON's stock count over the sizes; replace any old levels.
        // At least one per size when there's any stock, so small counts don't round to "sold out".
        $stock = max(0, (int) ($item['stock'] ?? 0));
        $perSize = $stock > 0 ? max(1, intdiv($stock, count($sizes))) : 0;
        $product->stockLevels()->whereNotIn('size', $sizes)->delete();
        foreach ($sizes as $size) {
            $product->stockLevels()->updateOrCreate(['colour' => $colourName, 'size' => $size], ['on_hand' => $perSize]);
        }
    }

    /** @return array{0: string, 1: string} */
    private function colourFor(string $title): array
    {
        // The first colour named in the title wins ("Blue & Black Check Shirt" is blue).
        $found = null;
        foreach (self::COLOURS as $word => $hex) {
            if (preg_match('/\b'.$word.'\b/i', $title, $match, PREG_OFFSET_CAPTURE) && ($found === null || $match[0][1] < $found[2])) {
                $found = [$word, $hex, $match[0][1]];
            }
        }

        if ($found === null) {
            return ['As pictured', '#c8c3bb'];
        }

        $name = ['gray' => 'grey', 'golden' => 'gold'][$found[0]] ?? $found[0];

        return [Str::ucfirst($name), $found[1]];
    }

    /** Save the photo on the media disk (the site's CSP only allows its own images). */
    private function downloadImage(?string $url, string $slug): ?string
    {
        if (! $url || ! str_starts_with($url, 'https://cdn.dummyjson.com/')) {
            return null;
        }

        try {
            $response = Http::timeout(20)->retry(2, 500)->get($url);
        } catch (\Throwable) {
            return null;
        }

        $type = (string) $response->header('Content-Type');
        if (! $response->successful() || ! str_starts_with($type, 'image/') || strlen($response->body()) > 5_000_000) {
            return null;
        }

        $extension = match (true) {
            str_contains($type, 'webp') => 'webp',
            str_contains($type, 'png') => 'png',
            default => 'jpg',
        };
        $path = "products/demo/{$slug}.{$extension}";
        Storage::disk(config('shop.media_disk'))->put($path, $response->body(), 'public');

        return $path;
    }

    private function featureDemoProducts(int $count): void
    {
        if ($count <= 0) {
            return;
        }

        // Feature a mix across categories so the home gallery shows photos.
        $picks = Product::active()->where('slug', 'like', self::SLUG_PREFIX.'%')->whereNotNull('image')
            ->get()->groupBy('type')->flatMap(fn ($group) => $group->take(1))->take($count);

        // The home page shows the newest featured products first, so these lead the
        // gallery without un-featuring the real catalogue (which returns on --remove).
        Product::query()->whereKey($picks->pluck('id'))->update(['is_featured' => true]);
    }

    private function removeDemoProducts(): int
    {
        $products = Product::query()->where('slug', 'like', self::SLUG_PREFIX.'%')->get();
        $disk = Storage::disk(config('shop.media_disk'));

        foreach ($products as $product) {
            if ($product->image && str_starts_with($product->image, 'products/demo/')) {
                $disk->delete($product->image);
            }
            // Order lines keep the product's name; their link to it is cleared.
            $product->delete();
        }

        return $products->count();
    }
}
