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
    /** Session key for the alerts a guest has set this visit (product id => email), so the bell stays on and can be switched off. */
    public const SESSION_KEY = 'launch_alerts';

    /**
     * Ids of the coming-soon pieces this shopper is waiting for: everything for
     * their account email, plus anything set as a guest this visit.
     *
     * @return list<int>
     */
    public static function waitingFor(Request $request): array
    {
        $fromSession = array_keys($request->session()->get(self::SESSION_KEY, []));
        $email = $request->user()?->email;
        $fromAccount = $email
            ? LaunchAlert::pending()->where('email', strtolower($email))->pluck('product_id')->all()
            : [];

        return array_values(array_map('intval', array_unique([...$fromAccount, ...$fromSession])));
    }

    public function store(Request $request): RedirectResponse
    {
        $product = Product::comingSoon()->findOrFail($request->integer('product_id'));
        $request->merge(['email' => strtolower(trim((string) ($request->input('email') ?: $request->user()?->email)))]);

        $data = $request->validate(['email' => ['required', 'string', 'lowercase', 'email', 'max:255']]);

        LaunchAlert::firstOrCreate(['email' => $data['email'], 'product_id' => $product->id])->update(['notified_at' => null]);
        $request->session()->put(self::SESSION_KEY.'.'.$product->id, $data['email']);

        return back()->with('success', "We’ll email you when {$product->name} goes on sale.");
    }

    /** The bell switched off: stop the alert for the account email, or the one set as a guest this visit. */
    public function cancel(Request $request, int $product): RedirectResponse
    {
        $emails = array_filter([
            $request->user()?->email ? strtolower($request->user()->email) : null,
            $request->session()->pull(self::SESSION_KEY.'.'.$product),
        ]);

        if ($emails !== []) {
            LaunchAlert::pending()->where('product_id', $product)->whereIn('email', $emails)->delete();
        }

        return back()->with('success', 'We won’t email you about that piece.');
    }

    /** One-click stop: GET from the email link, POST from mail clients' unsubscribe button. */
    public function destroy(string $token): Response
    {
        $alert = strlen($token) === 64 ? LaunchAlert::firstWhere('token', $token) : null;
        $alert?->delete();

        return Inertia::render('newsletter/status', ['state' => $alert ? 'alert-stopped' : 'invalid']);
    }
}
