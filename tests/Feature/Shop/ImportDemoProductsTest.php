<?php

namespace Tests\Feature\Shop;

use App\Demo\KidsCatalogue;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** The DummyJSON sample-data importer, with the API faked. */
class ImportDemoProductsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake(config('shop.media_disk'));

        Http::preventStrayRequests();
        Http::fake([
            'api.openverse.org/*' => Http::response(['results' => [[
                'title' => 'Wool scarf', 'url' => 'https://live.staticflickr.com/1/scarf.jpg', 'license' => 'by', 'license_version' => '2.0',
                'creator' => 'A. Photographer', 'foreign_landing_url' => 'https://www.flickr.com/photos/x/1',
            ]]]),
            'live.staticflickr.com/*' => Http::response('fake-photo-bytes', 200, ['Content-Type' => 'image/jpeg']),
            'dummyjson.com/products/category/mens-shirts*' => Http::response(['products' => [[
                'id' => 83, 'title' => 'Blue & Black Check Shirt', 'description' => 'A check shirt.',
                'price' => 29.99, 'discountPercentage' => 15.35, 'stock' => 38,
                'images' => ['https://cdn.dummyjson.com/product-images/mens-shirts/check/1.webp', 'https://cdn.dummyjson.com/product-images/mens-shirts/check/2.webp', 'https://cdn.dummyjson.com/product-images/mens-shirts/check/3.webp'],
            ]]]),
            'dummyjson.com/products/category/womens-bags*' => Http::response(['products' => [[
                'id' => 120, 'title' => 'Leather Tote', 'description' => 'A tote.',
                'price' => 59, 'discountPercentage' => 2, 'stock' => 7,
                'images' => ['https://cdn.dummyjson.com/product-images/womens-bags/tote/1.webp'],
            ]]]),
            'dummyjson.com/products/category/tops*' => Http::response(['products' => [[
                'id' => 163, 'title' => 'Girl Summer Dress', 'description' => 'A summer dress.',
                'price' => 19.99, 'discountPercentage' => 0, 'stock' => 10,
                'images' => ['https://cdn.dummyjson.com/product-images/tops/girl-summer-dress/1.webp'],
            ]]]),
            'dummyjson.com/products/category/*' => Http::response(['products' => []]),
            'cdn.dummyjson.com/*' => Http::response('fake-image-bytes', 200, ['Content-Type' => 'image/webp']),
        ]);
    }

    public function test_it_imports_clothing_with_photos_sizes_and_stock()
    {
        $this->artisan('shop:import-demo')->expectsOutputToContain('Imported '.(3 + count(KidsCatalogue::PRODUCTS)).' demo products')->assertSuccessful();

        $shirt = Product::where('slug', 'demo-blue-black-check-shirt-83')->firstOrFail();
        $this->assertSame('Men', $shirt->category->name);
        $this->assertSame('Shirts', $shirt->type);
        $this->assertSame(2999, $shirt->price);
        $this->assertSame(3500, $shirt->compare_at_price); // 15% off shown as a sale
        $this->assertSame([['name' => 'Blue', 'hex' => '#2f4f7f']], $shirt->colours);
        $this->assertSame(['S', 'M', 'L', 'XL', 'XXL'], $shirt->sizes);
        $this->assertSame(5, $shirt->stockLevels()->count());
        $this->assertSame(7, $shirt->stockLevels()->first()->on_hand); // 38 spread over 5 sizes
        Storage::disk(config('shop.media_disk'))->assertExists($shirt->image);
        $this->assertSame(['products/demo/demo-blue-black-check-shirt-83-2.webp', 'products/demo/demo-blue-black-check-shirt-83-3.webp'], $shirt->images);
        Storage::disk(config('shop.media_disk'))->assertExists($shirt->images[1]);

        $this->get(route('products.show', $shirt))->assertInertia(fn ($page) => $page->has('product.images', 3));
        $this->assertTrue($shirt->is_featured);

        $tote = Product::where('slug', 'demo-leather-tote-120')->firstOrFail();
        $this->assertSame('Accessories', $tote->category->name);
        $this->assertSame(['One size'], $tote->sizes);
        $this->assertNull($tote->compare_at_price); // small discount: full price
        $this->assertSame('As pictured', $tote->colours[0]['name']);
    }

    public function test_importing_twice_updates_rather_than_duplicates()
    {
        $this->artisan('shop:import-demo')->assertSuccessful();
        $this->artisan('shop:import-demo')->assertSuccessful();

        $this->assertSame(3 + count(KidsCatalogue::PRODUCTS), Product::where('slug', 'like', 'demo-%')->count());
    }

    public function test_production_asks_first_unless_forced()
    {
        $this->app->detectEnvironment(fn () => 'production');

        $this->artisan('shop:import-demo', ['--no-photos' => true])
            ->expectsConfirmation('This adds fake products to a production shop. Continue? (Use --force to skip this question.)', 'no')
            ->assertFailed();
        $this->assertSame(0, Product::count());

        // Forge's Commands tab can't answer questions, so --force goes ahead.
        $this->artisan('shop:import-demo', ['--no-photos' => true, '--force' => true])->assertSuccessful();
        $this->assertGreaterThan(0, Product::count());
    }

    public function test_kids_pieces_go_in_a_kids_department()
    {
        $this->artisan('shop:import-demo', ['--no-photos' => true])->assertSuccessful();

        $kids = Category::where('slug', 'kids')->firstOrFail();
        $this->assertSame(KidsCatalogue::POSITION, $kids->position);
        // Written kids' pieces, plus DummyJSON's girls' dress (listed under women's tops there).
        $this->assertSame(count(KidsCatalogue::PRODUCTS) + 1, $kids->products()->count());
        $dress = Product::where('slug', 'demo-girl-summer-dress-163')->firstOrFail();
        $this->assertTrue($dress->category->is($kids));
        $this->assertSame(KidsCatalogue::CLOTHING_SIZES, $dress->sizes);

        $raincoat = Product::where('slug', 'demo-kids-yellow-raincoat')->firstOrFail();
        $this->assertSame(KidsCatalogue::STOCK_PER_SIZE * count(KidsCatalogue::CLOTHING_SIZES), (int) $raincoat->stockLevels()->sum('on_hand'));
    }

    public function test_remove_deletes_only_demo_products_and_their_photos()
    {
        $real = Product::factory()->for(Category::factory())->create(['slug' => 'merino-jumper', 'is_featured' => true]);
        $this->artisan('shop:import-demo')->assertSuccessful();
        $image = Product::where('slug', 'like', 'demo-%')->first()->image;

        $this->artisan('shop:import-demo', ['--remove' => true])->expectsOutputToContain('Removed '.(3 + count(KidsCatalogue::PRODUCTS)).' demo products')->assertSuccessful();

        $this->assertSame(0, Product::where('slug', 'like', 'demo-%')->count());
        Storage::disk(config('shop.media_disk'))->assertMissing($image);
        $this->assertTrue($real->refresh()->is_featured, 'Real products keep their place on the home page.');
    }

    public function test_products_without_a_photo_get_an_openly_licensed_one_with_credits()
    {
        $scarf = Product::factory()->for(Category::factory())->create(['slug' => 'cashmere-scarf', 'name' => 'Cashmere Scarf', 'image' => null]);
        $disk = Storage::disk(config('shop.media_disk'));

        $this->artisan('shop:import-demo', ['--photos-only' => true])->expectsOutputToContain('Added Openverse photos to 1 of 1')->assertSuccessful();

        $this->assertSame('products/demo/photo-cashmere-scarf.jpg', $scarf->refresh()->image);
        $disk->assertExists($scarf->image);
        $credits = json_decode($disk->get('products/demo/CREDITS.json'), true);
        $this->assertSame(['product' => 'Cashmere Scarf', 'title' => 'Wool scarf', 'creator' => 'A. Photographer', 'licence' => 'BY 2.0', 'source' => 'https://www.flickr.com/photos/x/1', 'url' => 'https://live.staticflickr.com/1/scarf.jpg'], $credits['cashmere-scarf']);
        Http::assertSent(fn ($request) => str_contains($request->url(), 'api.openverse.org') && $request['q'] === 'Cashmere Scarf');

        // --remove puts the real product back to its cloth placeholder.
        $this->artisan('shop:import-demo', ['--remove' => true])->expectsOutputToContain('Removed 1 sourced photos')->assertSuccessful();
        $this->assertNull($scarf->refresh()->image);
        $disk->assertMissing('products/demo/photo-cashmere-scarf.jpg');
    }
}
