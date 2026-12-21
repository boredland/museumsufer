import { dateOffset, dispatchDigest, scheduleForNow, securityHeaders, todayIso } from "@museumsufer/core";
import { citiesIn } from "@museumsufer/core/cities";
import { cityMiddleware } from "@museumsufer/core/city-routing";
import { hostKeyedCache } from "@museumsufer/core/host-cache";
import { type Context, Hono } from "hono";
import { getDatesWithEvents, getEventsForDate, getEventsInRange } from "./db";
import { DIGEST } from "./digest";
import { renderPage, renderProgrammePartial } from "./frontend";
import { detectLocale, getTranslations } from "./i18n";
import { handleImageProxy } from "./image-proxy";
import { renderDayMarkdown, wantsMarkdown } from "./markdown";
import apiRoutes from "./routes/api";
import docsRoutes from "./routes/docs";
import feedsRoutes from "./routes/feeds";
import formatRoutes from "./routes/format";
import imprintRoutes from "./routes/imprint";
import ogRoutes from "./routes/og";
import pushRoutes from "./routes/push";
import sourceRoutes from "./routes/source";
import staticRoutes from "./routes/static";
import { SERVICE_WORKER_JS } from "./service-worker";
import { type AppEnv, type Env, parseCategory } from "./types";

const app = new Hono<AppEnv>();

app.onError((err, c) => {
  console.error("Unhandled error:", err);
  // `no-store`: a 500 with no Cache-Control takes a heuristic TTL under Workers
  // Cache, which would keep serving the error long after the cause is fixed.
  return c.json({ error: "Internal server error" }, 500, { "Cache-Control": "no-store" });
});

// 'unsafe-inline' is unavoidable while theme FOUC + HTMX lifecycle
// + inline behaviour scripts ship in <head>/<body>. Cloudflare auto-
// injects its Web Analytics beacon from static.cloudflareinsights.com,
// so that origin needs to be in script-src + connect-src or the CSP
// blocks it and Lighthouse best-practices drops to 0.93.
app.use(
  "*",
  securityHeaders({
    csp: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'self' https://challenges.cloudflare.com https://cloudflareinsights.com",
      "frame-src https://challenges.cloudflare.com",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "upgrade-insecure-requests",
    ].join("; "),
    permissionsPolicy: "geolocation=(), camera=(), microphone=(), payment=()",
  }),
);

// Apex (lehr.salon) → nearest city's subdomain (geo); `<city>.lehr.salon` sets c.var.city.
// German cities only: this vertical has no Valencia domain.
app.use("*", cityMiddleware({ apex: "lehr.salon", apexBehavior: "geo", cities: citiesIn("DE") }));

app.use("*", async (c, next) => {
  await next();
  const path = new URL(c.req.url).pathname;
  if (path.startsWith("/api/") && !path.startsWith("/api/docs")) {
    c.header("X-Robots-Tag", "noindex");
  }
  c.header(
    "Link",
    [
      '</.well-known/api-catalog>; rel=api-catalog; type="application/linkset+json"',
      '</api/docs/openapi.json>; rel=service-desc; type="application/openapi+json"',
      '</api/docs>; rel=service-doc; type="text/html"',
      '</llms.txt>; rel=describedby; type="text/plain"; title="LLM Instructions"',
    ].join(", "),
    { append: true },
  );
});

// `no-store` so this keeps answering from the Worker: a cached liveness probe
// reports health the origin may no longer have.
app.get("/healthz", (c) => c.json({ ok: true }, { headers: { "Cache-Control": "no-store" } }));

app.get("/img/*", async (c) => (await handleImageProxy(c.req.raw)) ?? c.notFound());

const RANGE_MAX = 14;
const RANGE_DEFAULT_HOME = 7;

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function parseRange(raw: string | undefined | null): number | null {
  if (!raw) return null;
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 1 || n > RANGE_MAX) return null;
  return n;
}

function renderHome(c: Context<AppEnv>, date: string, range: number | null) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return c.text("invalid date", 400);
  const today = todayIso();
  const category = parseCategory(c.req.query("format"));
  const city = c.get("city") ?? "frankfurt";
  const events = range
    ? getEventsInRange(date, addDays(date, range - 1), { city, category })
    : getEventsForDate(date, { city, category });
  const dateStrip = getDatesWithEvents(today, dateOffset(60), { city });
  if (wantsMarkdown(c.req.raw)) {
    return c.body(renderDayMarkdown(date, events), {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=600, s-maxage=1800",
      },
    });
  }
  const locale = detectLocale(c.req.raw);
  const tr = getTranslations(locale);
  return c.html(
    renderPage({
      date,
      today,
      events,
      dateStrip,
      category,
      range: range ?? undefined,
      locale,
      tr,
      turnstileSiteKey: c.env.TURNSTILE_SITE_KEY,
      city,
    }),
    {
      headers: {
        "Content-Language": locale,
        "Cache-Control": "public, max-age=600, s-maxage=1800, stale-while-revalidate=3600",
        Vary: "Accept-Language",
      },
    },
  );
}

// Home /: rolling next-N-days view by default. `?range=N` overrides the size;
// `?date=YYYY-MM-DD` keeps the single-day behaviour for backwards-compatible
// permalinks.
app.get("/", (c) => {
  const dateQ = c.req.query("date");
  if (dateQ) return renderHome(c, dateQ, null);
  const range = parseRange(c.req.query("range")) ?? RANGE_DEFAULT_HOME;
  return renderHome(c, todayIso(), range);
});
app.get("/tag/:date", (c) => renderHome(c, c.req.param("date"), null));

app.get("/partial/content", (c) => {
  const range = parseRange(c.req.query("range"));
  const date = c.req.query("date") || todayIso();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return c.text("invalid date", 400);
  const category = parseCategory(c.req.query("format"));
  const city = c.get("city") ?? "frankfurt";
  const events = range
    ? getEventsInRange(date, addDays(date, range - 1), { city, category })
    : getEventsForDate(date, { city, category });
  const locale = detectLocale(c.req.raw);
  const tr = getTranslations(locale);
  return c.html(renderProgrammePartial(date, events, tr, locale, range ?? undefined, city), {
    headers: {
      "Cache-Control": "public, max-age=300, s-maxage=900",
      "Content-Language": locale,
      Vary: "Accept-Language",
    },
  });
});

app.get("/sw.js", (c) =>
  c.body(SERVICE_WORKER_JS, {
    headers: { "Content-Type": "application/javascript", "Cache-Control": "no-cache" },
  }),
);

app.route("/", staticRoutes);
app.route("/", apiRoutes);
app.route("/", pushRoutes);
app.route("/", feedsRoutes);
app.route("/", sourceRoutes);
app.route("/", formatRoutes);
app.route("/", imprintRoutes);
app.route("/", ogRoutes);
app.route("/api/docs", docsRoutes);

// Workers Cache is shared across every domain bound to this Worker, so the
// cache entry has to carry the host — see @museumsufer/core/host-cache. The
// bare apex geo-redirects per visitor and must never be cached.
const hostCache = hostKeyedCache(app.fetch, { uncachedHosts: ["lehr.salon"] });
export const HostCache = hostCache.HostCache;

export default {
  fetch: hostCache.fetch,
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext) {
    const schedule = scheduleForNow(new Date());
    if (!schedule) return;
    ctx.waitUntil(dispatchDigest(env, schedule, DIGEST));
  },
};
