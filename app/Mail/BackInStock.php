<?php

namespace App\Mail;

use App\Models\StockAlert;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Headers;
use Illuminate\Queue\SerializesModels;

/** The one email a back-in-stock alert sends. */
class BackInStock extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public StockAlert $alert)
    {
        $this->afterCommit();
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: "Back in stock: {$this->alert->product->name}");
    }

    public function headers(): Headers
    {
        $stop = route('stock-alerts.destroy', $this->alert->token);

        return new Headers(text: ['List-Unsubscribe' => "<{$stop}>", 'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click']);
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.stock.back-in-stock', with: [
            'alert' => $this->alert,
            'product' => $this->alert->product,
            'url' => route('products.show', $this->alert->product),
            'stopUrl' => route('stock-alerts.destroy', $this->alert->token),
        ]);
    }
}
