import { getProxyDomains } from "./museum-config";
import { SCRAPE_DATA } from "./scrape-data";
import { USER_AGENT } from "./shared";
import type { Env } from "./types";

const proxyDomains = getProxyDomains();

// Derived from every image_url in the bundled scrape data, so the allowlist
// stays in sync with whatever the scrapers actually produce. A host that
// isn't in the bundle isn't one of ours, so it's rejected.
const staticAllowedDomains = ((): ReadonlySet<string> => {
  const hosts = new Set<string>();
  const collect = (url: string | null | undefined): void => {
    if (!url) return;
    try {
      hosts.add(new URL(url).hostname);
    } catch {}
  };
  for (const m of SCRAPE_DATA.museums) collect(m.image_url);
  for (const e of SCRAPE_DATA.exhibitions) collect(e.image_url);
  for (const e of SCRAPE_DATA.events) collect(e.image_url);
  return hosts;
})();

function shouldProxy(imageUrl: string): boolean {
  try {
    const host = new URL(imageUrl).hostname;
    return proxyDomains.has(host) || [...proxyDomains].some((d) => host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

// Exact match only. The allowlist is derived from the very image_urls it
// gates, so every legitimate host is already in the set verbatim and the old
// `hostname.endsWith("." + d)` fallback admitted nothing extra — it only
// widened the proxy to every subdomain of every host a scraper had ever
// emitted. That is attacker-reachable in principle: hosts arrive from scraped
// third-party markup, so one venue moving its images to shared hosting
// (`cdn.example.s3.amazonaws.com`, a `*.wordpress.com` tenant) would silently
// turn the proxy into an open fetcher for that whole provider.
export function isDomainAllowed(hostname: string): boolean {
  return staticAllowedDomains.has(hostname);
}

/** Widths the markup asks for. Others are rounded up to one of these, so that
 *  made-up `?w=` values can't use up the zone's monthly transformation quota. */
const WIDTHS = [72, 112, 144, 200, 224, 320];

export function snapWidth(raw: string | null): number {
  const width = parseInt(raw || "", 10) || 0;
  if (width <= 0) return 0;
  return WIDTHS.find((w) => w >= width) ?? WIDTHS[WIDTHS.length - 1];
}

/** Bump when the stored bytes for a URL change: `caches.default` outlives deploys. */
const CACHE_VERSION = "2";
const YEAR_S = 31_536_000;
const DAY_S = 86_400;

export async function handleImageProxy(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/img/")) return null;

  const encodedUrl = url.pathname.slice(5);
  if (!encodedUrl) return null;

  let imageUrl: string;
  try {
    imageUrl = decodeURIComponent(encodedUrl).split(/\s+/)[0].trim().replace(/&amp;/g, "&");
    if (!imageUrl.startsWith("https://") && !imageUrl.startsWith("http://")) return null;

    const origin = new URL(imageUrl).hostname;
    if (!isDomainAllowed(origin)) {
      return new Response("Forbidden origin", { status: 403 });
    }
  } catch {
    return new Response("Bad URL", { status: 400 });
  }

  const width = snapWidth(url.searchParams.get("w"));

  const cache = caches.default;
  const cacheUrl = new URL(url.pathname, url.origin);
  cacheUrl.searchParams.set("w", String(width));
  cacheUrl.searchParams.set("v", CACHE_VERSION);
  const cacheKey = new Request(cacheUrl.toString(), request);

  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  try {
    let res: Response | null = null;
    let resized = false;

    if (width > 0) {
      // Cloudflare's own resizer. A public one (wsrv.nl) bans Workers, which
      // went unnoticed because the fallback below served the full-size original.
      res = await fetch(imageUrl, {
        headers: { "User-Agent": USER_AGENT },
        cf: { image: { width, format: "webp", quality: 80, fit: "scale-down" } },
      });
      resized = res.ok;
    }

    if (!res?.ok && !(env.FETCH_PROXY_URL && shouldProxy(imageUrl))) {
      res = await fetch(imageUrl, { headers: { "User-Agent": USER_AGENT } });
    }

    if (!res?.ok && env.FETCH_PROXY_URL) {
      const proxyUrl = `${env.FETCH_PROXY_URL}?url=${encodeURIComponent(imageUrl)}`;
      const headers: Record<string, string> = {};
      if (env.FETCH_PROXY_TOKEN) headers.Authorization = `Bearer ${env.FETCH_PROXY_TOKEN}`;
      res = await fetch(proxyUrl, { headers });
    }
    if (!res?.ok) {
      return new Response("Upstream error", { status: 502 });
    }

    const contentType = res.headers.get("Content-Type") || "image/jpeg";
    if (!contentType.startsWith("image/")) {
      return new Response("Not an image", { status: 400 });
    }

    const body = await res.arrayBuffer();
    // An original standing in for a failed resize gets another chance tomorrow.
    const maxAge = width > 0 && !resized ? DAY_S : YEAR_S;
    const responseHeaders: Record<string, string> = {
      "Content-Type": contentType,
      "Cache-Control": `public, max-age=${maxAge}, s-maxage=${maxAge}${maxAge === YEAR_S ? ", immutable" : ""}`,
      "Access-Control-Allow-Origin": "*",
    };

    // Preserve cache headers from upstream to enable conditional requests
    const eTag = res.headers.get("ETag");
    if (eTag) responseHeaders.ETag = eTag;
    const lastModified = res.headers.get("Last-Modified");
    if (lastModified) responseHeaders["Last-Modified"] = lastModified;

    const response = new Response(body, {
      headers: responseHeaders,
    });

    cache.put(cacheKey, response.clone());
    return response;
  } catch {
    return new Response("Fetch failed", { status: 502 });
  }
}
