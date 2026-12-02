<?php

namespace Tests\Feature\Account;

use App\Enums\FulfilmentStatus;
use App\Enums\ReturnStatus;
use App\Mail\ReturnRequested;
use App\Mail\ReturnRequestedForShop;
use App\Models\Order;
use App\Models\ReturnRequest;
use App\Models\User;
use App\Payments\PaymentGateway;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesOrders;
use Tests\Fakes\FakePaymentGateway;
use Tests\TestCase;

class ReturnsTest extends TestCase
{
    use CreatesOrders, RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();

        Mail::fake();
        config(['shop.business.email' => 'shop@example.com', 'shop.business.address' => '1 Mill Lane, Leeds LS1 1AA']);
        $this->app->instance(PaymentGateway::class, new FakePaymentGateway);
        $this->user = User::factory()->create(['email' => 'customer@example.com']);
    }

    /** A paid order for the user, shipped $daysAgo days ago, with 2 of one item. */
    private function shippedOrder(int $daysAgo = 3): Order
    {
        $order = $this->paidOrder(quantity: 2);
        $order->forceFill(['user_id' => $this->user->id, 'fulfilment_status' => FulfilmentStatus::Shipped, 'shipped_at' => now()->subDays($daysAgo)])->save();

        return $order->refresh()->load('items');
    }

    private function requestReturn(Order $order, int $quantity = 1, string $reason = 'too_small', ?string $note = null)
    {
        return $this->actingAs($this->user)->post(route('account.returns.store', $order->reference), [
            'items' => [['id' => $order->items->first()->id, 'quantity' => $quantity, 'reason' => $reason]],
            'note' => $note,
        ]);
    }

    public function test_a_customer_can_return_items_from_a_shipped_order()
    {
        $order = $this->shippedOrder();

        $this->actingAs($this->user)->get(route('account.orders.show', $order->reference))
            ->assertInertia(fn (Assert $page) => $page->where('order.canReturn', true)->where('order.returns', []));
        $this->actingAs($this->user)->get(route('account.returns.create', $order->reference))
            ->assertInertia(fn (Assert $page) => $page->component('account/orders/return')->where('items.0.returnable', 2)->has('reasons', 7));

        $this->requestReturn($order, note: 'Lovely, just too snug.')
            ->assertRedirect(route('account.orders.show', $order->reference))
            ->assertSessionHas('success');

        $return = ReturnRequest::sole();
        $this->assertSame(ReturnStatus::Requested, $return->status);
        $this->assertSame(1, $return->items->sole()->quantity);
        $this->assertSame('Lovely, just too snug.', $return->note);
        Mail::assertQueued(ReturnRequested::class, fn ($mail) => $mail->hasTo('customer@example.com'));
        Mail::assertQueued(ReturnRequestedForShop::class, fn ($mail) => $mail->hasTo('shop@example.com'));

        $this->actingAs($this->user)->get(route('account.orders.show', $order->reference))
            ->assertInertia(fn (Assert $page) => $page->where('order.returns.0.reference', $return->reference)->where('order.returns.0.items', 1));
    }

    public function test_items_cant_be_returned_more_times_than_they_were_bought()
    {
        $order = $this->shippedOrder();

        $this->requestReturn($order, quantity: 2)->assertSessionHasNoErrors();
        $this->requestReturn($order, quantity: 1)->assertSessionHasErrors('items');
        $this->assertSame(1, ReturnRequest::count());

        // A rejected return frees its items again.
        ReturnRequest::sole()->update(['status' => ReturnStatus::Rejected]);
        $this->requestReturn($order, quantity: 1)->assertSessionHasNoErrors();
    }

    public function test_returns_need_a_shipped_order_within_the_window()
    {
        $late = $this->shippedOrder(daysAgo: 31);
        $this->requestReturn($late)->assertSessionHasErrors('items');
        $this->actingAs($this->user)->get(route('account.returns.create', $late->reference))->assertRedirect(route('account.orders.show', $late->reference));

        $notShipped = $this->paidOrder();
        $notShipped->forceFill(['user_id' => $this->user->id])->save();
        $this->requestReturn($notShipped->load('items'))->assertSessionHasErrors('items');

        $this->assertSame(0, ReturnRequest::count());
    }

    public function test_reasons_are_checked_and_other_peoples_orders_are_hidden()
    {
        $order = $this->shippedOrder();
        $this->requestReturn($order, reason: 'i-just-want-to')->assertSessionHasErrors('items.0.reason');

        $stranger = User::factory()->create();
        $this->actingAs($stranger)->post(route('account.returns.store', $order->reference), ['items' => [['id' => $order->items->first()->id, 'quantity' => 1, 'reason' => 'too_small']]])->assertNotFound();
        $this->assertSame(0, ReturnRequest::count());
    }

    public function test_the_customer_email_says_how_to_send_the_parcel()
    {
        $order = $this->shippedOrder();
        $this->requestReturn($order);
        $return = ReturnRequest::with('items.orderItem', 'order')->sole();

        $html = (new ReturnRequested($return))->render();

        $this->assertStringContainsString($return->reference, $html);
        $this->assertStringContainsString('Too small', $html);
        $this->assertStringContainsString('1 Mill Lane, Leeds LS1 1AA', $html);
        $this->assertStringContainsString('within 14 days', $html);
    }

    public function test_staff_move_a_return_on_with_the_command()
    {
        $order = $this->shippedOrder();
        $this->requestReturn($order);
        $return = ReturnRequest::sole();

        $this->artisan('shop:return')->expectsOutputToContain($return->reference)->assertSuccessful();
        $this->artisan('shop:return', ['reference' => $return->reference, 'status' => 'received'])->assertSuccessful();
        $this->assertSame(ReturnStatus::Received, $return->refresh()->status);
        $this->assertNotNull($return->received_at);

        $this->artisan('shop:return', ['reference' => $return->reference, 'status' => 'refunded'])->assertSuccessful();
        $this->assertNotNull($return->refresh()->resolved_at);
        $this->artisan('shop:return', ['reference' => $return->reference, 'status' => 'nonsense'])->assertFailed();
    }
}
