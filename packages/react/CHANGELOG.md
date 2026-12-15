# @vtex/ads-react

## 1.0.1

### Patch Changes

- ace5ef4: The published package no longer includes the test files, nor files that `tsc --watch` left in `dist` outside `dist/esm` and `dist/cjs`.
- Updated dependencies [ace5ef4]
  - @vtex/ads-core@1.0.1

## 1.0.0

### Major Changes

- 12a4b4a: First stable release. The API is the same as in 0.7.0: from now on, a breaking change to it is a major release.

### Patch Changes

- Updated dependencies [12a4b4a]
  - @vtex/ads-core@1.0.0

## 0.7.0

### Patch Changes

- Updated dependencies [67737b7]
  - @vtex/ads-core@0.7.0

## 0.6.1

### Patch Changes

- f8f6baa: Update the build and development dependencies flagged by `pnpm audit`, including vite 7 and newer rollup and esbuild releases. The published JavaScript is unchanged; the bundled type declarations are reorganized into differently named files with the same exported types.
- Updated dependencies [f8f6baa]
  - @vtex/ads-core@0.6.1

## 0.6.0

### Minor Changes

- 6495795: Fix `require("@vtex/ads-react")`: the CommonJS build was emitted as `index.cjs.js`, which Node loads as an ES module in this `"type": "module"` package, so it returned no exports. It is now emitted as `index.cjs`.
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

## 0.5.3

### Patch Changes

- Version bump to retrigger publish pipeline with corrected pack configuration

## 0.5.2

### Patch Changes

- Version bump to sync with @vtex/ads-core@0.5.2

## 0.5.1

### Patch Changes

- fa11fc2: Bump @vtex/ads-core to pick up seller page context fix: seller pages now send context "search" instead of "home"
- Updated dependencies [fa11fc2]
  - @vtex/ads-core@0.5.2

## 0.5.0

### Minor Changes

- a92f76f: Add OTLP log errors

### Patch Changes

- Updated dependencies [a92f76f]
  - @vtex/ads-core@0.5.0

## 0.4.0

### Minor Changes

- 6633592: Add OTLP log errors

### Patch Changes

- Updated dependencies [6633592]
  - @vtex/ads-core@0.4.0

## 0.3.1

### Patch Changes

- 2b29ada: bump version
- Updated dependencies [2b29ada]
  - @vtex/ads-core@0.3.1

## 0.3.0

### Minor Changes

- e2956b9: Use ads-core as dependency on ads-react
- 7562799: Add support for CJS build, `enabled` prop and cross-build context

### Patch Changes

- d6abb05: Bump version
- 96c21fc: Fix return type of AdsContext
- 6f7e706: Fix return type of AdsContext
- 5561258: Fix ads-react CJS build by not including ads-core
- 8f3103e: Bump version
- 5b5cc0f: Bump bersion
- b44f58c: Fix peer dependency version
- 74a70de: Use cross-bundle reference
- Updated dependencies [5561258]
- Updated dependencies [7562799]
  - @vtex/ads-core@0.3.0

## 0.3.0-beta.8

### Minor Changes

- e2956b9: Use ads-core as dependency on ads-react

## 0.2.4-beta.7

### Patch Changes

- 74a70de: Use cross-bundle reference

## 0.2.4-beta.6

### Patch Changes

- 5b5cc0f: Bump bersion

## 0.2.4-beta.5

### Patch Changes

- d6abb05: Bump version

## 0.2.4-beta.4

### Patch Changes

- 8f3103e: Bump version

## 0.2.4-beta.3

### Patch Changes

- b44f58c: Fix peer dependency version

## 0.2.4-beta.2

### Patch Changes

- 96c21fc: Fix return type of AdsContext

## 0.2.4-beta.1

### Patch Changes

- 6f7e706: Fix return type of AdsContext

## 0.2.4-beta.0

### Patch Changes

- 5561258: Fix ads-react CJS build by not including ads-core
- Updated dependencies [5561258]
  - @vtex/ads-core@0.2.3-beta.0

## 0.2.3

### Patch Changes

- 887a4e2: Fix dependency version

## 0.2.2

### Patch Changes

- Updated dependencies [38d0b96]
  - @vtex/ads-core@0.2.2

## 0.2.1

### Patch Changes

- 9b68f23: Fix incompatibility issues with ESM environments
- Updated dependencies [9b68f23]
  - @vtex/ads-core@0.2.1

## 0.2.0

### Minor Changes

- Add README to Ads Core

### Patch Changes

- Updated dependencies []:
  - @vtex/ads-core@0.2.0
