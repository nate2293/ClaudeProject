<?php

namespace App\Demo;

use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

/**
 * Downloads demo photos onto the media disk (the site's CSP only allows its own
 * images) and removes them again. Everything lives under products/demo/.
 */
class DemoMedia
{
    public const DIRECTORY = 'products/demo/';

    /** Sourced photos for the real catalogue's products (as opposed to DummyJSON's own). */
    public const SOURCED_PREFIX = self::DIRECTORY.'photo-';

    public const DUMMYJSON_CDN = 'https://cdn.dummyjson.com/';

    private const MAX_BYTES = 5_000_000;

    /**
     * Save the image at $url as products/demo/{$name}.{ext}. Only HTTPS, only
     * images, only up to 5 MB; $requiredPrefix narrows which hosts are allowed.
     *
     * @return string|null The stored path, or null if it couldn't be used.
     */
    public function download(?string $url, string $name, string $requiredPrefix = 'https://'): ?string
    {
        if (! $this->isAllowedUrl($url, $requiredPrefix)) {
            return null;
        }

        $response = $this->fetch($url);
        if (! $response || ! $this->isUsableImage($response)) {
            return null;
        }

        $path = self::DIRECTORY.$name.'.'.$this->extensionFor($response->header('Content-Type'));
        $this->disk()->put($path, $response->body(), 'public');

        return $path;
    }

    public function delete(?string $path): void
    {
        if ($path && str_starts_with($path, self::DIRECTORY)) {
            $this->disk()->delete($path);
        }
    }

    public function disk(): Filesystem
    {
        return Storage::disk(config('shop.media_disk'));
    }

    private function isAllowedUrl(?string $url, string $requiredPrefix): bool
    {
        return $url !== null && str_starts_with($url, 'https://') && str_starts_with($url, $requiredPrefix);
    }

    private function fetch(string $url): ?Response
    {
        try {
            return Http::timeout(20)->retry(2, 500)->get($url);
        } catch (\Throwable) {
            return null;
        }
    }

    private function isUsableImage(Response $response): bool
    {
        return $response->successful()
            && str_starts_with((string) $response->header('Content-Type'), 'image/')
            && strlen($response->body()) <= self::MAX_BYTES;
    }

    private function extensionFor(string $contentType): string
    {
        return match (true) {
            str_contains($contentType, 'webp') => 'webp',
            str_contains($contentType, 'png') => 'png',
            default => 'jpg',
        };
    }
}
