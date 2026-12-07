=== Kairopop: AI Popups & Offers ===
Contributors: wheelluckdeveloper
Tags: popup, woocommerce, exit intent, email capture, discount
Requires at least: 6.6
Tested up to: 7.2
Requires PHP: 7.4
Stable tag: 1.0.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

AI scans your store, spots what it needs (abandoned carts, low stock, list growth, repeat buyers) and sets up the right popup.

== Description ==

Kairopop looks at your WooCommerce store the way a growth marketer would. It reads the last 30 days of orders, customers and stock, finds where you are losing sales, and suggests popup campaigns that address each finding. You approve a plan, pick a design, and publish. Kairopop shows the popup on your storefront and measures what it brings in.

You do not have to know which popup to build. Kairopop tells you what your store needs, shows you the numbers behind it, and prepares the campaign for you to review.

= How it works =

1. **Scan.** Companion reads your orders, abandoned checkouts, customers and stock, and scans again every six hours.
2. **Find.** Each finding shows the evidence behind it: order counts, checkout completion, average order value, discount use and the products running out.
3. **Pick an offer.** Every finding comes with a short list of offers that fit it, such as a first-order discount, free shipping, a bundle or a stock alert.
4. **Approve the plan.** Companion fills in the headline, design, trigger, audience and coupon. Change anything you like; nothing goes live until you publish.
5. **Measure.** Kairopop counts views, clicks, coupon copies, sign-ups and the orders each popup brings in, and tells you when a campaign needs a new design.

= What Companion finds =

* **Abandoned checkouts**: many shoppers start checkout but do not finish
* **Low stock**: a best-selling product will run out within a week
* **Slow conversion**: no homepage offer, or orders this week are under half of your store's own pace
* **Average order value**: room to lift basket size with a free-shipping threshold or bundle
* **Repeat purchases**: few customers come back for a second order
* **List growth**: no sign-up popup, or many customers without an email address
* **Discount fatigue**: half or more of your orders use a coupon, so Companion suggests offers that protect your margin
* **Seasonal moments**: Black Friday, Cyber Monday, New Year, Valentine's Day, Mother's Day and more, a few weeks ahead so you have time to prepare

Companion uses fixed, transparent rules on your own store data. It does not guess, and it shows you why it made each suggestion.

= Popups and offers =

* Discount, welcome, free shipping, bundle, gift, countdown, flash sale, stock alert, social proof and bestseller offers
* Spin-to-win wheel, slot machine and scratch card designs that reveal a real coupon
* More than 60 ready-made designs, including seasonal ones, that you can edit; a live preview on desktop and phone
* Popups, slide-ins, bars and teasers, with a success screen that shows the coupon

= Coupons =

* Kairopop creates the WooCommerce coupon for you, or uses one you already have; it never edits your existing coupons
* Optionally give every shopper their own single-use code
* The coupon link applies the discount to the shopper's cart with one click

= Email and SMS sign-ups =

* Email and phone capture with a two-step form
* Separate email and SMS consent checkboxes; consent is stored with every sign-up
* Send new subscribers to Klaviyo, Mailchimp, Brevo or ActiveCampaign

= Triggers and targeting =

* Homepage delay, time on page, scroll depth, exit intent (also on phones) and cart exit intent
* New visitors, returning visitors and shoppers with items in their cart
* Device, country, traffic source (search, social, email, paid, AI assistants) and UTM campaign
* Business hours or a fixed campaign window
* One popup at a time; a shopper who closes a popup does not see it again for at least a week

= Measure what works =

* Views, closes, clicks, coupon copies and sign-ups for every campaign
* Orders attributed to the campaign through the cart or the coupon code
* Control groups that hold back part of your traffic to measure the real lift in orders
* A/B tests that compare a new design with the running one (paid plans)

= Built for WooCommerce =

* Compatible with HPOS (custom order tables) and the block-based cart and checkout
* Works with page caching: campaigns are fetched in the browser after the page loads
* The popup scripts load in the footer
* Admin screens available in 20 languages

= Integrations =

New subscribers can be sent to Klaviyo, Mailchimp, Brevo or ActiveCampaign. You connect them on the Integrations screen with your own API key; the Kairopop API, not your site, sends the subscribers to them.

= Plans =

Kairopop starts with a 14-day free trial. Paid plans and extra credits are billed by Kairopop through Stripe; you can see and change your plan on the Subscription screen.

== External services ==

Nothing is sent before you press **Connect store**.

**Kairopop API** (`https://kairopop.wheelluck.com`, operated by Wheelluck) runs the store analysis, stores your campaigns and serves the popups.

* On connect: site address, name, language, currency, time zone and software versions, plus a WooCommerce REST API key the plugin creates so Companion can read orders, customers, products and coupons and create coupons.
* While connected: order webhooks, so orders can be attributed to campaigns.
* On the storefront: popup events (shown, closed, clicked, code copied) with the visitor's IP address and an anonymous visitor id, and the email or phone number and consent a shopper enters in a popup form. Design images load from the API.

Disconnecting or deactivating removes the API key and webhooks. Terms: https://wheelluck.ai/terms-of-service/ · Privacy: https://wheelluck.ai/privacy-policy/

**Google Fonts** (`https://fonts.googleapis.com`): some popup designs load their font from Google when shown. Terms: https://policies.google.com/terms · Privacy: https://policies.google.com/privacy

**Stripe** (`https://checkout.stripe.com`): paid plans are paid on Stripe Checkout; the plugin sends nothing to Stripe. Terms: https://stripe.com/legal/ssa · Privacy: https://stripe.com/privacy

== Source code ==

The admin screens are a React app compiled into `build/`. Its source and build configuration are in the plugin's `src/` folder. To rebuild it, run `npm ci && npm run build` in `src/`; the result is written to `src/kairopop/build/`. The storefront scripts in `assets/` are shipped unminified.

== Installation ==

1. Install and activate WooCommerce.
2. Install Kairopop from Plugins → Add New, or upload the zip, and activate it.
3. Open **Kairopop** in the admin menu and press **Connect store**. Your site must be served over HTTPS.
4. Companion scans the store; pick a finding and follow the steps to publish your first popup.

== Frequently Asked Questions ==

= Does Kairopop need WooCommerce? =

Yes. Companion reads WooCommerce orders and creates WooCommerce coupons.

= Why does connecting need HTTPS? =

WooCommerce accepts REST API keys only over HTTPS, and the key is how Companion reads your store.

= Does the popup slow down my store? =

The popup script loads in the footer, asks for campaigns once per page and shows nothing if the API does not answer within five seconds.

= Will caching plugins hide the popup? =

No. Campaigns are fetched in the browser after the page loads, so cached pages show current campaigns.

= How do I stop using Kairopop? =

Press **Disconnect store** under Kairopop → Settings, or deactivate the plugin. Both remove the REST API key and webhooks the plugin created.

== Screenshots ==

1. Companion's findings and the evidence behind them.
2. Offers that fit a finding.
3. Plan approval: design, trigger, audience and coupon.
4. Storefront preview on desktop and phone.
5. A discount popup on the storefront.

== Changelog ==

= 1.0.0 =
* First release.

== Upgrade Notice ==

= 1.0.0 =
First release.
