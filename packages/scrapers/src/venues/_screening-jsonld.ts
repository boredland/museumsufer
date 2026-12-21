import { decodeEntities, todayIso } from "@museumsufer/core";
import { stripHtml } from "@museumsufer/core/html";
import type { CanonicalScrapedEvent, ScrapedLabel, VenueScrapeResult } from "../types";

/**
 * Saarbrücken's two arthouse cinemas. Different ticketing systems, but both
 * programme pages carry every screening as schema.org `ScreeningEvent` in one
 * JSON-LD array, with the version (`OmU`, `OV`) in `videoFormat`.
 */
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36";
const JSON_LD_RE = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;

interface ScreeningCinema {
  slug: string;
  name: string;
  programmeUrl: string;
}

const FILMHAUS: ScreeningCinema = {
  slug: "filmhaus-saarbruecken",
  name: "Filmhaus Saarbrücken",
  programmeUrl: "https://filmhaus-sb.de/programm",
};

const CAMERA_ZWO: ScreeningCinema = {
  slug: "camera-zwo",
  name: "Camera Zwo",
  programmeUrl: "https://www.camerazwo.de/programm?filter=all",
};

export const scrapeFilmhausSaarbruecken = () => scrapeScreenings(FILMHAUS);
export const scrapeCameraZwo = () => scrapeScreenings(CAMERA_ZWO);

async function scrapeScreenings(cinema: ScreeningCinema): Promise<VenueScrapeResult> {
  const today = todayIso();
  const res = await fetch(cinema.programmeUrl, { headers: { "User-Agent": UA, "Accept-Language": "de" } });
  if (!res.ok) throw new Error(`${cinema.slug} fetch failed: ${res.status}`);
  const html = await res.text();

  const screenings = [...html.matchAll(JSON_LD_RE)]
    .flatMap((m) => JSON.parse(m[1]) as ScreeningEvent | ScreeningEvent[])
    .filter((e) => e["@type"] === "ScreeningEvent");
  // A running cinema always has screenings ahead.
  if (screenings.length === 0) throw new Error(`${cinema.slug}: no ScreeningEvent in the programme page`);

  // A film is spelled out once and referenced by `@id` afterwards.
  const films = new Map<string, Film>();
  for (const { workPresented: film } of screenings) if (film["@id"] && film.name) films.set(film["@id"], film);

  const events: CanonicalScrapedEvent[] = [];
  const seen = new Set<string>();
  for (const s of screenings) {
    const date = s.startDate.slice(0, 10);
    const time = s.startDate.slice(11, 16);
    if (date < today || s.eventStatus?.endsWith("EventCancelled")) continue;

    const film = films.get(s.workPresented["@id"] ?? "") ?? s.workPresented;
    const formats = s.videoFormat?.split("|") ?? [];
    const version = formats.find((f) => /^(?:OmU|OmeU|OV)$/i.test(f)) ?? null;
    const title = cleanText(film.name ?? s.name).replace(/\s*\((?:OmU|OV)\)$/i, "");
    const detailUrl = s.url ?? s.offers?.url ?? cinema.programmeUrl;

    const id = `${new URL(detailUrl).pathname}|${date}|${time}|${version ?? ""}`;
    if (seen.has(id)) continue;
    seen.add(id);

    events.push({
      source_event_id: id,
      title,
      subtitle: version,
      description: film.description ? cleanText(film.description) : null,
      date,
      time,
      end_time: s.endDate?.slice(11, 16) ?? null,
      detail_url: detailUrl,
      ticket_url: detailUrl,
      image_url: s.image ?? null,
      labels: labelsFor(title, formats),
    });
  }

  return { source_slug: cinema.slug, display_name: cinema.name, events };
}

/** Camera Zwo tags guest performances "Live", but also the odd Royal Ballet broadcast ("RBO: …"). */
function labelsFor(title: string, formats: string[]): ScrapedLabel[] {
  const onStage = formats.includes("Live") && !/^RBO\b/.test(title);
  const label = !onStage
    ? "film:cinema"
    : /hurtigruten|multivision|reise/i.test(title)
      ? "talk:vortrag"
      : "stage:comedy";
  return [{ label, confidence: onStage ? 0.8 : 0.95, classifier: "scraper-hardcoded" }];
}

function cleanText(html: string): string {
  // Filmhaus titles carry the odd stray C1 control byte ("f\x9dr").
  return decodeEntities(stripHtml(html))
    .replace(/[\u0080-\u009f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

interface Film {
  "@id"?: string;
  name?: string;
  description?: string;
}

interface ScreeningEvent {
  "@type": string;
  name: string;
  /** "2026-12-22T18:00:00+01:00", always with the local offset. */
  startDate: string;
  endDate?: string;
  eventStatus?: string;
  image?: string;
  url?: string;
  offers?: { url?: string };
  videoFormat?: string;
  workPresented: Film;
}
