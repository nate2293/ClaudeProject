<?php

namespace App\Console\Commands;

use App\Mail\BackInStock;
use App\Models\StockAlert;
use App\Models\StockLevel;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

/**
 * Emails everyone waiting for a variant that's back in stock, once each.
 *
 * Stock changes through conditional updates (see App\Inventory\Inventory), so
 * this checks pending alerts on a schedule rather than hooking every change;
 * shop:stock also runs it straight after a restock.
 */
class NotifyRestocks extends Command
{
    protected $signature = 'shop:notify-restocks';

    protected $description = 'Send back-in-stock emails for variants that can be bought again';

    public function handle(): int
    {
        $sent = 0;

        StockAlert::pending()
            ->whereHas('product', fn ($q) => $q->active())
            ->with('product')
            ->chunkById(200, function ($alerts) use (&$sent) {
                foreach ($alerts as $alert) {
                    if (! $this->isAvailable($alert)) {
                        continue;
                    }

                    // Mark first, so an overlapping run can't send the same alert twice.
                    $claimed = StockAlert::whereKey($alert->id)->whereNull('notified_at')->update(['notified_at' => now()]);
                    if ($claimed) {
                        Mail::to($alert->email)->queue(new BackInStock($alert));
                        $sent++;
                    }
                }
            });

        $this->info("Sent {$sent} back-in-stock ".str('email')->plural($sent).'.');

        return self::SUCCESS;
    }

    private function isAvailable(StockAlert $alert): bool
    {
        return StockLevel::where('product_id', $alert->product_id)
            ->where('colour', $alert->colour)
            ->where('size', $alert->size)
            ->whereColumn('on_hand', '>', 'reserved')
            ->exists();
    }
}
