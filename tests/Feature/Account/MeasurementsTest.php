<?php

namespace Tests\Feature\Account;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MeasurementsTest extends TestCase
{
    use RefreshDatabase;

    public function test_measurements_are_remembered_per_size_chart()
    {
        $user = User::factory()->create();

        $this->actingAs($user)->patch(route('account.measurements.update'), ['chart' => 'clothing', 'chest' => '92.5', 'waist' => 76])->assertRedirect();
        $this->actingAs($user)->patch(route('account.measurements.update'), ['chart' => 'kids', 'height' => 120, 'chest' => null]);

        $this->assertEquals(['clothing' => ['chest' => 92.5, 'waist' => 76], 'kids' => ['height' => 120]], $user->refresh()->measurements);

        // Clearing every measurement forgets that chart.
        $this->actingAs($user)->patch(route('account.measurements.update'), ['chart' => 'kids', 'height' => null]);
        $this->assertEquals(['clothing' => ['chest' => 92.5, 'waist' => 76]], $user->refresh()->measurements);
    }

    public function test_only_known_charts_and_sensible_numbers_are_accepted()
    {
        $user = User::factory()->create();

        $this->actingAs($user)->patch(route('account.measurements.update'), ['chart' => 'hats', 'head' => 50])->assertSessionHasErrors('chart');
        $this->actingAs($user)->patch(route('account.measurements.update'), ['chart' => 'shoes', 'foot' => 900])->assertSessionHasErrors('foot');
        auth()->logout();
        $this->patch(route('account.measurements.update'), ['chart' => 'shoes', 'foot' => 25])->assertRedirect(route('login'));
        $this->assertNull($user->refresh()->measurements);
    }
}
