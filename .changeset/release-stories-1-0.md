---
"@vtex/ads-stories": major
---

First stable release. Apart from the CDN change below, nothing changes from 0.12.1. From now on, a breaking change to the element's attributes and properties, the commerce events, the CSS variables, the ad event rules, the `hydration` property or the npm exports is a major release.

**Breaking**, CDN: the script no longer exposes `window.VtexAdsStories`. It only registers `<vtex-ads-story-carousel>`, which is the CDN's whole contract: use the tag, and the commerce event names as strings (`"vtex-ads-story:add-to-cart"`, `"vtex-ads-story:remove-from-cart"`).

On the CDN, pin the new version: `https://unpkg.com/@vtex/ads-stories@1.0.0` (or `https://cdn.jsdelivr.net/npm/@vtex/ads-stories@1.0.0`).
