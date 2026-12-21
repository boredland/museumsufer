import { GERMAN_MONTHS, GERMAN_WEEKDAYS_SHORT, todayIso, truncate } from "@museumsufer/core";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";
import { pdfLines } from "./_pdf-lines";

/**
 * Die Käs (Frankfurt cabaret). The programme page shows its half-year booklet
 * as pictures, but the booklet's PDF is in the public WordPress media library
 * and has a text layer. Each night is in it twice:
 *
 *   MAI 2027                                  overview, one block per month
 *   SO 02 Abdel Boudii SAALBAU BORNHEIM
 *   „Hause geht!“
 *
 *   SO 02 MAI 1800 ab 33,00 €                 detail page
 *   Abdel Boudii SAALBAU BORNHEIM
 *   „Hause geht!“
 *   …
 *
 * The overview supplies year, act and programme, the detail page time, price
 * and text. The booklet mistypes a weekday now and then, so a date counts when
 * either of the two weekdays fits it. Nights added after printing are missing
 * until the next booklet.
 */

const PAGE_URL = "https://www.diekaes.de/aktuelles/programm/";
const MEDIA_URL =
  "https://www.diekaes.de/wp-json/wp/v2/media?mime_type=application/pdf&per_page=10&_fields=date,source_url";
/** Current and next booklet, plus one in case either was re-issued. */
const MAX_BOOKLETS = 3;

const DAY = "MO|DI|MI|DO|FR|SA|SO";
const MONTH_RE = /^(\p{Lu}{3,}) (\d{4})\b/u;
/** "SA 01 Henning Ruwe …", "MO/DI 23/24 Magic Monday Show" */
const OVERVIEW_RE = new RegExp(`^((?:${DAY})(?:/(?:${DAY}))*) (\\d{2}(?:/\\d{2})*) (\\S.*)$`);
/** "SO 07 FEBRUAR 1530 / 1800 Tickets extern erhältlich" */
const DETAIL_RE = new RegExp(`^(${DAY}) (\\d{2}) (\\p{Lu}{3,})\\b\\s*(.*)$`, "u");
const PAGE_MARK_RE = /^(?:\d+ )?PROGRAMM \p{Lu}{3}\d{2} — \p{Lu}{3}\d{2}(?: \d+)?$/u;
const QUOTE_START_RE = /^[„"]/;
const FLAGS_RE =
  /\b(?:AUSVERKAUFT|TICKETS EXTERN(?: ERHÄLTLICH)?|ERHÄLTLICH|NEUES (?:SOLO- ?)?PROGRAMM|FRANKFURT PREMIERE|PREMIERE|PREVIEW-SHOW|ZUSATZTERMIN|DERNIERE|LESUNG ZUM NEUEN BUCH|\d+\. KÄS-JUBILÄUM|(?:SAALBAU|FRIEDBERGER) \p{Lu}+)\b!?/giu;
const START_RE = /\b(\d{1,2})[:.](\d{2}) ?Uhr/g;

/** The house also books larger rooms around town. */
const ROOMS: { re: RegExp; name: string; lat: number; lon: number }[] = [
  { re: /SAALBAU BORNHEIM/i, name: "Saalbau Bornheim", lat: 50.1262, lon: 8.7082 },
  { re: /SAALBAU ENKHEIM/i, name: "Volkshaus Enkheim", lat: 50.1407, lon: 8.7503 },
  { re: /FRIEDBERGER WARTE/i, name: "Friedberger Warte", lat: 50.1411, lon: 8.7006 },
];

interface Night {
  weekdayOk: boolean;
  /** Raw lines of the overview entry, act first. */
  lines: string[];
}
interface Detail {
  weekday: string;
  head: string;
  lines: string[];
}

export async function scrapeDieKaes(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const media = await fetch(MEDIA_URL);
  if (!media.ok) throw new Error(`die-kaes media index failed: ${media.status}`);
  const booklets = ((await media.json()) as { date: string; source_url: string }[])
    .filter((m) => /\/Programm[^/]*\.pdf$/i.test(m.source_url))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, MAX_BOOKLETS);

  const byId = new Map<string, CanonicalScrapedEvent>();
  const covered = new Set<string>();
  for (const { source_url } of booklets) {
    const res = await fetch(source_url);
    if (!res.ok) throw new Error(`die-kaes ${source_url} failed: ${res.status}`);
    const { months, events } = parseBooklet(await pdfLines(new Uint8Array(await res.arrayBuffer())), today);
    // Newest first: a month in a newer booklet replaces the older print of it.
    for (const event of events) if (!covered.has(event.date.slice(0, 7))) byId.set(event.source_event_id, event);
    for (const month of months) covered.add(month);
    if (months.some((m) => m <= today.slice(0, 7))) break;
  }
  if (covered.size === 0) throw new Error("die-kaes: no monthly overview found in the programme PDFs");
  const events = [...byId.values()].sort((a, b) => a.source_event_id.localeCompare(b.source_event_id));
  return { source_slug: "die-kaes", display_name: "Die Käs", events };
}

