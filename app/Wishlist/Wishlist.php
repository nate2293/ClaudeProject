<?php

namespace App\Wishlist;

use App\Models\Product;
use App\Models\SavedItem;
use App\Models\User;
use Illuminate\Contracts\Session\Session;
use Illuminate\Support\Collection;

/**
 * Saved items for the current visitor: in the database for signed-in
 * customers, in the session for guests (moved into their account when they
 * sign in). Either way, entries are product ids with an optional outfit name.
 */
class Wishlist
{
    private const SESSION_KEY = 'wishlist';

    /** Most items kept, so a session or account can't grow without bound. */
    public const MAX_ITEMS = 200;

    public function __construct(
        private readonly Session $session,
        private readonly ?User $user,
    ) {}

    /** @return list<int> */
    public function productIds(): array
    {
        return array_map('intval', array_keys($this->entries()));
    }

    public function has(int $productId): bool
    {
        return array_key_exists($productId, $this->entries());
    }

    /** Save a product. Saving it again keeps it once, updating the outfit if one is given. */
    public function add(int $productId, ?string $outfit = null): void
    {
        if (! $this->has($productId) && count($this->entries()) >= self::MAX_ITEMS) {
            return;
        }

        if ($this->user) {
            SavedItem::updateOrCreate(
                ['user_id' => $this->user->id, 'product_id' => $productId],
                $outfit !== null ? ['outfit' => $outfit] : [],
            );

            return;
        }

        $entries = $this->entries();
        $entries[$productId] = $outfit ?? ($entries[$productId] ?? null);
        $this->session->put(self::SESSION_KEY, $entries);
    }

    /** Save several products as one outfit. @param  list<int>  $productIds */
    public function addOutfit(string $title, array $productIds): void
    {
        foreach ($productIds as $productId) {
            $this->add($productId, $title);
        }
    }

    public function remove(int $productId): void
    {
        if ($this->user) {
            SavedItem::where('user_id', $this->user->id)->where('product_id', $productId)->delete();

            return;
        }

        $entries = $this->entries();
        unset($entries[$productId]);
        $this->session->put(self::SESSION_KEY, $entries);
    }

    /**
     * Active saved products, newest first, each with the outfit it was saved in.
     *
     * @return Collection<int, array{product: Product, outfit: ?string}>
     */
    public function items(): Collection
    {
        $entries = $this->entries();
        $products = Product::active()->whereKey(array_keys($entries))->with('category', 'stockLevels')->withStockStatus()->withRatingSummary()->get()->keyBy('id');

        return collect(array_reverse($entries, true))
            ->filter(fn ($outfit, $productId) => $products->has($productId))
            ->map(fn ($outfit, $productId) => ['product' => $products[$productId], 'outfit' => $outfit])
            ->values();
    }

    /** Move a guest's saved items into the account they just signed in to. */
    public function moveSessionInto(User $user): void
    {
        $guestEntries = (array) $this->session->get(self::SESSION_KEY, []);
        if ($guestEntries === []) {
            return;
        }

        $account = new self($this->session, $user);
        foreach ($guestEntries as $productId => $outfit) {
            $account->add((int) $productId, $outfit);
        }

        $this->session->forget(self::SESSION_KEY);
    }

    /** @return array<int, ?string> product id => outfit name */
    private function entries(): array
    {
        if ($this->user) {
            return SavedItem::where('user_id', $this->user->id)->orderBy('id')->pluck('outfit', 'product_id')->all();
        }

        return (array) $this->session->get(self::SESSION_KEY, []);
    }
}
