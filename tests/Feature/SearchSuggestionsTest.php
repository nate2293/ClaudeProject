<?php

namespace Tests\Feature;

use App\Http\Controllers\Shop\SearchSuggestionController;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SearchSuggestionsTest extends TestCase
{
    use RefreshDatabase;

    private function product(string $name, array $attributes = []): Product
    {
        return Product::factory()->for(Category::factory())->create(['name' => $name, 'description' => 'A plain piece.', 'type' => 'Shirts', ...$attributes]);
    }

    public function test_names_starting_with_the_term_come_first_then_word_starts_then_anywhere()
    {
        $this->product('Wellington Boots');
        $this->product('Relaxed Linen Shirt');
        $this->product('Linen Trousers');

        $this->getJson(route('search.suggestions', ['q' => 'LIN']))
            ->assertOk()
            ->assertJsonPath('total', 3)
            ->assertJsonPath('products.*.name', ['Linen Trousers', 'Relaxed Linen Shirt', 'Wellington Boots'])
            ->assertJsonStructure(['products' => [['id', 'name', 'type', 'price', 'compareAtPrice', 'image', 'swatch', 'href']]]);
    }

    public function test_only_pieces_on_sale_are_suggested_and_short_terms_find_nothing()
    {
        $this->product('Linen Shirt', ['is_active' => false]);
        $this->product('Linen Dress', ['launches_at' => now()->addWeek()]);
        $onSale = $this->product('Linen Scarf');

        $this->getJson(route('search.suggestions', ['q' => 'linen']))->assertJsonPath('products.*.id', [$onSale->id]);
        $this->getJson(route('search.suggestions', ['q' => 'l']))->assertExactJson(['products' => [], 'total' => 0]);
    }

    public function test_suggestions_are_capped_but_the_total_counts_every_match()
    {
        foreach (range(1, SearchSuggestionController::LIMIT + 2) as $n) {
            $this->product("Wool Jumper {$n}");
        }

        $this->getJson(route('search.suggestions', ['q' => 'wool']))
            ->assertJsonCount(SearchSuggestionController::LIMIT, 'products')
            ->assertJsonPath('total', SearchSuggestionController::LIMIT + 2);
    }

    public function test_wildcards_are_matched_literally()
    {
        $this->product('Linen Shirt');

        $this->getJson(route('search.suggestions', ['q' => '%%']))->assertJsonPath('total', 0);
    }
}
