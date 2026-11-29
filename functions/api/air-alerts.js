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

// Один похід до джерела на всіх, хто прийшов, поки кеш застарілий
let inflight = null;

const refresh = async ({ cache, key, env, previous, fetchedAt, waitUntil }) => {
  const save = (body, headers) =>
    cache &&
    waitUntil(
      cache.put(key, new Response(body, { headers: { "Cache-Control": `public, max-age=${STALE_MS / 1000}`, ...headers } })),
    );
  try {
    const { body, lastModified } = await loadAirAlerts(env?.ALERTS_TOKEN, previous);
    save(body, { "X-Fetched-At": String(Date.now()), "X-Upstream-Modified": lastModified });
    return respond(body);
  } catch (error) {
    if (!previous) return respond(JSON.stringify({ error: String(error.message || error) }), 502);
    // Помилка (зокрема 429): віддаємо стару копію й не смикаємо джерело ще 30 с. Вік копії не оновлюється
    save(previous.body, {
      "X-Fetched-At": String(fetchedAt),
      "X-Upstream-Modified": previous.lastModified,
      "X-Retry-At": String(Date.now() + FRESH_MS),
    });
    return respond(previous.body);
  }
};

export async function onRequest({ request, env, waitUntil }) {
  if (request.method !== "GET") return respond(JSON.stringify({ error: "Method not allowed" }), 405);

  const cache = typeof caches !== "undefined" ? caches.default : null;
  const key = new Request(`${new URL(request.url).origin}/api/air-alerts`);
  const hit = cache ? await cache.match(key) : null;
  const fetchedAt = Number(hit?.headers.get("X-Fetched-At"));
  const age = hit ? Date.now() - fetchedAt : Infinity;
  const waiting = Date.now() < Number(hit?.headers.get("X-Retry-At"));
  if (age < FRESH_MS || (waiting && age < STALE_MS)) return respond(await hit.text());

  const previous =
    age < STALE_MS ? { body: await hit.text(), lastModified: hit.headers.get("X-Upstream-Modified") || "" } : null;
  inflight ||= refresh({ cache, key, env, previous, fetchedAt, waitUntil }).finally(() => {
    inflight = null;
  });
  return (await inflight).clone();
}
