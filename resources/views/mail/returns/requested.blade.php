<x-mail::message>
# Your return is started

Your return reference is **{{ $return->reference }}** (order {{ $return->order->reference }}).

@include('mail.returns._items')

## How to send it back

1. Pack the items unworn, with their tags, in the original packaging if you can.
2. Write **{{ $return->reference }}** on a note inside the parcel.
@if ($address)
3. Send it to: **{{ $legalName }}, {{ $address }}**. Keep your proof of postage.
@else
3. We’ll email you the returns address shortly. Keep your proof of postage when you send it.
@endif

We’ll refund you to your original payment method within 14 days of receiving the items, and email you when we do.

@if ($return->note)
Your note: “{{ $return->note }}”
@endif
</x-mail::message>
