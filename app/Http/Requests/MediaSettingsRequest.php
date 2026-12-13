<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class MediaSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Gate::allows('settings.manage');
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $safe = config('cms.media.safe_extensions', []);

        return [
            'media_max_upload_mb' => ['required', 'integer', 'min:1', 'max:1024'],
            'media_allowed_extensions' => ['required', 'array', 'min:1'],
            'media_allowed_extensions.*' => ['string', Rule::in($safe)],
        ];
    }
}
