/**
 * Hand-run helper: brings `src/venues/_pfalz-de-index.ts` up to date with the
 * pfalz.de sitemap. Review and commit the result; the scrape only reads it.
 *
 *   bun scripts/refresh-pfalz-index.ts         reads pages the index lacks and
 *                                              local ones whose date has come
 *   bun scripts/refresh-pfalz-index.ts --all   re-reads all pages
 */
import { todayIso } from "@museumsufer/core";
import { PFALZ_ELSEWHERE, PFALZ_NEXT_DATE } from "../src/venues/_pfalz-de-index";
import { fetchAllDetailPages, fetchSitemapUrls, isLocalCity, slugOf } from "../src/venues/pfalz-de";

const all = process.argv.includes("--all");
const today = todayIso();
const urls = await fetchSitemapUrls(null);
if (urls.length === 0) throw new Error("pfalz.de sitemap unavailable");

const elsewhere: string[] = [];
const nextDate: Record<string, string> = {};
const toRead: string[] = [];
for (const url of urls) {
  const slug = slugOf(url) as string;
  const next = PFALZ_NEXT_DATE[slug];
  if (!all && PFALZ_ELSEWHERE.has(slug)) elsewhere.push(slug);
  else if (!all && next !== undefined && next > today) nextDate[slug] = next;
  else toRead.push(url);
}

const pages = await fetchAllDetailPages(toRead, null, null);
for (const page of pages) {
  if (!page.city) continue; // stays unknown, so the scrape keeps reading it
  if (!isLocalCity(page.city)) {
    elsewhere.push(page.slug);
    continue;
  }
  const upcoming = page.occurrences.map((o) => o.date).filter((d) => d >= today);
  // Without a date, today keeps the page due so a new one is noticed.
  nextDate[page.slug] = upcoming.sort()[0] ?? today;
}

const lines = [
  "// Written by scripts/refresh-pfalz-index.ts, do not edit by hand.",
  "",
  "/** Event pages outside the Landau area. */",
  "export const PFALZ_ELSEWHERE: ReadonlySet<string> = new Set([",
  ...elsewhere.sort().map((slug) => `  ${JSON.stringify(slug)},`),
  "]);",
  "",
  "/** Local event pages with their next date at the time of the refresh. */",
  "export const PFALZ_NEXT_DATE: Readonly<Record<string, string>> = {",
  ...Object.keys(nextDate)
    .sort()
    .map((slug) => `  ${JSON.stringify(slug)}: ${JSON.stringify(nextDate[slug])},`),
  "};",
  "",
];
await Bun.write(new URL("../src/venues/_pfalz-de-index.ts", import.meta.url), lines.join("\n"));
console.log(
  `${urls.length} pages: ${elsewhere.length} elsewhere, ${Object.keys(nextDate).length} local, ` +
    `${toRead.length - pages.length} of ${toRead.length} could not be read`,
);
