import { afterEach, beforeEach, expect, test } from "bun:test";
import { handleImageProxy, snapWidth } from "../src/image-proxy";
import { SCRAPE_DATA } from "../src/scrape-data";
import type { Env } from "../src/types";

const image = SCRAPE_DATA.exhibitions.find((e) => e.image_url?.startsWith("https://"))?.image_url as string;
const originalFetch = globalThis.fetch;
const globals = globalThis as { caches?: unknown };
const originalCaches = globals.caches;
let requests: { url: string; image: unknown }[] = [];

/** `resizer` / `origin`: status each route answers with. */
function stub(resizer: number, origin: number): void {
  requests = [];
  globalThis.fetch = (async (input: string, init?: { cf?: { image?: unknown } }) => {
    const resize = init?.cf?.image;
    requests.push({ url: input, image: resize });
    return new Response("bytes", {
      status: resize ? resizer : origin,
      headers: { "Content-Type": resize ? "image/webp" : "image/jpeg" },
    });
  }) as unknown as typeof fetch;
}

const load = (width: string) =>
  handleImageProxy(
    new Request(`https://museumsufer.app/img/${encodeURIComponent(image)}?w=${width}`),
    {} as Env,
  ) as Promise<Response>;

beforeEach(() => {
  globals.caches = { default: { match: async () => undefined, put: async () => undefined } };
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  globals.caches = originalCaches;
});

test("widths are rounded up to one the markup uses", () => {
  expect(["72", "73", "320", "2000", "0", "-5", "x", null].map(snapWidth)).toEqual([72, 112, 320, 320, 0, 0, 0, 0]);
});

test("a thumbnail comes from the resizer and is kept for good", async () => {
  stub(200, 200);
  const res = await load("72");
  expect(res.headers.get("Content-Type")).toBe("image/webp");
  expect(res.headers.get("Cache-Control")).toContain("immutable");
  expect(requests).toHaveLength(1);
  expect(requests[0].image).toMatchObject({ width: 72, format: "webp" });
});

test("the original stands in for a failed resize for a day only", async () => {
  stub(403, 200);
  const res = await load("72");
  expect(res.status).toBe(200);
  expect(res.headers.get("Cache-Control")).toBe("public, max-age=86400, s-maxage=86400");
});

test("an unreachable image is an error", async () => {
  stub(403, 404);
  expect((await load("72")).status).toBe(502);
});
