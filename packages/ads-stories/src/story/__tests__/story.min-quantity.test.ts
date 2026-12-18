import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterEach,
  vi,
} from "vitest";
import { getRawAds, hydrateAds, type RawAdsResponse } from "@vtex/ads-core";
import {
  defineVtexAdsStoryCarousel,
  TAG_NAME,
  type VtexAdsStoryCarouselElement,
} from "../story";
import { TEST_IDS } from "../../test-ids";
import { installMediaMocks } from "../../components/media/__tests__/media.mock";
import { installDialogMocks } from "../../components/player/__tests__/dialog.mock";
import { mockStories, rawAdsWith, REQUIRED_ATTRIBUTES } from "./story.mock";

vi.mock("@vtex/ads-core", () => ({
  getRawAds: vi.fn(),
  hydrateAds: vi.fn(),
  intelligentSearchFetcher: vi.fn(),
  intelligentSearchMatcher: vi.fn(),
}));

const getRawAdsMock = vi.mocked(getRawAds);

const TWO = mockStories.slice(0, 2);
const THREE = mockStories.slice(0, 3);

async function flushRequest(el: VtexAdsStoryCarouselElement) {
  await el.updateComplete;
  await new Promise((resolve) => setTimeout(resolve));
  await el.updateComplete;
}

async function mount(attributes: Record<string, string> = {}) {
  const el = document.createElement(TAG_NAME);
  for (const [name, value] of Object.entries({
    ...REQUIRED_ATTRIBUTES,
    ...attributes,
  })) {
    el.setAttribute(name, value);
  }
  document.body.appendChild(el);
  await flushRequest(el);
  return el;
}

function deferred() {
  let resolve!: (value: RawAdsResponse) => void;
  const promise = new Promise<RawAdsResponse>((r) => (resolve = r));
  return { promise, resolve };
}

const byTestId = (el: VtexAdsStoryCarouselElement, id: string) =>
  el.shadowRoot?.querySelector(`[data-testid="${id}"]`);
const skeleton = (el: VtexAdsStoryCarouselElement) =>
  byTestId(el, TEST_IDS.skeleton);
const carousel = (el: VtexAdsStoryCarouselElement) =>
  byTestId(el, TEST_IDS.carousel);
const rendersNothing = (el: VtexAdsStoryCarouselElement) =>
  el.shadowRoot?.querySelector("[data-testid]") === null;

describe(`${TAG_NAME} min-quantity`, () => {
  beforeAll(() => {
    installDialogMocks();
    installMediaMocks();
    defineVtexAdsStoryCarousel();
  });

  beforeEach(() => {
    getRawAdsMock.mockReset();
    vi.mocked(hydrateAds).mockReset();
    vi.mocked(hydrateAds).mockResolvedValue({
      sponsoredProducts: { byPlacement: {}, failed: [] },
      stories: {},
    });
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it("shows a single Story without min-quantity", async () => {
    getRawAdsMock.mockResolvedValue(rawAdsWith([mockStories[0]]));
    const el = await mount();

    expect(carousel(el)).not.toBeNull();
  });

  it("renders nothing with fewer Stories than min-quantity", async () => {
    getRawAdsMock.mockResolvedValue(rawAdsWith(TWO));
    const el = await mount({ "min-quantity": "3" });

    expect(rendersNothing(el)).toBe(true);
    expect(navigator.sendBeacon).not.toHaveBeenCalled();
  });

  it("shows the Stories when as many as min-quantity come", async () => {
    getRawAdsMock.mockResolvedValue(rawAdsWith(THREE));
    const el = await mount({ "min-quantity": "3" });

    expect(rendersNothing(el)).toBe(false);
    expect(carousel(el)).not.toBeNull();
  });

  it("shows the Stories when more than min-quantity come", async () => {
    getRawAdsMock.mockResolvedValue(rawAdsWith(mockStories.slice(0, 4)));
    const el = await mount({ "min-quantity": "3" });

    expect(carousel(el)).not.toBeNull();
  });

  it.each(["0", "-2", "abc", "", "0.5", "Infinity"])(
    "treats min-quantity=%j as 1",
    async (value) => {
      getRawAdsMock.mockResolvedValue(rawAdsWith([mockStories[0]]));
      const el = await mount({ "min-quantity": value });

      expect(carousel(el)).not.toBeNull();
    },
  );

  it("still requests the default quantity", async () => {
    getRawAdsMock.mockResolvedValue(rawAdsWith(TWO));
    await mount({ "min-quantity": "3" });

    expect(getRawAdsMock.mock.calls[0][0].placements).toEqual({
      home_stories: { quantity: 8, types: ["story"] },
    });
  });

  it("doesn't ask for the products of Stories it doesn't show", async () => {
    getRawAdsMock.mockResolvedValue(rawAdsWith(TWO));
    await mount({ "min-quantity": "3", "account-name": "store" });

    expect(hydrateAds).not.toHaveBeenCalled();
  });

  it("shows the skeleton while the request runs, then nothing below the minimum", async () => {
    const response = deferred();
    getRawAdsMock.mockReturnValue(response.promise);
    const el = await mount({ "min-quantity": "3" });

    expect(skeleton(el)).not.toBeNull();

    response.resolve(rawAdsWith(TWO));
    await flushRequest(el);

    expect(rendersNothing(el)).toBe(true);
  });

  it("applies a new min-quantity to the next request, without requesting again", async () => {
    getRawAdsMock.mockResolvedValue(rawAdsWith(TWO));
    const el = await mount();
    expect(carousel(el)).not.toBeNull();

    el.setAttribute("min-quantity", "3");
    await flushRequest(el);

    expect(getRawAdsMock).toHaveBeenCalledTimes(1);
    expect(carousel(el)).not.toBeNull();

    el.setAttribute("placement", "other_stories");
    await flushRequest(el);

    expect(getRawAdsMock).toHaveBeenCalledTimes(2);
    expect(rendersNothing(el)).toBe(true);
  });

  it("keeps the minimum the request started with", async () => {
    const response = deferred();
    getRawAdsMock.mockReturnValue(response.promise);
    const el = await mount();

    el.setAttribute("min-quantity", "3");
    response.resolve(rawAdsWith(TWO));
    await flushRequest(el);

    expect(getRawAdsMock).toHaveBeenCalledTimes(1);
    expect(carousel(el)).not.toBeNull();
  });

  it("reads the minQuantity property", async () => {
    getRawAdsMock.mockResolvedValue(rawAdsWith(TWO));
    const el = document.createElement(TAG_NAME);
    el.minQuantity = 3;
    for (const [name, value] of Object.entries(REQUIRED_ATTRIBUTES)) {
      el.setAttribute(name, value);
    }
    document.body.appendChild(el);
    await flushRequest(el);

    expect(el.getAttribute("min-quantity")).toBeNull();
    expect(rendersNothing(el)).toBe(true);
  });
});
