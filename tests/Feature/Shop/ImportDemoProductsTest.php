<?php

namespace Tests\Feature\Shop;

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

        Http::fake([
            'dummyjson.com/products/category/mens-shirts*' => Http::response(['products' => [[
                'id' => 83, 'title' => 'Blue & Black Check Shirt', 'description' => 'A check shirt.',
                'price' => 29.99, 'discountPercentage' => 15.35, 'stock' => 38,
                'images' => ['https://cdn.dummyjson.com/product-images/mens-shirts/check/1.webp'],
            ]]]),
            'dummyjson.com/products/category/womens-bags*' => Http::response(['products' => [[
                'id' => 120, 'title' => 'Leather Tote', 'description' => 'A tote.',
                'price' => 59, 'discountPercentage' => 2, 'stock' => 7,
                'images' => ['https://cdn.dummyjson.com/product-images/womens-bags/tote/1.webp'],
            ]]]),
            'dummyjson.com/products/category/*' => Http::response(['products' => []]),
            'cdn.dummyjson.com/*' => Http::response('fake-image-bytes', 200, ['Content-Type' => 'image/webp']),
        ]);
    }

    public function test_it_imports_clothing_with_photos_sizes_and_stock()
    {
        $this->artisan('shop:import-demo')->expectsOutputToContain('Imported 2 demo products')->assertSuccessful();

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

        $this->assertSame(2, Product::where('slug', 'like', 'demo-%')->count());
    }

    public function test_remove_deletes_only_demo_products_and_their_photos()
    {
        $real = Product::factory()->for(Category::factory())->create(['slug' => 'merino-jumper', 'is_featured' => true]);
        $this->artisan('shop:import-demo')->assertSuccessful();
        $image = Product::where('slug', 'like', 'demo-%')->first()->image;

        $this->artisan('shop:import-demo', ['--remove' => true])->expectsOutputToContain('Removed 2 demo products')->assertSuccessful();

        $this->assertSame(0, Product::where('slug', 'like', 'demo-%')->count());
        Storage::disk(config('shop.media_disk'))->assertMissing($image);
        $this->assertTrue($real->refresh()->is_featured, 'Real products keep their place on the home page.');
    }
}
