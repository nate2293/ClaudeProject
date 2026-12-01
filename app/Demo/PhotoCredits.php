<?php

namespace App\Demo;

/**
 * Credits for sourced photos (creator, licence, source), kept as JSON next to
 * the photos: openly licensed photos usually require attribution.
 */
class PhotoCredits
{
    public const PATH = DemoMedia::DIRECTORY.'CREDITS.json';

    /** @var array<string, array<string, mixed>> keyed by product slug */
    private array $entries;

    public function __construct(private readonly DemoMedia $media)
    {
        $disk = $media->disk();
        $this->entries = $disk->exists(self::PATH) ? (json_decode($disk->get(self::PATH), true) ?: []) : [];
    }

    /** @param  array<string, mixed>  $result  An Openverse result. */
    public function record(string $slug, string $productName, array $result): void
    {
        $this->entries[$slug] = [
            'product' => $productName,
            'title' => $result['title'] ?? null,
            'creator' => $result['creator'] ?? null,
            'licence' => self::licence($result),
            'source' => $result['foreign_landing_url'] ?? null,
            'url' => $result['url'] ?? null,
        ];
    }

    /** @return array<string, true> Photo URLs already credited, so they aren't used twice. */
    public function usedUrls(): array
    {
        return collect($this->entries)->pluck('url')->filter()->mapWithKeys(fn (string $url) => [$url => true])->all();
    }

    public function save(): void
    {
        $this->media->disk()->put(self::PATH, json_encode($this->entries, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), 'public');
    }

    public function clear(): void
    {
        $this->entries = [];
        $this->media->disk()->delete(self::PATH);
    }

    /** "BY 2.0", "CC0 1.0" and so on. */
    public static function licence(array $result): string
    {
        return trim(strtoupper((string) ($result['license'] ?? '')).' '.($result['license_version'] ?? ''));
    }
}
