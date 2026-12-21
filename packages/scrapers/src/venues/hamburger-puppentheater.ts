import { decodeEntities, GERMAN_MONTHS_SHORT, stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";
import { resolveStageLabels } from "./_stage-labels";

/**
 * Hamburger Puppentheater ("flachsland", Barmbek). The house's own programme
 * page lists the season as `Termin--Item` cards: "08. apr", "Do 19:30", title,
 * company. Dates carry no year; the page runs about half a year ahead.
 */
const BASE = "https://hamburgerpuppentheater.de/";
const PROGRAMME_URL = `${BASE}home/programm/spielplan/`;
const CARD_SPLIT = /<div class="col Termin--Item">/;
const DATE_RE = /Termin--Datum">[\s\S]*?(\d{1,2})\.\s*([a-zä]{3})/i;
const TIME_BLOCK_RE = /Termin--Zeit">([\s\S]*?)<\/p>/;
const TITLE_RE = /Termin--Titel">\s*<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/;

export async function scrapeHamburgerPuppentheater(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const [thisYear, thisMonth] = today.split("-").map(Number);
  const res = await fetch(PROGRAMME_URL);
  if (!res.ok) throw new Error(`hamburger-puppentheater fetch failed: ${res.status}`);
  const html = await res.text();
  if (!html.includes("unser spielplan")) throw new Error("hamburger-puppentheater: programme page changed");

  const events: CanonicalScrapedEvent[] = [];
  const seen = new Set<string>();
  for (const card of html.split(CARD_SPLIT).slice(1)) {
    const day = card.match(DATE_RE);
    const month = GERMAN_MONTHS_SHORT[day?.[2].toLowerCase() ?? ""];
    const link = card.match(TITLE_RE);
    if (!day || !month || !link) throw new Error("hamburger-puppentheater: card without date or title");
    const year = month < thisMonth - 2 ? thisYear + 1 : thisYear;
    const date = `${year}-${String(month).padStart(2, "0")}-${day[1].padStart(2, "0")}`;
    const note = field(card, "Extrainfo");
    if (date < today || /abgesagt|entfällt/i.test(note)) continue;

    const title = cleanText(link[2]);
    const company = field(card, "Buehne") || null;
    const url = new URL(decodeEntities(link[1]), BASE).href;
    const image = card.match(/<img[^>]*\bsrc="([^"]+)"/)?.[1];
    const soldOut = /ausverkauft/i.test(note);
    // School mornings are sometimes played twice: "Di 09:00 + 10:30".
    const times = [...cleanText(card.match(TIME_BLOCK_RE)?.[1]).matchAll(/(\d{1,2})[:.](\d{2})/g)].map(
      (m) => `${m[1].padStart(2, "0")}:${m[2]}`,
    );
    for (const time of times.length > 0 ? times : [null]) {
      const id = `${new URL(url).searchParams.get("stueck") ?? title}|${date}|${time ?? ""}`;
      if (seen.has(id)) continue;
      seen.add(id);
      events.push({
        source_event_id: id,
        title,
        subtitle: company,
        description: company,
        date,
        time,
        detail_url: url,
        ticket_url: url,
        image_url: image ? new URL(decodeEntities(image), BASE).href : null,
        raw_category: soldOut ? "sold_out" : null,
        availability: soldOut ? "sold_out" : null,
        labels: resolveStageLabels({ title, subtitle: company, confidence: 0.85 }),
      });
    }
  }
  return { source_slug: "hamburger-puppentheater", display_name: "Hamburger Puppentheater", events };
}

function field(card: string, name: string): string {
  return cleanText(card.match(new RegExp(`Termin--${name}">([\\s\\S]*?)</p>`))?.[1]);
}

function cleanText(html: string | undefined): string {
  return decodeEntities(stripHtml(html ?? ""))
    .replace(/\s+/g, " ")
    .trim();
}
