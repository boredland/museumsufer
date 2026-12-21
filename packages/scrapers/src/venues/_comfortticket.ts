import { decodeEntities, slugify, stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";
import { resolveStageLabels } from "./_stage-labels";

const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

export const COMFORTTICKET_HEADERS: Record<string, string> = {
  "User-Agent": UA,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9",
  "Accept-Language": "de-DE,de;q=0.9",
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Upgrade-Insecure-Requests": "1",
};

const ITEM_RE = /<li\s+class="[^"]*(?:ringlet-performance|body performance)[^"]*"([\s\S]*?)<\/li>/g;
const DATA_URL_RE = /\bdata-url="([^"]+)"/i;
const TITLE_RE = /<div\s+class="attribute (?:performance|name[^"]*)">[\s\S]*?<span>([\s\S]*?)<\/span>/i;
const LOCATION_RE = /<div\s+class="attribute location">[\s\S]*?<span>([\s\S]*?)<\/span>/i;
const DATE_RE = /<div\s+class="attribute date">[\s\S]*?<span>([\s\S]*?)<\/span>/i;
const PRICE_RE = /<span\s+class="value">([\d,.]+)<\/span>/i;
const IMAGE_RE = /<div\s+class="attribute image[^"]*">[\s\S]*?<img\s+src="([^"]+)"/i;
const DESC_RE = /bx\.webshop\.ui\.Dialog\.DIALOG_OK_NO_ICON\(\s*`([\s\S]*?)`\s*\)/i;

export interface ComfortTicketScrapeOptions {
  sourceSlug: string;
  displayName: string;
  host: string;
  /** Matches the performance's location label by prefix: the shop appends
   *  a room ("LichtwarkTheater im KörberHaus"), and an exact match silently
   *  dropped every row once it did. */
  venueFilter?: string | null;
  defaultLabel?: string;
}

export async function scrapeComfortTicketVenue(opts: ComfortTicketScrapeOptions): Promise<VenueScrapeResult> {
  const pages = await fetchSpielplan(opts);
  const html = pages[0];

  const today = todayIso();
  const events: CanonicalScrapedEvent[] = [];
  const seen = new Set<string>();

  const matches = pages.flatMap((page) => [...page.matchAll(ITEM_RE)]);

  // If no direct performance matches, check for productions
  if (matches.length === 0) {
    const prodMatches = [...html.matchAll(/<li\s+class="[^"]*product[^"]*"([\s\S]*?)<\/li>/g)];
    const prodUrls: string[] = [];
    for (const pm of prodMatches) {
      const block = pm[1];
      const dataUrlMatch = block.match(DATA_URL_RE);
      const dataUrl = dataUrlMatch ? dataUrlMatch[1] : null;
      if (dataUrl?.includes("/produktion/")) {
        prodUrls.push(`https://${opts.host}${dataUrl}`);
      }
    }

    if (prodUrls.length > 0) {
      const allProdHtmls = await Promise.all(
        prodUrls.map(async (pUrl) => {
          try {
            const pRes = await fetch(pUrl, { headers: COMFORTTICKET_HEADERS });
            if (!pRes.ok) return "";
            return await pRes.text();
          } catch {
            return "";
          }
        }),
      );

      for (const prodHtml of allProdHtmls) {
        const pMatches = [...prodHtml.matchAll(ITEM_RE)];
        matches.push(...pMatches);
      }
    }
  }

  for (const m of matches) {
    const block = m[1];

    const dataUrlMatch = block.match(DATA_URL_RE);
    const dataUrl = dataUrlMatch ? dataUrlMatch[1] : null;
    if (!dataUrl) continue;

    const locationMatch = block.match(LOCATION_RE);
    const location = locationMatch ? cleanText(locationMatch[1]) : "";

    if (opts.venueFilter && !location.startsWith(opts.venueFilter)) continue;

    const titleMatch = block.match(TITLE_RE);
    const title = titleMatch ? cleanText(titleMatch[1]) : "";
    if (!title) continue;

    const dateMatch = block.match(DATE_RE);
    const dateStrRaw = dateMatch ? cleanText(dateMatch[1]) : ""; // e.g. "19.06.2026 19:30 Uhr"
    const parsedDateTime = parseDateTime(dateStrRaw);
    if (!parsedDateTime || parsedDateTime.date < today) continue;

    const priceMatch = block.match(PRICE_RE);
    const price = priceMatch ? parsePrice(priceMatch[1]) : null;

    const imageMatch = block.match(IMAGE_RE);
    const imageUrl = imageMatch ? imageMatch[1] : null;

    const descMatch = block.match(DESC_RE);
    const description = descMatch ? cleanText(descMatch[1]) : null;

    const showSlug = slugify(title);
    const sourceEventId = `${showSlug}|${parsedDateTime.date}|${parsedDateTime.time}`;
    if (seen.has(sourceEventId)) continue;
    seen.add(sourceEventId);

    events.push({
      source_event_id: sourceEventId,
      title,
      subtitle: description ? `${description.slice(0, 150)}...` : null,
      description,
      date: parsedDateTime.date,
      time: parsedDateTime.time,
      detail_url: `https://${opts.host}${dataUrl}`,
      ticket_url: `https://${opts.host}${dataUrl}`,
      image_url: imageUrl,
      price_min: price,
      price_max: null,
      performers: null,
      venue_room: location || null,
      raw_category: null,
      labels: resolveStageLabels({
        title,
        subtitle: description,
        defaultLabel: opts.defaultLabel ?? "stage:theater",
        confidence: 0.85,
      }),
    });
  }

  return { source_slug: opts.sourceSlug, display_name: opts.displayName, events };
}

/** Bounds a runaway pager; the Stäitsch shop had 12 pages for all its houses in Dec 2026. */
const MAX_PAGES = 30;
const LOCATION_OPTION_RE = /<input\s+data-type="locations"[^>]*\bname="([^"]+)"/g;
const LAST_PAGE_RE = /<button\s+class="page[^"]*"\s+data-page="(\d+)"/g;
const ACTIVE_PAGE_RE = /<button\s+class="page active"[^>]*>\s*(\d+)/;

