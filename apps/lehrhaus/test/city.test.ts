import { expect, test } from "bun:test";
import { coordServesCity, servesCity } from "@museumsufer/core";
import { Hono } from "hono";
import api from "../src/routes/api";
import feeds from "../src/routes/feeds";
import { SCRAPE_DATA } from "../src/scrape-data";
import type { AppEnv } from "../src/types";

function appFor(city: string) {
  const app = new Hono<AppEnv>();
  app.use("*", async (c, next) => {
    c.set("city", city);
    await next();
  });
  app.route("/", api);
  app.route("/", feeds);
  return app;
}

for (const [city, name] of [
  ["frankfurt", "Frankfurt"],
  ["hamburg", "Hamburg"],
  ["heidelberg", "Heidelberg"],
  ["mainz", "Mainz"],
]) {
  test(`${city}: feed names the city and /api/sources lists only its sources`, async () => {
    const app = appFor(city);
    expect(await (await app.request("/feed.rss")).text()).toContain(`Diskussionen in ${name}`);

    const { sources } = (await (await app.request("/api/sources")).json()) as {
      sources: Array<{ slug: string; lat?: number; lon?: number }>;
    };
    const active = new Set(SCRAPE_DATA.events.filter((e) => servesCity(e.city, city)).map((e) => e.source_slug));
    for (const s of sources) {
      const local = s.lat != null && s.lon != null && coordServesCity(s.lat, s.lon, city);
      expect(active.has(s.slug) || local).toBe(true);
    }
  });
}
