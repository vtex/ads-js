import {
  intelligentSearchFetcher,
  intelligentSearchMatcher,
  type Offer,
  type Product,
} from "@vtex/ads-core";
import type { StoryHydration, StoryProductDetails } from "./hydrate-products";

/**
 * What the card shows of an Intelligent Search product: the price
 * (`Price`, and `ListPrice` as the "from" price) and the availability
 * (`AvailableQuantity` above 0) of the offer's SKU and seller, the product's
 * `productName`, and the first image of the offer's SKU. Invalid values are
 * dropped by `hydrateStoryProducts`.
 */
export function intelligentSearchMapper(
  product: Product,
  { skuId, sellerId }: Offer,
): StoryProductDetails {
  const item = product.items?.find(({ itemId }) => itemId === skuId);
  const offer = item?.sellers?.find(
    (seller) => seller.sellerId === sellerId,
  )?.commertialOffer;
  const quantity = offer?.AvailableQuantity;

  return {
    price: offer && { price: offer.Price, listPrice: offer.ListPrice },
    available:
      typeof quantity === "number" && !Number.isNaN(quantity)
        ? quantity > 0
        : undefined,
    name: product.productName,
    imageUrl: item?.images?.[0]?.imageUrl,
  };
}

export const intelligentSearchHydration: StoryHydration<Product> = {
  fetcher: intelligentSearchFetcher,
  matcher: intelligentSearchMatcher,
  mapper: intelligentSearchMapper,
};
