# @vtex/ads-stories

## 1.3.0

### Minor Changes

- 182ed99: Every Story's impression is sent as soon as the carousel renders, once the skeleton leaves, like the banners' impressions: the cards off screen, below the fold or hidden at the ends of the carousel, send theirs too. Before, a Story's impression waited until 30% of its card was on screen: expect more impressions from carousels with cards off screen or below the fold. Each impression still goes out once per Story and session, and the view rule doesn't change: half of a playing card on screen for 2 continuous seconds.

## 1.2.0

### Minor Changes

- fe55bb4: New CSS variables for the carousel's cards, set on the element or any ancestor: `--vtex-ads-story-card-height` (default `500px`, also the carousel's height), `--vtex-ads-story-card-width` (default 9:16 of the card's height, so setting only the height keeps the media's ratio) and `--vtex-ads-story-gap` (default `8px`, the space between cards). The skeleton takes the same size. Without them, the carousel looks as before. A width and height in another ratio than 9:16 crop the media. The player keeps its own size.

## 1.1.0

### Minor Changes

- 245ee98: New `min-quantity` attribute: the fewest Stories to show. When the ad API sends back fewer, the element renders nothing, with no carousel and no empty space, and requests no product details. Missing, below `1` or not a number, it is `1`, so nothing changes for stores that don't set it. Like `timeout`, a change applies to the next request.

  New `no-skeleton` attribute: with it, the element renders nothing while the Stories are requested, so a placement that turns out empty (more likely with a `min-quantity` above `1`) doesn't show a skeleton that then disappears. Off by default: the skeleton shows as before.

  Both are typed in the React JSX types (`"min-quantity"`, `"no-skeleton"`).

### Patch Changes

- Updated dependencies [ace5ef4]
  - @vtex/ads-core@1.0.1

## 1.0.0

### Major Changes

- a0d2f50: First stable release. Apart from the CDN change below, nothing changes from 0.12.1. From now on, a breaking change to the element's attributes and properties, the commerce events, the CSS variables, the ad event rules, the `hydration` property or the npm exports is a major release.

  **Breaking**, CDN: the script no longer exposes `window.VtexAdsStories`. It only registers `<vtex-ads-story-carousel>`, which is the CDN's whole contract: use the tag, and the commerce event names as strings (`"vtex-ads-story:add-to-cart"`, `"vtex-ads-story:remove-from-cart"`).

  On the CDN, pin the new version: `https://unpkg.com/@vtex/ads-stories@1.0.0` (or `https://cdn.jsdelivr.net/npm/@vtex/ads-stories@1.0.0`).

## 0.12.1

### Patch Changes

- Updated dependencies [12a4b4a]
  - @vtex/ads-core@1.0.0

## 0.12.0

### Minor Changes

- 287e5a1: Tidy the public types before 1.0:
  - Export `StoryProductPrice`, the type of `StoryProductDetails.price` (`{ price, listPrice? }`), so a custom hydration strategy can name it.
  - `VtexAdsStoryCarouselElement.properties` is typed as Lit's `PropertyDeclarations`, so the element's types no longer list its internal state and attribute converters.

## 0.11.0

### Minor Changes

- 9e32586: **Breaking:** the hydration strategy is now `{ fetcher, matcher, mapper }`. `mapper(product, offer)` returns the details the card shows, `{ price?, available?, name?, imageUrl? }` (`StoryProductDetails`), in place of the `price` and `available` readers: a custom strategy moves `price: (p) => …` to `mapper: (p) => ({ price: …, available: … })`.

  The card and the player now show the product's name and image from the product request over the ad server's; Intelligent Search's strategy maps `productName` and the first image of the offer's SKU. While the request runs, the image, the name and the player's view product button show placeholders, as the price and add to cart already did, so the ad server's name and image don't show and then change. A product the ad server sends without a name shows the placeholders too (read as **Carregando produto**), and shows once the request brings its name. Each detail falls back to the ad server's on its own: without the detail, or when it isn't valid (a blank name, an image that isn't an http(s) URL, a price that isn't an amount, an availability that isn't a boolean).

### Patch Changes

- Updated dependencies [67737b7]
  - @vtex/ads-core@0.7.0

## 0.10.1

### Patch Changes

