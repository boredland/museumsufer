import { stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";

/**
 * Literaturhaus Hamburg. The public list stops at nine entries, so we take the
 * upcoming events from the WordPress REST index — which carries the date only
 * in the slug ("silke-stamm-2027-02-02") — and read time, place and prices from
 * each event's page. New posts come first in the index and events are published
 * weeks ahead, so the newest 100 of 3,000 cover everything upcoming.
 */

const INDEX_URL =
  "https://www.literaturhaus-hamburg.de/wp-json/wp/v2/veranstaltungen?per_page=100&_fields=slug,link,title";

/** Closed or participatory formats, not an evening one can drop in on. */
const SKIP_RE = /schreibworkshop|schreibwerkstatt|buchclub|lesekreis/i;

export async function scrapeLiteraturhausHamburg(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const res = await fetch(INDEX_URL);
  if (!res.ok) throw new Error(`literaturhaus-hamburg index failed: ${res.status}`);
  const posts = (await res.json()) as { slug: string; link: string; title: { rendered: string } }[];
  if (posts.length === 0) throw new Error("literaturhaus-hamburg: empty event index");

  const events: CanonicalScrapedEvent[] = [];
  for (const post of posts) {
    const title = stripHtml(post.title.rendered);
    const slugDate = post.slug.match(/(\d{4}-\d{2}-\d{2})(?:-\d+)?$/)?.[1];
    if (!slugDate || slugDate < today || SKIP_RE.test(title)) continue;
    const page = await fetch(post.link);
    if (!page.ok) throw new Error(`literaturhaus-hamburg ${post.slug} failed: ${page.status}`);
    const event = parseDetail(await page.text(), title, post);
    if (event && event.date >= today) events.push(event);
  }
  events.sort((a, b) => a.date.localeCompare(b.date) || a.source_event_id.localeCompare(b.source_event_id));
  return { source_slug: "literaturhaus-hamburg", display_name: "Literaturhaus Hamburg", events };
}

function parseDetail(html: string, title: string, post: { slug: string; link: string }): CanonicalScrapedEvent | null {
  // The page's own date wins: slugs keep the old one when an event moves.
  const when = html.match(
    /mod__events_date">\s*\S+ (\d{1,2})\.(\d{1,2})\.(\d{2})\s*<\/div>\s*<div class="text__large mb-1">([^<]*)</,
  );
  if (!when) return null;
  const badges = [...html.matchAll(/event__badge event__badge[^>]*>([^<]*)</g)].map((m) => stripHtml(m[1])).join(" ");
  if (/abgesagt|entfällt|verschoben/i.test(badges)) return null;

  // "19.30 Uhr", "9.00–12.00 Uhr"; in "17.00 | 19.30 Uhr" the reading follows a film screening.
  const time = when[4]
    .split("|")
    .pop()
    ?.match(/(\d{1,2})[.:](\d{2})/);
  const room = stripHtml(html.match(/mod__events_meta_title">Ort:<\/span>([\s\S]*?)<\/div>/)?.[1] ?? "");
  const lead = stripHtml(html.match(/<div class="text__lead[^"]*">([\s\S]*?)<\/div>/)?.[1] ?? "") || null;
  const text = stripHtml(html.match(/<div class="[^"]*mod__events_text[^"]*">([\s\S]*?)<\/div>/)?.[1] ?? "");
  const prices = priceRange(stripHtml(html.match(/button__ticket_price mr-3[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? ""));
  const soldOut = /ausgebucht|ausverkauft/i.test(badges);
  return {
    source_event_id: post.slug,
    title,
    subtitle: lead,
    description: text.slice(0, 2000) || lead,
    date: `20${when[3]}-${when[2].padStart(2, "0")}-${when[1].padStart(2, "0")}`,
    time: time ? `${time[1].padStart(2, "0")}:${time[2]}` : null,
    detail_url: post.link,
    ticket_url: html.match(/href="([^"]+)"[^>]*class="[^"]*button__ticket\b/)?.[1] ?? post.link,
    image_url: html.match(/image__wrap_container"><img[^>]*\bsrc="([^"]+)"/)?.[1] ?? null,
    ...prices,
    venue_room: room || null,
    availability: soldOut ? "sold_out" : null,
    labels: [
      {
        label: /philosophisches café|diskussion|podium/i.test(title) ? "talk:diskussion" : "talk:lesung",
        confidence: 0.9,
        classifier: "scraper-hardcoded",
      },
    ],
  };
}

/** "€ 16,–/10,–": full and reduced price. In "Film: … | Lesung: …" the reading comes last. */
function priceRange(text: string): { price_min: number | null; price_max: number | null } {
  if (/eintritt frei/i.test(text)) return { price_min: 0, price_max: null };
  const amounts = [...(text.split("|").pop() ?? "").matchAll(/(\d+),(?:–|-|(\d{2}))/g)].map((m) =>
    Number(`${m[1]}.${m[2] ?? "00"}`),
  );
  if (amounts.length === 0) return { price_min: null, price_max: null };
  return { price_min: Math.min(...amounts), price_max: Math.max(...amounts) };
}
