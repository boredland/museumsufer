import { expect, test } from "bun:test";
import { splitForTranslation } from "../src/deepl";

test("short text stays in one piece", () => {
  expect(splitForTranslation("Hola.")).toEqual(["Hola."]);
});

test("long text splits at sentence ends, loses nothing and respects the limit", () => {
  const text = "Una frase bastante normal. ".repeat(100).trim();
  const pieces = splitForTranslation(text);
  expect(pieces.length).toBe(2);
  expect(pieces.join("")).toBe(text);
  expect(pieces[0].trimEnd().endsWith(".")).toBe(true);
  for (const p of pieces) expect(p.length).toBeLessThanOrEqual(1500);
});

test("text without any boundary is still cut", () => {
  expect(splitForTranslation("x".repeat(3100)).map((p) => p.length)).toEqual([1500, 1500, 100]);
});