export function parseBooklet(rawLines: string[], today: string): { months: string[]; events: CanonicalScrapedEvent[] } {
  const nights = new Map<string, Night>();
  const details = new Map<string, Detail>();
  const months: string[] = [];
  let yearMonth: string | null = null;
  let target: string[] | null = null;

  for (const line of rawLines) {
    // Entries never run across pages; what follows the last one is other copy.
    if (PAGE_MARK_RE.test(line)) {
      target = null;
      continue;
    }
    const detail = line.match(DETAIL_RE);
    const detailMonth = detail && GERMAN_MONTHS[detail[3].toLowerCase()];
    if (detail && detailMonth) {
      yearMonth = null;
      target = [];
      const key = `${String(detailMonth).padStart(2, "0")}-${detail[2]}`;
      details.set(key, { weekday: detail[1], head: detail[4], lines: target });
      continue;
    }
    const heading = line.match(MONTH_RE);
    const month = heading && GERMAN_MONTHS[heading[1].toLowerCase()];
    if (heading && month) {
      yearMonth = `${heading[2]}-${String(month).padStart(2, "0")}`;
      months.push(yearMonth);
      target = null;
      continue;
    }
    const night = yearMonth ? line.match(OVERVIEW_RE) : null;
    if (night) {
      const entry = [night[3]];
      const weekdays = night[1].split("/");
      for (const [i, day] of night[2].split("/").entries()) {
        const date = `${yearMonth}-${day}`;
        nights.set(date, { weekdayOk: weekdayOf(date) === weekdays[i], lines: entry });
      }
      target = entry;
      continue;
    }
    target?.push(line);
  }

  // Runs over two nights print both headings above one shared text.
  let shared: string[] = [];
  for (const detail of [...details.values()].reverse()) {
    if (detail.lines.length === 0) detail.lines = shared;
    shared = detail.lines;
  }

  const events: CanonicalScrapedEvent[] = [];
  for (const [date, night] of nights) {
    if (date < today) continue;
    const detail = details.get(date.slice(5));
    if (!night.weekdayOk && detail?.weekday !== weekdayOf(date)) {
      console.warn(`die-kaes: ${date} "${night.lines[0]}" does not fall on the printed weekday, skipped`);
      continue;
    }
    events.push(...toEvents(date, night.lines, detail));
  }
  return { months, events };
}

function toEvents(date: string, night: string[], detail: Detail | undefined): CanonicalScrapedEvent[] {
  const { act, programme } = splitTitle(night);
  // The festival has its own source.
  if (!act || /nippon connection/i.test(act)) return [];
  const top = `${night.join(" ")} ${detail?.head ?? ""} ${detail?.lines.slice(0, 3).join(" ") ?? ""}`;
  const room = ROOMS.find((r) => r.re.test(top));
  const price = detail?.head.match(/(\d+),(\d{2}) ?€/);
  const title = !programme ? act : programme.startsWith(act) ? programme : `${act} – ${programme}`;

  return startTimes(night, detail).map((time) => ({
    source_event_id: `${date}|${time ?? ""}`,
    title,
    description: detail ? truncate(joinHyphenated(detail.lines), 1500) : null,
    date,
    time,
    detail_url: PAGE_URL,
    price_min: price ? Number(`${price[1]}.${price[2]}`) : null,
    venue_room: room?.name ?? null,
    lat: room?.lat ?? null,
    lon: room?.lon ?? null,
    availability: /AUSVERKAUFT/i.test(top) ? "sold_out" : null,
    labels: [{ label: "stage:kabarett", confidence: 0.85, classifier: "scraper-hardcoded" }],
  }));
}

/** Detail heading ("2000", "1530 / 1800") first, then "17:00 Uhr & 21:00 Uhr" from the lines around it. */
function startTimes(night: string[], detail: Detail | undefined): (string | null)[] {
  const head = [...(detail?.head.matchAll(/(?<![\d,])([012]\d)([0-5]\d)(?![\d,])/g) ?? [])];
  const found = head.length > 0 ? head : [...`${detail?.lines[0] ?? ""} ${night.join(" ")}`.matchAll(START_RE)];
  const times = [...new Set(found.map((m) => `${m[1].padStart(2, "0")}:${m[2]}`))];
  return times.length > 0 ? times : [null];
}

/** Act up to the quoted programme title; both may wrap onto a second line. */
function splitTitle(lines: string[]): { act: string; programme: string | null } {
  const quoteAt = lines.findIndex((l) => QUOTE_START_RE.test(l));
  const act = clean(joinHyphenated(quoteAt < 0 ? lines.slice(0, 1) : lines.slice(0, quoteAt)));
  if (quoteAt < 0) return { act, programme: null };
  const quoted = joinHyphenated(lines.slice(quoteAt)).slice(1);
  const programme = clean(quoted.split(/[“”"]/)[0].replace(/[–-] Gast: wird online.*$/, ""));
  return { act, programme: programme && !/^details folgen/i.test(programme) ? programme : null };
}

function clean(text: string): string {
  return text
    .replace(FLAGS_RE, " ")
    .replace(/,? ?(?:Beginn|Doppelshow):.*$/i, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s&,!]+|[\s&,–-]+$/g, "")
    .trim();
}

/** Rejoin words the typesetting split: "woll-" + "ten". */
function joinHyphenated(lines: string[]): string {
  return lines.reduce((text, line) => {
    if (!text) return line;
    return /\p{Ll}-$/u.test(text) && /^\p{Ll}/u.test(line) ? text.slice(0, -1) + line : `${text} ${line}`;
  }, "");
}

function weekdayOf(date: string): string {
  return GERMAN_WEEKDAYS_SHORT[new Date(`${date}T00:00:00Z`).getUTCDay()].toUpperCase();
}
