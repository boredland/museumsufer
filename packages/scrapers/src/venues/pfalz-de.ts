import { classifyLandauByText } from "@museumsufer/classify";
import { decodeEntities, stripHtml, todayIso, truncate } from "@museumsufer/core";
import PQueue from "p-queue";
import { type ProxyConfig, proxyFetch } from "../proxy";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";
import { PFALZ_ELSEWHERE, PFALZ_NEXT_DATE } from "./_pfalz-de-index";

/**
 * Pfalz tourism portal (TYPO3 since December 2026). The site has 1,300+ events
 * region-wide, but only the Landau-area ones belong here. The sitemap lists
 * every event URL, yet neither it nor the URL says where an event takes place
 * (slugs are cut at ~35 characters), and reading all pages takes minutes.
 *
 * So the committed `_pfalz-de-index.ts` records what earlier reads found:
 * pages outside the area are skipped for good, local ones until their next
 * date comes within the horizon. Pages the index doesn't know are always read,
 * so a stale index costs requests, not events. Refresh it now and then with
 * `bun scripts/refresh-pfalz-index.ts` (see there).
 *
 * Each detail page carries an `Event` JSON-LD block with the address. Dates
 * come from the page's info box: "Nächster Termin" plus a "Weitere Termine"
 * list. Recurring events (Wochenmärkte etc.) emit one canonical event per
 * occurrence in the next OCCURRENCE_HORIZON_DAYS so the date strip lights up
 * correctly; occurrences beyond the horizon are dropped to keep the bundle
 * small.
 */

const SOURCE_SLUG = "pfalz-de";
const SITEMAP_INDEX_URL = "https://www.pfalz.de/sitemap.xml";
const UA = "museumsufer event-hub crawler / contact: jonas@bgdlabs.com";
const OCCURRENCE_HORIZON_DAYS = 30;
const FETCH_CONCURRENCY = 6;
// More unknown pages than this and a run may no longer fit the budget.
const STALE_INDEX_WARNING = 150;
// Both budgets must stay under the hub's 90s per-scraper timeout, or the run
// is killed before the partial-result path below can return anything.
const OVERALL_BUDGET_MS = 70_000;
// Neither transport is reliably available: pfalz.de drops some direct fetches
// (a hang, not a refusal), while the fetch proxy currently 502s on this origin.
// So the sitemap fetch doubles as a transport probe — see resolveTransport —
// and the cap guards against whichever side stalls.
const SITEMAP_TIMEOUT_MS = 30_000;

const CITY_ALLOWLIST = new Set([
  "Birkweiler",
  "Ranschbach",
  "Frankweiler",
  "Siebeldingen",
  "Leinsweiler",
  "Eschbach",
  "Bornheim",
  "Knöringen",
  "Roschbach",
  "Hainfeld",
  "Edesheim",
  "Rhodt unter Rietburg",
  "Weyher",
  "Weyher in der Pfalz",
  "Burrweiler",
  "Gleisweiler",
  "Kirrweiler",
  "Maikammer",
  "St. Martin",
  "Sankt Martin",
  "Hambach an der Weinstraße",
  "Haardt",
  "Mußbach",
  "Diedesfeld",
  "Gimmeldingen",
  "Königsbach",
  "Lachen-Speyerdorf",
  "Geinsheim",
  "Duttweiler",
]);

// Spelled many ways: "Landau/Pfalz", "Landau - Dammheim", "Neustadt/Weinstr.".
const CITY_PREFIXES = ["Landau", "Neustadt", "Edenkoben"];

export function isLocalCity(city: string | undefined): boolean {
  if (!city) return false;
  if (CITY_ALLOWLIST.has(city)) return true;
  return CITY_PREFIXES.some((p) => city.startsWith(p));
}

export interface Occurrence {
  date: string;
  time: string | null;
}

export interface DetailPage {
  slug: string;
  url: string;
  title: string;
  occurrences: Occurrence[];
  venue?: string;
  city?: string;
  imageUrl?: string;
  description?: string;
}

export async function scrapePfalzDe(proxy: ProxyConfig | null = null): Promise<VenueScrapeResult> {
  // The budget aborts in-flight and queued detail fetches; scrapeInner then
  // returns whatever it had already parsed. Racing an abort handler against it
  // would discard exactly that partial result.
  const events = await scrapeInner(AbortSignal.timeout(OVERALL_BUDGET_MS), proxy);
  return { source_slug: SOURCE_SLUG, display_name: "Pfalz Tourismus", events };
}

