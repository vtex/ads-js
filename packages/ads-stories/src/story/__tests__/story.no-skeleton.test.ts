import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterEach,
  vi,
} from "vitest";
import { getRawAds, type RawAdsResponse } from "@vtex/ads-core";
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

describe(`${TAG_NAME} no-skeleton`, () => {
  beforeAll(() => {
    installDialogMocks();
    installMediaMocks();
    defineVtexAdsStoryCarousel();
  });

  beforeEach(() => {
    getRawAdsMock.mockReset();
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it("shows the skeleton by default while the request runs", async () => {
    getRawAdsMock.mockReturnValue(deferred().promise);
    const el = await mount();

    expect(el.noSkeleton).toBe(false);
    expect(rendersNothing(el)).toBe(false);
    expect(skeleton(el)).not.toBeNull();
  });

  it.each(["", "true"])(
    "renders nothing while the request runs with no-skeleton=%j",
    async (value) => {
      getRawAdsMock.mockReturnValue(deferred().promise);
      const el = await mount({ "no-skeleton": value });

      expect(el.noSkeleton).toBe(true);
      expect(rendersNothing(el)).toBe(true);
    },
  );

  it('keeps the skeleton with no-skeleton="false", as React 18 writes it', async () => {
    getRawAdsMock.mockReturnValue(deferred().promise);
    const el = await mount({ "no-skeleton": "false" });

    expect(el.noSkeleton).toBe(false);
    expect(skeleton(el)).not.toBeNull();
  });

  it("shows the Stories without a skeleton once they arrive", async () => {
    const response = deferred();
    getRawAdsMock.mockReturnValue(response.promise);
    const el = await mount({ "no-skeleton": "" });

    response.resolve(rawAdsWith(THREE));
    await flushRequest(el);

    expect(carousel(el)).not.toBeNull();
    expect(skeleton(el)).toBeNull();
  });

  it("renders nothing at all below min-quantity", async () => {
    const response = deferred();
    getRawAdsMock.mockReturnValue(response.promise);
    const el = await mount({ "no-skeleton": "", "min-quantity": "3" });

    expect(rendersNothing(el)).toBe(true);

    response.resolve(rawAdsWith(TWO));
    await flushRequest(el);

    expect(rendersNothing(el)).toBe(true);
  });
});