- 76b4784: Hide the page's scrollbar behind the expanded Story player.
- 6aa8d92: In the expanded Story player on narrow screens, show the sound and close buttons side by side at the top right, with close on the right.
- 9e1f9a8: On screens 768px wide or narrower, open the Story player straight in the expanded view, without the mini player or the button to collapse it.

## 0.10.0

### Minor Changes

- 1e189e0: A Story's impression is sent only once at least 30% of its card is on screen, instead of for every Story as soon as the carousel renders. Cards off screen, in the carousel or below the fold, send theirs when they come into view. Browsers without `IntersectionObserver`, which can't tell what is on screen, send the impression of every card shown once the skeleton leaves, as before, and still no view.

## 0.9.0

### Minor Changes

- 290c00f: Bundlers that don't read `exports`, such as webpack 4 on VTEX IO, can import `@vtex/ads-stories` directly. The package no longer has a `module` field, so they read `main`: the CJS build, with Lit bundled and lowered to ES2018 like the rest of the package. Before, they read `module`, an ESM build that imports Lit, whose ES2021 syntax webpack 4 can't parse. Bundlers that read `exports` keep the ESM build, with Lit as a shared import.

  `@vtex/ads-stories/react` also resolves in TypeScript projects that don't read `exports` (`moduleResolution: "node"`), such as VTEX IO apps, so `import type {} from "@vtex/ads-stories/react"` types `<vtex-ads-story-carousel>` in JSX there too.

## 0.8.3

### Patch Changes

- 3afe7e9: Pause the Story video when see product or the call to action in the open player opens the destination in a new tab. The player stays open, so the shopper can play the video again when they come back. In the carousel, the highlighted card's call to action mutes the video instead of pausing it: the card keeps playing without sound, as it starts. A Cmd or Ctrl click, which opens the destination in a background tab, leaves the video playing with its sound.

## 0.8.2

### Patch Changes

- f8f6baa: Update the build and development dependencies flagged by `pnpm audit`, including vite 7 and newer rollup and esbuild releases. The published JavaScript is unchanged; the bundled type declarations are reorganized into differently named files with the same exported types.
- Updated dependencies [f8f6baa]
  - @vtex/ads-core@0.6.1

## 0.8.1

### Patch Changes

- 98133ee: The expanded player with three or four Stories now fills both sides of the video with two covers each, wrapping around like the carousel, so some Stories show twice. Before, with four, it showed two covers on one side and one on the other. Stepping moves every cover by the step, sliding in from off screen the ones that weren't shown.

## 0.8.0

### Minor Changes

- 8184763: `label-unavailable` and `label-sold-out` replace the disabled button's text for a product that can't be bought and the sold out text shown with its price (and read by screen readers), as `label-add-to-cart` and `label-view-product` already do for their buttons. Missing or blank, each keeps the default in the element's language. They are also the `labelUnavailable` and `labelSoldOut` properties.

## 0.7.0

### Minor Changes

- a0cf1b9: Add to cart in the player dispatches `vtex-ads-story:add-to-cart` from the element, with `{ sku, seller, quantity }` (the product's `product_sku`, its `seller_id` when the ad API sends one, and `1`). The event bubbles and is composed, has no default action, and leaves the player open. A product without a SKU has no add to cart. `ADD_TO_CART_EVENT`, `StoryAddToCartDetail` and `StoryAddToCartEvent` are exported.
- a0cf1b9: Once a product is added from the player, a stepper takes add to cart's place: minus (a trash with one left), the quantity and plus. Plus dispatches `vtex-ads-story:add-to-cart`, and minus the new `vtex-ads-story:remove-from-cart`, with the same `{ sku, seller, quantity }` detail (`quantity` is how many to remove, always 1). The quantity counts what was added and removed, for each SKU and seller, since the player opened; it doesn't read the store's cart, and opening the player again starts it over. `REMOVE_FROM_CART_EVENT`, `StoryRemoveFromCartDetail` and `StoryRemoveFromCartEvent` are exported.
- 8b3f105: `--vtex-ads-story-radius` now also shapes the product and call to action pills, the covers beside the expanded video, the product panel's buttons (add to cart, its stepper, view product) and the video's **Tentar de novo**, not only the cards. The product image follows it 8px in, so its corners stay parallel to the pill's. Unset, each keeps its current corners. The round icon buttons on the video stay round.

  From about `38px` up, the 60px product image becomes a circle. Use `0px`, not `0`, for square corners.

- cb5a966: A Story's `destination_url` can be a path on the store (`/product/p`) as well as an absolute http(s) URL, for both the product card and the call to action. Paths that would lead to another host (`//host`, `/\host`) are ignored.
- 80d967a: New `slide-duration` attribute, also in the React JSX types: with more than one Story, how long each one stays highlighted before the carousel moves to the next, in milliseconds (default `5000`). `0` turns the automatic advance off, so the highlight moves only with the arrows, swipes and clicks. Other values are limited to between `2000` and `120000`. A negative value or one that isn't a number uses the default. Changing it doesn't request the Stories again: the highlighted Story's time starts over with the new duration.
- cb5a966: A product that can't be bought keeps showing its price (fetched, or the ad server's from `product_metadata`) on the card and in the player; **Esgotado** only shows in its place when there is no price. Add to cart is still the disabled **Produto indisponível**. Screen readers hear that it's sold out either way: the product button's label ends with **Esgotado**, after the price when there is one.
- cb5a966: A video that can't load no longer leaves only its cover: the card shows a **Video unavailable** notice over it, and the player shows **Couldn't load the video** with a **Try again** button. Retrying shows a spinner with **Loading video** until the video loads, then plays it with the sound on, or shows the notice again if it fails. `StoryLabels` gets `videoUnavailable`, `videoFailed`, `videoLoading` and `retry`, in Portuguese, Spanish and English.

