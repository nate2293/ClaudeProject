<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Models\SharedList;
use App\Wishlist\Wishlist;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/** Saved items (wishlist): the page, and saving and removing products or whole outfits. */
class SavedItemsController extends Controller
{
    public function index(Request $request, Wishlist $wishlist): Response
    {
        return Inertia::render('saved/index', [
            'items' => $wishlist->items()->map(fn (array $item) => [
                'product' => (new ProductResource($item['product']))->resolve($request),
                'outfit' => $item['outfit'],
            ])->values(),
        ]);
    }

    /**
     * Makes a link to a copy of the saved items as they are now. The same list
     * shared again reuses its link for a day, so repeated taps don't pile up rows.
     */
    public function share(Request $request, Wishlist $wishlist): RedirectResponse
    {
        $ids = $wishlist->items()->pluck('product.id')->map(fn ($id) => (int) $id)->unique()->values()->all();
        if ($ids === []) {
            return back()->with('error', 'Save something first, then share your list.');
        }

        $fromName = $request->user() ? Str::limit(Str::before(trim($request->user()->name), ' '), 60, '') : null;
        $list = SharedList::where('created_at', '>', now()->subDay())
            ->get()
            ->first(fn (SharedList $existing) => $existing->product_ids === $ids && $existing->from_name === $fromName)
            ?? SharedList::create(['product_ids' => $ids, 'from_name' => $fromName]);

        return back()->with('share_url', route('saved.shared', $list));
    }

    /** Someone's shared list: a read-only page of the pieces, open to anyone with the link. */
    public function shared(Request $request, SharedList $list): Response
    {
        return Inertia::render('saved/shared', [
            'fromName' => $list->from_name,
            'sharedAt' => $list->created_at->toIso8601String(),
            'products' => ProductResource::collection($list->products())->resolve($request),
        ]);
    }

    public function store(Request $request, Wishlist $wishlist): RedirectResponse
    {
        $product = $this->activeProduct($request->validate(['product_id' => ['required', 'integer']])['product_id']);
        $wishlist->add($product->id);

        return back()->with('saved', ['action' => 'saved', 'name' => $product->name, 'productId' => $product->id, 'at' => microtime(true)]);
    }

    public function storeOutfit(Request $request, Wishlist $wishlist): RedirectResponse
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:80'],
            'product_ids' => ['required', 'array', 'min:1', 'max:6'],
            'product_ids.*' => ['integer'],
        ]);

        $ids = Product::active()->whereKey($data['product_ids'])->pluck('id')->all();
        abort_if($ids === [], 422, 'None of those products are available.');
        $wishlist->addOutfit($data['title'], $ids);

        return back()->with('success', "“{$data['title']}” saved to your saved items.");
    }

    public function destroy(Product $product, Wishlist $wishlist): RedirectResponse
    {
        $wishlist->remove($product->id);

        return back()->with('saved', ['action' => 'removed', 'name' => $product->name, 'productId' => $product->id, 'at' => microtime(true)]);
    }

    private function activeProduct(int $id): Product
    {
        return Product::active()->findOrFail($id);
    }
}
