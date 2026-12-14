# Qafilah · قافلة

[![Watch the Qafilah walkthrough](readme-video.jpg)](public/pilot/media/demo.mp4?raw=true)

**[▶ Watch video · Full project walkthrough](public/pilot/media/demo.mp4?raw=true)** · Team Wasl · Tatweer Community

The film follows a Liwa date grower from a familiar WhatsApp voice note to a bilingual market listing, and a passing visitor from discovery to a paid AED 25 pickup. It also demonstrates spoken quantity corrections, demand-led food preparation, QR grower labels and seller-confirmed receipts.

Qafilah helps Al Dhafra families, home kitchens and local artisans reach visitors travelling along the Liwa festival route. Instead of requiring every seller to learn a new marketplace interface, the prototype demonstrates how Arabic or English voice notes can become reviewable bilingual offers. Visitors discover stalls along their journey, arrange pickups and reconnect with producers after the festival.

## Run it

From the extracted repository root, run:

```sh
python3 -m http.server 4173
```

Open [the local marketplace](http://localhost:4173/public/pilot/index.html). The included browser demo uses sample listings, locally stored demo orders, a bundled route map and prerecorded voice examples. No API credentials are required for the scripted browser demonstration.

Open [the local video guide](http://localhost:4173/public/pilot/guide.html) to watch the walkthrough with optional English captions.
## Try the working prototype

| Try this | See what happens |
| --- | --- |
| **Vendor studio → Simulate vendor voice note** | A sample offer becomes an editable Arabic and English listing. |
| **Hear the 15-box offer → Make that 12 boxes → Publish** | The seller hears a correction and approves the revised quantity. |
| **Route market → Select a stall** | A visitor sees the price, available stock, pickup location and directions. |
| **WhatsApp pre-order** | Qafilah prepares an order message for the visitor to review. |
| **Community pilots → The grower’s story** | A QR label opens an Arabic recording with English captions and a way to find the grower’s current offers. |
| **Sales ledger → Confirm paid pickup** | The seller records a completed pickup and the available stock updates. |

The included seller and story are examples. Listings and orders in browser demo mode are simulated.

## Run Qafilah

With Node.js 22.13 or later, open a terminal in this repository and run:

```sh
node server/local.mjs
```

Open **http://localhost:4174**. The Node.js server provides shared listings, orders and SQLite storage. The sample voice workflow works without an API key.

You can also preview the browser demonstration without the server:

```sh
python3 -m http.server 4173
```

Open **http://localhost:4173/public/pilot/**. This preview uses the included examples and stores demo changes in your browser.

## Analyze a new offer with AI

In **Vendor studio**, a seller can type an offer, upload a voice note or select **Record voice for AI**. **Analyze with AI** sends it to the Qafilah server. The server transcribes a recording and drafts product names in Arabic and English, quantities, prices and a pickup place. The seller must check the draft and exact map pin before publishing.

Create an API key in the [OpenAI developer dashboard](https://platform.openai.com/api-keys). Set it in the **server environment**, then start Qafilah:

```sh
export OPENAI_API_KEY="your_api_key_here"
node server/local.mjs
```

For a hosted server, add `OPENAI_API_KEY` as a secret environment variable in the hosting dashboard and redeploy. Keep the key out of GitHub and browser code. The sample simulator remains available when no key is configured.

## WhatsApp voice-note integration

The server includes an optional WhatsApp Business webhook. With a configured business number, provider credentials, a public HTTPS endpoint and the OpenAI API key, it can receive a seller’s voice note, prepare a draft and send a review back to the seller. See [the WhatsApp setup guide](docs/whatsapp-review.md) for the required environment variables and review flow.

The browser prototype demonstrates the seller and visitor journey. A live WhatsApp trial requires the external accounts and configuration above.

## What we will measure

We plan to test whether sellers can review and correct offers without help. We will record listing completion, corrections, confirmed pickups and seller-confirmed gross receipts. Real participant testing and field results will be reported separately from the sample demonstration.

[Voice recordings and scripts](docs/audio.md) · [Map attribution](public/pilot/map/ATTRIBUTION.md)

## Try the pilot

1. Open **Route market** and move the **Trip preview** slider along the 28.3 km reference route between Mezaira’a and Tel Moreeb. Switch to **Stops ahead** to discover available pickup locations along the route.
2. Open **Vendor studio** and choose **Hear the 15-box offer**. Listen to the Arabic readback, select **Say “Make that 12 boxes”**, review the corrected quantity and select **Say “Publish”**. The example shows 12 boxes of Khalas dates at AED 25 each.
3. Open **Community pilots** and select **Reserve the sixth portion**. The regag batch reaches its minimum reservation threshold; select **Confirm this batch** to demonstrate the cook's approval before preparation.
4. Open **The grower’s story** to hear an illustrative Arabic recording with English captions. Explore the QR label, current stock and reorder flow, or print the label for a date box.
5. Return to **Route market**, select a stall and prepare a pre-order. In **Sales ledger**, switch to **Demo orders** and confirm the pickup and payment. The receipt records household income only after seller confirmation; export the receipts to CSV.

## How the prototype works

The marketplace uses a bundled Leaflet map and a reference festival route to identify pickup stops ahead of a visitor. The seller workspace converts sample offers into editable product names, quantities and prices in Arabic and English. Spoken review and corrections let the seller check the offer before publishing. The browser demo includes prerecorded examples and typed commands; microphone availability depends on the browser.

The kitchen pilot demonstrates demand-led preparation: a reservation threshold triggers a request for the cook's approval rather than treating every reservation as a completed sale. Grower labels connect a product to a family-approved recording, English captions and current listings. The sales ledger distinguishes pickup requests from confirmed payments and reports gross receipts rather than net profit.

Qafilah includes a browser pilot and a Node.js server with SQLite storage. The server supports shared listings, pre-orders, seller-confirmed pickups and AI analysis of seller offers. To use AI analysis, configure an OpenAI API key on the server. Live WhatsApp voice notes additionally require a WhatsApp Business number, provider credentials and a public HTTPS endpoint. The sample seller, grower story and illustrated scenes demonstrate the workflow. They have not been tested as a live field trial.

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
