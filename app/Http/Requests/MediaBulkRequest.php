<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
class MediaBulkRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return match ($this->input('action')) {
            'delete' => $user?->isAdministrator() || $user?->hasPermission('media.delete') || false,
            'move' => $user?->isAdministrator() || $user?->hasPermission('media.update') || $user?->hasPermission('media.folders.manage') || false,
            default => false,
        };
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'action' => ['required', Rule::in(['delete', 'move'])],
            'ids' => ['required', 'array', 'min:1', 'max:200'],
            'ids.*' => ['integer', 'exists:media,id'],
            'folder_id' => ['required_if:action,move', 'nullable', 'integer', 'exists:media_folders,id'],
        ];
    }
}
