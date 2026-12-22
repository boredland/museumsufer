import { todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";
import {
  absolute,
  clean,
  EXHIBITION_LABEL,
  eventLabels,
  expectFound,
  fetchText,
  iso,
  monthNumber,
  parseDateSpan,
  VALENCIA,
} from "./_valencia";

/**
 * IVAM (Institut Valencià d'Art Modern). Its WordPress theme renders the
 * `/es/exposiciones/` and `/es/actividades/` archives as server-side
 * `ivam-post-card` blocks grouped by `data-timeline` (present / future / past);
 * the past group is skipped. Card dates are "28 oct. 2026 – 11 abr. 2027".
 *
 * A card with a range is a recurring programme ("13 sep. 2025 – 20 dic. 2026"), not a
 * multi-day event. The app drops events dated before yesterday, so such a card would
 * vanish (or sit under its 2024 start). Its detail page lists the actual sessions
 * ("Sábado 5 de septiembre, 11h", "14 y 28 noviembre"); those become one event each.
 * A range with no session list is kept only when it starts in the future (a play space
 * opening on a given day); standing offers that began in the past are dropped.
 *
 * The host answers 429 after a handful of quick requests from a CI runner, so the
 * detail pages are read slowly, and one that stays refused is left out rather than
 * failing the source: the hub keeps the sessions it already has on file, for 14 days.
 * Often not all pages fit the time budget, so each day starts one page further on
 * and every page gets its turn well within that.
 */
const BASE = "https://ivam.es";
const SLUG = "ivam";
const DETAIL_PAUSE_MS = 1_500;
const RETRY_PAUSE_MS = 10_000;
/** Leaves room for one slow request before the hub's 90 s limit. */
const DETAIL_BUDGET_MS = 60_000;

export async function scrapeIvam(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const deadline = Date.now() + DETAIL_BUDGET_MS;
  const exhibitions = await fetchText(`${BASE}/es/exposiciones/`);
  const activities = await fetchText(`${BASE}/es/actividades/`);
  const events = [...expectFound(parseCards(exhibitions, today, true), "ivam.es exposiciones")];
  const skipped: string[] = [];
  const cards = expectFound(parseCards(activities, today, false), "ivam.es actividades");
  events.push(...cards.filter((c) => !c.end_date));
  for (const card of rotate(
    cards.filter((c) => c.end_date),
    today,
  )) {
    const html = await fetchDetail(card.detail_url!, deadline);
    if (html === null) skipped.push(card.title);
    else events.push(...expandSessions(card, html, today));
  }
  if (skipped.length > 0) console.warn(`ivam: ${skipped.length} detail pages not read: ${skipped.join("; ")}`);
  return { source_slug: SLUG, display_name: "IVAM", events };
}

/** Starts the list one place later each day; the same all day long, so reruns agree. */
function rotate<T>(items: T[], today: string): T[] {
  const start = items.length > 0 ? (Date.parse(today) / 86_400_000) % items.length : 0;
  return [...items.slice(start), ...items.slice(0, start)];
}

/** One detail page, retried once after a pause; null when refused or out of time. */
async function fetchDetail(url: string, deadline: number): Promise<string | null> {
  for (const pause of [DETAIL_PAUSE_MS, RETRY_PAUSE_MS]) {
    if (Date.now() + pause > deadline) return null;
    await new Promise((resolve) => setTimeout(resolve, pause));
    try {
      return await fetchText(url);
    } catch (err) {
      console.warn(`ivam: ${(err as Error).message}`);
    }
  }
  return null;
}

const WEEKDAY = "(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)";
// "Sábado 5 de septiembre, 11h" / "14 y 28 noviembre" / "Domingo 07 febrero, 12h"; must open the line.
const SESSION_RE = new RegExp(
  `^\\s*(?:${WEEKDAY}\\s+)?(\\d{1,2}(?:\\s*(?:,|y)\\s*\\d{1,2})*)\\s+(?:de\\s+)?([A-Za-zñ]+)(?:\\s+de\\s+(\\d{4}))?`,
  "i",
);
const TIME_RE = /\b(\d{1,2})(?::(\d{2}))?\s*h\b/;

function expandSessions(card: CanonicalScrapedEvent, html: string, today: string): CanonicalScrapedEvent[] {
  const body = html.slice(html.indexOf("<main"), html.indexOf("Relacionados"));
  // Only tags break lines: the source puts "Horario:" and "17:30h" on separate ones.
  const lines = body
    .replace(/\s+/g, " ")
    .replace(/<\/(?:p|li|div|h\d)>|<br\s*\/?>/gi, "\n")
    .split("\n")
    .map((l) => clean(l))
    .filter(Boolean);
  const defaultTime = lines.find((l) => /^Horario:/i.test(l))?.match(TIME_RE);
  let year = Number(today.slice(0, 4));
  const sessions = new Map<string, CanonicalScrapedEvent>();
  for (const line of lines) {
    const heading = line.match(/^Fechas\s+(\d{4})/i);
    if (heading) year = Number(heading[1]);
    const m = line.match(SESSION_RE);
    const month = m ? monthNumber(m[2]) : null;
    if (!m || !month) continue;
    const time = line.slice(m[0].length).match(TIME_RE) ?? defaultTime;
    for (const day of m[1].match(/\d{1,2}/g) ?? []) {
      const date = iso(m[3] ?? year, month, day);
      if (date < today) continue;
      const hhmm = time ? `${time[1].padStart(2, "0")}:${time[2] ?? "00"}` : null;
      sessions.set(`${date}|${hhmm}`, {
        ...card,
        source_event_id: `${card.source_event_id}|${date}|${hhmm ?? ""}`,
        date,
        end_date: null,
        time: hhmm,
      });
    }
  }
  if (sessions.size > 0) return [...sessions.values()];
  return card.date >= today ? [card] : [];
}

function parseCards(html: string, today: string, exhibition: boolean): CanonicalScrapedEvent[] {
  const out: CanonicalScrapedEvent[] = [];
  for (const group of html.split('data-timeline="').slice(1)) {
    const timeline = group.slice(0, group.indexOf('"'));
    if (timeline === "past") continue;
    for (const card of group.split('<div class="ivam-post-card ').slice(1)) {
      const link = card.match(/<a href="([^"]+)" title="[^"]*">\s*<h3 class="ivam-post-card__title">([\s\S]*?)<\/h3>/);
      const span = parseDateSpan(clean(card.match(/<p class="date">([\s\S]*?)<\/p>/)?.[1] ?? ""), today);
      if (!link || !span || (span.end ?? span.start) < today) continue;
      const title = clean(link[2]);
      const categories = [...card.matchAll(/<span>([^<]+)<\/span>/g)].map((m) => clean(m[1]));
      const img = card.match(/<img class="ivam-post-card__img" src="([^"]+)"/)?.[1];
      out.push({
        source_event_id: `${exhibition ? "exposicion" : "actividad"}|${new URL(link[1]).pathname}`,
        title,
        date: span.start,
        end_date: span.end,
        detail_url: absolute(BASE, link[1]),
        image_url: img ? absolute(BASE, img) : null,
        raw_category: categories.join(", ") || null,
        venue_room: categories.find((c) => /^IVAM /.test(c)) ?? null,
        labels: exhibition ? [EXHIBITION_LABEL] : eventLabels(categories.join(" "), title),
        lat: 39.4796,
        lon: -0.3829,
        ...VALENCIA,
      });
    }
  }
  return out;
}
