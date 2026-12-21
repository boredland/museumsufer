import { expect, test } from "bun:test";
import { DeeplError } from "@museumsufer/core/deepl";
import { translateTexts } from "../scripts/translate";

const deepl = { url: "https://x", token: "x" };
const texts = new Map([
  ["texto rechazado", "es"],
  ["Ein deutscher Titel", "de"],
] as const);

test("a refused text does not block the texts queued behind it", async () => {
  const out = await translateTexts({
    texts,
    existing: [],
    deepl,
    translate: async (_c, text) => {
      if (text === "texto rechazado") throw new DeeplError(413, "");
      return "ok";
    },
  });
  expect(out.map((t) => t.target_lang).sort()).toEqual(["en", "es", "fr"]);
});

test("an outage stops the run", async () => {
  let calls = 0;
  await translateTexts({
    texts,
    existing: [],
    deepl,
    translate: async () => {
      calls++;
      throw new Error("deepl: 429");
    },
  });
  expect(calls).toBe(1);
});
