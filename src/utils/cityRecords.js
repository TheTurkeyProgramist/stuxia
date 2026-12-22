// Міста-рекордсмени: хто був найспекотнішим, наймерзлішим, найдощовішим… за тиждень, місяць і рік.
// Тиждень і місяць рахуємо в браузері (прогнозний API Open-Meteo з past_days — один пакетний запит),
// а рік — заздалегідь скриптом scripts/build-city-records.mjs у public/records/<рік>.json,
// бо річний архів для ~100 міст у браузері кожного відвідувача з'їв би ліміт Open-Meteo.
//
// Файл імпортується і зі скрипта, і з тестів, тому тут нічого не тягнемо (ні i18n, ні React).

import { UA_NAMES, WORLD } from "../components/Weather/otherCitiesList.js";
import { UKRAINE_CITIES_40 } from "./citiesDatabase.js";

export const RECORD_VARS = [
  "temperature_2m_max",
  "temperature_2m_min",
  "precipitation_sum",
  "snowfall_sum",
  "cloud_cover_mean",
  "wind_gusts_10m_max",
];

// Середня хмарність доби нижче цього порога — ясний день (як в архіві погоди)
const CLEAR_BELOW = 30;
export const WEEK_DAYS = 7;
export const MONTH_DAYS = 30;
// Рік, що триває, показуємо лише після трьох повних місяців (з 1 квітня), до того — попередній
export const YEAR_SHOWN_FROM_MONTH = 3; // 0 — січень, 3 — квітень

export const recordsYear = (today = new Date()) =>
  today.getMonth() >= YEAR_SHOWN_FROM_MONTH ? today.getFullYear() : today.getFullYear() - 1;

// Усі міста рейтингу: ключі такі самі, як у блоці «Погода в інших населених пунктах»
export const recordCities = () => {
  const ua = UA_NAMES.map((name) => UKRAINE_CITIES_40.find((c) => c.name === name))
    .filter(Boolean)
    .map((c) => ({ key: `ua:${c.name}`, region: "ua", lat: c.lat, lon: c.lon, city: c }));
  const world = WORLD.map(([uk, en, lat, lon]) => ({ key: `w:${en}`, region: "world", lat, lon, uk, en }));
  return [...ua, ...world];
};

const num = (v) => typeof v === "number" && Number.isFinite(v);

// Денні ряди Open-Meteo (індекси from..to включно) → підсумок міста за період
export const summarizeDays = (daily, from = 0, to = (daily?.time?.length ?? 0) - 1) => {
  const time = daily?.time || [];
  let hot = null;
  let cold = null;
  let gust = null;
  let wet = 0;
  let snow = 0;
  let clear = 0;
  let cloudSum = 0;
  let cloudN = 0;
  let days = 0;
  for (let i = Math.max(0, from); i <= to && i < time.length; i += 1) {
    const day = time[i];
    const tMax = daily.temperature_2m_max?.[i];
    const tMin = daily.temperature_2m_min?.[i];
    const g = daily.wind_gusts_10m_max?.[i];
    const p = daily.precipitation_sum?.[i];
    const s = daily.snowfall_sum?.[i];
    const c = daily.cloud_cover_mean?.[i];
    if (!num(tMax) && !num(tMin)) continue; // день без даних (ще не дорахований)
    days += 1;
    if (num(tMax) && (!hot || tMax > hot[0])) hot = [tMax, day];
    if (num(tMin) && (!cold || tMin < cold[0])) cold = [tMin, day];
    if (num(g) && (!gust || g > gust[0])) gust = [g, day];
    if (num(p)) wet += p;
    if (num(s)) snow += s;
    if (num(c)) {
      cloudSum += c;
      cloudN += 1;
      if (c < CLEAR_BELOW) clear += 1;
    }
  }
  if (!days) return null;
  const round1 = (v) => Math.round(v * 10) / 10;
  return {
    days,
    from: time[Math.max(0, from)],
    to: time[Math.min(to, time.length - 1)],
    hot: hot && [round1(hot[0]), hot[1]],
    cold: cold && [round1(cold[0]), cold[1]],
    gust: gust && [round1(gust[0]), gust[1]],
    wet: round1(wet),
    snow: round1(snow),
    clear,
    cloud: cloudN ? Math.round(cloudSum / cloudN) : null,
  };
};

// Прогнозний ряд (past_days + сьогодні) → тиждень і місяць. Сьогоднішній день ще не скінчився — його не беремо
export const recentPeriods = (daily) => {
  const last = (daily?.time?.length ?? 0) - 2;
  if (last < 0) return null;
  return {
    week: summarizeDays(daily, last - WEEK_DAYS + 1, last),
    month: summarizeDays(daily, last - MONTH_DAYS + 1, last),
  };
};

export const buildRecentUrl = (cities) =>
  "https://api.open-meteo.com/v1/forecast" +
  `?latitude=${cities.map((c) => c.lat).join(",")}` +
  `&longitude=${cities.map((c) => c.lon).join(",")}` +
  `&daily=${RECORD_VARS.join(",")}&past_days=${MONTH_DAYS}&forecast_days=1` +
  "&wind_speed_unit=ms&timezone=auto";

// Номінації: як дістати значення з підсумку і в який бік воно «краще».
// skipZero — не показувати номінацію, якщо навіть у лідера нуль (сніг улітку, дощ у посуху)
export const NOMINATIONS = [
  { key: "hottest", value: (s) => s.hot?.[0], day: (s) => s.hot?.[1], dir: -1, unit: "deg" },
  { key: "coldest", value: (s) => s.cold?.[0], day: (s) => s.cold?.[1], dir: 1, unit: "deg" },
  { key: "wettest", value: (s) => s.wet, dir: -1, unit: "mm", skipZero: true },
  { key: "snowiest", value: (s) => s.snow, dir: -1, unit: "cm", skipZero: true },
  // ясних днів порівну — вище той, де в середньому менше хмар
  { key: "sunniest", value: (s) => s.clear, tie: (s) => s.cloud ?? 100, dir: -1, unit: "days", skipZero: true },
  { key: "windiest", value: (s) => s.gust?.[0], day: (s) => s.gust?.[1], dir: -1, unit: "ms" },
];

// summaries: { [key]: підсумок } → [{ key, value, day }] від рекордсмена донизу
export const rankNomination = (summaries, nomination, keys, limit = 5) => {
  const rows = keys
    .map((key) => {
      const s = summaries?.[key];
      const value = s ? nomination.value(s) : undefined;
      return num(value) ? { key, value, day: nomination.day?.(s) ?? null, tie: nomination.tie?.(s) ?? 0 } : null;
    })
    .filter(Boolean)
    .sort((a, b) => nomination.dir * (a.value - b.value) || a.tie - b.tie);
  if (!rows.length || (nomination.skipZero && rows[0].value <= 0)) return [];
  return rows.slice(0, limit).map(({ key, value, day }) => ({ key, value, day }));
};
