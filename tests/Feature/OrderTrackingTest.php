<?php

namespace Tests\Feature;

use App\Enums\FulfilmentStatus;
use App\Mail\OrderDelivered;
use App\Mail\OrderShipped;
use App\Models\User;
use App\Payments\PaymentGateway;
use App\Shipping\Couriers;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\Concerns\CreatesOrders;
use Tests\Fakes\FakePaymentGateway;
use Tests\TestCase;

class OrderTrackingTest extends TestCase
{
    use CreatesOrders, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->app->instance(PaymentGateway::class, new FakePaymentGateway);
    }

    public function test_staff_move_an_order_along_and_the_customer_sees_each_step_with_a_tracking_link()
    {
        $user = User::factory()->create();
        $order = $this->paidOrder();
        $order->forceFill(['user_id' => $user->id])->save();
        $page = fn () => $this->actingAs($user)->get(route('account.orders.show', $order->reference));

        $page()->assertInertia(fn (Assert $p) => $p
            ->where('order.timeline.0.done', true)
            ->where('order.timeline.1.done', false)
            ->where('order.progress.steps', 4));

        $this->artisan('shop:fulfil', ['reference' => $order->reference, 'step' => 'shipped', '--carrier' => 'Royal Mail', '--tracking' => 'AB123456789GB'])
            ->assertSuccessful();

        $order->refresh();
        $this->assertSame(FulfilmentStatus::Shipped, $order->fulfilment_status);
        $this->assertNotNull($order->packed_at, 'Sending also counts as packed');

        $page()->assertInertia(fn (Assert $p) => $p
            ->where('order.timeline.2.done', true)
            ->whereNot('order.timeline.2.at', null)
            ->where('order.timeline.3.done', false)
            ->where('order.tracking.url', 'https://www.royalmail.com/track-your-item#/tracking-results/AB123456789GB')
            ->where('order.progress.title', 'On its way'));

        $this->artisan('shop:fulfil', ['reference' => strtolower($order->reference), 'step' => 'delivered'])->assertSuccessful();

        $page()->assertInertia(fn (Assert $p) => $p->where('order.timeline.3.done', true)->where('order.progress.title', 'Delivered'));
    }

    public function test_only_paid_orders_and_known_steps_can_be_fulfilled()
    {
        $pending = $this->placeOrder();

        $this->artisan('shop:fulfil', ['reference' => $pending->reference, 'step' => 'shipped'])->assertFailed();
        $this->artisan('shop:fulfil', ['reference' => $this->paidOrder()->reference, 'step' => 'lost'])->assertFailed();
        $this->artisan('shop:fulfil', ['reference' => 'NOPE', 'step' => 'packed'])->assertFailed();
    }

    public function test_the_customer_is_emailed_when_their_order_is_sent_and_when_it_arrives()
    {
        $order = $this->paidOrder();
        Mail::fake();
        $fulfil = fn (string $step, array $options = []) => $this->artisan('shop:fulfil', ['reference' => $order->reference, 'step' => $step, ...$options])->assertSuccessful();

        $fulfil('packed');
        Mail::assertNothingQueued();

        $fulfil('shipped', ['--carrier' => 'Royal Mail', '--tracking' => 'AB123456789GB']);
        Mail::assertQueued(OrderShipped::class, fn (OrderShipped $mail) => $mail->hasTo($order->email)
            && str_contains($mail->render(), 'https://www.royalmail.com/track-your-item#/tracking-results/AB123456789GB'));

        $fulfil('shipped');
        Mail::assertQueued(OrderShipped::class, 1);
        $fulfil('shipped', ['--tracking' => 'CD987654321GB']);
        Mail::assertQueued(OrderShipped::class, 2);

        $fulfil('delivered');
        $fulfil('delivered');
        Mail::assertQueued(OrderDelivered::class, 1);
    }

    public function test_delivering_straight_away_sends_one_email_and_no_email_keeps_quiet()
    {
        $user = User::factory()->create();
        $order = $this->paidOrder();
        $order->forceFill(['user_id' => $user->id])->save();
        Mail::fake();

        $this->artisan('shop:fulfil', ['reference' => $order->reference, 'step' => 'delivered'])->assertSuccessful();
        Mail::assertNotQueued(OrderShipped::class);
        Mail::assertQueued(OrderDelivered::class, fn (OrderDelivered $mail) => str_contains($mail->render(), route('account.orders.show', $order->reference)));

        $quiet = $this->paidOrder();
        $this->artisan('shop:fulfil', ['reference' => $quiet->reference, 'step' => 'shipped', '--no-email' => true])->assertSuccessful();
        Mail::assertQueued(OrderDelivered::class, 1);
        Mail::assertNotQueued(OrderShipped::class);
    }

    public function test_tracking_links_are_built_for_known_couriers_only()
    {
        $this->assertSame('https://track.dpd.co.uk/parcels/15501234567890', Couriers::trackingUrl('DPD Local', '15501234567890'));
        $this->assertSame('https://www.evri.com/track/parcel/H00A%201B/details', Couriers::trackingUrl('evri', ' H00A 1B '));
        $this->assertNull(Couriers::trackingUrl('Bob’s Vans', '123'));
        $this->assertNull(Couriers::trackingUrl('DPD', null));
    }

    public function test_the_orders_list_sends_every_order_day_for_the_calendar()
    {
        $user = User::factory()->create();
        $order = $this->paidOrder();
        $order->forceFill(['user_id' => $user->id, 'shipped_at' => now()->addDay(), 'fulfilment_status' => FulfilmentStatus::Shipped])->save();
        $someoneElses = $this->paidOrder();

        $this->actingAs($user)->get(route('account.orders'))->assertInertia(fn (Assert $p) => $p
            ->has('calendar', 2)
            ->where('calendar.0.kind', 'placed')
            ->where('calendar.0.reference', $order->reference)
            ->where('calendar.1.kind', 'sent')
            ->where('calendar.1.date', now()->addDay()->toDateString())
            ->where('calendar', fn ($events) => collect($events)->pluck('reference')->doesntContain($someoneElses->reference)));
    }
}
