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
import { CATEGORIES, type Category } from "./types";

interface LhFilters {
  formats?: Category[];
}

function parseFilters(json: string | null): LhFilters | null {
  if (!json) return null;
  try {
    const v = JSON.parse(json);
    if (!v || typeof v !== "object") return null;
    if (!Array.isArray((v as { formats?: unknown }).formats)) return null;
    const formats = ((v as { formats: unknown[] }).formats as unknown[]).filter(
      (c): c is Category => typeof c === "string" && (CATEGORIES as readonly string[]).includes(c),
    );
    return formats.length === 0 ? null : { formats };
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
  category: Category;
}

function eventsMatchingFilters(events: EventLike[], filters: LhFilters | null): EventLike[] {
  if (!filters?.formats || filters.formats.length === 0) return events;
  const allowed = new Set(filters.formats);
  return events.filter((e) => allowed.has(e.category));
}

function buildMorningPayload(city: string, filters: LhFilters | null): NotificationPayload | null {
  const date = todayIso();
  const events = eventsMatchingFilters(getEventsForDate(date, { city }) as EventLike[], filters);
  if (events.length === 0) return null;
  const sample = events.slice(0, 3).map((e) => {
    const time = formatTime(e.time);
    return time ? `${time} ${e.title}` : e.title;
  });
  const body = events.length <= 3 ? sample.join(" · ") : `${sample.join(" · ")} und ${events.length - 3} weitere`;
  return {
    title: `Heute: ${events.length} Vortr${events.length === 1 ? "ag" : "äge"}`,
    body,
    url: `${cityUrl("lehr.salon", city)}/tag/${date}`,
    tag: `morning-${date}`,
  };
}

function buildAfternoonPayload(city: string, filters: LhFilters | null): NotificationPayload | null {
  const date = todayIso();
  const all = eventsMatchingFilters(getEventsForDate(date, { city }) as EventLike[], filters);
  const evening = all.filter((e) => e.time && e.time >= EVENING_FROM);
  if (evening.length === 0) return null;
  const sample = evening.slice(0, 3).map((e) => `${formatTime(e.time)} ${e.title}`);
  const body = evening.length <= 3 ? sample.join(" · ") : `${sample.join(" · ")} und ${evening.length - 3} weitere`;
  return {
    title: `Heute Abend: ${evening.length} Vortr${evening.length === 1 ? "ag" : "äge"}`,
    body,
    url: `${cityUrl("lehr.salon", city)}/tag/${date}`,
    tag: `afternoon-${date}`,
  };
}

function buildWeeklyPayload(city: string, filters: LhFilters | null): NotificationPayload | null {
  const from = todayIso();
  const to = dateOffset(6);
  const events = eventsMatchingFilters(getEventsInRange(from, to, { city }) as EventLike[], filters);
  if (events.length === 0) return null;
  const byDate = new Map<string, number>();
  for (const e of events) byDate.set(e.date, (byDate.get(e.date) ?? 0) + 1);
  const peak = [...byDate.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    title: `Diese Woche: ${events.length} Vorträge & Diskussionen`,
    body: peak ? `Höhepunkt ${peak[0]}: ${peak[1]} Termine` : "Wochenüberblick verfügbar",
    url: `${cityUrl("lehr.salon", city)}/tag/${from}`,
    tag: `weekly-${from}`,
  };
}

function buildPayload(schedule: PushSchedule, city: string, filters: LhFilters | null): NotificationPayload | null {
  if (schedule === "morning") return buildMorningPayload(city, filters);
  if (schedule === "afternoon") return buildAfternoonPayload(city, filters);
  return buildWeeklyPayload(city, filters);
}

export const DIGEST: DigestOptions = {
  defaultSubject: "mailto:feedback@lehr.salon",
  buildPayload: (schedule, city, filtersJson) => buildPayload(schedule, city, parseFilters(filtersJson)),
};
