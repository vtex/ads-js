---
"@vtex/ads-core": minor
---

**Breaking:** `intelligentSearchPrice`, `intelligentSearchAvailability` and the `ProductPrice`, `ProductPriceReader` and `ProductAvailabilityReader` types are removed. Hydration is a fetcher and a matcher, and the hydrated ads carry the whole fetched product: read its price, availability or any other detail from `product` (for Intelligent Search, the `commertialOffer` of the offer's SKU and seller in `product.items`). `@vtex/ads-stories` now maps Intelligent Search products itself.
