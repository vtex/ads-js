import {
  hydrateAds,
  type Identity,
  type Offer,
  type ProductFetcher,
} from "@vtex/ads-core";
import type { StoryProductPrice } from "../components/product/price";
import { TAG_NAME } from "../tag-name";
import type { StoryAd } from "../types";
import { withTimeout } from "./with-timeout";

const DEFAULT_HYDRATION_TIMEOUT_MS = 5000;

/** What the card shows of a fetched product, over the ad server's. */
export interface StoryProductDetails {
  price?: StoryProductPrice;
  /** Whether the product can be bought. Missing: it isn't checked. */
  available?: boolean;
  name?: string;
  imageUrl?: string;
}

/**
 * Where the element gets its products' details: a fetcher and a matcher, as
 * in `@vtex/ads-core`, and a mapper from a fetched product to what the card
 * shows. A detail the mapper leaves out shows as the ad server sent it.
 */
export interface StoryHydration<TProduct extends object = object> {
  fetcher: ProductFetcher<TProduct>;
  matcher(product: TProduct, offer: Offer): boolean;
  mapper(product: TProduct, offer: Offer): StoryProductDetails | undefined;
}

// A store's own mapper may return anything: only a non-blank string counts.
function toText(value: unknown): string | undefined {
  return typeof value === "string" ? value.trim() || undefined : undefined;
}

// A price the card can show: an amount (0 included, as the strategy says),
// with the "from" price only when it is above it. A mapper may return
// anything (a missing amount, NaN, a string): then the ad server's price
// shows instead.
function toShownPrice(value: unknown): StoryProductPrice | undefined {
  const isAmount = (amount: unknown): amount is number =>
    typeof amount === "number" && Number.isFinite(amount) && amount >= 0;

  const { price, listPrice } = (value ?? {}) as Partial<StoryProductPrice>;
  if (!isAmount(price)) return undefined;
  return isAmount(listPrice) && listPrice > price
    ? { price, listPrice }
    : { price };
}

// The details the card can show, each checked on its own: one the mapper
// gets wrong falls back to the ad server's without taking the others along.
function toShownDetails(value: unknown): StoryProductDetails {
  const details = (value ?? {}) as Record<keyof StoryProductDetails, unknown>;
  const price = toShownPrice(details.price);
  const { available } = details;
  const name = toText(details.name);
  const imageUrl = toText(details.imageUrl);
  return {
    ...(price && { price }),
    ...(typeof available === "boolean" && { available }),
    ...(name && { name }),
    ...(imageUrl && { imageUrl }),
  };
}

export interface HydrateProductsOptions {
  signal?: AbortSignal;
  timeout?: number;
}

export async function hydrateStoryProducts(
  placement: string,
  stories: StoryAd[],
  hydration: StoryHydration,
  identity: Identity,
  { signal, timeout }: HydrateProductsOptions = {},
): Promise<Map<string, StoryProductDetails>> {
  const products = new Map<string, StoryProductDetails>();
  const limit = withTimeout(timeout, DEFAULT_HYDRATION_TIMEOUT_MS, signal);

  try {
    const hydrated = await hydrateAds(
      { stories: { [placement]: stories } },
      hydration.fetcher,
      (product, offer) => hydration.matcher(product, offer),
      identity,
      { signal: limit.signal },
    );

    for (const { story, product, offer } of hydrated.stories[placement] ?? []) {
      if (!product || !offer) continue;
      try {
        products.set(
          story.ad_id,
          toShownDetails(hydration.mapper(product, offer)),
        );
      } catch (error) {
        console.error(
          `[${TAG_NAME}] Product details failed for ad ${story.ad_id}`,
          error,
        );
      }
    }
  } catch (error) {
    // As for the Story request: a cancelled or timed out request needs no
    // log, any other failure does.
    if (!limit.signal.aborted) {
      console.error(`[${TAG_NAME}] Product request failed`, error);
    }
  } finally {
    limit.clear();
  }

  return products;
}
