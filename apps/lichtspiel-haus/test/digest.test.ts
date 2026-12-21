import { expect, test } from "bun:test";
import { todayIso } from "@museumsufer/core";
import { SCRAPE_DATA } from "../src/scrape-data";

test("morning digest counts and links only the subscriber's city", async () => {
  // Move every screening to today, before db.ts builds its date index, so the
  // test does not depend on the age of the committed bundle.
  const today = todayIso();
  for (const s of SCRAPE_DATA.screenings) s.date = today;
  const { getScreeningsForDate } = await import("../src/db");
  const { DIGEST } = await import("../src/digest");

  const all = getScreeningsForDate(today).length;
  const hamburg = getScreeningsForDate(today, { city: "hamburg" }).length;
  expect(hamburg).toBeGreaterThan(1);
  expect(hamburg).toBeLessThan(all);
  const payload = await DIGEST.buildPayload("morning", "hamburg", null);
  expect(payload?.title).toBe(`Heute: ${hamburg} Vorstellungen`);
  expect(payload?.url).toBe(`https://hamburg.lichtspiel.haus/tag/${today}`);
});
