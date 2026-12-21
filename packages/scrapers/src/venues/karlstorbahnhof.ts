import { classifyMusic, looksLikeMusic } from "@museumsufer/classify";
import { decodeEntities, stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, ScrapedLabel, VenueScrapeResult } from "../types";

/**
 * Karlstorbahnhof Heidelberg — socio-cultural centre at Marlene-Dietrich-Platz 3
 * (Südstadt). The homepage carries the whole programme, each entry with the
 * house's own categories, prices and a teaser. Only ticketed events are kept:
 * the rest is lunch menus, yoga, dance circles and other regular meet-ups.
 */
const URL_PROGRAMME = "https://www.karlstorbahnhof.de/";
const HOUSE = { lat: 49.3958, lon: 8.6918 };
const STADTHALLE = { lat: 49.4123, lon: 8.7002 };

const ENTRY_SPLIT = '<div class="veranstaltung-link-wrapper">';
const TERM_RE = /class="term-chip"[^>]*>([\s\S]*?)<\/a>/g;
/** "Di 22.12.26 / 20:00 / Saal" */
const WHEN_RE = /class="event-date">\s*\S+\s+(\d{2})\.(\d{2})\.(\d{2})\s*\/\s*(\d{2}:\d{2})\s*\/\s*([^<]*)/;
const TITLE_RE = /<div class="preview-header[^"]*"><h2[^>]*>([\s\S]*?)<\/h2>/;
const SUBTITLE_RE = /<\/h2><p[^>]*><i>([\s\S]*?)<\/i>/;
const URL_RE = /href="(https:\/\/www\.karlstorbahnhof\.de\/programm\/veranstaltung\/[^"]+)"/;
const TEASER_RE = /<div class="col-12 "><p>([\s\S]*?)(?:<a [^>]*class="read-more"|<\/p>)/;
const IMAGE_RE = /data-src="([^"]+)"/;

export async function scrapeKarlstorbahnhof(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const res = await fetch(URL_PROGRAMME);
  if (!res.ok) throw new Error(`karlstorbahnhof fetch failed: ${res.status}`);
  const entries = (await res.text()).split(ENTRY_SPLIT).slice(1);

  const events: CanonicalScrapedEvent[] = [];
  const seen = new Set<string>();
  let dated = 0;
  for (const entry of entries) {
    const when = entry.match(WHEN_RE);
    const url = entry.match(URL_RE)?.[1];
    const rawTitle = cleanText(entry.match(TITLE_RE)?.[1]);
    if (!when || !url || !rawTitle) continue;
    dated++;
    const soldOut = entry.includes("event-state-sold_out");
    const ticketed = soldOut || /event-available[^>]*>\s*Tickets/.test(entry);
    const date = `20${when[3]}-${when[2]}-${when[1]}`;
    if (date < today || !ticketed || /event-state-(?:cancel|postpon)/.test(entry)) continue;

    const time = when[4];
    const id = `${url.split("/").filter(Boolean).pop()}|${date}|${time}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const title = rawTitle.replace(/\s+Ausverkauft$/, "");
    const subtitle = cleanText(entry.match(SUBTITLE_RE)?.[1]) || null;
    const room = cleanText(when[5]);
    const prices = [...entry.matchAll(/(?:Abendkasse|Vorverkauf)\s*(\d+(?:,\d{2})?)\s*(?:&euro;|€)/g)].map((m) =>
      Number(m[1].replace(",", ".")),
    );
    const terms = [...entry.matchAll(TERM_RE)].map((m) => cleanText(m[1]));
    events.push({
      source_event_id: id,
      title,
      subtitle,
      description: cleanText(entry.match(TEASER_RE)?.[1]) || subtitle,
      date,
      time,
      detail_url: url,
      ticket_url: url,
      image_url: decodeEntities(entry.match(IMAGE_RE)?.[1] ?? "") || null,
      price_min: prices.length > 0 ? Math.min(...prices) : null,
      price_max: prices.length > 0 ? Math.max(...prices) : null,
      venue_room: room || null,
      raw_category: soldOut ? "sold_out" : null,
      availability: soldOut ? "sold_out" : null,
      city: "heidelberg",
      ...(/stadthalle/i.test(room) ? STADTHALLE : HOUSE),
      labels: labelsFor(terms, title, subtitle),
    });
  }
  if (dated === 0) throw new Error("karlstorbahnhof: no dated entries on the homepage, markup changed");
  return { source_slug: "karlstorbahnhof", display_name: "Karlstorbahnhof Heidelberg", events };
}

function labelsFor(terms: string[], title: string, subtitle: string | null): ScrapedLabel[] {
  const text = `${title} ${subtitle ?? ""}`;
  const has = (term: string) => terms.some((t) => t.startsWith(term));
  const names: string[] = [];
  if (/science slam/i.test(text)) names.push("talk:vortrag");
  else if (/party\b|disko\b|disco\b|presents:/i.test(title)) names.push("event:venue");
  else {
    if (has("Theater")) names.push(/\btanz|dance/i.test(text) ? "dance:contemporary" : "stage:theater");
    if (has("Kabarett")) names.push("stage:kabarett");
    if (has("Literatur")) names.push("talk:lesung");
    if (has("Musik") && !has("Kabarett")) {
      const genre = looksLikeMusic(title, subtitle) ? classifyMusic(title, subtitle, null, "classical") : "pop";
      names.push(`music:${genre === "classical" ? "pop" : genre}`);
    }
    if (/filmtage/i.test(text)) names.push("film:cinema");
  }
  if (names.length === 0) names.push("event:venue");
  return names.map((label) => ({ label, confidence: 0.85, classifier: "upstream-category" }));
}

function cleanText(html: string | undefined): string {
  return decodeEntities(stripHtml(html ?? ""))
    .replace(/\s+/g, " ")
    .trim();
}
