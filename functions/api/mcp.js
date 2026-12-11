// Cloudflare Pages Function: /api/mcp — Стихія як конектор Claude (MCP-сервер, Streamable HTTP).
//
// У Claude: Налаштування → Конектори → «Додати власний конектор» → URL https://stuxia.com/api/mcp
// Вхід не потрібен: усе, що тут є, і так публічне на сайті.
//
// Сервер без стану: кожен POST — JSON-RPC (один або пакет), відповідь — звичайний JSON, без SSE.
// Погоду серверних міст беремо з functions/api/city-weather.js (той самий KV і кеш, ліміт
// Open-Meteo не росте), тривоги — з functions/api/air-alerts.js. Решта міст — напряму з Open-Meteo.
//
// ВАЖЛИВО: як і інші функції, нічого з i18n/React не імпортуємо (див. serverFunctionsImports.test.js).
/* global Response, Request, URL, fetch, AbortSignal */

import { onRequest as cityWeather } from "./city-weather.js";
import { onRequest as airAlerts } from "./air-alerts.js";
import { SERVER_CITIES, findServerCity } from "../../src/utils/serverCities.js";
import { buildLightCurrentUrl } from "../../src/utils/openMeteoUrls.js";
import * as SunCalc from "suncalc";
import { REGION_NAMES } from "../../src/components/ClimateMap/styxiaAlerts.js";
import { UI_MIME, SITE_URL, FRAME_PROVIDERS, weatherViewHtml, mapViewHtml, frameViewHtml } from "../../src/mcp/stuxiaViews.js";

const SERVER_INFO = { name: "stuxia", title: "Стихія", version: "1.0.0" };
const PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const FETCH_TIMEOUT_MS = 15000;

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Authorization",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

// ───────── Погодні коди WMO ─────────

const WMO = {
  0: "ясно", 1: "переважно ясно", 2: "мінлива хмарність", 3: "хмарно",
  45: "туман", 48: "паморозевий туман",
  51: "слабка мряка", 53: "мряка", 55: "сильна мряка", 56: "крижана мряка", 57: "сильна крижана мряка",
  61: "невеликий дощ", 63: "дощ", 65: "сильний дощ", 66: "крижаний дощ", 67: "сильний крижаний дощ",
  71: "невеликий сніг", 73: "сніг", 75: "сильний сніг", 77: "снігові зерна",
  80: "короткочасний дощ", 81: "злива", 82: "сильна злива", 85: "снігопад", 86: "сильний снігопад",
  95: "гроза", 96: "гроза з градом", 99: "сильна гроза з градом",
};
const describeCode = (code) => WMO[code] ?? `код ${code}`;

// ───────── Пошук міста ─────────

const norm = (s) => String(s || "").trim().toLowerCase().replace(/[’'`ʼ]/g, "'").replace(/^м\.\s*/, "");

const geocode = async (name) => {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=uk&format=json`;
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Геокодування: HTTP ${res.status}`);
  const hit = (await res.json())?.results?.[0];
  if (!hit) return null;
  return {
    name: [hit.name, hit.admin1, hit.country].filter(Boolean).join(", "),
    lat: hit.latitude,
    lon: hit.longitude,
  };
};

/** { name, lat, lon, server } — server: серверне місто Стихії (або null). */
const resolvePlace = async ({ city, latitude, longitude }) => {
  if (Number.isFinite(latitude) && Number.isFinite(longitude)) {
    const server = findServerCity(latitude, longitude);
    return { name: server?.name || `${latitude}, ${longitude}`, lat: latitude, lon: longitude, server };
  }
  if (!city) throw new Error("Вкажіть city (назву міста) або latitude і longitude.");
  const q = norm(city);
  const exact = SERVER_CITIES.find((c) => norm(c.name) === q || c.slug === q);
  if (exact) return { name: exact.name, lat: exact.lat, lon: exact.lon, server: exact };
  const found = await geocode(city);
  if (!found) throw new Error(`Не знайшла місто «${city}».`);
  const server = findServerCity(found.lat, found.lon);
  return { ...found, server };
};

// ───────── Дані погоди ─────────

const fetchJson = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  if (!res.ok) throw new Error(`Open-Meteo: HTTP ${res.status}`);
  return res.json();
};

