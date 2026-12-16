---
"@vtex/ads-stories": minor
---

New CSS variables for the carousel's cards, set on the element or any ancestor: `--vtex-ads-story-card-height` (default `500px`, also the carousel's height), `--vtex-ads-story-card-width` (default 9:16 of the card's height, so setting only the height keeps the media's ratio) and `--vtex-ads-story-gap` (default `8px`, the space between cards). The skeleton takes the same size. Without them, the carousel looks as before. A width and height in another ratio than 9:16 crop the media. The player keeps its own size.
