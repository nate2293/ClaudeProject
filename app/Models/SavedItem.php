<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** A product a signed-in customer saved for later (optionally as part of an outfit). */
class SavedItem extends Model
{
    protected $fillable = ['user_id', 'product_id', 'outfit'];

    /** @return BelongsTo<Product, $this> */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
