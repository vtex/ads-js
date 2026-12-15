import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterEach,
  vi,
} from "vitest";
import {
  getRawAds,
  hydrateAds,
  intelligentSearchFetcher,
  type HydratedAds,
  type StoryAdDetail,
} from "@vtex/ads-core";
import {
  defineVtexAdsStoryCarousel,
  TAG_NAME,
  VtexAdsStoryCarouselElement,
} from "../story";
import { installMediaMocks } from "../../components/media/__tests__/media.mock";
import { installDialogMocks } from "../../components/player/__tests__/dialog.mock";
import {
  mockStories,
  mockStory,
  rawAdsWith,
  REQUIRED_ATTRIBUTES,
} from "./story.mock";
import {
  hydrateStoryProducts,
  type StoryHydration,
} from "../../utils/hydrate-products";

vi.mock("@vtex/ads-core", () => ({
  getRawAds: vi.fn(),
  hydrateAds: vi.fn(),
  intelligentSearchFetcher: vi.fn(),
  intelligentSearchMatcher: vi.fn(),
}));

const getRawAdsMock = vi.mocked(getRawAds);
const hydrateAdsMock = vi.mocked(hydrateAds);

// What Intelligent Search sends for every product's offer: change it before a
// request to change what the products fetched have.
let catalog: {
  offer: { Price: number; ListPrice?: number; AvailableQuantity: number };
  productName?: string;
  imageUrl?: string;
};

const WITH_ACCOUNT = { ...REQUIRED_ATTRIBUTES, "account-name": "store" };

// An Intelligent Search product with the SKU, sold by seller "1", as in
// `catalog`.
const searchProduct = (sku: string) => ({
  productName: catalog.productName,
  items: [
    {
      itemId: sku,
      images: catalog.imageUrl ? [{ imageUrl: catalog.imageUrl }] : [],
      sellers: [{ sellerId: "1", commertialOffer: { ...catalog.offer } }],
    },
  ],
});

// What hydrateAds resolves to: every Story with a product found, its offer
// and its Intelligent Search product, as in `catalog`.
function hydrated(
  stories: StoryAdDetail[],
  placement = REQUIRED_ATTRIBUTES.placement,
): HydratedAds<object> {
  return {
    sponsoredProducts: { byPlacement: {}, failed: [] },
    stories: {
      [placement]: stories.map((story) => ({
        story,
        product: story.product
          ? searchProduct(story.product.product_sku)
          : undefined,
        offer: story.product
          ? { skuId: story.product.product_sku, sellerId: "1", productId: "" }
          : undefined,
        advertisement: {
          eventUrls: { click: "", impression: "", view: "" },
          eventParameters: "",
        },
      })),
    },
  };
}

// Resolves with every product found, as in `hydrated`.
const findEveryProduct = () =>
  hydrateAdsMock.mockImplementation(async (ads) => {
    const [placement, stories] = Object.entries(ads.stories ?? {})[0];
    return hydrated(stories, placement);
  });

// Settles only when the request's signal aborts, like a hanging fetch.
const hangUntilAborted = () =>
  hydrateAdsMock.mockImplementation(
    (_ads, _fetcher, _matcher, _identity, options) =>
      new Promise((_resolve, reject) => {
        options?.signal?.addEventListener("abort", () =>
          reject(options.signal?.reason),
        );
      }),
  );

// Lets the requests resolve and the element render their result.
async function flush(el: VtexAdsStoryCarouselElement) {
  for (let i = 0; i < 3; i += 1) {
    await el.updateComplete;
    await new Promise((resolve) => setTimeout(resolve));
  }
  await el.updateComplete;
}

async function mount(
  attributes: Record<string, string>,
  setup?: (el: VtexAdsStoryCarouselElement) => void,
) {
  const el = document.createElement(TAG_NAME);
  for (const [name, value] of Object.entries(attributes)) {
    el.setAttribute(name, value);
  }
  setup?.(el);
  document.body.appendChild(el);
  await flush(el);
  return el;
}

const pill = (el: VtexAdsStoryCarouselElement) =>
  el.shadowRoot?.querySelector<HTMLButtonElement>(".card-product");
