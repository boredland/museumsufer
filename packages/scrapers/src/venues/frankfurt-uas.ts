import { decodeEntities, GERMAN_MONTHS_SHORT, normalizeUrl, stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, ScrapedLabel, VenueScrapeResult } from "../types";

/**
 * Frankfurt University of Applied Sciences (FRA-UAS). Since the autumn 2026
 * relaunch the "Nächste Veranstaltungen" list on /aktuelles/veranstaltungen
 * renders `NewsList__item--event` cards. They cover both public lectures
 * (Ringvorlesungen, Kolloquien, Symposien) and internal-ish stuff (career
 * fairs, study information days, start-up workshops). We keep only the
 * public-talk shapes — SKIP_PATTERNS filters obvious admin events first, then
 * LABELS picks a sub-label by title keyword.
 */
const BASE = "https://www.frankfurt-university.de";
const LIST_URL = `${BASE}/aktuelles/veranstaltungen`;
const UA = "museumsufer event-hub crawler / contact: jonas@bgdlabs.com";

const LIST_RE = /<ol class="NewsList NewsList--event/;
const CARD_SPLIT = '<li class="NewsList__item NewsList__item--event">';
/** `<time datetime="28. Jan. 2027"`; a multi-day event has a start and an end one. */
const DATE_RE = /<time datetime="(\d{1,2})\.\s*([A-Za-zäöü]+)\.?\s*(\d{4})"/g;
/** `<time datetime="17:00">`, start then optional end. */
const TIME_RE = /<time datetime="(\d{1,2}:\d{2})"/g;
const TITLE_RE = /<h3[^>]*NewsItemEvent__heading[^>]*>([\s\S]*?)<\/h3>/;
const LINK_RE = /<a[^>]*class="NewsItemEvent__link"[^>]*href="([^"]+)"/;
const LOCATION_RE = /<div class="NewsItemEvent__location">([\s\S]*?)<\/div>/;
const DESC_RE = /<div class="NewsItemEvent__teaser">([\s\S]*?)<\/div>/;

const SKIP_PATTERNS =
  /karrieremesse|karriere(?:woche|tag|forum|messe)|meet@|start[-\s]?up\s*werkstatt|sprechstunde|mentoring|bewerbung|networking|international\s+week|fokus\s+akademische\s+karriere|mainstudy|studieninformation|werkstatt\s+\d/i;
const LABEL_LESUNG = /\blesung\b|buchvorstellung|buchpr[äa]sentation|liest\s+aus/i;
const LABEL_DISKUSSION = /\bdiskussion\b|\bpodium\b|\bdebatte\b|streitgespr/i;

export async function scrapeFrankfurtUas(): Promise<VenueScrapeResult> {
  const res = await fetch(LIST_URL, {
    headers: { "User-Agent": UA, "Accept-Language": "de-DE,de;q=0.9" },
  });
  if (!res.ok) throw new Error(`frankfurt-uas fetch failed: ${res.status}`);
  const html = await res.text();

  // The list wrapper stays when nothing is on; without it the page was rebuilt.
  if (!LIST_RE.test(html)) throw new Error("frankfurt-uas: no NewsList--event on the events page");

  const today = todayIso();
  const events: CanonicalScrapedEvent[] = [];
  const seen = new Set<string>();

  for (const card of html.split(CARD_SPLIT).slice(1)) {
    const title = cleanText(card.match(TITLE_RE)?.[1]);
    const href = card.match(LINK_RE)?.[1];
    // Each card repeats its meta block in a footer for small screens.
    const [header] = card.split('<div class="NewsItemEvent__footer">');
    const dates = [...header.matchAll(DATE_RE)].map(toIso);
    const [start, end = start] = dates;
    if (!title || !href || !start) throw new Error(`frankfurt-uas: event card without title, link or date: ${title}`);
    if (end < today || SKIP_PATTERNS.test(title)) continue;

    const sourceEventId = href.split("/").filter(Boolean).pop() || `${start}|${title}`;
    if (seen.has(sourceEventId)) continue;
    seen.add(sourceEventId);

    const [time = null, endTime = null] = [...header.matchAll(TIME_RE)].map((m) => m[1].padStart(5, "0"));
    const description = cleanText(card.match(DESC_RE)?.[1]) || null;

    events.push({
      source_event_id: sourceEventId,
      title,
      description,
      date: start,
      time,
      end_date: end !== start ? end : null,
      end_time: endTime,
      detail_url: normalizeUrl(href, BASE),
      ticket_url: null,
      image_url: null,
      venue_room: cleanText(card.match(LOCATION_RE)?.[1]) || null,
      raw_category: null,
      labels: [labelFor(title, description)],
    });
  }

  return { source_slug: "frankfurt-uas", display_name: "Frankfurt University of Applied Sciences", events };
}

function toIso([, day, monthName, year]: RegExpMatchArray): string {
  const month = GERMAN_MONTHS_SHORT[monthName.toLowerCase().slice(0, 3)];
  if (!month) throw new Error(`frankfurt-uas: unknown month "${monthName}"`);
  return `${year}-${String(month).padStart(2, "0")}-${day.padStart(2, "0")}`;
}

function cleanText(html: string | undefined): string {
  return stripHtml(decodeEntities(html ?? ""))
    .replace(/\s+/g, " ")
    .trim();
}

function labelFor(title: string, description: string | null): ScrapedLabel {
  const haystack = `${title} ${description ?? ""}`;
  if (LABEL_LESUNG.test(haystack)) {
    return { label: "talk:lesung", confidence: 0.85, classifier: "keyword:event" };
  }
  if (LABEL_DISKUSSION.test(haystack)) {
    return { label: "talk:diskussion", confidence: 0.85, classifier: "keyword:event" };
  }
  return { label: "talk:vortrag", confidence: 0.8, classifier: "scraper-hardcoded" };
}
