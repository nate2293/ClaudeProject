<?php

namespace Tests\Feature\Shop;

use App\Mail\BackInStock;
use App\Models\Product;
use App\Models\StockAlert;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class StockAlertsTest extends TestCase
{
    use RefreshDatabase;

    private Product $jumper;

    protected function setUp(): void
    {
        parent::setUp();

        Mail::fake();
        $this->jumper = Product::factory()->create(['name' => 'Merino Jumper', 'slug' => 'merino-jumper', 'colours' => [['name' => 'Navy', 'hex' => '#28324a']], 'sizes' => ['S', 'M']]);
        $this->jumper->stockLevels()->where('size', 'M')->update(['on_hand' => 0]);
    }

    private function signUp(array $overrides = [])
    {
        return $this->post(route('stock-alerts.store'), ['product_id' => $this->jumper->id, 'colour' => 'Navy', 'size' => 'M', 'email' => 'Jane@Example.com', ...$overrides]);
    }

    public function test_a_shopper_can_ask_to_be_told_when_a_size_is_back()
    {
        $this->signUp()->assertRedirect()->assertSessionHas('success'); // Jane@Example.com, stored lower-case
        $this->signUp(['email' => 'jane@example.com']); // twice: one alert

        $this->assertSame(1, StockAlert::count());
        $this->assertDatabaseHas('stock_alerts', ['email' => 'jane@example.com', 'colour' => 'Navy', 'size' => 'M', 'notified_at' => null]);
    }

    public function test_colours_and_sizes_must_belong_to_the_product()
    {
        $this->signUp(['email' => 'jane@example.com', 'size' => 'XXL'])->assertSessionHasErrors('size');
        $this->signUp(['email' => 'jane@example.com', 'colour' => 'Pink'])->assertSessionHasErrors('colour');
        $this->signUp(['email' => 'not-an-email'])->assertSessionHasErrors('email');
        $this->assertSame(0, StockAlert::count());
    }

    public function test_each_alert_is_emailed_once_when_its_variant_is_back()
    {
        $this->signUp(['email' => 'jane@example.com']);
        $this->artisan('shop:notify-restocks')->expectsOutputToContain('Sent 0')->assertSuccessful();
        Mail::assertNothingQueued();

        $this->jumper->stockLevels()->where('size', 'M')->update(['on_hand' => 3]);
        $this->artisan('shop:notify-restocks')->expectsOutputToContain('Sent 1')->assertSuccessful();
        $this->artisan('shop:notify-restocks')->expectsOutputToContain('Sent 0'); // not twice

        Mail::assertQueued(BackInStock::class, fn (BackInStock $mail) => $mail->hasTo('jane@example.com') && $mail->alert->size === 'M');
        Mail::assertQueued(BackInStock::class, 1);
    }

    public function test_restocking_with_the_stock_command_sends_alerts_straight_away()
    {
        $this->signUp(['email' => 'jane@example.com']);

        $this->artisan('shop:stock', ['product' => 'merino-jumper', 'quantity' => 5, '--size' => 'M'])->assertSuccessful();

        Mail::assertQueued(BackInStock::class, 1);
    }

    public function test_the_email_names_the_variant_and_has_a_one_click_stop_link()
    {
        $this->signUp(['email' => 'jane@example.com']);
        $alert = StockAlert::first();

        $html = (new BackInStock($alert))->render();
        $this->assertStringContainsString('Merino Jumper', $html);
        $this->assertStringContainsString('Navy, size M', $html);
        $this->assertStringContainsString(route('stock-alerts.destroy', $alert->token), $html);

        $this->get(route('stock-alerts.destroy', $alert->token))->assertOk();
        $this->assertSame(0, StockAlert::count());
        $this->get(route('stock-alerts.destroy', str_repeat('x', 64)))->assertOk(); // unknown token: a polite page
    }
}
