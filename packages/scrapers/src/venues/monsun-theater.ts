import { decodeEntities, GERMAN_MONTHS, stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";
import { resolveStageLabels } from "./_stage-labels";

/** monsun.theater (Ottensen) — its own /spielplan lists every performance on one page. */
const BASE = "https://monsun.theater";
const ROW_SPLIT = "<!-- Event's category from the Kategorien taxonomy -->";
const DATE_RE = /(?:Mon|Diens|Mitt|Donners|Frei|Sams|Sonn)[a-z]*,\s*(\d{1,2})\.\s*([A-Za-zä]+)\s*(\d{4})/;
const TIME_RE = />\s*(\d{1,2}):(\d{2})\s*Uhr/;
const LINK_RE = /<a href="(\/veranstaltungen\/(?!kategorien)[^"]+)">([\s\S]*?)<\/a>/g;

export async function scrapeMonsunTheater(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const res = await fetch(`${BASE}/spielplan`);
  if (!res.ok) throw new Error(`monsun-theater fetch failed: ${res.status}`);
  const html = await res.text();
  if (!html.includes("Month's name with iso dates")) throw new Error("monsun-theater: programme markup changed");

  const events: CanonicalScrapedEvent[] = [];
  const seen = new Set<string>();
  for (const row of html.split(ROW_SPLIT).slice(1)) {
    const day = row.match(DATE_RE);
    const month = GERMAN_MONTHS[day?.[2].toLowerCase() ?? ""];
    // Title, then optional subtitle and company, all linking to the show.
    const [title, ...lines] = [...row.matchAll(LINK_RE)].map((m) => cleanText(m[2])).filter(Boolean);
    const path = row.match(/<a href="(\/veranstaltungen\/(?!kategorien)[^"]+)"/)?.[1];
    if (!day || !month || !title || !path) throw new Error(`monsun-theater: unreadable row "${title ?? ""}"`);
    const date = `${day[3]}-${String(month).padStart(2, "0")}-${day[1].padStart(2, "0")}`;
    if (date < today || /\b(?:abgesagt|entfällt)\b/i.test(row)) continue;

    const clock = row.match(TIME_RE);
    const time = clock ? `${clock[1].padStart(2, "0")}:${clock[2]}` : null;
    const id = `${path.split("/").pop()}|${date}|${time ?? ""}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const subtitle = lines.join(" · ") || null;
    const soldOut = /ausverkauft/i.test(row);
    events.push({
      source_event_id: id,
      title,
      subtitle,
      description: subtitle,
      date,
      time,
      detail_url: `${BASE}${path}`,
      ticket_url: `${BASE}${path}`,
      raw_category: soldOut ? "sold_out" : null,
      availability: soldOut ? "sold_out" : null,
      labels: resolveStageLabels({ title, subtitle, confidence: 0.85 }),
    });
  }
  return { source_slug: "monsun-theater", display_name: "Monsun Theater", events };
}

function cleanText(html: string): string {
  return decodeEntities(stripHtml(html)).replace(/\s+/g, " ").trim();
}
