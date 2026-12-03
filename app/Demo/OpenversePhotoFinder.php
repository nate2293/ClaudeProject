<?php

namespace App\Demo;

use App\Models\Product;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

/**
 * Finds an openly licensed photo for a product on Openverse (https://openverse.org).
 *
 * Searches run from most to least specific until one gives usable results.
 * A result is usable when its title names the garment (or a synonym), isn't
 * off-topic or unsuitable, and its photo isn't already used. Usable results
 * are ranked by how many words they share with the product name, with a
 * point for portrait photos, which suit the product cards.
 */
class OpenversePhotoFinder
{
    private const API = 'https://api.openverse.org/v1/images/';

    /** Titles that mean a photo is off-topic or unsuitable for a shop. */
    private const UNSUITABLE = '/\b(contest|wet|funeral|sexy|nude|naked|bikini|lingerie|underwear|costume|cosplay|fetish|llama|animal|dog|cat|horse|astronaut|nasa|football|soccer|united|team|uniform|army|military|police|war|protest|museum|illustration|drawing|painting|engraving|poster|logo|cartoon|sticker|clipart|vector|png|icon|bellybutton|belly|navel)\b/i';

    /** Garment words (and synonyms) a photo's title must contain, by a product's last name word or type. */
    private const GARMENT_SYNONYMS = [
        'jumper' => ['jumper', 'sweater', 'pullover', 'knit'], 'neck' => ['jumper', 'sweater', 'pullover', 'knit'],
        'knitwear' => ['jumper', 'sweater', 'cardigan', 'knit'], 'cardigan' => ['cardigan'],
        'skirt' => ['skirt'], 'skirts' => ['skirt'], 'overcoat' => ['coat', 'overcoat'], 'coat' => ['coat'],
        'jacket' => ['jacket'], 'outerwear' => ['coat', 'jacket'], 'shirt' => ['shirt'], 'overshirt' => ['shirt', 'overshirt', 'flannel'],
        'shirts' => ['shirt'], 'trousers' => ['trousers', 'pants'], 'chinos' => ['chinos', 'chino', 'trousers', 'pants'],
        'tee' => ['t-shirt', 'tshirt', 'tee'], 'essentials' => ['t-shirt', 'tshirt', 'tee'], 'jeans' => ['jeans', 'denim'],
        'denim' => ['jeans', 'denim'], 'scarf' => ['scarf'], 'scarves' => ['scarf'], 'beanie' => ['beanie', 'hat'],
        'hats' => ['beanie', 'hat'], 'gloves' => ['gloves', 'mittens'], 'holder' => ['card holder', 'wallet', 'cardholder'],
        'leather goods' => ['wallet', 'card holder', 'belt'], 'bag' => ['bag', 'tote'], 'tote' => ['tote', 'bag'], 'bags' => ['bag', 'tote'],
        'belt' => ['belt'], 'raincoat' => ['raincoat', 'rain coat', 'rain jacket'], 'top' => ['top', 'shirt', 'breton'],
        'dungarees' => ['dungarees', 'overalls'], 'boots' => ['boots', 'wellies', 'wellington'], 'hat' => ['hat', 'beanie'],
    ];

    /**
     * For pieces whose own name only finds poor photos: a search to try first,
     * and the title words that count as a match for it.
     */
    private const SEARCH_HINTS = [
        // The name finds a museum catalogue shot; a close-up of the cloth suits the shop better.
        'Kids\' Corduroy Trousers' => ['corduroy cords', ['cords']],
    ];

    /** Search words per product type, when the product's own name finds nothing. */
    private const TYPE_SEARCH = [
        'Bags' => 'handbag', 'Denim' => 'jeans', 'Dresses' => 'dress', 'Essentials' => 't-shirt',
        'Gloves' => 'wool gloves', 'Hats' => 'beanie hat', 'Jewellery' => 'necklace', 'Knitwear' => 'knit jumper',
        'Leather Goods' => 'leather wallet', 'Outerwear' => 'coat', 'Scarves' => 'scarf', 'Shirts' => 'shirt',
        'Shoes' => 'shoes', 'Skirts' => 'skirt', 'Sunglasses' => 'sunglasses', 'Tops' => 'blouse', 'Trousers' => 'trousers',
    ];

