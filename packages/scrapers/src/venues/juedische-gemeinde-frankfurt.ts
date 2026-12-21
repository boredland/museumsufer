import { classifyEvent, classifyTalk, detectTalkLanguage } from "@museumsufer/classify";
import { dateOffset, toBerlinDate, toBerlinTime, todayIso } from "@museumsufer/core/date";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";

const API_URL = "https://jg-ffm.de/api/events.json";
/** The programme is published about half a year ahead. */
const HORIZON_DAYS = 270;
/** Community-internal categories: synagogue services, social/advice sessions,
 *  school and seniors' groups. Everything else is public programming. */
const INTERNAL_CATEGORIES = new Set(["Religiöses Leben", "Beratung & Soziales", "Senioren", "Schule & Erziehung"]);
/** "Gemeinde" mixes public programming with the community's own governance
 *  calendar (council sittings, the annual members' assembly), which is not an
 *  event a visitor can attend. */
const GOVERNANCE_RE = /Sitzung des Gemeinderats|Gemeindeversammlung/i;
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";

interface JgEvent {
  id: number;
  url: string;
  title: string;
  start: string;
  end: string;
  allDay?: boolean;
  category: { title: string } | null;
}

/**
 * jg-ffm.de's `/api/events.json` returns the calendar — concerts, exhibitions,
 * talks, screenings. It has to be asked the way the site's own calendar does,
 * with a POSTed start/end range: a plain GET answers 200 with a list that
 * stops in October 2026. We label each event from the classifier
 * pass and let consumer apps choose by namespace. (Previously this scraper
 * dropped non-talks; the hub keeps them with their actual labels.)
 *
 * The feed files public programming across several categories, and which one
 * a given event lands in is editorial: the same concert series has appeared
 * under "Kultur & Events" and under "Jüdische Veranstaltungen". Internal
 * categories ("Religiöses Leben" — services; "Beratung & Soziales" — advice
 * sessions and members' clubs; "Senioren", "Schule & Erziehung") are not
 * public programming, so those are the ones we exclude, rather than
 * allow-listing two category names that upstream keeps re-sorting.
 */
export async function scrapeJuedischeGemeinde(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "User-Agent": UA, Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ start: today, end: dateOffset(HORIZON_DAYS) }),
  });
  if (!res.ok) throw new Error(`jg-ffm fetch failed: ${res.status}`);

  const events: JgEvent[] = await res.json();
  // Weekly services fill every range, so an empty answer is a broken request.
  if (events.length === 0) throw new Error("jg-ffm: calendar range came back empty");
  const out: CanonicalScrapedEvent[] = [];

  // A multi-day all-day event comes as one item per day; `lastDay` closes the run.
  const lastDay = new Map<number, string>();
  for (const e of events) {
    if (!e.allDay) continue;
    const day = toBerlinDate(new Date(e.start));
    if (day > (lastDay.get(e.id) ?? "")) lastDay.set(e.id, day);
  }
  const allDaySeen = new Set<number>();

  for (const e of events) {
    // The API returns UTC timestamps (suffix Z) — convert to Berlin time so
    // a 12:00 CEST event isn't filed as 10:00.
    const start = new Date(e.start);
    if (Number.isNaN(start.getTime())) continue;
    const date = toBerlinDate(start);
    const endDate = e.allDay ? (lastDay.get(e.id) ?? date) : date;
    if (endDate < today) continue;
    if (e.allDay) {
      if (allDaySeen.has(e.id)) continue;
      allDaySeen.add(e.id);
    }

    const catTitle = e.category?.title?.replace(/\u00A0/g, " ") ?? "";
    if (INTERNAL_CATEGORIES.has(catTitle)) continue;
    if (GOVERNANCE_RE.test(e.title)) continue;

    const timeRaw = toBerlinTime(start);
    const time = timeRaw !== "00:00" ? timeRaw : null;
    const classified = classifyEvent(e.title);

    let label: string;
    let classifier: "keyword:event" | "keyword:talk" = "keyword:talk";
    switch (classified) {
      case "Konzert":
        label = "music:classical";
        classifier = "keyword:event";
        break;
      case "Film":
        label = "film:cinema";
        classifier = "keyword:event";
        break;
      case "Führung":
        label = "museum:fuehrung";
        classifier = "keyword:event";
        break;
      case "Workshop":
        label = "museum:workshop";
        classifier = "keyword:event";
        break;
      case "Vernissage":
        label = "museum:vernissage";
        classifier = "keyword:event";
        break;
      case "Familie":
        label = "museum:familie";
        classifier = "keyword:event";
        break;
      default:
        label = `talk:${classifyTalk(e.title).toLowerCase()}`;
    }

    out.push({
      // A recurring series reuses one post id for every date.
      source_event_id: `${e.id}|${date}`,
      title: e.title,
      date,
      time,
      end_date: endDate > date ? endDate : null,
      detail_url: e.url,
      raw_category: catTitle,
      language: detectTalkLanguage(e.title),
      labels: [{ label, confidence: classified ? 0.85 : 0.7, classifier }],
    });
  }

  return { source_slug: "juedische-gemeinde-frankfurt", display_name: "Jüdische Gemeinde Frankfurt", events: out };
}
