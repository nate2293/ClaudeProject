<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Remembers a customer's measurements for "Find my size", one size chart at a time. */
class MeasurementsController extends Controller
{
    /** Size charts and the measurements each one asks for (see resources/js/data/size-charts.tsx). */
    public const CHARTS = [
        'clothing' => ['chest', 'waist'],
        'kids' => ['height', 'chest', 'waist'],
        'shoes' => ['foot'],
        'kids-shoes' => ['foot'],
    ];

    public function update(Request $request): RedirectResponse
    {
        $chart = $request->validate(['chart' => ['required', Rule::in(array_keys(self::CHARTS))]])['chart'];

        $values = $request->validate(collect(self::CHARTS[$chart])
            ->mapWithKeys(fn (string $measure) => [$measure => ['nullable', 'numeric', 'min:1', 'max:250']])
            ->all());

        $user = $request->user();
        $saved = $user->measurements ?? [];
        $saved[$chart] = array_filter(array_map(fn ($v) => $v === null ? null : (float) $v, $values), fn ($v) => $v !== null);
        if ($saved[$chart] === []) {
            unset($saved[$chart]);
        }

        $user->forceFill(['measurements' => $saved ?: null])->save();

        return back();
    }
}
