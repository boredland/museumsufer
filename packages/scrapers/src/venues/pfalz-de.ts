import { classifyLandauByText } from "@museumsufer/classify";
import { decodeEntities, stripHtml, todayIso, truncate } from "@museumsufer/core";
import PQueue from "p-queue";
import { type ProxyConfig, proxyFetch } from "../proxy";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";

/**
 * Pfalz tourism portal (TYPO3 since December 2026). The site has 1,300+ events
 * region-wide, but only the Landau-area ones belong here, so we lean on two
 * cheap pre-filters before fetching:
 *
 *   1. The paged event sitemap exposes every event URL up front. We slug-filter
 *      against a Landau-area keyword list (Landau + Landauer-Land villages
 *      + close SÜW villages), which leaves ~50 candidates.
 *   2. Each detail page carries an `Event` JSON-LD block with the address. We
 *      re-verify the city against the same allowlist — slugs lie sometimes.
 *
 * Dates come from the page's info box: "Nächster Termin" plus a "Weitere
 * Termine" list. Recurring events (Wochenmärkte etc.) emit one canonical event
 * per occurrence in the next OCCURRENCE_HORIZON_DAYS so the date strip lights
 * up correctly; occurrences beyond the horizon are dropped to keep the
 * bundle small.
 */

const SOURCE_SLUG = "pfalz-de";
const SITEMAP_INDEX_URL = "https://www.pfalz.de/sitemap.xml";
const UA = "museumsufer event-hub crawler / contact: jonas@bgdlabs.com";
const OCCURRENCE_HORIZON_DAYS = 30;
const FETCH_CONCURRENCY = 6;
// Both budgets must stay under the hub's 90s per-scraper timeout, or the run
// is killed before the partial-result path below can return anything.
const OVERALL_BUDGET_MS = 70_000;
// Neither transport is reliably available: pfalz.de drops some direct fetches
// (a hang, not a refusal), while the fetch proxy currently 502s on this origin.
// So the sitemap fetch doubles as a transport probe — see resolveTransport —
// and the cap guards against whichever side stalls.
const SITEMAP_TIMEOUT_MS = 30_000;

/** Slug-keyword filter — first cheap pass against the sitemap. Names
 *  normalised to ASCII so we hit umlaut variants too. The corridor covers
 *  ~25 km of the Südliche Weinstraße north-south axis. */
const SLUG_KEYWORDS = [
  "landau",
  "moerzheim",
  "morzheim",
  "wollmesheim",
  "nussdorf",
  "godramstein",
  "dammheim",
  "queichheim",
  "arzheim",
  "birkweiler",
  "ranschbach",
  "frankweiler",
  "siebeldingen",
  "leinsweiler",
  "eschbach",
  "bornheim",
  "knoeringen",
  "knoringen",
  "roschbach",
  "hainfeld",
  "edesheim",
  "edenkoben",
  "rhodt",
  "rietburg",
  "weyher",
  "burrweiler",
  "gleisweiler",
  "kirrweiler",
  "maikammer",
  "sankt-martin",
  "st-martin",
  "neustadt",
  "hambach",
  "gimmeldingen",
  "mussbach",
  "haardt",
  "diedesfeld",
  "koenigsbach",
  "konigsbach",
  "geinsheim",
  "lachen-speyer",
];

const CITY_ALLOWLIST = new Set([
  "Landau in der Pfalz",
  "Landau",
  "Landau-Mörzheim",
  "Landau-Wollmesheim",
  "Landau-Nußdorf",
  "Landau-Godramstein",
  "Landau-Dammheim",
  "Landau-Queichheim",
  "Landau-Arzheim",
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

const CITY_PREFIXES = ["Neustadt", "Edenkoben"];

function cityMatches(city: string | undefined): boolean {
  if (!city) return false;
  if (CITY_ALLOWLIST.has(city)) return true;
  return CITY_PREFIXES.some((p) => city.startsWith(p));
}

interface Occurrence {
  date: string;
  time: string | null;
}

interface DetailPage {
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
  const { candidates, transport } = await resolveTransport(proxy);

  const detailPages = await fetchAllDetailPages(candidates, budget, transport);
  if (detailPages.length === 0) throw new Error(`none of ${candidates.length} event pages could be read`);
  const today = todayIso();
  const horizon = addDaysIso(today, OCCURRENCE_HORIZON_DAYS);

  const events: CanonicalScrapedEvent[] = [];
  for (const page of detailPages) {
    if (!cityMatches(page.city)) continue;
    for (const ev of expandOccurrences(page, today, horizon)) {
      events.push(ev);
    }
  }
  return events;
}

/**
 * Fetch the sitemap over both transports at once and keep whichever answers
 * first — that one then serves the ~50 detail fetches.
 *
 * Both are unreliable in different ways: direct fetches hang (the origin drops
 * the connection rather than refusing it) and the fetch proxy currently 502s on
 * this origin, and which one is failing changes between runs. Trying them in
 * series means the bad one burns its full 30s timeout before the good one
 * starts, which can exhaust OVERALL_BUDGET_MS on its own; racing costs one
 * extra request and bounds the wait at the faster transport.
 */
async function resolveTransport(
  proxy: ProxyConfig | null,
): Promise<{ candidates: string[]; transport: ProxyConfig | null }> {
  const attempts: Array<ProxyConfig | null> = proxy ? [proxy, null] : [null];
  const races = attempts.map(async (transport) => {
    const candidates = await fetchSitemapUrls(transport);
    // Reject so Promise.any skips this transport and waits for the other.
    if (candidates.length === 0) throw new Error("empty sitemap");
    return { candidates, transport };
  });
  try {
    return await Promise.any(races);
  } catch {
    throw new Error("event sitemap unavailable via proxy and direct");
  }
}

async function fetchSitemapUrls(proxy: ProxyConfig | null): Promise<string[]> {
  try {
    const index = await fetchTextWithTimeout(SITEMAP_INDEX_URL, SITEMAP_TIMEOUT_MS, proxy);
    const sitemaps = extractLocs(index).filter((u) => u.startsWith("https://www.pfalz.de/veranstaltungen-sitemap/"));
    const pages = await Promise.all(sitemaps.map((u) => fetchTextWithTimeout(u, SITEMAP_TIMEOUT_MS, proxy)));
    const urls = pages.flatMap(extractLocs).filter((u) => {
      const slug = slugOf(u);
      return slug != null && matchesSlugKeyword(slug);
    });
    return [...new Set(urls)];
  } catch (err) {
    console.warn(`pfalz-de sitemap: ${(err as Error).message}`);
    return [];
  }
}

function extractLocs(xml: string | null): string[] {
  return [...(xml ?? "").matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => decodeEntities(m[1]));
}

function slugOf(url: string): string | undefined {
  return match(url, /^https:\/\/www\.pfalz\.de\/veranstaltungen\/([^/]+)\/event\.html$/);
}

function matchesSlugKeyword(slug: string): boolean {
  const lower = slug.toLowerCase();
  return SLUG_KEYWORDS.some((kw) => lower.includes(kw));
}

async function fetchAllDetailPages(
  urls: string[],
  budget: AbortSignal,
  proxy: ProxyConfig | null,
): Promise<DetailPage[]> {
  const queue = new PQueue({ concurrency: FETCH_CONCURRENCY });
  const out: DetailPage[] = [];
  for (const url of urls) {
    queue.add(async () => {
      if (budget.aborted) return;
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
    time: m[4] && m[4] !== "00:00" ? m[4] : null,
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
