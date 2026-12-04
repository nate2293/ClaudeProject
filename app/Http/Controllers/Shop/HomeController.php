<?php

namespace App\Http\Controllers\Shop;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Category;
use App\Models\Product;
use App\Ratings\Ratings;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    /**
     * Cloth names shown on the home page, each with the text that identifies it
     * in a product's materials. Only cloths actually in the collection are shown.
     */
    private const CLOTHS = [
        'Merino wool' => 'merino',
        'Lambswool' => 'lambswool',
        'Cashmere' => 'cashmere',
        'Linen' => 'linen',
        'Organic cotton' => 'organic cotton',
        'Waxed cotton' => 'waxed cotton',
        'Selvedge denim' => 'selvedge denim',
        'Flannel' => 'flannel',
        'TENCEL™ lyocell' => 'lyocell',
        'Canvas' => 'canvas',
        'Leather' => 'leather',
        'Recycled nylon' => 'recycled nylon',
    ];

    /** Departments with a "New …" row on the home page, by slug, with the row's title. */
    private const NEW_BY_DEPARTMENT = ['men' => 'New men’s', 'women' => 'New women’s', 'kids' => 'New kids’'];

    /** Fewest pieces worth a sideways-scrolling row. */
    private const MIN_ROW = 3;

    public function __invoke(Request $request): Response
    {
        return Inertia::render('home', [
            'featuredProducts' => ProductResource::collection(
                Product::active()->where('is_featured', true)->with('category', 'stockLevels')->withStockStatus()->withRatingSummary()->latest('id')->take(8)->get(),
            ),
            // The newest pieces that have a photo, for the sideways-scrolling gallery.
            'newIn' => ProductResource::collection(
                Product::active()->whereNotNull('image')->with('category', 'stockLevels')->withStockStatus()->latest('id')->take(8)->get(),
            ),
            // Pieces with a launch date still to come, soonest first.
            'comingSoon' => ProductResource::collection(
                Product::comingSoon()->with('category', 'stockLevels')->withStockStatus()->orderBy('launches_at')->take(8)->get(),
            ),
            // Which of those the shopper has already asked to hear about, so their bells start switched on.
            'launchAlerts' => LaunchAlertController::waitingFor($request),
            'newByDepartment' => $this->newByDepartment(),
            // Real customers' 4–5 star reviews with words; the section hides until there are enough.
            'testimonials' => app(Ratings::class)->testimonials(),
            'collection' => $this->collection(Product::active()->latest('id')->get(['id', 'slug', 'name', 'materials', 'colours', 'swatch'])),
        ]);
    }

    /**
     * Each department's newest pieces with photos, in the order the home page
     * shows them. Departments with too few to fill a row are left out.
     *
     * @return list<array<string, mixed>>
     */
    private function newByDepartment(): array
    {
        $departments = Category::whereIn('slug', array_keys(self::NEW_BY_DEPARTMENT))->get()->keyBy('slug');

        return collect(self::NEW_BY_DEPARTMENT)
            ->map(function (string $title, string $slug) use ($departments) {
                $category = $departments->get($slug);
                $products = $category
                    ? Product::active()->whereBelongsTo($category)->whereNotNull('image')->with('category', 'stockLevels')->withStockStatus()->latest('id')->take(8)->get()
                    : collect();

                return $products->count() >= self::MIN_ROW ? [
                    'slug' => $slug,
                    'title' => $title,
                    'name' => $category->name,
                    'href' => route('shop.category', $category),
                    'products' => ProductResource::collection($products),
                ] : null;
            })
            ->filter()
            ->values()
            ->all();
    }

    /**
     * Figures and names about the whole collection, all taken from the catalogue.
     *
     * @param  Collection<int, Product>  $products
     * @return array<string, mixed>
     */
    private function collection(Collection $products): array
    {
        $materials = $products->pluck('materials')->filter()->map(fn (string $m) => mb_strtolower($m));

        return [
            'pieces' => $products->count(),
            'cloths' => collect(self::CLOTHS)
                ->filter(fn (string $needle) => $materials->contains(fn (string $m) => str_contains($m, $needle)))
                ->keys()
                ->values(),
            'names' => $products->take(16)->map(fn (Product $p) => [
                'name' => $p->name,
                'swatch' => $p->colours[0]['hex'] ?? $p->swatch,
                'href' => route('products.show', $p),
            ])->values(),
            'freeDeliveryOver' => (int) config('shop.shipping.free_threshold'),
            'returnDays' => (int) config('shop.return_days'),
        ];
    }
}
