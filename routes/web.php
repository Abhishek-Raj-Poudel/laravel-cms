<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\Media\MediaCollectionController;
use App\Http\Controllers\Media\MediaFolderController;
use App\Http\Controllers\Media\MediaTagController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\PageController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\Taxonomy\CategoryController;
use App\Http\Controllers\Taxonomy\TagController;
use Illuminate\Support\Facades\Route;

Route::redirect('/', '/dashboard')->name('home');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::get('pages/{page}/preview', [PageController::class, 'preview'])->name('pages.preview');
    Route::patch('pages/{page}/status', [PageController::class, 'updateStatus'])->name('pages.status');
    Route::resource('pages', PageController::class)->except(['show']);

    Route::get('posts/{post}/preview', [PostController::class, 'preview'])->name('posts.preview');
    Route::patch('posts/{post}/status', [PostController::class, 'updateStatus'])->name('posts.status');
    Route::resource('posts', PostController::class)->except(['show']);

    Route::get('media/browse', [MediaController::class, 'browse'])->name('media.browse');
    Route::get('media', [MediaController::class, 'index'])->name('media.index');
    Route::post('media', [MediaController::class, 'store'])->name('media.store');
    Route::post('media/bulk', [MediaController::class, 'bulk'])->name('media.bulk');
    Route::patch('media/{media}', [MediaController::class, 'update'])->name('media.update');
    Route::delete('media/{media}', [MediaController::class, 'destroy'])->name('media.destroy');

    Route::post('media/folders', [MediaFolderController::class, 'store'])->name('media.folders.store');
    Route::patch('media/folders/{folder}', [MediaFolderController::class, 'update'])->name('media.folders.update');
    Route::delete('media/folders/{folder}', [MediaFolderController::class, 'destroy'])->name('media.folders.destroy');

    Route::post('media/tags', [MediaTagController::class, 'store'])->name('media.tags.store');
    Route::patch('media/tags/{tag}', [MediaTagController::class, 'update'])->name('media.tags.update');
    Route::delete('media/tags/{tag}', [MediaTagController::class, 'destroy'])->name('media.tags.destroy');

    Route::post('media/collections', [MediaCollectionController::class, 'store'])->name('media.collections.store');
    Route::patch('media/collections/{collection}', [MediaCollectionController::class, 'update'])->name('media.collections.update');
    Route::delete('media/collections/{collection}', [MediaCollectionController::class, 'destroy'])->name('media.collections.destroy');

    Route::resource('categories', CategoryController::class)->except(['show', 'create', 'edit']);
    Route::resource('tags', TagController::class)->except(['show', 'create', 'edit']);
});

require __DIR__.'/settings.php';
