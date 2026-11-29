// Cloudflare Pages Function: /api/air-alerts — повітряні тривоги для «Карти Стихії».
// Джерело — alerts.in.ua (секрет ALERTS_TOKEN у проєкті Cloudflare), запасне — ubilling.net.ua.
// Кеш дата-центру на 30 с: скільки б не було відвідувачів, джерело смикаємо зрідка.
// Якщо обидва не відповідають — віддаємо останню копію, але не старшу за 5 хвилин: стара тривога гірша за помилку.
// У dev те саме робить плагін airAlertsPlugin у vite.config.mjs.
/* global Response, Request, URL, caches */

import { loadAirAlerts } from "../../src/utils/airAlertsSource.js";

const FRESH_MS = 30_000;
const STALE_MS = 5 * 60_000;

const respond = (body, status = 200) =>
  new Response(body, {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

export async function onRequest({ request, env, waitUntil }) {
  if (request.method !== "GET") return respond(JSON.stringify({ error: "Method not allowed" }), 405);

  const cache = typeof caches !== "undefined" ? caches.default : null;
  const key = new Request(`${new URL(request.url).origin}/api/air-alerts`);
  const hit = cache ? await cache.match(key) : null;
  const age = hit ? Date.now() - Number(hit.headers.get("X-Fetched-At")) : Infinity;
  if (age < FRESH_MS) return respond(await hit.text());

  const previous = hit ? { body: await hit.text(), lastModified: hit.headers.get("X-Upstream-Modified") || "" } : null;

  try {
    const { body, lastModified } = await loadAirAlerts(env?.ALERTS_TOKEN, previous);
    if (cache) {
      waitUntil(
        cache.put(
          key,
          new Response(body, {
            headers: {
              "Cache-Control": `public, max-age=${STALE_MS / 1000}`,
              "X-Fetched-At": String(Date.now()),
              "X-Upstream-Modified": lastModified,
            },
          }),
        ),
      );
    }
    return respond(body);
  } catch (error) {
    if (age < STALE_MS) return respond(previous.body);
    return respond(JSON.stringify({ error: String(error.message || error) }), 502);
  }
}
