<x-mail::message>
# It’s here

**{{ $product->name }}** is now on sale.

<x-mail::button :url="$url">
Shop it now
</x-mail::button>

You asked us to email you when this launched, so we won’t email you about it again.

<small>Didn’t ask for this? [Stop this alert]({{ $stopUrl }}).</small>
</x-mail::message>
