<?php

namespace App\Stylist;

/** Receives a stylist reply as it happens (see OutfitStylist::reply with events). */
interface StylistEvents
{
    /** A piece of the reply text, as Claude writes it. */
    public function text(string $delta): void;

    /**
     * An outfit, as soon as Claude has shown it.
     *
     * @param  array{title: string, note: string, items: list<array{product_id: int, colour: ?string, reason: string}>}  $outfit
     */
    public function outfit(array $outfit): void;
}