async function scrapeInner(budget: AbortSignal, proxy: ProxyConfig | null): Promise<CanonicalScrapedEvent[]> {
  const { urls, transport } = await resolveTransport(proxy);
  const today = todayIso();
  const horizon = addDaysIso(today, OCCURRENCE_HORIZON_DAYS);
  const candidates = selectPages(urls, horizon);

  const detailPages = await fetchAllDetailPages(candidates, budget, transport);
  if (detailPages.length === 0) throw new Error(`none of ${candidates.length} event pages could be read`);

  const events: CanonicalScrapedEvent[] = [];
  for (const page of detailPages) {
    if (!isLocalCity(page.city)) continue;
    for (const ev of expandOccurrences(page, today, horizon)) {
      events.push(ev);
    }
  }
  return events;
}

/** Known local pages first, so that a run cut short by the budget loses
 *  unknown pages rather than events we know of. */
function selectPages(urls: string[], horizon: string): string[] {
  const due: string[] = [];
  const unknown: string[] = [];
  for (const url of urls) {
    const slug = slugOf(url);
    if (!slug || PFALZ_ELSEWHERE.has(slug)) continue;
    const next = PFALZ_NEXT_DATE[slug];
    if (next === undefined) unknown.push(url);
    else if (next <= horizon) due.push(url);
  }
  if (unknown.length > STALE_INDEX_WARNING) {
    console.warn(`pfalz-de: ${unknown.length} pages missing from the index, run scripts/refresh-pfalz-index.ts`);
  }
  return [...due, ...unknown];
}

/**
 * Fetch the sitemap over both transports at once and keep whichever answers
 * first — that one then serves the detail fetches.
 *
 * Both are unreliable in different ways: direct fetches hang (the origin drops
 * the connection rather than refusing it) and the fetch proxy currently 502s on
 * this origin, and which one is failing changes between runs. Trying them in
 * series means the bad one burns its full 30s timeout before the good one
 * starts, which can exhaust OVERALL_BUDGET_MS on its own; racing costs one
 * extra request and bounds the wait at the faster transport.
 */
async function resolveTransport(proxy: ProxyConfig | null): Promise<{ urls: string[]; transport: ProxyConfig | null }> {
  const attempts: Array<ProxyConfig | null> = proxy ? [proxy, null] : [null];
  const races = attempts.map(async (transport) => {
    const urls = await fetchSitemapUrls(transport);
    // Reject so Promise.any skips this transport and waits for the other.
    if (urls.length === 0) throw new Error("empty sitemap");
    return { urls, transport };
  });
  try {
    return await Promise.any(races);
  } catch {
    throw new Error("event sitemap unavailable via proxy and direct");
  }
}

export async function fetchSitemapUrls(proxy: ProxyConfig | null): Promise<string[]> {
  try {
    const index = await fetchTextWithTimeout(SITEMAP_INDEX_URL, SITEMAP_TIMEOUT_MS, proxy);
    const sitemaps = extractLocs(index).filter((u) => u.startsWith("https://www.pfalz.de/veranstaltungen-sitemap/"));
    const pages = await Promise.all(sitemaps.map((u) => fetchTextWithTimeout(u, SITEMAP_TIMEOUT_MS, proxy)));
    // A missing page would silently drop a third of the events.
    if (pages.includes(null)) throw new Error("incomplete event sitemap");
    const urls = pages.flatMap(extractLocs).filter((u) => slugOf(u) != null);
    return [...new Set(urls)];
  } catch (err) {
    console.warn(`pfalz-de sitemap: ${(err as Error).message}`);
    return [];
  }
}

function extractLocs(xml: string | null): string[] {
  return [...(xml ?? "").matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => decodeEntities(m[1]));
}

export function slugOf(url: string): string | undefined {
  return match(url, /^https:\/\/www\.pfalz\.de\/veranstaltungen\/([^/]+)\/event\.html$/);
}

