import { classifyMusic } from "@museumsufer/classify";
import { decodeEntities, stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, ScrapedLabel, VenueScrapeResult } from "../types";

/**
 * Deutsch-Amerikanisches Institut (DAI) Heidelberg — talks, readings, concerts
 * at Sofienstraße 12. The site's calendar is an Algolia search over its events
 * index; we ask the same index with the search-only key the page hands to every
 * visitor, read from the page so a rotated key does not break us. Language
 * courses, clubs and library hours are left out via the category.
 */
const CALENDAR_URL = "https://dai-heidelberg.de/de/veranstaltungen/";
const INDEX = "du_dai_dai_event";
const CATEGORY = "Kulturveranstaltungen";
const PAGE_SIZE = 200;
/** Festival headers listed next to their own dated programme ("37. Heidelberger Klavierwoche"). */
const UMBRELLA_RE = /^\d+\. (?:heidelberger klavierwoche|internationales festival)/i;

export async function scrapeDaiHeidelberg(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const page = await fetch(CALENDAR_URL);
  if (!page.ok) throw new Error(`dai-heidelberg fetch failed: ${page.status}`);
  const html = await page.text();
  const appId = html.match(/"application_id":"(\w+)"/)?.[1];
  const key = html.match(/"search_api_key":"(\w+)"/)?.[1];
  if (!appId || !key) throw new Error("dai-heidelberg: no search config in the calendar page");

  const res = await fetch(`https://${appId}-dsn.algolia.net/1/indexes/${INDEX}/query`, {
    method: "POST",
    headers: { "X-Algolia-Application-Id": appId, "X-Algolia-API-Key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      query: "",
      hitsPerPage: PAGE_SIZE,
      filters: `language:de AND event_date >= ${Date.parse(`${today}T00:00:00Z`) / 1000}`,
    }),
  });
  if (!res.ok) throw new Error(`dai-heidelberg search failed: ${res.status}`);
  const { hits } = (await res.json()) as { hits: DaiHit[] };
  if (hits.length === 0) throw new Error("dai-heidelberg: search returned no upcoming events");

  const events: CanonicalScrapedEvent[] = [];
  for (const hit of hits) {
    if (!hit.taxonomies.dai_event_category.includes(CATEGORY) || !hit.dai_event_datetime) continue;
    // Wall-clock text; `event_date` holds the same digits as if they were UTC.
    const [date, clock] = hit.dai_event_datetime.split(" ");
    const title = cleanText(hit.title);
    const artist = cleanText(hit.dai_event_artist) || null;
    if (date < today || UMBRELLA_RE.test(title) || /^(?:abgesagt|entfällt)/i.test(title)) continue;
    const types = hit.taxonomies.dai_event_type;
    events.push({
      source_event_id: hit.objectID,
      title,
      subtitle: artist,
      description: cleanText(hit.content).slice(0, 2000) || null,
      date,
      time: clock && clock !== "00:00:00" ? clock.slice(0, 5) : null,
      detail_url: hit.permalink,
      ticket_url: hit.permalink,
      image_url: hit.thumbnails?.full || null,
      venue_room: hit.taxonomies.dai_event_location[0] ?? null,
      raw_category: types.join(", ") || null,
      city: "heidelberg",
      lat: 49.409,
      lon: 8.689,
      labels: labelsFor(types, title, artist),
    });
  }
  events.sort((a, b) => a.date.localeCompare(b.date) || a.source_event_id.localeCompare(b.source_event_id));
  return { source_slug: "dai-heidelberg", display_name: "DAI Heidelberg", events };
}

function labelsFor(types: string[], title: string, artist: string | null): ScrapedLabel[] {
  const has = (type: string) => types.includes(type);
  const names: string[] = [];
  // The silent-film festival carries "Konzert" too, for the live accompaniment.
  if (has("Film")) names.push("film:cinema");
  else if (has("Konzert")) names.push(`music:${classifyMusic(title, artist, null, "classical")}`);
  if (has("Theater")) names.push("stage:theater");
  if (has("Im Dialog")) names.push("talk:diskussion");
  else if (has("Musical Sunday")) names.push("talk:vortrag");
  else if (has("Literatur") && !has("Theater")) names.push("talk:lesung");
  if (names.length === 0) names.push("talk:vortrag");
  return names.map((label) => ({ label, confidence: 0.9, classifier: "upstream-category" }));
}

function cleanText(html: string | undefined): string {
  return decodeEntities(stripHtml(html ?? ""))
    .replace(/\u00ad/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

interface DaiHit {
  objectID: string;
  title: string;
  content?: string;
  permalink: string;
  dai_event_datetime?: string;
  dai_event_artist?: string;
  thumbnails?: { full?: string | false };
  taxonomies: { dai_event_category: string[]; dai_event_type: string[]; dai_event_location: string[] };
}
