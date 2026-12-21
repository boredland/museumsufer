import { GERMAN_MONTHS, slugify, stripHtml, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, ScrapedLabel, VenueScrapeResult } from "../types";

/**
 * Schiersteiner Kantorei (Wiesbaden) — choral concerts, Vespermusik and
 * MotettenVespern, mostly in the Christophoruskirche and the Marktkirche. The
 * slug dates from its Reservix shop, which sold only the big concerts. The page
 * is a Wix text column, one paragraph per item:
 *
 *   Samstag, 30. Januar 2027 | 17:00 Uhr      (repeated for further dates)
 *   Christophoruskirche Wiesbaden-Schierstein
 *   562. Schiersteiner Vespermusik            (series, optional)
 *   Ludwig van Beethoven                      (composer, optional)
 *   Die Streichtrios op. 3 und op. 8
 *   Annette Rehberger | Violine …
 */

const URL_CONCERTS = "https://www.schiersteiner-kantorei.de/konzerte";

const VENUES: { re: RegExp; lat: number; lon: number }[] = [
  { re: /christophoruskirche/i, lat: 50.0433, lon: 8.1919 },
  { re: /marktkirche/i, lat: 50.0822, lon: 8.2428 },
  { re: /kloster eberbach/i, lat: 50.0427, lon: 8.0469 },
];

/** "Samstag, 18. Dezember 2027 | 17:00 & 19:00 Uhr" */
const WHEN_RE = /(?:^|\s)\p{L}+, (\d{1,2})\. (\p{L}+) (\d{4}) \| ([\d:.& ]+) Uhr$/u;
const SERIES_RE = /^\d+\.\s*(?:Schiersteiner Vespermusik|MotettenVesper)/i;
const COMPOSER_RE =
  /^(?:\p{L}+\.? ){1,4}(?:Bach|Beethoven|Brahms|Bruckner|Buxtehude|Dvořák|Fauré|Händel|Haydn|Mendelssohn Bartholdy|Monteverdi|Mozart|Rossini|Schubert|Schütz|Telemann|Verdi|Vivaldi)$/u;

export async function scrapeBachWiesbaden(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const res = await fetch(URL_CONCERTS);
  if (!res.ok) throw new Error(`bach-wiesbaden fetch failed: ${res.status}`);
  const lines = paragraphs(await res.text());

  const events: CanonicalScrapedEvent[] = [];
  let dated = 0;
  for (let i = 0; i < lines.length; i++) {
    const slots: { date: string; time: string }[] = [];
    for (let when = lines[i].match(WHEN_RE); when; when = lines[++i]?.match(WHEN_RE) ?? null) {
      const month = GERMAN_MONTHS[when[2].toLowerCase()];
      if (!month) continue;
      const date = `${when[3]}-${String(month).padStart(2, "0")}-${when[1].padStart(2, "0")}`;
      for (const t of when[4].matchAll(/(\d{1,2})[:.](\d{2})/g))
        slots.push({ date, time: `${t[1].padStart(2, "0")}:${t[2]}` });
    }
    if (slots.length === 0) continue;
    dated += slots.length;

    const place = lines[i++] ?? "";
    const venue = VENUES.find((v) => v.re.test(place));
    const series = SERIES_RE.test(lines[i] ?? "") ? lines[i++] : null;
    const composer = COMPOSER_RE.test(lines[i] ?? "") ? lines[i++] : null;
    let work = lines[i];
    // Long titles run on in the next paragraph: "Im Anfang war" / "das Wort", "Rom 1707 -" / "Die Karmelitervesper".
    while (work && lines[i + 1] && (/ -$/.test(work) || /^\p{Ll}/u.test(lines[i + 1]))) work = `${work} ${lines[++i]}`;
    if (!venue || !work) continue;
    const details: string[] = [];
    while (i + 1 < lines.length && !WHEN_RE.test(lines[i + 1]) && !/^\|?\s*Anreise$/.test(lines[i + 1])) {
      details.push(lines[++i]);
    }

    const title = composer ? `${composer}: ${work}` : work;
    for (const { date, time } of slots) {
      if (date < today) continue;
      events.push({
        source_event_id: `${date}|${time}|${slugify(title)}`,
        title,
        subtitle: series ?? "Schiersteiner Kantorei",
        description: details.join(" ").slice(0, 2000) || null,
        date,
        time,
        detail_url: URL_CONCERTS,
        price_min: details.some((d) => /^eintritt frei/i.test(d)) ? 0 : null,
        venue_room: place,
        lat: venue.lat,
        lon: venue.lon,
        labels: labelsFor(`${series ?? ""} ${title}`),
      });
    }
  }
  if (dated === 0) throw new Error("bach-wiesbaden: no dated concerts on the page, markup changed");
  return { source_slug: "bach-wiesbaden", display_name: "Schiersteiner Kantorei", events };
}

function labelsFor(text: string): ScrapedLabel[] {
  const sacred = /motette|passion|paulus|vesper(?!musik)|gericht|weihnacht|messe|requiem|oratorium/i.test(text);
  return [{ label: sacred ? "music:sacred" : "music:classical", confidence: 0.9, classifier: "scraper-hardcoded" }];
}

function paragraphs(html: string): string[] {
  return html
    .replace(/<(script|style|svg|noscript)\b[\s\S]*?<\/\1>/g, "")
    .split(/<\/(?:p|h\d)>/)
    .map((p) =>
      stripHtml(p)
        .replace(/[\u200b\u00ad]/g, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean);
}