/** Відповідь city-weather.js для серверного міста (або null, якщо сервер недоступний). */
const fromCityWeather = async (ctx, slug, part) => {
  const origin = new URL(ctx.request.url).origin;
  const req = new Request(`${origin}/api/city-weather?slug=${encodeURIComponent(slug)}&part=${part}`);
  const res = await cityWeather({ request: req, env: ctx.env, waitUntil: ctx.waitUntil });
  if (!res.ok) return null;
  return res.json();
};

const currentWeather = async (ctx, place) => {
  let current = null;
  if (place.server) current = (await fromCityWeather(ctx, place.server.slug, "now"))?.current;
  if (!current) current = (await fetchJson(buildLightCurrentUrl(place.lat, place.lon))).current;
  return {
    place: place.name,
    time: current.time,
    conditions: describeCode(current.weather_code),
    temperature_c: current.temperature_2m,
    feels_like_c: current.apparent_temperature,
    humidity_percent: current.relative_humidity_2m,
    wind_speed_ms: current.wind_speed_10m,
    wind_gusts_ms: current.wind_gusts_10m,
    wind_direction_deg: current.wind_direction_10m,
    cloud_cover_percent: current.cloud_cover,
    weather_code: current.weather_code,
    is_day: Boolean(current.is_day),
  };
};


// ───────── Рядок «Найближча доба» (як у картці міста на сайті, QuickWeather.jsx) ─────────

const HOUR_STRIP_COUNT = 8;
const HOUR_STRIP_STEP = 3;
const LOOKAHEAD_HOURS = 12;
const WET_PROBABILITY = 40;
const WET_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99]);
const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);

// «YYYY-MM-DDTHH» зараз за місцевим часом міста (погодинний ряд Open-Meteo — у місцевому часі)
const localHourKey = (offsetSeconds) => new Date(Date.now() + (offsetSeconds || 0) * 1000).toISOString().slice(0, 13);

// День чи ніч — за висотою сонця (у серверному ряді немає is_day)
const isDayAt = (localIso, offsetSeconds, lat, lon) => {
  const utc = Date.parse(`${localIso}:00Z`) - (offsetSeconds || 0) * 1000;
  return SunCalc.getPosition(new Date(utc), lat, lon).altitude > 0 ? 1 : 0;
};

/**
 * З погодинного ряду: 8 точок через 3 год (перша — через 3 год від «зараз»), тиск і УФ зараз,
 * і рядок про опади на найближчі 12 год.
 */
const hourlyExtras = (data, lat, lon) => {
  const h = data?.hourly;
  if (!h?.time) return null;
  const offset = data.utc_offset_seconds;
  const nowKey = localHourKey(offset);
  const nowIdx = h.time.findIndex((t) => t.slice(0, 13) === nowKey);
  const upcoming = h.time.map((t, i) => i).filter((i) => h.time[i].slice(0, 13) > nowKey);
  const point = (i) => ({
    time: h.time[i].slice(11, 16),
    temperature_c: h.temperature_2m?.[i] ?? null,
    weather_code: h.weather_code?.[i] ?? null,
    precipitation_probability: h.precipitation_probability?.[i] ?? null,
    is_day: h.is_day ? h.is_day[i] : isDayAt(h.time[i], offset, lat, lon),
  });
  const hours = [];
  for (let k = HOUR_STRIP_STEP - 1; k < upcoming.length && hours.length < HOUR_STRIP_COUNT; k += HOUR_STRIP_STEP) {
    hours.push(point(upcoming[k]));
  }
  const nextWet = upcoming
    .slice(0, LOOKAHEAD_HOURS)
    .find((i) => (h.precipitation_probability?.[i] ?? 0) >= WET_PROBABILITY || WET_CODES.has(h.weather_code?.[i]));
  let precipLine;
  if (nextWet == null) precipLine = `Найближчі ${LOOKAHEAD_HOURS} год без опадів`;
  else {
    const snow = SNOW_CODES.has(h.weather_code?.[nextWet]);
    precipLine = `${snow ? "Сніг" : "Опади"} близько ${h.time[nextWet].slice(11, 16)}`;
  }
  return {
    hours,
    precip_line: precipLine,
    pressure_hpa: nowIdx >= 0 && h.pressure_msl ? Math.round(h.pressure_msl[nowIdx]) : null,
    uv_index: nowIdx >= 0 && h.uv_index ? h.uv_index[nowIdx] : null,
  };
};

