# Setup and operation

## First run

Use Node.js 24, or another release from 22.13 onwards that includes SQLite. On macOS, Windows or Linux, open the folder containing `package.json` and start the server.

~~~sh
node server/local.mjs
~~~

The repository includes the walkthrough, English and Arabic captions, map tiles and sample media. Run `npm run check:media` to verify the files against `server/assets.json`.

Open [http://127.0.0.1:4174/pilot/index.html](http://127.0.0.1:4174/pilot/index.html) and leave the terminal running. The guest demo also works from a local file or a static site. Accounts and API requests require the Node server to serve the app.

## Accounts and administrator access

1. Choose **Sign in → Create an account**. Enter your display name, username and password. Use at least 10 password characters. Usernames take 3 to 32 letters, numbers, periods, underscores or hyphens.
2. Store the recovery code in a password manager. **Forgot your password?** accepts the username, recovery code and a new password. Resetting revokes existing sessions and issues another recovery code.
3. The server owner signs in and opens their name → **Administrator setup**. Copy the private setup code for this app from the local terminal. A locally generated code changes on restart until an administrator has claimed the installation. Only one account can claim the role.
4. Open **Manage integrations**, paste your **OpenAI API key** in the password field, save and select **Test AI**. A new value replaces the existing secret. An empty entry leaves a saved value unchanged. **Disconnect** clears the selected settings and masks any values supplied through environment variables. To reconnect, save new values in the app. The tests contact providers and can incur fees. A successful AI check exercises one structured text request. Verify voice and image features separately.
5. Each user can create a separate account or stay in guest mode. On a shared device, select **Sign out** after use.

## Hosting

Run one persistent Node process for the app. Set the following values in the host’s private environment, then start the server with the same command.

| Setting | Purpose |
| --- | --- |
| HOST | Set to 0.0.0.0 behind a trusted HTTPS reverse proxy. Keep the internal port private. |
| PORT | Use the port assigned by the host. |
| PUBLIC_ORIGIN | The exact public HTTPS origin, without a path or trailing slash. Forward requests for the whole website, including /api. |
| WASL_DATA | A private writable directory on a persistent disk. Keep it outside the repository and web root. |
| WASL_ADMIN_CODE | Use a long, random setup code of at least 12 characters. Remove it after claiming administrator access. |
| WASL_MASTER_KEY | Optional separate encryption key of 64 random hexadecimal characters. Keep it stable and back it up securely. Without it the server creates a private integration.key beside the database. |
| TRUST_PROXY | Leave off unless a trusted proxy always replaces X-Real-IP and direct access is blocked. Set to 1 only in that deployment. |

Open `/api/status` on the public origin and check the app name and `ok` flag. The server uses secure cookies on a public origin. Keep the public address stable so WhatsApp callbacks and printed QR labels continue to work.

By default local account and project databases live under **~/.team-wasl/qafilah**. Passwords are hashed with scrypt. Sessions expire after 14 days. Integration secrets and pending webhook payloads are encrypted. SQLite stores account records, seller contacts, listings and orders. Restrict filesystem access, encrypt the disk and keep secrets separate from backups. Stop the service before copying the complete data folder. Restore with the same encryption key.

The server allows 25 AI requests per account per day and 200 across the service. For WhatsApp, the daily limits are 40 incoming turns per number and 250 in total. Use `USER_AI_LIMIT`, `TOTAL_AI_LIMIT`, `WA_DAILY_LIMIT` and `WA_TOTAL_LIMIT` to adjust them. Check the provider budget before opening registration.

## Connect WhatsApp Business

1. Set up a separate Meta business test number for this app. Use a persistent public HTTPS deployment. Configure your test recipient in Meta during development.
2. Under **Manage integrations → WhatsApp Business**, enter your phone number ID, the business phone number in digits with country code, active Graph API version, access token, app secret and a private verification token of your choosing. Save. The phone number ID differs from the phone number.
3. In Meta, subscribe to the **messages** field using the displayed callback ending in **/api/whatsapp** and the matching verification token. Ensure the app is subscribed to the WhatsApp Business account. Check the number in the app and send an actual test message. A successful number check verifies the ID and token only.
4. To link a personal phone, open your account → **Link WhatsApp**. Send the generated LINK message to the business from that phone. Enter the six digits from the reply in the app within ten minutes. Choose **Allow WhatsApp notifications**. Reply STOP or use the account settings to pause notifications.
5. For notifications outside the customer service window, configure an approved template name with one body text variable and the matching language code. If the template is missing, the event stays in the queue. Accepted means Meta acknowledged the request. Confirm delivery on the receiving phone.
6. Check message delivery and Arabic pronunciation on a phone. The automated tests simulate provider responses.

Defaults are gpt-6-luna for structured extraction, gpt-transcribe for speech input and gpt-4o-mini-tts with coral for spoken replies. Select models supported by your OpenAI project in **Model overrides**. You may also set OPENAI_API_KEY, OPENAI_DRAFT_MODEL, OPENAI_TRANSCRIPTION_MODEL, OPENAI_SPEECH_MODEL and OPENAI_SPEECH_VOICE privately on the server. Settings saved in the app take priority. Audio, text and images sent for analysis leave the device. Use consented examples and redact personal information. Never paste provider secrets into a public repository or browser source.

## Verification

Run the following command from the repository root.

~~~sh
npm test
~~~

The tests run against temporary databases without live API keys. For mobile testing, check both Arabic and English on the devices people will use.

## Seller and buyer check

Open the same deployed origin in two browsers. Register a seller in the first. Create one listing with quantity one, select **Shared market listing**, confirm a public pickup pin and use a business number you control. The first product may include a photo. In the second browser reserve that item, then refresh the first. No other buyer should be able to hold the last unit. Cancel the hold from the seller ledger and confirm that stock returns. Mark a pickup paid only after payment and handoff.

A seller can publish via a business chat without creating a browser account. A verified phone link brings that number's listings created in WhatsApp into the matching account. For automated order notifications a web listing's number must match the linked phone, and notifications must be enabled. A prepared WhatsApp buyer message still needs the visitor to send it. This app contains no payment gateway.

**Existing seller accounts**

Back up the database before migrating. Older listings created with a browser token need ownership verification before a seller can claim them. Set `QAFILAH_DB` to the path of a compatible private database. Keep it outside the public web folder.

See [WhatsApp seller guide](whatsapp-review.md) for seller commands and [audio notes](audio.md) for the demonstration material.
