<?php

namespace Tests\Feature\Shop;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CatalogueTest extends TestCase
{
    use RefreshDatabase;

    private Category $women;

    private Category $men;

    protected function setUp(): void
    {
        parent::setUp();

        $this->women = Category::factory()->create(['name' => 'Women', 'slug' => 'women']);
        $this->men = Category::factory()->create(['name' => 'Men', 'slug' => 'men']);
    }

    public function test_category_page_only_lists_that_categorys_active_products()
    {
        Product::factory()->for($this->women)->count(2)->create();
        Product::factory()->for($this->women)->inactive()->create();
        Product::factory()->for($this->men)->create();

        $this->get(route('shop.category', $this->women))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('shop/index')
                ->where('category.slug', 'women')
                ->has('products.data', 2)
                ->where('products.meta.total', 2));
    }

    public function test_unknown_category_returns_404()
    {
        $this->get('/shop/kids')->assertNotFound();
    }

    public function test_shop_can_be_filtered_by_type_sale_and_search()
    {
        Product::factory()->for($this->women)->create(['name' => 'Merino Jumper', 'type' => 'Knitwear', 'price' => 8900]);
        Product::factory()->for($this->men)->onSale(9000)->create(['name' => 'Linen Shirt', 'type' => 'Shirts', 'price' => 6000]);

        $this->get(route('shop.index', ['type' => 'Knitwear']))
            ->assertInertia(fn (Assert $page) => $page->has('products.data', 1)->where('products.data.0.name', 'Merino Jumper'));

        $this->get(route('shop.index', ['sale' => 1]))
            ->assertInertia(fn (Assert $page) => $page->has('products.data', 1)->where('products.data.0.name', 'Linen Shirt'));

        $this->get(route('shop.index', ['q' => 'merino']))
            ->assertInertia(fn (Assert $page) => $page->has('products.data', 1)->where('filters.q', 'merino'));
    }

    public function test_products_can_be_sorted_by_price()
    {
        Product::factory()->for($this->women)->create(['price' => 5000]);
        Product::factory()->for($this->women)->create(['price' => 2000]);

        $this->get(route('shop.index', ['sort' => 'price-asc']))
            ->assertInertia(fn (Assert $page) => $page->where('products.data.0.price', 2000));

    }

    public function test_malformed_filters_fall_back_to_defaults_instead_of_redirecting()
    {
        Product::factory()->for($this->women)->create();

        $this->get('/shop?sort=nonsense&sale=maybe&q[]=array&type='.str_repeat('x', 500))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('filters.sort', 'featured')
                ->where('filters.sale', false)
                ->where('filters.q', null)
                ->where('filters.type', str_repeat('x', 50)));
    }

    public function test_search_treats_wildcard_characters_literally()
    {
        Product::factory()->for($this->women)->create(['name' => '100% Linen Shirt', 'description' => 'Plain.']);
        Product::factory()->for($this->women)->create(['name' => 'Wool Jumper', 'description' => 'Warm.']);
        Product::factory()->for($this->women)->create(['name' => 'Snake_Case Tee', 'description' => 'Odd.']);

        $this->get(route('shop.index', ['q' => '100%']))
            ->assertInertia(fn (Assert $page) => $page->has('products.data', 1)->where('products.data.0.name', '100% Linen Shirt'));

        $this->get(route('shop.index', ['q' => '%']))->assertInertia(fn (Assert $page) => $page->has('products.data', 1));
        $this->get(route('shop.index', ['q' => '_']))->assertInertia(fn (Assert $page) => $page->has('products.data', 1));
        $this->get(route('shop.index', ['q' => '!']))->assertInertia(fn (Assert $page) => $page->has('products.data', 0));
    }

    public function test_product_page_shows_product_and_related_items()
    {
        $product = Product::factory()->for($this->women)->create();
        Product::factory()->for($this->women)->count(2)->create();

        $this->get(route('products.show', $product))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('products/show')
                ->where('product.slug', $product->slug)
                ->where('product.category.slug', 'women')
                ->has('related', 2));
    }

    public function test_inactive_product_page_returns_404()
    {
        $product = Product::factory()->for($this->women)->inactive()->create();

        $this->get(route('products.show', $product))->assertNotFound();
    }

    public function test_info_pages_render()
    {
        foreach (['delivery', 'returns', 'size-guide', 'contact', 'about', 'privacy', 'terms'] as $page) {
            $this->get(route("pages.{$page}"))->assertOk()->assertInertia(fn (Assert $p) => $p->component("info/{$page}"));
        }

        // Help & FAQs lives at /help.
        $this->get(route('pages.faq'))->assertOk()->assertInertia(fn (Assert $p) => $p->component('info/faq'));
    }

    public function test_products_can_be_filtered_by_colour_size_and_price()
    {
        $navy = Product::factory()->for($this->women)->create(['name' => 'Navy Jumper', 'price' => 8900, 'colours' => [['name' => 'Navy', 'hex' => '#28324a']], 'sizes' => ['S', 'M']]);
        $oat = Product::factory()->for($this->women)->create(['name' => 'Oat Jumper', 'price' => 4500, 'colours' => [['name' => 'Oat', 'hex' => '#d8cbb6']], 'sizes' => ['M', 'L']]);
        $oat->stockLevels()->where('size', 'L')->update(['on_hand' => 0]);

        $names = fn (array $query) => collect($this->get(route('shop.index', $query))->viewData('page')['props']['products']['data'])->pluck('name')->sort()->values()->all();

        $this->assertSame(['Navy Jumper'], $names(['colour' => 'Navy']));
        $this->assertSame(['Navy Jumper', 'Oat Jumper'], $names(['size' => 'M']));
        $this->assertSame([], $names(['size' => 'L']), 'A size must be in stock to match.');
        $this->assertSame(['Oat Jumper'], $names(['max' => 50]));
        $this->assertSame(['Navy Jumper'], $names(['min' => 50, 'max' => 100]));
        $this->assertSame(['Navy Jumper', 'Oat Jumper'], $names(['min' => 'cheap']), 'Nonsense prices are ignored.');
    }

    public function test_filter_options_come_from_the_products_in_view()
    {
        Product::factory()->for($this->women)->create(['price' => 4500, 'colours' => [['name' => 'Oat', 'hex' => '#d8cbb6']], 'sizes' => ['XL', 'S', 'M']]);
        Product::factory()->for($this->women)->create(['price' => 8999, 'colours' => [['name' => 'Navy', 'hex' => '#28324a']], 'sizes' => ['UK 10', 'UK 9']]);
        Product::factory()->for($this->men)->create(['colours' => [['name' => 'Rust', 'hex' => '#a0522d']]]);

        $this->get(route('shop.category', $this->women))
            ->assertInertia(fn (Assert $page) => $page
                ->where('colours', [['name' => 'Navy', 'hex' => '#28324a'], ['name' => 'Oat', 'hex' => '#d8cbb6']])
                ->where('sizes', ['S', 'M', 'XL', 'UK 9', 'UK 10'])
                ->where('priceRange', ['min' => 45, 'max' => 90])
                ->where('filters.colour', null));
    }
}
