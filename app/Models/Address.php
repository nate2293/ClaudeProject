<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A saved delivery address. One per customer can be the default. */
class Address extends Model
{
    protected $fillable = ['name', 'line1', 'line2', 'city', 'county', 'postcode', 'country', 'phone', 'is_default'];

    protected function casts(): array
    {
        return ['is_default' => 'boolean'];
    }

    /** @return BelongsTo<User, $this> */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** UK postcodes upper-case with a single space before the last three characters ("sw1a1aa" -> "SW1A 1AA"). */
    public static function formatPostcode(string $postcode): string
    {
        $compact = strtoupper(preg_replace('/\s+/', '', $postcode));

        return strlen($compact) > 3 ? substr($compact, 0, -3).' '.substr($compact, -3) : $compact;
    }

    /** Make this the customer's only default address. */
    public function makeDefault(): void
    {
        static::where('user_id', $this->user_id)->whereKeyNot($this->id)->update(['is_default' => false]);
        $this->update(['is_default' => true]);
    }

    /** As Stripe expects it on a customer's shipping details. @return array<string, mixed> */
    public function toStripeShipping(): array
    {
        return [
            'name' => $this->name,
            'phone' => $this->phone,
            'address' => array_filter([
                'line1' => $this->line1,
                'line2' => $this->line2,
                'city' => $this->city,
                'state' => $this->county,
                'postal_code' => $this->postcode,
                'country' => $this->country,
            ]),
        ];
    }

    /** @return array<string, mixed> */
    public function toFrontend(): array
    {
        return [
            'id' => $this->id,
            ...$this->only(['name', 'line1', 'line2', 'city', 'county', 'postcode', 'country', 'phone']),
            'isDefault' => $this->is_default,
        ];
    }
}
