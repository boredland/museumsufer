import {
  cityUrl,
  type DigestOptions,
  dateOffset,
  EVENING_FROM,
  type NotificationPayload,
  type PushSchedule,
  todayIso,
} from "@museumsufer/core";
import { getScreeningsForDate, getScreeningsInRange } from "./db";

interface PushFilters {
  cinemas?: string[];
}

function parseFilters(json: string | null): PushFilters | null {
  if (!json) return null;
  try {
    const v = JSON.parse(json);
    if (!v || typeof v !== "object") return null;
    if (!Array.isArray((v as { cinemas?: unknown }).cinemas)) return null;
    const cinemas = ((v as { cinemas: unknown[] }).cinemas as unknown[]).filter(
      (c): c is string => typeof c === "string" && c.length > 0,
    );
    return cinemas.length === 0 ? null : { cinemas };
  } catch {
    return null;
  }
}

function formatTime(t?: string | null): string {
  return t ? t.slice(0, 5) : "";
}

interface ScreeningLike {
  date: string;
  time?: string | null;
  title: string;
  cinema_slug: string;
}

function screeningsMatchingFilters(screenings: ScreeningLike[], filters: PushFilters | null): ScreeningLike[] {
  if (!filters?.cinemas || filters.cinemas.length === 0) return screenings;
  const allowed = new Set(filters.cinemas);
  return screenings.filter((s) => allowed.has(s.cinema_slug));
}

function buildMorningPayload(city: string, filters: PushFilters | null): NotificationPayload | null {
  const date = todayIso();
  const screenings = screeningsMatchingFilters(getScreeningsForDate(date, { city }) as ScreeningLike[], filters);
  if (screenings.length === 0) return null;
  const sample = screenings.slice(0, 3).map((s) => {
    const time = formatTime(s.time);
    return time ? `${time} ${s.title}` : s.title;
  });
  const body =
    screenings.length <= 3 ? sample.join(" · ") : `${sample.join(" · ")} und ${screenings.length - 3} weitere`;
  return {
    title: `Heute: ${screenings.length} Vorstellung${screenings.length === 1 ? "" : "en"}`,
    body,
    url: `${cityUrl("lichtspiel.haus", city)}/tag/${date}`,
    tag: `morning-${date}`,
  };
}

function buildAfternoonPayload(city: string, filters: PushFilters | null): NotificationPayload | null {
  const date = todayIso();
  const all = screeningsMatchingFilters(getScreeningsForDate(date, { city }) as ScreeningLike[], filters);
  const evening = all.filter((s) => s.time && s.time >= EVENING_FROM);
  if (evening.length === 0) return null;
  const sample = evening.slice(0, 3).map((s) => `${formatTime(s.time)} ${s.title}`);
  const body = evening.length <= 3 ? sample.join(" · ") : `${sample.join(" · ")} und ${evening.length - 3} weitere`;
  return {
    title: `Heute Abend: ${evening.length} Vorstellung${evening.length === 1 ? "" : "en"}`,
    body,
    url: `${cityUrl("lichtspiel.haus", city)}/tag/${date}`,
    tag: `afternoon-${date}`,
  };
}

function buildWeeklyPayload(city: string, filters: PushFilters | null): NotificationPayload | null {
  const from = todayIso();
  const to = dateOffset(6);
  const screenings = screeningsMatchingFilters(getScreeningsInRange(from, to, { city }) as ScreeningLike[], filters);
  if (screenings.length === 0) return null;
  const byDate = new Map<string, number>();
  for (const s of screenings) byDate.set(s.date, (byDate.get(s.date) ?? 0) + 1);
  const peak = [...byDate.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    title: `Diese Woche: ${screenings.length} Vorstellungen`,
    body: peak ? `Höhepunkt ${peak[0]}: ${peak[1]} Filme` : "Wochenüberblick verfügbar",
    url: `${cityUrl("lichtspiel.haus", city)}/tag/${from}`,
    tag: `weekly-${from}`,
  };
}

function buildPayload(schedule: PushSchedule, city: string, filters: PushFilters | null): NotificationPayload | null {
  if (schedule === "morning") return buildMorningPayload(city, filters);
  if (schedule === "afternoon") return buildAfternoonPayload(city, filters);
  return buildWeeklyPayload(city, filters);
}

export const DIGEST: DigestOptions = {
  defaultSubject: "mailto:feedback@lichtspiel.haus",
  buildPayload: (schedule, city, filtersJson) => buildPayload(schedule, city, parseFilters(filtersJson)),
};
