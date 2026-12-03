<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Models\LaunchAlert;
use App\Models\Product;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** "Notify me" on a coming-soon piece: sign up for its launch email, or stop it. */
class LaunchAlertController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $product = Product::comingSoon()->findOrFail($request->integer('product_id'));
        $request->merge(['email' => strtolower(trim((string) ($request->input('email') ?: $request->user()?->email)))]);

        $data = $request->validate(['email' => ['required', 'string', 'lowercase', 'email', 'max:255']]);

        LaunchAlert::firstOrCreate(['email' => $data['email'], 'product_id' => $product->id])->update(['notified_at' => null]);

        return back()->with('success', "We’ll email you when {$product->name} goes on sale.");
    }

    /** One-click stop: GET from the email link, POST from mail clients' unsubscribe button. */
    public function destroy(string $token): Response
    {
        $alert = strlen($token) === 64 ? LaunchAlert::firstWhere('token', $token) : null;
        $alert?->delete();

        return Inertia::render('newsletter/status', ['state' => $alert ? 'alert-stopped' : 'invalid']);
    }
}
