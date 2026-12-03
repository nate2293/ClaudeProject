<?php

namespace App\Shipping;

use Illuminate\Support\Str;

/**
 * Tracking pages for the couriers UK shops use most, so an order with just a
 * carrier and tracking number still gets a "Track parcel" link.
 */
class Couriers
{
    /** Carrier name (lowercase, matched anywhere in what staff typed) => tracking page; {number} is replaced. */
    private const TRACKING_PAGES = [
        'royal mail' => 'https://www.royalmail.com/track-your-item#/tracking-results/{number}',
        'parcelforce' => 'https://www.parcelforce.com/track-trace?trackNumber={number}',
        'dpd' => 'https://track.dpd.co.uk/parcels/{number}',
        'evri' => 'https://www.evri.com/track/parcel/{number}/details',
        'hermes' => 'https://www.evri.com/track/parcel/{number}/details',
        'dhl' => 'https://www.dhl.com/gb-en/home/tracking/tracking-parcel.html?submit=1&tracking-id={number}',
        'ups' => 'https://www.ups.com/track?tracknum={number}',
        'fedex' => 'https://www.fedex.com/fedextrack/?trknbr={number}',
        'yodel' => 'https://www.yodel.co.uk/tracking/{number}',
    ];

    /** The courier's tracking page for this parcel, or null for a courier we don't know. */
    public static function trackingUrl(?string $carrier, ?string $number): ?string
    {
        if (! $carrier || ! $number) {
            return null;
        }

        $name = Str::lower($carrier);
        foreach (self::TRACKING_PAGES as $key => $page) {
            if (str_contains($name, $key)) {
                return str_replace('{number}', rawurlencode(trim($number)), $page);
            }
        }

        return null;
    }

    /** @return list<string> */
    public static function known(): array
    {
        return array_keys(self::TRACKING_PAGES);
    }
}
