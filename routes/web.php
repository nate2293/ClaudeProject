<?php

use Illuminate\Support\Facades\Route;

// The starter kit's dashboard is replaced by the customer account area.
Route::redirect('dashboard', '/account/orders')->name('dashboard');

require __DIR__.'/shop.php';
require __DIR__.'/account.php';
require __DIR__.'/auth.php';

// Unknown addresses go through the web middleware (session, signed-in
// shopper, cart) so the 404 page shows the full shop header.
Route::fallback(fn () => abort(404));
