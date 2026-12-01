<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Http\Requests\Account\AddressRequest;
use App\Models\Address;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** The customer's address book. The default address is pre-filled on the payment page. */
class AddressController extends Controller
{
    private const MAX_ADDRESSES = 10;

    public function index(Request $request): Response
    {
        return Inertia::render('account/addresses', [
            'addresses' => $request->user()->addresses()->orderByDesc('is_default')->orderBy('id')->get()->map->toFrontend(),
            'canAdd' => $request->user()->addresses()->count() < self::MAX_ADDRESSES,
        ]);
    }

    public function store(AddressRequest $request): RedirectResponse
    {
        $user = $request->user();
        abort_if($user->addresses()->count() >= self::MAX_ADDRESSES, 422, 'You can save up to '.self::MAX_ADDRESSES.' addresses.');

        $address = $user->addresses()->create($request->address());
        // The first address, or one marked default, becomes the default.
        if ($request->validated('is_default') || $user->addresses()->count() === 1) {
            $address->makeDefault();
        }

        return to_route('account.addresses')->with('success', 'Address saved.');
    }

    public function update(AddressRequest $request, Address $address): RedirectResponse
    {
        $this->authorizeOwner($request, $address);

        $address->update($request->address());
        if ($request->validated('is_default')) {
            $address->makeDefault();
        }

        return to_route('account.addresses')->with('success', 'Address updated.');
    }

    public function makeDefault(Request $request, Address $address): RedirectResponse
    {
        $this->authorizeOwner($request, $address);
        $address->makeDefault();

        return back()->with('success', 'Default address updated.');
    }

    public function destroy(Request $request, Address $address): RedirectResponse
    {
        $this->authorizeOwner($request, $address);
        $wasDefault = $address->is_default;
        $address->delete();

        // Keep a default while any address is left.
        if ($wasDefault) {
            $request->user()->addresses()->oldest('id')->first()?->makeDefault();
        }

        return back()->with('success', 'Address deleted.');
    }

    private function authorizeOwner(Request $request, Address $address): void
    {
        abort_unless($address->user_id === $request->user()->id, 404);
    }
}
