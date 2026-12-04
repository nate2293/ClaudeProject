<?php

namespace Tests\Feature\Account;

use App\Enums\FulfilmentStatus;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductRating;
use App\Models\User;
use App\Payments\PaymentGateway;
use App\Ratings\Ratings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesOrders;
use Tests\Fakes\FakePaymentGateway;
use Tests\TestCase;

class RatingsTest extends TestCase
{
    use CreatesOrders, RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        $this->app->instance(PaymentGateway::class, new FakePaymentGateway);
        $this->user = User::factory()->create();
    }

    private function orderFor(User $user, bool $shipped = true): Order
    {
        $order = $this->paidOrder();
        $order->forceFill(['user_id' => $user->id] + ($shipped ? ['fulfilment_status' => FulfilmentStatus::Shipped, 'shipped_at' => now()] : []))->save();

        return $order->refresh()->load('items.product');
    }

    private function rate(int $productId, int $rating, ?User $user = null)
    {
        return $this->actingAs($user ?? $this->user)->post(route('account.ratings.store'), ['product_id' => $productId, 'rating' => $rating]);
    }

    public function test_a_customer_can_rate_change_and_clear_a_piece_they_received()
    {
        $order = $this->orderFor($this->user);
        $productId = $order->items->first()->product_id;

        $this->rate($productId, 4)->assertSessionHasNoErrors();
        $this->assertSame(4, ProductRating::sole()->rating);

        $this->rate($productId, 5);
        $this->assertSame(5, ProductRating::sole()->rating);

        $this->actingAs($this->user)->get(route('account.orders.show', $order->reference))
            ->assertInertia(fn (Assert $page) => $page->where("ratings.{$productId}", ['rating' => 5, 'review' => null])->where('order.items.0.productId', $productId));

        $this->rate($productId, 0);
        $this->assertSame(0, ProductRating::count());
    }

    public function test_pieces_can_only_be_rated_once_sent_and_only_by_the_buyer()
    {
        $unsent = $this->orderFor($this->user, shipped: false);
        $this->rate($unsent->items->first()->product_id, 3)->assertSessionHasErrors('rating');

        $this->actingAs($this->user)->get(route('account.orders.show', $unsent->reference))
            ->assertInertia(fn (Assert $page) => $page->where('ratings', null));

        $someoneElses = $this->orderFor(User::factory()->create());
        $this->rate($someoneElses->items->first()->product_id, 3)->assertSessionHasErrors('rating');

        $this->rate($unsent->items->first()->product_id, 6)->assertSessionHasErrors('rating');
        $this->assertSame(0, ProductRating::count());
    }

    public function test_guests_cannot_rate()
    {
        $this->post(route('account.ratings.store'), ['product_id' => 1, 'rating' => 5])->assertRedirect(route('login'));
    }

    public function test_the_product_page_shows_the_average_rating()
    {
        $order = $this->orderFor($this->user);
        $product = $order->items->first()->product;

        $this->get(route('products.show', $product))->assertInertia(fn (Assert $page) => $page->where('rating', null));

        ProductRating::create(['user_id' => $this->user->id, 'product_id' => $product->id, 'rating' => 5]);
        ProductRating::create(['user_id' => User::factory()->create()->id, 'product_id' => $product->id, 'rating' => 4]);

        $this->get(route('products.show', $product))
            ->assertInertia(fn (Assert $page) => $page->where('rating.average', 4.5)->where('rating.count', 2));
    }

    public function test_a_buyer_can_write_edit_and_remove_a_review_and_stars_keep_it()
    {
        $product = $this->orderFor($this->user)->items->first()->product;

        $this->actingAs($this->user)->post(route('account.ratings.store'), ['product_id' => $product->id, 'rating' => 4, 'review' => '  Soft and warm.  '])
            ->assertSessionHasNoErrors();
        $this->assertSame('Soft and warm.', ProductRating::sole()->review);

        // Changing just the stars keeps the words.
        $this->rate($product->id, 5);
        $this->assertSame(['rating' => 5, 'review' => 'Soft and warm.'], ProductRating::sole()->only('rating', 'review'));

        $this->actingAs($this->user)->post(route('account.ratings.store'), ['product_id' => $product->id, 'rating' => 5, 'review' => str_repeat('a', Ratings::REVIEW_MAX + 1)])
            ->assertSessionHasErrors('review');

        $this->actingAs($this->user)->post(route('account.ratings.store'), ['product_id' => $product->id, 'rating' => 5, 'review' => '']);
        $this->assertNull(ProductRating::sole()->review);
    }

    public function test_the_product_page_lists_reviews_by_first_name_and_initial_only()
    {
        $product = $this->orderFor($this->user)->items->first()->product;
        $this->user->update(['name' => 'Samira Kerr-Jones']);
        ProductRating::create(['user_id' => $this->user->id, 'product_id' => $product->id, 'rating' => 5, 'review' => 'Lovely cloth.']);
        ProductRating::create(['user_id' => User::factory()->create()->id, 'product_id' => $product->id, 'rating' => 3]);

        $this->get(route('products.show', $product))->assertInertia(fn (Assert $page) => $page
            ->has('reviews', 1)
            ->where('reviews.0.review', 'Lovely cloth.')
            ->where('reviews.0.author', 'Samira K.')
            ->where('rating.count', 2));

        $this->assertSame('Sam', Ratings::shortName('Sam'));
        $this->assertSame('A customer', Ratings::shortName(null));
    }

    public function test_listings_show_each_pieces_average_and_can_sort_by_it()
    {
        $order = $this->orderFor($this->user);
        $rated = $order->items->first()->product;
        $unrated = Product::factory()->for($rated->category)->create();
        ProductRating::create(['user_id' => $this->user->id, 'product_id' => $rated->id, 'rating' => 4]);

        $this->get(route('shop.index', ['sort' => 'rating']))->assertInertia(fn (Assert $page) => $page
            ->where('products.data.0.id', $rated->id)
            ->where('products.data.0.rating', ['average' => 4, 'count' => 1])
            ->where('products.data', fn ($products) => collect($products)->firstWhere('id', $unrated->id)['rating'] === null));
    }

    public function test_the_home_page_shows_only_real_good_reviews_with_words_as_testimonials()
    {
        $order = $this->orderFor($this->user);
        $product = $order->items->first()->product;
        $this->user->update(['name' => 'Priya Shah']);
        ProductRating::create(['user_id' => $this->user->id, 'product_id' => $product->id, 'rating' => 5, 'review' => 'Wonderful cloth.']);
        ProductRating::create(['user_id' => User::factory()->create()->id, 'product_id' => $product->id, 'rating' => 3, 'review' => 'It was fine.']);
        ProductRating::create(['user_id' => User::factory()->create()->id, 'product_id' => $product->id, 'rating' => 5]);
        $retired = Product::factory()->for($product->category)->create(['is_active' => false]);
        ProductRating::create(['user_id' => User::factory()->create()->id, 'product_id' => $retired->id, 'rating' => 5, 'review' => 'Gone now.']);

        $this->get(route('home'))->assertInertia(fn (Assert $page) => $page
            ->has('testimonials', 1)
            ->where('testimonials.0.review', 'Wonderful cloth.')
            ->where('testimonials.0.author', 'Priya S.')
            ->where('testimonials.0.product', $product->name));
    }
}
