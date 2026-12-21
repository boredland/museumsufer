import { GERMAN_MONTHS, GERMAN_WEEKDAYS_SHORT, todayIso } from "@museumsufer/core";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";
import { pdfLines } from "./_pdf-lines";

/**
 * Zimmertheater Heidelberg, at the Karlstor since 2024. Runs one play en suite
 * and publishes a one-page PDF per month. The programme page embeds only
 * WordPress' preview picture ("…/Januar-1-pdf.jpg"); the PDF it was made from
 * sits next to it ("…/Januar-1.pdf") and has a text layer:
 *
 *   Spielplan Dezember 2026
 *   27. So 17:00 Happy Birthdays
 *   28. Mo
 *   31. Do 17:00 Happy Birthdays
 *   20:00 Happy Birthdays          (second show, same day)
 */

const PAGE_URL = "https://www.zimmertheaterhd.de/kartenverkauf-spielplan/";
const PREVIEW_RE = /src="(https:\/\/www\.zimmertheaterhd\.de\/wp-content\/uploads\/[^"]+)-pdf\.jpg"/g;
const MONTH_RE = /^Spielplan (\p{L}+) (\d{4})$/u;
const DAY_RE = /^(\d{1,2})\. (\p{L}{2,3})\b\s*(.*)$/u;
const SHOW_RE = /^(\d{2}:\d{2}) (\S.*)$/;

export async function scrapeZimmertheaterHeidelberg(): Promise<VenueScrapeResult> {
  const today = todayIso();
  const page = await fetch(PAGE_URL);
  if (!page.ok) throw new Error(`zimmertheater-heidelberg fetch failed: ${page.status}`);
  const pdfs = [...new Set([...(await page.text()).matchAll(PREVIEW_RE)].map((m) => `${m[1]}.pdf`))];
  if (pdfs.length === 0) throw new Error("zimmertheater-heidelberg: no monthly PDF on the programme page");

  const byId = new Map<string, CanonicalScrapedEvent>();
  for (const url of pdfs) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`zimmertheater-heidelberg ${url} failed: ${res.status}`);
    const shows = parseMonth(await pdfLines(new Uint8Array(await res.arrayBuffer())));
    if (shows.length === 0) throw new Error(`zimmertheater-heidelberg: no shows parsed from ${url}`);
    for (const { date, time, title } of shows) {
      if (date < today) continue;
      const id = `${date}|${time}`;
      byId.set(id, {
        source_event_id: id,
        title,
        date,
        time,
        detail_url: PAGE_URL,
        city: "heidelberg",
        lat: 49.4119,
        lon: 8.709,
        labels: [{ label: "stage:theater", confidence: 0.9, classifier: "scraper-hardcoded" }],
      });
    }
  }
  const events = [...byId.values()].sort((a, b) => a.source_event_id.localeCompare(b.source_event_id));
  return { source_slug: "zimmertheater-heidelberg", display_name: "Zimmertheater Heidelberg", events };
}

export function parseMonth(lines: string[]): { date: string; time: string; title: string }[] {
  // The heading is laid out after the table in some months.
  const heading = lines.map((l) => l.match(MONTH_RE)).find(Boolean);
  const month = heading && GERMAN_MONTHS[heading[1].toLowerCase()];
  if (!heading || !month) return [];

  const shows: { date: string; time: string; title: string }[] = [];
  let date: string | null = null;
  for (const line of lines) {
    const day = line.match(DAY_RE);
    if (day) {
      date = `${heading[2]}-${String(month).padStart(2, "0")}-${day[1].padStart(2, "0")}`;
      const weekday = GERMAN_WEEKDAYS_SHORT[new Date(`${date}T00:00:00Z`).getUTCDay()];
      // "Fri" is how the theatre abbreviates Freitag.
      if (day[2].slice(0, 2) !== weekday) {
        console.warn(`zimmertheater-heidelberg: ${line} does not fall on that weekday, skipped`);
        date = null;
      }
    }
    const show = (day ? day[3] : line).match(SHOW_RE);
    if (date && show) shows.push({ date, time: show[1], title: show[2].trim() });
  }
  return shows;
}
