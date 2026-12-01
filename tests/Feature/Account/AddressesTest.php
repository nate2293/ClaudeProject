<?php

namespace Tests\Feature\Account;

use App\Models\Address;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AddressesTest extends TestCase
{
    use RefreshDatabase;

    private function address(array $overrides = []): array
    {
        return ['name' => 'Jane Doe', 'line1' => '1 High Street', 'city' => 'Leeds', 'postcode' => 'ls11aa', ...$overrides];
    }

    public function test_the_first_address_becomes_the_default_and_postcodes_are_tidied()
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('account.addresses.store'), $this->address())->assertRedirect(route('account.addresses'));

        $address = $user->addresses()->first();
        $this->assertTrue($address->is_default);
        $this->assertSame('LS1 1AA', $address->postcode);
        $this->assertSame('GB', $address->country);
    }

    public function test_there_is_only_ever_one_default()
    {
        $user = User::factory()->create();
        $this->actingAs($user)->post(route('account.addresses.store'), $this->address());
        $this->actingAs($user)->post(route('account.addresses.store'), $this->address(['line1' => '2 Low Road', 'is_default' => true]));

        $this->assertSame('2 Low Road', $user->defaultAddress()->line1);
        $this->assertSame(1, $user->addresses()->where('is_default', true)->count());

        // Deleting the default hands it to the remaining address.
        $this->actingAs($user)->delete(route('account.addresses.destroy', $user->defaultAddress()));
        $this->assertSame('1 High Street', $user->defaultAddress()->line1);
    }

    public function test_addresses_are_validated()
    {
        $user = User::factory()->create();

        $this->actingAs($user)->post(route('account.addresses.store'), $this->address(['postcode' => 'NOT A POSTCODE']))->assertSessionHasErrors('postcode');
        $this->actingAs($user)->post(route('account.addresses.store'), $this->address(['country' => 'FR']))->assertSessionHasErrors('country');
        $this->actingAs($user)->post(route('account.addresses.store'), $this->address(['line1' => '']))->assertSessionHasErrors('line1');
        $this->assertSame(0, Address::count());
    }

    public function test_customers_only_see_and_change_their_own_addresses()
    {
        [$jane, $sam] = User::factory()->count(2)->create();
        $this->actingAs($sam)->post(route('account.addresses.store'), $this->address(['name' => 'Sam']));
        $samsAddress = $sam->addresses()->first();

        $this->actingAs($jane)->get(route('account.addresses'))->assertInertia(fn (Assert $page) => $page->component('account/addresses')->has('addresses', 0));
        $this->actingAs($jane)->put(route('account.addresses.update', $samsAddress), $this->address(['name' => 'Hijacked']))->assertNotFound();
        $this->actingAs($jane)->delete(route('account.addresses.destroy', $samsAddress))->assertNotFound();
        $this->assertSame('Sam', $samsAddress->refresh()->name);
    }

    public function test_guests_are_sent_to_sign_in()
    {
        $this->get(route('account.addresses'))->assertRedirect(route('login'));
    }
}
