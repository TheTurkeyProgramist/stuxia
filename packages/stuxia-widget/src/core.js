// Ядро без залежностей і без DOM: дані Open-Meteo, підписи, одиниці, підказка дня.
// Його ж використовує headless-хук для тих, хто малює інформер сам.
import enPack from "./locales/en.json";
import ukPack from "./locales/uk.json";

export const SITE_URL = "https://stuxia.com";

/** Показники, які можна вмикати в інформері (на сайті Стихії їх удвічі більше). */
export const INDICATORS = ["wind", "humidity", "pressure", "rain", "feels", "uv", "cloud", "sun", "gust"];
export const MAX_CITIES = 7;
export const MAX_DAYS = 7;

// ───────── Мови ─────────
// Мовний пакет — звичайний JSON (див. src/locales/en.json і LOCALES.md): { code, name, dir, ui, report, folk }.
// У збірку вшиті лише uk і en; решта 24 мови лежать окремими файлами й підвантажуються, коли потрібні.
// Пакет може бути неповним: чого бракує, береться з англійського.

/** Мови, для яких є готові пакети (код → власна назва мови). */
export const LANGUAGES = {
  uk: "Українська", en: "English", de: "Deutsch", fr: "Français", es: "Español", it: "Italiano", pt: "Português",
  pl: "Polski", cs: "Čeština", be: "Беларуская", ro: "Română", hu: "Magyar", bg: "Български", el: "Ελληνικά",
  lt: "Lietuvių", nl: "Nederlands", sv: "Svenska", fi: "Suomi", tr: "Türkçe", ar: "العربية", fa: "فارسی",
  ja: "日本語", ko: "한국어", zh: "中文", so: "Soomaali", qu: "Runasimi",
};
/** Мови, що пишуться справа наліво. */
export const RTL = ["ar", "fa", "he", "ur"];

const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);
const merge = (base, over) => {
  const out = { ...base };
  for (const [k, v] of Object.entries(over || {})) out[k] = isObj(v) && isObj(base?.[k]) ? merge(base[k], v) : v;
  return out;
};

const LOCALES = { en: enPack, uk: merge(enPack, ukPack) };
const pending = new Map();

/** Код мови з атрибута чи сторінки: "pt-BR" → "pt-BR" або "pt", якщо пакета саме для pt-BR немає. */
export const resolveLang = (lang) => {
  const l = String(lang || "en").trim();
  if (LOCALES[l]) return l;
  const short = l.split(/[-_]/)[0].toLowerCase();
  return short || "en";
};

/**
 * Додати або перекрити мову. pack — об'єкт із полями { code, name?, dir?, ui?, report?, folk? }.
 * Можна перекрити й частину вбудованої мови: registerLocale({ code: "uk", ui: { tipOk: "Гарного вам дня!" } }).
 */
export const registerLocale = (pack) => {
  if (!pack?.code) throw new Error("registerLocale: pack.code is required");
  const code = String(pack.code);
  LOCALES[code] = merge(LOCALES[code] || enPack, pack);
  pending.delete(code);
  return LOCALES[code];
};

export const hasLocale = (lang) => Boolean(LOCALES[resolveLang(lang)]);

/** Повний мовний пакет (з англійськими запасними рядками). */
export const getLocale = (lang) => LOCALES[resolveLang(lang)] || LOCALES.en;

/** Рядки інтерфейсу (зворотна сумісність). */
export const getTexts = (lang) => getLocale(lang).ui;

/** Підставити значення в шаблон: fill("до {w}", { w: "5 м/с" }) → "до 5 м/с". */
export const fill = (str, vars = {}) => String(str ?? "").replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m));

/**
 * Підвантажити мову з JSON-файлу. url — рядок із {lang} або функція (lang) => url.
 * Один запит на мову навіть для кількох віджетів; помилка → лишається англійська.
 */
export const loadLocale = (lang, url) => {
  const code = resolveLang(lang);
  if (LOCALES[code]) return Promise.resolve(LOCALES[code]);
  if (!url) return Promise.reject(new Error(`no locale url for ${code}`));
  if (!pending.has(code)) {
    const href = typeof url === "function" ? url(code) : String(url).replace("{lang}", encodeURIComponent(code));
    const p = fetch(href)
      .then((r) => {
        if (!r.ok) throw new Error(`locale ${code}: ${r.status}`);
        return r.json();
      })
      .then((pack) => registerLocale({ ...pack, code }))
      .catch((e) => {
        pending.delete(code);
        throw e;
      });
    pending.set(code, p);
  }
  return pending.get(code);
};

