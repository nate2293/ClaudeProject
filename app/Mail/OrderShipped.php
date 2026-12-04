<?php

namespace App\Mail;

use App\Models\Order;
use App\Shipping\Couriers;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Sent when an order leaves the studio, with the courier and tracking link. */
class OrderShipped extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public Order $order)
    {
        $this->afterCommit();
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: "Your order {$this->order->reference} is on its way");
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.orders.shipped', with: [
            'order' => $this->order->loadMissing('items'),
            'trackingUrl' => $this->order->tracking_url ?: Couriers::trackingUrl($this->order->carrier, $this->order->tracking_number),
            // Order pages and ratings are for account holders; guests get the reference to quote.
            'orderUrl' => $this->order->user_id ? route('account.orders.show', $this->order->reference) : null,
        ]);
    }
}
