// «Сільський щит від погоди»: за прогнозом пропонуємо одну безпечну дію.
// Чисті функції без i18n. Журнал дій — лише в localStorage пристрою (без фото й координат).

import { localNowKey } from "./dailyTips";

const num = (v, d = null) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : d);
const LOG_KEY = "ecoQuestLog";

/** Чи вегетаційний сезон: місяць із nowKey (YYYY-MM-DDTHH), півкуля за широтою. */
const isGrowingSeason = (nowKey, lat) => {
  let m = Number(String(nowKey).slice(5, 7));
  if (!(m >= 1 && m <= 12)) return true;
  if (lat !== null && lat !== undefined && lat !== "" && Number(lat) < 0) m = ((m + 5) % 12) + 1;
  return m >= 3 && m <= 10;
};

/** Квест на найближчі ~36 год. Пріоритет: заморозок → спека → злива → посуха. */
export const pickEcoQuest = (hourly, nowKey, lat = null) => {
  if (!Array.isArray(hourly) || !nowKey) return null;
  const from = hourly.findIndex((h) => String(h.fullTime).slice(0, 13) >= nowKey);
  if (from === -1) return null;
  const win = hourly.slice(from, from + 36);
  if (win.length < 12) return null;

  const temps = win.map((h) => num(h.tempNum, num(h.temp))).filter((t) => t !== null);
  if (!temps.length) return null;
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  const rain36 = win.reduce((s, h) => s + num(h.precipitation, 0), 0);
  const rain24 = win.slice(0, 24).reduce((s, h) => s + num(h.precipitation, 0), 0);

  // Заморозок у «вегетаційну» погоду: вдень тепло, вночі ≤ 0 — саджанці й цвіт під загрозою
  // Лише у вегетаційний сезон (берез.–жовт.; на півдні Землі зсув на пів року): узимку накривати нічого
  if (min <= 0 && max >= 5 && isGrowingSeason(nowKey, lat)) return { id: "frost", value: Math.round(min) };
  if (max >= 30) return { id: "heat", value: Math.round(max) };
  if (rain24 >= 10) return { id: "rain", value: Math.round(rain24) };
  // Посуха: тепло й майже без опадів у вікні
  if (max >= 24 && rain36 < 1) return { id: "dry", value: Math.round(max) };
  return null;
};

const readLog = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(LOG_KEY) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
};

export const ecoDayKey = (nowKey) => String(nowKey).slice(0, 10);
export const isEcoDone = (id, nowKey) => !!readLog()[`${ecoDayKey(nowKey)}:${id}`];
export const ecoTotal = () => Object.keys(readLog()).length;

/** Позначити/зняти дію за сьогодні. Повертає нову кількість виконаних дій. */
export const toggleEcoDone = (id, nowKey) => {
  const log = readLog();
  const k = `${ecoDayKey(nowKey)}:${id}`;
  if (log[k]) delete log[k];
  else log[k] = 1;
  try {
    localStorage.setItem(LOG_KEY, JSON.stringify(log));
  } catch {
    /* сховище недоступне — просто не зберігаємо */
  }
  return Object.keys(log).length;
};

// «Пляшковий дощомір»: ручні спостереження (мм опадів і мінімальна температура). Лише на пристрої.
const RAIN_KEY = "ecoRainLog";
export const readRainLog = () => {
  try {
    const a = JSON.parse(localStorage.getItem(RAIN_KEY) || "[]");
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
};
export const addRainEntry = (nowKey, mm, tmin) => {
  const m = Number(mm);
  if (!Number.isFinite(m) || m < 0 || m > 500) return readRainLog();
  const t = tmin === "" || tmin === null ? null : Number(tmin);
  const log = [{ d: ecoDayKey(nowKey), mm: Math.round(m * 10) / 10, tmin: Number.isFinite(t) && t >= -60 && t <= 60 ? t : null }, ...readRainLog()].slice(0, 60);
  try {
    localStorage.setItem(RAIN_KEY, JSON.stringify(log));
  } catch {
    /* ignore */
  }
  return log;
};

export const ECO_IDS = ["frost", "heat", "rain", "dry"];

/** Скільки дій кожного типу відмічено на цьому пристрої (за весь час). */
export const ecoCounts = () => {
  const c = { frost: 0, heat: 0, rain: 0, dry: 0 };
  for (const k of Object.keys(readLog())) {
    const id = k.split(":")[1];
    if (id in c) c[id] += 1;
  }
  return { ...c, total: c.frost + c.heat + c.rain + c.dry };
};

/** Місцева дата пристрою як ключ «сьогодні» (YYYY-MM-DDTHH). */
export const deviceNowKey = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 13);

const forecastCache = new Map();
/** Квест для міста за прогнозом Open-Meteo (безкоштовно, кеш 30 хв). Повертає {id,value}|null. */
export async function fetchEcoQuest(lat, lon, signal) {
  const key = `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
  const hit = forecastCache.get(key);
  if (hit && Date.now() - hit.at < 30 * 60 * 1000) return hit.quest;
  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,precipitation&forecast_days=3&timezone=auto`,
    { signal },
  );
  if (!res.ok) throw new Error(`forecast ${res.status}`);
  const j = await res.json();
  const hourly = (j.hourly?.time || []).map((tm, i) => ({ fullTime: tm, tempNum: j.hourly.temperature_2m[i], precipitation: j.hourly.precipitation[i] }));
  const quest = pickEcoQuest(hourly, localNowKey(j.utc_offset_seconds), Number(lat));
  forecastCache.set(key, { at: Date.now(), quest });
  return quest;
}
