# Can a festival visitor find the same family again?

A grower in Liwa can add a QR label to a box of Khalas dates. A customer who scans it later can hear the grower’s story, check what is available and ask about another order.

## Try the seller review

Open `public/pilot/index.html` in the downloaded project. Select **Vendor studio → Hear the offer for 15 boxes → Say “Make that 12 boxes” → Say “Publish”**. The browser returns to the route market with 12 boxes available at AED 25 each.

| Review the draft | Correct the quantity | Publish the offer |
| --- | --- | --- |
| ![Bilingual readback of 15 boxes](draft.png) | ![Readback corrected to 12 boxes](review.png) | ![The published browser offer has 12 boxes at AED 25 each](listing.png) |

The screenshots show the guest demo on a mobile screen. It uses a recorded example and saves the offer in the same browser. Select **Community pilots → Open grower story** to see the sample label destination.

## What if the visitor has already left Liwa?

Open **Community pilots → Open grower story → Ask about delivery**. Select Dubai and two boxes of dates. The visitor can ask the grower whether delivery is possible, what it would cost and when it would arrive. No home address is needed. The sample previews the text without a contact.

| English request | Arabic request |
| --- | --- |
| ![Delivery enquiry for Dubai in English](qr-en.png) | ![Delivery enquiry for Dubai in Arabic](qr-ar.png) |

These delivery examples use a sample shop on a local server. For a shared offer, [Qafilah](../public/pilot/delivery.js) checks availability before preparing a message to the grower. The visitor decides whether to send it. The family sets the price and arranges delivery. Previewing a message does not reserve stock, collect payment or book a courier.

The test checks both languages, the seller number, the price and the stock limit. In a separate browser check, two boxes at AED 25 produced an AED 50 subtotal. Stock stayed at 12 boxes and receipts stayed at zero. When the seller reduced stock to zero, the app blocked a second preview. No message was sent.

## What counts as a return sale?

The [automated replay](check.mjs) runs the actual Node server and SQLite database in an isolated temporary folder. It creates a sample seller, parses an Arabic text offer using the local catalogue, sets the reviewed quantity to 12 and publishes a sample story with captions. A separate guest client places the orders below.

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

The repeat AED 25 is included in the AED 50 total. Only 10 boxes remain, so the request for 11 fails. The test checks the current stock through the grower page at each step. It also checks that publication without consent fails and that a withdrawn story is unavailable while the sales history remains intact.

## Run the check

From the Qafilah repository root with Node.js 24, run the following command. It runs on a temporary local port and removes its test database when it finishes. No keys or existing seller accounts are required.

```sh
node proof/check.mjs
```

The operating system assigns a temporary port. The script connects automatically, prints the stock and receipt totals after each step and exits with an error if a check fails.

## What the result means

All transactions are simulated. The totals count pickups that the seller marked as paid. No money changed hands. The ledger counts a repeat purchase when the same anonymous buyer ID appears on a second paid pickup from that seller. Clearing browser data or switching devices can break that link. The identifier cannot establish who the visitor is.

The test uses the grower link directly. A field trial would need a customer to scan a printed label, contact the family and complete a second pickup after the festival. Cancelled orders would be excluded. Live WhatsApp delivery and speech recognition require separate tests with connected accounts.

[Market code used for the test](https://github.com/nathankahsay17-cloud/Qafilah/tree/950121ccdbcce0da46b03a644577269bd69e1634) · [Order handling](../server/market.mjs) · [Grower stories](../server/stories.mjs)
