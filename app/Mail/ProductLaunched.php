<?php

namespace App\Mail;

use App\Models\LaunchAlert;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Headers;
use Illuminate\Queue\SerializesModels;

/** The one email a launch alert sends: the piece is on sale. */
class ProductLaunched extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public LaunchAlert $alert)
    {
        $this->afterCommit();
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: "Now on sale: {$this->alert->product->name}");
    }

    public function headers(): Headers
    {
        $stop = route('launch-alerts.destroy', $this->alert->token);

        return new Headers(text: ['List-Unsubscribe' => "<{$stop}>", 'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click']);
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.launch.product-launched', with: [
            'product' => $this->alert->product,
            'url' => route('products.show', $this->alert->product),
            'stopUrl' => route('launch-alerts.destroy', $this->alert->token),
        ]);
    }
}
