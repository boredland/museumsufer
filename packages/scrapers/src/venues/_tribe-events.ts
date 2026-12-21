import { decodeEntities, todayIso } from "@museumsufer/core";
import { stripHtml } from "@museumsufer/core/html";
import type { CanonicalScrapedEvent, ScrapedLabel, VenueScrapeResult } from "../types";
import { resolveStageLabels } from "./_stage-labels";

/**
 * Venues on WordPress with "The Events Calendar", which serves its programme at
 * `/wp-json/tribe/events/v1/events`.
 *
 * `start_date` is the wall-clock time the venue typed in, whatever the site's
 * `timezone` says (halbNeun's is set to UTC+0), so it is read as text. Turning
 * it into a `Date` would shift it by the offset of the machine that scrapes.
 */
const UA = "Mozilla/5.0 (compatible; Museumsufer/1.0)";
const PAGE_SIZE = 50;
/** Bounds a runaway pager; the houses need one or two. */
const MAX_PAGES = 10;

interface TribeVenue {
  slug: string;
  name: string;
  base: string;
  labels: (title: string) => ScrapedLabel[];
  /** Rooms whose own calendar already lists the event. */
  skipRoom?: RegExp;
}

const label = (name: string, confidence: number): ScrapedLabel => ({
  label: name,
  confidence,
  classifier: "scraper-hardcoded",
});

const KAMMERSPIELE_WIESBADEN: TribeVenue = {
  slug: "kammerspiele-wiesbaden",
  name: "Kammerspiele Wiesbaden",
  base: "https://www.kammerspiele-wiesbaden.de",
  labels: () => [label("stage:theater", 0.95)],
};

/** Cabaret stage with some children's theatre; concerts are only recognisable by title. */
const HALBNEUN: TribeVenue = {
  slug: "halbneun-theater",
  name: "halbNeun Theater",
  base: "https://halbneuntheater.de",
  labels: (title) => {
    if (/^kindertheater/i.test(title)) return [label("stage:theater", 0.95)];
    if (/\btribute\b|folk rock|johnny cash|\bkonzert\b/i.test(title)) return [label("music:pop", 0.8)];
    return [label("stage:kabarett", 0.85)];
  },
};

/** Also plays in Rentzelstraße; guest runs at "Flachsland" are in the Hamburger Puppentheater's programme. */
const LICHTHOF: TribeVenue = {
  slug: "lichthof-theater",
  name: "LICHTHOF Theater",
  base: "https://www.lichthof-theater.de",
  labels: (title) => resolveStageLabels({ title, confidence: 0.85 }),
  skipRoom: /flachsland/i,
};

export const scrapeKammerspieleWiesbaden = () => scrapeTribe(KAMMERSPIELE_WIESBADEN);
export const scrapeLichthofTheater = () => scrapeTribe(LICHTHOF);
export const scrapeHalbneunTheater = () => scrapeTribe(HALBNEUN);

async function scrapeTribe(venue: TribeVenue): Promise<VenueScrapeResult> {
  const today = todayIso();
  const events: CanonicalScrapedEvent[] = [];
  const seen = new Set<number>();

  for (let page = 1, pages = 1; page <= Math.min(pages, MAX_PAGES); page++) {
    const res = await fetch(
      `${venue.base}/wp-json/tribe/events/v1/events?per_page=${PAGE_SIZE}&page=${page}&start_date=${today}`,
      { headers: { "User-Agent": UA, Accept: "application/json" } },
    );
    if (!res.ok) throw new Error(`${venue.slug} fetch failed: ${res.status}`);
    const body = (await res.json()) as TribeResponse;
    pages = body.total_pages ?? 1;

    for (const ev of body.events ?? []) {
      const [date, clock] = ev.start_date.split(" ");
      if (date < today || seen.has(ev.id)) continue;
      seen.add(ev.id);
      const room = Array.isArray(ev.venue) ? "" : cleanText(ev.venue?.venue ?? "");
      if (venue.skipRoom?.test(room)) continue;
      const [endDate, endClock] = (ev.end_date ?? "").split(" ");
      const title = cleanText(ev.title);

      events.push({
        source_event_id: String(ev.id),
        title,
        description: cleanText(ev.description).slice(0, 2000) || null,
        date,
        time: ev.all_day ? null : clock.slice(0, 5),
        // Without an end the plugin repeats the start.
        end_time: !ev.all_day && endClock && `${endDate} ${endClock}` !== ev.start_date ? endClock.slice(0, 5) : null,
        detail_url: ev.url,
        ticket_url: ev.url,
        image_url: ev.image ? (ev.image.url ?? null) : null,
        ...parsePrices(ev.cost),
        venue_room: room && room !== venue.name ? room : null,
        labels: venue.labels(title),
      });
    }
  }

  return { source_slug: venue.slug, display_name: venue.name, events };
}

function cleanText(html: string): string {
  return decodeEntities(stripHtml(html)).replace(/\s+/g, " ").trim();
}

/** "25.20 €", "25,20 €", " €11,00", "€8 – €28". */
function parsePrices(cost: string | undefined): { price_min: number | null; price_max: number | null } {
  const amounts = [...(cost ?? "").matchAll(/\d+(?:[.,]\d{1,2})?/g)]
    .map((m) => Number(m[0].replace(",", ".")))
    .filter((n) => n > 0);
  if (amounts.length === 0) return { price_min: null, price_max: null };
  return { price_min: Math.min(...amounts), price_max: amounts.length > 1 ? Math.max(...amounts) : null };
}

interface TribeResponse {
  events?: TribeEvent[];
  total_pages?: number;
}

interface TribeEvent {
  id: number;
  title: string;
  description: string;
  url: string;
  /** "2027-01-08 20:30:00", local to the venue. */
  start_date: string;
  end_date?: string;
  all_day?: boolean;
  image?: { url?: string } | false;
  cost?: string;
  /** An empty array when none is set. */
  venue?: { venue?: string } | [];
}
