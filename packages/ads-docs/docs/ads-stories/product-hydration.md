---
sidebar_position: 4
---

# Product Hydration

The ad API sends only part of a product's details: no price yet. Once the
carousel shows, the element fetches its products in one request, with a
fetcher and a matcher as in `@vtex/ads-core`, and shows the details it maps
from them over the ad API's: the price, whether the product can be bought, and its
name and image.

## Choosing a strategy

- **`hydration` property**: a strategy `{ fetcher, matcher, mapper }`, as an
  object. Set it before the element is on the page, or the Stories are
  requested again.
- **`hydration="none"`**: no product request.
- **Neither, with `account-name`**: Intelligent Search, from
  `{account-name}.vtexcommercestable.com.br`.
- **Neither, without `account-name`**: no product request.

`hydration-timeout` sets the time limit for the product request, in
milliseconds (default `5000`).

## Custom strategy

| Member    | Type                  | What it does                                                 |
| --------- | --------------------- | ------------------------------------------------------------ |
| `fetcher` | `ProductFetcher`      | Fetches the products for the Stories' offers, in one request |
| `matcher` | `ProductMatchesOffer` | Tells which fetched product belongs to which offer           |
| `mapper`  | `(product, offer)`    | Maps a fetched product to what the card shows (see below)    |

`fetcher` and `matcher` work as in `@vtex/ads-core`: see
[Custom Hydration](../ads-core/custom-hydration.md) for examples against a
REST API and a GraphQL endpoint.

`mapper` is called with each product the matcher found and its offer, and
returns the details to show over the ad API's. Each one is optional: one it
leaves out, or returns in another shape, shows as the ad API sent it.

| Detail      | Type                    | What it is                                                            |
| ----------- | ----------------------- | --------------------------------------------------------------------- |
| `price`     | `{ price, listPrice? }` | The offer's price; `listPrice` is the "from" price, when on sale      |
| `available` | `boolean`               | Whether the product can be bought (see [Availability](#availability)) |
| `name`      | `string`                | The product's name                                                    |
| `imageUrl`  | `string`                | The product's image, an absolute http(s) URL                          |

```js
const story = document.querySelector("vtex-ads-story-carousel");
story.hydration = {
  fetcher: async (offers, identity, options) =>
    fetchMyProducts(offers, options?.signal),
  matcher: (product, offer) => product.sku === offer.skuId,
  mapper: (product) => ({
    price: { price: product.price, listPrice: product.listPrice },
    available: product.stock > 0,
    name: product.title,
    imageUrl: product.images[0],
  }),
};
```

In TypeScript, type it with `StoryHydration`, exported by
`@vtex/ads-stories`, the mapper's result with `StoryProductDetails`, and its
price with `StoryProductPrice`:

```ts
import type { StoryHydration } from "@vtex/ads-stories";

const hydration: StoryHydration<MyProduct> = {
  fetcher: async (offers, identity, options) =>
    fetchMyProducts(offers, options?.signal),
  matcher: (product, offer) => product.sku === offer.skuId,
  mapper: (product) => ({
    price: { price: product.price, listPrice: product.listPrice },
    name: product.title,
  }),
};
```

Intelligent Search's strategy maps the offer's price and `AvailableQuantity`
from its SKU and seller, the product's `productName`, and the first image of
its SKU.

## While it loads, and without it

While the request runs, the product's image, name and price, and the panel's
add to cart and view product buttons, show placeholders, so the ad API's name
and image don't show and then change. Then the fetched details show, as the
mapper returns them, and so do the buttons. A product the ad API sends without
a name shows the placeholders too, and shows once the mapper brings its name. A `listPrice` shows struck through only when it
is above the price.

Without a fetched price (no strategy, a request that fails or takes longer
than `hydration-timeout`, a product not found or without a price, or a
`price` that isn't an amount), the card shows the price from the product's
`product_metadata` (`price`, and `promotional_price` when on sale), or only
the name without one.

The name and the image work the same way: the ad API's show whenever the
mapper brings none (a blank name, or an image that isn't an absolute http(s)
URL, included). Without a request (no strategy, or `hydration="none"`), the ad
API's show right away, without placeholders.

## Availability

The mapper can also say whether the product can be bought, with `available`.
When it is `false`, the card and the player keep showing the price (or
**Sold out** in its place when there is none), add to cart becomes a disabled
**Product unavailable**, and **View product** still opens the product page.
The Story keeps playing. Without `available`, the product shows as
available.

Intelligent Search's strategy reads `AvailableQuantity`: a SKU with an
`AvailableQuantity` of 0 or less is sold out. A retailer that allows backorder
or doesn't track stock may therefore see products as **Sold out** that it still
sells. Pass a strategy of your own, with its own `available`, to change that.
