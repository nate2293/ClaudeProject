<?php

namespace App\Returns;

use App\Enums\FulfilmentStatus;
use App\Enums\OrderStatus;
use App\Mail\ReturnRequested;
use App\Mail\ReturnRequestedForShop;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ReturnRequest;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

/**
 * The returns rules: which orders can be returned, how much of each item is
 * still returnable, and recording a request (with emails to the customer and
 * the shop). Refunds themselves go through Stripe as before.
 */
class Returns
{
    /** The last day items from this order can be sent back, or null if it can't be returned yet. */
    public function windowEndsAt(Order $order): ?CarbonInterface
    {
        return $order->shipped_at?->copy()->addDays((int) config('shop.return_days'))->endOfDay();
    }

    public function isOpen(Order $order): bool
    {
        $endsAt = $this->windowEndsAt($order);

        return $order->status === OrderStatus::Paid
            && $order->fulfilment_status === FulfilmentStatus::Shipped
            && $endsAt !== null && now()->lte($endsAt)
            && $this->returnableQuantities($order) !== [];
    }

    /**
     * Units of each order line that can still be returned (lines with none are left out).
     *
     * @return array<int, int> order item id => units
     */
    public function returnableQuantities(Order $order): array
    {
        $alreadyReturning = DB::table('return_request_items')
            ->join('return_requests', 'return_requests.id', '=', 'return_request_items.return_request_id')
            ->where('return_requests.order_id', $order->id)
            ->whereNotIn('return_requests.status', ['rejected', 'cancelled'])
            ->groupBy('return_request_items.order_item_id')
            ->selectRaw('return_request_items.order_item_id, sum(return_request_items.quantity) as units')
            ->pluck('units', 'order_item_id');

        return $order->items
            ->mapWithKeys(fn (OrderItem $item) => [$item->id => $item->quantity - (int) ($alreadyReturning[$item->id] ?? 0)])
            ->filter(fn (int $units) => $units > 0)
            ->all();
    }

    /**
     * @param  array<int, array{quantity: int, reason: string}>  $lines  order item id => what to return
     *
     * @throws ValidationException
     */
    public function request(Order $order, ?User $user, array $lines, ?string $note): ReturnRequest
    {
        if (! $this->isOpen($order)) {
            throw ValidationException::withMessages(['items' => 'This order can no longer be returned online. Please contact us.']);
        }

        $returnable = $this->returnableQuantities($order);
        foreach ($lines as $itemId => $line) {
            if (($returnable[$itemId] ?? 0) < $line['quantity']) {
                throw ValidationException::withMessages(['items' => 'You can’t return more of an item than you bought.']);
            }
        }

        $return = DB::transaction(function () use ($order, $user, $lines, $note) {
            $return = ReturnRequest::create(['order_id' => $order->id, 'user_id' => $user?->id, 'note' => $note]);
            $return->items()->createMany(collect($lines)->map(fn (array $line, int $itemId) => [
                'order_item_id' => $itemId,
                'quantity' => $line['quantity'],
                'reason' => $line['reason'],
            ])->values()->all());

            return $return;
        });

        $return->load('items.orderItem', 'order');
        if ($order->email) {
            Mail::to($order->email)->queue(new ReturnRequested($return));
        }
        if ($shopEmail = config('shop.business.email')) {
            Mail::to($shopEmail)->queue(new ReturnRequestedForShop($return));
        }

        return $return;
    }
}
