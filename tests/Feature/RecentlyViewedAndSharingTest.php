<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\SharedList;
use App\Models\User;
use App\Shop\RecentlyViewed;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class RecentlyViewedAndSharingTest extends TestCase
{
    use RefreshDatabase;

    private function products(int $count)
    {
        return Product::factory()->count($count)->for(Category::factory())->create();
    }

    public function test_product_pages_show_the_pieces_viewed_before_newest_first()
    {
        [$a, $b, $c] = $this->products(3);

        $this->get(route('products.show', $a))->assertInertia(fn (Assert $page) => $page->has('recentlyViewed', 0));
        $this->get(route('products.show', $b));
        $this->get(route('products.show', $a)); // Seen again: moves to the front, not added twice.

        $this->get(route('products.show', $c))
            ->assertInertia(fn (Assert $page) => $page->where('recentlyViewed', fn ($products) => collect($products)->pluck('id')->all() === [$a->id, $b->id]));
    }

    public function test_the_cart_shows_recently_viewed_without_whats_in_it_or_off_sale()
    {
        [$inCart, $viewed, $retired] = $this->products(3);
        foreach ([$inCart, $viewed, $retired] as $product) {
            $this->get(route('products.show', $product));
        }
        $retired->update(['is_active' => false]);
        $this->post(route('cart.lines.store'), ['product_id' => $inCart->id, 'colour' => $inCart->colours[0]['name'], 'size' => $inCart->sizes[0], 'quantity' => 1]);

        $this->get(route('cart.index'))
            ->assertInertia(fn (Assert $page) => $page->where('recentlyViewed', fn ($products) => collect($products)->pluck('id')->all() === [$viewed->id]));
    }

    public function test_the_list_is_capped()
    {
        foreach ($this->products(RecentlyViewed::LIMIT + 3) as $product) {
            $this->get(route('products.show', $product));
        }

        $this->assertCount(RecentlyViewed::LIMIT, session('recently_viewed'));
    }

    public function test_saved_items_can_be_shared_as_a_link_anyone_can_open()
    {
        [$a, $b] = $this->products(2);
        $user = User::factory()->create(['name' => 'Priya Shah']);
        $this->actingAs($user)->post(route('saved.store'), ['product_id' => $a->id]);
        $this->actingAs($user)->post(route('saved.store'), ['product_id' => $b->id]);

        $this->actingAs($user)->post(route('saved.share'))->assertSessionHas('share_url');
        $url = session('share_url');
        $list = SharedList::sole();
        $this->assertSame('Priya', $list->from_name);
        $this->assertSame(32, strlen($list->token));

        // Sharing the same list again reuses the link.
        $this->actingAs($user)->post(route('saved.share'));
        $this->assertSame(1, SharedList::count());

        auth()->logout();
        $this->get($url)->assertOk()->assertInertia(fn (Assert $page) => $page
            ->component('saved/shared')
            ->where('fromName', 'Priya')
            ->has('products', 2));

        $this->get(route('saved.shared', 'not-a-real-token'))->assertNotFound();
    }

    public function test_an_empty_list_cannot_be_shared_and_old_links_are_pruned()
    {
        $this->post(route('saved.share'))->assertSessionHas('error');
        $this->assertSame(0, SharedList::count());

        $old = SharedList::create(['product_ids' => [1]]);
        $old->forceFill(['created_at' => now()->subDays(SharedList::KEEP_DAYS + 1)])->save();
        $this->artisan('model:prune', ['--model' => [SharedList::class]]);
        $this->assertSame(0, SharedList::count());
    }
}