const HOURLY_VARS = "temperature_2m,weather_code,precipitation_probability,is_day,pressure_msl,uv_index";

const DAILY_VARS = "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,weather_code,wind_speed_10m_max,wind_gusts_10m_max,uv_index_max,sunrise,sunset";

/** Денні підсумки з погодинного ряду (серверний прогноз має лише кілька денних полів). */
const dailyFromHourly = (main, days) => {
  const h = main.hourly;
  const today = String(main.current?.time || h.time[0]).slice(0, 10);
  const byDay = new Map();
  h.time.forEach((t, i) => {
    const date = t.slice(0, 10);
    if (date < today) return;
    const d = byDay.get(date) || { date, temps: [], precip: 0, prob: 0, wind: 0, gust: 0, uv: 0, codes: [] };
    d.temps.push(h.temperature_2m[i]);
    d.precip += h.precipitation?.[i] || 0;
    d.prob = Math.max(d.prob, h.precipitation_probability?.[i] ?? 0);
    d.wind = Math.max(d.wind, h.wind_speed_10m?.[i] ?? 0);
    d.gust = Math.max(d.gust, h.wind_gusts_10m?.[i] ?? 0);
    d.uv = Math.max(d.uv, h.uv_index?.[i] ?? 0);
    if (h.weather_code?.[i] != null) d.codes.push(h.weather_code[i]);
    byDay.set(date, d);
  });
  return [...byDay.values()]
    .filter((d) => d.temps.some((v) => v != null))
    .slice(0, days)
    .map((d) => {
      const temps = d.temps.filter((v) => v != null);
      // «Найгірша» погода дня — найбільший код WMO (гроза > сніг > дощ > хмари)
      const code = d.codes.length ? Math.max(...d.codes) : null;
      return {
        date: d.date,
        conditions: code == null ? null : describeCode(code),
        temp_max_c: Math.max(...temps),
        temp_min_c: Math.min(...temps),
        precipitation_mm: Math.round(d.precip * 10) / 10,
        precipitation_probability_max_percent: d.prob,
        wind_max_ms: d.wind,
        gusts_max_ms: d.gust,
        uv_index_max: d.uv,
      };
    });
};

