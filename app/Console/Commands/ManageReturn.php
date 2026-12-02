<?php

namespace App\Console\Commands;

use App\Enums\ReturnStatus;
use App\Models\ReturnRequest;
use Illuminate\Console\Command;

/**
 * Staff side of returns, without an admin panel: show a return, or move it on
 * (received when the parcel arrives, refunded once refunded in Stripe, or
 * rejected/cancelled). The refund itself is made in the Stripe Dashboard; its
 * webhook updates the order and emails the customer.
 */
class ManageReturn extends Command
{
    protected $signature = 'shop:return
        {reference? : Return reference (R-...); leave out to list open returns}
        {status? : received, refunded, rejected or cancelled}
        {--note= : A note kept on the return}';

    protected $description = 'List returns, or show or update one';

    public function handle(): int
    {
        if (! $this->argument('reference')) {
            return $this->listOpen();
        }

        $return = ReturnRequest::with('items.orderItem', 'order')->firstWhere('reference', strtoupper($this->argument('reference')));
        if (! $return) {
            $this->error('No return with that reference.');

            return self::FAILURE;
        }

        if ($status = $this->argument('status')) {
            $next = ReturnStatus::tryFrom($status);
            if (! $next || $next === ReturnStatus::Requested) {
                $this->error('Status must be one of: received, refunded, rejected, cancelled.');

                return self::FAILURE;
            }

            $return->update([
                'status' => $next,
                'staff_note' => $this->option('note') ?? $return->staff_note,
                'received_at' => $next === ReturnStatus::Received ? now() : $return->received_at,
                'resolved_at' => in_array($next, [ReturnStatus::Refunded, ReturnStatus::Rejected, ReturnStatus::Cancelled], true) ? now() : null,
            ]);
        }

        $this->info("{$return->reference} for order {$return->order->reference}: {$return->status->label()}");
        $this->table(['Item', 'Colour', 'Size', 'Qty', 'Reason'], $return->items->map(fn ($line) => [
            $line->orderItem->product_name, $line->orderItem->colour, $line->orderItem->size, $line->quantity, $line->reason->label(),
        ]));

        return self::SUCCESS;
    }

    private function listOpen(): int
    {
        $open = ReturnRequest::with('order')->whereIn('status', [ReturnStatus::Requested, ReturnStatus::Received])->oldest()->get();

        $this->table(['Return', 'Order', 'Status', 'Started'], $open->map(fn (ReturnRequest $return) => [
            $return->reference, $return->order->reference, $return->status->label(), $return->created_at->toDateString(),
        ]));

        return self::SUCCESS;
    }
}
