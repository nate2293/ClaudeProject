<?php

namespace App\Providers;

use Anthropic\Client as AnthropicClient;
use App\Cart\Cart;
use App\Http\Middleware\EnsureSessionIsCurrent;
use App\Payments\PaymentGateway;
use App\Payments\Stripe\StripeGateway;
use App\Search\DatabaseProductSearch;
use App\Search\ProductSearch;
use App\Search\ScoutProductSearch;
use App\Wishlist\Wishlist;
use Illuminate\Auth\Events\Login;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Foundation\Events\DiagnosingHealth;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Queue\Events\QueueBusy;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Stripe\StripeClient;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        // One cart instance per request, backed by the current session.
        $this->app->scoped(Cart::class, fn ($app) => new Cart($app['session.store']));

        // Saved items for whoever is browsing: their account, or the session for guests.
        $this->app->scoped(Wishlist::class, fn ($app) => new Wishlist($app['session.store'], $app['auth']->user()));

        // Database search unless a search engine is configured (SCOUT_DRIVER=meilisearch).
        // "SCOUT_DRIVER=null" in .env reaches config as PHP null, not the string, so both mean "no engine".
        $this->app->scoped(ProductSearch::class, fn ($app) => in_array(config('scout.driver'), [null, '', 'null'], true)
            ? $app->make(DatabaseProductSearch::class)
            : new ScoutProductSearch($app->make(DatabaseProductSearch::class), (int) config('shop.search.max_results')));

        // Claude, for the AI stylist. The key comes from config so `config:cache` works.
        $this->app->bind(AnthropicClient::class, fn () => new AnthropicClient(
            apiKey: (string) config('services.anthropic.key'),
            requestOptions: ['timeout' => 60.0, 'maxRetries' => 2],
        ));

        $this->app->bind(PaymentGateway::class, function () {
            $secret = config('services.stripe.secret');

            return new StripeGateway(filled($secret) ? new StripeClient($secret) : null);
        });
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Pass resources to Inertia as plain objects rather than `{ data: ... }`.
        JsonResource::withoutWrapping();

        // Each stylist message is a paid API call: a few a minute, and a daily cap, per visitor.
        RateLimiter::for('stylist', fn (Request $request) => [
            Limit::perMinute(6)->by('stylist-min:'.($request->user()?->id ?: $request->ip())),
            Limit::perDay(60)->by('stylist-day:'.($request->user()?->id ?: $request->ip())),
        ]);

        // Make `/up` check the services every request depends on, so an uptime
        // monitor notices a lost database or Redis connection, not just PHP being up.
        Event::listen(DiagnosingHealth::class, function () {
            DB::select('select 1');
            Cache::get('health-check');
        });

        // Record when this session signed in, so revoking an account's sessions works on any store.
        Event::listen(Login::class, fn () => session()->put(EnsureSessionIsCurrent::SESSION_KEY, time()));

        // Items saved while signed out move into the account on sign-in.
        Event::listen(Login::class, fn (Login $event) => (new Wishlist(session()->driver(), null))->moveSessionInto($event->user));

        // Raised by the scheduled `queue:monitor` when a queue backs up.
        Event::listen(QueueBusy::class, fn (QueueBusy $event) => Log::warning('Queue backlog: jobs are waiting longer than expected.', [
            'connection' => $event->connection,
            'queue' => $event->queue,
            'size' => $event->size,
        ]));
    }
}
