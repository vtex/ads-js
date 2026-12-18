import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterEach,
  vi,
} from "vitest";
import { getRawAds, type StoryAdDetail } from "@vtex/ads-core";
import {
  defineVtexAdsStoryCarousel,
  TAG_NAME,
  type VtexAdsStoryCarouselElement,
} from "../story";
import { RENDERED_SIDE } from "../../components/carousel";
import { VIEW_DURATION_MS, VIEW_THRESHOLD } from "../../components/events";
import {
  installIntersectionObserverMock,
  intersect,
  intersectAll,
  observed,
} from "../../components/events/__tests__/intersection-observer.mock";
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

const [story1, story2, story3, linkStory] = mockStories;

/** The URLs beaconed so far, in order. */
const beaconed = () =>
  vi.mocked(navigator.sendBeacon).mock.calls.map(([url]) => String(url));

const beaconedOf = (kind: string) =>
  beaconed().filter((url) => url.includes(`/${kind}/`));

async function flushRequest(el: VtexAdsStoryCarouselElement) {
  await el.updateComplete;
  await new Promise((resolve) => setTimeout(resolve));
  await el.updateComplete;
}

async function mount(
  stories: StoryAdDetail[],
  attributes: Record<string, string> = REQUIRED_ATTRIBUTES,
) {
  getRawAdsMock.mockResolvedValue(rawAdsWith(stories));
  const el = document.createElement(TAG_NAME);
  for (const [name, value] of Object.entries(attributes)) {
    el.setAttribute(name, value);
  }
  document.body.appendChild(el);
  await flushRequest(el);
  return el;
}

const query = <E extends Element = HTMLElement>(
  el: VtexAdsStoryCarouselElement,
  selector: string,
) => el.shadowRoot?.querySelector<E>(selector) ?? null;

/** Plays the rendered videos: jsdom doesn't autoplay. */
async function playVideos(el: VtexAdsStoryCarouselElement) {
  for (const video of el.shadowRoot?.querySelectorAll("video") ?? []) {
    await video.play();
  }
  await el.updateComplete;
}

async function click(el: VtexAdsStoryCarouselElement, selector: string) {
  const target = query(el, selector);
  if (!target) throw new Error(`Nothing matches ${selector}`);
  target.click();
  await el.updateComplete;
  await el.updateComplete;
}