const forecast = async (ctx, place, days) => {
  if (place.server) {
    const data = await fromCityWeather(ctx, place.server.slug, "forecast");
    if (data?.main?.hourly) {
      return {
        result: { place: place.name, source: "Стихія (Open-Meteo)", days: dailyFromHourly(data.main, days) },
        extras: hourlyExtras(data.main, place.lat, place.lon),
      };
    }
  }
  const data = await fetchJson(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}` +
      `&daily=${DAILY_VARS}&hourly=${HOURLY_VARS}&wind_speed_unit=ms&timezone=auto&forecast_days=${Math.max(days, 2)}`,
  );
  const d = data.daily;
  const result = {
    place: place.name,
    source: "Open-Meteo",
    days: d.time.slice(0, days).map((date, i) => ({
      date,
      conditions: describeCode(d.weather_code[i]),
      temp_max_c: d.temperature_2m_max[i],
      temp_min_c: d.temperature_2m_min[i],
      precipitation_mm: d.precipitation_sum[i],
      precipitation_probability_max_percent: d.precipitation_probability_max[i],
      wind_max_ms: d.wind_speed_10m_max[i],
      gusts_max_ms: d.wind_gusts_10m_max[i],
      uv_index_max: d.uv_index_max[i],
      sunrise: d.sunrise[i],
      sunset: d.sunset[i],
    })),
  };
  return { result, extras: hourlyExtras(data, place.lat, place.lon) };
};

const alerts = async (ctx, region) => {
  const origin = new URL(ctx.request.url).origin;
  const res = await airAlerts({ request: new Request(`${origin}/api/air-alerts`), env: ctx.env, waitUntil: ctx.waitUntil });
  if (!res.ok) throw new Error("Дані про тривоги зараз недоступні.");
  const data = await res.json();
  const q = norm(region);
  const regions = Object.entries(data.states || {})
    .filter(([name]) => !q || norm(name).includes(q))
    .map(([name, s]) => ({
      region: name,
      status: s.alertnow ? "тривога на всю область" : s.yellow ? "жовтий рівень (загроза)" : s.partial ? "тривога в частині області" : "немає тривоги",
      since: s.changed || null,
      threats: s.threats || undefined,
    }));
  return {
    source: data.source,
    checked_at_kyiv: data.cachedat,
    active: regions.filter((r) => r.status !== "немає тривоги"),
    ...(q ? { regions } : { quiet_regions_count: regions.filter((r) => r.status === "немає тривоги").length }),
  };
};

// ───────── Карта Стихії: межі областей і температура міст ─────────

// Межі областей — weather-data/regions.txt (geoBoundaries, ~110 КБ). Спрощуємо до ~0,02° і лише
// зовнішніх контурів, щоб вшити у віджет. Ізолят модуля живе довго — рахуємо раз.
let geometryPromise = null;

const simplifyRing = (ring) => {
  const out = [];
  let last = null;
  for (const [lon, lat] of ring) {
    const p = [Math.round(lon * 50) / 50, Math.round(lat * 50) / 50];
    if (last && last[0] === p[0] && last[1] === p[1]) continue;
    out.push(p);
    last = p;
  }
  return out.length >= 4 ? out : null;
};

const loadGeometry = (ctx) => {
  if (!geometryPromise) {
    geometryPromise = (async () => {
      const url = `${new URL(ctx.request.url).origin}/weather-data/regions.txt`;
      const res = ctx.env?.ASSETS ? await ctx.env.ASSETS.fetch(new Request(url)) : await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
      if (!res.ok) throw new Error(`regions.txt: HTTP ${res.status}`);
      const geo = await res.json();
      const regions = {};
      for (const f of geo.features || []) {
        const iso = f.properties?.iso;
        if (!REGION_NAMES[iso]) continue;
        const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
        regions[iso] = polys.map((poly) => simplifyRing(poly[0])).filter(Boolean);
      }
      return { regions, names: REGION_NAMES };
    })().catch((err) => {
      geometryPromise = null;
      throw err;
    });
  }
  return geometryPromise;
};

/** Температура зараз у серверних містах: пакет now:all з KV (той самий, що й для сайту). */
const citiesNow = async (ctx) => {
  const fast = SERVER_CITIES.filter((c) => c.tier === "fast");
  let current = null;
  if (ctx.env?.CITY_WEATHER) {
    // Запит «зараз» для Києва оновлює спільний пакет, якщо той застарів
    await fromCityWeather(ctx, fast[0].slug, "now").catch(() => null);
    const raw = await ctx.env.CITY_WEATHER.get("now:all");
    current = raw ? JSON.parse(raw).current : null;
  }
  if (!current) {
    // Без KV (локально) — один запит до Open-Meteo на всі великі міста
    const list = await fetchJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${fast.map((c) => c.lat).join(",")}&longitude=${fast.map((c) => c.lon).join(",")}` +
        "&current=temperature_2m,weather_code&timezone=auto&forecast_days=1",
    );
    current = {};
    (Array.isArray(list) ? list : [list]).forEach((e, i) => {
      if (e?.current) current[fast[i].slug] = e.current;
    });
  }
  return fast.map((c) => ({
    name: c.name,
    lat: c.lat,
    lon: c.lon,
    temperature_c: current[c.slug]?.temperature_2m ?? null,
    conditions: current[c.slug] ? describeCode(current[c.slug].weather_code) : null,
  }));
};

// ───────── Інструменти ─────────

const placeSchema = {
  city: { type: "string", description: "Назва міста (будь-якою мовою), напр. «Київ», «Конотоп», «Berlin»." },
  latitude: { type: "number", description: "Широта (замість city)." },
  longitude: { type: "number", description: "Довгота (замість city)." },
};

