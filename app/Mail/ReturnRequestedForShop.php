<?php

namespace App\Mail;

use App\Models\ReturnRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** To the shop: a customer has started a return. */
class ReturnRequestedForShop extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public ReturnRequest $return)
    {
        $this->afterCommit();
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: "Return started: {$this->return->reference} (order {$this->return->order->reference})");
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.returns.requested-shop', with: ['return' => $this->return]);
    }
}
