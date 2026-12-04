<?php

namespace App\Console\Commands;

use App\Enums\FulfilmentStatus;
use App\Enums\OrderStatus;
use App\Mail\OrderDelivered;
use App\Mail\OrderShipped;
use App\Models\Order;
use App\Shipping\Couriers;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

/**
 * Staff side of delivery, without an admin panel: move a paid order along its
 * timeline (packed, sent, delivered) and record the courier and tracking
 * number. The customer sees each step, with dates and a tracking link, on
 * their order page, and gets an email when it's sent (or its tracking number
 * changes) and when it's delivered.
 */
class FulfilOrder extends Command
{
    protected $signature = 'shop:fulfil
        {reference : Order reference}
        {step : packed, shipped or delivered}
        {--carrier= : Courier, e.g. "Royal Mail" or DPD (shipped)}
        {--tracking= : Tracking number (shipped)}
        {--url= : Tracking page, when the courier isn\'t one we link to ourselves}
        {--no-email : Don\'t email the customer about this step}';

    protected $description = 'Mark an order packed, sent or delivered, with its tracking details';

    public function handle(): int
    {
        $order = Order::firstWhere('reference', strtoupper((string) $this->argument('reference')));
        if (! $order) {
            $this->error('No order with that reference.');

            return self::FAILURE;
        }
        if (! in_array($order->status, [OrderStatus::Paid, OrderStatus::PartiallyRefunded], true)) {
            $this->error("Only paid orders can be fulfilled; this one is {$order->status->value}.");

            return self::FAILURE;
        }

        $now = now();
        $changes = match ($this->argument('step')) {
            'packed' => ['fulfilment_status' => FulfilmentStatus::Packed, 'packed_at' => $order->packed_at ?? $now],
            'shipped' => [
                'fulfilment_status' => FulfilmentStatus::Shipped,
                'packed_at' => $order->packed_at ?? $now,
                'shipped_at' => $order->shipped_at ?? $now,
                'carrier' => $this->option('carrier') ?? $order->carrier,
                'tracking_number' => $this->option('tracking') ?? $order->tracking_number,
                'tracking_url' => $this->option('url') ?? $order->tracking_url,
            ],
            'delivered' => [
                'fulfilment_status' => FulfilmentStatus::Shipped,
                'packed_at' => $order->packed_at ?? $now,
                'shipped_at' => $order->shipped_at ?? $now,
                'delivered_at' => $now,
            ],
            default => null,
        };

        if ($changes === null) {
            $this->error('Step must be one of: packed, shipped, delivered.');

            return self::FAILURE;
        }

        $wasShipped = $order->shipped_at !== null;
        $wasDelivered = $order->delivered_at !== null;
        $oldTracking = [$order->carrier, $order->tracking_number, $order->tracking_url];

        $order->forceFill($changes)->save();

        if (! $this->option('no-email') && $order->email) {
            $mail = match (true) {
                // Delivered straight away: one email, not "sent" and "delivered" together.
                ! $wasDelivered && $order->delivered_at !== null => new OrderDelivered($order),
                $this->argument('step') === 'shipped' && (! $wasShipped || $oldTracking !== [$order->carrier, $order->tracking_number, $order->tracking_url]) => new OrderShipped($order),
                default => null,
            };
            if ($mail) {
                Mail::to($order->email)->queue($mail);
                $this->line("Emailed {$order->email}.");
            }
        }

        $this->info("{$order->reference}: ".match (true) {
            $order->delivered_at !== null => 'delivered',
            default => $order->fulfilment_status->label(),
        }.'.');

        if ($order->tracking_number && ! $order->tracking_url && ! Couriers::trackingUrl($order->carrier, $order->tracking_number)) {
            $this->warn('No tracking link for that courier: add one with --url so the customer can track it.');
        }

        return self::SUCCESS;
    }
}
