<?php

namespace Tests\Unit\Demo;

use App\Demo\DummyJsonProductMapper as Mapper;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

class DummyJsonProductMapperTest extends TestCase
{
    public static function colourTitles(): array
    {
        return [
            'first colour named wins' => ['Blue & Black Check Shirt', ['Blue', '#2f4f7f']],
            'later colour word' => ['Classic Black Heels', ['Black', '#1f1f1f']],
            'American spelling shown British' => ['Gray Hoodie', ['Grey', '#8a8a8a']],
            'whole words only' => ['Redwood Tote', ['As pictured', '#c8c3bb']],
            'no colour' => ['Leather Tote', ['As pictured', '#c8c3bb']],
        ];
    }

    #[DataProvider('colourTitles')]
    public function test_the_colour_comes_from_the_title(string $title, array $expected)
    {
        $this->assertSame($expected, Mapper::colourFor($title));
    }

    public function test_only_bigger_discounts_become_sale_prices()
    {
        $this->assertSame(3500, Mapper::compareAtPrice(2999, 15.35));
        $this->assertNull(Mapper::compareAtPrice(5900, 2));
        $this->assertNull(Mapper::compareAtPrice(5900, 100), 'A 100% discount has no original price.');
    }

    public function test_stock_is_spread_over_sizes_without_rounding_to_sold_out()
    {
        $this->assertSame(7, Mapper::stockPerSize(38, 5));
        $this->assertSame(1, Mapper::stockPerSize(3, 6));
        $this->assertSame(0, Mapper::stockPerSize(0, 6));
        $this->assertSame(0, Mapper::stockPerSize(10, 0));
    }

    public function test_attributes_and_slug()
    {
        $item = ['id' => 83, 'title' => 'Blue & Black Check Shirt', 'description' => 'A check shirt.', 'price' => 29.99, 'discountPercentage' => 15.35];

        $this->assertSame('demo-blue-black-check-shirt-83', Mapper::slugFor($item));
        $this->assertSame([
            'category_id' => 4, 'name' => 'Blue & Black Check Shirt', 'type' => 'Shirts', 'description' => 'A check shirt.',
            'materials' => null, 'price' => 2999, 'compare_at_price' => 3500, 'badge' => 'sale',
            'colours' => [['name' => 'Blue', 'hex' => '#2f4f7f']], 'sizes' => ['S', 'M'], 'swatch' => '#2f4f7f', 'is_active' => true,
        ], Mapper::attributes($item, 4, 'Shirts', ['S', 'M']));
    }
}
