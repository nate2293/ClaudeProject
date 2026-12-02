<x-mail::message>
# Return started: {{ $return->reference }}

Order **{{ $return->order->reference }}**, {{ $return->order->customer_name ?? $return->order->email }}.

@include('mail.returns._items')

@if ($return->note)
Customer’s note: “{{ $return->note }}”
@endif

When the parcel arrives: `php artisan shop:return {{ $return->reference }} received`, then refund in the Stripe Dashboard and run `php artisan shop:return {{ $return->reference }} refunded`.
</x-mail::message>
