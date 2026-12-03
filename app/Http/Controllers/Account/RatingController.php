<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use App\Ratings\Ratings;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class RatingController extends Controller
{
    public function store(Request $request, Ratings $ratings): RedirectResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer'],
            'rating' => ['required', 'integer', 'min:0', 'max:'.Ratings::MAX],
            'review' => ['sometimes', 'nullable', 'string', 'max:'.Ratings::REVIEW_MAX],
        ]);

        if (! $ratings->canRate($request->user(), $data['product_id'])) {
            throw ValidationException::withMessages(['rating' => 'You can rate pieces once they’ve been sent to you.']);
        }

        // A review is only changed when the form sends one, so tapping stars keeps it.
        $review = $request->has('review') ? (string) ($data['review'] ?? '') : null;
        $ratings->rate($request->user(), $data['product_id'], $data['rating'], $review);

        return back();
    }
}
