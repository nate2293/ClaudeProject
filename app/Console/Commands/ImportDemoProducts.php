<?php

namespace App\Console\Commands;

use App\Demo\DemoMedia;
use App\Demo\DummyJsonProductMapper as Mapper;
use App\Demo\KidsCatalogue;
use App\Demo\OpenversePhotoFinder;
use App\Demo\PhotoCredits;
use App\Http\Controllers\Shop\ProductController;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Fills the shop with sample clothing from DummyJSON (https://dummyjson.com), a
 * free fake-data API, for testing with real-looking photos. Products that still
 * have no photo (DummyJSON has no scarves, knitwear and so on) get an openly
 * licensed one from Openverse, with credits saved to products/demo/CREDITS.json.
 * None of this is for a live shop: test and local environments only.
 *
 * Demo products are marked by a "demo-" slug prefix and sourced photos by a
 * "products/demo/photo-" path, so both can be removed again.
 *
 * The rules live in App\Demo: DummyJsonProductMapper (product data),
 * OpenversePhotoFinder (photo choice), DemoMedia (files) and PhotoCredits.
 */
class ImportDemoProducts extends Command
{
    protected $signature = 'shop:import-demo
        {--fresh : Remove previously imported demo products first}
        {--remove : Only remove demo products, then stop}
        {--feature=6 : How many demo products to feature on the home page (0 for none)}
        {--photos-only : Only add Openverse photos to products that have none}
        {--no-photos : Skip the Openverse photo step}
        {--refresh-photos : Replace the photos sourced earlier (use with --photos-only)}
        {--force : Run on a production site without asking, e.g. from the Forge Commands tab, which cannot answer questions}';

    protected $description = 'Import sample clothing from the DummyJSON test API (testing only)';

    private const API = 'https://dummyjson.com';

    /** Extra gallery photos kept per product, after the main one. */
    private const EXTRA_PHOTOS = 3;

    public function handle(DemoMedia $media, OpenversePhotoFinder $finder): int
    {
        if (! $this->confirmedOutsideProduction()) {
            return self::FAILURE;
        }

        if ($this->option('remove')) {
            return $this->removeEverything($media);
        }

        if ($this->option('fresh')) {
            $this->removeDemoProducts($media);
        }

        if ($this->option('photos-only')) {
            return $this->addPhotosOnly($media, $finder);
        }

        return $this->import($media, $finder);
    }

    private function confirmedOutsideProduction(): bool
    {
        return ! app()->isProduction()
            || $this->option('force')
            || $this->confirm('This adds fake products to a production shop. Continue? (Use --force to skip this question.)');
    }

    private function removeEverything(DemoMedia $media): int
    {
        $this->removeDemoProducts($media);
        $this->info('Removed '.$this->removeSourcedPhotos($media).' sourced photos.');

        return self::SUCCESS;
    }

    private function addPhotosOnly(DemoMedia $media, OpenversePhotoFinder $finder): int
    {
        if ($this->option('refresh-photos')) {
            $this->info('Cleared '.$this->removeSourcedPhotos($media).' sourced photos.');
        }

        $this->fillMissingPhotos($media, $finder);
        ProductController::forgetRelatedCaches();

        return self::SUCCESS;
    }

    private function import(DemoMedia $media, OpenversePhotoFinder $finder): int
    {
        $imported = 0;
        $failedCategories = 0;

        foreach (Mapper::CATEGORIES as $source => [$department, $type, $sizes]) {
            $items = $this->fetchCategory($source);
            if ($items === null) {
                $failedCategories++;

                continue;
            }

            $category = Category::firstOrCreate(['slug' => Str::slug($department)], ['name' => $department]);
            foreach ($items as $item) {
                // Children's clothes DummyJSON lists under women's go in the Kids department.
                $isKids = preg_match(KidsCatalogue::TITLE_PATTERN, (string) $item['title']) === 1;
                $this->saveProduct($item, $isKids ? $this->kidsDepartment() : $category, $type, $isKids ? KidsCatalogue::CLOTHING_SIZES : $sizes, $media);
            }

            $imported += count($items);
            $this->line(sprintf('  %-18s %d products', $source, count($items)));
        }

        $imported += $this->importKids();

        if (! $this->option('no-photos')) {
            $this->fillMissingPhotos($media, $finder);
        }

        $this->featureDemoProducts((int) $this->option('feature'));
        $this->scheduleDemoLaunches();
        // Product pages cache their "you might also like" picks: refresh them to include the new products.
        ProductController::forgetRelatedCaches();

        $this->info("Imported {$imported} demo products (DummyJSON plus the kids\u{2019} pieces).".($failedCategories ? " {$failedCategories} categories failed." : ''));

        return $failedCategories > 0 && $imported === 0 ? self::FAILURE : self::SUCCESS;
    }

    /** @return list<array<string, mixed>>|null The category's products, or null if it couldn't be fetched. */
    private function fetchCategory(string $source): ?array
    {
        try {
            return Http::timeout(20)->retry(2, 500)
                ->get(self::API."/products/category/{$source}", ['limit' => 0])
                ->throw()
                ->json('products', []);
        } catch (ConnectionException|RequestException $e) {
            $this->warn("Skipped {$source}: {$e->getMessage()}");

            return null;
        }
    }

    /**
     * @param  array<string, mixed>  $item
     * @param  list<string>  $sizes
     */
    private function saveProduct(array $item, Category $category, string $type, array $sizes, DemoMedia $media): void
    {
        $slug = Mapper::slugFor($item);
        $photoUrl = $item['images'][0] ?? $item['thumbnail'] ?? null;

        $product = Product::updateOrCreate(['slug' => $slug], [
            ...Mapper::attributes($item, $category->id, $type, $sizes),
            'image' => $media->download($photoUrl, $slug, DemoMedia::DUMMYJSON_CDN),
            'images' => $this->downloadExtraPhotos($item, $slug, $media),
        ]);

        $this->replaceStock($product, $sizes, Mapper::stockPerSize((int) ($item['stock'] ?? 0), count($sizes)));
    }

    private function kidsDepartment(): Category
    {
        return Category::firstOrCreate(['slug' => Str::slug(KidsCatalogue::DEPARTMENT)], ['name' => KidsCatalogue::DEPARTMENT, 'position' => KidsCatalogue::POSITION]);
    }

    /** The kids' pieces DummyJSON doesn't have; their photos come from Openverse afterwards. */
    private function importKids(): int
    {
        $category = $this->kidsDepartment();

        foreach (KidsCatalogue::PRODUCTS as $piece) {
            [$colour, $hex] = $piece['colour'];
            $product = Product::updateOrCreate(['slug' => Mapper::SLUG_PREFIX.Str::slug($piece['name'])], [
                'category_id' => $category->id,
                'name' => $piece['name'],
                'type' => $piece['type'],
                'description' => $piece['description'],
                'materials' => $piece['materials'],
                'price' => $piece['price'],
                'compare_at_price' => null,
                'badge' => 'new',
                'colours' => [['name' => $colour, 'hex' => $hex]],
                'sizes' => $piece['sizes'],
                'swatch' => $hex,
                'is_active' => true,
            ]);
            $this->replaceStock($product, $piece['sizes'], KidsCatalogue::STOCK_PER_SIZE);
        }

        $this->line(sprintf('  %-18s %d products', 'kids (local)', count(KidsCatalogue::PRODUCTS)));

        return count(KidsCatalogue::PRODUCTS);
    }

    /**
     * DummyJSON's other photos of the product (up to three), for the gallery.
     *
     * @param  array<string, mixed>  $item
     * @return list<string>
     */
    private function downloadExtraPhotos(array $item, string $slug, DemoMedia $media): array
    {
        $urls = array_slice(array_values($item['images'] ?? []), 1, self::EXTRA_PHOTOS);

        return array_values(array_filter(array_map(
            fn (string $url, int $index) => $media->download($url, $slug.'-'.($index + 2), DemoMedia::DUMMYJSON_CDN),
            $urls,
            array_keys($urls),
        )));
    }

    /** @param  list<string>  $sizes */
    private function replaceStock(Product $product, array $sizes, int $perSize): void
    {
        $colour = $product->colours[0]['name'];

        $product->stockLevels()->whereNotIn('size', $sizes)->delete();
        foreach ($sizes as $size) {
            $product->stockLevels()->updateOrCreate(['colour' => $colour, 'size' => $size], ['on_hand' => $perSize]);
        }
    }

    /** Give every active product without a photo an openly licensed one from Openverse. */
    private function fillMissingPhotos(DemoMedia $media, OpenversePhotoFinder $finder): void
    {
        $products = Product::active()->whereNull('image')->orderBy('id')->get();
        if ($products->isEmpty()) {
            return;
        }

        $credits = new PhotoCredits($media);
        $found = $products->filter(fn (Product $product) => $this->addPhoto($product, $media, $finder, $credits))->count();
        $credits->save();

        $this->info("Added Openverse photos to {$found} of {$products->count()} products without one (credits in ".PhotoCredits::PATH.').');
    }

    /** Try the finder's candidates in order until one downloads; true if the product got a photo. */
    private function addPhoto(Product $product, DemoMedia $media, OpenversePhotoFinder $finder, PhotoCredits $credits): bool
    {
        foreach ($finder->candidates($product, $credits->usedUrls()) as $result) {
            $path = $media->download($result['url'] ?? null, 'photo-'.$product->slug);
            if ($path !== null) {
                $product->update(['image' => $path]);
                $credits->record($product->slug, $product->name, $result);

                return true;
            }
        }

        return false;
    }

    /** Feature a mix across product types so the home gallery shows photos. */
    private function featureDemoProducts(int $count): void
    {
        if ($count <= 0) {
            return;
        }

        $picks = $this->demoProducts()->active()->whereNotNull('image')->get()
            ->groupBy('type')
            ->flatMap(fn ($sameType) => $sameType->take(1))
            ->take($count);

        // The home page shows the newest featured products first, so these lead the
        // gallery without un-featuring the real catalogue (which returns on --remove).
        Product::query()->whereKey($picks->pluck('id'))->update(['is_featured' => true]);
    }

    /** Demo pieces given a launch date, so the home page's Coming soon row has something in it. */
    private const DEMO_LAUNCHES = ['demo-tartan-dress-166', 'demo-marni-red-black-suit-181', 'demo-golden-shoes-woman-187', 'demo-heshe-womens-leather-bag-173'];

    /**
     * Puts the demo launches on sale over the coming weeks, one per week on
     * Wednesdays at 9am (unless they already have a date still to come). Other
     * dates can be set with shop:launch.
     */
    private function scheduleDemoLaunches(): void
    {
        $first = now()->next('Wednesday')->setTime(9, 0);

        foreach (self::DEMO_LAUNCHES as $week => $slug) {
            $product = Product::firstWhere('slug', $slug);
            if ($product && ! $product->launches_at?->isFuture()) {
                $product->update(['launches_at' => $first->copy()->addWeeks($week)]);
            }
        }
    }

    private function removeDemoProducts(DemoMedia $media): void
    {
        $products = $this->demoProducts()->get();

        foreach ($products as $product) {
            collect([$product->image, ...($product->images ?? [])])->each(fn (?string $path) => $media->delete($path));
            // Order lines keep the product's name; their link to it is cleared.
            $product->delete();
        }

        $this->info("Removed {$products->count()} demo products.");
        ProductController::forgetRelatedCaches();
    }

    /** Take the sourced photos off the real catalogue, back to its cloth placeholders. */
    private function removeSourcedPhotos(DemoMedia $media): int
    {
        $products = Product::query()->where('image', 'like', DemoMedia::SOURCED_PREFIX.'%')->get();

        foreach ($products as $product) {
            $media->delete($product->image);
            $product->update(['image' => null]);
        }
        (new PhotoCredits($media))->clear();

        return $products->count();
    }

    /** @return Builder<Product> */
    private function demoProducts()
    {
        return Product::query()->where('slug', 'like', Mapper::SLUG_PREFIX.'%');
    }
}
