<?php

namespace App\Http\Requests;

use App\Models\MediaFolder;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Validator;

class MediaFolderRequest extends FormRequest
{
    public function authorize(): bool
    {
        $folder = $this->route('folder');

        return $folder instanceof MediaFolder
            ? Gate::allows('update', $folder)
            : Gate::allows('create', MediaFolder::class);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100'],
            'parent_id' => ['nullable', 'integer', 'exists:media_folders,id'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator) {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $folder = $this->route('folder');
                $name = trim((string) $this->input('name'));
                $parentId = $this->input('parent_id');

                if ($folder instanceof MediaFolder && $folder->id === (int) $parentId) {
                    $validator->errors()->add('parent_id', 'A folder cannot be its own parent.');

                    return;
                }

                $exists = MediaFolder::query()
                    ->where('name', $name)
                    ->when(
                        $parentId === null,
                        fn ($query) => $query->whereNull('parent_id'),
                        fn ($query) => $query->where('parent_id', $parentId),
                    )
                    ->when($folder, fn ($query) => $query->whereKeyNot($folder->id))
                    ->exists();

                if ($exists) {
                    $validator->errors()->add('name', 'A folder with this name already exists in this location.');
                }
            },
        ];
    }
}
