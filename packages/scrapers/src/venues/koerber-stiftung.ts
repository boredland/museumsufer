import { classifyEvent, eventTypeToLabel } from "@museumsufer/classify";
import { todayIso } from "@museumsufer/core/date";
import { decodeEntities, stripHtml } from "@museumsufer/core/html";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";

const BASE = "https://koerber-stiftung.de";
const UA = "museumsufer event-hub crawler / contact: jonas@bgdlabs.com";

const PAGE_SIZE = 50;

interface SearchResponse {
  results?: {
    items?: Array<{ id: number; html: string }>;
    total?: number;
  };
}

/**
 * Körber-Stiftung — `/search/events/` is the endpoint behind the filter on
 * /veranstaltungen/: upcoming events only, in date order, each as a rendered
 * `<li class="eventlist_item">`. (The site-wide `/search/?group=event` ranks
 * by relevance across all years, so its first page can be entirely past.)
 */
export async function scrapeKoerberStiftung(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const events: CanonicalScrapedEvent[] = [];
  const seen = new Set<string>();

  // 1. Page through the upcoming events
  for (let start = 0; ; start += PAGE_SIZE) {
    const res = await fetch(`${BASE}/search/events/?limit=${PAGE_SIZE}&start=${start}`, {
      headers: { "User-Agent": UA, "X-Requested-With": "XMLHttpRequest" },
    });
    if (!res.ok) throw new Error(`koerber-stiftung search failed at start=${start}: ${res.status}`);

    const { results } = (await res.json()) as SearchResponse;
    if (!results?.items) throw new Error("koerber-stiftung: search response without results.items");

    for (const { id, html } of results.items) {
      const eventId = `koerber-${id}`;
      if (seen.has(eventId)) continue;
      seen.add(eventId);

      const href = html.match(/href="([^"]+)"/)?.[1];
      const datetime = html.match(/datetime="([^"]+)"/)?.[1];
      const title = stripHtml(
        decodeEntities(html.match(/<h2[^>]*eventlist_item_title[^>]*>([\s\S]*?)<\/h2>/)?.[1] ?? ""),
      ).trim();
      if (!href || !datetime || !title) throw new Error(`koerber-stiftung: item ${id} without link, date or title`);

      const [date, clock] = datetime.split("T");
      if (date < today) continue;
      const detailUrl = new URL(href, BASE).href;
      const image = html.match(/<img[^>]*\bsrc="([^"]+)"/)?.[1];

      events.push({
        source_event_id: eventId,
        title,
        description: null, // Filled below
        date,
        time: clock ? clock.slice(0, 5) : null,
        end_date: null,
        end_time: null,
        detail_url: detailUrl,
        ticket_url: detailUrl,
        image_url: image ? new URL(image, BASE).href : null,
        raw_category: html.match(/title="Ort:\s*([^"]+)"/)?.[1].trim() ?? null,
        labels: [],
      });
    }

    if (results.items.length === 0 || start + PAGE_SIZE >= (results.total ?? 0)) break;
  }

  // 2. Fetch detail pages of future events to extract descriptions and coordinates
  const concurrency = 6;
  const pool: Promise<void>[] = [];

  for (const ev of events) {
    if (!ev.detail_url) continue;

    if (pool.length >= concurrency) {
      await Promise.race(pool);
    }

    const p = (async () => {
      try {
        const detailRes = await fetch(ev.detail_url!, { headers: { "User-Agent": UA } });
        if (!detailRes.ok) return;
        const html = await detailRes.text();

        // 1. Description
        const summaryMatch = html.match(/<div\s+class="event_summary">([\s\S]*?)<\/div>/);
        const summary = summaryMatch ? stripHtml(decodeEntities(summaryMatch[1])).trim() : "";

        const textMatch = html.match(/<div\s+class="event_text content">([\s\S]*?)<\/div>/);
        const text = textMatch ? stripHtml(decodeEntities(textMatch[1])).trim() : "";

        const description = [summary, text].filter(Boolean).join("\n\n");
        ev.description = description || null;

        // 2. Coordinates from mapbox static image
        const mapImageMatch = html.match(
          /api\.mapbox\.com\/styles\/v1\/[\s\S]*?\/static\/pin-m-[^"]+\/([0-9.]+),([0-9.]+)/,
        );
        if (mapImageMatch) {
          ev.lon = parseFloat(mapImageMatch[1]);
          ev.lat = parseFloat(mapImageMatch[2]);
        }

        // 3. Classify labels
        const type = classifyEvent(ev.title, description);
        const mapped = type ? eventTypeToLabel(type) : null;
        ev.labels = mapped
          ? [{ label: mapped, confidence: 0.8, classifier: "keyword:event" }]
          : [{ label: "talk:vortrag", confidence: 0.7, classifier: "scraper-hardcoded" }];
      } catch (err) {
        console.warn(`koerber-stiftung detail fetch failed for ${ev.detail_url}: ${(err as Error).message}`);
      }
    })();

    pool.push(p);
    p.then(() => {
      const idx = pool.indexOf(p);
      if (idx !== -1) pool.splice(idx, 1);
    });
  }

  await Promise.all(pool);

  return {
    source_slug: "koerber-stiftung",
    display_name: "Körber-Stiftung",
    events,
  };
}
