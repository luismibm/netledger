<?php

namespace App\Http\Controllers;

use App\Models\Category;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class CategoryController extends Controller
{
    /**
     * Rename a category or change its colour.
     */
    public function update(Request $request, Category $category): RedirectResponse
    {
        Gate::authorize('manage', $category);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:64'],
            'color' => ['nullable', 'regex:/^#[0-9a-fA-F]{6}$/'],
        ]);

        $taken = $request->user()->categories()
            ->whereKeyNot($category->id)
            ->whereRaw('lower(trim(name)) = ?', [mb_strtolower(trim($validated['name']))])
            ->exists();

        if ($taken) {
            return back()->withErrors(['name' => __('You already have a category with that name.')]);
        }

        $category->update($validated);

        return back();
    }

    /**
     * Delete a category; its transactions simply become uncategorised.
     */
    public function destroy(Request $request, Category $category): RedirectResponse
    {
        Gate::authorize('manage', $category);

        $category->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('Category deleted.')]);

        return back();
    }
}
