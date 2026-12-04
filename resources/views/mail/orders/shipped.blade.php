<x-mail::message>
# Your order is on its way

Hi {{ \Illuminate\Support\Str::before($order->customer_name ?? 'there', ' ') }}, good news: order **{{ $order->reference }}** has left our studio
@if ($order->carrier) with {{ $order->carrier }}@endif and should arrive in 2–4 working days.

@if ($trackingUrl)
<x-mail::button :url="$trackingUrl">
Track your parcel
</x-mail::button>
@endif

@if ($order->tracking_number)
**Tracking number:** {{ $order->tracking_number }}<br>
@endif
@if ($orderUrl)
You can also follow each step in [My orders]({{ $orderUrl }}).
@endif

@include('mail.orders._items')

@include('mail.orders._address')


Thanks,<br>
{{ config('app.name') }}

@include('mail.orders._footer')
</x-mail::message>
