<x-mail::message>
# Your order has arrived

Hi {{ \Illuminate\Support\Str::before($order->customer_name ?? 'there', ' ') }}, order **{{ $order->reference }}** has been delivered. We hope you love it.

@if ($orderUrl)
How did we do? A star rating and a line or two helps other shoppers choose, and helps us make things better.

<x-mail::button :url="$orderUrl">
Rate your pieces
</x-mail::button>
@endif

Not quite right? Anything unworn with its tags can come back within {{ config('shop.return_days') }} days, free. See our [returns policy]({{ route('pages.returns') }}).

@include('mail.orders._items')

Thanks,<br>
{{ config('app.name') }}

@include('mail.orders._footer')
</x-mail::message>
