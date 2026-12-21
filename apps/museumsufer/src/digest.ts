import {
  type DigestOptions,
  EVENING_FROM,
  museumUrl,
  type NotificationPayload,
  type PushSchedule,
} from "@museumsufer/core";
import { todayIso } from "./date";
import { getEventsForDate, getEventsForRange, getExhibitionsForDate } from "./queries";

interface MuseumsFilters {
  categories?: string[];
}

function parseFilters(json: string | null): MuseumsFilters | null {
  if (!json) return null;
  try {
    const v = JSON.parse(json);
    if (!v || typeof v !== "object") return null;
    if (!Array.isArray((v as { categories?: unknown }).categories)) return null;
    const categories = ((v as { categories: unknown[] }).categories as unknown[]).filter(
      (c): c is string => typeof c === "string" && c.length > 0,
    );
    return categories.length === 0 ? null : { categories };
  } catch {
    return null;
  }
}

function withinCategories<T extends { category?: string }>(items: T[], filters: MuseumsFilters | null): T[] {
  if (!filters?.categories || filters.categories.length === 0) return items;
  const allowed = new Set(filters.categories);
  return items.filter((i) => i.category != null && allowed.has(i.category));
}

function formatTime(t: string | undefined): string {
  return t ? t.slice(0, 5) : "";
}

async function buildMorningPayload(city: string, filters: MuseumsFilters | null): Promise<NotificationPayload | null> {
  const date = todayIso();
  const [allEvents, allExhibitions] = await Promise.all([
    getEventsForDate(date, city),
    getExhibitionsForDate(date, city),
  ]);
  const events = withinCategories(allEvents, filters);
  const exhibitions = allExhibitions;
  if (events.length === 0 && exhibitions.length === 0) return null;

  const parts: string[] = [];
  if (events.length > 0) {
    const sample = events.slice(0, 2).map((e) => {
      const time = formatTime(e.time);
      return time ? `${time} ${e.title}` : e.title;
    });
    parts.push(sample.join(" · "));
    if (events.length > 2) parts.push(`+${events.length - 2} weitere`);
  }
  if (exhibitions.length > 0) {
    parts.push(`${exhibitions.length} laufende Ausstellung${exhibitions.length === 1 ? "" : "en"}`);
  }

  const title =
    events.length > 0
      ? `Heute: ${events.length} Veranstaltung${events.length === 1 ? "" : "en"}`
      : "Heute: Ausstellungen";
  return {
    title,
    body: parts.join(" · "),
    url: `${museumUrl(city)}/?date=${date}`,
    tag: `morning-${date}`,
  };
}

async function buildAfternoonPayload(
  city: string,
  filters: MuseumsFilters | null,
): Promise<NotificationPayload | null> {
  const date = todayIso();
  const events = withinCategories(await getEventsForDate(date, city), filters);
  const evening = events.filter((e) => e.time && e.time >= EVENING_FROM);
  if (evening.length === 0) return null;
  const sample = evening.slice(0, 3).map((e) => `${formatTime(e.time)} ${e.title}`);
  const body = evening.length <= 3 ? sample.join(" · ") : `${sample.join(" · ")} +${evening.length - 3} weitere`;
  return {
    title: `Heute Abend: ${evening.length} Veranstaltung${evening.length === 1 ? "" : "en"}`,
    body,
    url: `${museumUrl(city)}/?date=${date}`,
    tag: `afternoon-${date}`,
  };
}

async function buildWeeklyPayload(city: string, filters: MuseumsFilters | null): Promise<NotificationPayload | null> {
  const from = todayIso();
  const toDate = new Date(`${from}T12:00:00Z`);
  toDate.setUTCDate(toDate.getUTCDate() + 6);
  const to = toDate.toISOString().slice(0, 10);
  const events = withinCategories(await getEventsForRange(from, to, city), filters);
  if (events.length === 0) return null;
  const byDate = new Map<string, number>();
  for (const e of events) byDate.set(e.date, (byDate.get(e.date) ?? 0) + 1);
  const peak = [...byDate.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    title: `Diese Woche: ${events.length} Veranstaltungen`,
    body: peak ? `Höhepunkt ${peak[0]}: ${peak[1]} Veranstaltungen` : "Wochenüberblick verfügbar",
    url: `${museumUrl(city)}/?date=${from}`,
    tag: `weekly-${from}`,
  };
}

async function buildPayload(
  schedule: PushSchedule,
  city: string,
  filters: MuseumsFilters | null,
): Promise<NotificationPayload | null> {
  if (schedule === "morning") return buildMorningPayload(city, filters);
  if (schedule === "afternoon") return buildAfternoonPayload(city, filters);
  return buildWeeklyPayload(city, filters);
}

export const DIGEST: DigestOptions = {
  defaultSubject: "mailto:feedback@ins.museum",
  buildPayload: (schedule, city, filtersJson) => buildPayload(schedule, city, parseFilters(filtersJson)),
};