export async function fetchAllDetailPages(
  urls: string[],
  budget: AbortSignal | null,
  proxy: ProxyConfig | null,
): Promise<DetailPage[]> {
  const queue = new PQueue({ concurrency: FETCH_CONCURRENCY });
  const out: DetailPage[] = [];
  for (const url of urls) {
    queue.add(async () => {
      if (budget?.aborted) return;
      try {
        const html = await fetchTextWithTimeout(url, 15_000, proxy);
        if (html == null) return;
        const page = parseDetail(url, html);
        if (page) out.push(page);
      } catch (err) {
        console.warn(`pfalz-de fetch ${url}: ${(err as Error).message}`);
      }
    });
  }
  await queue.onIdle();
  return out;
}

interface EventLd {
  "@type"?: string;
  name?: string;
  description?: string;
  image?: string;
  location?: { name?: string; address?: { addressLocality?: string } };
}

function parseDetail(url: string, html: string): DetailPage | null {
  const slug = slugOf(url);
  const ld = parseEventLd(html);
  const title = clean(ld?.name);
  if (!slug || !ld || !title) return null;
  const description = clean(ld.description);
  return {
    slug,
    url,
    title,
    occurrences: parseOccurrences(html),
    venue: clean(ld.location?.name),
    city: clean(ld.location?.address?.addressLocality),
    imageUrl: ld.image || undefined,
    description: description ? (truncate(description, 500) ?? undefined) : undefined,
  };
}

function parseEventLd(html: string): EventLd | null {
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const ld = JSON.parse(m[1]) as EventLd;
      if (ld["@type"] === "Event") return ld;
    } catch {
      // Another block on the page may still be the event.
    }
  }
  return null;
}

/** The JSON-LD only has the first day of a series and no time, so dates come
 *  from the visible lists. Both print local time: "23.12.2026, 09:30 Uhr". */
function parseOccurrences(html: string): Occurrence[] {
  const next = match(html, /infobox-heading">\s*(?:Nächster )?Termin:\s*<\/p>\s*<ul[^>]*>([\s\S]*?)<\/ul>/);
  const further = match(
    html,
    /class="shapehub-detail-dates accordion"[\s\S]*?<ul class="accordion-body">([\s\S]*?)<\/ul>/,
  );
  const text = stripHtml(`${next ?? ""} ${further ?? ""}`);
  return [...text.matchAll(/(\d{2})\.(\d{2})\.(\d{4})(?:[\s,]+(\d{2}:\d{2}))?/g)].map((m) => ({
    date: `${m[3]}-${m[2]}-${m[1]}`,
    // Midnight, or a minute past it, stands for "all day".
    time: m[4] && m[4] !== "00:00" && m[4] !== "00:01" ? m[4] : null,
  }));
}

function expandOccurrences(page: DetailPage, today: string, horizon: string): CanonicalScrapedEvent[] {
  const out: CanonicalScrapedEvent[] = [];
  const seenDates = new Set<string>();
  const category = classifyLandauByText(page.title, page.description);
  for (const occ of page.occurrences) {
    if (occ.date < today || occ.date > horizon) continue;
    if (seenDates.has(occ.date)) continue;
    seenDates.add(occ.date);
    out.push({
      // Append date so each occurrence has a unique stable id even though
      // the upstream slug is shared across the whole recurrence.
      source_event_id: `${page.slug}#${occ.date}`,
      title: page.title,
      description: page.description ?? null,
      date: occ.date,
      time: occ.time,
      detail_url: page.url,
      ticket_url: null,
      image_url: page.imageUrl ?? null,
      price_min: null,
      price_max: null,
      performers: null,
      venue_room: page.venue ?? page.city ?? "Landau",
      city: page.city ?? null,
      labels: [{ label: `landau:${category}`, confidence: 0.7, classifier: "keyword:landau" }],
    });
  }
  return out;
}

function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function match(haystack: string, re: RegExp): string | undefined {
  return haystack.match(re)?.[1];
}

function clean(s: string | undefined): string | undefined {
  return (s && stripHtml(decodeEntities(s)).trim()) || undefined;
}

/** Fetch + read body under a single AbortController so a hung pfalz.de
 *  socket can't stall the whole pipeline. Bun's default fetch has no
 *  per-request timeout, and clearing the timer before awaiting
 *  `res.text()` would re-expose the body stream to indefinite hangs. */
async function fetchTextWithTimeout(url: string, timeoutMs: number, proxy: ProxyConfig | null): Promise<string | null> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await proxyFetch(url, proxy, {
      headers: { "User-Agent": UA },
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}
