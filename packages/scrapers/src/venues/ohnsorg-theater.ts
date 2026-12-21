import { decodeEntities, stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";
import { resolveStageLabels } from "./_stage-labels";

/**
 * Ohnsorg-Theater. The calendar strip on the homepage has every performance
 * with its time, but cuts titles at 23 characters ("Novecento – De Geschicht...").
 * Full title, text and image come from the site's WordPress API and are joined
 * by title prefix.
 */
const BASE = "https://www.ohnsorg.de";
const SHOWS_URL = `${BASE}/wp-json/wp/v2/ohnsorg_events?per_page=100&_embed=wp:featuredmedia`;
/** `performance1798156800`: the day, as UTC midnight. */
const DAY_SPLIT = /<div class="performance performance(\d+)">/;
const ITEM_RE =
  /<div class="item[^"]*">\s*<a href="([^"]*)"[^>]*>\s*<span class="time">\s*(\d{1,2}):(\d{2})h?\s*<\/span>\s*<span class="title">([\s\S]*?)<\/span>/g;
/** House tours sit in the calendar like performances. */
const NOT_A_SHOW_RE = /^(?:theaterführungen|6er-ticket)/i;

export async function scrapeOhnsorgTheater(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const [homepage, showsRes] = await Promise.all([fetch(`${BASE}/`), fetch(SHOWS_URL)]);
  if (!homepage.ok || !showsRes.ok) {
    throw new Error(`ohnsorg-theater fetch failed: ${homepage.status}/${showsRes.status}`);
  }
  const shows = ((await showsRes.json()) as WpShow[])
    .map((s) => ({ ...s, name: cleanText(s.title.rendered) }))
    // "Zwerg Nase" also has a page for school performances; the plain one is shorter.
    .sort((a, b) => a.name.length - b.name.length || a.id - b.id);

  const [, ...days] = (await homepage.text()).split(DAY_SPLIT);
  if (days.length === 0) throw new Error("ohnsorg-theater: no calendar on the homepage, markup changed");

  const events: CanonicalScrapedEvent[] = [];
  const seen = new Set<string>();
  for (let i = 0; i + 1 < days.length; i += 2) {
    const date = new Date(Number(days[i]) * 1000).toISOString().slice(0, 10);
    if (date < today) continue;
    for (const [, href, hour, minute, rawTitle] of days[i + 1].matchAll(ITEM_RE)) {
      const short = cleanText(rawTitle);
      const prefix = short.replace(/\s*\.\.\.$/, "");
      if (!prefix || NOT_A_SHOW_RE.test(prefix)) continue;
      const show =
        prefix === short ? shows.find((s) => s.name === short) : shows.find((s) => s.name.startsWith(prefix));
      const title = show?.name ?? short;
      const time = `${hour.padStart(2, "0")}:${minute}`;
      const id = `${show?.slug ?? prefix}|${date}|${time}`;
      if (seen.has(id)) continue;
      seen.add(id);

      events.push({
        source_event_id: id,
        title,
        description: cleanText(show?.excerpt?.rendered).replace(/\s*\[…\]$/, "…") || null,
        date,
        time,
        detail_url: show?.link ?? `${BASE}/`,
        ticket_url: decodeEntities(href) || show?.link || null,
        image_url: show?._embedded?.["wp:featuredmedia"]?.[0]?.source_url ?? null,
        labels: resolveStageLabels({ title, confidence: 0.85 }),
      });
    }
  }
  return { source_slug: "ohnsorg-theater", display_name: "Ohnsorg-Theater", events };
}

function cleanText(html: string | undefined): string {
  return decodeEntities(stripHtml(html ?? ""))
    .replace(/\s+/g, " ")
    .trim();
}

interface WpShow {
  id: number;
  slug: string;
  link: string;
  title: { rendered: string };
  excerpt?: { rendered: string };
  _embedded?: { "wp:featuredmedia"?: Array<{ source_url?: string }> };
}
