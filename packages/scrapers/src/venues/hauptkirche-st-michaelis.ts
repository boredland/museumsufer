import { decodeEntities, stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";

/**
 * Hauptkirche St. Michaelis ("Michel"). The WordPress calendar at
 * `/veranstaltungen/` lists services, devotions and concerts over some 70
 * pages; `?kat=musik` is the site's own concert category, so only that one is
 * read. Rows are `<article class="stm-evl-row">`, eight per page.
 */
const CAL_URL = "https://st-michaelis.de/veranstaltungen/";
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
/** The music programme spans 4 pages in Dec 2026; this only bounds a runaway pager. */
const MAX_PAGES = 15;

// The category also carries the odd guided tour or service with music.
const NOT_A_CONCERT_RE = /f[üu]hrung|andacht|gottesdienst|messe\b/i;

const ROW_SPLIT = '<article class="stm-evl-row';
const TITLE_RE = /<h3 class="stm-evl-row__title"><a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/;
const DATE_RE = /<span class="stm-evl-row__d">\s*(\d{2})\.(\d{2})\.(\d{4})/;
const TIME_RE = /<span class="stm-evl-row__d">\s*(\d{1,2}):(\d{2})\s*Uhr/i;
const TEXT_RE = /<p class="stm-evl-row__text">([\s\S]*?)<\/p>/g;
const ROOM_RE = /<p class="stm-evl-row__room">([\s\S]*?)<\/p>/;
const IMAGE_RE = /<img[^>]*\bsrc="([^"]+)"[^>]*class="stm-evl-row__img"/;
const TICKET_RE = /<a class="[^"]*stm-evl__btn--tickets"[^>]*href="([^"]+)"/;

export async function scrapeHauptkircheStMichaelis(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const events: CanonicalScrapedEvent[] = [];
  const seen = new Set<string>();

  for (let page = 1, pages = 1; page <= Math.min(pages, MAX_PAGES); page++) {
    const html = await fetchHtml(`${CAL_URL}?kat=musik${page > 1 ? `&paged=${page}` : ""}`);
    const rows = html.split(ROW_SPLIT).slice(1);
    // A parish this size always has music ahead; no rows means the markup changed.
    if (rows.length === 0) throw new Error(`St. Michaelis: no calendar rows on page ${page}`);
    pages = Math.max(pages, ...[...html.matchAll(/[?&;]paged=(\d+)/g)].map((m) => Number(m[1])));

    for (const row of rows) {
      const link = row.match(TITLE_RE);
      const day = row.match(DATE_RE);
      if (!link || !day) throw new Error(`St. Michaelis: calendar row without title or date on page ${page}`);
      const title = cleanText(link[2]);
      const date = `${day[3]}-${day[2]}-${day[1]}`;
      if (date < today || NOT_A_CONCERT_RE.test(title)) continue;

      const clock = row.match(TIME_RE);
      const time = clock ? `${clock[1].padStart(2, "0")}:${clock[2]}` : null;
      const detailUrl = decodeEntities(link[1]);
      const sourceEventId = `${new URL(detailUrl).pathname.split("/").filter(Boolean).pop()}|${date}|${time ?? ""}`;
      if (seen.has(sourceEventId)) continue;
      seen.add(sourceEventId);

      const description =
        [...row.matchAll(TEXT_RE)]
          .map((m) => cleanText(m[1]))
          .filter(Boolean)
          .join("\n") || null;
      const ticket = row.match(TICKET_RE)?.[1];
      const image = row.match(IMAGE_RE)?.[1];

      events.push({
        source_event_id: sourceEventId,
        title,
        subtitle: null,
        description,
        date,
        time,
        detail_url: detailUrl,
        ticket_url: ticket ? decodeEntities(ticket) : detailUrl,
        image_url: image ? decodeEntities(image) : null,
        venue_room: cleanText(row.match(ROOM_RE)?.[1] ?? "") || null,
        labels: [{ label: "music:sacred", confidence: 0.85, classifier: "upstream-category" }],
      });
    }
  }

  return { source_slug: "hauptkirche-st-michaelis", display_name: "Hauptkirche St. Michaelis", events };
}

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "de-DE,de;q=0.9" } });
  if (!res.ok) throw new Error(`St. Michaelis fetch failed: ${res.status} ${url}`);
  return res.text();
}

function cleanText(raw: string): string {
  return stripHtml(decodeEntities(raw.replace(/<br\s*\/?>/gi, " ")))
    .replace(/\s+/g, " ")
    .trim();
}
