<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Wishlist\Wishlist;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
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

    public function store(Request $request, Wishlist $wishlist): RedirectResponse
    {
        $product = $this->activeProduct($request->validate(['product_id' => ['required', 'integer']])['product_id']);
        $wishlist->add($product->id);

        return back()->with('success', "{$product->name} saved.");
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

        return back()->with('success', "{$product->name} removed from your saved items.");
    }

    private function activeProduct(int $id): Product
    {
        return Product::active()->findOrFail($id);
    }
}
