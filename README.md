# Qafilah · قافلة

**Team Wasl · Tatweer Community · Al Dhafra**

A grower in Liwa can turn an Arabic voice note into an offer that visitors can find on a map. Qafilah lets the seller correct the quantity, choose a pickup point and approve what goes public. The QR label on the box helps customers find the same grower again.

### [▶ Watch the full walkthrough · 4:30](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/guide.html)

<a href="https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/guide.html"><img src="qafilah-play.png" width="100%" alt="Play the full Qafilah walkthrough with chapters and captions (4:30)"></a>

**[Try the demo in English](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/index.html?lang=en)** · **[جرّب النسخة العربية](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/index.html?lang=ar)** · [شاهد الشرح بالعربية](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/guide.html?lang=ar) · [Download the MP4](public/pilot/media/demo.mp4?raw=true)

[0:54 AI listing and photo](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/guide.html?chapter=4) · [1:41 WhatsApp pickup pin](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/guide.html?chapter=6) · [2:02 Route map](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/guide.html?chapter=7) · [2:41 Shared stock](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/guide.html?chapter=9) · [3:31 The grower’s story](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/guide.html?chapter=12) · [4:07 Scan and reorder](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/guide.html?chapter=13)

The film shows the working interface with sample offers, simulated AI results and a demonstration sale. The WhatsApp conversation is illustrated. The demo links above open a static copy of the `main` branch. For accounts and private integrations, run the server below.

