import { afterEach, beforeEach, expect, test } from "bun:test";
import { createImageProxy, snapWidth } from "../src/image-proxy";

const originalFetch = globalThis.fetch;
const globals = globalThis as { caches?: unknown };
const originalCaches = globals.caches;
let resizes: unknown[] = [];

const proxy = createImageProxy({ userAgent: "test", allowedHosts: new Set(["a.test"]), widths: [320] });
const load = (query: string) =>
  proxy.handleImageProxy(
    new Request(`https://app.test/img/${encodeURIComponent("https://a.test/x.jpg")}${query}`),
  ) as Promise<Response>;

function stub(resizer: number): void {
  resizes = [];
  globalThis.fetch = (async (_url: string, init?: { cf?: { image?: unknown } }) => {
    const resize = init?.cf?.image;
    if (resize) resizes.push(resize);
    return new Response("bytes", {
      status: resize ? resizer : 200,
      headers: { "Content-Type": resize ? "image/webp" : "image/jpeg" },
    });
  }) as unknown as typeof fetch;
}

beforeEach(() => {
  globals.caches = { default: { match: async () => undefined, put: async () => undefined } };
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  globals.caches = originalCaches;
});

test("widths are rounded up to a listed one", () => {
  const snap = (raw: string | null) => snapWidth(raw, [144, 320]);
  expect(["72", "145", "2000", "0", "-5", "x", null].map(snap)).toEqual([144, 320, 320, 0, 0, 0, 0]);
  expect(snapWidth("144", [])).toBe(0);
});

test("an image is resized to the listed width", async () => {
  stub(200);
  const res = await load("?w=88");
  expect(res.headers.get("Content-Type")).toBe("image/webp");
  expect(res.headers.get("Cache-Control")).toContain("immutable");
  expect(resizes).toEqual([{ width: 320, format: "webp", quality: 80, fit: "scale-down" }]);
});

test("the original stands in for a failed resize for a day only", async () => {
  stub(429);
  const res = await load("?w=320");
  expect(res.headers.get("Content-Type")).toBe("image/jpeg");
  expect(res.headers.get("Cache-Control")).toBe("public, max-age=86400, s-maxage=86400");
});

test("without a width the original is served for good", async () => {
  stub(200);
  const res = await load("");
  expect(resizes).toEqual([]);
  expect(res.headers.get("Cache-Control")).toContain("immutable");
});