/** Тип неба: опади — за кодом WMO, інакше за хмарністю. Повертає { kind, key }. */
export const describe = (code, cover = 100) => {
  if (code >= 95) return { kind: "thunder", key: "thunder" };
  if (code >= 85) return { kind: "snow", key: "snow" };
  if (code >= 80) return { kind: "rain", key: "showers" };
  if (code >= 71) return { kind: "snow", key: "snow" };
  if ([56, 57, 66, 67].includes(code)) return { kind: "snow", key: "sleet" };
  if (code >= 61) return { kind: "rain", key: "rain" };
  if (code >= 51) return { kind: "rain", key: "drizzle" };
  if (code >= 45) return { kind: "fog", key: "fog" };
  if (cover < 15) return { kind: "clear", key: "clear" };
  if (cover < 35) return { kind: "partly", key: "fewClouds" };
  if (cover < 60) return { kind: "partly", key: "variable" };
  if (cover < 85) return { kind: "partly", key: "partly" };
  return { kind: "cloud", key: "overcast" };
};

// ───────── Одиниці ─────────
// Дані приходять у °C, м/с, гПа. Перетворюємо лише для показу.

const sign = (r) => `${r > 0 ? "+" : ""}${r}`;

/** Температура: unit "c" (за замовчуванням) або "f". */
export const fmtTemp = (n, unit = "c") => {
  const v = unit === "f" ? (n * 9) / 5 + 32 : n;
  const r = Math.round(v);
  return `${sign(r === 0 ? 0 : r)}°`;
};

const WIND_K = { ms: 1, kmh: 3.6, mph: 2.23694, kn: 1.94384 };
/** Швидкість вітру: unit ms | kmh | mph | kn. */
export const fmtWind = (ms, unit = "ms", lang = "uk") => {
  const k = WIND_K[unit] ?? 1;
  const v = ms * k;
  return `${v >= 10 ? Math.round(v) : Math.round(v * 10) / 10} ${getTexts(lang).unit[unit] || getTexts(lang).unit.ms}`;
};

/** Тиск: unit hpa | mmhg | inhg. */
export const fmtPressure = (hpa, unit = "hpa", lang = "uk") => {
  const u = getTexts(lang).unit;
  if (unit === "mmhg") return `${Math.round(hpa * 0.750062)} ${u.mmhg}`;
  if (unit === "inhg") return `${(hpa * 0.02953).toFixed(2)} ${u.inhg}`;
  return `${Math.round(hpa)} ${u.hpa}`;
};

/**
 * Напрям вітру (метеорологічний — звідки дме): { short: "Пн-Зх", full: "Північно-західний", deg: 315 }.
 */
export const windDirection = (deg, lang = "uk") => {
  if (deg == null || !Number.isFinite(Number(deg))) return null;
  const d = ((Math.round(Number(deg)) % 360) + 360) % 360;
  const i = Math.round(d / 45) % 8;
  const t = getTexts(lang);
  return { short: t.dir[i], full: t.dirFull[i], deg: d };
};

