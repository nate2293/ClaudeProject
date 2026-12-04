# Loom & Lane

A UK online clothing shop with an AI stylist. Shoppers browse the collection, pay through Stripe Checkout, manage orders in their account, and can ask a Claude-powered stylist to put an outfit together from what's in stock. The stylist shows its picks as real product cards they can add to their bag. Built with Laravel 12, Inertia 2, React 19, TypeScript, Tailwind CSS v4 and shadcn/ui.

| Area | Details |
| --- | --- |
| **Stack** | Laravel 12 · Inertia 2 · React 19 · TypeScript · Tailwind v4 · shadcn/ui · Motion · React Bits |
| **Payments** | Stripe Checkout, webhooks, refunds, disputes, VAT receipts |
| **AI** | Anthropic PHP SDK, Claude Opus 5.5 with tool use |
| **Production** | PostgreSQL · Redis · S3 · Meilisearch · Sentry |
| **Tests** | PHPUnit, 254 tests |

## Why it exists

Small clothing brands need more than a template shop. They need checkout that never oversells, accounts and emails that meet UK rules, and a way to help shoppers who don't know where to start. Loom & Lane puts those pieces into one codebase. Stock is held during checkout, orders reconcile with Stripe even when webhooks fail, the newsletter is double opt-in, and the policy pages draw on the shop's real business details. The AI stylist turns "what should I wear to a winter wedding?" into a complete, in-stock outfit.

## Features

