<?php

namespace App\Demo;

/**
 * Sample kids' clothing for the demo shop. DummyJSON has no kids' department,
 * so these are written here; their photos come from Openverse like any other
 * demo product without one. Testing only, like the rest of App\Demo.
 */
class KidsCatalogue
{
    public const DEPARTMENT = 'Kids';

    /** Shown in the menu after the other departments. */
    public const POSITION = 3;

    public const CLOTHING_SIZES = ['2-3Y', '4-5Y', '6-7Y', '8-9Y', '10-11Y'];

    public const SHOE_SIZES = ['Kids 8', 'Kids 10', 'Kids 12', 'Kids 13', 'UK 1', 'UK 2'];

    /** Units of each size in stock. */
    public const STOCK_PER_SIZE = 6;

    /** DummyJSON titles that are children's clothes, though listed under women's. */
    public const TITLE_PATTERN = '/\b(girls?|boys?|kids?|child|children|baby)\b/i';

    /** @var list<array{name: string, type: string, price: int, colour: array{0: string, 1: string}, sizes: list<string>, description: string, materials: string}> */
    public const PRODUCTS = [
        ['name' => 'Kids\' Yellow Raincoat', 'type' => 'Outerwear', 'price' => 3400, 'colour' => ['Yellow', '#e3b43c'], 'sizes' => self::CLOTHING_SIZES,
            'description' => 'A hooded raincoat with taped seams and reflective trim, roomy enough to go over a jumper.', 'materials' => 'Waxed cotton, cotton lining'],
        ['name' => 'Kids\' Breton Striped Top', 'type' => 'Tops', 'price' => 1600, 'colour' => ['Navy', '#28324a'], 'sizes' => self::CLOTHING_SIZES,
            'description' => 'The classic long-sleeved striped top in soft, heavy cotton that keeps its shape wash after wash.', 'materials' => '100% organic cotton'],
        ['name' => 'Kids\' Denim Dungarees', 'type' => 'Denim', 'price' => 2800, 'colour' => ['Blue', '#3d5a80'], 'sizes' => self::CLOTHING_SIZES,
            'description' => 'Sturdy dungarees with adjustable straps and roll-up hems, so they last a growth spurt or two.', 'materials' => '100% cotton denim'],
        ['name' => 'Kids\' Knitted Cardigan', 'type' => 'Knitwear', 'price' => 2600, 'colour' => ['Oat', '#d8cbb6'], 'sizes' => self::CLOTHING_SIZES,
            'description' => 'A cosy button-up cardigan in a soft lambswool blend that doesn’t itch.', 'materials' => '80% lambswool, 20% cotton'],
        ['name' => 'Kids\' Wellington Boots', 'type' => 'Shoes', 'price' => 2200, 'colour' => ['Green', '#3f5b45'], 'sizes' => self::SHOE_SIZES,
            'description' => 'Natural rubber wellies with easy pull-on handles and a grippy sole for puddles and fields.', 'materials' => 'Natural rubber'],
        ['name' => 'Kids\' Bobble Hat', 'type' => 'Hats', 'price' => 1200, 'colour' => ['Red', '#a33a32'], 'sizes' => ['One size'],
            'description' => 'A chunky ribbed hat with a big wool bobble, warm enough for the coldest school run.', 'materials' => '100% merino wool'],
        ['name' => 'Kids\' Corduroy Trousers', 'type' => 'Trousers', 'price' => 2200, 'colour' => ['Brown', '#7a5a3a'], 'sizes' => self::CLOTHING_SIZES,
            'description' => 'Soft needlecord trousers with an elasticated waist and reinforced knees.', 'materials' => '100% cotton corduroy'],
    ];
}
