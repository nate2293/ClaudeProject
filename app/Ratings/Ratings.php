<?php

namespace App\Ratings;

use App\Enums\FulfilmentStatus;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductRating;
use App\Models\User;
use App\Support\Media;

/**
 * Ratings come only from customers who have received the piece: it must be in
 * one of their orders that has been sent. One rating per customer per piece,
 * which they can change or clear.
 */
class Ratings
{
    public const MAX = 5;

    /** Longest written review, in characters. */
    public const REVIEW_MAX = 500;

    /** Reviews shown on a product page. */
    public const REVIEWS_SHOWN = 10;

    public function canRate(User $user, int $productId): bool
    {
        return Order::query()
            ->forCustomer($user)
            ->visibleToCustomer()
            ->where('fulfilment_status', FulfilmentStatus::Shipped)
            ->whereHas('items', fn ($items) => $items->where('product_id', $productId))
            ->exists();
    }

    /**
     * Sets the customer's rating; 0 clears it, review and all. The review is
     * only changed when one is passed (an empty string removes it), so
     * re-choosing stars keeps what they wrote.
     */
    public function rate(User $user, int $productId, int $rating, ?string $review = null): void
    {
        if ($rating === 0) {
            ProductRating::where(['user_id' => $user->id, 'product_id' => $productId])->delete();

            return;
        }

        $values = ['rating' => $rating];
        if ($review !== null) {
            $values['review'] = trim($review) === '' ? null : trim($review);
        }

        ProductRating::updateOrCreate(['user_id' => $user->id, 'product_id' => $productId], $values);
    }

    /**
     * The customer's own ratings for these products.
     *
     * @param  iterable<int>  $productIds
     * @return array<int, array{rating: int, review: ?string}> product id => their rating and review
     */
    public function given(User $user, iterable $productIds): array
    {
        return ProductRating::where('user_id', $user->id)
            ->whereIn('product_id', collect($productIds)->filter()->unique()->values())
            ->get(['product_id', 'rating', 'review'])
            ->mapWithKeys(fn (ProductRating $r) => [$r->product_id => ['rating' => $r->rating, 'review' => $r->review]])
            ->all();
    }

    /**
     * The latest written reviews for a piece. Reviewers are shown by first
     * name and initial only ("Sam K."), never their full name or email.
     *
     * @return list<array{id: int, rating: int, review: string, author: string, date: string}>
     */
    public function reviews(Product $product, int $limit = self::REVIEWS_SHOWN): array
    {
        return ProductRating::where('product_id', $product->id)
            ->whereNotNull('review')
            ->with('user:id,name')
            ->latest('updated_at')
            ->latest('id')
            ->limit($limit)
            ->get()
            ->map(fn (ProductRating $r) => [
                'id' => $r->id,
                'rating' => $r->rating,
                'review' => $r->review,
                'author' => self::shortName($r->user?->name),
                'date' => $r->updated_at->toDateString(),
            ])
            ->all();
    }

    /**
     * Real customers' best recent words for the home page: 4 and 5 star
     * reviews of pieces still on sale, by first name and initial only.
     *
     * @return list<array{id: int, rating: int, review: string, author: string, product: string, href: string, image: ?string, swatch: string}>
     */
    public function testimonials(int $limit = 12): array
    {
        return ProductRating::whereNotNull('review')
            ->where('rating', '>=', 4)
            ->whereHas('product', fn ($q) => $q->active())
            ->with('user:id,name', 'product:id,slug,name,image,swatch,colours')
            ->latest('updated_at')
            ->latest('id')
            ->limit($limit)
            ->get()
            ->map(fn (ProductRating $r) => [
                'id' => $r->id,
                'rating' => $r->rating,
                'review' => $r->review,
                'author' => self::shortName($r->user?->name),
                'product' => $r->product->name,
                'href' => route('products.show', $r->product),
                'image' => Media::url($r->product->image),
                'swatch' => $r->product->colours[0]['hex'] ?? $r->product->swatch,
            ])
            ->all();
    }

    /** "Sam Kerr" -> "Sam K.", "Sam" -> "Sam", nothing -> "A customer". */
    public static function shortName(?string $name): string
    {
        $parts = preg_split('/\s+/', trim((string) $name), -1, PREG_SPLIT_NO_EMPTY);
        if ($parts === []) {
            return 'A customer';
        }

        return count($parts) > 1 ? $parts[0].' '.mb_strtoupper(mb_substr(end($parts), 0, 1)).'.' : $parts[0];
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
