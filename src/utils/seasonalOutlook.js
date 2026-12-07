// Сезонний огляд на 3 місяці (цей і 2 наступні): ECMWF SEAS5 через безкоштовне Seasonal API
// Open-Meteo. Дає середні за місяць і відхилення від кліматичної норми — це тенденція сезону,
// а не погода на конкретні дні.

const CACHE_PREFIX = "stuxia.seas5.v1:";
const TTL_MS = 12 * 60 * 60 * 1000; // SEAS5 оновлюється раз на місяць — пів доби з запасом

const VARS = [
  "temperature_2m_mean",
  "temperature_2m_anomaly",
  "precipitation_mean",
  "precipitation_anomaly",
  "snowfall_mean",
  "snow_depth_mean",
];

export const buildSeasonalUrl = (lat, lon) =>
  `https://seasonal-api.open-meteo.com/v1/seasonal?latitude=${lat}&longitude=${lon}` +
  `&models=ecmwf_seas5&monthly=${VARS.join(",")}&timezone=auto`;

const num = (v) => (Number.isFinite(v) ? v : null);

/** Відповідь API → [{ month: "YYYY-MM-01", tMean, tAnom, precip, precipPct, snow, snowDepth }]. */
export const parseSeas5 = (json) => {
  const m = json?.monthly;
  if (!m || !Array.isArray(m.time)) return [];
  return m.time
    .map((month, i) => {
      const precip = num(m.precipitation_mean?.[i]);
      const pAnom = num(m.precipitation_anomaly?.[i]);
      const normal = precip !== null && pAnom !== null ? precip - pAnom : null;
      return {
        month,
        tMean: num(m.temperature_2m_mean?.[i]),
        tAnom: num(m.temperature_2m_anomaly?.[i]),
        precip,
        // Відхилення опадів у % від норми (норма = прогноз − аномалія)
        precipPct: normal && normal > 1 ? Math.round((pAnom / normal) * 100) : null,
        snow: num(m.snowfall_mean?.[i]), // см за місяць
        snowDepth: num(m.snow_depth_mean?.[i]), // м, середня висота покриву
      };
    })
    .filter((x) => x.tMean !== null);
};

/** Три місяці від поточного місяця міста (todayIso — "YYYY-MM-DD"). */
export const pickOutlookMonths = (months, todayIso, count = 3) => {
  const first = `${String(todayIso).slice(0, 7)}-01`;
  return months.filter((x) => x.month >= first).slice(0, count);
};

/** Пора року за місяцем і півкулею: winter | spring | summer | autumn. */
export const seasonOf = (monthIndex, lat) => {
  const north = ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"];
  const flip = { winter: "summer", summer: "winter", spring: "autumn", autumn: "spring" };
  const s = north[monthIndex];
  return lat < 0 ? flip[s] : s;
};

// Пороги «близько норми»: ±0.5° для температури, ±10 % для опадів
export const tempTrend = (a) => (a === null ? null : a >= 0.5 ? "warmer" : a <= -0.5 ? "colder" : "normal");
export const precipTrend = (p) => (p === null ? null : p >= 10 ? "more" : p <= -10 ? "less" : "normal");

/** Сніг: стійкий покрив (≥5 см у середньому), нестійкий (сніг падає, але не лежить) або нема. */
export const snowTrend = ({ snow, snowDepth, tMean }) => {
  if (snow === null || snow < 2) return null;
  if (snowDepth !== null && snowDepth >= 0.05) return "cover";
  return tMean !== null && tMean <= 3 ? "unstable" : null;
};

const avg = (arr) => {
  const v = arr.filter((x) => x !== null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

/** Підсумок за 3 місяці: середня аномалія t° і сумарне відхилення опадів у %. */
export const summarizeOutlook = (months) => {
  const tAnom = avg(months.map((x) => x.tAnom));
  const withP = months.filter((x) => x.precip !== null && x.precipPct !== null);
  const sumNow = withP.reduce((a, x) => a + x.precip, 0);
  const sumNormal = withP.reduce((a, x) => a + x.precip / (1 + x.precipPct / 100), 0);
  const precipPct = sumNormal > 1 ? Math.round(((sumNow - sumNormal) / sumNormal) * 100) : null;
  return { tAnom, precipPct };
};

const cacheKey = (lat, lon) => `${CACHE_PREFIX}${Number(lat).toFixed(1)},${Number(lon).toFixed(1)}`;

/** Місячні дані SEAS5 для точки (кеш 12 год у localStorage). */
export const fetchSeasonalOutlook = async (lat, lon, signal) => {
  const key = cacheKey(lat, lon);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Date.now() - parsed.at < TTL_MS && Array.isArray(parsed.months)) return parsed.months;
    }
  } catch {
    /* без кешу */
  }
  const res = await fetch(buildSeasonalUrl(lat, lon), { signal });
  if (!res.ok) throw new Error(`SEAS5 HTTP ${res.status}`);
  const months = parseSeas5(await res.json());
  try {
    localStorage.setItem(key, JSON.stringify({ at: Date.now(), months }));
  } catch {
    /* сховище повне або приватний режим */
  }
  return months;
};