- **Catalogue:** Women, Men, Kids and Accessories departments, colourways, sizes, sale prices, search (database or Meilisearch) with live suggestions under the header search, stock per colour and size, photo galleries, and filters for type, colour, size (in stock) and price.
- **Cart and checkout:** a free-delivery progress bar, Stripe-hosted payment with promotion codes, stock held while the shopper pays, and webhooks processed on the queue with a reconciliation job as backup.
- **Accounts:** email or Google sign-in, order history, saved addresses (pre-filled at checkout), self-service returns, saved items and contact preferences.
- **Ratings and reviews:** customers rate pieces from their order page once the order has been sent (one rating each, which they can change or clear) and can add a short written review. Product pages show the average and the latest reviews (by first name and initial only), product cards show the average, and the shop can be sorted by Top rated.
- **Saved items:** a heart on every product. Guests' saved items move into their account when they sign in. Lists can be shared as a link (copy, share sheet or email), handy for gift hints; links show the list as it was and last six months.
- **Help & FAQs:** a `/help` page of common questions under shift-highlight topic tabs (delivery, returns, sizing, account, our pieces), with figures taken from the shop's settings; Delivery and Returns end with their own questions.
- **Home page stats and testimonials:** count-up figures (pieces, cloths, free delivery, returns) above the cloth and piece carousels, and a fanned carousel of real customers' 4–5 star reviews that appears once there are at least three (never made up).
- **Mini cart:** hovering, focusing or adding to the cart drops a flyout under the header's cart icon with the items, subtotal, free-delivery progress and checkout.
- **Quick view:** a button over each product card photo opens the piece's photos, colours, sizes and Add to cart in the spring modal, without leaving the listing.
- **Announcement ribbon:** shop news (free delivery and returns, new collections, sizing) drifting across the top of every page; it pauses on hover and can be hidden.
- **Photo zoom:** product photos magnify under the pointer, and open in a full-screen lightbox (arrows, swipe, click to zoom and look around).
- **Find my size and sticky add to cart:** product pages suggest a size from the shopper's measurements (remembered in their account or browser), and on phones a bar keeps Add to cart in reach.
- **Menu photos and grid density:** the full-screen menu shows a department photo on hover, and the shop grid can be large, standard or compact.
- **Recently viewed:** the last pieces a shopper opened, in a sideways-scrolling row on product pages and the cart (kept in the session, so guests have it too).
- **Order tracking:** a placed → packed → sent → delivered timeline with dates on the order page, and the courier's tracking link. My orders has a flip calendar marking the days orders were placed, sent and delivered.
- **Coming soon:** pieces with a launch date show in a Coming soon row on the landing page with a "Notify me" bell (React Bits' BellToggle) that rings when switched on and stops the email when switched off, a live countdown, and "Add to calendar" (Google Calendar or an .ics file with a reminder). A flip calendar in the heading marks launch days; picking one slides the row to what lands that day. They go on sale by themselves on the day.
- **Back-in-stock alerts:** "email me when it's back" on sold-out sizes, sent once.
- **AI stylist:** a floating chat on every page with streamed replies. Besides outfits, it answers questions about delivery, returns, sizing, care, payment, accounts and alerts by looking up the shop's own policies (`app/Stylist/ShopHelp.php`, with the size charts shared with the size guide in `resources/js/data/size-charts.json`) rather than guessing. Claude searches the catalogue with tools and shows outfits as product rows with sizes to add to the cart; it never adds anything itself. Shoppers can save a whole outfit, ask to "complete the look" from a product page, or upload a photo to find something similar.
- **Interface motion:** page curtains between pages, a footer that is revealed as the page scrolls away, sideways-scrolling New in, Coming soon, New men's, New women's and New kids' rows, a "decrypting" New in heading, a hold-to-repeat quantity stepper with rolling digits, an add-to-bag animation into the bag icon, and React Bits' PeekRating stars, PulseHeart save button and BellToggle "Notify me" bell. Everything respects reduced-motion settings.
- **Compliance:** VAT on receipts (recalculated after discounts), double opt-in newsletter, policy pages, and security headers with a nonce-based CSP.

## Installation

Requires PHP 8.2+, Composer, Node 20+ and npm (on a Mac: `brew install php composer node`). Local development uses SQLite and needs no other services.

```bash
git clone https://github.com/nate2293/ClaudeProject.git loom-lane
cd loom-lane
composer install
npm install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite   # the local database file
php artisan migrate --seed       # tables and the sample catalogue
php artisan storage:link
php artisan shop:import-demo     # optional: sample clothing with photos
composer dev                     # app, queue worker, logs and Vite together; leave it running
```

Open <http://127.0.0.1:8000>.

The shop works without any keys. To turn on the extras, add your own keys to `.env`:

| To get | Add to `.env` | Notes |
| --- | --- | --- |
| The AI stylist | `ANTHROPIC_API_KEY` | A key from [console.anthropic.com](https://console.anthropic.com). Without it, the ✦ chat button is hidden. |
| Checkout | `STRIPE_KEY`, `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET` | Stripe **test** keys. See "Take a test payment" below. |
| Google sign-in | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional; email sign-up works without it. |

Use your own keys and never commit `.env`. Each copy of the shop has its own database, so accounts, orders and ratings aren't shared between copies.

## Usage

**Take a test payment.** Add Stripe **test** keys to `.env`, forward webhooks, and pay with the card `4242 4242 4242 4242`:

```bash
stripe listen --forward-to localhost:8000/stripe/webhook
```

**Manage stock** from the command line:

```bash
php artisan shop:stock merino-crew-neck-jumper                        # show stock per variant
php artisan shop:stock merino-crew-neck-jumper 12 --colour=Navy --size=M
php artisan shop:stock merino-crew-neck-jumper 5 --add                 # add to every variant
```

**Fill the shop with sample clothing** (testing only). This imports about 40 products with photos from the free [DummyJSON](https://dummyjson.com) API, plus a Kids department (DummyJSON has none, so those pieces are written into the importer). They aren't real products, and the photos aren't licensed for a live shop:

```bash
php artisan shop:import-demo                                  # import or refresh (safe to run again)
php artisan shop:import-demo --photos-only --refresh-photos   # re-pick the Openverse photos
php artisan shop:import-demo --remove                         # take them all out again
php artisan shop:import-demo --force                          # on a production site (Forge Commands can't answer the confirmation)
php artisan shop:sample-reviews                               # sample reviews to see ratings and testimonials (development only)
php artisan shop:sample-reviews --remove                      # take them out again
```

Products that still have no photo (DummyJSON has no knitwear, scarves and so on) get an openly licensed one from [Openverse](https://openverse.org). Credits and licences are saved in `storage/app/public/products/demo/CREDITS.json`.

**Coming soon.** Give a piece a launch date and it leaves the shop and appears in the landing page's Coming soon tab, where shoppers can ask to be emailed. It goes on sale by itself on the day, and `shop:notify-launches` (every five minutes) sends the emails:

```bash
php artisan shop:launch wax-jacket "2027-01-15 09:00"   # coming soon until then ("+2 weeks" works too)
php artisan shop:launch wax-jacket                      # show when it launches
php artisan shop:launch wax-jacket --now                # put it on sale straight away
```

**Delivery** (customers see each step, with dates and a tracking link, on their order page):

```bash
php artisan shop:fulfil LL-AB12CD34 packed
php artisan shop:fulfil LL-AB12CD34 shipped --carrier="Royal Mail" --tracking=AB123456789GB
php artisan shop:fulfil LL-AB12CD34 delivered
```

Royal Mail, Parcelforce, DPD, Evri, DHL, UPS, FedEx and Yodel get a tracking link automatically; for others add `--url=`.

**Returns** (there's no admin panel, so staff use the command line):

```bash
php artisan shop:return                     # list open returns
php artisan shop:return R-AB12CD34 received # the parcel has arrived
php artisan shop:return R-AB12CD34 refunded # after refunding in the Stripe Dashboard
```

**Back-in-stock emails** go out from the scheduler every five minutes (`php artisan shop:notify-restocks`), and straight after `shop:stock` restocks a size.

**Check email is set up:**

```bash
php artisan shop:test-email you@example.com
```

**Use the AI stylist.** Set `ANTHROPIC_API_KEY` in `.env` and a ✦ chat button appears on every shop page. You can also call it from code:

```php
use App\Stylist\OutfitStylist;

$reply = app(OutfitStylist::class)->reply([
    ['role' => 'user', 'content' => 'A warm outfit for a winter walk, under £300'],
]);

$reply->text;     // "I've put together a warm layered look…"
$reply->outfits;  // [['title' => …, 'note' => …, 'items' => [['product_id' => 12, 'colour' => 'Navy', 'reason' => …]]]]
```

**Run the tests:**

```bash
composer test               # SQLite in memory; Stripe and Claude are faked, so no keys or network needed
composer test:services      # PostgreSQL + Redis, as in production
```

## Configuration

Everything is set in `.env`. See `.env.example` for the full list.

| Variable | What it does |
| --- | --- |
| `APP_URL`, `APP_ENV`, `APP_DEBUG` | Standard Laravel settings |
| `DB_CONNECTION`, `CACHE_STORE`, `SESSION_DRIVER`, `QUEUE_CONNECTION` | SQLite/file/database locally; PostgreSQL and Redis in production |
| `STRIPE_KEY`, `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET` | Payments. Use test keys locally. |
| `ANTHROPIC_API_KEY` | Turns on the AI stylist. Leave empty to keep it off. |
| `STYLIST_MODEL` | Claude model for the stylist (default `claude-opus-5-5`; `claude-haiku-5-5` is far cheaper) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | "Continue with Google" sign-in |
| `MAIL_MAILER`, `RESEND_KEY`, `MAIL_FROM_ADDRESS` | Order and newsletter email (`log` locally) |
| `SCOUT_DRIVER` | `null` for database search, `meilisearch` for a search engine |
| `SHOP_MEDIA_DISK`, `AWS_*` | Product images: `public` locally, `s3` in production |
| `SHOP_LEGAL_NAME`, `SHOP_ADDRESS`, `SHOP_COMPANY_NUMBER`, `SHOP_VAT_NUMBER`, `SHOP_ICO_NUMBER` | Business details shown on policy pages and in the footer |
| `SHOP_INSTAGRAM_URL`, `SHOP_TIKTOK_URL`, `SHOP_PINTEREST_URL`, `SHOP_FACEBOOK_URL` | Social icons in the footer; a blank one is hidden |
| `SHOP_VAT_RATE_BPS` | VAT rate in basis points (`2000` = 20%) |
| `SHOP_PROMOTION_CODES` | Let customers enter promotion codes on Stripe's payment page (default `true`). Create the codes in the Stripe Dashboard under Product catalogue, Coupons. |
| `SHOP_RESERVATION_MINUTES` | How long stock is held during checkout (default 30) |
| `SENTRY_LARAVEL_DSN` | Error monitoring |

Shop rules live in `config/shop.php`: the free-delivery threshold (£75), standard delivery (£4.95), the returns window (30 days) and the maximum quantity per line.

Deploying to production (services, cron, the webhook, monitoring, the backup restore drill) is covered in [docs/deployment.md](docs/deployment.md).

### Deploying on Laravel Forge

A deployment script that works on a small (1 GB) server:

```bash
$CREATE_RELEASE()

cd $FORGE_RELEASE_DIRECTORY

$FORGE_COMPOSER install --no-dev --no-interaction --prefer-dist --optimize-autoloader

export NODE_OPTIONS="--max-old-space-size=1024"   # room for vite build
npm ci || npm install
npm run build

$FORGE_PHP artisan storage:link
$FORGE_PHP artisan migrate --force
$FORGE_PHP artisan optimize

$ACTIVATE_RELEASE()

# Reload PHP so it serves the new release straight away, not the cached old one.
( flock -w 10 9 || exit 1
    echo 'Reloading PHP-FPM...'; sudo -S service $FORGE_PHP_FPM reload ) 9>/tmp/fpmlock

$RESTART_QUEUES()
```

Then, in Forge:

- **Environment:** `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, `APP_TIMEZONE=Europe/London`, the Stripe keys, and optionally `ANTHROPIC_API_KEY`, `MAIL_MAILER=resend` with `RESEND_KEY`, Google sign-in and the `SHOP_*_URL` social links. Never paste these anywhere else.
- **Scheduler:** `php artisan schedule:run` every minute (launch and restock emails, pruning).
- **Queue:** one worker on the `database` connection (emails are queued).
- **Stripe:** a webhook to `https://your-site/stripe/webhook`, its signing secret in `STRIPE_WEBHOOK_SECRET`.
- **Demo shop:** after the first deploy, run `php artisan shop:import-demo --force` from the Commands tab (it can't answer the production confirmation, so `--force` skips it).

If a deploy finishes but the site looks unchanged, PHP is still serving the previous release: reload PHP-FPM from Forge and hard-refresh. A fresh site with an empty menu (no departments) just needs the demo import.

## Project layout

```text
app/Actions, app/Cart, app/Payments   checkout, bag and Stripe
app/Stylist                           the AI stylist and its tools
app/Demo                              sample-data importer (DummyJSON products, Openverse photos)
app/Ratings                           who can rate a piece, and rating summaries
resources/js/pages                    Inertia pages (React)
resources/js/components/ui            shared components (buttons, navbar, footer…)
resources/js/components/*.jsx         React Bits components added with `npx shadcn add @react-bits/…`
config/shop.php                       shop rules and business details
docs/deployment.md                    production guide
```

## Contributing

1. Branch from `main` and keep changes focused.
2. Before you open a pull request, run:

   ```bash
   composer test && vendor/bin/pint --test
   npx tsc --noEmit && npm run lint && npm run format:check
   ```

3. Add or update tests for behaviour changes, and never commit `.env` or real keys.

## License

No licence has been chosen yet, so all rights are reserved by the owner. (The `"MIT"` in `composer.json` comes from the Laravel starter kit. Update it when a licence is added.)
