// Спільне для віджетів на комп'ютері:
//   • міні-вікно поверх усіх вікон (Document Picture-in-Picture) — MiniWeatherButton.jsx;
//   • віджет у панелі віджетів Windows 11 (PWA widgets у Microsoft Edge) — public/sw-widgets.js.
// Дані — Open-Meteo, той самий запит, що й в Android-віджеті (WeatherWidgetProvider.java).
// sw-widgets.js не може імпортувати модулі, тож describeKey / iconKey / formatTemp там продубльовані —
// змінюєте тут, міняйте й там.
import { DESKTOP_WIDGET_TEXTS } from "./desktopWidgetTexts.js";
import { OTHER_CITIES_TEXTS } from "../Weather/otherCitiesTexts.js";

export const HOURS_SHOWN = 5;

const SKY_KEYS = ["clear", "fewClouds", "variable", "partly", "overcast", "fog", "drizzle", "rain", "sleet", "showers", "snow", "thunder", "error", "loading"];

/** Підписи мовою сайту; для невідомої мови — англійська. sky — описи неба з блоку «Погода в інших містах». */
export const widgetTexts = (lang) => {
  const short = String(lang || "uk").split("-")[0];
  const l = DESKTOP_WIDGET_TEXTS[short] ? short : "en";
  const other = OTHER_CITIES_TEXTS[l] || OTHER_CITIES_TEXTS.en;
  return { lang: l, ...DESKTOP_WIDGET_TEXTS[l], sky: Object.fromEntries(SKY_KEYS.map((k) => [k, other[k]])) };
};

/** Опис неба: опади — за кодом WMO, інакше — за хмарністю (як у OtherCitiesWeather). */
export const describeKey = (code, cover) => {
  if (code >= 95) return "thunder";
  if (code >= 85) return "snow";
  if (code >= 80) return "showers";
  if (code >= 71) return "snow";
  if (code === 66 || code === 67 || code === 56 || code === 57) return "sleet";
  if (code >= 61) return "rain";
  if (code >= 51) return "drizzle";
  if (code >= 45) return "fog";
  const c = Number.isFinite(cover) ? cover : code === 0 ? 0 : code === 1 ? 25 : code === 2 ? 50 : 90;
  if (c < 15) return "clear";
  if (c < 35) return "fewClouds";
  if (c < 60) return "variable";
  if (c < 85) return "partly";
  return "overcast";
};

/** Назва іконки — та сама відповідність, що й getWeatherIconSymbol на сайті та icon() в Android-віджеті. */
export const iconKey = (code, isDay = 1) => {
  const day = isDay !== 0 && isDay !== false;
  if (code === 0) return day ? "sun" : "moon";
  if (code >= 1 && code <= 3) return day ? "cloud_sun" : "cloud_moon";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 57) return "drizzle";
  if (code >= 61 && code <= 67) return day ? "rain_day" : "rain_night";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 80 && code <= 82) return day ? "rain_day" : "showers_night";
  if (code >= 95) return "storm";
  return "fog";
};

export const formatTemp = (celsius, unit = "C") => {
  if (!Number.isFinite(celsius)) return "—";
  if (unit === "F") return `${Math.round((celsius * 9) / 5 + 32)}°F`;
  if (unit === "K") return `${Math.round(celsius + 273.15)} K`;
  return `${Math.round(celsius) || 0}°C`;
};

/** days — скільки днів денного прогнозу (1 — лише мін/макс сьогодні; програма для Windows бере 6). */
export const buildForecastUrl = (lat, lon, days = 1) =>
  "https://api.open-meteo.com/v1/forecast" +
  `?latitude=${Number(lat).toFixed(4)}&longitude=${Number(lon).toFixed(4)}` +
  "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day,cloud_cover" +
  "&hourly=temperature_2m,weather_code,is_day&forecast_hours=12" +
  "&daily=temperature_2m_max,temperature_2m_min,weather_code&wind_speed_unit=ms&timezone=auto" +
  `&forecast_days=${Math.min(Math.max(Math.round(days) || 1, 1), 16)}`;

/**
 * Відповідь Open-Meteo → модель віджета. Час годин Open-Meteo віддає місцевий для міста, тож мітку
 * рахуємо через utc_offset_seconds — інакше в іншому часовому поясі показували б минулі години.
 */