/**
 * All pages of the shop's /de/spielplan. Bigger shops cut it at 24 rows and
 * keep page and filter in the server session: the page buttons POST to
 * `/setFilterData/RingletIndexFilterKey` and reload. With a `venueFilter` the
 * house is selected there too, so only its own pages are fetched.
 */
async function fetchSpielplan(opts: ComfortTicketScrapeOptions): Promise<string[]> {
  const base = `https://${opts.host}`;
  const cookies = new Map<string, string>();
  const request = async (path: string, init: RequestInit = {}): Promise<Response> => {
    const cookie = [...cookies].map(([k, v]) => `${k}=${v}`).join("; ");
    const res = await fetch(`${base}${path}`, {
      ...init,
      headers: { ...COMFORTTICKET_HEADERS, ...(cookie ? { Cookie: cookie } : {}), ...(init.headers as object) },
    });
    if (!res.ok) throw new Error(`comfortticket fetch failed: ${res.status} for ${opts.sourceSlug}`);
    for (const line of (res.headers as Headers & { getSetCookie(): string[] }).getSetCookie()) {
      const [, name, value] = line.match(/^([^=;]+)=([^;]*)/) ?? [];
      if (name) cookies.set(name, value);
    }
    return res;
  };
  const lastPage = (html: string) => Math.max(1, ...[...html.matchAll(LAST_PAGE_RE)].map((m) => Number(m[1])));

  const first = await (await request("/de/spielplan")).text();
  if (lastPage(first) === 1) return [first];

  const venue = opts.venueFilter;
  const locations = venue
    ? [...first.matchAll(LOCATION_OPTION_RE)].map((m) => decodeEntities(m[1])).filter((name) => name.startsWith(venue))
    : [];
  // The filter offers every house with dates on sale, so an absent one has none.
  if (venue && locations.length === 0) return [first];

  const pages: string[] = [];
  for (let page = 1, last = 1; page <= Math.min(last, MAX_PAGES); page++) {
    await request("/setFilterData/RingletIndexFilterKey", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
      body: JSON.stringify({ months: [], locations, events: [], queryText: "", sortBy: "0", activePage: page }),
    });
    const html = await (await request("/de/spielplan")).text();
    last = Math.max(last, lastPage(html));
    const active = Number(html.match(ACTIVE_PAGE_RE)?.[1] ?? 1);
    if (active !== page) throw new Error(`comfortticket: asked for page ${page}, got ${active} for ${opts.sourceSlug}`);
    pages.push(html);
  }
  return pages;
}

function parsePrice(raw: string | undefined): number | null {
  if (!raw) return null;
  const clean = raw.replace(/\./g, "").replace(",", ".");
  const parsed = parseFloat(clean);
  return Number.isFinite(parsed) ? parsed : null;
}

function cleanText(raw: string): string {
  return stripHtml(decodeEntities(raw)).replace(/\s+/g, " ").trim();
}

function parseDateTime(raw: string): { date: string; time: string } | null {
  // e.g. "19.06.2026 19:30 Uhr"
  const m = raw.match(/^(\d{2})\.(\d{2})\.(\d{4})\s+(\d{2}):(\d{2})\s*Uhr$/i);
  if (!m) return null;
  const day = m[1];
  const month = m[2];
  const year = m[3];
  const hour = m[4];
  const minute = m[5];
  return {
    date: `${year}-${month}-${day}`,
    time: `${hour}:${minute}`,
  };
}
