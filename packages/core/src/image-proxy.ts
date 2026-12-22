/**
 * Edge-cached image proxy shared by five sibling apps (lichtspiel-haus,
 * konzert-haus, lehrhaus, ins-theater, landau-today).
 * museumsufer keeps its own implementation because its allow-list
 * is derived dynamically from the D1 database and it carries a
 * FETCH_PROXY_URL escape hatch the others don't need.
 *
 * Strategy:
 *  - Request shape: `/img/<url-encoded upstream URL>?w=NN`.
 *  - With `?w=NN`: Cloudflare resizes via `cf.image` on the subrequest (a
 *    Worker fetching its own `/cdn-cgi/image/` path gets a 403). If that fails,
 *    e.g. once the monthly quota is used up, the original is served for a day.
 *  - Each distinct width of an image counts against that quota, so an app
 *    lists its few `widths` and any other `?w=` is rounded up to one of them.
 *  - Without `?w=`: fetch the upstream directly with a CF-side 7-day
 *    edge cache.
 *  - Hostname must appear in the allow-list. Off-list hosts get a 403.
 *  - Successful non-resize responses are cached on `caches.default` for a year.
 *
 * `passthroughDisallowed` flips the behaviour of `imageProxyUrl` when
 * the caller asks for a URL that isn't in the allow-list:
 *  - `false` (default) → returns `undefined` so the caller can render
 *    a styled fallback (PosterCard pattern in lichtspiel-haus).
 *  - `true` → returns the original URL unchanged so the renderer keeps
 *    embedding the off-host image (legacy konzert-haus/lehrhaus pattern).
 */

/** Bump when the stored bytes for a URL change: `caches.default` outlives deploys. */
export const IMAGE_CACHE_VERSION = "2";
const YEAR_S = 31_536_000;
const DAY_S = 86_400;

/** Rounds a `?w=` value up to one of `widths`; 0 means "original size". */
export function snapWidth(raw: string | null, widths: readonly number[]): number {
  const width = parseInt(raw || "", 10) || 0;
  if (width <= 0 || widths.length === 0) return 0;
  return widths.find((w) => w >= width) ?? widths[widths.length - 1];
}

/** An original standing in for a failed resize gets another chance tomorrow. */
export function imageCacheControl(standIn: boolean): string {
  const maxAge = standIn ? DAY_S : YEAR_S;
  return `public, max-age=${maxAge}, s-maxage=${maxAge}${standIn ? "" : ", immutable"}`;
}

export interface ImageProxyOptions {
  /** Sent as the `User-Agent` header on upstream fetches. */
  userAgent: string;
  /** Hostnames we're allowed to proxy. Everything else gets 403. */
  allowedHosts: ReadonlySet<string>;
  /** Widths the markup asks for, ascending. Omit if the app shows no images. */
  widths?: readonly number[];
  /** See module docstring. Defaults to `false`. */
  passthroughDisallowed?: boolean;
}

export interface ImageProxy {
  handleImageProxy(req: Request): Promise<Response | null>;
  imageProxyUrl(originalUrl: string | undefined | null, width?: number): string | undefined;
}

export function createImageProxy(opts: ImageProxyOptions): ImageProxy {
  const { userAgent, allowedHosts, widths = [], passthroughDisallowed = false } = opts;

  async function handleImageProxy(req: Request): Promise<Response | null> {
    const url = new URL(req.url);
    const encoded = url.pathname.replace(/^\/img\//, "");
    if (!encoded) return null;

    let target: URL;
    try {
      target = new URL(decodeURIComponent(encoded));
    } catch {
      return new Response("bad url", { status: 400 });
    }
    if (!allowedHosts.has(target.hostname)) return new Response("forbidden host", { status: 403 });

    const width = snapWidth(url.searchParams.get("w"), widths);
    const cache = caches.default;
    const cacheUrl = new URL(url.pathname, url.origin);
    cacheUrl.searchParams.set("w", String(width));
    cacheUrl.searchParams.set("v", IMAGE_CACHE_VERSION);
    const cacheKey = new Request(cacheUrl.toString(), req);
    const cached = await cache.match(cacheKey);
    if (cached) return cached;

    let upstream: Response | null = null;
    let resized = false;
    try {
      if (width > 0) {
        upstream = await fetch(target.toString(), {
          headers: { "User-Agent": userAgent },
          cf: { image: { width, format: "webp", quality: 80, fit: "scale-down" } },
        });
        resized = upstream.ok;
      }
      if (!upstream?.ok) {
        upstream = await fetch(target.toString(), {
          headers: { "User-Agent": userAgent, Accept: "image/*" },
          cf: { cacheTtl: 86400 * 7, cacheEverything: true },
        });
      }
    } catch {
      return new Response("fetch failed", { status: 502 });
    }
    if (!upstream.ok) return new Response("upstream error", { status: 502 });
    const contentType = upstream.headers.get("Content-Type") || "image/jpeg";
    if (!contentType.startsWith("image/")) return new Response("not an image", { status: 400 });

    const body = await upstream.arrayBuffer();
    const responseHeaders: Record<string, string> = {
      "Content-Type": contentType,
      "Cache-Control": imageCacheControl(width > 0 && !resized),
      "Access-Control-Allow-Origin": "*",
    };
    const eTag = upstream.headers.get("ETag");
    if (eTag) responseHeaders.ETag = eTag;
    const response = new Response(body, { headers: responseHeaders });
    cache.put(cacheKey, response.clone());
    return response;
  }

  function imageProxyUrl(originalUrl: string | undefined | null, width?: number): string | undefined {
    if (!originalUrl) return undefined;
    try {
      const u = new URL(originalUrl);
      if (!allowedHosts.has(u.hostname)) return passthroughDisallowed ? originalUrl : undefined;
      const base = `/img/${encodeURIComponent(originalUrl)}`;
      return width ? `${base}?w=${width}` : base;
    } catch {
      return undefined;
    }
  }

  return { handleImageProxy, imageProxyUrl };
}
