<?php

namespace App\Stylist;

/**
 * The shop's policies and common answers, for the stylist to look up instead
 * of guessing. It mirrors the Help & FAQs page (resources/js/data/faqs.tsx)
 * and the delivery, returns and size guide pages; figures come from config
 * and the size charts from the same JSON file the size guide uses, so the
 * stylist quotes exactly what the site says. Keep it in step when those pages change.
 */
class ShopHelp
{
    /** Topics the stylist can ask about, with what each covers (shown in the tool description). */
    public const TOPICS = [
        'delivery' => 'delivery prices, times, tracking, where we deliver',
        'returns' => 'returns policy, how to return, refunds, exchanges',
        'sizing' => 'size charts for clothing, kids and shoes, how to measure, which size to pick',
        'care' => 'looking after the cloth, materials',
        'payment' => 'how to pay, promotion codes, checkout',
        'account' => 'accounts, signing in, guest checkout, changing details, deleting an account',
        'saved_and_alerts' => 'saved items, sharing a saved list, back-in-stock emails, coming soon launches',
        'contact' => 'how to reach the shop',
    ];

    /** The answer for one topic, as plain text. */
    public static function topic(string $topic): ?string
    {
        return match ($topic) {
            'delivery' => self::delivery(),
            'returns' => self::returns(),
            'sizing' => self::sizing(),
            'care' => self::care(),
            'payment' => self::payment(),
            'account' => self::account(),
            'saved_and_alerts' => self::savedAndAlerts(),
            'contact' => self::contact(),
            default => null,
        };
    }

    private static function pounds(int $pence): string
    {
        return '£'.rtrim(rtrim(number_format($pence / 100, 2), '0'), '.');
    }

    private static function delivery(): string
    {
        $rate = self::pounds((int) config('shop.shipping.standard_rate'));
        $free = self::pounds((int) config('shop.shipping.free_threshold'));

        return <<<TEXT
        Delivery (see the Delivery page and Help & FAQs):
        - Standard UK delivery is {$rate}, and free on orders over {$free}. It takes 2 to 4 working days.
        - Orders placed before 1pm on a working day leave the studio the same day.
        - We deliver to UK addresses only for now.
        - Tracking: we email a tracking link when the parcel leaves. Signed-in customers can follow each step (placed, packed, sent, delivered) with the courier's tracking link in My orders.
        - If an order hasn't arrived in the expected time, the customer should contact us (see contact).
        TEXT;
    }

    private static function returns(): string
    {
        $days = (int) config('shop.return_days');

        return <<<TEXT
        Returns (see the Returns page and Help & FAQs):
        - Anything unworn with its original tags can be returned within {$days} days of delivery for a full refund. Returns are free.
        - Signed-in customers start a return from My orders: open the order and choose Return items. Guests contact us with their order reference (it starts with "LL-").
        - Pack the items with the order reference and send them with the prepaid label from the parcel.
        - Refunds go back to the original payment method within 5 working days of the return reaching us.
        - Exchanges: return the piece and order the size needed, or contact us for help.
        TEXT;
    }

    private static function sizing(): string
    {
        $charts = json_decode((string) file_get_contents(resource_path('js/data/size-charts.json')), true) ?? [];
        $lines = ['Sizing (see the Size guide page; all measurements are body measurements in centimetres):'];

        foreach ($charts as $chart) {
            $columns = array_column($chart['columns'], 'label', 'key');
            $lines[] = "{$chart['label']} sizes:";
            foreach ($chart['rows'] as $row) {
                $cells = [];
                foreach ($columns as $key => $label) {
                    $value = $row[$key] ?? null;
                    $cells[] = $label.' '.(is_array($value) ? implode('-', $value) : $value);
                }
                $lines[] = "  {$row['size']}: ".implode(', ', $cells);
            }
        }

        $lines[] = 'Choosing: pick the first size whose upper figure covers every measurement given; if chest and waist point to different sizes, choose the larger. For shoes, use the foot length.';
        $lines[] = 'How to measure: chest around the fullest part with the tape level; waist around the natural waistline; children\'s height standing against a wall without shoes; foot length heel to longest toe, measured in the evening, using the longer foot.';
        $lines[] = 'Between sizes: knitwear and outerwear are cut relaxed, so size down for a closer fit. For children and shoes, size up.';
        $lines[] = 'Product pages have a "Find my size" link under the sizes that works this out and remembers the measurements.';

        return implode("\n", $lines);
    }

    private static function care(): string
    {
        return <<<'TEXT'
        Care and materials:
        - Each product page names its cloth under Materials & care. The shop uses natural cloth made to last: wool (merino, lambswool, cashmere), linen, cotton (organic, waxed, denim), and more.
        - Most pieces are happiest with a cool wash or dry clean, dried flat in the shade.
        TEXT;
    }

    private static function payment(): string
    {
        $codes = config('shop.checkout.promotion_codes')
            ? '- Promotion codes can be entered on the payment page at checkout.'
            : '- The shop is not taking promotion codes at the moment.';

        return <<<TEXT
        Payment:
        - Payment is taken on Stripe's secure checkout page; the shop never sees or stores card details.
        {$codes}
        - Stock is held for the customer while they pay.
        TEXT;
    }

    private static function account(): string
    {
        return <<<'TEXT'
        Accounts:
        - An account is optional: anyone can check out as a guest. With an account, customers can follow orders, start returns online, keep saved items and remembered measurements.
        - Sign in with email and password, or with Google. Items saved before signing in move into the account.
        - Name, email, addresses, password and contact preferences are under My account. My details also has Delete account, which removes the account for good.
        TEXT;
    }

    private static function savedAndAlerts(): string
    {
        return <<<'TEXT'
        Saved items, alerts and launches:
        - Tap the heart on any piece to save it. On Saved items, "Share your list" makes a link anyone can open, handy for gift hints.
        - If a size is sold out, choose it on the product page and ask to be emailed when it's back; one email is sent when it returns.
        - Coming soon pieces have a launch date on the home page. Ringing the bell sends one email the day it goes on sale, and the launch can be added to a calendar.
        TEXT;
    }

    private static function contact(): string
    {
        $email = config('shop.business.email') ?: 'the address on the Contact us page';

        return <<<TEXT
        Contact:
        - Customer care: {$email}, Monday to Friday, 9am to 5pm. Every email gets a reply within one working day.
        - Include the order reference (it starts with "LL-") for anything about an order.
        - The Help & FAQs page answers most questions.
        TEXT;
    }
}