### Patch Changes

- cb5a966: A hydration strategy whose `price()` returns no amount, `NaN`, a string or a negative amount no longer shows "R$ NaN": the ad server's price shows instead. A `listPrice` that isn't an amount above the price is dropped.
- 80d967a: Opening a Story in the player now plays its video with the sound on, since the shopper chose to watch it. If the browser blocks playing with sound, the video plays muted and the sound button offers to turn it on.
- 80d967a: With `prefers-reduced-motion: reduce`, the carousel no longer moves the highlight on its own: it stays on the cards' covers and moves only with the arrows, swipes and clicks, whatever `slide-duration` says. The player still plays the video once the shopper opens it.

## 0.6.0

### Minor Changes

- 563672a: Show a skeleton of the carousel while the ad request is pending and then while the first Story's cover loads, and fade it out once the cards are ready, so the first card doesn't appear piece by piece. The cards show anyway 3 seconds after the Stories arrive, and a broken cover doesn't hold them. Without a required attribute, or when the request fails or the placement has no Story, the element still renders nothing. The Stories' views start counting only once the cards are visible.

## 0.5.0

### Minor Changes

- 6495795: Add the `timeout` attribute: the time limit for the ad request, in milliseconds (default `2000`). Without a Story by then, the element renders nothing. The element also cancels its pending request when an attribute changes or it leaves the page, and requests again if moved while the request was pending.
- 2952cb3: Send each Story's impression, view and click to the event URLs from the ad response, at most once per Story and session. The impression goes out when the carousel renders the Stories; the view when a card, or the open player's video, stays at least 50% on screen for 2 continuous seconds; the click on the first touch on a card, or on the product or call to action in the player. Events are posted as JSON (`session_id`, `user_id`) with `navigator.sendBeacon`, falling back to a `keepalive` fetch.
- 6495795: Request the Story from the ad API with `@vtex/ads-core` instead of rendering a fixed test Story. The element takes the `publisher-id`, `session-id` and `placement` attributes (required) and `user-id`, `account-name` and `channel` (optional), and renders nothing while loading, without a required attribute, on error or when the placement has no Story.

  A failed request (other than one cancelled or past its time limit) is logged with `console.error`, so a failing request can be told apart from a placement with no Story.

  The React JSX types (`@vtex/ads-stories/react`) now include these attributes, with `publisher-id`, `session-id` and `placement` required.

