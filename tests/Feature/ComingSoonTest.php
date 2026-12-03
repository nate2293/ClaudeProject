<?php

namespace Tests\Feature;

use App\Mail\ProductLaunched;
use App\Models\Category;
use App\Models\LaunchAlert;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ComingSoonTest extends TestCase
{
    use RefreshDatabase;

    private function upcoming(string $when = '+1 week'): Product
    {
        return Product::factory()->for(Category::factory())->create(['launches_at' => now()->modify($when)]);
    }

    public function test_coming_soon_pieces_are_on_the_home_page_but_not_in_the_shop()
    {
        $upcoming = $this->upcoming();
        $onSale = Product::factory()->for(Category::factory())->create();

        $this->get(route('home'))->assertInertia(fn (Assert $page) => $page
            ->has('comingSoon', 1)
            ->where('comingSoon.0.id', $upcoming->id)
            ->whereNot('comingSoon.0.launchesAt', null)
            ->where('newIn', fn ($products) => collect($products)->pluck('id')->doesntContain($upcoming->id)));

        $this->get(route('products.show', $upcoming))->assertNotFound();
        $this->get(route('products.show', $onSale))->assertOk();
        $this->get(route('shop.index'))->assertInertia(fn (Assert $page) => $page->where('products.data', fn ($products) => collect($products)->pluck('id')->doesntContain($upcoming->id)));
    }

    public function test_coming_soon_pieces_cannot_be_added_to_the_bag()
    {
        $upcoming = $this->upcoming();

        $this->post(route('cart.lines.store'), [
            'product_id' => $upcoming->id,
            'colour' => $upcoming->colours[0]['name'],
            'size' => $upcoming->sizes[0],
            'quantity' => 1,
        ])->assertSessionHasErrors('product_id');
    }

    public function test_shoppers_get_one_email_when_a_piece_launches()
    {
        Mail::fake();
        $upcoming = $this->upcoming();

        $this->post(route('launch-alerts.store'), ['product_id' => $upcoming->id, 'email' => ' Fan@Example.com '])
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success');
        $this->assertSame('fan@example.com', LaunchAlert::sole()->email);

        $this->artisan('shop:notify-launches')->assertSuccessful();
        Mail::assertNothingQueued();

        $this->travelTo(now()->addWeek()->addMinute());
        $this->get(route('products.show', $upcoming))->assertOk();

        $this->artisan('shop:notify-launches')->assertSuccessful();
        $this->artisan('shop:notify-launches')->assertSuccessful();
        Mail::assertQueued(ProductLaunched::class, 1);
        Mail::assertQueued(ProductLaunched::class, fn ($mail) => $mail->hasTo('fan@example.com'));
    }

    public function test_alerts_are_only_for_coming_soon_pieces_and_can_be_stopped()
    {
        $onSale = Product::factory()->for(Category::factory())->create();
        $this->post(route('launch-alerts.store'), ['product_id' => $onSale->id, 'email' => 'fan@example.com'])->assertNotFound();

        $alert = LaunchAlert::create(['email' => 'fan@example.com', 'product_id' => $this->upcoming()->id]);
        $this->get(route('launch-alerts.destroy', $alert->token))->assertInertia(fn (Assert $page) => $page->where('state', 'alert-stopped'));
        $this->assertSame(0, LaunchAlert::count());
    }

    public function test_the_launch_command_sets_and_clears_the_date()
    {
        $product = Product::factory()->for(Category::factory())->create(['slug' => 'wax-jacket']);

        $this->artisan('shop:launch', ['product' => 'wax-jacket', 'when' => '+2 weeks'])->assertSuccessful();
        $this->assertTrue($product->refresh()->launches_at->isFuture());
        $this->assertFalse($product->isAvailable());

        $this->artisan('shop:launch', ['product' => 'wax-jacket', 'when' => '2020-01-01'])->assertFailed();

        $this->artisan('shop:launch', ['product' => 'wax-jacket', '--now' => true])->assertSuccessful();
        $this->assertTrue($product->refresh()->isAvailable());
    }
}
