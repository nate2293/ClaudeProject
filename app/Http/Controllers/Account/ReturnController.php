<?php

namespace App\Http\Controllers\Account;

use App\Enums\ReturnReason;
use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Returns\Returns;
use App\Support\Media;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/** Self-service returns from a shipped order, within the returns window. */
class ReturnController extends Controller
{
    public function __construct(private readonly Returns $returns) {}

    public function create(Request $request, string $reference): Response|RedirectResponse
    {
        $order = $this->order($request, $reference);
        if (! $this->returns->isOpen($order)) {
            return to_route('account.orders.show', $reference)->with('error', 'This order can’t be returned online. Please contact us.');
        }

        $returnable = $this->returns->returnableQuantities($order);

        return Inertia::render('account/orders/return', [
            'order' => ['reference' => $order->reference, 'returnBy' => $this->returns->windowEndsAt($order)?->toIso8601String()],
            'items' => $order->items->filter(fn (OrderItem $item) => isset($returnable[$item->id]))->map(fn (OrderItem $item) => [
                'id' => $item->id,
                'name' => $item->product_name,
                'colour' => $item->colour,
                'size' => $item->size,
                'returnable' => $returnable[$item->id],
                'image' => Media::url($item->product?->image),
                'swatch' => collect($item->product?->colours ?? [])->firstWhere('name', $item->colour)['hex'] ?? $item->product?->swatch ?? '#E3E7EE',
            ])->values(),
            'reasons' => ReturnReason::options(),
        ]);
    }

    public function store(Request $request, string $reference): RedirectResponse
    {
        $order = $this->order($request, $reference);

        $data = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.id' => ['required', 'integer'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100'],
            'items.*.reason' => ['required', Rule::enum(ReturnReason::class)],
            'note' => ['nullable', 'string', 'max:1000'],
        ], ['items.required' => 'Choose at least one item to return.']);

        $lines = collect($data['items'])->mapWithKeys(fn (array $line) => [(int) $line['id'] => ['quantity' => (int) $line['quantity'], 'reason' => $line['reason']]])->all();
        $return = $this->returns->request($order, $request->user(), $lines, $data['note'] ?? null);

        return to_route('account.orders.show', $reference)->with('success', "Return {$return->reference} started. We’ve emailed you how to send it back.");
    }

    private function order(Request $request, string $reference): Order
    {
        // Not found (rather than forbidden) for other people's orders, so references can't be probed.
        return Order::query()->forCustomer($request->user())->visibleToCustomer()->where('reference', $reference)->with('items.product')->firstOrFail();
    }
}
