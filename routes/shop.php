<?php

use App\Http\Controllers\Shop\CartController;
use App\Http\Controllers\Shop\CatalogueController;
use App\Http\Controllers\Shop\CheckoutController;
use App\Http\Controllers\Shop\HomeController;
use App\Http\Controllers\Shop\LaunchAlertController;
use App\Http\Controllers\Shop\NewsletterController;
use App\Http\Controllers\Shop\ProductController;
use App\Http\Controllers\Shop\SavedItemsController;
use App\Http\Controllers\Shop\SearchSuggestionController;
use App\Http\Controllers\Shop\StockAlertController;
use App\Http\Controllers\Shop\StylistController;
use Illuminate\Foundation\Http\Middleware\VerifyCsrfToken;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Storefront routes
|--------------------------------------------------------------------------
*/

Route::get('/', HomeController::class)->name('home');

// Catalogue
Route::get('shop', [CatalogueController::class, 'index'])->name('shop.index');
Route::get('shop/{category:slug}', [CatalogueController::class, 'category'])->name('shop.category');
// Live suggestions under the header search, as the shopper types.
Route::get('search/suggestions', SearchSuggestionController::class)->middleware('throttle:120,1')->name('search.suggestions');
Route::get('products/{product:slug}', [ProductController::class, 'show'])->name('products.show');

// Bag
Route::get('cart', [CartController::class, 'index'])->name('cart.index');
// The header's mini cart fetches this when it opens.
Route::get('cart/summary', [CartController::class, 'summary'])->middleware('throttle:120,1')->name('cart.summary');

// Routes that change the bag take a per-session lock (`block`), so two quick
// requests can't both read the session and overwrite each other's changes.
Route::post('cart/lines', [CartController::class, 'store'])->block()->name('cart.lines.store');
Route::patch('cart/lines/{line}', [CartController::class, 'update'])->block()->name('cart.lines.update');
Route::delete('cart/lines/{line}', [CartController::class, 'destroy'])->block()->name('cart.lines.destroy');

// Checkout (Stripe hosted checkout). The webhook lives in routes/webhooks.php.
Route::post('checkout', [CheckoutController::class, 'store'])->middleware('throttle:10,1')->block()->name('checkout.store');
Route::get('checkout/success', [CheckoutController::class, 'success'])->block()->name('checkout.success');

// AI stylist chat endpoint, used by the floating widget (rate limited: each message costs an API call).
Route::post('stylist/messages', [StylistController::class, 'respond'])->middleware('throttle:stylist')->name('stylist.messages');
Route::post('stylist/stream', [StylistController::class, 'stream'])->middleware('throttle:stylist')->name('stylist.stream');

// Saved items (wishlist): guests keep them in the session until they sign in.
Route::get('saved', [SavedItemsController::class, 'index'])->name('saved.index');
// Shared lists: anyone with the link can see them; the token is long and random.
Route::get('saved/shared/{list}', [SavedItemsController::class, 'shared'])->middleware('throttle:60,1')->name('saved.shared');
Route::post('saved/share', [SavedItemsController::class, 'share'])->middleware('throttle:10,1')->name('saved.share');
Route::middleware('throttle:60,1')->group(function () {
    Route::post('saved', [SavedItemsController::class, 'store'])->name('saved.store');
    Route::post('saved/outfit', [SavedItemsController::class, 'storeOutfit'])->name('saved.outfit');
    Route::delete('saved/{product}', [SavedItemsController::class, 'destroy'])->name('saved.destroy');
});

// Back-in-stock alerts. The stop link is one click (GET from the email, POST from mail clients).
Route::post('stock-alerts', [StockAlertController::class, 'store'])->middleware('throttle:10,1')->name('stock-alerts.store');
Route::match(['get', 'post'], 'stock-alerts/stop/{token}', [StockAlertController::class, 'destroy'])
    ->middleware('throttle:20,1')
    ->withoutMiddleware(VerifyCsrfToken::class)
    ->name('stock-alerts.destroy');

// "Notify me" for coming-soon pieces, with the same one-click stop.
Route::post('launch-alerts', [LaunchAlertController::class, 'store'])->middleware('throttle:10,1')->name('launch-alerts.store');
Route::delete('launch-alerts/{product}', [LaunchAlertController::class, 'cancel'])
    ->whereNumber('product')
    ->middleware('throttle:10,1')
    ->name('launch-alerts.cancel');
Route::match(['get', 'post'], 'launch-alerts/stop/{token}', [LaunchAlertController::class, 'destroy'])
    ->middleware('throttle:20,1')
    ->withoutMiddleware(VerifyCsrfToken::class)
    ->name('launch-alerts.destroy');

// Newsletter
Route::post('newsletter', [NewsletterController::class, 'store'])->middleware('throttle:5,1')->name('newsletter.store');
Route::get('newsletter/confirm/{token}', [NewsletterController::class, 'confirm'])->middleware('throttle:20,1')->name('newsletter.confirm');
Route::match(['get', 'post'], 'newsletter/unsubscribe/{token}', [NewsletterController::class, 'unsubscribe'])
    ->middleware('throttle:20,1')
    ->withoutMiddleware(VerifyCsrfToken::class) // One-click unsubscribe from mail clients.
    ->name('newsletter.unsubscribe');

// Customer information pages
Route::inertia('delivery', 'info/delivery')->name('pages.delivery');
Route::inertia('returns', 'info/returns')->name('pages.returns');
Route::inertia('size-guide', 'info/size-guide')->name('pages.size-guide');
Route::inertia('contact', 'info/contact')->name('pages.contact');
Route::inertia('help', 'info/faq')->name('pages.faq');
Route::inertia('about', 'info/about')->name('pages.about');
Route::inertia('privacy', 'info/privacy')->name('pages.privacy');
Route::inertia('terms', 'info/terms')->name('pages.terms');
