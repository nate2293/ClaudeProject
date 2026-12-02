<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Http\Requests\Shop\StylistMessageRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Stylist\OutfitStylist;
use App\Stylist\StylistEvents;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** The endpoint the AI stylist widget talks to. */
class StylistController extends Controller
{
    public function respond(StylistMessageRequest $request, OutfitStylist $stylist): JsonResponse
    {
        if (! OutfitStylist::isConfigured()) {
            return response()->json(['message' => 'The stylist isn’t switched on yet.'], 503);
        }

        $reply = $stylist->reply($request->conversation());

        return response()->json([
            'reply' => $reply->text,
            'outfits' => $this->outfits($reply->outfits, $request),
        ], $reply->failed ? 502 : 200);
    }

    /**
     * The same conversation, streamed as Server-Sent Events: `text` (a piece of
     * the reply), `outfit` (an outfit with full product data, as soon as it's
     * shown), then `done` (the final reply text, and whether it failed).
     */
    public function stream(StylistMessageRequest $request, OutfitStylist $stylist): StreamedResponse|JsonResponse
    {
        if (! OutfitStylist::isConfigured()) {
            return response()->json(['message' => 'The stylist isn’t switched on yet.'], 503);
        }

        $conversation = $request->conversation();
        // Outfits are sent with full product data, as the non-streaming endpoint does.
        $hydrate = fn (array $outfit) => $this->outfits([$outfit], $request)[0] ?? null;

        return response()->stream(function () use ($stylist, $conversation, $hydrate) {
            $send = static function (string $event, array $data): void {
                echo "event: {$event}\ndata: ".json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)."\n\n";
                if (ob_get_level() > 0) {
                    ob_flush();
                }
                flush();
            };

            $events = new class($send, $hydrate) implements StylistEvents
            {
                public function __construct(private readonly \Closure $send, private readonly \Closure $hydrate) {}

                public function text(string $delta): void
                {
                    ($this->send)('text', ['delta' => $delta]);
                }

                public function outfit(array $outfit): void
                {
                    if ($hydrated = ($this->hydrate)($outfit)) {
                        ($this->send)('outfit', $hydrated);
                    }
                }
            };

            try {
                $reply = $stylist->reply($conversation, $events);
                $send('done', ['reply' => $reply->text, 'failed' => $reply->failed]);
            } catch (\Throwable $e) {
                report($e);
                $send('done', ['reply' => 'Sorry, something went wrong. Please try again.', 'failed' => true]);
            }
        }, 200, [
            'Content-Type' => 'text/event-stream',
            'Cache-Control' => 'no-cache, no-transform',
            // Stop proxies such as nginx holding the stream back.
            'X-Accel-Buffering' => 'no',
        ]);
    }

    /**
     * Outfits with full product data, so the page can draw the shop's own cards.
     *
     * @param  list<array{title: string, note: string, items: list<array{product_id: int, colour: ?string, reason: string}>}>  $outfits
     * @return list<array<string, mixed>>
     */
    private function outfits(array $outfits, Request $request): array
    {
        $ids = collect($outfits)->flatMap(fn (array $o) => array_column($o['items'], 'product_id'))->unique()->all();
        $products = Product::active()->whereKey($ids)->with('category', 'stockLevels')->withStockStatus()->get()->keyBy('id');

        return collect($outfits)->map(fn (array $outfit) => [
            'title' => $outfit['title'],
            'note' => $outfit['note'],
            'items' => collect($outfit['items'])
                ->filter(fn (array $item) => $products->has($item['product_id']))
                ->map(fn (array $item) => [
                    'product' => (new ProductResource($products[$item['product_id']]))->resolve($request),
                    'colour' => $item['colour'],
                    'reason' => $item['reason'],
                ])->values()->all(),
        ])->filter(fn (array $outfit) => $outfit['items'] !== [])->values()->all();
    }
}
