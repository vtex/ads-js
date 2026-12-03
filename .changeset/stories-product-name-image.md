---
"@vtex/ads-stories": minor
---

**Breaking:** the hydration strategy is now `{ fetcher, matcher, mapper }`. `mapper(product, offer)` returns the details the card shows, `{ price?, available?, name?, imageUrl? }` (`StoryProductDetails`), in place of the `price` and `available` readers: a custom strategy moves `price: (p) => …` to `mapper: (p) => ({ price: …, available: … })`.

The card and the player now show the product's name and image from the product request over the ad server's; Intelligent Search's strategy maps `productName` and the first image of the offer's SKU. While the request runs, the image, the name and the player's view product button show placeholders, as the price and add to cart already did, so the ad server's name and image don't show and then change. Each detail falls back to the ad server's on its own: without the detail, or when it isn't valid (a blank name, an image that isn't an http(s) URL, a price that isn't an amount, an availability that isn't a boolean).