- e36dc60: Stories whose destination is a link (no product) show a call to action at the bottom of the card and the video: a glass pill with the text set in the campaign (the ad's `call_to_action`) and a caret, which opens the link in a new tab. On a card without the highlight, it moves the highlight, as the card does. A Story without the text shows no button.
- 17603aa: The element is now `<vtex-ads-story-carousel>` instead of `<vtex-ads-story>`, also in the React JSX types and in `document.createElement` and `querySelector` types. `<vtex-ads-story>` is no longer registered: replace the tag in the page, and in any CSS selector that targets it. The CSS variables keep their `--vtex-ads-story-` names, and the console messages now start with `[vtex-ads-story-carousel]`.

  The exports follow the new name: `VtexAdsStoryElement` is now `VtexAdsStoryCarouselElement`, `defineVtexAdsStories()` is now `defineVtexAdsStoryCarousel()`, and the React types `VtexAdsStoryProps` and `VtexAdsStoryAttributes` are now `VtexAdsStoryCarouselProps` and `VtexAdsStoryCarouselAttributes`. The CDN script's global stays `window.VtexAdsStories`, with the renamed members.

- fc54bdd: Show the placement's Stories in a carousel, in a 500px tall band as wide as the element's parent. The layout depends on how many Stories come back:
  - **One**: the card is centered over a background, with 24px around it (the card shrinks to 452px tall) and a soft shadow. On screens 576px wide or less, the card shows alone at its full 500px height, without the background.
  - **Two**: both cards side by side. The highlighted card is full size and the other smaller and dimmed.
  - **Three or more**: the highlighted card in the middle and the others on each side, smaller and dimmed, up to two per side. Every card moves one place per step. With four, the Story opposite the highlighted one shows at both ends. On screens 576px wide or less, two Stories also show this way, with the other one on both sides.

  With more than one Story, the highlight moves to the next card every 5 seconds, except while the pointer is over the carousel, the keyboard focus is in it, or the player is open. It also moves with the previous and next arrows, a swipe, or a click on a dimmed card. Clicking the highlighted card opens it in the player. If the highlighted card's sound is on, the next highlighted card plays with sound too (muted instead, if the browser blocks it). With more than one Story, the mini player has previous and next buttons above its top left: they change the video in the player, and the carousel highlight follows. With the focus in the player, the left and right arrow keys do the same (not with a modifier key held); elsewhere on the page they keep working as usual. The expanded player shows the other Stories' covers beside the video, up to two per side (clicking one plays it), with previous and next beside it, and moves on to the next Story when the video ends instead of looping. With two Stories, the video moves off center with the other cover beside it. Each step animates: the video grows from the cover of the Story it now shows and the covers slide to their new places (not with reduced motion). On screens 576px wide or less, it fills the screen without the covers, with previous and next inside the video's edges.

  New attributes, also in the React JSX types:
  - `quantity`: how many Stories to request, the carousel positions (default `8`). A value below `1` or not a number uses the default. Changing it requests the Stories again.
  - `inactive-autoplay` (off by default): off, only the highlighted card plays its video and the others show their cover. On, the visible cards without the highlight also play, muted.

  New CSS variable: `--vtex-ads-story-color-surface` sets the background behind a single Story (default `#fafafa`). `--vtex-ads-story-radius` now rounds that background's corners as well as the card's.

- 17603aa: The element's texts follow its language: the buttons, "Esgotado" and the names screen readers read out come in Portuguese, Spanish and English, picked from the closest `lang` attribute like the prices (`es-AR` gets Spanish). Without a `lang`, or with another language, they stay in Portuguese.

  New attributes, also in the React JSX types: `label-add-to-cart` and `label-view-product` replace the product panel's button texts in any language. Missing or blank, the language's default shows. Changing them doesn't request the Stories again.

- b4350e7: The hydration strategy takes an optional `available(product, offer)`, and the Intelligent Search one reads `AvailableQuantity`. A product that can't be bought shows **Esgotado** in place of the price, on the card and in the player, and add to cart becomes a disabled **Produto indisponível**; **Ver produto** still works and the Story keeps playing. `StoryProductDetails` gets `available`.
- bff14ea: Show the Story's product on its card: a pill at the bottom with the product image, its name (up to two lines) and its price, with the "from" price struck through when on sale. Clicking it does the same as clicking the card. The ad API doesn't send prices yet, so the card reads them from the product's `product_metadata` (`price`, and `promotional_price` when on sale) and shows only the name without them. Stories without a product (a link destination) show no pill.

  The mini and expanded player show the same pill at the bottom of the video, a bit larger (72px image, 56px in the mini player on screens 576px wide or less). Clicking it opens a panel below it, as in the prototype: the pill turns white and shows an add to cart button and a view product link, which opens the product page in a new tab. Adding to the cart does nothing yet. Clicking the product on the highlighted card opens the player with the panel already open. Clicking the video closes the panel without pausing, and moving to another Story or opening the player again starts with it closed. On devices with a mouse, the closed pill lifts and darkens on hover, on the card and in the player.

  Prices are formatted in the language of the closest element with a `lang` attribute, the element itself included, so a store can set one for the widget alone (`<vtex-ads-story-carousel lang="es-AR">`). Without a `lang`, or with one the browser doesn't know, they use `pt-BR`.

  New attribute, also in the React JSX types: `currency`, the currency of the prices as an ISO 4217 code (`BRL`). Default `BRL`, also for a code the browser doesn't know.

  New CSS variables for the open product panel: `--vtex-ads-story-color-accent` colors its buttons (default `#1b75a8`) and `--vtex-ads-story-color-accent-contrast` the text on the add to cart button (default `#fff`); `--vtex-ads-story-color-surface` is its background and the view product button's (default `#fff`); `--vtex-ads-story-color-muted` is the "from" price and the disabled add to cart (default `#6b6b6b`); `--vtex-ads-story-color-text` now also colors its text (default `#242424` there).

- 3261876: The element hydrates its products once the carousel shows, in one request, and shows their fetched prices, with a hydration strategy: the new `hydration` property (`{ fetcher, matcher, price }`), or Intelligent Search by default when `account-name` is set. `hydration="none"` turns it off, and `hydration-timeout` sets its time limit (default 5000 ms). While it runs, the price and add to cart show placeholders; the fetched price then replaces the ad server's. Without one (no strategy, failure, time limit, product not found or without a price), the ad server's price shows, as before. New types `StoryHydration` and `StoryProductDetails`.

### Patch Changes

- Updated dependencies [6495795]
- Updated dependencies [6495795]
- Updated dependencies [3261876]
- Updated dependencies [3261876]
- Updated dependencies [b4350e7]
- Updated dependencies [3261876]
- Updated dependencies [3261876]
- Updated dependencies [6495795]
- Updated dependencies [e36dc60]
  - @vtex/ads-core@0.6.0

## 0.4.1

### Patch Changes

- 47bdafb: `<vtex-ads-story>` is now built with Lit. It looks and behaves the same in the browser; `lit` is a new dependency of the npm package (bundled in the CJS build and in the CDN script). In Node (SSR), importing the package now installs Lit's DOM shim, so `globalThis.customElements` is defined there.
- 46b3798: The card's sound on/off button now only shows while the card's video plays. It no longer shows when the video doesn't play: for people who prefer reduced motion, when the browser blocks autoplay (as iOS Low Power Mode does), and while the player is open.

## 0.4.0

### Minor Changes

- 2c00914: `<vtex-ads-story>` now plays the Story's video. For now it renders one fixed test Story from public URLs, until the carousel passes in Stories from the ad API. The card loops the video muted over the cover (not for people who prefer reduced motion), with a sound on/off button at its top right, and pauses while the player is open. The player plays it muted, with play/pause in the middle (also by clicking the video) and a sound on/off button at the top right. If the video can't load, the cover stays and the video controls are hidden.

## 0.3.0

### Minor Changes

- d9298f3: The Story card is now a button with a play icon in the middle (on hover or keyboard focus with a mouse, always on touch screens). Clicking it, or pressing Enter or Space, opens the same Story in a player at the bottom right of the page. Its expand button switches to an expanded view, centered over a dark backdrop (full screen on phones), and back. The player closes from its close button, with Escape, or by clicking the backdrop of the expanded view.
- e9bb636: `<vtex-ads-story>` now renders a placeholder 9:16 card (500px tall) instead of the "Hello world" greeting. The card corners use the `--vtex-ads-story-radius` CSS variable (default `20px`). The `name` attribute was removed.

## 0.2.0

### Minor Changes

- Add TypeScript types for using `<vtex-ads-story>` in React: opt in with `import type {} from "@vtex/ads-stories/react"`. `document.createElement("vtex-ads-story")` and `querySelector("vtex-ads-story")` are now typed as `VtexAdsStoryElement`.
- The bare CDN URLs (`https://unpkg.com/@vtex/ads-stories@<version>` and `https://cdn.jsdelivr.net/npm/@vtex/ads-stories@<version>`) now serve the standalone browser script (`dist/cdn/vtex-ads-stories.js`) instead of the CommonJS build.

## 0.1.0

### Minor Changes

- First release of `@vtex/ads-stories`: the `<vtex-ads-story>` web component (placeholder), with ESM and CommonJS builds and type declarations.
