<?php

namespace App\Http\Controllers\Account;

use App\Enums\FulfilmentStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\AccountOrderResource;
use App\Models\Order;
use App\Ratings\Ratings;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/** The customer's order history and order details. */
class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        $orders = Order::query()
            ->forCustomer($request->user())
            ->visibleToCustomer()
            ->with('items.product')
            ->latest()
            ->paginate(10);

        return Inertia::render('account/orders/index', [
            'orders' => AccountOrderResource::collection($orders),
        ]);
    }

    public function show(Request $request, string $reference, Ratings $ratings): Response
    {
        // Not found (rather than forbidden) for other people's orders, so references can't be probed.
        $order = Order::query()
            ->forCustomer($request->user())
            ->visibleToCustomer()
            ->where('reference', $reference)
            ->with('items.product', 'returnRequests.items')
            ->firstOrFail();

        $sent = $order->fulfilment_status === FulfilmentStatus::Shipped;

        return Inertia::render('account/orders/show', [
            'order' => new AccountOrderResource($order),
            // Pieces from a sent order can be rated; these are the customer's ratings so far.
            'ratings' => $sent ? (object) $ratings->given($request->user(), $order->items->pluck('product_id')) : null,
        ]);
    }
}
