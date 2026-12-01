<x-mail::message>
# It’s back

**{{ $product->name }}** in {{ $alert->colour }}, size {{ $alert->size }}, is back in stock. It may not be for long.

<x-mail::button :url="$url">
Shop it now
</x-mail::button>

You asked us to email you once when this was back, so we won’t email you about it again.

<small>Didn’t ask for this? [Stop this alert]({{ $stopUrl }}).</small>
</x-mail::message>