const priceOf = (el: VtexAdsStoryCarouselElement) =>
  pill(el)
    ?.querySelector(".product-price > span")
    ?.textContent?.replace(/\s/g, " ")
    .trim();
const nameOf = (el: VtexAdsStoryCarouselElement) =>
  pill(el)?.querySelector(".product-name")?.textContent?.trim();
const imageOf = (el: VtexAdsStoryCarouselElement) =>
  pill(el)?.querySelector("img.product-image")?.getAttribute("src");
const skeletonOf = (el: VtexAdsStoryCarouselElement) =>
  pill(el)?.querySelector(".product-price-loading");

async function openPanel(el: VtexAdsStoryCarouselElement) {
  pill(el)?.click();
  await el.updateComplete;
  await el.updateComplete;
  return el.shadowRoot?.querySelector(".player .product-panel");
}

describe(`${TAG_NAME} product hydration`, () => {
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeAll(() => {
    installDialogMocks();
    installMediaMocks();
    defineVtexAdsStoryCarousel();
  });

  beforeEach(() => {
    getRawAdsMock.mockReset();
    getRawAdsMock.mockResolvedValue(rawAdsWith([mockStory]));
    hydrateAdsMock.mockReset();
    findEveryProduct();
    catalog = { offer: { Price: 99.9, AvailableQuantity: 10 } };
    consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    document.body.replaceChildren();
    consoleError.mockRestore();
  });

  it("makes no product request without account-name or strategy", async () => {
    const el = await mount(REQUIRED_ATTRIBUTES);

    expect(hydrateAdsMock).not.toHaveBeenCalled();
    expect(priceOf(el)).toBe("R$ 129,90");
    expect(skeletonOf(el)).toBeNull();
    expect(
      (await openPanel(el))?.querySelector(".product-add-to-cart"),
    ).not.toBeNull();
  });

  it("uses Intelligent Search by default with account-name", async () => {
    const el = await mount(WITH_ACCOUNT);

    expect(hydrateAdsMock).toHaveBeenCalledTimes(1);
    const [ads, fetcher, , identity] = hydrateAdsMock.mock.calls[0];
    expect(ads).toEqual({ stories: { home_stories: [mockStory] } });
    expect(fetcher).toBe(intelligentSearchFetcher);
    expect(identity).toMatchObject({
      accountName: "store",
      publisherId: "publisher-1",
      sessionId: "session-1",
    });
    expect(priceOf(el)).toBe("R$ 99,90");
  });

  it("shows Intelligent Search's name and image over the ad server's", async () => {
    catalog.productName = "Tênis Runner Azul";
    catalog.imageUrl = "https://store.vteximg.com.br/arquivos/ids/1/runner.jpg";

    const el = await mount(WITH_ACCOUNT);

    expect(nameOf(el)).toBe("Tênis Runner Azul");
    expect(imageOf(el)).toBe(
      "https://store.vteximg.com.br/arquivos/ids/1/runner.jpg",
    );
    expect(pill(el)?.getAttribute("aria-label")?.replace(/\s/g, " ")).toBe(
      "Tênis Runner Azul, R$ 99,90",
    );
  });

  it("keeps the ad server's name and image without fetched ones", async () => {
    const el = await mount(WITH_ACCOUNT);

    expect(nameOf(el)).toBe(mockStory.product?.product_name);
    expect(imageOf(el)).toBe(mockStory.product?.image_url);
  });

  it("shows placeholders for the name and image while loading", async () => {
    hangUntilAborted();
    const el = await mount(WITH_ACCOUNT);

    expect(nameOf(el)).toBeUndefined();
    expect(imageOf(el)).toBeUndefined();
    expect(pill(el)?.querySelector(".product-name-loading")).not.toBeNull();
    expect(pill(el)?.querySelector(".product-image-loading")).not.toBeNull();
  });

  it("shows placeholders for a product without a name from the ad server", async () => {
    const story = {
      ...mockStory,
      product: { ...mockStory.product!, product_name: "" },
    };
    getRawAdsMock.mockResolvedValue(rawAdsWith([story]));
    let resolve!: (value: HydratedAds<object>) => void;
    hydrateAdsMock.mockImplementationOnce(
      () => new Promise((settle) => (resolve = settle)),
    );
    const el = await mount(WITH_ACCOUNT);

    expect(pill(el)?.querySelector(".product-name-loading")).not.toBeNull();
    expect(pill(el)?.getAttribute("aria-label")).toBe("Carregando produto");

    catalog.productName = "Tênis Runner Azul";
    resolve(hydrated([story]));
    await flush(el);

    expect(nameOf(el)).toBe("Tênis Runner Azul");
  });

  it("drops the placeholders of a product without a name anywhere", async () => {
    const story = {
      ...mockStory,
      product: { ...mockStory.product!, product_name: "" },
    };
    getRawAdsMock.mockResolvedValue(rawAdsWith([story]));

    const el = await mount(WITH_ACCOUNT);

    expect(pill(el)).toBeNull();
  });

  it("shows the ad server's name and image without a product request", async () => {
    const el = await mount(REQUIRED_ATTRIBUTES);

    expect(nameOf(el)).toBe(mockStory.product?.product_name);
    expect(imageOf(el)).toBe(mockStory.product?.image_url);
    expect(pill(el)?.querySelector(".product-name-loading")).toBeNull();
  });

  it.each([
    ["blank", "  "],
    ["not a string", 42],
  ])(
    "keeps the ad server's name and image when the strategy returns %s",
    async (_, value) => {
      const strategy: StoryHydration = {
        fetcher: vi.fn(),
        matcher: vi.fn(),
        mapper: () =>
          ({ price: { price: 50 }, name: value, imageUrl: value }) as never,
      };

      const el = await mount(REQUIRED_ATTRIBUTES, (element) => {
        element.hydration = strategy;
      });

      expect(nameOf(el)).toBe(mockStory.product?.product_name);
      expect(imageOf(el)).toBe(mockStory.product?.image_url);
    },
  );

  it("shows add to cart once the price is fetched", async () => {
    const el = await mount(WITH_ACCOUNT);

    const panel = await openPanel(el);
    expect(panel?.querySelector(".product-add-to-cart")).not.toBeNull();
    expect(
      el.shadowRoot?.querySelector(".player .product-price > span")
        ?.textContent,
    ).toContain("99,90");
  });

  it("shows placeholders for the price and the panel's buttons while loading", async () => {
    hangUntilAborted();
    const el = await mount(WITH_ACCOUNT);

    expect(skeletonOf(el)).not.toBeNull();
    expect(priceOf(el)).toBeUndefined();
    expect(pill(el)?.getAttribute("aria-label")).toBe(
      mockStory.product?.product_name,
    );
    const panel = await openPanel(el);
    expect(panel?.querySelector(".product-add-to-cart")).toBeNull();
    expect(panel?.querySelector(".product-add-to-cart-loading")).not.toBeNull();
    expect(panel?.querySelector(".product-view")).toBeNull();
    expect(panel?.querySelector(".product-view-loading")).not.toBeNull();
  });

  it("uses the strategy set as a property", async () => {
    const strategy: StoryHydration = {
      fetcher: vi.fn(),
      matcher: vi.fn(),
      mapper: vi.fn(() => ({ price: { price: 50, listPrice: 70 } })),
    };

    const el = await mount(REQUIRED_ATTRIBUTES, (element) => {
      element.hydration = strategy;
    });

    expect(hydrateAdsMock.mock.calls[0][1]).toBe(strategy.fetcher);
    expect(strategy.mapper).toHaveBeenCalledTimes(1);
    expect(priceOf(el)).toBe("R$ 50,00");
    expect(
      pill(el)?.querySelector(".product-list-price")?.textContent?.trim(),
    ).toContain("70,00");
  });

  it("makes no product request with hydration=none", async () => {
    const el = await mount({ ...WITH_ACCOUNT, hydration: "none" });

    expect(hydrateAdsMock).not.toHaveBeenCalled();
    expect(priceOf(el)).toBe("R$ 129,90");
  });

  it("makes no product request when every Story is a link", async () => {
    const link = mockStories.find((story) => story.product === null)!;
    getRawAdsMock.mockResolvedValue(rawAdsWith([link]));

    await mount(WITH_ACCOUNT);

    expect(hydrateAdsMock).not.toHaveBeenCalled();
  });

  it("falls back to the ad server's price when the request fails", async () => {
    hydrateAdsMock.mockRejectedValue(new Error("HTTP error! status: 500"));

    const el = await mount(WITH_ACCOUNT);

    expect(priceOf(el)).toBe("R$ 129,90");
    expect(skeletonOf(el)).toBeNull();
    expect(
      (await openPanel(el))?.querySelector(".product-add-to-cart"),
    ).not.toBeNull();
    expect(consoleError).toHaveBeenCalledWith(
      `[${TAG_NAME}] Product request failed`,
      expect.any(Error),
    );
  });

  it("keeps the price of a sold out product, with a disabled button", async () => {
    catalog.offer.AvailableQuantity = 0;

    const el = await mount(WITH_ACCOUNT);

    expect(pill(el)?.querySelector(".product-sold-out")).toBeNull();
    expect(priceOf(el)).toBe("R$ 99,90");
    expect(pill(el)?.getAttribute("aria-label")?.replace(/\s/g, " ")).toBe(
      `${mockStory.product?.product_name}, R$ 99,90, Esgotado`,
    );

    const panel = await openPanel(el);
    const unavailable = panel?.querySelector<HTMLButtonElement>(
      ".product-unavailable",
    );
    expect(unavailable?.disabled).toBe(true);
    expect(unavailable?.textContent?.trim()).toBe("Produto indisponível");
    expect(panel?.querySelector(".product-add-to-cart")).toBeNull();
    expect(panel?.querySelector(".product-view")).not.toBeNull();
  });

  it("shows a product a custom strategy says can't be bought as sold out", async () => {
    const strategy: StoryHydration = {
      fetcher: vi.fn(),
      matcher: vi.fn(),
      mapper: () => ({ price: { price: 50 }, available: false }),
    };

    const el = await mount(REQUIRED_ATTRIBUTES, (element) => {
      element.hydration = strategy;
    });

    expect(priceOf(el)).toBe("R$ 50,00");
    expect(pill(el)?.getAttribute("aria-label")?.replace(/\s/g, " ")).toBe(
      `${mockStory.product?.product_name}, R$ 50,00, Esgotado`,
    );

    const panel = await openPanel(el);
    const unavailable = panel?.querySelector<HTMLButtonElement>(
      ".product-unavailable",
    );
    expect(unavailable?.disabled).toBe(true);
    expect(unavailable?.textContent?.trim()).toBe("Produto indisponível");
    expect(panel?.querySelector(".product-add-to-cart")).toBeNull();
  });

  it("shows the ad server's price for a sold out product priced 0", async () => {
    catalog.offer = { Price: 0, AvailableQuantity: 0 };

    const el = await mount(WITH_ACCOUNT);

    expect(priceOf(el)).toBe("R$ 129,90");
    expect(pill(el)?.getAttribute("aria-label")?.replace(/\s/g, " ")).toBe(
      `${mockStory.product?.product_name}, de R$ 159,90 por R$ 129,90, Esgotado`,
    );
  });

  it("shows only sold out for a product priced 0 with no ad server price", async () => {
    const story = mockStories.find(
      (item) =>
        item.product && Object.keys(item.product.product_metadata).length === 0,
    )!;
    getRawAdsMock.mockResolvedValue(rawAdsWith([story]));
    catalog.offer = { Price: 0, AvailableQuantity: 0 };

    const el = await mount(WITH_ACCOUNT);

    expect(priceOf(el)).toBeUndefined();
    expect(pill(el)?.getAttribute("aria-label")).toBe(
      `${story.product?.product_name}, Esgotado`,
    );
  });

  it("doesn't check availability with a strategy that can't tell", async () => {
    const strategy: StoryHydration = {
      fetcher: vi.fn(),
      matcher: vi.fn(),
      mapper: () => ({ price: { price: 50 } }),
    };

    const el = await mount(REQUIRED_ATTRIBUTES, (element) => {
      element.hydration = strategy;
    });

    expect(priceOf(el)).toBe("R$ 50,00");
    expect(
      (await openPanel(el))?.querySelector(".product-add-to-cart"),
    ).not.toBeNull();
  });

  it.each([
    ["no amount", { price: undefined }],
    ["NaN", { price: Number.NaN }],
    ["a string", { price: "49.9" }],
    ["a negative amount", { price: -1 }],
  ])(
    "falls back to the ad server's price when the strategy returns %s",
    async (_, price) => {
      const strategy: StoryHydration = {
        fetcher: vi.fn(),
        matcher: vi.fn(),
        mapper: () => ({ price }) as never,
      };

      const el = await mount(REQUIRED_ATTRIBUTES, (element) => {
        element.hydration = strategy;
      });

      expect(priceOf(el)).toBe("R$ 129,90");
    },
  );

  it.each([
    ["NaN", Number.NaN],
    ["the price", 50],
    ["below the price", 40],
  ])("drops a list price that is %s", async (_, listPrice) => {
    const strategy: StoryHydration = {
      fetcher: vi.fn(),
      matcher: vi.fn(),
      mapper: () => ({ price: { price: 50, listPrice } }),
    };

    const el = await mount(REQUIRED_ATTRIBUTES, (element) => {
      element.hydration = strategy;
    });

    expect(priceOf(el)).toBe("R$ 50,00");
    expect(pill(el)?.querySelector(".product-list-price")).toBeNull();
  });

  it.each([
    ["nothing", undefined],
    ["something else", "details"],
    ["an availability that isn't a boolean", { available: "no" }],
  ])(
    "shows the ad server's details when the mapper returns %s",
    async (_, value) => {
      const strategy: StoryHydration = {
        fetcher: vi.fn(),
        matcher: vi.fn(),
        mapper: () => value as never,
      };

      const el = await mount(REQUIRED_ATTRIBUTES, (element) => {
        element.hydration = strategy;
      });

      expect(nameOf(el)).toBe(mockStory.product?.product_name);
      expect(priceOf(el)).toBe("R$ 129,90");
      expect(
        (await openPanel(el))?.querySelector(".product-add-to-cart"),
      ).not.toBeNull();
    },
  );

  it("keeps the other products when the strategy throws for one", async () => {
    const error = new Error("broken mapper");
    const strategy: StoryHydration = {
      fetcher: vi.fn(),
      matcher: vi.fn(),
      mapper: vi
        .fn()
        .mockImplementationOnce(() => {
          throw error;
        })
        .mockReturnValue({ price: { price: 50 }, available: true }),
    };

    const products = await hydrateStoryProducts(
      REQUIRED_ATTRIBUTES.placement,
      mockStories,
      strategy,
      {} as Parameters<typeof hydrateStoryProducts>[3],
    );

    expect(products.has(mockStories[0].ad_id)).toBe(false);
    expect(products.get(mockStories[1].ad_id)).toEqual({
      price: { price: 50 },
      available: true,
    });
    expect(consoleError).toHaveBeenCalledWith(
      `[${TAG_NAME}] Product details failed for ad ${mockStories[0].ad_id}`,
      error,
    );
  });

  it("shows a price of 0 as the strategy returns it", async () => {
    catalog.offer.Price = 0;

    const el = await mount(WITH_ACCOUNT);

    expect(priceOf(el)).toBe("R$ 0,00");
    expect(
      (await openPanel(el))?.querySelector(".product-add-to-cart"),
    ).not.toBeNull();
  });

  it("falls back after hydration-timeout, without a log", async () => {
    hangUntilAborted();
    const el = await mount({ ...WITH_ACCOUNT, "hydration-timeout": "300" });
    expect(skeletonOf(el)).not.toBeNull();

    await new Promise((resolve) => setTimeout(resolve, 350));
    await flush(el);

    expect(skeletonOf(el)).toBeNull();
    expect(priceOf(el)).toBe("R$ 129,90");
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("ignores the prices of an earlier request", async () => {
    let resolveFirst!: (value: HydratedAds<object>) => void;
    hydrateAdsMock.mockImplementationOnce(
      () => new Promise((resolve) => (resolveFirst = resolve)),
    );
    const el = await mount(WITH_ACCOUNT);

    catalog.offer.Price = 10;
    el.setAttribute("user-id", "user-2");
    await flush(el);
    expect(priceOf(el)).toBe("R$ 10,00");

    catalog.offer.Price = 20;
    resolveFirst(hydrated([mockStory]));
    await flush(el);

    expect(priceOf(el)).toBe("R$ 10,00");
  });
});
