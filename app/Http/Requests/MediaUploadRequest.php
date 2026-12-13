<?php

namespace App\Http\Requests;

use App\Services\SettingsService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class MediaUploadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Gate::allows('create', \App\Models\Media::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $settings = app(SettingsService::class);
        $allowed = $settings->get('media_allowed_extensions', []);
        $maxKb = max(1, (int) $settings->get('media_max_upload_mb', 20) * 1024);

        return [
            'files' => ['required', 'array', 'min:1', 'max:20'],
            'files.*' => [
                'required',
                'file',
                'max:'.$maxKb,
                'mimes:'.implode(',', $allowed),
                'extensions:'.implode(',', $allowed),
            ],
            'folder_id' => ['nullable', 'integer', 'exists:media_folders,id'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        $settings = app(SettingsService::class);
        $max = $settings->get('media_max_upload_mb', 20);

        return [
            'files.*.mimes' => "This file type is not allowed. Check Settings → Media for the accepted formats.",
            'files.*.extensions' => 'This file extension is not allowed.',
            'files.*.max' => "Each file must be smaller than {$max} MB.",
        ];
    }
}
