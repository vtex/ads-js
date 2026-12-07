---
"@vtex/ads-stories": minor
---

Tidy the public types before 1.0:

- Export `StoryProductPrice`, the type of `StoryProductDetails.price` (`{ price, listPrice? }`), so a custom hydration strategy can name it.
- `VtexAdsStoryCarouselElement.properties` is typed as Lit's `PropertyDeclarations`, so the element's types no longer list its internal state and attribute converters.
