import { afterAll, beforeEach, expect, test } from "bun:test";
import { VENUE_SCRAPERS } from "@museumsufer/scrapers";
import { runHub } from "../src/runner";
import type { CanonicalEvent, EventHubData } from "../src/types";

const PROXY = { url: "https://proxy.test/", token: "t" };
const NOW = new Date("2026-12-22T08:00:00Z");
const SCRAPERS = VENUE_SCRAPERS as { slug: string; run: () => Promise<unknown> }[];
const registered = [...SCRAPERS];
const realFetch = globalThis.fetch;

/** Direct requests get a block page with a 200; the proxy gets the real page. */
let requests: string[] = [];
globalThis.fetch = (async (input: RequestInfo | URL) => {
  const url = String(input);
  requests.push(url.startsWith(PROXY.url) ? "proxy" : "direct");
  return new Response(url.startsWith(PROXY.url) ? "2026-12-30" : "<html>blocked</html>");
}) as typeof fetch;

beforeEach(() => {
  requests = [];
});
afterAll(() => {
  globalThis.fetch = realFetch;
  SCRAPERS.splice(0, SCRAPERS.length, ...registered);
});

function useScraper(onBlocked: "throw" | "empty"): void {
  SCRAPERS.splice(0, SCRAPERS.length, {
    slug: "venue",
    run: async () => {
      const date = (await (await fetch("https://venue.test/")).text()).match(/^\d{4}-\d{2}-\d{2}$/)?.[0];
      if (!date && onBlocked === "throw") throw new Error("markup changed");
      const event = { source_event_id: "1", title: "Show", date, lat: 50.11, lon: 8.68, labels: [] };
      return { source_slug: "venue", display_name: "Venue", events: date ? [event] : [] };
    },
  });
}

const EMPTY: EventHubData = { events: [], venueNames: {} };
const KNOWN: EventHubData = {
  events: [
    {
      id: "old",
      source_slug: "venue",
      source_event_id: "0",
      title: "Old",
      date: "2026-12-28",
      lat: 50.11,
      lon: 8.68,
      labels: [],
      first_seen_at: "2026-12-20",
      last_seen_at: "2026-12-20",
    } satisfies CanonicalEvent,
  ],
  venueNames: {},
};
const hub = (previous: EventHubData, proxy: typeof PROXY | null) =>
  runHub(previous, { now: NOW, proxy, skipEnrichment: true });

test("a scraper that throws on a block page is run again through the proxy", async () => {
  useScraper("throw");
  expect((await hub(EMPTY, PROXY)).events.map((e) => e.title)).toEqual(["Show"]);
  expect(requests).toEqual(["direct", "proxy"]);
});

test("a scraper that turns up empty is run again when upcoming events are on file", async () => {
  useScraper("empty");
  expect((await hub(KNOWN, PROXY)).events.map((e) => e.title)).toEqual(["Old", "Show"]);
  expect(requests).toEqual(["direct", "proxy"]);
});

test("a venue that was quiet before is left alone", async () => {
  useScraper("empty");
  expect((await hub(EMPTY, PROXY)).events).toEqual([]);
  expect(requests).toEqual(["direct"]);
});

test("without a proxy there is no second attempt", async () => {
  useScraper("throw");
  expect((await hub(KNOWN, null)).events.map((e) => e.title)).toEqual(["Old"]);
  expect(requests).toEqual(["direct"]);
});
