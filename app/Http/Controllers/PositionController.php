<?php

namespace App\Http\Controllers;

use App\Models\Position;
use App\Support\Money;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class PositionController extends Controller
{
    /**
     * Set what went into a holding. Empty clears it.
     */
    public function update(Request $request, Position $position): RedirectResponse
    {
        Gate::authorize('manage', $position);

        $validated = $request->validate([
            'cost' => ['nullable', 'numeric', 'decimal:0,2', 'min:0', 'max:9999999999'],
        ]);

        $position->update([
            'cost' => $validated['cost'] === null ? null : Money::cents($validated['cost']),
        ]);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Contribution updated.')]);

        return back();
    }
}
