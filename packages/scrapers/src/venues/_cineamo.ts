import { looksLikeNonProgramme } from "@museumsufer/classify";
import { toBerlinDate, toBerlinTime, todayIso } from "@museumsufer/core/date";
import type { CanonicalScrapedEvent, VenueScrapeResult } from "../types";

const API_BASE = "https://api.cineamo.com";

interface CineamoCinema {
  /** Numeric cinema ID in Cineamo's catalogue. */
  id: number;
  /** Our canonical source slug for the hub. */
  source_slug: string;
  /** Display name. */
  name: string;
  /** Public-facing site for fallback detail URLs. */
  websiteBase: string;
  /** The platform re-issues showing ids every day or two for this cinema, so a
   *  key built from room+start+title replaces the upstream id. Without it every
   *  re-issue leaves a ghost event (dead ticket link) in the hub for the 14-day
   *  stale TTL. */
  stableIds?: boolean;
}

/** Live-performance slams Zeise hosts between screenings. "Shortfilm Slam" is a
 *  film programme and deliberately does not match. */
const STAGE_SLAM_RE = /\b(?:poetry|singer)\s+slam\b/i;

const CINEMAS: CineamoCinema[] = [
  {
    id: 562,
    source_slug: "3001-kino",
    name: "3001 Kino",
    websiteBase: "https://www.3001-kino.de",
  },
  {
    id: 563,
    source_slug: "abaton-kino",
    name: "Abaton",
    websiteBase: "https://www.abaton.de",
  },
  {
    id: 566,
    source_slug: "passage-kino-hamburg",
    name: "Passage Kino Hamburg",
    websiteBase: "https://www.passagekino.de",
  },
  {
    id: 567,
    source_slug: "magazin-filmkunsttheater",
    name: "Magazin Filmkunsttheater",
    websiteBase: "https://www.magazinfilmkunsttheater.de",
  },
  {
    id: 568,
    source_slug: "metropolis-kino",
    name: "Metropolis Kino",
    websiteBase: "https://www.metropoliskino.de",
  },
  {
    id: 569,
    source_slug: "elbe-filmtheater",
    name: "Elbe Filmtheater",
    websiteBase: "https://www.elbe-filmtheater.de",
  },
  {
    id: 570,
    source_slug: "studio-kino",
    name: "Studio Kino",
    websiteBase: "https://www.studio-kino.de",
  },
  {
    id: 571,
    source_slug: "hansa-filmstudio",
    name: "Hansa-Filmstudio",
    websiteBase: "https://www.kino-bergedorf.de",
  },
  {
    id: 572,
    source_slug: "blankeneser-kino",
    name: "Blankeneser Kino",
    websiteBase: "https://www.blankeneser-kino.de",
  },
  {
    id: 573,
    source_slug: "zeise-kinos",
    name: "Zeise Kinos",
    websiteBase: "https://www.zeise.de",
    stableIds: true,
  },
  {
    id: 967,
    source_slug: "koralle-lichtspiele",
    name: "Koralle Lichtspiele",
    websiteBase: "https://www.koralle-volksdorf.de",
  },
  {
    id: 1082,
    source_slug: "filmpalast-hofheim",
    name: "Filmpalast Hofheim",
    websiteBase: "https://www.filmpalast-hofheim.de",
  },
  {
    id: 1191,
    source_slug: "filmraum",
    name: "Filmraum",
    websiteBase: "https://www.filmraum.com",
  },
  {
    id: 1211,
    source_slug: "schanzenkino-73",
    name: "SchanzenKino 73",
    websiteBase: "https://schanzenkino73.de",
  },
  // NB: astor-hafencity (Cineamo id 1243) and savoy-filmtheater (1288) are
  // deliberately NOT listed here. Both run on the premiumkino platform and
  // have dedicated scrapers (astor-hafencity.ts / savoy-filmtheater.ts) that
  // emit the same source_slug. Cineamo prefixes the auditorium/format into
  // the showing name ("ATMOS: …"), which fragments film grouping and breaks
  // TMDB matching, so the premiumkino scrapers (clean movie.name) are the
  // canonical source. Listing them here too produced duplicate screenings.
];

interface CineamoShowing {
  id: number;
  name: string;
  startDatetime: string;
  cinemaRoomId?: number | null;
  endDatetime: string | null;
  state: string;
  language: string | null;
  originalLanguage: string | null;
  isOriginalLanguage: boolean | null;
  isSubtitled: boolean | null;
  isThreeDimensional: boolean | null;
  cineamoMovieId: string | null;
  movieId: number | null;
  onlineTicketUrl: string | null;
  imageUrl: string | null;
}

