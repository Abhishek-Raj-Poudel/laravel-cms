<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\MediaSettingsRequest;
use App\Services\SettingsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class MediaSettingsController extends Controller
{
    public function edit(SettingsService $settings): Response
    {
        Gate::authorize('settings.manage');

        return Inertia::render('settings/media', [
            'settings' => Arr::only($settings->all(), ['media_max_upload_mb', 'media_allowed_extensions']),
            'options' => config('cms.media.safe_extensions', []),
        ]);
    }

    public function update(MediaSettingsRequest $request, SettingsService $settings): RedirectResponse
    {
        $data = $request->validated();
        $data['media_allowed_extensions'] = array_values(array_unique(array_map('strtolower', $data['media_allowed_extensions'])));

        $settings->update($data, 'media');

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Media settings saved.']);

        return back();
    }
}
