---
"@vtex/ads-stories": minor
---

New `min-quantity` attribute: the fewest Stories to show. When the ad API sends back fewer, the element renders nothing, with no carousel and no empty space, and requests no product details. Missing, below `1` or not a number, it is `1`, so nothing changes for stores that don't set it. Like `timeout`, a change applies to the next request.

New `no-skeleton` attribute: with it, the element renders nothing while the Stories are requested, so a placement that turns out empty (more likely with a `min-quantity` above `1`) doesn't show a skeleton that then disappears. Off by default: the skeleton shows as before.

Both are typed in the React JSX types (`"min-quantity"`, `"no-skeleton"`).