    /**
     * Results worth trying for a product, best first.
     *
     * @param  array<string, true>  $usedUrls  Photo URLs already taken by other products.
     * @return list<array<string, mixed>>
     */
    public function candidates(Product $product, array $usedUrls = []): array
    {
        $nouns = self::garmentNouns($product->name, $product->type);
        $nameWords = self::significantWords($product->name);
        $searches = self::searchesFor($product->name, $product->type, $nouns);

        if ($hint = self::SEARCH_HINTS[$product->name] ?? null) {
            [$query, $extraNouns] = $hint;
            $nouns = [...$nouns, ...$extraNouns];
            array_unshift($searches, $query);
        }

        foreach ($searches as $query) {
            $ranked = self::rank($this->search($query), $nouns, $nameWords, $usedUrls);
            if ($ranked !== []) {
                return $ranked;
            }
        }

        return [];
    }

    /**
     * Searches from most to least specific: the full name, its last two words
     * ("Field Jacket"), the garment as clothing, the type's search, the garment.
     *
     * @param  list<string>  $nouns
     * @return list<string>
     */
    public static function searchesFor(string $name, string $type, array $nouns): array
    {
        $words = preg_split('/\s+/', trim($name));

        return array_values(array_unique(array_filter([
            $name,
            count($words) > 2 ? implode(' ', array_slice($words, -2)) : null,
            $nouns[0].' clothing',
            self::TYPE_SEARCH[$type] ?? null,
            $nouns[0],
        ])));
    }

    /**
     * Words a photo's title must contain to show this garment, from the last
     * word of its name ("Wool Car Coat" -> coat) and its type.
     *
     * @return list<string>
     */
    public static function garmentNouns(string $name, string $type): array
    {
        $lastWord = Str::lower(Str::afterLast(trim($name), ' '));
        $byName = self::GARMENT_SYNONYMS[$lastWord] ?? [$lastWord];
        $byType = self::GARMENT_SYNONYMS[Str::lower($type)] ?? [];

        return array_values(array_unique([...$byName, ...$byType]));
    }

    /**
     * Usable results, best first, without repeats.
     *
     * @param  list<array<string, mixed>>  $results
     * @param  list<string>  $nouns
     * @param  list<string>  $nameWords
     * @param  array<string, true>  $usedUrls
     * @return list<array<string, mixed>>
     */
    public static function rank(array $results, array $nouns, array $nameWords, array $usedUrls = []): array
    {
        return collect($results)
            ->filter(fn (array $result) => self::isUsable($result, $nouns, $usedUrls))
            ->sortByDesc(fn (array $result) => self::score($result, $nameWords))
            ->unique('url')
            ->values()
            ->all();
    }

    /**
     * @param  array<string, mixed>  $result
     * @param  list<string>  $nouns
     * @param  array<string, true>  $usedUrls
     */
    public static function isUsable(array $result, array $nouns, array $usedUrls = []): bool
    {
        $url = (string) ($result['url'] ?? '');
        $title = Str::lower((string) ($result['title'] ?? ''));

        return $url !== ''
            && ! isset($usedUrls[$url])
            && ! preg_match(self::UNSUITABLE, $title)
            && collect($nouns)->contains(fn (string $noun) => str_contains($title, $noun));
    }

    /**
     * Words shared with the product name, plus one for a portrait photo.
     *
     * @param  array<string, mixed>  $result
     * @param  list<string>  $nameWords
     */
    public static function score(array $result, array $nameWords): int
    {
        $title = Str::lower((string) ($result['title'] ?? ''));
        $sharedWords = collect($nameWords)->filter(fn (string $word) => str_contains($title, $word))->count();
        $isPortrait = ($result['height'] ?? 0) >= ($result['width'] ?? 1);

        return $sharedWords + ($isPortrait ? 1 : 0);
    }

    /** @return list<string> Lower-case words of three letters or more. */
    public static function significantWords(string $text): array
    {
        return collect(preg_split('/[^a-z]+/', Str::lower($text)))->filter(fn (string $word) => strlen($word) > 2)->values()->all();
    }

    /** @return list<array<string, mixed>> */
    private function search(string $query): array
    {
        try {
            return Http::timeout(20)->retry(2, 1000)
                ->withUserAgent('LoomLaneDemoImporter/1.0')
                ->get(self::API, ['q' => $query, 'page_size' => 20, 'license_type' => 'commercial', 'mature' => 'false'])
                ->throw()
                ->json('results', []);
        } catch (\Throwable) {
            return [];
        }
    }
}
