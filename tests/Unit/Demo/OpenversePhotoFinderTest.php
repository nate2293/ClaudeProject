<?php

namespace Tests\Unit\Demo;

use App\Demo\OpenversePhotoFinder as Finder;
use PHPUnit\Framework\TestCase;

class OpenversePhotoFinderTest extends TestCase
{
    public function test_garment_nouns_come_from_the_last_word_and_the_type()
    {
        $this->assertSame(['coat', 'jacket'], Finder::garmentNouns('Wool Car Coat', 'Outerwear'));
        $this->assertSame(['jumper', 'sweater', 'pullover', 'knit', 'cardigan'], Finder::garmentNouns('Lambswool Crew Neck', 'Knitwear'));
        $this->assertSame(['widget'], Finder::garmentNouns('Mystery Widget', 'Other'));
    }

    public function test_searches_go_from_specific_to_general()
    {
        $this->assertSame(
            ['Waxed Cotton Field Jacket', 'Field Jacket', 'jacket clothing', 'coat', 'jacket'],
            Finder::searchesFor('Waxed Cotton Field Jacket', 'Outerwear', ['jacket', 'coat']),
        );
        $this->assertSame(['Leather Belt', 'belt clothing', 'leather wallet', 'belt'], Finder::searchesFor('Leather Belt', 'Leather Goods', ['belt']));
    }

    public function test_results_must_name_the_garment_be_suitable_and_unused()
    {
        $nouns = ['coat'];

        $this->assertTrue(Finder::isUsable(['url' => 'https://a/1.jpg', 'title' => 'Mustard plaid car coat'], $nouns));
        $this->assertFalse(Finder::isUsable(['url' => 'https://a/2.jpg', 'title' => 'Llama close-up'], $nouns), 'Off-topic');
        $this->assertFalse(Finder::isUsable(['url' => 'https://a/3.jpg', 'title' => 'Coat contest'], $nouns), 'Unsuitable');
        $this->assertFalse(Finder::isUsable(['url' => 'https://a/1.jpg', 'title' => 'Car coat'], $nouns, ['https://a/1.jpg' => true]), 'Already used');
        $this->assertFalse(Finder::isUsable(['url' => '', 'title' => 'Coat'], $nouns), 'No photo');
        $this->assertFalse(Finder::isUsable(['url' => 'https://a/4.jpg', 'title' => 'Coat and bellybutton'], $nouns), 'Body shot');
    }

    public function test_ranking_prefers_closer_titles_and_portrait_photos()
    {
        $results = [
            ['url' => 'https://a/wide.jpg', 'title' => 'Car coat', 'width' => 1000, 'height' => 600],
            ['url' => 'https://a/tall.jpg', 'title' => 'Wool car coat', 'width' => 600, 'height' => 1000],
            ['url' => 'https://a/off.jpg', 'title' => 'A llama', 'width' => 600, 'height' => 1000],
        ];

        $ranked = Finder::rank($results, ['coat'], Finder::significantWords('Wool Car Coat'));

        $this->assertSame(['https://a/tall.jpg', 'https://a/wide.jpg'], array_column($ranked, 'url'));
    }
}
