<x-mail::table>
| Item | Qty | Reason |
| :--- | :-: | :--- |
@foreach ($return->items as $line)
| {{ $line->orderItem->product_name }}<br><small>{{ $line->orderItem->colour }}, size {{ $line->orderItem->size }}</small> | {{ $line->quantity }} | {{ $line->reason->label() }} |
@endforeach
</x-mail::table>
