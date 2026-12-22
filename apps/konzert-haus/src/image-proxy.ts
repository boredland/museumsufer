import { createImageProxy } from "@museumsufer/core/image-proxy";
import { SCRAPE_DATA } from "./scrape-data";

/**
 * Derived from every `image_url` in the bundled scrape data, so the
 * allow-list stays in sync with whatever the scrapers actually emit.
 * Mirrors `apps/museumsufer/src/image-proxy.ts` — see the
 * project-image-proxy-allowlist note for context.
 */
const ALLOWED_HOSTS: ReadonlySet<string> = (() => {
  const hosts = new Set<string>();
  for (const e of SCRAPE_DATA.events) {
    if (!e.image_url) continue;
    try {
      hosts.add(new URL(e.image_url).hostname);
    } catch {}
  }
  return hosts;
})();

/** Thumbnails show at up to 168 CSS px; one width serves rows and heroes, 1x and 2x. */
export const IMAGE_WIDTH = 320;

export const { handleImageProxy, imageProxyUrl } = createImageProxy({
  userAgent: "konzert.haus/1.0 (+https://frankfurt.konzert.haus)",
  allowedHosts: ALLOWED_HOSTS,
  widths: [IMAGE_WIDTH],
  passthroughDisallowed: true,
});
