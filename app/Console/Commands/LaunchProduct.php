<?php

namespace App\Console\Commands;

use App\Models\Product;
use Carbon\CarbonImmutable;
use Illuminate\Console\Command;
use Throwable;

/** Sets when a piece goes on sale; until then it shows as "Coming soon". */
class LaunchProduct extends Command
{
    protected $signature = 'shop:launch
        {product : The product slug}
        {when? : When it goes on sale, e.g. "2027-01-15 09:00" or "+2 weeks"}
        {--now : Put it on sale straight away}';

    protected $description = 'Show or set when a product launches ("Coming soon" until then)';

    public function handle(): int
    {
        $product = Product::where('slug', $this->argument('product'))->first();
        if (! $product) {
            $this->error('No product with that slug.');

            return self::FAILURE;
        }

        if ($this->option('now')) {
            $product->update(['launches_at' => null]);
            $this->info("{$product->name} is on sale now.");
            $this->call('shop:notify-launches');

            return self::SUCCESS;
        }

        if ($this->argument('when') === null) {
            $this->line($product->launches_at?->isFuture()
                ? "{$product->name} launches {$product->launches_at->format('j F Y, H:i')}."
                : "{$product->name} is on sale.");

            return self::SUCCESS;
        }

        try {
            $when = CarbonImmutable::parse((string) $this->argument('when'));
        } catch (Throwable) {
            $this->error('That date wasn’t understood. Try "2027-01-15 09:00" or "+2 weeks".');

            return self::FAILURE;
        }

        if ($when->isPast()) {
            $this->error('That date has passed. Use --now to put it on sale straight away.');

            return self::FAILURE;
        }

        $product->update(['launches_at' => $when]);
        $this->info("{$product->name} is coming soon, launching {$when->format('j F Y, H:i')}.");

        return self::SUCCESS;
    }
}
