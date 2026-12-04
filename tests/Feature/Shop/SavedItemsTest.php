<?php

namespace Tests\Feature\Shop;

use App\Models\Product;
use App\Models\SavedItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SavedItemsTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_can_save_and_remove_items_in_their_session()
    {
        $jumper = Product::factory()->create(['name' => 'Merino Jumper']);

        $this->post(route('saved.store'), ['product_id' => $jumper->id])->assertRedirect()->assertSessionHas('saved', fn ($saved) => $saved['action'] === 'saved' && $saved['name'] === 'Merino Jumper' && $saved['productId'] === $jumper->id);
        $this->get(route('home'))->assertInertia(fn (Assert $page) => $page->where('saved', [$jumper->id]));
        $this->assertSame(0, SavedItem::count(), 'Guests are kept in the session, not the database.');

        $this->delete(route('saved.destroy', $jumper))->assertRedirect()
            ->assertSessionHas('saved', fn ($saved) => $saved['action'] === 'removed' && $saved['productId'] === $jumper->id);
        $this->get(route('home'))->assertInertia(fn (Assert $page) => $page->where('saved', []));
    }

    public function test_signed_in_customers_save_to_their_account()
    {
        $user = User::factory()->create();
        $jumper = Product::factory()->create();

        $this->actingAs($user)->post(route('saved.store'), ['product_id' => $jumper->id]);
        $this->actingAs($user)->post(route('saved.store'), ['product_id' => $jumper->id]); // twice: still once

        $this->assertSame(1, SavedItem::where('user_id', $user->id)->count());
        $this->actingAs($user)->get(route('home'))->assertInertia(fn (Assert $page) => $page->where('saved', [$jumper->id]));
    }

    public function test_items_saved_as_a_guest_move_into_the_account_on_sign_in()
    {
        $user = User::factory()->create(['email' => 'jane@example.com']);
        $jumper = Product::factory()->create();

        $this->post(route('saved.store'), ['product_id' => $jumper->id]);
        $this->post(route('login'), ['email' => 'jane@example.com', 'password' => 'password'])->assertRedirect();

        $this->assertTrue(SavedItem::where('user_id', $user->id)->where('product_id', $jumper->id)->exists());
    }

    public function test_a_whole_outfit_can_be_saved_and_is_grouped_on_the_page()
    {
        [$coat, $scarf] = Product::factory()->count(2)->create();
        $single = Product::factory()->create();
        $retired = Product::factory()->inactive()->create();

        $this->post(route('saved.outfit'), ['title' => 'Winter walk', 'product_ids' => [$coat->id, $scarf->id, $retired->id]])->assertRedirect();
        $this->post(route('saved.store'), ['product_id' => $single->id]);

        $this->get(route('saved.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('saved/index')
                ->has('items', 3)
                ->where('items.0.product.id', $single->id) // newest first
                ->where('items.0.outfit', null)
                ->where('items.1.outfit', 'Winter walk')
                ->where('items.2.outfit', 'Winter walk'));
    }

    public function test_inactive_or_unknown_products_cannot_be_saved()
    {
        $retired = Product::factory()->inactive()->create();

        $this->post(route('saved.store'), ['product_id' => $retired->id])->assertNotFound();
        $this->post(route('saved.store'), ['product_id' => 999999])->assertNotFound();
        $this->post(route('saved.outfit'), ['title' => 'x', 'product_ids' => [$retired->id]])->assertStatus(422);
    }
}
