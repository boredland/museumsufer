import { expect, mock, test } from "bun:test";
import { todayIso } from "@museumsufer/core/date";
import { SCRAPE_DATA } from "../src/scrape-data";

mock.module("cloudflare:workers", () => ({
  WorkerEntrypoint: class {
    constructor(
      readonly ctx: unknown,
      readonly env: unknown,
    ) {}
  },
}));
Object.assign(globalThis, { caches: { default: { match: async () => undefined, put: async () => undefined } } });

const PAYLOAD = "</script><img src=x onerror=alert(1)>";

test("scraped text cannot break out of a script tag", async () => {
  const ffm = SCRAPE_DATA.museums.find((m) => !m.city);
  SCRAPE_DATA.events.unshift({ id: 1, museum_id: ffm?.id ?? 0, title: PAYLOAD, date: todayIso() });
  const worker = await import("../src/index");
  const env = {} as never;
  const ctx = { waitUntil() {}, passThroughOnException() {} } as Record<string, unknown>;
  ctx.exports = {
    HostCache: () => ({ fetch: (r: Request) => new worker.HostCache(ctx as never, env).fetch(r) }),
  };
  for (const path of ["/", "/partial/content"]) {
    const res = await worker.default.fetch(new Request(`https://museumsufer.app${path}`), env, ctx as never);
    const html = await res.text();
    expect(res.status).toBe(200);
    // Booleans, so a failure does not dump the whole page.
    expect(html.includes("\\u003c/script>\\u003cimg src=x")).toBe(true);
    expect(html.includes(PAYLOAD)).toBe(false);
  }
});
