<?php

namespace App\Stylist;

/** What the stylist said, and the outfits it put on screen. */
final class StylistReply
{
    /**
     * @param  list<array{title: string, note: string, items: list<array{product_id: int, colour: ?string, reason: string}>}>  $outfits
     */
    public function __construct(
        public readonly string $text,
        public readonly array $outfits = [],
        public readonly bool $failed = false,
    ) {}
}
