<?php

use App\Http\Middleware\EnsureSessionIsCurrent;
use App\Http\Middleware\HandleInertiaRequests;
use App\Http\Middleware\SecurityHeaders;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Sentry\Laravel\Integration;
use Symfony\Component\HttpFoundation\Response;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
        then: function () {
            Route::group([], base_path('routes/webhooks.php'));
        },
    )
    ->withMiddleware(function (Middleware $middleware) {
        // Every response, including errors.
        $middleware->append(SecurityHeaders::class);

        // Signed-in visitors opening /login or /register go back to the shop.
        $middleware->redirectUsersTo('/');

        $middleware->web(append: [
            EnsureSessionIsCurrent::class,
            HandleInertiaRequests::class,
            AddLinkHeadersForPreloadedAssets::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // Reported exceptions go to Sentry when SENTRY_LARAVEL_DSN is set.
        Integration::handles($exceptions);

        // Missing and forbidden pages get the shop's own page, with its header
        // and footer, instead of Laravel's plain one. JSON and requests without
        // a session (webhooks) keep the default.
        $exceptions->respond(function (Response $response, Throwable $e, Request $request) {
            $status = $response->getStatusCode();
            if (! in_array($status, [403, 404], true) || ! $request->hasSession() || ($request->expectsJson() && ! $request->header('X-Inertia'))) {
                return $response;
            }

            // A 404 from route binding happens before the Inertia middleware shares its props.
            Inertia::share(app(HandleInertiaRequests::class)->share($request));

            return Inertia::render('errors/error', ['status' => $status])->toResponse($request)->setStatusCode($status);
        });
    })->create();
