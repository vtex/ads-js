import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { ReactiveController, ReactiveControllerHost } from "lit";
import {
  StoryEventsController,
  VIEW_DURATION_MS,
  type StoryTarget,
} from "../events-controller";
import {
  deliverQueued,
  installIntersectionObserverMock,
  intersect,
  observed,
} from "./intersection-observer.mock";
import type { EventIdentity } from "../../../utils/send-event";
import { mockStories } from "../../../story/__tests__/story.mock";

const stories = mockStories;

const beaconed = () =>
  vi.mocked(navigator.sendBeacon).mock.calls.map(([url]) => String(url));

/** Renders send the impressions of the Stories shown; with `views`, their
 * elements also count toward their views. */
function setup(identity: Partial<EventIdentity>, { views = false } = {}) {
  let controller: ReactiveController | undefined;
  let targets: StoryTarget[] = [];
  const host: ReactiveControllerHost = {
    addController: (c) => (controller = c),
    removeController: () => undefined,
    // Renders at once, where lit renders a microtask later.
    requestUpdate: () => controller?.hostUpdated?.(),
    updateComplete: Promise.resolve(true),
  };
  new StoryEventsController(host, {
    identity: () => identity,
    impressions: () => targets.map(([, story]) => story),
    viewTargets: () => (views ? targets : []),
  });
  controller?.hostConnected?.();
  return {
    /** Renders the host showing `shown`. */
    render: (shown: StoryTarget[] = targets) => {
      targets = shown;
      controller?.hostUpdated?.();
    },
    disconnect: () => controller?.hostDisconnected?.(),
    connect: () => controller?.hostConnected?.(),
  };
}

const cards = stories.map(
  (story) => [document.createElement("div"), story] as const,
);

describe("StoryEventsController", () => {
  beforeEach(() => {
    installIntersectionObserverMock();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("sends nothing without a session", () => {
    const { render } = setup({}, { views: true });

    render(cards.slice(0, 2));
    intersect(cards[0][0], 1);

    expect(beaconed()).toEqual([]);
  });

  it("sends the impression of every Story rendered, without watching them", () => {
    const { render } = setup({ sessionId: "s-1" });

    render(cards.slice(0, 2));
    render(cards.slice(0, 3));

    expect(observed()).toEqual([]);
    expect(beaconed()).toEqual(
      stories.slice(0, 3).map((story) => story.impression_url),
    );
  });

  it("sends nothing off the page, and the Stories rendered once it is back", () => {
    const { render, disconnect, connect } = setup({ sessionId: "s-1" });

    disconnect();
    render([cards[0]]);
    expect(beaconed()).toEqual([]);

    connect();
    expect(beaconed()).toEqual([stories[0].impression_url]);
  });

  it("stops watching for the view the elements the host no longer shows", () => {
    vi.useFakeTimers();
    const { render } = setup({ sessionId: "s-1" }, { views: true });

    render(cards.slice(0, 2));
    render([cards[2]]);
    intersect(cards[0][0], 1);
    vi.advanceTimersByTime(VIEW_DURATION_MS);

    expect(observed()).toEqual([cards[2][0]]);
    expect(beaconed()).not.toContain(stories[0].view_url);
  });

  it("ignores a view entry queued before it left the page", () => {
    vi.useFakeTimers();
    const { render, disconnect, connect } = setup(
      { sessionId: "s-1" },
      { views: true },
    );

    render([cards[0]]);
    disconnect();
    deliverQueued(cards[0][0], 1);
    connect();
    vi.advanceTimersByTime(VIEW_DURATION_MS);

    expect(beaconed()).not.toContain(stories[0].view_url);
  });
});
