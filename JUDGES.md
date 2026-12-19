# Qafilah · From a voice note to a return visit

**Team Wasl · Community · Al Dhafra**

[Try Vendor studio](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/index.html?lang=en#studio) · [Watch the walkthrough](https://youtu.be/Sgws6jE65N0) · [See the phone screens](proof/README.md) · [Setup](README.md#run-locally)

A grower along the Liwa festival route can offer dates without running a separate online shop. The family approves what visitors see, and a label on the box lets a buyer find the same grower after returning home.

## Try the seller and visitor journey

Open Vendor studio above or open `public/pilot/index.html` in the extracted repository and choose **Vendor studio**. The guest example needs no account or API key.

1. Select **Hear the offer for 15 boxes**, then **Say “Make that 12 boxes”**. Check that the price remains AED 25 per box. Keep **Demo in this browser** selected and choose **Say “Publish”**.
2. On the route map, tap the **2** near Mezaira’a. The family stall has **12** boxes. The neighbouring Oasis stall has **15**. Both sell Khalas dates at AED 25.
3. Open **Community pilots → Open grower story** to visit the sample QR destination. Select **Ask about delivery**, choose Dubai and enter two boxes. The enquiry shows **AED 50 before delivery**. Previewing it leaves stock and income unchanged.

## What Team Wasl built

```mermaid
flowchart TD
    A["Sample offer or configured voice input"] --> B["Bilingual draft with quantity and price"]
    B --> C["Seller reviews offer and pickup point"]
    C --> D["Browser demo on this device"]
    C --> E["Shared listing on the server"]
    E --> F["Visitor reserves stock for 15 minutes"]
    F --> G["Cancelled or expired holds restore stock"]
    F --> H["Seller confirms paid pickup"]
    H --> I["Ledger records the sale once"]
    E --> J["Grower QR shows story and current offers"]
    J --> K["Delivery enquiry leaves stock unchanged"]
```

[Spoken review](public/pilot/voice.js) lets the seller correct the offer before publication. The [route map](public/pilot/app.js) groups overlapping pins while preserving each family's stock. A [grower link](server/stories.mjs) connects the story to current offers. The [delivery preview](public/pilot/delivery.js) checks quantity and prepares a message.

The [market server](server/market.mjs) stores listing quantity and unit price in fils. Orders reference a listing and carry a quantity and status. A pending hold reduces availability. Only a paid pickup adds income. A return through the grower link can be attributed to a previous buyer at that seller.

## Verify the shared market

Run the following commands in the repository root using Node.js 24. The [first check](proof/check.mjs) starts an isolated server with a temporary SQLite database and sample seller and buyer sessions. It blocks outbound requests.

```sh
node proof/check.mjs
npm test
npm run check:media
```

| Automated replay | Available boxes | Confirmed income |
| --- | ---: | ---: |
| Publish the corrected offer, then preview delivery | 12 | AED 0 |
| Reserve one box | 11 | AED 0 |
| Cancel the hold | 12 | AED 0 |
| Confirm the first paid pickup | 11 | AED 25 |
| Confirm one return pickup through the grower link | 10 | AED 50 |
| Retry confirmation and attempt to reserve 11 boxes | 10 | AED 50 |

The AED 50 includes AED 25 attributed to the return purchase. The replay uses simulated pickups. No money changed hands. [Full sequence and screenshots](proof/README.md)

## User feedback and limits

Professors and students wanted to check the quantity and who could see the offer. They also found overlapping pins. The review step, visibility choice and grouped map address those issues. [Earlier and current screens](usability/README.md)

The guest buttons use a recorded example and scripted corrections. Guest publication stays in the current browser. For shared listings and orders, run `npm start`, open [local Qafilah](http://127.0.0.1:4174/pilot/index.html) and create a seller account. Live AI and WhatsApp Business need [provider setup](docs/setup.md). The walkthrough illustrates WhatsApp. The app leaves payment and delivery arrangements to the family.