const WEATHER_UI = "ui://stuxia/weather.html";
const MAP_UI = "ui://stuxia/map.html";
const FRAME_UI = "ui://stuxia/frame.html";

// _meta для інструмента з віджетом: новий ключ і застарілий (для старіших клієнтів)
const uiMeta = (uri) => ({ ui: { resourceUri: uri }, "ui/resourceUri": uri });

const cityUrl = (ctx, place) =>
  place.server ? `${new URL(ctx.request.url).origin}/pohoda/${place.server.slug}/` : SITE_URL;

const TOOLS = [
  {
    name: "get_current_weather",
    title: "Погода зараз",
    description: "Поточна погода в місті або точці: температура, відчувається як, вітер, пориви, вологість, хмарність. Показує картку погоди в чаті. Для міст України — дані сервера Стихії.",
    inputSchema: { type: "object", properties: placeSchema },
    annotations: { title: "Погода зараз", readOnlyHint: true, openWorldHint: true },
    _meta: uiMeta(WEATHER_UI),
    run: async (ctx, args) => {
      const place = await resolvePlace(args);
      const [now, fc] = await Promise.all([currentWeather(ctx, place), forecast(ctx, place, 2).catch(() => null)]);
      const ex = fc?.extras;
      const current = { ...now, pressure_hpa: ex?.pressure_hpa ?? null, uv_index: ex?.uv_index ?? null };
      return {
        data: {
          ...current,
          precipitation: ex?.precip_line,
          next_hours: ex?.hours.map((h) => `${h.time} ${Math.round(h.temperature_c)}° ${describeCode(h.weather_code)}`).join("; "),
        },
        structured: { kind: "current", place: now.place, current, hours: ex?.hours || [], precip_line: ex?.precip_line, url: cityUrl(ctx, place) },
      };
    },
  },
  {
    name: "get_forecast",
    title: "Прогноз на дні",
    description: "Прогноз погоди по днях (до 16 діб): максимум/мінімум, опади, ймовірність опадів, вітер, УФ-індекс. Показує графік прогнозу в чаті.",
    inputSchema: {
      type: "object",
      properties: { ...placeSchema, days: { type: "integer", minimum: 1, maximum: 16, default: 7, description: "Скільки днів (1–16)." } },
    },
    annotations: { title: "Прогноз на дні", readOnlyHint: true, openWorldHint: true },
    _meta: uiMeta(WEATHER_UI),
    run: async (ctx, args) => {
      const days = Math.min(16, Math.max(1, Math.round(Number(args.days) || 7)));
      const place = await resolvePlace(args);
      const { result, extras } = await forecast(ctx, place, days);
      // Рядок годин — лише для короткого прогнозу (1–3 дні), інакше головне — графік
      const hours = days <= 3 ? extras?.hours || [] : [];
      return { data: result, structured: { kind: "forecast", ...result, hours, url: cityUrl(ctx, place) } };
    },
  },
  {
    name: "get_air_alerts",
    title: "Повітряні тривоги",
    description: "Повітряні тривоги в Україні зараз (як на «Карті Стихії»): які області під тривогою і з якого часу (за Києвом). Лише текст, без карти.",
    inputSchema: {
      type: "object",
      properties: { region: { type: "string", description: "Необов'язково: частина назви області, напр. «Сумська» або «Київ»." } },
    },
    annotations: { title: "Повітряні тривоги", readOnlyHint: true, openWorldHint: true },
    run: async (ctx, args) => ({ data: await alerts(ctx, args.region) }),
  },
  {
    name: "show_stuxia_map",
    title: "Карта Стихії",
    description: "Показує в чаті «Карту Стихії» — інтерактивну карту України з повітряними тривогами по областях і температурою зараз у великих містах.",
    inputSchema: { type: "object", properties: {} },
    annotations: { title: "Карта Стихії", readOnlyHint: true, openWorldHint: true },
    _meta: uiMeta(MAP_UI),
    run: async (ctx) => {
      const origin = new URL(ctx.request.url).origin;
      const [alertsRes, cities] = await Promise.all([
        airAlerts({ request: new Request(`${origin}/api/air-alerts`), env: ctx.env, waitUntil: ctx.waitUntil })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        citiesNow(ctx).catch(() => []),
      ]);
      const states = alertsRes?.states || {};
      const active = Object.entries(states)
        .filter(([, s]) => s.alertnow || s.partial || s.yellow || s.partRed)
        .map(([name, s]) => `${name} (${s.alertnow ? "тривога" : s.yellow ? "загроза" : "частково"} з ${String(s.changed).slice(11, 16)})`);
      const alertsSlim = alertsRes
        ? {
            source: alertsRes.source,
            checked_at_kyiv: alertsRes.cachedat,
            states: Object.fromEntries(
              Object.entries(states).map(([n, s]) => [n, { alertnow: s.alertnow, partial: s.partial, yellow: s.yellow, partRed: s.partRed, changed: s.changed }]),
            ),
          }
        : null;
      return {
        data: {
          alerts: alertsRes ? (active.length ? active : ["тривог немає"]) : "дані про тривоги недоступні",
          checked_at_kyiv: alertsRes?.cachedat,
          temperatures: cities.map((c) => `${c.name}: ${c.temperature_c == null ? "—" : Math.round(c.temperature_c) + "°"}`).join(", "),
        },
        structured: { alerts: alertsSlim, cities },
      };
    },
  },
  {
    name: "show_map_frame",
    title: "Фрейм карти",
    description:
      "Показує в чаті сторонню інтерактивну карту з «Карти Стихії»: windy (вітер, опади, температура), blitzortung (блискавки), saveecobot (якість повітря), alerts_in_ua або ukrainealarm (мапи тривог), air_traffic (літаки).",
    inputSchema: {
      type: "object",
      properties: {
        provider: { type: "string", enum: Object.keys(FRAME_PROVIDERS), description: "Яку карту показати." },
        ...placeSchema,
        zoom: { type: "integer", minimum: 2, maximum: 12, default: 6, description: "Масштаб (2–12)." },
      },
      required: ["provider"],
    },
    annotations: { title: "Фрейм карти", readOnlyHint: true, openWorldHint: true },
    _meta: uiMeta(FRAME_UI),
    run: async (_ctx, args) => {
      const provider = FRAME_PROVIDERS[args.provider];
      if (!provider) throw new Error(`Невідома карта «${args.provider}». Доступні: ${Object.keys(FRAME_PROVIDERS).join(", ")}.`);
      // Без міста — центр України
      const place = args.city || Number.isFinite(args.latitude) ? await resolvePlace(args) : { name: "Україна", lat: 48.6, lon: 31.2 };
      const zoom = Math.min(12, Math.max(2, Math.round(Number(args.zoom) || (args.city ? 8 : 6))));
      const url = provider.url({ lat: Number(place.lat).toFixed(3), lon: Number(place.lon).toFixed(3), zoom });
      return { data: { shown: provider.title, place: place.name, url }, structured: { title: provider.title, url } };
    },
  },
  {
    name: "list_cities",
    title: "Міста Стихії",
    description: "Список міст України, для яких Стихія готує погоду на своєму сервері (з посиланнями на сторінки міст).",
    inputSchema: { type: "object", properties: {} },
    annotations: { title: "Міста Стихії", readOnlyHint: true },
    run: async (ctx) => {
      const origin = new URL(ctx.request.url).origin;
      return { data: SERVER_CITIES.map((c) => ({ name: c.name, url: `${origin}/pohoda/${c.slug}/` })) };
    },
  },
];

