<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\GeneralSettingsRequest;
use App\Http\Requests\MediaSettingsRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use App\Services\MediaUsageService;
use App\Services\SettingsService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class GeneralSettingsController extends Controller
{
    private const KEYS = [
        'site_name', 'site_tagline', 'contact_email', 'logo_media_id', 'favicon_media_id',
        'posts_per_page', 'default_seo_title', 'default_seo_description',
    ];

    public function edit(SettingsService $settings): Response
    {
        Gate::authorize('settings.manage');

        $values = Arr::only($settings->all(), self::KEYS);
        $logo = $values['logo_media_id'] ? Media::query()->with('variants')->find($values['logo_media_id']) : null;
        $favicon = $values['favicon_media_id'] ? Media::query()->with('variants')->find($values['favicon_media_id']) : null;

        return Inertia::render('settings/general', [
            'settings' => $values,
            'logo' => $logo ? MediaResource::make($logo)->resolve() : null,
            'favicon' => $favicon ? MediaResource::make($favicon)->resolve() : null,
        ]);
    }

    public function update(GeneralSettingsRequest $request, SettingsService $settings, MediaUsageService $usage): RedirectResponse
    {
        $settings->update($request->validated(), 'general');
        $usage->syncSettings();

        Inertia::flash('toast', ['type' => 'success', 'message' => 'Settings saved.']);

        return back();
    }
}
