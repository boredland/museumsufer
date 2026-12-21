import { GERMAN_MONTHS, stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";

/**
 * Deutsche Radio Philharmonie Saarbrücken Kaiserslautern. The season calendar
 * has one server-rendered page per month; the home page links them all, so the
 * season in the URL needs no upkeep here. The list includes tours and guest
 * concerts: only halls in cities we serve are kept, matched by name. (Landau is
 * left to that city's own calendars, Kaiserslautern is outside the geofence.)
 */

const BASE = "https://www.drp-orchester.de";

const HALLS: { re: RegExp; lat: number; lon: number; city: "saarbruecken" | "mainz" }[] = [
  { re: /congresshalle/i, lat: 49.234, lon: 6.996, city: "saarbruecken" },
  { re: /sendesaal|funkhaus halberg/i, lat: 49.241, lon: 7.024, city: "saarbruecken" },
  { re: /e-?werk/i, lat: 49.2386, lon: 6.9622, city: "saarbruecken" },
  { re: /rheingoldhalle/i, lat: 50.0021, lon: 8.2765, city: "mainz" },
  { re: /^st\. stephan/i, lat: 49.9956, lon: 8.2687, city: "mainz" },
];

/** School concerts on weekday mornings. */
const SCHOOL_RE = /musik für junge ohren/i;

const TEASER_SPLIT = '<div class="teaser teaser--';
/** "Freitag, 1. Januar 2027 | 18 Uhr | Rheingoldhalle Mainz" */
const WHEN_RE = /(\d{1,2})\. (\p{L}+) (\d{4}) \| (\d{1,2})(?:[.:](\d{2}))? Uhr \| (.+)/u;

export async function scrapeDrpSaarbruecken(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const home = await fetchPage(`${BASE}/`);
  const months = [
    ...new Set([...home.matchAll(/href="(\/drp\/drp-kalender_[^"]*~liste_m-(\d{4}-\d{2})\.html)"/g)].map((m) => m[1])),
  ].filter((path) => (path.match(/m-(\d{4}-\d{2})\.html$/)?.[1] ?? "") >= today.slice(0, 7));
  if (months.length === 0) throw new Error("drp-saarbruecken: no month links on the home page");

  const byId = new Map<string, CanonicalScrapedEvent>();
  let dated = 0;
  for (const path of months) {
    const html = await fetchPage(`${BASE}${path}`);
    for (const teaser of html.split(TEASER_SPLIT).slice(1)) {
      const when = stripHtml(teaser.match(/element--subhead">([\s\S]*?)<\/span>/)?.[1] ?? "").match(WHEN_RE);
      const link = teaser.match(/element--headline"><a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
      const month = when && GERMAN_MONTHS[when[2].toLowerCase()];
      if (!when || !link || !month) continue;
      dated++;
      const date = `${when[3]}-${String(month).padStart(2, "0")}-${when[1].padStart(2, "0")}`;
      const title = stripHtml(link[2]);
      const place = when[6].trim();
      const hall = HALLS.find((h) => h.re.test(place));
      if (date < today || !hall || SCHOOL_RE.test(title)) continue;

      const series = stripHtml(teaser.match(/teaser__text__paragraph">([\s\S]*?)<\/p>/)?.[1] ?? "").replace(
        /\s*\.{3}$/,
        "",
      );
      const time = `${when[4].padStart(2, "0")}:${when[5] ?? "00"}`;
      const id = `${date}|${time}|${title}`;
      const image = teaser.match(/data-srcset="[^"]*?(\/drp\/[^" ,]+__626\.jpg)/)?.[1];
      byId.set(id, {
        source_event_id: id,
        title,
        subtitle: series || null,
        date,
        time,
        detail_url: `${BASE}${link[1]}`,
        image_url: image ? `${BASE}${image}` : null,
        venue_room: place,
        city: hall.city,
        lat: hall.lat,
        lon: hall.lon,
        labels: [{ label: "music:classical", confidence: 0.9, classifier: "scraper-hardcoded" }],
      });
    }
  }
  if (dated === 0) throw new Error("drp-saarbruecken: no dated concerts in the calendar, markup changed");
  const events = [...byId.values()].sort((a, b) => a.source_event_id.localeCompare(b.source_event_id));
  return { source_slug: "drp-saarbruecken", display_name: "Deutsche Radio Philharmonie", events };
}

async function fetchPage(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`drp-saarbruecken ${url} failed: ${res.status}`);
  return res.text();
}