const TOOL_BY_NAME = new Map(TOOLS.map((t) => [t.name, t]));

// ───────── Ресурси-віджети ─────────

const RESOURCES = [
  {
    uri: WEATHER_UI,
    name: "weather",
    title: "Погода Стихії",
    description: "Картка погоди і графік прогнозу.",
    html: async () => weatherViewHtml(),
    ui: { prefersBorder: true, csp: { connectDomains: [], resourceDomains: [] } },
  },
  {
    uri: MAP_UI,
    name: "map",
    title: "Карта Стихії",
    description: "Карта України: тривоги по областях і температура в містах.",
    html: async (ctx) => mapViewHtml(await loadGeometry(ctx)),
    ui: { prefersBorder: true, csp: { connectDomains: [], resourceDomains: [] } },
  },
  {
    uri: FRAME_UI,
    name: "frame",
    title: "Фрейм карти",
    description: "Стороння карта з «Карти Стихії» у фреймі.",
    html: async () => frameViewHtml(),
    ui: {
      prefersBorder: true,
      csp: { connectDomains: [], resourceDomains: [], frameDomains: Object.values(FRAME_PROVIDERS).map((p) => p.origin) },
    },
  },
];

const RESOURCE_BY_URI = new Map(RESOURCES.map((r) => [r.uri, r]));