describe(`${TAG_NAME} events`, () => {
  beforeAll(() => {
    installDialogMocks();
    installMediaMocks();
    defineVtexAdsStoryCarousel();
  });

  beforeEach(() => {
    getRawAdsMock.mockReset();
    installIntersectionObserverMock();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  describe("impression", () => {
    const allImpressions = [
      story1.impression_url,
      story2.impression_url,
      story3.impression_url,
    ];

    it("sends every Story's impression once the carousel renders, with no card on screen", async () => {
      await mount([story1, story2, story3]);

      expect(beaconedOf("impression")).toEqual(allImpressions);
    });

    it("includes the Stories whose cards are hidden at the ends", async () => {
      const el = await mount([story1, story2, story3]);

      expect(
        el.shadowRoot?.querySelectorAll(".slide[data-hidden]").length,
      ).toBeGreaterThan(0);
      expect(beaconedOf("impression")).toEqual(allImpressions);
    });

    it("includes the Stories without a card on the page", async () => {
      // More Stories than the rolling layout keeps on the page.
      const many = Array.from({ length: 2 * RENDERED_SIDE + 2 }, (_, i) => ({
        ...story1,
        ad_id: `many-${i}`,
        impression_url: `${story1.impression_url}-many-${i}`,
      }));
      const el = await mount(many, {
        ...REQUIRED_ATTRIBUTES,
        quantity: String(many.length),
      });

      expect(el.shadowRoot?.querySelectorAll(".slide").length).toBeLessThan(
        many.length,
      );
      expect(beaconedOf("impression")).toEqual(
        many.map((story) => story.impression_url),
      );
    });

    it("sends each one once, whatever the carousel or the player do", async () => {
      const el = await mount([story1, story2, story3]);
      await click(el, ".slide[data-active] .card-open");
      await click(el, ".player-next");
      await click(el, ".player-close");
      intersectAll();

      expect(beaconedOf("impression")).toEqual(allImpressions);
    });

    it("posts the session and the user", async () => {
      await mount([story1], { ...REQUIRED_ATTRIBUTES, "user-id": "user-9" });

      const blob = vi.mocked(navigator.sendBeacon).mock.calls[0][1] as Blob;
      expect(JSON.parse(await blob.text())).toEqual({
        session_id: REQUIRED_ATTRIBUTES["session-id"],
        user_id: "user-9",
      });
    });

    it("sends it once per session, even when the Stories come again", async () => {
      const el = await mount([story1, story2]);
      expect(beaconedOf("impression")).toHaveLength(2);

      el.setAttribute("quantity", "4");
      await flushRequest(el);
      expect(beaconedOf("impression")).toHaveLength(2);

      el.setAttribute("session-id", "session-2");
      await flushRequest(el);
      expect(beaconedOf("impression")).toHaveLength(4);
    });

    it("sends only the new Story's impression when a later request adds one", async () => {
      const el = await mount([story1, story2]);

      getRawAdsMock.mockResolvedValue(rawAdsWith([story1, story2, story3]));
      el.setAttribute("quantity", "3");
      await flushRequest(el);

      expect(beaconedOf("impression")).toEqual(allImpressions);
    });

    it("sends nothing without Stories", async () => {
      await mount([]);

      expect(beaconed()).toEqual([]);
    });

    it("sends nothing for a Story without a valid impression URL", async () => {
      await mount([{ ...story1, impression_url: "" }, story2]);

      expect(beaconedOf("impression")).toEqual([story2.impression_url]);
    });

    it("sends them all without IntersectionObserver too", async () => {
      vi.stubGlobal("IntersectionObserver", undefined);
      await mount([story1, story2]);

      expect(beaconedOf("impression")).toEqual([
        story1.impression_url,
        story2.impression_url,
      ]);
    });
  });

  describe("click", () => {
    it("sends the click on the first touch on the card, once", async () => {
      const el = await mount([story1]);

      await click(el, ".card-open");
      await click(el, ".card-product");

      expect(beaconedOf("click")).toEqual([story1.click_url]);
    });

    it("counts a touch on the product", async () => {
      const el = await mount([story1]);

      await click(el, ".carousel .card-product");

      expect(beaconedOf("click")).toEqual([story1.click_url]);
    });

    it("counts a touch on the call to action", async () => {
      const el = await mount([linkStory]);
      const cta = query<HTMLAnchorElement>(el, ".carousel .card-cta");
      // jsdom would try to navigate.
      cta?.addEventListener("click", (event) => event.preventDefault());

      await click(el, ".carousel .card-cta");

      expect(beaconedOf("click")).toEqual([linkStory.click_url]);
    });

    it("counts a touch on a card without the highlight, for its Story", async () => {
      const el = await mount([story1, story2, story3]);

      await click(
        el,
        ".slide:not([data-active]):not([data-hidden]) .card-open",
      );

      expect(beaconedOf("click")).toHaveLength(1);
      expect(beaconedOf("click")[0]).not.toBe(story1.click_url);
    });

    it.each([
      ["video", ".player .player-stage > .card video"],
      ["play button", ".player-toggle"],
      ["sound button", ".player-sound"],
      ["product", ".player .product-summary"],
    ])(
      "counts a click on the player's %s, for the Story it shows",
      async (_, selector) => {
        const el = await mount([story1, story2]);
        await click(el, ".slide[data-active] .card-open");
        // The next Story, reached in the player: no touch on its card.
        await click(el, ".player-next");
        expect(beaconedOf("click")).toEqual([story1.click_url]);

        await click(el, selector);

        expect(beaconedOf("click")).toEqual([
          story1.click_url,
          story2.click_url,
        ]);
      },
    );

    it("doesn't count the player's previous, next or close", async () => {
      const el = await mount([story1, story2, story3]);
      await click(el, ".slide[data-active] .card-open");

      await click(el, ".player-next");
      await click(el, ".player-next");
      await click(el, ".player-previous");
      await click(el, ".player-close");

      expect(beaconedOf("click")).toEqual([story1.click_url]);
    });
  });

  describe("view", () => {
    const activeCard = (el: VtexAdsStoryCarouselElement) =>
      query(
        el,
        '.carousel[data-layout="solo"] > .card, .slide[data-active] > .card',
      );

    it("sends the view after half the card stayed on screen for 2 s", async () => {
      const el = await mount([story1]);
      await playVideos(el);
      vi.useFakeTimers();

      intersect(activeCard(el), 0.5);
      vi.advanceTimersByTime(VIEW_DURATION_MS - 1);
      expect(beaconedOf("view")).toEqual([]);

      vi.advanceTimersByTime(1);
      expect(beaconedOf("view")).toEqual([story1.view_url]);
    });

    it("starts over when the card leaves the screen before 2 s", async () => {
      const el = await mount([story1]);
      await playVideos(el);
      vi.useFakeTimers();
      const card = activeCard(el);

      intersect(card, 1);
      vi.advanceTimersByTime(VIEW_DURATION_MS - 100);
      intersect(card, 0.4);
      vi.advanceTimersByTime(VIEW_DURATION_MS);
      expect(beaconedOf("view")).toEqual([]);

      intersect(card, 0.8);
      vi.advanceTimersByTime(VIEW_DURATION_MS);
      expect(beaconedOf("view")).toEqual([story1.view_url]);
    });

    it("sends it once, and stops watching the Story", async () => {
      const el = await mount([story1]);
      await playVideos(el);
      vi.useFakeTimers();
      const card = activeCard(el);

      intersect(card, 1);
      vi.advanceTimersByTime(VIEW_DURATION_MS);
      intersect(card, 0);
      intersect(card, 1);
      vi.advanceTimersByTime(VIEW_DURATION_MS);

      expect(beaconedOf("view")).toEqual([story1.view_url]);
      expect(observed(VIEW_THRESHOLD)).not.toContain(card);
    });

    it("stops the count while the page is hidden", async () => {
      const el = await mount([story1]);
      await playVideos(el);
      vi.useFakeTimers();
      const hidden = vi.spyOn(document, "hidden", "get");

      intersect(activeCard(el), 1);
      vi.advanceTimersByTime(VIEW_DURATION_MS - 100);
      hidden.mockReturnValue(true);
      document.dispatchEvent(new Event("visibilitychange"));
      vi.advanceTimersByTime(VIEW_DURATION_MS);
      expect(beaconedOf("view")).toEqual([]);

      hidden.mockReturnValue(false);
      document.dispatchEvent(new Event("visibilitychange"));
      vi.advanceTimersByTime(VIEW_DURATION_MS);
      expect(beaconedOf("view")).toEqual([story1.view_url]);
    });

    it("watches only the cards on screen, not the hidden ones", async () => {
      const el = await mount([story1, story2, story3], {
        ...REQUIRED_ATTRIBUTES,
        "inactive-autoplay": "",
      });
      await playVideos(el);

      const hiddenCards = [
        ...(el.shadowRoot?.querySelectorAll(".slide[data-hidden] > .card") ??
          []),
      ];
      const shownCards = [
        ...(el.shadowRoot?.querySelectorAll(
          ".slide:not([data-hidden]) > .card",
        ) ?? []),
      ];

      expect(hiddenCards.length).toBeGreaterThan(0);
      expect(observed(VIEW_THRESHOLD)).toEqual(
        expect.arrayContaining(shownCards),
      );
      for (const card of hiddenCards)
        expect(observed(VIEW_THRESHOLD)).not.toContain(card);
    });

    it("counts the view of the Story shown in the player", async () => {
      const el = await mount([story1, story2]);
      await click(el, ".slide[data-active] .card-open");
      await click(el, ".player-next");
      await playVideos(el);
      vi.useFakeTimers();

      intersect(query(el, ".player .player-stage > .card"), 1);
      vi.advanceTimersByTime(VIEW_DURATION_MS);

      expect(beaconedOf("view")).toEqual([story2.view_url]);
    });

    it("stops watching when the element leaves the page", async () => {
      const el = await mount([story1]);
      await playVideos(el);
      vi.useFakeTimers();

      intersect(activeCard(el), 1);
      el.remove();
      vi.advanceTimersByTime(VIEW_DURATION_MS);

      expect(beaconedOf("view")).toEqual([]);
      expect(observed(VIEW_THRESHOLD)).toEqual([]);
    });

    it("watches the card again after the element moves on the page", async () => {
      const el = await mount([story1, story2, story3]);
      await playVideos(el);

      el.remove();
      document.body.appendChild(el);
      await el.updateComplete;
      vi.useFakeTimers();

      expect(observed(VIEW_THRESHOLD)).toContain(activeCard(el));
      intersect(activeCard(el), 1);
      vi.advanceTimersByTime(VIEW_DURATION_MS);
      expect(beaconedOf("view")).toEqual([story1.view_url]);
    });

    it("doesn't count a card showing only its cover", async () => {
      const el = await mount([story1, story2, story3]);
      await playVideos(el);

      const covers = [
        ...(el.shadowRoot?.querySelectorAll(
          ".slide:not([data-active]):not([data-hidden]) > .card",
        ) ?? []),
      ];

      expect(covers.length).toBeGreaterThan(0);
      for (const card of covers) {
        expect(card.querySelector("video")).toBeNull();
        expect(observed(VIEW_THRESHOLD)).not.toContain(card);
      }
      expect(observed(VIEW_THRESHOLD)).toContain(activeCard(el));
    });

    it("counts only while the video plays, starting over after a pause", async () => {
      const el = await mount([story1]);
      vi.useFakeTimers();
      // The highlighted card's video starts when the cards show.
      const card = activeCard(el);
      expect(card?.querySelector("video")?.paused).toBe(false);
      expect(observed(VIEW_THRESHOLD)).toContain(card);

      intersect(card, 1);
      vi.advanceTimersByTime(VIEW_DURATION_MS - 100);

      card?.querySelector("video")?.pause();
      await el.updateComplete;
      expect(observed(VIEW_THRESHOLD)).not.toContain(card);
      vi.advanceTimersByTime(VIEW_DURATION_MS);
      expect(beaconedOf("view")).toEqual([]);

      await playVideos(el);
      intersect(card, 1);
      vi.advanceTimersByTime(VIEW_DURATION_MS);
      expect(beaconedOf("view")).toEqual([story1.view_url]);
    });

    it("sends no view without IntersectionObserver", async () => {
      vi.stubGlobal("IntersectionObserver", undefined);
      const el = await mount([story1]);
      await playVideos(el);
      vi.useFakeTimers();

      vi.advanceTimersByTime(VIEW_DURATION_MS * 2);

      expect(beaconedOf("view")).toEqual([]);
    });
  });
});
