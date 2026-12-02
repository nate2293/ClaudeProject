<?php

namespace App\Mail;

use App\Models\ReturnRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** To the customer: their return reference and how to send the parcel. */
class ReturnRequested extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public ReturnRequest $return)
    {
        $this->afterCommit();
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: "Your return {$this->return->reference} for order {$this->return->order->reference}");
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.returns.requested', with: [
            'return' => $this->return,
            'address' => config('shop.business.address'),
            'legalName' => config('shop.business.legal_name'),
        ]);
    }
}
