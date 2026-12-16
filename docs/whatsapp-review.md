# Review a listing in WhatsApp

The optional server inbox accepts Arabic or English voice notes on a configured WhatsApp Business number. A seller describes a product, quantity and AED price. Qafilah replies with an editable private review link, a text summary and a playable AI-generated Arabic recording. The readback script uses Emirati Arabic. Automated speech recognition, dialect pronunciation and product names should be validated with participating sellers.

1. From the test seller’s phone, send “I have 15 boxes of Khalas dates at 25 dirhams a box in Mezaira’a.”
2. Reply “Make that 12 boxes” or «خلّ الكمية ١٢ علبة». The next readback should give 12 boxes at AED 25 per box. A price correction can be sent separately. For multiple products, name the item. The link supports edits to any field.
3. Share the precise pickup point using WhatsApp’s location attachment. The pilot accepts coordinates within its Al Dhafra service bounds. A neighborhood name is useful for display but cannot authorize an exact pin.
4. Listen to the summary and permission prompt. Say «انشر» or “Publish” to share the seller’s WhatsApp number and pickup pin publicly. “Cancel” or «إلغي المسودة» closes the draft. “New offer” or «عرض يديد» followed by the new details starts a separate offer.
5. The private link can also publish the reviewed offer and show its pickup requests. It expires after 24 hours. On subsequent webhook deliveries the server removes expired private drafts. It retains message IDs, the phone number and sent readback text for up to seven days to recognize retries. The shared marketplace ledger counts a sale after seller confirmation. Sending a note, sharing a location and opening a private link each leave the offer unpublished until the seller approves it.

## Photos and order notifications

Send an optional JPEG under 500 KB after describing the offer and before publishing. It accompanies the first product only. Send NOTIFY to opt in or STOP to turn alerts off. An incoming order contains an eight-character reference. Reply with PAID followed by that reference after receiving payment and handing over the order. Reply with CANCEL and the reference to release a pending hold. A new listing starts with “New offer” or «عرض يديد».

[Connect the business number](setup.md). Configure an approved template for alerts outside the active customer-service window. Without the business connection the browser can prepare a message for the buyer to send manually.