**[Start](#run-locally) · [Market walkthrough](#try-the-market) · [OpenAI](#connect-openai) · [Hosting](#host-the-server) · [WhatsApp](#connect-whatsapp-business) · [Seller commands](#sell-through-whatsapp) · [Troubleshooting](#troubleshooting)**

## Run locally

1. Download the repository with **Code → Download ZIP**, then extract it. Install [Node.js 24](https://nodejs.org/en/download) on macOS, Windows or Linux.
2. Open Terminal or PowerShell in the folder containing `package.json` and run the following command. All dependencies and demonstration media are included.

~~~sh
npm start
~~~

3. Open **[http://127.0.0.1:4174/pilot/index.html](http://127.0.0.1:4174/pilot/index.html)** and keep the terminal open. Select **العربية** or **English** to switch languages. Press **Ctrl+C** in the terminal to stop the server.

You can also use `node server/local.mjs`. For a guest preview, open `public/pilot/index.html` directly. To watch offline, open `public/pilot/guide.html` in your browser. If the online player shows an older copy, use the MP4 link above or download the repository.

| What you want to try | What you need |
| --- | --- |
| Try sample voice notes, the map, a browser listing or a QR story | Guest preview |
| Publish to the shared market, manage stock and record paid pickups | Node server and a seller account. Visitors can reserve without signing in. |
| Suggest bilingual product details from speech, text or a photo | Signed-in account and a configured OpenAI project |
| Open a prefilled WhatsApp order | A listing with a valid contact. The buyer reviews the message and taps Send. |
| Receive offers directly on WhatsApp and send automatic replies | Public HTTPS server, WhatsApp Business connection and OpenAI |

## Create an account

1. On the running server, select **Sign in → Create an account**. Enter your display name, a username of 3–32 letters, numbers, dots, underscores or hyphens, and a password of at least 10 characters.
2. Save the one-time recovery code privately and select **I saved my code**. If needed, use **Forgot your password?** with your username and recovery code.
3. Sign in on another device using the same server to access saved work. Ghayth and Qafilah keep separate accounts. A guest preview keeps local changes in that browser.

### Administrator access

The server owner does this once per installation. Other users can use the configured service without entering any keys.

1. Sign in, select your name and expand **Administrator setup**.
2. For a local installation, copy the private administrator setup code for **Qafilah** from the running terminal. It changes on restart until claimed. On a hosted installation, use your private `WASL_ADMIN_CODE`.
3. Enter it and select **Unlock settings**. Open your name → **Manage integrations**. Only one account can claim this role. If you are using the combined launcher, use the code for the correct project.

## Connect OpenAI

1. Open [OpenAI API keys](https://platform.openai.com/api-keys), choose a project with API access and [billing](https://platform.openai.com/settings/organization/billing/overview), then create a private project key. A ChatGPT subscription and API billing are separate.
2. In **Qafilah → your name → Manage integrations**, paste the key in **OpenAI API key**. Scroll down and select **Save settings**. The application stores the key encrypted on this server.
3. Reopen **Manage integrations → Test AI**. This makes one structured text request. Provider tests and real analyses can incur charges. Use **Test voice** separately to transcribe the sample recording.
4. Go to **Vendor studio → Offer or transcript**. Enter “I have 12 boxes of Khalas dates at 25 dirhams each in Mezaira’a.” Select **Analyze with AI**. Verify both names, the quantity, AED price per box and the suggested pickup location.
5. Use **Record voice for AI** or **Upload voice note** and select **Analyze recording with AI**. For a product picture, use **Add a photo → Analyze photo with AI**. Review the suggestions before choosing **Use suggested names and description**. The seller supplies the picture. AI proposes the listing text.
6. Confirm stock, public contact and pin before selecting **Shared market listing → Publish listing**. Check the result from a second browser on the same server.

### Models and keys

Configure fields under **Model overrides** only if needed. These are the defaults in the code. Check [available models](https://developers.openai.com/api/docs/models) and use compatible models enabled for your project.

| Field | Private environment variable | Default or purpose |
| --- | --- | --- |
| OpenAI API key | `OPENAI_API_KEY` | Project key for server requests |
| Text and vision model | `OPENAI_DRAFT_MODEL` | `gpt-6-luna` for Responses API structured output and vision |
| Transcription model | `OPENAI_TRANSCRIPTION_MODEL` | `gpt-transcribe` for audio input |
| Speech model | `OPENAI_SPEECH_MODEL` | `gpt-4o-mini-tts` for spoken Arabic replies |
| Voice | `OPENAI_SPEECH_VOICE` | `coral` |

The speech integration uses `/v1/audio/speech`. OpenAI lists 6 January 2027 as the shutdown date for the default speech model. Check [deprecations](https://developers.openai.com/api/docs/deprecations) before deployment. A replacement using a different endpoint requires an adapter change. Text replies can still arrive if audio generation fails.

For provider credentials, choose the administrator form or the host’s private environment. In-app settings take priority. Leave a secret field blank to keep it, or enter a new value and save to rotate it. **Disconnect** clears that integration and masks its environment values until you save new settings. Enter credentials separately on each server.

Only submit material you have permission to share. Analysis sends selected text, recordings and files to the configured provider. Keep API keys, access tokens, personal contacts, recovery codes, databases and all private configuration out of GitHub, screenshots and browser scripts.

## Try the market

**Guest** — explore the map, play an offer in Vendor studio, correct it and publish a browser demo. Follow a QR story and try the kitchen batch without provider credentials.

**Seller** — sign in, prepare a listing and review the quantity, unit price, contact and pickup point. Add a real product photo to the first item. Adjust brightness or the plain background. Configured AI can suggest product names and bilingual descriptions for your approval. Select **Shared market listing** to reach other visitors on this server.

**Visitor** — hold an available item for 15 minutes, then open the prepared WhatsApp message. Review it before sending. Seller confirmation after payment and pickup is what counts toward receipts.

**Sales ledger** — edit available units, pause an offer, cancel a hold or confirm payment. The weekly demand estimate uses paid quantities on at least three different days within 28 days. Sample sales are separate from actual receipts.

[WhatsApp voice selling](docs/whatsapp-review.md) · [Audio credits](docs/audio.md) · [Map sources and licences](public/pilot/map/ATTRIBUTION.md)

## Try the autofill

Paste either offer into **Offer or transcript**.

> My stall is Oasis Farm. I have 12 boxes of Khalas dates for AED 25 each. Pickup in Mezaira’a.

> اسم المتجر: بيت التمر، عندي ١٢ علبة تمر خلاص بسعر ٢٥ درهم. الاستلام في مزيرعة.

1. Select **Build listing draft** or **Use local catalogue** to try a familiar product without an AI request. **Simulate vendor voice note** uses a prerecorded sample with a matching transcript.
2. With a configured server, select **Analyze with AI** for a typed offer. You can also record or upload a voice note up to 12 MB. Preview the selected recording before sending it. Changing the text removes the selected recording.
3. Check both product names, quantity, selling unit, unit price, stall name and pickup location. A recognised landmark suggests a map pin. Use **Choose pin on map** to check or change it. A precise pin in the original offer takes priority over the landmark.
4. Remove the price and run the example again. Select a highlighted field to jump to it. Enter a price or choose the optional catalogue suggestion. Missing prices stay blank until the seller chooses one.
5. Select **Publish listing** after checking the details. Browser demo listings stay in the current browser. A prepared WhatsApp message still needs the buyer to send it.

## Try the pilot

1. Open **Route market** and move the **Trip preview** slider along the 28.3 km reference route between Mezaira’a and Tel Moreeb. Switch to **Stops ahead** to discover available pickup locations along the route.
2. Open **Vendor studio** and choose **Hear the 15-box offer**. Listen to the Arabic readback, select **Say “Make that 12 boxes”**, review the corrected quantity and select **Say “Publish”**. The example shows 12 boxes of Khalas dates at AED 25 each.
3. Open **Community pilots** and select **Reserve the sixth portion**. The regag batch reaches its minimum reservation threshold. Select **Confirm this batch** to demonstrate the cook's approval before preparation.
4. Open **The grower’s story** to hear an illustrative Arabic recording with English captions. Explore the QR label, current stock and reorder flow, or print the label for a date box.
5. Return to **Route market**, select a stall and prepare a pre-order. In **Sales ledger**, switch to **Demo orders** and confirm the pickup and payment. The receipt records household income only after seller confirmation. Export the receipts to CSV.

## Host the server

For automatic WhatsApp messaging, the server must be reachable over public HTTPS. GitHub stores the project and the static preview runs in the browser. Use a Node web service for the full app.

1. Connect the **Qafilah** repository to a host that supports Node.js 24, a persistent writable disk and an always-on process. Use the repository root, the directory with `package.json`. No build step is required. Set the start command to `npm start`.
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

For a private environment file, run `node --env-file=../private-qafilah.env server/local.mjs` from this repository with that file outside it. The standard start command reads the process environment. The two-app launcher is for local use and uses the administrator forms for integrations.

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

1. In a signed-in account select **your name → Link WhatsApp**. Send the generated `LINK` message, including the code, from your own WhatsApp to the configured business number. During testing, use a verified test recipient.
2. Enter the six-digit reply back in the account within ten minutes. Choose **Allow WhatsApp notifications**. Send `STOP` or turn off notifications in your account to pause alerts.
3. For opted-in alerts outside the 24-hour customer service window, configure an approved template and matching language above. Check the receiving phone. A queue entry marked `accepted` means Meta accepted the request. Delivery still requires a device check.

## Sell through WhatsApp

A seller can start directly in chat once Meta and OpenAI are configured. Website account linking is useful for connecting an existing seller identity and receiving notifications. Try the following sequence with a verified test phone and a public pickup location the seller has approved.

1. Send a voice note saying “I have 15 boxes of Khalas dates at 25 dirhams a box in Mezaira’a.” Look for a private draft with a review link, summary and Arabic readback when speech is available.
2. Reply “Make that 12 boxes” or «خلّ الكمية ١٢ علبة». Check that the quantity changes to 12 and the unit price stays at AED 25. To attach a photo to the first product, send a JPEG under 500 KB before publishing.
3. Attach the precise pickup location in WhatsApp. The seller must approve a pin inside the service area. A place name alone cannot authorize that pin.
4. Reply `Publish` or «انشر» only if the seller agrees to make the WhatsApp number and pickup pin public. Use `Cancel` to discard a draft. The private review link expires after 24 hours. Never share it publicly.
5. Open the route map in another browser on the same deployment and check that the offer appears. Send `NOTIFY` to opt into order updates. Have a visitor reserve a unit and check stock. A reservation holds inventory for 15 minutes.
6. After payment and handoff, reply `PAID 1a2b3c4d` using the eight-character reference from the actual order. Use `CANCEL 1a2b3c4d` to release a pending hold. Send `STOP` to pause alerts. A confirmed sale records the receipt. The app does not process payments.

For a repeat purchase, open the grower’s QR story on a second phone and check today’s available offers. Use a stable public URL for printed labels. See the [WhatsApp seller guide](docs/whatsapp-review.md) for Arabic commands and review rules.

## API reference

The browser calls the Node server on the same origin. Account and administrator actions require the appropriate signed-in session. Keep provider tokens on the server.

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

## Verify the installation

In the project root, run both commands.

~~~sh
npm run check:media
npm test
~~~

Media verification checks the shipped files against `server/assets.json`. The automated tests use temporary storage and simulated provider responses. Confirm live OpenAI usage with the in-app tests and WhatsApp delivery on a phone.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Only guest mode appears | Run `npm start`, then open the server address. Opening an HTML file or a static preview provides the demo. |
| No **Manage integrations** | Use the administrator account on this installation. Only the first administrator can claim setup. |
| AI test fails | Check the API project, billing, spending limits and model access. Save any corrected fields and retry. Test speech and images separately. |
| Microphone is blocked | Open localhost or HTTPS, grant microphone permission, then try the recording again. |
| Webhook verification fails | Check the exact public origin, callback path, HTTPS certificate and matching verification token. |
| Number check passes but no reply arrives | Check the test recipient, app secret, token expiry, subscription to `messages` and the selected number’s WhatsApp Business Account. |
| Alerts stay queued | Check consent, approved template and language, the customer service window and the in-app message queue. |
| Settings vanish after redeployment | Reattach the same persistent data directory and restore the matching encryption key. |
| Video appears stale or missing | Use the direct MP4 link, confirm `public/pilot/media/demo.mp4` exists and run `npm run check:media`. |

[More setup and maintenance details](docs/setup.md) · [Back to the film](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/guide.html)
