import {
  cityUrl,
  type DigestOptions,
  dateOffset,
  EVENING_FROM,
  type NotificationPayload,
  type PushSchedule,
  todayIso,
} from "@museumsufer/core";
import { getEventsForDate, getEventsInRange } from "./db";
import { GENRES, type Genre } from "./types";

interface KhFilters {
  genres?: Genre[];
}

function parseFilters(json: string | null): KhFilters | null {
  if (!json) return null;
  try {
    const v = JSON.parse(json);
    if (!v || typeof v !== "object") return null;
    if (!Array.isArray((v as { genres?: unknown }).genres)) return null;
    const genres = ((v as { genres: unknown[] }).genres as unknown[]).filter(
      (g): g is Genre => typeof g === "string" && (GENRES as readonly string[]).includes(g),
    );
    return genres.length === 0 ? null : { genres };
  } catch {
    return null;
  }
}

function formatTime(t?: string | null): string {
  return t ? t.slice(0, 5) : "";
}

interface EventLike {
  date: string;
  time?: string | null;
  title: string;
  genre: Genre;
}

function eventsMatchingFilters(events: EventLike[], filters: KhFilters | null): EventLike[] {
  if (!filters?.genres || filters.genres.length === 0) return events;
  const allowed = new Set(filters.genres);
  return events.filter((e) => allowed.has(e.genre));
}

function buildMorningPayload(city: string, filters: KhFilters | null): NotificationPayload | null {
  const date = todayIso();
  const events = eventsMatchingFilters(getEventsForDate(date, { city }) as EventLike[], filters);
  if (events.length === 0) return null;
  const sample = events.slice(0, 3).map((e) => {
    const time = formatTime(e.time);
    return time ? `${time} ${e.title}` : e.title;
  });
  const body = events.length <= 3 ? sample.join(" · ") : `${sample.join(" · ")} und ${events.length - 3} weitere`;
  return {
    title: `Heute: ${events.length} Konzert${events.length === 1 ? "" : "e"}`,
    body,
    url: `${cityUrl("konzert.haus", city)}/tag/${date}`,
    tag: `morning-${date}`,
  };
}

function buildAfternoonPayload(city: string, filters: KhFilters | null): NotificationPayload | null {
  const date = todayIso();
  const all = eventsMatchingFilters(getEventsForDate(date, { city }) as EventLike[], filters);
  const evening = all.filter((e) => e.time && e.time >= EVENING_FROM);
  if (evening.length === 0) return null;
  const sample = evening.slice(0, 3).map((e) => `${formatTime(e.time)} ${e.title}`);
  const body = evening.length <= 3 ? sample.join(" · ") : `${sample.join(" · ")} und ${evening.length - 3} weitere`;
  return {
    title: `Heute Abend: ${evening.length} Konzert${evening.length === 1 ? "" : "e"}`,
    body,
    url: `${cityUrl("konzert.haus", city)}/tag/${date}`,
    tag: `afternoon-${date}`,
  };
}

function buildWeeklyPayload(city: string, filters: KhFilters | null): NotificationPayload | null {
  const from = todayIso();
  const to = dateOffset(6);
  const events = eventsMatchingFilters(getEventsInRange(from, to, { city }) as EventLike[], filters);
  if (events.length === 0) return null;
  const byDate = new Map<string, number>();
  for (const e of events) byDate.set(e.date, (byDate.get(e.date) ?? 0) + 1);
  const peak = [...byDate.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    title: `Diese Woche: ${events.length} Konzerte`,
    body: peak ? `Höhepunkt ${peak[0]}: ${peak[1]} Konzerte` : "Wochenüberblick verfügbar",
    url: `${cityUrl("konzert.haus", city)}/tag/${from}`,
    tag: `weekly-${from}`,
  };
}

function buildPayload(schedule: PushSchedule, city: string, filters: KhFilters | null): NotificationPayload | null {
  if (schedule === "morning") return buildMorningPayload(city, filters);
  if (schedule === "afternoon") return buildAfternoonPayload(city, filters);
  return buildWeeklyPayload(city, filters);
}

export const DIGEST: DigestOptions = {
  defaultSubject: "mailto:feedback@konzert.haus",
  buildPayload: (schedule, city, filtersJson) => buildPayload(schedule, city, parseFilters(filtersJson)),
};
