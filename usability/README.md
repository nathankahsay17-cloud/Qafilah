# Qafilah · Finding the right family on the map

[Open Vendor studio](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/index.html?lang=en#studio) · [افتح استوديو البائع](https://raw.githack.com/nathankahsay17-cloud/Qafilah/main/public/pilot/index.html?lang=ar#studio) · [Watch the market demonstration](https://www.youtube.com/watch?v=Sgws6jE65N0&t=122s)

## What the team heard

University professors and students tried publishing a listing and finding it on the map. They wanted to check the quantity before publishing and know who could see the offer. Team Wasl’s Milestone 3 notes also describe how nearby stalls could cover one another on the map.

## What changed

Two stalls can sell the same dates for the same price. At the route overview, their pins can overlap even when the stalls have different coordinates. Qafilah now groups nearby offers under a numbered pin. Tapping it shows the family name, price and remaining stock for each offer.

| Earlier map | Current map | After tapping the 2 |
| :---: | :---: | :---: |
| ![Overlapping pins near Mezaira’a](earlier.png) | ![One numbered pin groups the two nearby offers](grouped.png) | ![The two stalls show different stock counts at the same price](offers.png) |

## Try the same listing

1. In **Vendor studio**, select **Hear the offer for 15 boxes**. Use **Say “Make that 12 boxes”** to correct the sample and hear it again. Check that the price stays at AED 25 per box.
2. Keep **Demo in this browser** selected. Select **Say “Publish”**. The sample appears only in that browser. Publishing to other visitors requires a seller account on the shared server.
3. On the map, tap the **2** near Mezaira’a. The family stall has **12 boxes** and the Oasis date stall has **15**. Select the family stall to check the listing.

## Browser check

These screenshots come from a replay of the published versions at 390 × 844 pixels. With the same sample, the earlier map had one overlapping pair of stall pins. The current map showed one numbered pin with two separate offers.

The current English and Arabic demos showed the corrected quantity, price and browser visibility at widths of 320, 390, 430 and 768 pixels in Chromium. This checks the interface using a recorded example. It does not measure seller adoption, completed sales or live WhatsApp delivery.

[Earlier pins · 1bddfa3](https://github.com/nathankahsay17-cloud/Qafilah/blob/1bddfa33a4b9ac371980680f9cf1e37fbb8a180e/public/pilot/app.js#L64-L74) · [Current pins · 08208e7](https://github.com/nathankahsay17-cloud/Qafilah/blob/08208e769f7f76ae8c10df1756eb6edf4db5b0bd/public/pilot/app.js#L76-L104) · [Listing visibility](https://github.com/nathankahsay17-cloud/Qafilah/blob/08208e769f7f76ae8c10df1756eb6edf4db5b0bd/public/pilot/app.js#L110-L114) · [Back to Qafilah](../README.md)
