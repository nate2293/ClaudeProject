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
 * free fake-data API, for testing with real-looking photos. Products that still
 * have no photo (DummyJSON has no scarves, knitwear and so on) get an openly
 * licensed one from Openverse (https://openverse.org), with credits saved to
 * products/demo/CREDITS.json. None of this is for a live shop: test and local
 * environments only.
 *
 * Demo products are marked by a "demo-" slug prefix and sourced photos by a
 * "products/demo/photo-" path, so both can be removed again.
 */
class ImportDemoProducts extends Command
{
    protected $signature = 'shop:import-demo
        {--fresh : Remove previously imported demo products first}
        {--remove : Only remove demo products, then stop}
        {--feature=6 : How many demo products to feature on the home page (0 for none)}
        {--photos-only : Only add Openverse photos to products that have none}
        {--no-photos : Skip the Openverse photo step}
        {--refresh-photos : Replace the photos sourced earlier (use with --photos-only)}';

    protected $description = 'Import sample clothing from the DummyJSON test API (testing only)';

    private const API = 'https://dummyjson.com';

    private const OPENVERSE = 'https://api.openverse.org/v1/images/';

    /** Where sourced photos for products without one are kept. */
    private const PHOTO_PREFIX = 'products/demo/photo-';

    private const CREDITS = 'products/demo/CREDITS.json';

    /** Titles that mean a photo is off-topic or unsuitable for a shop. */
    private const UNSUITABLE = '/\b(contest|wet|funeral|sexy|nude|naked|bikini|lingerie|underwear|costume|cosplay|fetish|llama|animal|dog|cat|horse|astronaut|nasa|football|soccer|united|team|uniform|army|military|police|war|protest|museum|illustration|drawing|painting|engraving|poster|logo|cartoon)\b/i';

    /** Garment words (and synonyms) a photo's title must contain, by a product's last name word or type. */
    private const GARMENT_SYNONYMS = [
        'jumper' => ['jumper', 'sweater', 'pullover', 'knit'], 'neck' => ['jumper', 'sweater', 'pullover', 'knit'],
        'knitwear' => ['jumper', 'sweater', 'cardigan', 'knit'], 'cardigan' => ['cardigan'],
        'skirt' => ['skirt'], 'skirts' => ['skirt'], 'overcoat' => ['coat', 'overcoat'], 'coat' => ['coat'],
        'jacket' => ['jacket'], 'outerwear' => ['coat', 'jacket'], 'shirt' => ['shirt'], 'overshirt' => ['shirt', 'overshirt', 'flannel'],
        'shirts' => ['shirt'], 'trousers' => ['trousers', 'pants'], 'chinos' => ['chinos', 'chino', 'trousers', 'pants'],
        'tee' => ['t-shirt', 'tshirt', 'tee'], 'essentials' => ['t-shirt', 'tshirt', 'tee'], 'jeans' => ['jeans', 'denim'],
        'denim' => ['jeans', 'denim'], 'scarf' => ['scarf'], 'scarves' => ['scarf'], 'beanie' => ['beanie', 'hat'],
        'hats' => ['beanie', 'hat'], 'gloves' => ['gloves', 'mittens'], 'holder' => ['card holder', 'wallet', 'cardholder'],
        'leather goods' => ['wallet', 'card holder', 'belt'], 'bag' => ['bag', 'tote'], 'tote' => ['tote', 'bag'], 'bags' => ['bag', 'tote'],
        'belt' => ['belt'],
    ];

    /** Search words per product type, when the product's own name finds nothing. */
    private const TYPE_SEARCH = [
        'Bags' => 'handbag', 'Denim' => 'jeans', 'Dresses' => 'dress', 'Essentials' => 't-shirt',
        'Gloves' => 'wool gloves', 'Hats' => 'beanie hat', 'Jewellery' => 'necklace', 'Knitwear' => 'knit jumper',
        'Leather Goods' => 'leather wallet', 'Outerwear' => 'coat', 'Scarves' => 'scarf', 'Shirts' => 'shirt',
        'Shoes' => 'shoes', 'Skirts' => 'skirt', 'Sunglasses' => 'sunglasses', 'Tops' => 'blouse', 'Trousers' => 'trousers',
    ];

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
                $this->info('Removed '.$this->removeSourcedPhotos().' sourced photos.');

                return self::SUCCESS;
            }
        }

        if ($this->option('photos-only')) {
            if ($this->option('refresh-photos')) {
                $this->info('Cleared '.$this->removeSourcedPhotos().' sourced photos.');
            }
            $this->fillMissingPhotos();
            ProductController::forgetRelatedCaches();

            return self::SUCCESS;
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

        if (! $this->option('no-photos')) {
            $this->fillMissingPhotos();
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

    /**
     * Save a photo on the media disk (the site's CSP only allows its own images).
     * DummyJSON photos must come from its CDN; sourced photos from any HTTPS host.
     */
    private function downloadImage(?string $url, string $slug, string $prefix = 'products/demo/', bool $dummyJsonOnly = true): ?string
    {
        if (! $url || ! str_starts_with($url, 'https://') || ($dummyJsonOnly && ! str_starts_with($url, 'https://cdn.dummyjson.com/'))) {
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
        $path = "{$prefix}{$slug}.{$extension}";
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

    /**
     * Give every active product without a photo an openly licensed one from
     * Openverse: searched by name, then by type; portrait photos preferred.
     */
    private function fillMissingPhotos(): void
    {
        $products = Product::active()->whereNull('image')->orderBy('id')->get();
        if ($products->isEmpty()) {
            return;
        }

        $disk = Storage::disk(config('shop.media_disk'));
        $credits = $disk->exists(self::CREDITS) ? (json_decode($disk->get(self::CREDITS), true) ?: []) : [];
        $found = 0;

        // Photos already in use, so no two products share one.
        $used = collect($credits)->pluck('url')->filter()->flip()->map(fn () => true)->all();

        foreach ($products as $product) {
            foreach ($this->photoCandidates($product, $used) as $result) {
                $path = $this->downloadImage($result['url'] ?? null, $product->slug, self::PHOTO_PREFIX, dummyJsonOnly: false);
                if ($path) {
                    $product->update(['image' => $path]);
                    $credits[$product->slug] = [
                        'product' => $product->name,
                        'title' => $result['title'] ?? null,
                        'creator' => $result['creator'] ?? null,
                        'licence' => trim(strtoupper((string) ($result['license'] ?? '')).' '.($result['license_version'] ?? '')),
                        'source' => $result['foreign_landing_url'] ?? null,
                        'url' => $result['url'],
                    ];
                    $used[$result['url']] = true;
                    $found++;

                    break;
                }
            }
        }

        $disk->put(self::CREDITS, json_encode($credits, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), 'public');
        $this->info("Added Openverse photos to {$found} of {$products->count()} products without one (credits in ".self::CREDITS.').');
    }

    /**
     * Openverse results worth trying for a product, best first. Results are
     * scored on their titles: they must name the garment (or a synonym), gain
     * for each word shared with the product name, and anything off-topic or
     * unsuitable is dropped. Photos already used for another product are skipped.
     *
     * @param  array<string, true>  $used  Photo URLs already taken.
     * @return list<array<string, mixed>>
     */
    private function photoCandidates(Product $product, array $used = []): array
    {
        $nouns = $this->garmentNouns($product);
        $nameWords = collect(preg_split('/[^a-z]+/', Str::lower($product->name)))->filter(fn ($w) => strlen($w) > 2)->values();

        // From most to least specific: the full name, its last two words ("Field Jacket"), then the garment.
        $words = preg_split('/\s+/', trim($product->name));
        $searches = array_values(array_unique(array_filter([
            $product->name,
            count($words) > 2 ? implode(' ', array_slice($words, -2)) : null,
            $nouns[0].' clothing',
            self::TYPE_SEARCH[$product->type] ?? null,
            $nouns[0],
        ])));

        $scored = collect();
        foreach ($searches as $query) {
            foreach ($this->openverseSearch($query) as $result) {
                $title = Str::lower((string) ($result['title'] ?? ''));
                $url = (string) ($result['url'] ?? '');

                if ($url === '' || isset($used[$url]) || preg_match(self::UNSUITABLE, $title)) {
                    continue;
                }
                if (! collect($nouns)->contains(fn ($noun) => str_contains($title, $noun))) {
                    continue;
                }

                $score = $nameWords->filter(fn ($w) => str_contains($title, $w))->count()
                    + (($result['height'] ?? 0) >= ($result['width'] ?? 1) ? 1 : 0); // portrait suits the cards
                $scored->push(['score' => $score, 'result' => $result]);
            }

            if ($scored->isNotEmpty()) {
                break;
            }
        }

        return $scored->sortByDesc('score')->pluck('result')->unique('url')->values()->all();
    }

    /** @return list<array<string, mixed>> */
    private function openverseSearch(string $query): array
    {
        try {
            return Http::timeout(20)->retry(2, 1000)
                ->withUserAgent('LoomLaneDemoImporter/1.0')
                ->get(self::OPENVERSE, [
                    'q' => $query,
                    'page_size' => 20,
                    'license_type' => 'commercial',
                    'mature' => 'false',
                ])->throw()->json('results', []);
        } catch (\Throwable) {
            return [];
        }
    }

    /**
     * Words a photo's title must contain to show this garment, from the last
     * word of its name ("Wool Car Coat" -> coat) and its type.
     *
     * @return list<string>
     */
    private function garmentNouns(Product $product): array
    {
        $last = Str::lower(Str::afterLast(trim($product->name), ' '));
        $nouns = self::GARMENT_SYNONYMS[$last] ?? [$last];

        return array_values(array_unique([...$nouns, ...(self::GARMENT_SYNONYMS[Str::lower($product->type)] ?? [])]));
    }

    /** Take the sourced photos off the real catalogue, back to its cloth placeholders. */
    private function removeSourcedPhotos(): int
    {
        $disk = Storage::disk(config('shop.media_disk'));
        $products = Product::query()->where('image', 'like', self::PHOTO_PREFIX.'%')->get();

        foreach ($products as $product) {
            $disk->delete($product->image);
            $product->update(['image' => null]);
        }
        $disk->delete(self::CREDITS);

        return $products->count();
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
