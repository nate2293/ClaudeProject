<?php

namespace App\Http\Resources;

use App\Enums\FulfilmentStatus;
use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ReturnRequest;
use App\Returns\Returns;
use App\Shipping\Couriers;
use App\Support\Media;
use App\Support\Vat;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * An order as the customer sees it in their account: where it is (ordered →
 * packed → on its way), what's in it, and what they can do next.
 *
 * @mixin Order
 */
class AccountOrderResource extends JsonResource
{
    /** Free returns window, counted from dispatch. */

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'reference' => $this->reference,
            'placedAt' => $this->created_at->toIso8601String(),
            'shippedAt' => $this->shipped_at?->toIso8601String(),
            'returnBy' => ! $this->isFullyRefunded() ? app(Returns::class)->windowEndsAt($this->resource)?->toIso8601String() : null,
            'canReturn' => $this->whenLoaded('returnRequests', fn () => app(Returns::class)->isOpen($this->resource), false),
            'returns' => $this->whenLoaded('returnRequests', fn () => $this->returnRequests->sortByDesc('id')->map(fn (ReturnRequest $return) => [
                'reference' => $return->reference,
                'status' => $return->status->label(),
                'createdAt' => $return->created_at->toIso8601String(),
                'items' => $return->items->sum('quantity'),
            ])->values(), []),
            'progress' => $this->progress(),
            'currency' => $this->currency,
            'subtotal' => $this->subtotal,
            'shipping' => $this->shipping,
            // What was charged: the order total less any promotion code.
            'total' => $this->total - $this->discount,
            'discount' => $this->discount > 0 ? ['amount' => $this->discount, 'code' => $this->discount_code] : null,
            'vat' => $this->vat_rate ? ['rate' => Vat::label($this->vat_rate), 'amount' => $this->vat_amount] : null,
            'refunded' => $this->amount_refunded,
            'tracking' => $this->tracking_number || $this->tracking_url
                ? ['carrier' => $this->carrier, 'number' => $this->tracking_number, 'url' => $this->tracking_url ?: Couriers::trackingUrl($this->carrier, $this->tracking_number)]
                : null,
            'timeline' => $this->timeline(),
            'deliverTo' => $this->when($request->routeIs('account.orders.show'), fn () => [
                'name' => $this->customer_name,
                'lines' => collect($this->shipping_address ?? [])->only(['line1', 'line2', 'city', 'state', 'postal_code', 'country'])->filter()->values(),
            ]),
            'href' => route('account.orders.show', $this->reference),
            'items' => $this->items->map(fn (OrderItem $item) => [
                'id' => $item->id,
                'productId' => $item->product_id,
                'name' => $item->product_name,
                'colour' => $item->colour,
                'size' => $item->size,
                'quantity' => $item->quantity,
                'total' => $item->line_total,
                'image' => Media::url($item->product?->image),
                'swatch' => collect($item->product?->colours ?? [])->firstWhere('name', $item->colour)['hex'] ?? $item->product?->swatch ?? '#E3E7EE',
                'href' => $item->product?->isAvailable() ? route('products.show', $item->product) : null,
            ]),
        ];
    }

    /**
     * The order's journey for the timeline, each step with when it happened
     * (null until it has). Steps can be recorded out of order, e.g. sent
     * without being marked packed, so a later step also counts earlier ones done.
     *
     * @return list<array{key: string, label: string, at: ?string, done: bool}>
     */
    private function timeline(): array
    {
        $steps = [
            ['key' => 'placed', 'label' => 'Placed', 'at' => $this->paid_at ?? $this->created_at],
            ['key' => 'packed', 'label' => 'Packed', 'at' => $this->packed_at],
            ['key' => 'shipped', 'label' => 'Sent', 'at' => $this->shipped_at],
            ['key' => 'delivered', 'label' => 'Delivered', 'at' => $this->delivered_at],
        ];
        $reached = match (true) {
            $this->delivered_at !== null => 3,
            $this->fulfilment_status === FulfilmentStatus::Shipped => 2,
            $this->fulfilment_status === FulfilmentStatus::Packed => 1,
            default => 0,
        };

        return collect($steps)->map(fn (array $step, int $i) => [
            'key' => $step['key'],
            'label' => $step['label'],
            'at' => $i <= $reached ? $step['at']?->toIso8601String() : null,
            'done' => $i <= $reached,
        ])->all();
    }

    private function isFullyRefunded(): bool
    {
        return $this->status === OrderStatus::Refunded;
    }

    /**
     * @return array{step: int, steps: int, title: string, detail: string, tone: string}
     */
    private function progress(): array
    {
        $refundNote = $this->amount_refunded > 0 && ! $this->isFullyRefunded() ? ' Part of this order has been refunded.' : '';

        return match (true) {
            $this->isFullyRefunded() => [
                'step' => 0, 'steps' => 4, 'tone' => 'muted', 'title' => 'Refunded',
                'detail' => 'This order was refunded'.($this->refunded_at ? ' on '.$this->refunded_at->format('j F Y') : '').'.',
            ],
            $this->status === OrderStatus::Processing => [
                'step' => 0, 'steps' => 4, 'tone' => 'waiting', 'title' => 'Payment processing',
                'detail' => 'Your bank is confirming the payment. We’ll start on your order as soon as it clears.',
            ],
            $this->delivered_at !== null => [
                'step' => 4, 'steps' => 4, 'tone' => 'done', 'title' => 'Delivered',
                'detail' => 'Delivered '.$this->delivered_at->format('l j F').'.'.$refundNote,
            ],
            $this->fulfilment_status === FulfilmentStatus::Shipped => [
                'step' => 3, 'steps' => 4, 'tone' => 'done', 'title' => 'On its way',
                'detail' => 'Sent '.$this->shipped_at?->format('l j F').($this->carrier ? " with {$this->carrier}" : '').'.'.$refundNote,
            ],
            $this->fulfilment_status === FulfilmentStatus::Packed => [
                'step' => 2, 'steps' => 4, 'tone' => 'active', 'title' => 'Packed',
                'detail' => 'Your order is packed and will leave us soon.'.$refundNote,
            ],
            default => [
                'step' => 1, 'steps' => 4, 'tone' => 'active', 'title' => 'Order confirmed',
                'detail' => 'We’re getting your order ready. We’ll email you when it’s sent.'.$refundNote,
            ],
        };
    }
}
