import { decodeEntities, GERMAN_MONTHS, stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";
import { resolveStageLabels } from "./_stage-labels";

/**
 * Die 2te Heimat — Theatersalon im Phoenixhof (Bahrenfeld). Dinner-theatre,
 * boulevard and musical-comedy evenings. `/spielplan.php` lists the season:
 * a "JANUAR 2027" header, then rows with "09.01." and "19:15 Uhr".
 */
const URL_SPIELPLAN = "https://die2teheimat.de/spielplan.php";
const TOKEN_SPLIT = /(?=<div class="h1-League[^"]*php_header_month)|(?=<div class="[^"]*php_datum_group)/;
const HEADER_RE = /<h1>\s*([A-Za-zÄÖÜäöü]+)\s+(\d{4})\s*<\/h1>/;
const DAY_RE = /class="Spielplan-Datum">\s*(\d{2})\.(\d{2})\./;
const TIME_RE = /class="Spielplan-Uhrzeit"[^>]*>\s*(\d{1,2}):(\d{2})/;
const TITLE_RE = /<div class="php_titel">([\s\S]*?)<\/div>/;
const NOTE_RE = /php_special"[^>]*>([\s\S]*?)<\/div>/;
const PRIVATE_RE = /geschlossene (?:gesellschaft|veranstaltung)|ausgebucht für|privat/i;

export async function scrapeDie2teHeimat(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const res = await fetch(URL_SPIELPLAN);
  if (!res.ok) throw new Error(`die-2te-heimat fetch failed: ${res.status}`);
  const html = (await res.text()).replace(/<!--[\s\S]*?-->/g, "");

  const events: CanonicalScrapedEvent[] = [];
  const seen = new Set<string>();
  let header: { month: number; year: string } | null = null;
  let rows = 0;
  for (const part of html.split(TOKEN_SPLIT)) {
    const head = part.match(HEADER_RE);
    if (head) {
      const month = GERMAN_MONTHS[head[1].toLowerCase()];
      header = month ? { month, year: head[2] } : null;
      continue;
    }
    const day = part.match(DAY_RE);
    const title = cleanText(part.match(TITLE_RE)?.[1]);
    if (!day || !title) continue;
    rows++;
    // A row whose month contradicts its header is an unset date ("01.01." under "JANUAR 1970").
    if (!header || Number(day[2]) !== header.month) continue;
    const date = `${header.year}-${day[2]}-${day[1]}`;
    const note = cleanText(part.match(NOTE_RE)?.[1]);
    if (date < today || PRIVATE_RE.test(`${title} ${note}`)) continue;

    const clock = part.match(TIME_RE);
    const time = clock ? `${clock[1].padStart(2, "0")}:${clock[2]}` : null;
    const id = `${date}|${time ?? ""}|${title}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const href = part.match(TITLE_RE)?.[1].match(/href=['"]([^'"]+)/)?.[1];
    const url = href ? new URL(decodeEntities(href), URL_SPIELPLAN).href : URL_SPIELPLAN;
    const availability = /ausverkauft/i.test(note) ? "sold_out" : /wenig/i.test(note) ? "few_left" : null;
    events.push({
      source_event_id: id,
      title,
      date,
      time,
      detail_url: url,
      ticket_url: url,
      raw_category: availability,
      availability,
      labels: resolveStageLabels({ title, confidence: 0.85 }),
    });
  }
  if (rows === 0) throw new Error("die-2te-heimat: no rows on spielplan.php, markup changed");
  return { source_slug: "die-2te-heimat", display_name: "Die 2te Heimat", events };
}

function cleanText(html: string | undefined): string {
  return decodeEntities(stripHtml(html ?? ""))
    .replace(/\s+/g, " ")
    .trim();
}
