import { decodeEntities, todayIso } from "@museumsufer/core";
import { stripHtml } from "@museumsufer/core/html";
import type { CanonicalScrapedEvent, ScrapedLabel, VenueScrapeResult } from "../types";
import { mapPool } from "./_valencia-music";

/**
 * Schlachthof Wiesbaden — rock, pop, metal and hip-hop concerts plus comedy and
 * readings. Every page of the site embeds the whole programme in its menu, one
 * panel per category, with full dates. We read the "konzert" and "lesung"
 * panels; "party", "flohmarkt" and "sonstiges" (workshops, dinners) stay out.
 * Start time and prices are only on the detail pages.
 */
const BASE = "https://schlachthof-wiesbaden.de";
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
const DETAIL_CONCURRENCY = 6;

const PANEL_SPLIT = "x-show=\"submenu == '";
const ENTRY_RE =
  /href="(https:\/\/schlachthof-wiesbaden\.de\/events\/([^"]+))"[^>]*>\s*<div[^>]*>[^<]*?(\d{2})\.(\d{2})\.(\d{2})\s*<\/div>\s*<div>\s*<span[^>]*>([\s\S]*?)<\/span>([\s\S]*?)<\/a>/g;
/** Listed under the old date with a note; a moved show gets its own entry for the new one. */
const OFF_RE = /^(?:fällt aus|verschoben|abgesagt|verlegt)\b/i;
const SOLD_OUT_RE = /^ausverkauft!?\s*-?\s*/i;

/** Shows the Schlachthof only promotes. The Frankfurt halls have their own listings. */
const ELSEWHERE_RE = /\bin der (?:festhalle|jahrhunderthalle) frankfurt|\bim murnau/i;
const KURHAUS = { lat: 50.0848, lon: 8.2476 };

export async function scrapeSchlachthofWiesbaden(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const panels = new Map(
    (await fetchHtml(`${BASE}/`))
      .split(PANEL_SPLIT)
      .slice(1)
      .map((panel) => [panel.slice(0, panel.indexOf("'")), panel] as const),
  );

  const entries = ["konzert", "lesung"].flatMap((category) =>
    [...(panels.get(category) ?? "").matchAll(ENTRY_RE)].map((m) => ({
      category,
      url: m[1],
      slug: m[2],
      date: `20${m[5]}-${m[4]}-${m[3]}`,
      title: cleanText(m[6]),
      lines: m[7]
        .split(/<br\s*\/?>/)
        .map(cleanText)
        .filter(Boolean),
    })),
  );
  if (!entries.some((e) => e.category === "konzert")) {
    throw new Error("schlachthof-wiesbaden: no entries in the konzert panel, markup changed");
  }

  const kept = entries.filter(
    (e) => e.date >= today && !e.lines.some((l) => OFF_RE.test(l)) && !ELSEWHERE_RE.test(e.lines.join(" ")),
  );
  const details = await mapPool(kept, DETAIL_CONCURRENCY, async (e) => {
    try {
      return parseDetail(await fetchHtml(e.url));
    } catch (err) {
      console.warn(`schlachthof-wiesbaden detail ${e.slug}: ${err instanceof Error ? err.message : err}`);
      return null;
    }
  });
  if (kept.length > 0 && !details.some((d) => d?.time)) {
    throw new Error("schlachthof-wiesbaden: no detail page has a start time, markup changed");
  }

  const events = kept.map((e, i): CanonicalScrapedEvent => {
    const detail = details[i];
    const soldOut = e.lines.some((l) => SOLD_OUT_RE.test(l));
    const lines = e.lines.map((l) => l.replace(SOLD_OUT_RE, "")).filter(Boolean);
    const style = lines.at(-1) ?? "";
    return {
      source_event_id: e.slug,
      title: e.title,
      subtitle: lines.join(" · ") || null,
      date: e.date,
      time: detail?.time ?? null,
      detail_url: e.url,
      ticket_url: e.url,
      image_url: detail?.image ?? null,
      price_min: detail?.priceMin ?? null,
      price_max: detail?.priceMax ?? null,
      venue_room: style.match(/\b(?:in der|im|in)\s+([A-ZÄÖÜ]{4}[^/]*)/)?.[1].trim() ?? null,
      availability: soldOut ? "sold_out" : null,
      ...(/\bim kurhaus wiesbaden/i.test(style) ? KURHAUS : {}),
      labels: labelsFor(e.category, `${e.title} ${style}`),
    };
  });

  return { source_slug: "schlachthof-wiesbaden", display_name: "Schlachthof Wiesbaden", events };
}

function labelsFor(category: string, text: string): ScrapedLabel[] {
  return [{ label: labelFor(category, text), confidence: 0.9, classifier: "upstream-category" }];
}

function labelFor(category: string, text: string): string {
  if (category === "konzert") {
    if (/sinfonie|klassik|orchester/i.test(text)) return "music:classical";
    if (/\brap\b|deutschrap|hip.?hop/i.test(text)) return "music:pop";
    if (/metal|punk|rock|core\b|stoner|grunge|hardcore/i.test(text)) return "music:rock";
    if (/electronica|electro\b|\bebm\b/i.test(text)) return "music:electronic";
    if (/\bjazz|swing/i.test(text)) return "music:jazz";
    return "music:pop";
  }
  if (/comedy|stand.?up/i.test(text)) return "stage:comedy";
  if (/theater/i.test(text)) return "stage:theater";
  if (/lesung|poetry slam/i.test(text)) return "talk:lesung";
  if (/science slam/i.test(text)) return "talk:vortrag";
  return "event:venue";
}

function parseDetail(html: string) {
  const text = cleanText(html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, " "));
  const clock = text.match(/\bBeginn:?\s*(\d{1,2})[:.](\d{2})/);
  const prices = [
    ...(text.match(/(?:\b(?:AK|VVK)\s*€\s*\d+(?:[.,]\d{2})?[\s/]*)+/)?.[0] ?? "").matchAll(/€\s*(\d+(?:[.,]\d{2})?)/g),
  ]
    .map((m) => Number(m[1].replace(",", ".")))
    .filter((n) => n > 0);
  const image = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  return {
    time: clock ? `${clock[1].padStart(2, "0")}:${clock[2]}` : null,
    priceMin: prices.length > 0 ? Math.min(...prices) : null,
    priceMax: prices.length > 0 ? Math.max(...prices) : null,
    image: image ? decodeEntities(image) : null,
  };
}

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "de" } });
  if (!res.ok) throw new Error(`schlachthof-wiesbaden fetch failed: ${res.status} ${url}`);
  return res.text();
}

function cleanText(html: string): string {
  return decodeEntities(stripHtml(html)).replace(/\s+/g, " ").trim();
}
