import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { dispatchDigest, scheduleForNow } from "../src/digest";
import { handlePushSubscribeRequest } from "../src/push-routes";

const APPS = resolveApps(["ins-theater", "konzert-haus", "landau-today", "lehrhaus", "lichtspiel-haus", "museumsufer"]);

function resolveApps(names: string[]) {
  return names.map((name) => ({ name, dir: new URL(`../../../apps/${name}/`, import.meta.url).pathname }));
}

/** D1 on top of SQLite, including D1's cap of 100 bound parameters. */
function d1(db: Database): D1Database {
  const prepare = (sql: string, args: unknown[] = []): unknown => ({
    bind: (...a: unknown[]) => {
      if (a.length > 100) throw new Error("too many SQL variables");
      return prepare(sql, a);
    },
    run: async () => db.query(sql).run(...(args as never[])),
    all: async () => ({ results: db.query(sql).all(...(args as never[])) }),
  });
  return { prepare, batch: (s: Array<{ run(): unknown }>) => Promise.all(s.map((x) => x.run())) } as never;
}

function migrated(...files: string[]): Database {
  const db = new Database(":memory:");
  for (const f of files) db.exec(readFileSync(new URL(`../../../apps/${f}`, import.meta.url), "utf8"));
  return db;
}

const KONZERT = [
  "konzert-haus/migrations/0001_push_subscriptions.sql",
  "konzert-haus/migrations/0002_push_subscriptions_city.sql",
] as const;
const VAPID = { VAPID_PUBLIC_KEY: "x", VAPID_PRIVATE_KEY: "y" };

const subscribe = (db: Database, endpoint: string, city?: string) =>
  handlePushSubscribeRequest(
    new Request("https://x/api/push/subscribe", {
      method: "POST",
      body: JSON.stringify({ endpoint, keys: { p256dh: "p", auth: "a" }, schedules: ["morning"] }),
    }),
    { DB: d1(db) },
    city,
  );

describe("cron triggers", () => {
  for (const { name, dir } of APPS) {
    for (const [season, date] of [
      ["CET", "2026-12-06"],
      ["CEST", "2026-07-05"],
    ]) {
      test(`${name}: every digest fires exactly once on a ${season} Sunday`, () => {
        const crons = readFileSync(`${dir}wrangler.jsonc`, "utf8").match(/"crons": (\[[^\]]*\])/)?.[1] ?? "[]";
        const hours = (JSON.parse(crons) as string[]).flatMap((c) => c.split(" ")[1].split(","));
        const fired = hours
          .map((h) => scheduleForNow(new Date(`${date}T${h.padStart(2, "0")}:00:00Z`)))
          .filter((s) => s !== null)
          .sort();
        expect(fired).toEqual(["afternoon", "morning", "weekly"]);
      });
    }
  }
});

describe("dispatchDigest", () => {
  test("uses the subscriber's city; rows from before the column stay in Frankfurt", async () => {
    const db = migrated(KONZERT[0]);
    db.exec(
      "INSERT INTO push_subscriptions (endpoint, p256dh, auth, schedule) VALUES ('https://old', 'p', 'a', 'morning')",
    );
    db.exec(readFileSync(new URL(`../../../apps/${KONZERT[1]}`, import.meta.url), "utf8"));
    expect((await subscribe(db, "https://hh", "hamburg")).status).toBe(200);

    const sent: Record<string, unknown> = {};
    await dispatchDigest({ DB: d1(db), ...VAPID }, "morning", {
      defaultSubject: "mailto:x@example.org",
      buildPayload: (_s, city) => ({ title: city, body: "", url: "", tag: "" }),
      send: async (sub, payload) => {
        sent[sub.endpoint] = (payload as { title: string }).title;
        return { status: 201, ok: true, gone: false };
      },
    });
    expect(sent).toEqual({ "https://old": "frankfurt", "https://hh": "hamburg" });
  });

  test("records and prunes more than 100 subscribers", async () => {
    const db = migrated(...KONZERT);
    for (let i = 0; i < 250; i++) await subscribe(db, `https://s/${i}`, "frankfurt");
    await dispatchDigest({ DB: d1(db), ...VAPID }, "morning", {
      defaultSubject: "mailto:x@example.org",
      buildPayload: () => ({ title: "", body: "", url: "", tag: "" }),
      send: async (sub) => {
        const gone = Number(sub.endpoint.split("/").pop()) >= 130;
        return { status: gone ? 410 : 201, ok: !gone, gone };
      },
    });
    const row = db.query("SELECT count(*) n, count(last_sent_at) sent FROM push_subscriptions").get();
    expect(row).toEqual({ n: 130, sent: 130 });
  });

  test("single-city app subscribes and sends without a city column", async () => {
    const db = migrated("landau-today/migrations/0001_push_subscriptions.sql");
    expect((await subscribe(db, "https://ld")).status).toBe(200);
    let sent = 0;
    await dispatchDigest({ DB: d1(db), ...VAPID }, "morning", {
      defaultSubject: "mailto:x@example.org",
      buildPayload: () => ({ title: "", body: "", url: "", tag: "" }),
      send: async () => {
        sent++;
        return { status: 201, ok: true, gone: false };
      },
    });
    expect(sent).toBe(1);
  });
});