interface CineamoResponse {
  _total_items?: number;
  _embedded?: { showings?: CineamoShowing[] | null } | null;
}

/**
 * Cineamo is a SaaS platform smaller German cinemas use for booking +
 * site rendering. /cinemas/{id}/showings-future returns every future
 * screening for a cinema; we just normalise.
 */
export async function scrapeCineamo(): Promise<VenueScrapeResult[]> {
  const today = todayIso();
  // A single cinema's 5xx must not zero the whole platform: settle per cinema
  // and let the healthy ones through.
  const settled = await Promise.allSettled(CINEMAS.map((cinema) => scrapeCinema(cinema, today)));
  const results: VenueScrapeResult[] = [];
  for (const [i, outcome] of settled.entries()) {
    if (outcome.status === "fulfilled") {
      results.push(outcome.value);
      continue;
    }
    const cinema = CINEMAS[i];
    console.warn(`cineamo ${cinema.source_slug}: ${outcome.reason}`);
    results.push({ source_slug: cinema.source_slug, display_name: cinema.name, events: [] });
  }
  return results;
}

const slotKey = (show: CineamoShowing): string => `${show.cinemaRoomId ?? ""}|${show.startDatetime}|${show.name}`;

/** While Cineamo re-issues a showing, the old and new copy are listed side by side. They are one
 *  screening; only the newer id has a working booking link (the old one answers 500). */
function newestPerSlot(showings: CineamoShowing[]): CineamoShowing[] {
  const bySlot = new Map<string, CineamoShowing>();
  for (const show of showings) {
    const known = bySlot.get(slotKey(show));
    if (!known || show.id > known.id) bySlot.set(slotKey(show), show);
  }
  return [...bySlot.values()];
}

async function scrapeCinema(cinema: CineamoCinema, today: string): Promise<VenueScrapeResult> {
  const res = await fetch(`${API_BASE}/cinemas/${cinema.id}/showings-future`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`cineamo fetch failed: ${res.status} for ${cinema.source_slug}`);
  const data = (await res.json()) as CineamoResponse;
  const showings = cinema.stableIds ? newestPerSlot(data._embedded?.showings ?? []) : (data._embedded?.showings ?? []);

  const events: CanonicalScrapedEvent[] = [];
  for (const show of showings) {
    if (!show.startDatetime || !show.name) continue;
    // Cineamo serialises startDatetime in UTC ("…Z"); convert to Berlin
    // local so 17:00 CEST stops landing as 15:00 in the feed.
    const start = new Date(show.startDatetime);
    if (Number.isNaN(start.getTime())) continue;
    const date = toBerlinDate(start);
    if (date < today) continue;
    if (show.state && show.state !== "scheduled") continue;
    const time = toBerlinTime(start);
    const endParsed = show.endDatetime ? new Date(show.endDatetime) : null;
    const endTime = endParsed && !Number.isNaN(endParsed.getTime()) ? toBerlinTime(endParsed) : null;

    const dub: string[] = [];
    if (show.isOriginalLanguage) dub.push("OV");
    if (show.isSubtitled) dub.push("OmU");
    if (show.isThreeDimensional) dub.push("3D");
    const subtitle = dub.length ? dub.join(" · ") : null;

    events.push({
      source_event_id: cinema.stableIds ? slotKey(show) : String(show.id),
      title: show.name,
      subtitle,
      date,
      time,
      end_time: endTime && endTime !== time ? endTime : null,
      // The cinema sites have no per-film page at /de/film/<cineamoMovieId> (404
      // on every cinema probed), so link the booking page, else the cinema site.
      detail_url: show.onlineTicketUrl ?? cinema.websiteBase,
      ticket_url: show.onlineTicketUrl,
      image_url: show.imageUrl,
      // Quiz nights and Zeise's live slams are listed as showings but are not films.
      labels:
        looksLikeNonProgramme(show.name) || STAGE_SLAM_RE.test(show.name)
          ? [{ label: "event:venue", confidence: 0.5, classifier: "scraper-hardcoded" }]
          : [{ label: "film:cinema", confidence: 0.95, classifier: "scraper-hardcoded" }],
    });
  }

  return { source_slug: cinema.source_slug, display_name: cinema.name, events };
}
