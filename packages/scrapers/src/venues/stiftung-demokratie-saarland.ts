import { decodeEntities, todayIso } from "@museumsufer/core";
import { stripHtml } from "@museumsufer/core/html";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";

/**
 * Stiftung Demokratie Saarland — evening lectures, readings and discussions at
 * its academy in Saarbrücken. The page lists the whole year as Elementor loop
 * items; date and category sit in hidden `data-datum` / `data-kategorie` spans.
 * (The slider on top repeats the events without dates, so those are skipped.)
 */
const LIST_URL = "https://www.stiftung-demokratie-saarland.de/abendveranstaltungen/";
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

const ITEM_SPLIT = '<div data-elementor-type="loop-item"';
const DATE_RE = /data-datum="(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/;
const CATEGORY_RE = /data-kategorie="([^"]*)"/;
const TITLE_RE = /<h3[^>]*>\s*<a href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/;
const SPEAKER_RE = /id="Dozent"[\s\S]*?<div class="elementor-shortcode">([\s\S]*?)<\/div>/;
const VENUE_RE = /elementor-icon-list-text"><p><strong>([\s\S]*?)<\/p>/;
const HOUSE_ADDRESS = "Europaallee 18";

const LABELS: Array<[RegExp, string]> = [
  [/lesung/i, "talk:lesung"],
  [/kabarett/i, "stage:kabarett"],
  [/im gespräch mit|diskussion/i, "talk:diskussion"],
];

export async function scrapeStiftungDemokratieSaarland(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const res = await fetch(LIST_URL, { headers: { "User-Agent": UA, "Accept-Language": "de" } });
  if (!res.ok) throw new Error(`stiftung-demokratie-saarland fetch failed: ${res.status}`);
  const html = await res.text();

  const items = html
    .split(ITEM_SPLIT)
    .slice(1)
    .filter((item) => DATE_RE.test(item));
  if (items.length === 0 && !html.includes(ITEM_SPLIT)) {
    throw new Error("stiftung-demokratie-saarland: no loop items on the page, markup changed");
  }

  const events: CanonicalScrapedEvent[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const [, date, time] = item.match(DATE_RE)!;
    const link = item.match(TITLE_RE);
    if (!link) throw new Error(`stiftung-demokratie-saarland: event on ${date} without a title`);
    const id = `${new URL(link[1]).pathname.split("/").filter(Boolean).pop()}|${date}`;
    if (date < today || seen.has(id)) continue;
    seen.add(id);

    // The hub places events at the academy, so one held elsewhere would get the wrong address.
    const place = cleanText(item.match(VENUE_RE)?.[1]);
    if (place && !place.includes(HOUSE_ADDRESS)) continue;

    // Titles that continue in a subtitle end in a dangling dash.
    const title = cleanText(link[2]).replace(/\s*[–-]$/, "");
    const category = cleanText(item.match(CATEGORY_RE)?.[1]);
    events.push({
      source_event_id: id,
      title,
      performers: cleanText(item.match(SPEAKER_RE)?.[1]).replace(/\s*\|\s*/g, ", ") || null,
      date,
      time,
      detail_url: link[1],
      raw_category: category || null,
      labels: [
        {
          label: LABELS.find(([re]) => re.test(`${category} ${title}`))?.[1] ?? "talk:vortrag",
          confidence: 0.9,
          classifier: "upstream-category",
        },
      ],
    });
  }

  return { source_slug: "stiftung-demokratie-saarland", display_name: "Stiftung Demokratie Saarland", events };
}

function cleanText(html: string | undefined): string {
  return decodeEntities(stripHtml((html ?? "").replace(/<br\s*\/?>/gi, " ")))
    .replace(/\s+/g, " ")
    .trim();
}
