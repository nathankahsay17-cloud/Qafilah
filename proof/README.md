# Can a festival visitor find the same family again?

A family selling Khalas dates in Liwa can put a grower link on a box. A visitor can reopen the story after the festival, see current stock and request another pickup. The sales ledger separates a hold from a pickup the seller marks paid.

## Try the seller review

Open `public/pilot/index.html` in the downloaded project. Select **Vendor studio → Hear the 15-box offer → Say “Make that 12 boxes” → Say “Publish”**. The browser returns to the route market with 12 boxes available at AED 25 each.

| Review the draft | Correct the quantity | Publish the offer |
| --- | --- | --- |
| ![Bilingual readback of 15 boxes](draft.png) | ![Readback corrected to 12 boxes](review.png) | ![The published browser offer has 12 boxes at AED 25 each](listing.png) |

These are screenshots of the guest demo at a mobile viewport. It uses a recorded example and stores the offer in the same browser. In **Community pilots**, choose **Open grower story** to try the example label destination.

## What if the visitor has already left Liwa?

Open **Community pilots → Open grower story → Ask about delivery**. Select Dubai and two boxes of dates. The visitor can ask the grower whether delivery is possible, what it would cost and when it would arrive. No home address is needed. The sample previews the text without a contact.

| English request | Arabic request |
| --- | --- |
| ![Delivery enquiry for Dubai in English](qr-en.png) | ![Delivery enquiry for Dubai in Arabic](qr-ar.png) |

The screenshots use a sample shop on an isolated local server. With a shared offer, [Qafilah](../public/pilot/delivery.js) checks the public listing before preparing a message addressed to the grower. The visitor chooses whether to send it in WhatsApp. An enquiry leaves stock and income unchanged. Price and delivery arrangements remain with the family. This feature does not book a courier, track a delivered order or collect a payment.

The replay below checks both message languages, the seller number, item price, insufficient stock and the sample preview. A separate browser check with two boxes at AED 25 showed an AED 50 subtotal, unchanged stock of 12 and zero receipts. After the seller set stock to zero, another preview attempt was blocked. No message was sent.

## What counts as a return sale?

The [automated replay](check.mjs) runs the actual Node server and SQLite database in an isolated temporary folder. It creates a sample seller, parses an Arabic text offer with the built-in catalogue, sets the reviewed quantity to 12 and publishes a sample story with captions. A separate guest client places the orders below.

| Step | Boxes available | Confirmed pickups | Total AED | Repeat AED via grower link |
| --- | ---: | ---: | ---: | ---: |
| Publish the reviewed offer | 12 | 0 | 0 | 0 |
| Preview delivery for two boxes | 12 | 0 | 0 | 0 |
| Hold one box | 11 | 0 | 0 | 0 |
| Cancel that hold | 12 | 0 | 0 | 0 |
| Submit a fresh order twice with the same reference | 11 | 0 | 0 | 0 |
| Seller confirms the first pickup | 11 | 1 | 25 | 0 |
| Return through the grower link and hold one more box | 10 | 1 | 25 | 0 |
| Seller confirms the second pickup | 10 | 2 | 50 | 25 |
| Retry confirmation and attempt to order 11 boxes | 10 | 2 | 50 | 25 |

The repeat AED 25 is included in the AED 50 total. Only 10 boxes remain, so the last 11-box request fails. The test checks the current stock through the grower page at each step. It also checks that publication without consent fails and that a withdrawn story is unavailable while the sales history remains intact.

## Run the check

From the Qafilah repository root with Node.js 24, run the following command. It uses a temporary local port and removes its test database when it finishes. No keys or existing seller accounts are required.

```sh
node proof/check.mjs
```

The server prints port 0 during setup because the operating system chooses a free port. The check connects automatically. It prints the stock and totals for every step. A failed check exits with an error.

## What the result means

All transactions are simulated. The AED values show seller-confirmed records. No money changed hands. A return is attributed to the same anonymous buyer identifier after an earlier paid pickup from the same seller. Clearing browser data or switching devices can break that link. The identifier cannot establish who the visitor is.

The test opens the grower endpoint and submits the link identifier directly. It does not test a physical camera scan, a live WhatsApp conversation, external speech recognition or real customer retention. Those require a separate demonstration with consent. A useful field measure is how many buyers complete a second pickup after the festival, with cancellations excluded.

[Version tested](https://github.com/nathankahsay17-cloud/Qafilah/tree/950121ccdbcce0da46b03a644577269bd69e1634) · [Order handling](../server/market.mjs) · [Grower stories](../server/stories.mjs)
