import { decodeEntities, GERMAN_MONTHS, stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, ScrapedLabel, VenueScrapeResult } from "../types";

/**
 * Garage Saarbrücken — rock/metal/punk/indie club operated by Saarevent GmbH.
 * Every show is a product in their WooCommerce shop, read through its public
 * Store API. Date, room and times open the product text: "Freitag, 10. Dezember
 * 2027 | Garage, Saarbrücken / Einlass: 18:30 Uhr | Beginn: 19:30 Uhr".
 */
const API = "https://www.saarevent.com/wp-json/wc/store/v1/products?per_page=100&orderby=date";
/** Newest products first; shows go on sale about a year ahead, some 100 products a quarter. */
const PAGES = [1, 2, 3];
const DATE_RE = /(\d{1,2})\.\s*(?:(\d{1,2})\.|([A-Za-zä]+))\s*(\d{4})/;
/** Saarevent also promotes in Saarlandhalle, Dillingen and open air. */
const IN_HOUSE_RE = /garage|kleiner k|studio 30/i;

export async function scrapeGarageSaarbruecken(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const pages = await Promise.all(
    PAGES.map(async (page) => {
      const res = await fetch(`${API}&page=${page}`, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(`garage-saarbruecken fetch failed: ${res.status}`);
      return (await res.json()) as Product[];
    }),
  );

  const events: CanonicalScrapedEvent[] = [];
  const seen = new Set<number>();
  let dated = 0;
  for (const product of pages.flat()) {
    // Vouchers, posters and season parties carry no date line.
    const intro = cleanText(product.description)
      .split(/\bINFO\b/)[0]
      .slice(0, 600);
    const day = intro.match(DATE_RE);
    const month = day?.[2] ? Number(day[2]) : GERMAN_MONTHS[day?.[3]?.toLowerCase() ?? ""];
    if (!day || !month || seen.has(product.id)) continue;
    seen.add(product.id);
    dated++;

    const date = `${day[4]}-${String(month).padStart(2, "0")}-${day[1].padStart(2, "0")}`;
    const room = intro
      .slice((day.index ?? 0) + day[0].length)
      .match(/^\s*\|?\s*([\s\S]*?)\s*(?:\||Einlass|Beginn)/)?.[1];
    if (date < today || !room || !IN_HOUSE_RE.test(room)) continue;

    const clock = intro.match(/Beginn\s*:?\s*(\d{1,2})[:.](\d{2})/);
    const cents = Number(product.prices.price);
    const name = cleanText(product.name);
    const soldOut = !product.is_in_stock || /^ausverkauft/i.test(name);
    events.push({
      source_event_id: product.slug,
      title: name.replace(/^ausverkauft\s*:\s*/i, ""),
      date,
      time: clock ? `${clock[1].padStart(2, "0")}:${clock[2]}` : null,
      detail_url: product.permalink,
      ticket_url: product.permalink,
      image_url: product.images[0]?.src ?? null,
      price_min: cents > 0 ? cents / 10 ** product.prices.currency_minor_unit : null,
      venue_room: /kleiner k/i.test(room) ? "Kleiner Klub" : /studio 30/i.test(room) ? "Studio 30" : null,
      raw_category: product.categories.map((c) => c.slug).join(", ") || null,
      availability: soldOut ? "sold_out" : null,
      labels: labelsFor(new Set(product.categories.map((c) => c.slug))),
    });
  }
  if (dated === 0) throw new Error("garage-saarbruecken: no product with a date line, text layout changed");
  events.sort((a, b) => a.date.localeCompare(b.date) || a.source_event_id.localeCompare(b.source_event_id));
  return { source_slug: "garage-saarbruecken", display_name: "Garage Saarbrücken", events };
}

function labelsFor(categories: Set<string>): ScrapedLabel[] {
  const has = (...slugs: string[]) => slugs.some((s) => categories.has(s));
  let label = "music:pop";
  if (has("comedy", "show")) label = "stage:comedy";
  else if (has("rock", "hard-n-heavy", "hardcore-punk", "alternative-independent")) label = "music:rock";
  else if (has("lesung-spoken-word")) label = "talk:lesung";
  else if (has("disco")) label = "music:club";
  return [{ label, confidence: 0.9, classifier: "upstream-category" }];
}

function cleanText(html: string): string {
  return decodeEntities(stripHtml(html.replace(/<br\s*\/?>|<\/p>/gi, " ")))
    .replace(/\s+/g, " ")
    .trim();
}

interface Product {
  id: number;
  name: string;
  slug: string;
  permalink: string;
  description: string;
  is_in_stock: boolean;
  /** Minor units: "2820" is 28.20 €. "0" when tickets are sold elsewhere. */
  prices: { price: string; currency_minor_unit: number };
  images: Array<{ src: string }>;
  categories: Array<{ slug: string }>;
}