// ───────── JSON-RPC ─────────

const rpcError = (id, code, message) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

const handle = async (ctx, msg) => {
  if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return rpcError(msg?.id, -32600, "Invalid Request");
  }
  const { id, method, params = {} } = msg;
  // Сповіщення (без id) відповіді не потребують
  if (id === undefined) return null;

  switch (method) {
    case "initialize": {
      const asked = params.protocolVersion;
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
          capabilities: {
            tools: { listChanged: false },
            resources: { listChanged: false },
            extensions: { "io.modelcontextprotocol/ui": { mimeTypes: [UI_MIME] } },
          },
          serverInfo: SERVER_INFO,
          instructions:
            "Стихія (stuxia.com) — український погодний сайт. Інструменти дають погоду зараз, прогноз до 16 днів, повітряні тривоги, «Карту Стихії» і сторонні карти у фреймі. Температура в °C, вітер у м/с.",
        },
      };
    }
    case "ping":
      return { jsonrpc: "2.0", id, result: {} };
    case "tools/list":
      return {
        jsonrpc: "2.0",
        id,
        result: {
          tools: TOOLS.map(({ name, title, description, inputSchema, annotations, _meta }) => ({
            name,
            title,
            description,
            inputSchema,
            annotations,
            ...(_meta ? { _meta } : {}),
          })),
        },
      };
    case "tools/call": {
      const tool = TOOL_BY_NAME.get(params.name);
      if (!tool) return rpcError(id, -32602, `Unknown tool: ${params.name}`);
      try {
        const { data, structured } = await tool.run(ctx, params.arguments || {});
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(data, null, 1) }],
            ...(structured ? { structuredContent: structured } : {}),
          },
        };
      } catch (err) {
        return {
          jsonrpc: "2.0",
          id,
          result: { isError: true, content: [{ type: "text", text: String(err?.message || err) }] },
        };
      }
    }
    case "resources/list":
      return {
        jsonrpc: "2.0",
        id,
        result: {
          resources: RESOURCES.map(({ uri, name, title, description, ui }) => ({ uri, name, title, description, mimeType: UI_MIME, _meta: { ui } })),
        },
      };
    case "resources/templates/list":
      return { jsonrpc: "2.0", id, result: { resourceTemplates: [] } };
    case "resources/read": {
      const res = RESOURCE_BY_URI.get(params.uri);
      if (!res) return rpcError(id, -32002, `Resource not found: ${params.uri}`);
      try {
        const text = await res.html(ctx);
        return { jsonrpc: "2.0", id, result: { contents: [{ uri: res.uri, mimeType: UI_MIME, text, _meta: { ui: res.ui } }] } };
      } catch (err) {
        return rpcError(id, -32603, `Не вдалося підготувати віджет: ${String(err?.message || err)}`);
      }
    }
    default:
      return rpcError(id, -32601, `Method not found: ${method}`);
  }
};


export async function onRequest(ctx) {
  const { request } = ctx;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
  // Сервер без стану: потоку SSE (GET) і завершення сесії (DELETE) немає
  if (request.method !== "POST") {
    return new Response("Method not allowed\n", { status: 405, headers: { ...CORS_HEADERS, Allow: "POST, OPTIONS" } });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json(rpcError(null, -32700, "Parse error"), 400);
  }

  if (Array.isArray(body)) {
    const replies = (await Promise.all(body.map((m) => handle(ctx, m)))).filter(Boolean);
    return replies.length ? json(replies) : new Response(null, { status: 202, headers: CORS_HEADERS });
  }
  const reply = await handle(ctx, body);
  return reply ? json(reply) : new Response(null, { status: 202, headers: CORS_HEADERS });
}