export const parseForecast = (json, now = Date.now()) => {
  const cur = json?.current;
  if (!cur || !Number.isFinite(cur.temperature_2m)) return null;
  const offsetMs = (Number(json.utc_offset_seconds) || 0) * 1000;
  const h = json.hourly || {};
  const hours = (h.time || [])
    .map((t, i) => ({
      e: Date.parse(`${t}Z`) - offsetMs,
      t: String(t).slice(11, 16),
      code: h.weather_code?.[i],
      isDay: h.is_day?.[i] ?? 1,
      temp: h.temperature_2m?.[i],
    }))
    .filter((x) => Number.isFinite(x.e) && Number.isFinite(x.temp) && Number.isFinite(x.code));
  return {
    temp: cur.temperature_2m,
    feels: cur.apparent_temperature,
    code: cur.weather_code,
    isDay: cur.is_day ?? 1,
    cloud: cur.cloud_cover,
    wind: cur.wind_speed_10m,
    max: json.daily?.temperature_2m_max?.[0],
    min: json.daily?.temperature_2m_min?.[0],
    hours,
    // Дні: date — "2026-12-22" за часом міста (день тижня рахуємо від неї, а не від часу комп'ютера)
    days: (json.daily?.time || [])
      .map((date, i) => ({
        date,
        code: json.daily.weather_code?.[i],
        max: json.daily.temperature_2m_max?.[i],
        min: json.daily.temperature_2m_min?.[i],
      }))
      .filter((d) => Number.isFinite(d.max) && Number.isFinite(d.min)),
    updatedAt: now,
  };
};

/** Найближчі години після поточної (дані могли постаріти — минулі відкидаємо). */
export const upcomingHours = (hours, now = Date.now(), count = HOURS_SHOWN) =>
  (hours || []).filter((x) => x.e >= now + 30 * 60 * 1000).slice(0, count);

/** Короткий день тижня мовою інтерфейсу для дати "2026-12-22" (без зсуву часових поясів). */
export const weekdayShort = (date, lang = "uk") => {
  const d = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" }).format(d);
};

/** Пошук міста (геокодер Open-Meteo): [{ name, lat, lon, place }] — place: область, країна. */
export const searchCity = async (query, lang = "uk", count = 6) => {
  const q = String(query || "").trim();
  if (q.length < 2) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=${count}&language=${encodeURIComponent(lang)}&format=json`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Geocoding ${res.status}`);
  const json = await res.json();
  return (json.results || [])
    .filter((r) => Number.isFinite(r.latitude) && Number.isFinite(r.longitude))
    .map((r) => ({
      name: r.name,
      lat: r.latitude,
      lon: r.longitude,
      place: [r.admin1, r.country].filter(Boolean).join(", "),
    }));
};

export const fetchForecast = async (lat, lon, days = 1) => {
  const res = await fetch(buildForecastUrl(lat, lon, days), { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
  const model = parseForecast(await res.json());
  if (!model) throw new Error("Open-Meteo: порожня відповідь");
  return model;
};

// ── Віджет у панелі Windows 11 ────────────────────────────────────────────────────────────────
// Service worker не бачить localStorage, тож головне місто й підписи кладемо в Cache Storage,
// а sw-widgets.js читає їх звідти й сам тягне прогноз.
export const WIDGET_CACHE = "stuxia-widget";
export const WIDGET_LOCATION_URL = "/__stuxia-widget/location";
let lastWidgetKey = "";

// Панель віджетів Windows показує лише PWA, встановлені з Edge — іншим браузерам нічого не пишемо
const isWindowsEdge = () => {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent || "" : "";
  return /Windows/.test(ua) && /\bEdg\//.test(ua);
};

export const syncWindowsWidget = ({ lat, lon, name, unit, lang }) => {
  try {
    if (typeof window === "undefined" || !("caches" in window) || !navigator.serviceWorker || !isWindowsEdge()) return;
    if (window.Capacitor?.isNativePlatform?.()) return;
    const la = Number(lat);
    const lo = Number(lon);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) return;
    const t = widgetTexts(lang);
    const payload = {
      lat: la,
      lon: lo,
      name: name || "",
      unit: unit || "C",
      lang: t.lang,
      texts: { feels: t.feels, ms: t.ms, updated: t.updated, pick: t.pick, refresh: t.refresh, open: t.open, sky: t.sky },
    };
    const key = JSON.stringify(payload);
    if (key === lastWidgetKey) return;
    lastWidgetKey = key;
    caches
      .open(WIDGET_CACHE)
      .then((c) => c.put(WIDGET_LOCATION_URL, new Response(key, { headers: { "content-type": "application/json" } })))
      // Без зареєстрованого SW (локальний vite dev) ready не настане — це нормально
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => reg.active?.postMessage({ type: "stuxia-widget-sync" }))
      .catch(() => {
        lastWidgetKey = "";
      });
  } catch {
    /* віджет — необов'язковий, не ламаємо картку */
  }
};
