<?php

namespace App\Console\Commands;

use App\Models\Product;
use App\Models\ProductRating;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

/**
 * Sample reviews for trying out the ratings, reviews and home page
 * testimonials on a development copy. Refuses to run on a production site:
 * reviews shown to shoppers must come from real customers.
 */
class SampleReviews extends Command
{
    protected $signature = 'shop:sample-reviews
        {--remove : Take the sample reviews and their reviewers out again}';

    protected $description = 'Add (or remove) sample reviews on a development copy of the shop';

    /** Sample reviewers' emails end with this, so they can be found and removed. */
    private const EMAIL_DOMAIN = '@sample-reviews.test';

    private const REVIEWS = [
        ['Ella Morgan', 5, 'Lovely soft wool, true to size. I have worn it all week.'],
        ['Tom Price', 5, 'The colour is even better in person, and it washes well.'],
        ['Aisha Khan', 4, 'Warm without being bulky. The sleeves run a touch long.'],
        ['Rory Walsh', 5, 'Beautifully made: you can feel the quality of the cloth.'],
        ['Mei Chen', 5, 'Fits perfectly and the linen gets softer every wash.'],
        ['Sam Okafor', 4, 'Arrived quickly and looks great. Would buy again.'],
    ];

    public function handle(): int
    {
        if (app()->isProduction()) {
            $this->error('Sample reviews are for development copies only: on a live shop, reviews must come from real customers.');

            return self::FAILURE;
        }

        $existing = User::where('email', 'like', '%'.self::EMAIL_DOMAIN)->get();
        ProductRating::whereIn('user_id', $existing->pluck('id'))->delete();
        $existing->each->delete();

        if ($this->option('remove')) {
            $this->info("Removed {$existing->count()} sample reviewers and their reviews.");

            return self::SUCCESS;
        }

        $products = Product::active()->whereNotNull('image')->inRandomOrder()->take(count(self::REVIEWS))->get();
        if ($products->isEmpty()) {
            $this->error('No products with photos to review yet: run php artisan shop:import-demo first.');

            return self::FAILURE;
        }

        foreach ($products as $i => $product) {
            [$name, $rating, $review] = self::REVIEWS[$i];
            $user = User::create(['name' => $name, 'email' => Str::slug($name).self::EMAIL_DOMAIN, 'password' => Str::random(40)]);
            ProductRating::create(['user_id' => $user->id, 'product_id' => $product->id, 'rating' => $rating, 'review' => $review]);
        }

        $this->info("Added {$products->count()} sample reviews. Remove them with php artisan shop:sample-reviews --remove.");

        return self::SUCCESS;
    }
}
