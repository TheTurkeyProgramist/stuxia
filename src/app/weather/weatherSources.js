import localforage from "localforage";
import { FULL_REFRESH_MS } from "../../utils/weatherRefresh.js";
import { fetchServerSeasonal } from "../../utils/serverWeather.js";
import axios from "axios";
import { buildConsensusUrl } from "../../utils/weatherConsensus";

// Вартість однієї картки в квоті Open-Meteo (виміряно заголовком X-RateLimit-Cost, 17.11.2026):
//   основний прогноз 3,64 + консенсус 4 моделей 3,2 + сезонний 1,51 = 8,35 «виклику» при першому
//   відкритті (до 21.11.2026 було 7 моделей: консенсус 5,6, разом 10,75); далі — повне
//   оновлення (6,84; було 9,24) раз на ~3 год і легке «зараз» (1,0) щогодини,
//   і лише для карток, які видно (див. utils/weatherRefresh.js). Геокодер у ліміт не рахується.
// Ліміт рахується на IP відвідувача: 600/хв, 5 000/год, 10 000/добу.
export const WEATHER_CACHE_TTL_MS = 10 * 60 * 1000;
// Консенсус — найдорожчий запит до Open-Meteo (3,2 «виклику»: 32 ряди), а моделі оновлюються
// раз на 3–6 год, тож живе стільки ж, скільки повне оновлення картки (2:55): на ньому
// повне оновлення бере свіжі моделі, а легке «зараз» між ними — змішує з цим кешем.
const CONSENSUS_CACHE_TTL_MS = FULL_REFRESH_MS;
export const consensusCacheKey = (lat, lon) =>
  `om_consensus_v1_${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;

// Для легкого оновлення: лише кеш, без мережі (до 6 год — ще краще за чистий best_match)
export const readCachedConsensus = async (lat, lon) => {
  try {
    const cached = await localforage.getItem(consensusCacheKey(lat, lon));
    return cached?.data && Date.now() - cached.time < 2 * FULL_REFRESH_MS ? cached.data : null;
  } catch {
    return null;
  }
};

// Прогнози 4 незалежних моделей для звірки (див. utils/weatherConsensus.js).
// Не вдалося — повертаємо null, і картка лишається на best_match.
export const fetchWeatherConsensus = async (lat, lon) => {
  const cacheKey = consensusCacheKey(lat, lon);
  try {
    const cached = await localforage.getItem(cacheKey);
    if (cached?.data && Date.now() - cached.time < CONSENSUS_CACHE_TTL_MS) {
      return cached.data;
    }
  } catch {
    // кеш недоступний — просто йдемо в мережу
  }
  try {
    const res = await axios.get(buildConsensusUrl(lat, lon), { timeout: 15000 });
    if (!res.data?.hourly?.time?.length) return null;
    localforage.setItem(cacheKey, { time: Date.now(), data: res.data }).catch(() => {});
    return res.data;
  } catch (error) {
    console.warn("Консенсус моделей недоступний, лишаємо best_match:", error?.message);
    return null;
  }
};
// Сезонні моделі оновлюються раз на добу, тож тримаємо запит 12 год на пару координат.
// Квоту Open-Meteo він майже не їсть: виміряно X-RateLimit-Cost = 1,51 «виклику»
// (для seasonal-api Open-Meteo ділить кількість змінних на 120). Найдорожчий — консенсус (3,2).
const SEASONAL_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
export const fetchSeasonalCached = async (lat, lon, url, serverSlug = null) => {
  // Дата в ключі: запит починається «з сьогодні», вчорашній кеш після півночі не годиться
  const today = new Date().toISOString().split("T")[0];
  const cacheKey = `om_seasonal_v1_${today}_${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
  try {
    const cached = await localforage.getItem(cacheKey);
    if (cached?.data && Date.now() - cached.time < SEASONAL_CACHE_TTL_MS) {
      return cached.data;
    }
  } catch {
    // кеш недоступний — просто йдемо в мережу
  }
  // Серверне місто — з нашого сервера (ліміт відвідувача не витрачається); не вдалося — напряму
  const fromServer = serverSlug ? await fetchServerSeasonal(serverSlug) : null;
  const data = fromServer || (await axios.get(url, { timeout: 8000 })).data;
  if (data?.daily?.time?.length) {
    localforage.setItem(cacheKey, { time: Date.now(), data }).catch(() => {});
  }
  return data;
};
