<div align="center">

# 🧵 Loom & Lane

**UK Clothing Shop with an AI Stylist**

[![Live demo](https://img.shields.io/badge/Live_Demo-Visit_the_shop-174D38?style=for-the-badge&logo=googlechrome&logoColor=white)](https://claudeproject-zln924gf.on-forge.com/)

**🌐 [claudeproject-zln924gf.on-forge.com](https://claudeproject-zln924gf.on-forge.com/)**

### Backend
![Laravel](https://img.shields.io/badge/Laravel-12-FF2D20?style=for-the-badge&logo=laravel&logoColor=white)
![PHP](https://img.shields.io/badge/PHP-8.4-777BB4?style=for-the-badge&logo=php&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Production-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-Local-003B57?style=for-the-badge&logo=sqlite&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-Cache_&_Queue-DC382D?style=for-the-badge&logo=redis&logoColor=white)

### Frontend
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-Frontend-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Inertia.js](https://img.shields.io/badge/Inertia.js-2-9553E9?style=for-the-badge)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Motion](https://img.shields.io/badge/Motion-Animation-FFF312?style=for-the-badge&logo=framer&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-Build_Tool-646CFF?style=for-the-badge&logo=vite&logoColor=white)

### Payments & AI
![Stripe](https://img.shields.io/badge/Stripe-Checkout-635BFF?style=for-the-badge&logo=stripe&logoColor=white)
![Claude](https://img.shields.io/badge/Claude-Opus_5.5-D97757?style=for-the-badge&logo=anthropic&logoColor=white)
![Anthropic PHP SDK](https://img.shields.io/badge/Anthropic_SDK-Tool_Use-191919?style=for-the-badge&logo=anthropic&logoColor=white)

### Quality & Hosting
![PHPUnit](https://img.shields.io/badge/PHPUnit-259_tests-3C9CD7?style=for-the-badge&logo=php&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-CI-2088FF?style=for-the-badge&logo=githubactions&logoColor=white)
![Laravel Forge](https://img.shields.io/badge/Laravel_Forge-Deployed-19B69B?style=for-the-badge&logo=laravel&logoColor=white)

</div>

---

## 💡 Overview

Loom & Lane is a full-stack online clothing shop built with Laravel, React, TypeScript and Inertia.js, selling clothes in natural cloth that are made to last.

> 🌐 **Try it live:** [claudeproject-zln924gf.on-forge.com](https://claudeproject-zln924gf.on-forge.com/). It's a demo shop with sample products. Checkout runs in Stripe test mode, so pay with the test card `4242 4242 4242 4242` (any future date, any CVC). No real money is taken and nothing is shipped.

Shoppers browse Women, Men, Kids and Accessories, filter by type, colour, size and price, save pieces, and pay through Stripe Checkout. Stock is held while they pay, orders reconcile with Stripe even when webhooks fail, and each order can be followed from placed to delivered in the shopper's account.

The shop includes an **AI stylist** built with the Anthropic PHP SDK and Claude. Shoppers describe an occasion, the weather or a budget, and the stylist searches the live catalogue with tools and shows real, in-stock outfits as product cards they can add to their cart. It also answers questions about delivery, returns and sizing from the shop's own policies.

The project focuses on full-stack Laravel development, React and TypeScript, payments, tool-calling AI, accessible animated UI components, UK compliance, testing and production deployment.

---

## ✨ Features

🛍️ **Catalogue:** Departments, colourways, sizes, sale prices, stock per colour and size, photo galleries, and filters for type, colour, size (in stock) and price, with a large, standard or compact grid.

🔎 **Search with live suggestions:** An expanding search bar shows matching products (photo, name, price) as you type, using the database or Meilisearch.

🛒 **Cart & checkout:** A flyout mini cart, a free-delivery progress bar, Stripe-hosted payment with promotion codes, stock held while paying, and a "Taking you to secure payment…" overlay.

✈️ **Add-to-cart animation:** The piece flies from its photo into the cart icon, then the mini cart drops open to show it landed.

👀 **Quick view & photo zoom:** Open a piece's photos, colours, sizes and Add to cart from any product card, and magnify photos under the pointer or in a full-screen lightbox.

📏 **Find my size:** A size guide with Clothing, Kids, Shoes and Kids' shoes charts, and a size suggestion on every product page from the shopper's measurements, remembered in their account.

📱 **Phone-friendly:** A floating bottom nav with animated icons, and a sticky Add to cart bar on product pages.

⭐ **Ratings & reviews:** Customers rate and review pieces once their order has been sent. Product pages show the average and reviews, cards show stars, and the shop can be sorted by Top rated.

💬 **Testimonials:** The home page shows a fanned carousel of real customers' 4–5 star reviews once there are at least three (never made up). [See how to make them appear](#-making-testimonials-appear).

📦 **Order tracking:** A placed → packed → sent → delivered timeline with dates and the courier's tracking link, plus an order calendar in My orders.

⏳ **Coming soon:** Pieces with a launch date get a live countdown, a "Notify me" bell, Add to calendar and a flip launch calendar, and go on sale by themselves on the day.

❤️ **Saved items:** A heart on every piece with a notification and Undo, shareable saved lists for gift hints, and back-in-stock emails for sold-out sizes.

🕘 **Recently viewed:** The last pieces a shopper opened, on product pages and the cart (guests too).

❓ **Help & FAQs:** A `/help` page of common questions under topic tabs, with figures taken from the shop's settings.

🤖 **AI stylist:** A floating chat that builds in-stock outfits and answers shop questions, with streamed replies. [More below](#-ai-stylist).

🌗 **Light & dark mode:** Two matching palettes, a sun and moon toggle in the header (and above the stylist button on phones) with a striped wipe between themes, remembered per visitor. [See the palettes](#-colour--brand-consistency).

✨ **Interface motion:** Page curtains, a revealed footer, sideways-scrolling rows, count-up stats, an announcement ribbon, loaders and shimmering placeholders, built with Motion, React Bits and other component libraries. Everything respects reduced-motion settings.

🔐 **Accounts:** Email or Google sign-in, saved addresses (pre-filled at checkout), self-service returns, contact preferences and account deletion.

🇬🇧 **UK compliance:** VAT on receipts (recalculated after discounts), a double opt-in newsletter, policy pages from the shop's real business details, and security headers with a nonce-based CSP.

---

## 📸 Screenshots

Every page comes in light and dark mode. Switch with the sun and moon button in the header (or above the stylist button on phones).

### Home page

| ☀️ Light | 🌙 Dark |
| --- | --- |
| ![Home page with the animated Loom & Lane hero, light mode](docs/screenshots/home-light.jpg) | ![Home page with the animated Loom & Lane hero, dark mode](docs/screenshots/home-dark.jpg) |

### Catalogue with filters and grid density

| ☀️ Light | 🌙 Dark |
| --- | --- |
| ![Women's department with type filters, grid density toggle and product cards, light mode](docs/screenshots/catalogue-light.jpg) | ![Women's department with type filters, grid density toggle and product cards, dark mode](docs/screenshots/catalogue-dark.jpg) |

### Product page with Find my size

| ☀️ Light | 🌙 Dark |
| --- | --- |
| ![Product page with photo gallery, sizes, Find my size and Add to cart, light mode](docs/screenshots/product-light.jpg) | ![Product page with photo gallery, sizes, Find my size and Add to cart, dark mode](docs/screenshots/product-dark.jpg) |

### Mini cart after adding a piece

| ☀️ Light | 🌙 Dark |
| --- | --- |
| ![Mini cart open after adding to cart, with free-delivery progress, light mode](docs/screenshots/mini-cart-light.jpg) | ![Mini cart open after adding to cart, with free-delivery progress, dark mode](docs/screenshots/mini-cart-dark.jpg) |

### AI stylist

| ☀️ Light | 🌙 Dark |
| --- | --- |
| ![AI stylist chat open over the catalogue, light mode](docs/screenshots/stylist-light.jpg) | ![AI stylist chat open over the catalogue, dark mode](docs/screenshots/stylist-dark.jpg) |

### On a phone

| ☀️ Light | 🌙 Dark |
| --- | --- |
| <img src="docs/screenshots/phone-home-light.jpg" alt="Home page on a phone, light mode" width="240"> <img src="docs/screenshots/phone-product-light.jpg" alt="Product page on a phone, light mode" width="240"> | <img src="docs/screenshots/phone-home-dark.jpg" alt="Home page on a phone, dark mode" width="240"> <img src="docs/screenshots/phone-product-dark.jpg" alt="Product page on a phone, dark mode" width="240"> |

### 404 page

| ☀️ Light | 🌙 Dark |
| --- | --- |
| ![The shop's own 404 page, light mode](docs/screenshots/not-found-light.jpg) | ![The shop's own 404 page, dark mode](docs/screenshots/not-found-dark.jpg) |

<sub>Products and photos are sample data from DummyJSON and Openverse, used for testing only.</sub>

---

## 🎨 Colour & Brand Consistency

Loom & Lane uses two deliberate colour palettes, one for each mode, so the shop feels like the same brand whichever way a shopper browses.

### ☀️ Light mode: natural cloth

| Swatch | Colour | Role |
| --- | --- | --- |
| ![#F2F2F2](https://img.shields.io/badge/-F2F2F2-F2F2F2?style=flat-square) | `#F2F2F2` soft grey | Page background, like undyed cloth |
| ![#1A1A1A](https://img.shields.io/badge/-1A1A1A-1A1A1A?style=flat-square) | `#1A1A1A` near black | Main text |
| ![#174D38](https://img.shields.io/badge/-174D38-174D38?style=flat-square) | `#174D38` forest green | Brand colour: buttons, links, the announcement bar, the menu, focus rings |
| ![#4D1717](https://img.shields.io/badge/-4D1717-4D1717?style=flat-square) | `#4D1717` deep brown | Second brand colour: sale prices, saved hearts, ratings |
| ![#5B5F5E](https://img.shields.io/badge/-5B5F5E-5B5F5E?style=flat-square) | `#5B5F5E` slate | Secondary text |

The green and brown come from the natural cloth the shop sells (wool, linen, waxed cotton), so the colours tell the same story as the products.

### 🌙 Dark mode: monochrome minimalism

| Swatch | Colour | Role |
| --- | --- | --- |
| ![#121212](https://img.shields.io/badge/-121212-121212?style=flat-square) | `#121212` charcoal black | Page background |
| ![#E0E0E0](https://img.shields.io/badge/-E0E0E0-E0E0E0?style=flat-square) | `#E0E0E0` light grey | Main text and main buttons |
| ![#B0B0B0](https://img.shields.io/badge/-B0B0B0-B0B0B0?style=flat-square) | `#B0B0B0` medium grey | Secondary text, sale prices, saved hearts |
| ![#444444](https://img.shields.io/badge/-444444-444444?style=flat-square) | `#444444` dark grey | Borders and dividers |
| ![#888888](https://img.shields.io/badge/-888888-888888?style=flat-square) | `#888888` soft grey | Focus rings and form outlines |

Dark mode drops colour almost entirely. With no green or brown competing for attention, the product photos become the only colour on the page, which suits a clothing shop where the pieces should lead.

### How the consistency is achieved

- **One set of design tokens.** Every colour is defined once as a CSS variable in [`resources/css/app.css`](resources/css/app.css): the light palette under `:root`, the dark palette under `.dark`. Components never hard-code colours. They use roles such as `bg-primary`, `text-muted-foreground` and `text-brand`, so switching mode swaps the whole palette at once.
- **Roles, not colours.** Each token describes a job ("primary action", "secondary text", "accent"), and the same job is done by the same token in both modes. Add to cart is always `primary` (green in light, light grey in dark), and sale prices and hearts are always `brand` (brown in light, grey in dark).
- **Shared by every layer.** The same colours reach the parts that don't use the CSS directly: order emails use the forest green for headers and buttons, the theme toggle's striped wipe uses each mode's exact background, and the sign-in page's moving background is tinted to match.
- **Type as part of the brand.** Alef is used for all text and headings, and Instrument Sans only for the Loom & Lane wordmark. Both are self-hosted, so they look the same everywhere with no third-party requests.
- **Checked for readability.** Every text colour meets WCAG AA contrast (4.5:1 or more) against its background:

| Pairing | Contrast |
| --- | --- |
| Light: text `#1A1A1A` on `#F2F2F2` | 15.5 : 1 |
| Light: green `#174D38` on `#F2F2F2` | 8.7 : 1 |
| Light: brown `#4D1717` on `#F2F2F2` | 12.9 : 1 |
| Light: secondary text `#5B5F5E` on `#F2F2F2` | 5.8 : 1 |
| Dark: text `#E0E0E0` on `#121212` | 14.2 : 1 |
| Dark: secondary text `#B0B0B0` on `#121212` | 8.6 : 1 |
| Dark: accent `#888888` on `#121212` | 5.3 : 1 |

- **The shopper chooses.** The site follows the device's light or dark setting by default. The header toggle (sun and moon) or the phone menu overrides it, and the choice is remembered on the next visit.

---

## 🤖 AI Stylist

The shop includes a stylist built on the Anthropic PHP SDK, using **Claude Opus 5.5** with tool use.

Shopper messages are sent from the React chat to Laravel, which runs the conversation with Claude and streams the reply back. Claude can call three tools, all run by Laravel on the shop's own data:

- **search_products:** Searches the live catalogue (name, type, department, colours, sizes, price and stock). Every product it shows is checked against the live catalogue first.
- **show_outfit:** Puts an outfit on the shopper's screen as real product cards, with sizes to add to the cart. The stylist never adds anything itself.
- **look_up_shop_info:** Returns the shop's own answers on delivery, returns, sizing, care, payment, accounts, alerts and contact, so it quotes the shop exactly instead of guessing.

```text
Shopper asks for "a warm outfit for a winter walk, under £300"
        ↓
Laravel → Claude
        ↓
search_products (knitwear, outerwear…) → live catalogue
        ↓
show_outfit → product cards in the chat
        ↓
"Here's a warm layered look…" (streamed)
```

Questions like "Can I return sale items?" or "What size am I with a 95cm chest?" go through `look_up_shop_info` (`app/Stylist/ShopHelp.php`), which is built from the shop's settings and the same size charts as the size guide (`resources/js/data/size-charts.json`).

Shoppers can also save a whole outfit, ask to "complete the look" from a product page, or upload a photo to find something similar. Claude never sees the API key, the database or anything the tools don't return.

You can call the stylist from code too:

```php
use App\Stylist\OutfitStylist;

$reply = app(OutfitStylist::class)->reply([
    ['role' => 'user', 'content' => 'A warm outfit for a winter walk, under £300'],
]);

$reply->outfits;  // [['title' => …, 'note' => …, 'items' => [['product_id' => 12, 'colour' => 'Navy', 'reason' => …]]]]
```

---

## 🧠 RAG & NLP: How the Stylist Understands and Stays Accurate

The AI stylist combines **natural language processing** (understanding what a shopper means) with **retrieval-augmented generation**, or RAG (fetching the shop's real data before answering). The goal is a stylist that talks naturally but never invents products, prices or policies.

### 🗣️ Natural language processing

Claude handles the language work. Laravel doesn't parse text itself:

- **Understanding intent.** A message like *"something warm for a winter wedding in Edinburgh, under £250"* is broken down into what matters: the occasion (formal), the weather (cold, so layers and outerwear), the budget (£250 in total) and sometimes a department.
- **Turning words into structured queries.** Claude converts that intent into precise tool inputs (`keyword: "wool"`, `type: "Outerwear"`, `max_price: 250`, `in_stock_only: true`) and runs several searches for a full look. This is a form of slot filling: free text becomes the fields of a search form.
- **Multi-turn conversation.** The chat history is sent with each message, so follow-ups like *"cheaper"*, *"in navy instead"* or *"what about shoes?"* are understood in context.
- **Reasoning over the results.** Claude adds up prices so a whole outfit stays within budget, picks pieces that work together, and works out a size from measurements (*"I'm 96cm chest, what size?"*).
- **Understanding images.** Shoppers can upload a photo. The browser shrinks it before sending, Claude's vision describes the garment (type, colour, style), and the stylist searches the catalogue for the closest pieces.
- **Natural replies.** Short, friendly answers in British English, streamed word by word as they're written.

### 🔎 Retrieval-augmented generation (RAG)

Rather than relying on what Claude learned in training, the stylist **retrieves the shop's own data at the moment it answers**, then generates a reply grounded in it. It uses *agentic RAG*: Claude decides when to retrieve and what to ask for, through tools that Laravel runs.

| Knowledge source | Retrieved with | What comes back |
| --- | --- | --- |
| **Live product catalogue** (database) | `search_products` | Up to 20 matching products with id, department, type, price, sale price, colours, sizes, materials and live stock per colour |
| **Shop knowledge base** ([`app/Stylist/ShopHelp.php`](app/Stylist/ShopHelp.php)) | `look_up_shop_info` | The shop's own answers on delivery, returns, sizing, care, payment, accounts, saved items and contact |
| **Catalogue outline** | Added to the system prompt | The current departments and product types, so Claude knows what exists before searching |

```text
Shopper: "Can I return a sale item, and what size am I with a 96cm chest?"
        ↓
Claude reads the question and decides it needs two topics
        ↓
look_up_shop_info("returns")  →  "unworn with tags, within 30 days, free…"
look_up_shop_info("sizing")   →  size charts from size-charts.json
        ↓
Answer grounded in what came back: "Yes, within 30 days… a 96cm chest is a size M."
```

**How retrieval works under the hood:**

- **Product search** filters the live database by department, type, price and stock, and matches keywords across names, types and descriptions. Locally that's a database search; in production it can use **Meilisearch** through Laravel Scout, which adds typo tolerance and relevance ranking.
- **One source of truth.** The knowledge base isn't a copy of the website. It's built from the same settings the site uses (delivery rates, the free-delivery threshold, the returns window, promotion codes, the contact email) and from the same `size-charts.json` file as the size guide. Change a delivery price in `config/shop.php` and the website, emails and stylist all update together.

### 🛡️ Grounding and guardrails

- **Real products only.** Outfits are shown through `show_outfit`, and every product id is checked against the live catalogue before it reaches the screen. Unknown ids are dropped and Claude is told, so it can't show a product that doesn't exist. A sold-out colour is swapped for one that can be bought.
- **Quote, don't guess.** The system prompt tells Claude to look up policies before answering, quote figures exactly, and point to Contact us when the answer isn't there.
- **Strict tool schemas.** Tool inputs are validated against strict JSON schemas, the conversation is capped at 8 tool rounds per reply, and outfits are limited in size.
- **Stays on topic.** The stylist only helps with clothes, outfits and the shop, and can't place orders or change the cart.

### 🤔 Why tool-based RAG instead of embeddings

Many RAG systems turn documents into vector embeddings and search them by meaning. This shop doesn't need that yet:

- **The data is structured.** Products have exact fields (price, size, stock), and filtering on them is more accurate than similarity search.
- **Stock changes constantly.** Tools query the live database every time, so answers are never out of date and there's no index to rebuild.
- **The knowledge base is small.** Eight help topics fit in a single lookup, so chunking and vector search would add infrastructure without improving answers.

Meilisearch supports hybrid semantic search, so meaning-based product search (*"something cosy"*) could be added later without changing how the stylist works.

---

## 👩‍💻 Tech Stack

**Laravel 12:** Routing, controllers, queues, the scheduler, mail, authentication and application logic.

**PHP 8.4:** Server-side language throughout the backend (8.2 or newer is supported).

**React 19 & TypeScript:** The interactive frontend and its reusable, typed components.

**Inertia.js 2:** Connects Laravel routes and controllers with React pages, without a separate API.

**Tailwind CSS 4 & shadcn/ui:** Styling and accessible base components.

**Motion, React Bits and component libraries:** Animations and interactive components.

**Stripe:** Hosted checkout, webhooks, refunds and disputes.

**Anthropic PHP SDK & Claude:** The AI stylist's tool-calling conversations.

**PostgreSQL, Redis, S3, Meilisearch & Sentry:** Production services. Locally it runs on SQLite with no extra services.

**PHPUnit:** 259 tests, run on SQLite and on PostgreSQL with Redis. Stripe and Claude are faked, so no keys or network are needed.

**Vite:** Builds the React, TypeScript and CSS assets.

**Git, GitHub Actions & Laravel Forge:** Source control, CI and production deployment.

---

## 📦 Getting Started

To get a local copy up and running, follow these steps.

### 🚀 Prerequisites

- PHP 8.2 or higher
- Composer
- Node.js 20 or higher, and npm

On a Mac: `brew install php composer node`. Local development uses SQLite and needs no other services.

---

## 🛠️ Installation

Clone the repository:

```bash
git clone https://github.com/nate2293/ClaudeProject.git loom-lane

cd loom-lane
```

Install PHP and frontend dependencies:

```bash
composer install

npm install
```

Create the environment file and application key:

```bash
cp .env.example .env

php artisan key:generate
```

Create the database, its tables and the starter catalogue:

```bash
touch database/database.sqlite

php artisan migrate --seed

php artisan storage:link
```

Optionally, fill the shop with sample clothing and photos (about 40 products plus a Kids department):

```bash
php artisan shop:import-demo
```

---

## 🔑 API Configuration

The shop works without any keys. To turn on the extras, add your own keys to `.env`:

| To get | Add to `.env` | Notes |
| --- | --- | --- |
| 🤖 The AI stylist | `ANTHROPIC_API_KEY` | From [console.anthropic.com](https://console.anthropic.com). Without it, the ✦ chat button is hidden. |
| 💳 Checkout | `STRIPE_KEY`, `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET` | Stripe **test** keys. See [Test payments](#-test-payments). |
| 🔐 Google sign-in | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional; email sign-up works without it. |

Keys stay on the Laravel server and are never sent to the browser.

Use your own keys and **never commit your `.env` file**. Each copy of the shop has its own database, so accounts, orders and reviews aren't shared between copies.

---

## 📖 Usage

### ✔ Running the App

Start the app, the queue worker, logs and Vite together, and leave it running:

```bash
composer dev
```

Then open:

```text
http://127.0.0.1:8000
```

### 💳 Test Payments

Add Stripe **test** keys to `.env`, forward webhooks in a second terminal, and pay with the card `4242 4242 4242 4242` (any future date, any CVC):

```bash
stripe listen --forward-to localhost:8000/stripe/webhook
```

### 🚚 Simulating a Delivery

Nothing moves past "Order placed" on its own: there's no warehouse or courier attached, so you play the warehouse. Copy the order reference from **My account → My orders** (it starts with `LL-`) and run:

```bash
php artisan shop:fulfil LL-AB12CD34 packed
php artisan shop:fulfil LL-AB12CD34 shipped --carrier="Royal Mail" --tracking=AB123456789GB
php artisan shop:fulfil LL-AB12CD34 delivered
```

Refresh the order page after each step to watch the timeline move. The customer gets an "on its way" email with a tracking button when it's sent, and a "delivered" email inviting them to rate their pieces (add `--no-email` to skip them). Royal Mail, Parcelforce, DPD, Evri, DHL, UPS, FedEx and Yodel get a tracking link automatically; for others add `--url=`. Only paid orders can be fulfilled.

---

## 💬 Making Testimonials Appear

The home page's **"What customers say"** section only shows **real reviews**, so a freshly cloned shop won't have it. It appears once there are **at least three reviews** that:

- are **4 or 5 stars**,
- include **written words** (stars alone don't count), and
- are for pieces that are still on sale.

They can come from one order with three pieces or from separate orders.

**The real way (as a customer would):**

1. Add Stripe test keys and start `stripe listen` (see [Test payments](#-test-payments)).
2. Register an account, add three pieces to your cart and check out with `4242 4242 4242 4242`.
3. Copy the order reference from **My orders** and mark it sent: `php artisan shop:fulfil LL-AB12CD34 shipped` (reviews open once an order has been sent).
4. Open the order, tap 4 or 5 stars under each piece, choose **Add a short review**, write a sentence and save.
5. Refresh the home page and scroll to the bottom.

**The quick way (development only):** add six sample reviews from sample accounts, and remove them again when you're done:

```bash
php artisan shop:sample-reviews            # add sample reviews (running it again replaces them)
php artisan shop:sample-reviews --remove   # take them out again
```

`shop:sample-reviews` refuses to run on a production site: reviews shown to real shoppers must come from real customers.

---

## 🧰 Shop Commands

There's no admin panel, so staff use the command line.

**Stock:**

```bash
php artisan shop:stock merino-crew-neck-jumper                        # show stock per variant
php artisan shop:stock merino-crew-neck-jumper 12 --colour=Navy --size=M
php artisan shop:stock merino-crew-neck-jumper 5 --add                 # add to every variant
```

**Sample clothing** (testing only; products come from [DummyJSON](https://dummyjson.com) and photos from [Openverse](https://openverse.org), and aren't licensed for a live shop):

```bash
php artisan shop:import-demo                                  # import or refresh (safe to run again)
php artisan shop:import-demo --photos-only --refresh-photos   # re-pick the Openverse photos
php artisan shop:import-demo --remove                         # take them all out again
php artisan shop:import-demo --force                          # on a production site (Forge Commands can't answer the confirmation)
```

Photo credits and licences are saved in `storage/app/public/products/demo/CREDITS.json`.

**Coming soon launches:**

```bash
php artisan shop:launch wax-jacket "2027-01-15 09:00"   # coming soon until then ("+2 weeks" works too)
php artisan shop:launch wax-jacket                      # show when it launches
php artisan shop:launch wax-jacket --now                # put it on sale straight away
```

**Returns:**

```bash
php artisan shop:return                     # list open returns
php artisan shop:return R-AB12CD34 received # the parcel has arrived
php artisan shop:return R-AB12CD34 refunded # after refunding in the Stripe Dashboard
```

**Email check:**

```bash
php artisan shop:test-email you@example.com
```

Launch and back-in-stock emails go out from the scheduler every five minutes (`shop:notify-launches`, `shop:notify-restocks`).

---

## ⚙️ Configuration

Everything is set in `.env` (see `.env.example` for the full list). Shop rules such as the free-delivery threshold (£75), standard delivery (£4.95) and the returns window (30 days) live in `config/shop.php`.

| Variable | What it does |
| --- | --- |
| `APP_URL`, `APP_ENV`, `APP_DEBUG`, `APP_TIMEZONE` | Standard Laravel settings (use `Europe/London` in production) |
| `DB_CONNECTION`, `CACHE_STORE`, `SESSION_DRIVER`, `QUEUE_CONNECTION` | SQLite and the database locally; PostgreSQL (or MySQL) and Redis in production |
| `STRIPE_KEY`, `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET` | Payments. Use test keys locally. |
| `ANTHROPIC_API_KEY` | Turns on the AI stylist. Leave empty to keep it off. |
| `STYLIST_MODEL` | Claude model for the stylist (default `claude-opus-5-5`; `claude-haiku-5-5` is far cheaper) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | "Continue with Google" sign-in |
| `MAIL_MAILER`, `RESEND_KEY`, `MAIL_FROM_ADDRESS` | Order and newsletter email (`log` locally) |
| `SCOUT_DRIVER` | `null` for database search, `meilisearch` for a search engine |
| `SHOP_MEDIA_DISK`, `AWS_*` | Product images: `public` locally, `s3` in production |
| `SHOP_LEGAL_NAME`, `SHOP_ADDRESS`, `SHOP_COMPANY_NUMBER`, `SHOP_VAT_NUMBER`, `SHOP_ICO_NUMBER` | Business details on policy pages and in the footer |
| `SHOP_INSTAGRAM_URL`, `SHOP_TIKTOK_URL`, `SHOP_PINTEREST_URL`, `SHOP_FACEBOOK_URL` | Social icons in the footer; a blank one is hidden |
| `SHOP_VAT_RATE_BPS` | VAT rate in basis points (`2000` = 20%) |
| `SHOP_PROMOTION_CODES` | Promotion codes on Stripe's payment page (default `true`; create them in the Stripe Dashboard) |
| `SHOP_RESERVATION_MINUTES` | How long stock is held during checkout (default 30) |
| `SENTRY_LARAVEL_DSN` | Error monitoring |

---

## 🏗️ Application Architecture

```text
React + TypeScript (pages and components)
        ↓
Inertia.js
        ↓
Laravel routes → controllers
        ↓
Actions · Cart · Ratings · Search · Stylist
     ↙        ↓          ↘
 Stripe    Database    Anthropic (Claude)
```

```text
app/Actions, app/Cart, app/Payments   checkout, cart and Stripe
app/Stylist                           the AI stylist, its tools and shop help
app/Ratings                           who can rate a piece, summaries and testimonials
app/Search                            database or Meilisearch product search
app/Demo                              sample-data importer (DummyJSON products, Openverse photos)
resources/js/pages                    Inertia pages (React)
resources/js/components               shop sections and shared UI components
resources/js/data                     size charts, FAQs and storefront links
config/shop.php                       shop rules and business details
docs/deployment.md                    production guide
```

---

## 🧪 Testing

```bash
composer test               # SQLite in memory; Stripe and Claude are faked, so no keys or network needed
composer test:services      # PostgreSQL + Redis, as in production
```

Every push runs the tests and linters on GitHub Actions.

---

## 🔐 Security

- Stripe, Anthropic and Google keys live only in `.env` (or Forge's Environment) and never reach the browser or GitHub.
- Card details are entered on Stripe's own page; the shop never sees or stores them.
- Stripe webhooks are verified with their signing secret.
- Security headers with a nonce-based Content Security Policy, and rate limits on sign-in, the stylist and account changes.

---

## 🚀 Production Deployment

The shop is deployed with **Laravel Forge**. Production secrets are set in Forge's environment, never stored in GitHub. The full guide (services, cron, webhooks, monitoring, backups) is in [docs/deployment.md](docs/deployment.md).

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

- **Environment:** `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL`, `APP_TIMEZONE=Europe/London`, the Stripe keys, and optionally `ANTHROPIC_API_KEY`, `MAIL_MAILER=resend` with `RESEND_KEY`, Google sign-in and the social links.
- **Scheduler:** `php artisan schedule:run` every minute (launch and restock emails, pruning).
- **Queue:** one worker on the `database` connection (emails are queued).
- **Stripe:** a webhook to `https://your-site/stripe/webhook`, with its signing secret in `STRIPE_WEBHOOK_SECRET`.
- **Demo shop:** after the first deploy, run `php artisan shop:import-demo --force` from the Commands tab.

If a deploy finishes but the site looks unchanged, PHP is still serving the previous release: reload PHP-FPM from Forge and hard-refresh. A fresh site with an empty menu just needs the demo import.

---

## 🙏 Credits

**Anthropic:** Claude powers the AI stylist through the Anthropic PHP SDK.

**Stripe:** Hosted checkout and payments.

**DummyJSON & Openverse:** Sample products, and openly licensed photos for pieces without one (credits in `CREDITS.json`).

**React Bits, Motion, shadcn/ui and lucide:** Components, animation and icons behind the interface.

**Laravel, Inertia.js & React:** The framework, the glue and the frontend.

---

## 🤝 Contributing

Contributions and suggestions are welcome.

1. Fork the repository and branch from `main`.
2. Keep changes focused, and add or update tests for behaviour changes.
3. Before opening a pull request, run:

   ```bash
   composer test && vendor/bin/pint --test
   npx tsc --noEmit && npm run lint && npm run format:check
   ```

4. Never commit `.env` or real keys.
5. Push your branch and open a pull request.

---

## 🐛 Issues

If you run into a problem, open an issue in the GitHub Issues section with a short description, the steps to reproduce it, and any screenshots or error messages.

---

## 📄 License

No licence has been chosen yet, so all rights are reserved by the owner. (The `"MIT"` in `composer.json` comes from the Laravel starter kit; update it when a licence is added.)
