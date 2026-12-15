# Qafilah · قافلة

**[Open the interactive Qafilah demo](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/index.html#studio)** · [Run it locally](#run-qafilah)

On a phone, tablet or computer, use a current browser. If the preview host shows a notice, choose **Open the page**. This third-party preview runs the public files from GitHub. Use sample data only.

[![Watch the Qafilah walkthrough](readme-video.jpg)](public/pilot/media/demo.mp4?raw=true)

**[▶ Watch video · Full project walkthrough](public/pilot/media/demo.mp4?raw=true)** · Team Wasl · Tatweer Community

The film follows a Liwa date grower from a familiar WhatsApp voice note to a bilingual market listing, and a passing visitor from discovery to a paid AED 25 pickup. It also demonstrates spoken quantity corrections, QR grower labels, repeat orders and seller-confirmed receipts.

Qafilah helps Al Dhafra families, home kitchens and local artisans reach visitors travelling along the Liwa festival route. Sellers can review bilingual offers created from Arabic or English voice notes. Visitors discover stalls along their journey, arrange pickups and reconnect with producers after the festival.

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

**Browser demo.** Open the interactive demo above, or choose **Code → Download ZIP** on GitHub, extract the entire ZIP and open `public/pilot/index.html` on your computer. Select **Vendor studio → Simulate vendor voice note**. No installation or key is required. Sample audio, typed offers, the local catalogue, map and demo orders work in this mode. Data stays in this browser. Use the same browser and address throughout a demo.

**Shared market and live AI.** Install Node.js 22.13 or newer with npm. Open a terminal in the extracted folder containing `package.json`. Run `node --version` to check the version. The server uses built-in modules, so you can skip `npm install`. Choose one startup command.

| What you want to run | Windows PowerShell or Command Prompt | macOS or Linux terminal |
| --- | --- | --- |
| Shared market with SQLite | `npm.cmd start` | `npm start` |
| Shared market with OpenAI analysis | `npm.cmd run start:ai` | `npm run start:ai` |
| Automated tests only | `npm.cmd test` | `npm test` |

1. For AI mode, enter your own OpenAI API key at the hidden terminal prompt and press Enter. The key will not appear on screen. Never enter it into a public preview.
2. Keep the server running and open [Vendor studio](http://127.0.0.1:4174/pilot/index.html#studio) on the same computer. The local server address works on that computer only.
3. To demonstrate a shared listing, choose **Shared market listing**, review the business contact and pickup pin, and give consent. Open [Route market](http://127.0.0.1:4174/pilot/index.html#market) in a second browser on the same computer to try the buyer view. Use test details.
4. Press **Ctrl+C** to stop the server before switching modes. If the browser blocks the microphone, use a typed offer, the sample recording or an audio upload in AI mode.

**Scan a grower label.** In **Community pilots**, use **Open grower story** to see the current example on this device. For a second phone, the default sample QR needs internet and opens the public example with its own sample stock. It cannot transfer local orders. If an earlier label opens an old address, open **Printed label address → Use site address** on the device that creates the code and scan the new label. To print a label for a hosted pilot, enter the full reachable pilot URL under **Printed label address → Apply address**. A shared grower recording requires the same published server as the market.

## Try the autofill

Paste either offer into **Offer or transcript**.

> Stall name: Oasis Farm. I have 12 boxes of Khalas dates for AED 25 each. Pickup in Mezaira’a.

> اسم المتجر: بيت التمر، عندي ١٢ علبة تمر خلاص بسعر ٢٥ درهم. الاستلام في مزيرعة.

1. Select **Build listing draft** or **Use local catalogue** to try a familiar product without an AI request. **Simulate vendor voice note** uses a prerecorded sample with a matching transcript.
2. With a configured server, select **Analyze with AI** for a typed offer. You can also record or upload a voice note up to 12 MB. Preview the selected recording before sending it. Changing the text removes the selected recording.
3. Check both product names, quantity, selling unit, unit price, stall name and pickup location. A recognised landmark suggests a map pin. Use **Choose pin on map** to check or change it. A precise pin in the original offer takes priority over the landmark.
4. Remove the price and run the example again. Select a highlighted field to jump to it. Enter a price or choose the optional catalogue suggestion. Missing prices stay blank until the seller chooses one.
5. Select **Publish listing** after checking the details. Browser demo listings stay in the current browser. A prepared WhatsApp message still needs the buyer to send it.

## Configure live AI

Get a key from the [OpenAI developer dashboard](https://platform.openai.com/api-keys). API requests can incur charges. Use the hidden prompt above for a local session. To replace the key, stop the server and run the same command again. If the shell already defines `OPENAI_API_KEY`, the server uses that value. To return to the prompt in this terminal, run `unset OPENAI_API_KEY` on macOS or Linux, `Remove-Item Env:OPENAI_API_KEY -ErrorAction SilentlyContinue` in Windows PowerShell, or `set OPENAI_API_KEY=` in Command Prompt.

On a hosted Node server, set `OPENAI_API_KEY` as a private environment variable, set `PUBLIC_ORIGIN` to its HTTPS origin and restart the service. Keep keys out of GitHub and the browser. Use persistent storage for `QAFILAH_DB`. Restrict access and set usage limits before exposing a paid endpoint to public traffic.

**AI configured** means a key is present on the server. The first successful analysis confirms provider access. The browser requests only an availability flag from `GET /api/analyze`. An analysis sends the selected recording or text through `POST /api/analyze`. The server uses [file transcription](https://developers.openai.com/api/docs/guides/speech-to-text) for audio and [structured output](https://developers.openai.com/api/docs/guides/structured-outputs) for bilingual listings. The default models are `gpt-transcribe` and `gpt-6-luna`. Set `OPENAI_TRANSCRIPTION_MODEL` or `OPENAI_DRAFT_MODEL` to override them with compatible models available to the account.

The browser demo works without a key. A static GitHub Pages deployment cannot run these server routes. The **Use microphone** option depends on browser speech recognition and may use the browser vendor’s speech service.

## Automated checks

Run `npm test` on macOS or Linux, or `npm.cmd test` on Windows, from the project root. The tests use fixtures for OpenAI and WhatsApp and temporary databases for market operations. They make no paid calls. A successful test run does not establish provider access or field-trial results.

**Optional desktop check on GitHub.** A maintainer can choose **Actions → Desktop compatibility → Run workflow** on the default branch. This runs the tests, starts the local server and checks the dashboard and video on Windows, macOS and Ubuntu. It runs only when requested. It does not contact a paid provider, deploy the site or test physical phones.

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
- `server/` — Node.js services for the shared market, order confirmation, optional AI analysis and WhatsApp integration.
- `tests/` — local checks for listing extraction, the shared market, grower stories, receipt handling and the WhatsApp workflow.
