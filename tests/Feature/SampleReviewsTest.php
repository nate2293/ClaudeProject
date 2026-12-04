<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use App\Models\ProductRating;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class SampleReviewsTest extends TestCase
{
    use RefreshDatabase;

    public function test_sample_reviews_show_as_testimonials_and_can_be_removed()
    {
        Product::factory()->count(6)->for(Category::factory())->create(['image' => 'products/x.jpg']);
        $customer = User::factory()->create();

        $this->artisan('shop:sample-reviews')->assertSuccessful();
        $this->artisan('shop:sample-reviews')->assertSuccessful(); // Running again replaces them.
        $this->assertSame(6, ProductRating::count());
        $this->get(route('home'))->assertInertia(fn (Assert $page) => $page->has('testimonials', 6));

        $this->artisan('shop:sample-reviews', ['--remove' => true])->assertSuccessful();
        $this->assertSame(0, ProductRating::count());
        $this->assertTrue($customer->exists());
        $this->assertSame(1, User::count());
    }

    public function test_it_refuses_to_run_on_a_production_site()
    {
        Product::factory()->for(Category::factory())->create(['image' => 'products/x.jpg']);
        $this->app->detectEnvironment(fn () => 'production');

        $this->artisan('shop:sample-reviews')->assertFailed();
        $this->assertSame(0, ProductRating::count());
    }
}
