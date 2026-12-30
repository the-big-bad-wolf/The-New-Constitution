import type { D1Database, PagesFunction } from "@cloudflare/workers-types";

interface Env {
  DB: D1Database;
}

const RETENTION = "-30 days";

/**
 * Notes the visitor's country and returns every country seen recently.
 * Only a country code and a date are stored; see /privacy before changing that.
 */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const country: string | null | undefined = request.cf?.country;
  // Cloudflare uses "XX" for unknown and "T1" for Tor.
  const isKnown =
    typeof country === "string" &&
    /^[A-Z]{2}$/.test(country) &&
    country !== "XX";

  const statements = [
    env.DB.prepare(
      "DELETE FROM countries WHERE last_seen < date('now', ?)",
    ).bind(RETENTION),
    env.DB.prepare("SELECT code FROM countries ORDER BY code"),
  ];

  if (isKnown) {
    // The WHERE clause means only a country's first visit each day is written.
    statements.unshift(
      env.DB.prepare(
        `INSERT INTO countries (code, last_seen) VALUES (?, date('now'))
         ON CONFLICT (code) DO UPDATE SET last_seen = excluded.last_seen
         WHERE last_seen < excluded.last_seen`,
      ).bind(country),
    );
  }

  const results = await env.DB.batch<{ code: string }>(statements);
  const codes = results[results.length - 1].results.map((row) => row.code);

  return Response.json(codes, {
    headers: { "Cache-Control": "no-store" },
  }) as unknown as Awaited<ReturnType<PagesFunction<Env>>>;
};
