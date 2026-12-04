<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ErrorPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_unknown_address_shows_the_shops_404_page_with_the_shopper_signed_in()
    {
        $user = User::factory()->create();

        $this->actingAs($user)->get('/no-such-page')
            ->assertNotFound()
            ->assertInertia(fn (Assert $page) => $page
                ->component('errors/error')
                ->where('status', 404)
                ->where('auth.user.id', $user->id)
                ->has('navigation'));
    }

    public function test_a_missing_product_shows_the_404_page()
    {
        $this->get(route('products.show', 'no-such-piece'))
            ->assertNotFound()
            ->assertInertia(fn (Assert $page) => $page->component('errors/error')->has('navigation'));
    }

    public function test_json_requests_keep_a_json_404()
    {
        $this->getJson('/no-such-page')->assertNotFound()->assertJsonStructure(['message']);
    }
}
