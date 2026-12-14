import { describe, it, expect, vi } from "vitest";
import type { Product } from "@vtex/ads-core";
import { intelligentSearchMapper } from "../intelligent-search";

vi.mock("@vtex/ads-core", () => ({
  intelligentSearchFetcher: vi.fn(),
  intelligentSearchMatcher: vi.fn(),
}));

interface Sold {
  sellerId: string;
  Price?: unknown;
  ListPrice?: unknown;
  AvailableQuantity?: unknown;
}

// A product with the given SKUs, each sold by the given sellers, with the
// given images.
const product = (
  items: Record<string, Sold[]>,
  fields: { productName?: unknown; images?: Record<string, unknown[]> } = {},
) =>
  ({
    productId: "p1",
    productName: fields.productName,
    items: Object.entries(items).map(([itemId, sellers]) => ({
      itemId,
      images: (fields.images?.[itemId] ?? []).map((imageUrl) => ({
        imageUrl,
      })),
      sellers: sellers.map(({ sellerId, ...commertialOffer }) => ({
        sellerId,
        commertialOffer,
      })),
    })),
  }) as unknown as Product;

const offer = (skuId: string, sellerId = "1") => ({
  skuId,
  sellerId,
  productId: "p1",
});

describe("intelligentSearchMapper", () => {
  it("maps the offer's price, availability, name and image", () => {
    const shoe = product(
      {
        "21": [
          {
            sellerId: "1",
            Price: 450.23,
            ListPrice: 1000.99,
            AvailableQuantity: 3,
          },
        ],
      },
      {
        productName: "Shoe",
        images: {
          "21": [
            "https://example.com/shoe.jpg",
            "https://example.com/back.jpg",
          ],
        },
      },
    );

    expect(intelligentSearchMapper(shoe, offer("21"))).toEqual({
      price: { price: 450.23, listPrice: 1000.99 },
      available: true,
      name: "Shoe",
      imageUrl: "https://example.com/shoe.jpg",
    });
  });

  it("reads the offer's SKU and seller, not the first ones", () => {
    const shoe = product(
      {
        "20": [{ sellerId: "1", Price: 10, AvailableQuantity: 5 }],
        "21": [
          { sellerId: "1", Price: 20, AvailableQuantity: 5 },
          { sellerId: "2", Price: 30, AvailableQuantity: 0 },
        ],
      },
      {
        images: {
          "20": ["https://example.com/red.jpg"],
          "21": ["https://example.com/blue.jpg"],
        },
      },
    );

    expect(intelligentSearchMapper(shoe, offer("21", "2"))).toMatchObject({
      price: { price: 30 },
      available: false,
      imageUrl: "https://example.com/blue.jpg",
    });
  });

  it("has no price or availability for a SKU or seller the product doesn't have", () => {
    const shoe = product(
      { "21": [{ sellerId: "1", Price: 20, AvailableQuantity: 5 }] },
      {
        productName: "Shoe",
        images: { "21": ["https://example.com/shoe.jpg"] },
      },
    );

    expect(intelligentSearchMapper(shoe, offer("22"))).toEqual({
      price: undefined,
      available: undefined,
      name: "Shoe",
      imageUrl: undefined,
    });
    expect(intelligentSearchMapper(shoe, offer("21", "2"))).toMatchObject({
      price: undefined,
      available: undefined,
      imageUrl: "https://example.com/shoe.jpg",
    });
  });

  it.each([
    ["missing", undefined],
    ["null", null],
    ["NaN", Number.NaN],
    ["a string", "10"],
  ])(
    "doesn't say whether it can be bought when the quantity is %s",
    (_, AvailableQuantity) => {
      const shoe = product({ "21": [{ sellerId: "1", AvailableQuantity }] });

      expect(
        intelligentSearchMapper(shoe, offer("21")).available,
      ).toBeUndefined();
    },
  );
});
