# Qafilah · قافلة

**[Judges’ guide · Try the MVP, inspect the data flow and run the checks](JUDGES.md)**

**Team Wasl · Tatweer Community · Al Dhafra**

A visitor buys a box of dates in Liwa. Back in Dubai, how can she find the same family again?

Qafilah is a market in Arabic and English for families along the Liwa festival route. Growers can turn a voice note into a listing, choose where visitors collect their purchases and keep selling after the festival without running a separate online shop.

<a href="https://youtu.be/Sgws6jE65N0"><img src="qafilah-play.png" width="100%" alt="Play the Qafilah walkthrough"></a>

**[▶ Watch the walkthrough · 4:48](https://youtu.be/Sgws6jE65N0)** · [Arabic captions](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/guide.html?lang=ar) · [Download the MP4](public/pilot/media/demo.mp4?raw=true)

**[Try Qafilah](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/index.html?lang=en)** · [جرّب قافلة بالعربية](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/index.html?lang=ar) · [User testing and screenshots](usability/README.md) · [Run locally](#run-locally) · [Changes since Milestone 3](#changes-since-milestone-3)

The guest demo works without an account or API key. If the preview host shows a notice, select **Open the page**. The film uses sample offers, simulated AI responses, an illustrated WhatsApp exchange and a demonstration sale.

## From a voice note to a second order

1. In **Vendor studio**, select **Hear the offer for 15 boxes**. Listen to the Arabic summary, then select **Say “Make that 12 boxes”** and **Say “Publish”**.
2. On the route map, find the pickup point for **12 boxes of Khalas dates at AED 25 each**. In guest mode the offer stays in this browser.
3. Open **Community pilots → Open grower story**. The QR label on the date box leads back to this page, with the family’s story and current offers.
4. Select **Ask about delivery**. Choose Dubai and two boxes. The preview shows AED 50 before delivery. The family confirms the delivery terms. Preparing the enquiry leaves stock and receipts unchanged.

With [OpenAI](#connect-openai) and [WhatsApp Business](#connect-whatsapp-business) connected, the grower can send a voice note, listen to the summary, correct the details and approve the pickup pin without leaving WhatsApp.

## What people tried

University professors and students tried publishing a listing and finding it on the map. They wanted to confirm the quantity and see who would be able to view the offer. Nearby pins also overlapped. Sellers can now hear the quantity before publishing and choose between a browser demo and a shared listing. Visitors can open one pin to see a list of nearby stalls.

## Changes since Milestone 3

| Feature | What happens |
| --- | --- |
| [Stock holds · 2:41](https://youtu.be/Sgws6jE65N0?t=161) | The shared server holds the requested quantity for 15 minutes. Expiry or cancellation returns it to stock. |
| [Paid pickups · 2:59](https://youtu.be/Sgws6jE65N0?t=179) | The ledger records income only when the seller confirms pickup and payment. |
| [Grower story · 3:31](https://youtu.be/Sgws6jE65N0?t=211) | The label opens an Arabic story with English captions and the family’s current offers. |
| [Return visit · 4:19](https://youtu.be/Sgws6jE65N0?t=259) | Buyers can preview a delivery enquiry in either language without sharing a street address. |
| [Market test](proof/README.md) | The test covers cancellations, duplicate requests, unavailable stock and a repeat purchase. |

## What the market test shows

Two simulated paid pickups totalled **AED 50**. One repeat purchase accounted for **AED 25** of that total. No money changed hands. [See the stock and receipt records](proof/README.md).

A festival coordinator could run the shared server and print QR labels. Each family would control prices, stock and pickup details. A pilot could track the cost per paid pickup and the share of sales from returning visitors.

## Run locally

**Guest demo**

Download the ZIP from GitHub and extract it. Open `public/pilot/index.html` in a browser. No account or API key is required. The video, chapter menu and English and Arabic captions are in `public/pilot/guide.html`.

**Accounts and integrations**

Install [Node.js 24](https://nodejs.org/en/download) on macOS, Windows or Linux. In the folder containing `package.json`, start the app from Terminal or PowerShell.

~~~sh
npm start
~~~

Open [http://127.0.0.1:4174/pilot/index.html](http://127.0.0.1:4174/pilot/index.html) and keep the terminal open. Select **العربية** or **English** to change language. Press **Ctrl+C** in the terminal to stop the server.

The server also starts with `node server/local.mjs`. All dependencies are included.

[Create an account](#create-an-account) · [Connect OpenAI](#connect-openai) · [Connect WhatsApp Business](#connect-whatsapp-business)

| Feature | Requirements |
| --- | --- |
| Try sample voice notes, the map, a browser listing or a QR story | Guest preview |
| Publish to the shared market, manage stock and record paid pickups | Node server and a seller account. Visitors can reserve without signing in. |
| Suggest bilingual product details from speech, text or a photo | An account on the server and a configured OpenAI project |
| Open a prefilled WhatsApp order | A listing with a valid contact. The buyer reviews the message and taps Send. |
| Receive offers directly on WhatsApp and send automatic replies | Public HTTPS server, WhatsApp Business connection and OpenAI |

## Create an account

1. Select **Sign in → Create an account**. Enter a display name, a username and a password. Usernames allow 3 to 32 letters, numbers, dots, underscores or hyphens. Passwords must contain 10 to 128 characters.
2. Store the recovery code privately and select **I saved my code**. To reset a password, choose **Forgot your password?** and enter the username and recovery code.
3. Sign in to the same server on another device to access saved work. Guest data stays in the original browser.

### Administrator access

One administrator manages the connections for everyone on the server. Other users can use the configured services without seeing the keys.

1. Sign in, select your name and expand **Administrator setup**.
2. For a local installation, copy the private administrator setup code for **Qafilah** from the running terminal. It changes on restart until claimed. On a hosted installation, use your private `WASL_ADMIN_CODE`.
3. Enter the code and select **Unlock settings**. Select your name again and open **Manage integrations**.

## Connect OpenAI

1. Open [OpenAI API keys](https://platform.openai.com/api-keys), choose a project with API access and [billing](https://platform.openai.com/settings/organization/billing/overview), then create a private project key. API usage is billed separately.
2. In **Qafilah → your name → Manage integrations**, paste the key in **OpenAI API key**. Scroll down and select **Save settings**. The server encrypts the stored key.
3. Reopen **Manage integrations → Test AI**. This makes one structured text request. The provider may charge for tests and analysis. Use **Test voice** separately to transcribe the sample recording.
4. Go to **Vendor studio → Offer or transcript**. Enter “I have 12 boxes of Khalas dates at 25 dirhams each in Mezaira’a.” Select **Analyze with AI**. Verify both names, the quantity, AED price per box and the suggested pickup location.
5. Use **Record voice for AI** or **Upload voice note** and select **Analyze recording with AI**. For a product picture, use **Add a photo → Analyze photo with AI**. Review the suggestions before choosing **Use suggested names and description**. The seller supplies the picture. AI proposes the listing text.
6. Confirm stock, public contact and pin before selecting **Shared market listing → Publish listing**. Check the result from a second browser on the same server.

<details>
<summary><strong>Model settings, privacy and API keys</strong></summary>

The server uses the defaults below. To change a model, select a compatible option from the [models available to your project](https://developers.openai.com/api/docs/models) and enter its ID under **Model overrides**.

| Field | Private environment variable | Default or purpose |
| --- | --- | --- |
| OpenAI API key | `OPENAI_API_KEY` | Project key for server requests |
| Text and vision model | `OPENAI_DRAFT_MODEL` | `gpt-6-luna` for Responses API structured output and vision |
| Transcription model | `OPENAI_TRANSCRIPTION_MODEL` | `gpt-transcribe` for audio input |
| Speech model | `OPENAI_SPEECH_MODEL` | `gpt-4o-mini-tts` for spoken Arabic replies |
| Voice | `OPENAI_SPEECH_VOICE` | `coral` |

Spoken replies use `/v1/audio/speech`. OpenAI [lists 6 January 2027](https://developers.openai.com/api/docs/deprecations) as the retirement date for `gpt-4o-mini-tts`. If its replacement needs a different endpoint, update the speech adapter. Text replies remain available if speech generation fails.

Enter credentials in **Manage integrations** or in the host’s private environment. Saved settings take priority. A blank secret field keeps the current value. To replace it, enter a new value and save. **Disconnect** clears saved settings and prevents the server from using the corresponding environment values until the connection is configured again.

Text, recordings and files selected for analysis go to the configured provider. Get permission before sharing them. Keep keys, tokens, contact details, recovery codes and databases out of GitHub, screenshots and browser scripts.

</details>

## Explore the app

<details>
<summary><strong>Seller tools, sample offers and pickup instructions</strong></summary>

### Using the market

| Role | What happens |
| --- | --- |
| Guest | Explore the map, listen to a sample offer, correct the quantity and publish it in the current browser. The grower story and kitchen batch examples work without an API key. |
| Seller | Sign in and check the price, quantity, contact number and pickup point. Add a photo to the first item, adjust its brightness or background, review the suggested bilingual descriptions and choose **Shared market listing** to reach visitors on the same server. |
| Visitor | Reserve an item for 15 minutes. Review the WhatsApp message before sending it. The seller confirms payment and pickup. |

**Sales ledger** lets a seller change stock, pause an offer, release a hold or confirm payment. The weekly demand estimate uses paid quantities from at least three separate days in the last 28 days. Demo sales stay separate from actual receipts.

[WhatsApp voice selling](docs/whatsapp-review.md) · [Audio credits](docs/audio.md) · [Map sources and licences](public/pilot/map/ATTRIBUTION.md)

### Create a listing from a voice note or text

Paste either offer into **Offer or transcript**.

> My stall is Oasis Farm. I have 12 boxes of Khalas dates for AED 25 each. Pickup in Mezaira’a.

> اسم المتجر: بيت التمر، عندي ١٢ علبة تمر خلاص بسعر ٢٥ درهم. الاستلام في مزيرعة.

1. Select **Build listing draft** or **Use local catalogue** to try a familiar product without an AI request. **Simulate vendor voice note** uses a prerecorded sample with a matching transcript.
2. With a configured server, select **Analyze with AI** for a typed offer. You can also record or upload a voice note up to 12 MB. Preview the selected recording before sending it. Changing the text removes the selected recording.
3. Check both product names, quantity, selling unit, unit price, stall name and pickup location. A recognised landmark suggests a map pin. Use **Choose pin on map** to check or change it. A precise pin in the original offer takes priority over the landmark.
4. Remove the price and run the example again. Select a highlighted field to jump to it. Enter a price or choose the optional catalogue suggestion. Missing prices stay blank until the seller chooses one.
5. Select **Publish listing** after checking the details. Browser demo listings stay in the current browser. A prepared WhatsApp message still needs the buyer to send it.

### From the route map to a repeat order

1. Open **Route market** and move the **Trip preview** slider along the 28.3 km reference route between Mezaira’a and Tel Moreeb. Switch to **Stops ahead** to discover available pickup locations along the route.
2. Open **Vendor studio** and choose **Hear the offer for 15 boxes**. Listen to the Arabic readback, select **Say “Make that 12 boxes”**, review the corrected quantity and select **Say “Publish”**. The example shows 12 boxes of Khalas dates at AED 25 each.
3. Open **Community pilots** and select **Reserve the sixth portion**. The cook now has enough reservations to make the regag. Select **Confirm this batch** to demonstrate the cook's approval before preparation.
4. Open **The grower’s story** to hear an illustrative Arabic recording with English captions. Explore the QR label, current stock and reorder flow, or print the label for a date box.
5. On the grower story page, select **Ask about delivery**. Choose a product, city and quantity. Preview the request in English or Arabic. For a shared listing the app checks stock again and prepares a WhatsApp link. The visitor must send it. The farm decides whether to deliver and what to charge. A sample listing only previews the text.
6. Return to **Route market**, select a stall and prepare an order. In **Sales ledger**, switch to **Demo orders** and confirm the pickup and payment. The receipt records household income only after seller confirmation. Export the receipts to CSV.

</details>

## Host the server

Use a public HTTPS address for WhatsApp and persistent storage for shared accounts.

<details>
<summary><strong>Server hosting and environment variables</strong></summary>

1. Connect the **Qafilah** repository to a host that supports Node.js 24, a persistent writable disk and a process that runs continuously. Use the repository root, the directory with `package.json`. No build step is required. Set the start command to `npm start`.
2. Attach the disk, for example at `/var/data`. Run one service instance for this SQLite database. If running both projects, give each its own domain, credentials and storage directory.
3. In the host’s environment settings, configure the following values. Replace the sample domain with your actual domain. Forward the whole origin, including `/api/*`, to this same service.

| Variable | Value |
| --- | --- |
| `HOST` | `0.0.0.0` behind the host’s HTTPS proxy |
| `PORT` | Keep the port assigned by the host |
| `PUBLIC_ORIGIN` | `https://qafilah.example.com` with no path, query or trailing slash |
| `WASL_DATA` | `/var/data/qafilah` on the private mounted disk, outside the repository |
| `WASL_ADMIN_CODE` | A long, random setup secret of at least 12 characters. Remove it after claiming the administrator account. |
| `WASL_MASTER_KEY` | Optional stable encryption key of 64 random hexadecimal characters. Otherwise the server creates `integration.key` inside its data directory. |
| `TRUST_PROXY` | Leave unset unless the trusted proxy replaces `X-Real-IP` and blocks direct access. Only then use `1`. |

4. Deploy and open `https://qafilah.example.com/api/status` on your own domain. Look for `"app":"qafilah"` and `"ok":true`. Open the site, claim [administrator access](#administrator-access) and configure the providers on that deployment.
5. Keep the data directory private. Local data defaults to `~/.team-wasl/qafilah`. Back up the stopped database and protect the corresponding encryption key separately. Reuse the same key on restart and restore.

For a private environment file, run `node --env-file=../private-qafilah.env server/local.mjs` from this repository with that file outside it. The standard start command reads the process environment.

</details>

## Connect WhatsApp Business

### 1. Set up Meta

1. Open the [Meta App Dashboard](https://developers.facebook.com/apps/). Create or select a business app, add the **WhatsApp** use case and associate your business portfolio. See the [Cloud API quickstart](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started).
2. Open **WhatsApp → API Setup**, or **Use cases → WhatsApp → Customize → API Setup**. Choose the test number and add a test recipient you control. Complete Meta’s verification on that phone. Send the sample message from Meta to verify the test recipient.
3. Use a separate Meta app and number for each project for the simplest routing. Each service expects its own webhook. For production, register your sending number, complete Meta’s required business setup and assign the app and WhatsApp Business Account to an authorized system user. Grant `whatsapp_business_messaging` for sending and `whatsapp_business_management` for account management as needed. Replace the temporary token before it expires.

### 2. Enter the connection details

In the **hosted** Qafilah app, select **your name → Manage integrations → WhatsApp Business**. These fields also have private server environment equivalents.

| Field in Qafilah | Where to get it | Environment name |
| --- | --- | --- |
| Phone number ID | Copy the numeric **Phone number ID** from API Setup. The WhatsApp Business Account ID is a different value. | `WA_PHONE_NUMBER_ID` |
| Business number with country code | The actual sending phone number, digits only, including country code. This enables the direct chat link. | `WA_BUSINESS_NUMBER` |
| Graph API version (vXX.0) | Use the supported version in the Meta API Setup sample URL, including the leading `v`. | `META_GRAPH_VERSION` |
| Access token | Temporary API Setup token for testing or the authorized system user’s token for the deployed number | `WA_ACCESS_TOKEN` |
| Meta app secret | **App settings → Basic → App secret → Show** for this Meta app | `WA_APP_SECRET` |
| Webhook verification token | Create a random private string yourself. Paste the exact same value in Meta during verification. | `WA_VERIFY_TOKEN` |
| Approved alert template · optional | Approved template name with one positional text variable `{{1}}` in the body | `WA_TEMPLATE` |
| Template language code | The exact approved translation code. The default is `en_US`. | `WA_TEMPLATE_LANG` |

Select **Save settings**. Reopen **WhatsApp Business → Check number**. This tests the number ID and access token. Verify incoming and outgoing messages separately below.

### 3. Connect the webhook

1. Copy the callback displayed in the app. It should have this form with your real domain.

~~~text
https://qafilah.example.com/api/whatsapp
~~~

2. In Meta, open the WhatsApp use case’s **Configuration → Webhooks**. Enter that callback and the matching **Webhook verification token**. Choose **Verify and save**.
3. Select the **WhatsApp Business Account** object, subscribe to the **messages** field and confirm the app is [subscribed to the correct account](https://www.postman.com/meta/whatsapp-business-platform/request/c1ai24q/subscribe-to-your-waba). See [Meta’s webhook guide](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/overview).
4. The same route receives the verification GET and signed message POST. Allow both methods through the HTTPS proxy. Preserve the original request body and `X-Hub-Signature-256` header. The app secret verifies incoming signatures.

### 4. Link a phone and test

1. Sign in, select your name and choose **Link WhatsApp**. Send the generated `LINK` message, including the code, from your own WhatsApp to the configured business number. During testing, use a verified test recipient.
2. Enter the six digits from the reply in the app within ten minutes. Choose **Allow WhatsApp notifications**. Send `STOP` or turn off notifications in your account to pause alerts.
3. For users who have opted in to alerts, configure an approved template and language for messages outside the 24 hours after their last message. A queue entry marked `accepted` means Meta received the request. Check the phone to confirm delivery.

## Sell through WhatsApp

A seller can start directly in chat once Meta and OpenAI are configured. Website account linking is useful for connecting an existing seller identity and receiving notifications. Try the following sequence with a verified test phone and a public pickup location the seller has approved.

1. Send a voice note saying “I have 15 boxes of Khalas dates at 25 dirhams a box in Mezaira’a.” Look for a private draft with a review link, summary and Arabic readback when speech is available.
2. Reply “Make that 12 boxes” or «خلّ الكمية ١٢ علبة». Check that the quantity changes to 12 and the unit price stays at AED 25. To attach a photo to the first product, send a JPEG under 500 KB before publishing.
3. Attach the precise pickup location in WhatsApp. The seller must approve a pin inside the service area. A place name alone cannot authorize that pin.
4. Reply `Publish` or «انشر» only if the seller agrees to make the WhatsApp number and pickup pin public. Use `Cancel` to discard a draft. The private review link expires after 24 hours. Never share it publicly.
5. Open the route map in another browser on the same deployment and check that the offer appears. Send `NOTIFY` to opt into order updates. Have a visitor reserve a unit and check stock. A reservation holds inventory for 15 minutes.
6. After payment and handoff, reply `PAID 1a2b3c4d` using the eight characters from the order reference. Use `CANCEL 1a2b3c4d` to release a pending hold. Send `STOP` to pause alerts. A confirmed sale records the receipt. The app does not process payments.

For a repeat purchase, open the grower’s QR story on a second phone and check today’s available offers. Use a stable public URL for printed labels. See the [WhatsApp seller guide](docs/whatsapp-review.md) for Arabic commands and review rules.

<details>
<summary><strong>API reference and request limits</strong></summary>

The browser calls the Node server on the same origin. Sign in to use account features. Only the administrator can manage integrations. Provider tokens stay on the server.

| Routes | Purpose |
| --- | --- |
| `/api/status` | Public health check |
| `/api/account` · `/api/state` | Account sessions and saved work |
| `/api/settings` · `/api/link` | Administrator integrations and personal WhatsApp linking |
| `/api/whatsapp` | Meta verification and signed incoming events |
| `/api/analyze` · `/api/photo` · `/api/image` | Offer analysis, photo suggestions and product images |
| `/api/market` · `/api/batches` · `/api/demand` | Listings, reservations, receipts, batch requests and demand estimates |
| `/api/voice-draft` · `/api/stories` · `/api/my-story` | Private reviews and grower stories |

The local map assets are bundled. Daily limits default to 25 web AI requests per user (`USER_AI_LIMIT`), 200 overall (`TOTAL_AI_LIMIT`), 40 WhatsApp turns per number (`WA_DAILY_LIMIT`) and 250 overall (`WA_TOTAL_LIMIT`). Set usage limits and provider budgets before opening registration.

</details>

## Verify the installation

Run these checks from the project folder.

~~~sh
npm run check:media
npm test
node proof/check.mjs
~~~

The media check compares the bundled files with `server/assets.json`. The tests use temporary storage and simulated provider responses. To verify live connections, run the provider checks in **Manage integrations** and confirm that a message reaches the linked phone.

## Troubleshooting

<details>
<summary><strong>Common issues and solutions</strong></summary>

| Symptom | Check |
| --- | --- |
| Only guest mode appears | Run `npm start`, then open the server address. Opening an HTML file or a static preview provides the demo. |
| No **Manage integrations** | Use the administrator account on this installation. Only the first administrator can claim setup. |
| AI test fails | Check the API project, billing, spending limits and model access. Save any corrected fields and retry. Test speech and images separately. |
| Microphone is blocked | Open localhost or HTTPS, grant microphone permission, then try the recording again. |
| Webhook verification fails | Check the exact public origin, callback path, HTTPS certificate and matching verification token. |
| Number check passes but no reply arrives | Check the test recipient, app secret, token expiry, subscription to `messages` and the selected number’s WhatsApp Business Account. |
| Alerts stay queued | Check consent, approved template and language, the customer service window and the message queue in the app. |
| Settings vanish after redeployment | Reattach the same persistent data directory and restore the matching encryption key. |
| Video appears stale or missing | Use the direct MP4 link, confirm `public/pilot/media/demo.mp4` exists and run `npm run check:media`. |

</details>

[More setup and maintenance details](docs/setup.md) · [Back to the film](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/guide.html)
