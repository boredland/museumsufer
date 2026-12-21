/**
 * Client for the self-hosted DeepL proxy (translate.jonas-strassel.de),
 * which fronts real DeepL behind a bearer token. Scrape-time only — the
 * translations it returns are cached in committed bundles, so reruns on
 * unchanged text never call it.
 *
 * `POST /translate` takes a single string; an array body 400s, so callers
 * translate one text per request.
 */
import { retryFetch } from "./retry-fetch";

export interface DeeplConfig {
  url: string;
  token: string;
}

/** The proxy is small and shared with other projects; a burst rate-limits
 *  every consumer, so requests are spaced process-wide. */
const MIN_SPACING_MS = 250;
let nextSlot = 0;

async function waitForSlot(): Promise<void> {
  const now = Date.now();
  const wait = nextSlot - now;
  nextSlot = Math.max(now, nextSlot) + MIN_SPACING_MS;
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
}

/** The proxy answered with a non-retryable error status. */
export class DeeplError extends Error {
  constructor(
    readonly status: number,
    detail: string,
  ) {
    super(`DeepL ${status}: ${detail}`);
  }
}

/** Longest text the proxy accepts; one character more answers 413. */
const MAX_TEXT_LENGTH = 1500;

/** Split `text` into pieces of at most `max` characters, preferring paragraph,
 *  then sentence, then word boundaries. Whitespace stays attached to the piece
 *  it follows, so joining the pieces yields `text` again. */
export function splitForTranslation(text: string, max = MAX_TEXT_LENGTH): string[] {
  const pieces: string[] = [];
  let rest = text;
  while (rest.length > max) {
    const head = rest.slice(0, max);
    const cut = [/^[\s\S]*\n\s*/, /^[\s\S]*[.!?…]["”“»)]*\s+/, /^[\s\S]*\s+/]
      .map((re) => head.match(re)?.[0].length ?? 0)
      // A boundary near the start would waste a request on a sliver.
      .find((n) => n >= max / 3);
    const at = cut ?? max;
    pieces.push(rest.slice(0, at));
    rest = rest.slice(at);
  }
  if (rest) pieces.push(rest);
  return pieces;
}

/** Translate `text` from `sourceLang` into `targetLang` (bare uppercase DeepL
 *  codes: DE, ES, EN, FR, …). Source defaults to German, the language of every
 *  scraped German venue; Valencia venues publish Spanish. Texts over the
 *  proxy's length limit are translated in pieces. */
export async function translateText(
  config: DeeplConfig,
  text: string,
  targetLang: string,
  sourceLang = "DE",
): Promise<string> {
  let out = "";
  for (const piece of splitForTranslation(text)) {
    const body = piece.trim();
    if (!body) {
      out += piece;
      continue;
    }
    const start = piece.indexOf(body);
    const translated = await translatePiece(config, body, targetLang, sourceLang);
    out += piece.slice(0, start) + translated + piece.slice(start + body.length);
  }
  return out;
}

async function translatePiece(
  config: DeeplConfig,
  text: string,
  targetLang: string,
  sourceLang: string,
): Promise<string> {
  await waitForSlot();
  const res = await retryFetch(
    `${config.url.replace(/\/+$/, "")}/translate`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.token}` },
      body: JSON.stringify({ text, source_lang: sourceLang, target_lang: targetLang }),
    },
    { label: "deepl" },
  );
  if (!res.ok) throw new DeeplError(res.status, (await res.text()).slice(0, 200));
  const body = (await res.json()) as { data?: unknown };
  if (typeof body.data !== "string" || !body.data) throw new Error("DeepL returned no translation");
  return body.data;
}
