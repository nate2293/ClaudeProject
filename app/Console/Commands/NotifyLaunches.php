<?php

namespace App\Console\Commands;

use App\Mail\ProductLaunched;
use App\Models\LaunchAlert;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

/** Emails everyone waiting for a coming-soon piece once it has launched, once each. */
class NotifyLaunches extends Command
{
    protected $signature = 'shop:notify-launches';

    protected $description = 'Send "now on sale" emails for pieces that have launched';

    public function handle(): int
    {
        $sent = 0;

        LaunchAlert::pending()
            ->whereHas('product', fn ($q) => $q->active())
            ->with('product')
            ->chunkById(200, function ($alerts) use (&$sent) {
                foreach ($alerts as $alert) {
                    // Mark first, so an overlapping run can't send the same alert twice.
                    if (LaunchAlert::whereKey($alert->id)->whereNull('notified_at')->update(['notified_at' => now()])) {
                        Mail::to($alert->email)->queue(new ProductLaunched($alert));
                        $sent++;
                    }
                }
            });

        $this->info("Sent {$sent} launch ".str('email')->plural($sent).'.');

        return self::SUCCESS;
    }
}
