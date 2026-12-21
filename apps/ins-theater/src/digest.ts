import {
  cityUrl,
  type DigestOptions,
  dateOffset,
  EVENING_FROM,
  type NotificationPayload,
  type PushSchedule,
  todayIso,
} from "@museumsufer/core";
import { getPerformancesForDate, getPerformancesInRange } from "./db";

function formatTime(t: string | undefined): string {
  if (!t) return "";
  return t.slice(0, 5);
}

async function buildMorningPayload(city: string): Promise<NotificationPayload | null> {
  const date = todayIso();
  const perfs = await getPerformancesForDate(date, city);
  if (perfs.length === 0) return null;
  const sample = perfs.slice(0, 3).map((p) => {
    const time = formatTime(p.time);
    return time ? `${time} ${p.show.title}` : p.show.title;
  });
  const body = perfs.length <= 3 ? sample.join(" · ") : `${sample.join(" · ")} und ${perfs.length - 3} weitere`;
  return {
    title: `Heute: ${perfs.length} Vorstellung${perfs.length === 1 ? "" : "en"}`,
    body,
    url: `${cityUrl("ins.theater", city)}/?date=${date}`,
    tag: `morning-${date}`,
  };
}

async function buildAfternoonPayload(city: string): Promise<NotificationPayload | null> {
  const date = todayIso();
  const all = await getPerformancesForDate(date, city);
  const evening = all.filter((p) => p.time && p.time >= EVENING_FROM && p.status !== "cancelled");
  if (evening.length === 0) return null;
  const sample = evening.slice(0, 3).map((p) => `${formatTime(p.time)} ${p.show.title}`);
  const body = evening.length <= 3 ? sample.join(" · ") : `${sample.join(" · ")} und ${evening.length - 3} weitere`;
  return {
    title: `Heute Abend: ${evening.length} Vorstellung${evening.length === 1 ? "" : "en"}`,
    body,
    url: `${cityUrl("ins.theater", city)}/?date=${date}`,
    tag: `afternoon-${date}`,
  };
}

async function buildWeeklyPayload(city: string): Promise<NotificationPayload | null> {
  const from = todayIso();
  const to = dateOffset(6);
  const perfs = await getPerformancesInRange(from, to, null, city);
  if (perfs.length === 0) return null;
  const byDate = new Map<string, number>();
  for (const p of perfs) byDate.set(p.date, (byDate.get(p.date) ?? 0) + 1);
  const peak = [...byDate.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    title: `Diese Woche: ${perfs.length} Vorstellungen`,
    body: peak ? `Höhepunkt ${peak[0]}: ${peak[1]} Vorstellungen` : "Wochenüberblick verfügbar",
    url: `${cityUrl("ins.theater", city)}/?date=${from}`,
    tag: `weekly-${from}`,
  };
}

async function buildPayload(schedule: PushSchedule, city: string): Promise<NotificationPayload | null> {
  if (schedule === "morning") return buildMorningPayload(city);
  if (schedule === "afternoon") return buildAfternoonPayload(city);
  return buildWeeklyPayload(city);
}

export const DIGEST: DigestOptions = {
  defaultSubject: "mailto:feedback@ins.theater",
  buildPayload,
};
