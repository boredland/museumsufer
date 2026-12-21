/**
 * Scheduled push-digest delivery shared by every app. The apps differ only in
 * how they turn (schedule, city, filters) into a notification; picking the
 * schedule, loading subscribers, sending and pruning live here.
 */
import { DEFAULT_CITY } from "./cities";
import { berlinHour, berlinWeekday } from "./date";
import { sendPush, type VapidKeys } from "./push";
import type { PushSchedule } from "./push-routes";

/** First start time that counts as "tonight" in the afternoon digest. */
export const EVENING_FROM = "16:30";

/** D1 rejects a statement with more than 100 bound parameters. */
const MAX_BOUND_PARAMS = 100;

/**
 * Schedule a cron tick is for, or null for the off-season duplicate. Each
 * digest has one cron per UTC offset (CET/CEST), so the hours below must stay
 * in step with `triggers.crons` in every wrangler.jsonc. Valencia shares
 * Berlin's offset and DST dates, so one check serves every city.
 */
export function scheduleForNow(now: Date): PushSchedule | null {
  const h = berlinHour(now);
  if (berlinWeekday(now) === 0 && h === 9) return "weekly";
  if (h === 7) return "morning";
  if (h === 16) return "afternoon";
  return null;
}

export interface NotificationPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
}

export interface DigestEnv {
  DB: D1Database;
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
}

export interface DigestOptions {
  /** VAPID contact used when VAPID_SUBJECT is unset. */
  defaultSubject: string;
  /** Notification for one subscriber; null when nothing matches. */
  buildPayload(
    schedule: PushSchedule,
    city: string,
    filtersJson: string | null,
  ): NotificationPayload | null | Promise<NotificationPayload | null>;
  /** Injectable for tests. */
  send?: typeof sendPush;
}

interface SubRow {
  id: number;
  endpoint: string;
  p256dh: string;
  auth: string;
  city?: string | null;
  filters_json: string | null;
}

export async function dispatchDigest(env: DigestEnv, schedule: PushSchedule, opts: DigestOptions): Promise<void> {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) {
    console.warn("VAPID keys missing — skipping dispatch");
    return;
  }
  const vapid: VapidKeys = {
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY,
    subject: env.VAPID_SUBJECT ?? opts.defaultSubject,
  };
  const send = opts.send ?? sendPush;

  // `*` because single-city apps have no `city` column.
  const rows = await env.DB.prepare(`SELECT * FROM push_subscriptions WHERE schedule = ?1 AND failed_at IS NULL`)
    .bind(schedule)
    .all<SubRow>();
  const subs = rows.results ?? [];
  if (subs.length === 0) {
    console.log(`No subscribers for ${schedule}`);
    return;
  }

  const goneIds: number[] = [];
  const sentIds: number[] = [];
  let skipped = 0;

  await Promise.all(
    subs.map(async (sub) => {
      try {
        const payload = await opts.buildPayload(schedule, sub.city ?? DEFAULT_CITY, sub.filters_json);
        if (!payload) {
          skipped++;
          return;
        }
        const res = await send(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload,
          vapid,
          { urgency: "normal", topic: schedule, ttl: 60 * 60 * 12 },
        );
        if (res.gone) goneIds.push(sub.id);
        else if (res.ok) sentIds.push(sub.id);
        else console.warn(`push ${sub.endpoint} → ${res.status} ${res.body ?? ""}`);
      } catch (err) {
        console.error(`push ${sub.endpoint} threw`, err);
      }
    }),
  );

  await runForIds(env.DB, goneIds, (list) => `DELETE FROM push_subscriptions WHERE id IN (${list})`);
  await runForIds(
    env.DB,
    sentIds,
    (list) => `UPDATE push_subscriptions SET last_sent_at = datetime('now') WHERE id IN (${list})`,
  );
  console.log(`${schedule}: sent ${sentIds.length}, skipped ${skipped} (no matching events), pruned ${goneIds.length}`);
}

async function runForIds(db: D1Database, ids: number[], sql: (placeholders: string) => string): Promise<void> {
  for (let i = 0; i < ids.length; i += MAX_BOUND_PARAMS) {
    const chunk = ids.slice(i, i + MAX_BOUND_PARAMS);
    await db
      .prepare(sql(chunk.map(() => "?").join(",")))
      .bind(...chunk)
      .run();
  }
}