/** Список з атрибута: "Київ; Львів" → ["Київ","Львів"] (не більше max). */
export const parseList = (value, max = MAX_CITIES) =>
  String(value || "")
    .split(/[;|\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, max);

const COORDS = /^(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)$/;

/**
 * Одне місце зі списку: "Київ" → { city }; "Хата @ 50.45, 30.52" або "50.45, 30.52" → { city, lat, lon }.
 * Точку з карти конструктора записуємо саме так: назва для підпису, координати для погоди.
 */
export const parsePlace = (s) => {
  const str = String(s || "").trim();
  const at = str.lastIndexOf("@");
  const label = at >= 0 ? str.slice(0, at).trim() : "";
  const m = (at >= 0 ? str.slice(at + 1) : str).trim().match(COORDS);
  if (m) {
    const lat = Number(m[1]);
    const lon = Number(m[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { city: label || `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon };
  }
  return { city: str };
};

/**
 * Смарт-поради: прості правила над прогнозом (без ШІ), у порядку важливості.
 * Повертає до `max` порад; якщо нічого особливого — «Гарного дня!».
 */
export const smartTips = (w, lang, max = 2) => {
  const t = getTexts(lang);
  const c = w.current;
  const today = w.days?.[0];
  const tomorrow = w.days?.[1];
  const out = [];
  const add = (s) => out.length < max && !out.includes(s) && out.push(s);

  if (c.code >= 95) add(t.tipThunder);
  // Перша година з імовірністю опадів ≥ 50% — підказка з часом
  const wet = (w.hours || []).slice(0, 12).find((h) => h.rain >= 50);
  if (wet?.time) add(t.tipRainAt.replace("{t}", wet.time.slice(11, 16)));
  else if (w.rainSoon >= 50) add(t.tipRain);
  if ((c.gust ?? 0) >= 15 || c.wind >= 12) add(t.tipWind);
  if (c.code >= 45 && c.code <= 48) add(t.tipFog);
  if ((c.code >= 71 && c.code <= 77) || c.code === 85 || c.code === 86) add(t.tipSnow);
  if (c.temp >= 30) add(t.tipHot);
  else if ((w.uv ?? 0) >= 6) add(t.tipUv);
  if ((c.feels ?? c.temp) <= -10) add(t.tipCold);
  else if (tomorrow && tomorrow.min <= 0 && c.temp > 2) add(t.tipFrost);
  if (today && tomorrow) {
    const diff = tomorrow.max - today.max;
    if (diff >= 6) add(t.tipWarmer.replace("{n}", Math.round(diff)));
    else if (diff <= -6) add(t.tipColder.replace("{n}", Math.round(-diff)));
  }
  if (!out.length) out.push(t.tipOk);
  return out;
};

/** Одна, найважливіша порада (зворотна сумісність). */
export const dayTip = (w, lang) => smartTips(w, lang, 1)[0];

// ───────── Дані ─────────
// За замовчуванням браузер відвідувача сам іде до Open-Meteo: ліміти рахуються на його IP
// (≈10 000 запитів на добу на кожного), а не на сервер Стихії. Кеш у пам'яті сторінки й
// у localStorage: прогноз — 15 хв, геокодинг міста — 30 днів.

const FORECAST_MS = 15 * 60 * 1000;
const GEO_MS = 30 * 24 * 60 * 60 * 1000;
const STORE_PREFIX = "stykhiia-widget:";
const memory = new Map(); // у межах сторінки: один запит на місто, навіть якщо віджетів кілька

const store = {
  get(key, maxAge) {
    try {
      const raw = globalThis.localStorage?.getItem(STORE_PREFIX + key);
      if (!raw) return null;
      const { at, value } = JSON.parse(raw);
      return Date.now() - at < maxAge ? value : null;
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      globalThis.localStorage?.setItem(STORE_PREFIX + key, JSON.stringify({ at: Date.now(), value }));
    } catch {
      /* приватний режим або переповнене сховище — працюємо без кешу */
    }
  },
};

const getJson = async (url, signal) => {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`open-meteo ${res.status}`);
  return res.json();
};

const geocode = async (city, lang, signal) => {
  const key = `geo:${lang}:${city.toLowerCase()}`;
  const hit = store.get(key, GEO_MS);
  if (hit) return hit;
  // Назву шукаємо мовою інформера; не знайшлося (напр. «Київ» німецькою) — українською й англійською
  let p = null;
  for (const l of [...new Set([lang, "uk", "en"])]) {
    const geo = await getJson(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=${encodeURIComponent(l)}`,
      signal,
    );
    p = geo.results?.[0];
    if (p) break;
  }
  if (!p) throw new Error("city not found");
  const place = { lat: p.latitude, lon: p.longitude, name: p.name };
  store.set(key, place);
  return place;
};

/** Перетворює відповідь Open-Meteo на формат інформера. */
export const toWidgetData = (d, { city, lat, lon }) => ({
  city: city || null,
  lat,
  lon,
  current: {
    temp: d.current.temperature_2m,
    feels: d.current.apparent_temperature,
    code: d.current.weather_code,
    cover: d.current.cloud_cover,
    isDay: d.current.is_day,
    wind: d.current.wind_speed_10m,
    windDir: d.current.wind_direction_10m,
    gust: d.current.wind_gusts_10m,
    humidity: d.current.relative_humidity_2m,
    pressure: d.current.pressure_msl, // гПа
    dew: d.current.dew_point_2m ?? null,
  },
  localTime: d.current.time, // місцевий час міста, ISO без пояса
  uv: d.daily.uv_index_max?.[0] ?? null,
  sunrise: d.daily.sunrise?.[0] ?? null,
  sunset: d.daily.sunset?.[0] ?? null,
  // Імовірність опадів на найближчі 12 год — для підказки «візьміть парасолю»
  rainSoon: Math.max(0, ...(d.hourly?.precipitation_probability || []).slice(0, 12)),
  // Погодинно на 24 год — для графіка й порад «парасоля знадобиться о 15:00»
  hours: (d.hourly?.time || []).map((time, i) => ({
    time,
    temp: d.hourly.temperature_2m?.[i] ?? null,
    rain: d.hourly.precipitation_probability?.[i] ?? null,
    code: d.hourly.weather_code?.[i] ?? null,
    cover: d.hourly.cloud_cover?.[i] ?? null,
    isDay: d.hourly.is_day?.[i] ?? 1,
    pressure: d.hourly.pressure_msl?.[i] ?? null,
    wind: d.hourly.wind_speed_10m?.[i] ?? null,
  })),
  days: d.daily.time.map((date, i) => ({
    date,
    code: d.daily.weather_code[i],
    max: d.daily.temperature_2m_max[i],
    min: d.daily.temperature_2m_min[i],
    rain: d.daily.precipitation_probability_max[i],
    precip: d.daily.precipitation_sum?.[i] ?? null,
  })),
});

const fromOpenMeteo = async ({ city, lat, lon, lang, signal }) => {
  let name = city || null;
  if (lat == null || lon == null) {
    if (!city) throw new Error("city or lat/lon required");
    ({ lat, lon, name } = await geocode(city, lang, signal));
  }
  // Округлення до ~1 км: сусідні точки ділять один кеш
  lat = Math.round(lat * 100) / 100;
  lon = Math.round(lon * 100) / 100;
  const key = `wx4:${lat},${lon}`; // wx4: + погодинні тиск і вітер, точка роси (для докладних порад і прикмет)
  const hit = store.get(key, FORECAST_MS);
  const raw =
    hit ||
    (await getJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        "&current=temperature_2m,apparent_temperature,weather_code,cloud_cover,is_day,wind_speed_10m,wind_direction_10m,wind_gusts_10m,relative_humidity_2m,pressure_msl,dew_point_2m" +
        "&hourly=temperature_2m,precipitation_probability,weather_code,cloud_cover,is_day,pressure_msl,wind_speed_10m&forecast_hours=24" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,uv_index_max,sunrise,sunset" +
        "&wind_speed_unit=ms&timezone=auto&forecast_days=8",
      signal,
    ));
  if (!hit) store.set(key, raw);
  return toWidgetData(raw, { city: name, lat, lon });
};

const fromProxy = async ({ city, lat, lon, lang, api, signal }) => {
  const q = new URLSearchParams({ lang });
  if (lat != null && lon != null) {
    q.set("lat", lat);
    q.set("lon", lon);
  } else if (city) q.set("city", city);
  else throw new Error("city or lat/lon required");
  const res = await fetch(`${api}?${q}`, { signal });
  if (!res.ok) throw new Error(`widget api ${res.status}`);
  return res.json();
};

/**
 * Дані для інформера. Без `api` — напряму з Open-Meteo з браузера відвідувача;
 * з `api` — через ваш власний проксі, який віддає той самий формат.
 * @param {{ city?: string, lat?: number, lon?: number, lang?: string, api?: string, signal?: AbortSignal }} opts
 */
export const fetchWeather = ({ city, lat, lon, lang = "uk", api, signal } = {}) => {
  const id = `${api || "om"}|${lang}|${lat ?? ""},${lon ?? ""}|${city ?? ""}`;
  let cached = memory.get(id);
  if (!cached || Date.now() - cached.at >= FORECAST_MS) {
    // Спільний запит без сигналу: якщо один віджет скасує свій, інші (і повторне завантаження) не зламаються
    const promise = (api ? fromProxy : fromOpenMeteo)({ city, lat, lon, lang, api });
    cached = { at: Date.now(), promise };
    memory.set(id, cached);
    promise.catch(() => memory.delete(id));
  }
  if (!signal) return cached.promise;
  return new Promise((resolve, reject) => {
    const abort = () => reject(new DOMException("Aborted", "AbortError"));
    if (signal.aborted) return abort();
    signal.addEventListener("abort", abort, { once: true });
    cached.promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
};
