<?php

namespace Tests\Feature\Account;

use App\Enums\FulfilmentStatus;
use App\Models\Order;
use App\Models\ProductRating;
use App\Models\User;
use App\Payments\PaymentGateway;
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
            ->assertInertia(fn (Assert $page) => $page->where("ratings.{$productId}", 5)->where('order.items.0.productId', $productId));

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
}
