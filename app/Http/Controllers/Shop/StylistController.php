<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Http\Requests\Shop\StylistMessageRequest;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Stylist\OutfitStylist;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** The AI stylist page, and the endpoint its chat talks to. */
class StylistController extends Controller
{
    public function show(): Response
    {
        return Inertia::render('stylist', [
            'enabled' => OutfitStylist::isConfigured(),
        ]);
    }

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
