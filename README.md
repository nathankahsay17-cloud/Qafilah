# Qafilah · قافلة

[![Watch the Qafilah walkthrough](readme-video.jpg)](public/pilot/media/demo.mp4?raw=true)

**[▶ Watch video · Full project walkthrough · 1 minute](public/pilot/media/demo.mp4?raw=true)** · Team Wasl · Tatweer Community

The film follows a Liwa date grower from a familiar WhatsApp voice note to a bilingual market listing, and a passing visitor from discovery to a paid AED 25 pickup. It also demonstrates spoken quantity corrections, demand-led food preparation, QR grower labels and seller-confirmed receipts.

Qafilah helps Al Dhafra families, home kitchens and local artisans reach visitors travelling along the Liwa festival route. Instead of requiring every seller to learn a new marketplace interface, the prototype demonstrates how Arabic or English voice notes can become reviewable bilingual offers. Visitors discover stalls along their journey, arrange pickups and reconnect with producers after the festival.

## Run it

From the extracted repository root, run:

```sh
python3 -m http.server 4173
```

Open [the local marketplace](http://localhost:4173/public/pilot/index.html). The included browser demo uses sample listings, locally stored demo orders, a bundled route map and prerecorded voice examples. No API credentials are required for the scripted browser demonstration.

Open [the local video guide](http://localhost:4173/public/pilot/guide.html) to watch the walkthrough with optional English captions.

## Try the pilot

1. Open **Route market** and move the **Trip preview** slider along the 28.3 km reference route between Mezaira’a and Tel Moreeb. Switch to **Stops ahead** to discover available pickup locations along the route.
2. Open **Vendor studio** and choose **Hear the 15-box offer**. Listen to the Arabic readback, select **Say “Make that 12 boxes”**, review the corrected quantity and select **Say “Publish”**. The example shows 12 boxes of Khalas dates at AED 25 each.
3. Open **Community pilots** and select **Reserve the sixth portion**. The regag batch reaches its minimum reservation threshold; select **Confirm this batch** to demonstrate the cook's approval before preparation.
4. Open **The grower’s story** to hear an illustrative Arabic recording with English captions. Explore the QR label, current stock and reorder flow, or print the label for a date box.
5. Return to **Route market**, select a stall and prepare a pre-order. In **Sales ledger**, switch to **Demo orders** and confirm the pickup and payment. The receipt records household income only after seller confirmation; export the receipts to CSV.

## How the prototype works

The marketplace uses a bundled Leaflet map and a reference festival route to identify pickup stops ahead of a visitor. The seller workspace converts sample offers into editable product names, quantities and prices in Arabic and English. Spoken review and corrections let the seller check the offer before publishing. The browser demo includes prerecorded examples and typed commands; microphone availability depends on the browser.

The kitchen pilot demonstrates demand-led preparation: a reservation threshold triggers a request for the cook's approval rather than treating every reservation as a completed sale. Grower labels connect a product to a family-approved recording, English captions and current listings. The sales ledger distinguishes pickup requests from confirmed payments and reports gross receipts rather than net profit.

The optional live WhatsApp architecture is described in the documentation. It requires a configured WhatsApp Business number, an HTTPS endpoint, a server with persistent storage and AI provider credentials. This repository snapshot contains the static browser pilot and SQL migrations, but not the server implementation or test files referenced in `package.json`. Live inbound WhatsApp, shared-market synchronization and AI-provider processing therefore cannot be run from this snapshot alone. The sample seller, recorded story and illustrated handoff are demonstrations, not evidence of a completed field trial.

[Voice recordings and scripts](docs/audio.md) · [WhatsApp review and integration plan](docs/whatsapp-review.md) · [Map sources and licences](public/pilot/map/ATTRIBUTION.md) · [Video captions](public/pilot/media/demo.vtt)

## Our plan

We will develop Qafilah with participating Liwa growers, home kitchens and local artisans, beginning with a small group of sellers along the festival corridor. We will test whether familiar voice notes and bilingual spoken review make publishing offers easier, while allowing sellers to approve their listings, contact details and exact pickup locations.

We will then test reservation-led kitchen preparation and grower QR labels with consenting families. We will measure listing completion time, correction rates, confirmed pickups, gross seller receipts, repeat orders and the proportion of reserved food that is prepared and collected. The next stage is to connect the documented live WhatsApp workflow and validate Arabic transcription and pronunciation with real participating sellers.

## Repository notes

- `public/pilot/` — static marketplace, vendor studio, community pilots, ledger and walkthrough.
- `public/pilot/media/` — video, poster, captions, sample audio and illustrations.
- `docs/` — audio scripts, WhatsApp review workflow and integration requirements.
- `drizzle/` — SQL migration files for the documented shared-market architecture.

The archive references `public/pilot/qafilah.css`, which is not included in this snapshot. The other bundled stylesheets are available, but the missing stylesheet may affect presentation. The `npm start` and `npm test` scripts also reference files not present in the archive; use the static launch instructions above instead.
