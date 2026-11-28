// Дрібний кеш прогнозу точки: повернулись на те саме місто протягом кількох хвилин — запит не повторюємо.
export const CACHE_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 40;
const cache = new Map(); // адреса → { time, data }

export const fetchForecastJson = async (url, signal, now = Date.now()) => {
  const hit = cache.get(url);
  if (hit && now - hit.time < CACHE_MS) return hit.data;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(String(res.status));
  const data = await res.json();
  cache.delete(url);
  cache.set(url, { time: now, data });
  // Найдавніші записи прибираємо, щоб пам'ять не росла
  while (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value);
  return data;
};
