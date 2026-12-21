import { GERMAN_MONTHS, GERMAN_MONTHS_SHORT, slugify, stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";

/**
 * Die Schmiere (Frankfurt cabaret). The programme page is hand-typed running
 * text, so we read it line by line:
 *
 *   Januar 2027 -
 *   Fr. 15. Jan.: 20 Uhr:
 *   Die Schmiere | Kabarett:
 *   In Stöckelschuhen durchs Himbeereis
 *   Szenen und Lieder mit …
 *
 * New Year's Eve deviates: the date stands alone and the times follow on lines
 * of their own, without a genre line.
 */

const URL_PROGRAMME = "https://www.die-schmiere.de/veranstaltungen";

const MONTH_HEADER_RE = /^(\p{L}+) (\d{4})\s*-?$/u;
const DATE_RE =
  /^(?:Mo|Di|Mi|Do|Fr|Sa|So)\p{L}*[.,]*\s*(\d{1,2})\.\s*(\p{L}+)\.?:?\s*(?:(\d{1,2})(?:[.:](\d{2}))?\s*Uhr)?:?$/u;
const TIME_RE = /^(\d{1,2})(?:[.:](\d{2}))?\s*Uhr(?:\s+und)?$/;
const KIND_RE = /^([^|]+)\|\s*([^:]+):(.*)$/;
const HOUSE_RE = /^(?:die schmiere|gastspiel|spezial)$/i;
const NOTE_RE = /^(?:\.|und|\+|.*ausverkauft.*)$/i;
const END_RE = /^(?:immer wieder kommen termine|die abendkasse|DIE SCHMIERE,)/i;

export async function scrapeDieSchmiere(): Promise<VenueScrapeResult> {
  const res = await fetch(URL_PROGRAMME);
  if (!res.ok) throw new Error(`die-schmiere fetch failed: ${res.status}`);
  const events = parseSchmiere(await res.text(), todayIso());
  if (events.length === 0) throw new Error("die-schmiere: no dated shows on the programme page");
  return { source_slug: "die-schmiere", display_name: "Die Schmiere", events };
}

export function parseSchmiere(html: string, today: string): CanonicalScrapedEvent[] {
  const lines = textLines(html);
  const events: CanonicalScrapedEvent[] = [];
  let year: number | null = null;

  for (let i = 0; i < lines.length; i++) {
    const header = lines[i].match(MONTH_HEADER_RE);
    if (header && GERMAN_MONTHS[header[1].toLowerCase()]) {
      year = Number(header[2]);
      continue;
    }
    const when = lines[i].match(DATE_RE);
    const month = when && monthOf(when[2]);
    if (!when || !month || !year) continue;

    // Everything up to the next date or month belongs to this entry.
    const block: string[] = [];
    while (i + 1 < lines.length && !isBoundary(lines[i + 1])) block.push(lines[++i]);
    const times = when[3] ? [clock(when[3], when[4])] : [];
    const soldOut = block.some((l) => /ausverkauft/i.test(l));
    const text: string[] = [];
    for (const line of block) {
      const t = line.match(TIME_RE);
      if (t) times.push(clock(t[1], t[2]));
      else if (!NOTE_RE.test(line)) text.push(line);
    }

    const kind = text[0]?.match(KIND_RE);
    if (kind) text.shift();
    let title = text.shift();
    if (!title || times.length === 0) continue;
    // "Wennnichtjetztwanndann" / "- Silvester-Ausgabe"
    if (text[0]?.startsWith("- ")) title = `${title} ${text.shift()}`;
    const performer = kind && !HOUSE_RE.test(kind[1].trim()) ? kind[1].trim() : null;
    const genre = kind ? `${kind[2]} ${kind[3]}`.trim() : "Kabarett";

    const date = `${year}-${String(month).padStart(2, "0")}-${when[1].padStart(2, "0")}`;
    if (date < today) continue;
    for (const time of times) {
      events.push({
        source_event_id: `${date}|${time}|${slugify(title)}`,
        title: performer ? `${performer}: ${title}` : title,
        subtitle: text[0] ?? null,
        description: text.join(" ") || null,
        date,
        time,
        detail_url: URL_PROGRAMME,
        ticket_url: "https://www.die-schmiere.de/tickets",
        raw_category: genre,
        availability: soldOut ? "sold_out" : null,
        labels: [
          {
            label: /comedy/i.test(genre)
              ? "stage:comedy"
              : /kabarett/i.test(genre)
                ? "stage:kabarett"
                : "stage:theater",
            confidence: 0.9,
            classifier: "upstream-category",
          },
        ],
      });
    }
  }
  return events;
}

function isBoundary(line: string): boolean {
  const header = line.match(MONTH_HEADER_RE);
  if (header && GERMAN_MONTHS[header[1].toLowerCase()]) return true;
  const when = line.match(DATE_RE);
  return Boolean(when && monthOf(when[2])) || END_RE.test(line);
}

function monthOf(name: string): number | undefined {
  const key = name.toLowerCase();
  return GERMAN_MONTHS[key] ?? GERMAN_MONTHS_SHORT[key];
}

function clock(hour: string, minute: string | undefined): string {
  return `${hour.padStart(2, "0")}:${minute ?? "00"}`;
}

function textLines(html: string): string[] {
  return html
    .replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/g, "")
    .replace(/<(?:br|\/p|\/div|\/h\d|\/li)\b[^>]*>/gi, "\n")
    .split("\n")
    .map((l) => stripHtml(l))
    .filter(Boolean);
}
