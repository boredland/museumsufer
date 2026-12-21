import { type DigestOptions, EVENING_FROM, type NotificationPayload, type PushSchedule } from "@museumsufer/core";
import { isCategorySlug } from "./categories";
import { todayIso } from "./date";
import { getEventsForDate, getEventsForRange } from "./queries";

const APP_URL = "https://landau.today";

interface LandauFilters {
  categories?: string[];
}

function parseFilters(json: string | null): LandauFilters | null {
  if (!json) return null;
  try {
    const v = JSON.parse(json);
    if (!v || typeof v !== "object") return null;
    if (!Array.isArray((v as { categories?: unknown }).categories)) return null;
    const cats = ((v as { categories: unknown[] }).categories as unknown[]).filter(
      (c): c is string => typeof c === "string" && isCategorySlug(c),
    );
    return cats.length === 0 ? null : { categories: cats };
  } catch {
    return null;
  }
}

function formatTime(t: string | undefined): string {
  return t ? t.slice(0, 5) : "";
}

interface EventLike {
  date: string;
  time?: string;
  title: string;
  category: string;
}

function eventsMatchingFilters(events: EventLike[], filters: LandauFilters | null): EventLike[] {
  if (!filters?.categories || filters.categories.length === 0) return events;
  const allowed = new Set(filters.categories);
  return events.filter((e) => allowed.has(e.category));
}

function buildMorningPayload(filters: LandauFilters | null): NotificationPayload | null {
  const date = todayIso();
  const events = eventsMatchingFilters(getEventsForDate(date) as EventLike[], filters);
  if (events.length === 0) return null;
  const sample = events.slice(0, 3).map((e) => {
    const time = formatTime(e.time);
    return time ? `${time} ${e.title}` : e.title;
  });
  const body = events.length <= 3 ? sample.join(" · ") : `${sample.join(" · ")} +${events.length - 3} weitere`;
  return {
    title: `Heute in Landau: ${events.length} Termin${events.length === 1 ? "" : "e"}`,
    body,
    url: `${APP_URL}/?date=${date}`,
    tag: `morning-${date}`,
  };
}

function buildAfternoonPayload(filters: LandauFilters | null): NotificationPayload | null {
  const date = todayIso();
  const all = eventsMatchingFilters(getEventsForDate(date) as EventLike[], filters);
  const evening = all.filter((e) => e.time && e.time >= EVENING_FROM);
  if (evening.length === 0) return null;
  const sample = evening.slice(0, 3).map((e) => `${formatTime(e.time)} ${e.title}`);
  const body = evening.length <= 3 ? sample.join(" · ") : `${sample.join(" · ")} +${evening.length - 3} weitere`;
  return {
    title: `Heute Abend: ${evening.length} Termin${evening.length === 1 ? "" : "e"}`,
    body,
    url: `${APP_URL}/?date=${date}`,
    tag: `afternoon-${date}`,
  };
}

function buildWeeklyPayload(filters: LandauFilters | null): NotificationPayload | null {
  const from = todayIso();
  const toDate = new Date(`${from}T12:00:00Z`);
  toDate.setUTCDate(toDate.getUTCDate() + 6);
  const to = toDate.toISOString().slice(0, 10);
  const events = eventsMatchingFilters(getEventsForRange(from, to) as EventLike[], filters);
  if (events.length === 0) return null;
  const byDate = new Map<string, number>();
  for (const e of events) byDate.set(e.date, (byDate.get(e.date) ?? 0) + 1);
  const peak = [...byDate.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    title: `Diese Woche in Landau: ${events.length} Termine`,
    body: peak ? `Stärkster Tag ${peak[0]}: ${peak[1]} Termine` : "Wochenüberblick verfügbar",
    url: `${APP_URL}/?date=${from}`,
    tag: `weekly-${from}`,
  };
}

function buildPayload(schedule: PushSchedule, filters: LandauFilters | null): NotificationPayload | null {
  if (schedule === "morning") return buildMorningPayload(filters);
  if (schedule === "afternoon") return buildAfternoonPayload(filters);
  return buildWeeklyPayload(filters);
}

export const DIGEST: DigestOptions = {
  defaultSubject: "mailto:feedback@landau.today",
  buildPayload: (schedule, _city, filtersJson) => buildPayload(schedule, parseFilters(filtersJson)),
};
