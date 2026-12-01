<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StockAlert;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/** "Email me when it's back": sign up for a sold-out variant, or stop an alert. */
class StockAlertController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $product = Product::active()->findOrFail($request->integer('product_id'));
        $request->merge(['email' => strtolower(trim((string) $request->input('email')))]);

        $data = $request->validate([
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255'],
            'colour' => ['required', 'string', Rule::in(collect($product->colours)->pluck('name'))],
            'size' => ['required', 'string', Rule::in($product->sizes)],
        ]);

        StockAlert::firstOrCreate(['email' => $data['email'], 'product_id' => $product->id, 'colour' => $data['colour'], 'size' => $data['size']])
            ->update(['notified_at' => null]);

        return back()->with('success', "We’ll email you when {$product->name} in {$data['colour']}, size {$data['size']}, is back.");
    }

    /** One-click stop: GET from the email link, POST from mail clients' unsubscribe button. */
    public function destroy(string $token): Response
    {
        $alert = strlen($token) === 64 ? StockAlert::firstWhere('token', $token) : null;
        $alert?->delete();

        return Inertia::render('newsletter/status', ['state' => $alert ? 'alert-stopped' : 'invalid']);
    }
}
