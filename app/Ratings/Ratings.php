<?php

namespace App\Ratings;

use App\Enums\FulfilmentStatus;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductRating;
use App\Models\User;

/**
 * Ratings come only from customers who have received the piece: it must be in
 * one of their orders that has been sent. One rating per customer per piece,
 * which they can change or clear.
 */
class Ratings
{
    public const MAX = 5;

    public function canRate(User $user, int $productId): bool
    {
        return Order::query()
            ->forCustomer($user)
            ->visibleToCustomer()
            ->where('fulfilment_status', FulfilmentStatus::Shipped)
            ->whereHas('items', fn ($items) => $items->where('product_id', $productId))
            ->exists();
    }

    /** Sets the customer's rating; 0 clears it. */
    public function rate(User $user, int $productId, int $rating): void
    {
        if ($rating === 0) {
            ProductRating::where(['user_id' => $user->id, 'product_id' => $productId])->delete();

            return;
        }

        ProductRating::updateOrCreate(['user_id' => $user->id, 'product_id' => $productId], ['rating' => $rating]);
    }

    /**
     * The customer's own ratings for these products.
     *
     * @param  iterable<int>  $productIds
     * @return array<int, int> product id => rating
     */
    public function given(User $user, iterable $productIds): array
    {
        return ProductRating::where('user_id', $user->id)
            ->whereIn('product_id', collect($productIds)->filter()->unique()->values())
            ->pluck('rating', 'product_id')
            ->all();
    }

    /** @return array{average: float, count: int}|null null until someone has rated it */
    public function summary(Product $product): ?array
    {
        $row = ProductRating::where('product_id', $product->id)
            ->selectRaw('count(*) as total, avg(rating) as average')
            ->first();

        $count = (int) ($row?->getAttribute('total') ?? 0);

        return $count > 0 ? ['average' => round((float) $row->getAttribute('average'), 1), 'count' => $count] : null;
    }
}
