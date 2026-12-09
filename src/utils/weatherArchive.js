// Архів погоди: помісячні підсумки за останні ~14 місяців.
// Джерело — безкоштовний архів Open-Meteo (реаналіз ERA5), ключ не потрібен.
// Один запит на місто; результат кешуємо в localStorage, бо архів за минулі місяці не змінюється.
//
// Файл імпортується і з тестів, тому тут нічого не тягнемо (ні i18n, ні React).

export const ARCHIVE_MONTHS = 14;
// Дані ERA5 з'являються із запізненням у кілька діб — останні дні просимо не завжди.
const ARCHIVE_LAG_DAYS = 3;
// Минулі місяці не змінюються, а запит за 14 місяців дорогий для ліміту Open-Meteo — тримаємо 3 доби
const CACHE_TTL_MS = 3 * 24 * 60 * 60 * 1000;
const CACHE_PREFIX = "weather_archive_v5_";

const DAILY_VARS = [
  "temperature_2m_max",
  "temperature_2m_min",
  "precipitation_sum",
  "rain_sum",
  "cloud_cover_mean",
  "wind_speed_10m_mean",
  "relative_humidity_2m_mean",
  "pressure_msl_mean",
  "shortwave_radiation_sum",
  "snowfall_sum",
  "wind_gusts_10m_max",
];

// Небо за середньою хмарністю доби, %: до CLEAR — ясний день, від OVERCAST — похмурий
const CLEAR_BELOW = 30;
const OVERCAST_FROM = 70;
// Менше 1 мм за добу — день без опадів (як і wetDays)
const WET_FROM_MM = 1;

const skyDaysOf = (clouds) =>
  clouds.length
    ? {
        clear: clouds.filter((v) => v < CLEAR_BELOW).length,
        partly: clouds.filter((v) => v >= CLEAR_BELOW && v < OVERCAST_FROM).length,
        overcast: clouds.filter((v) => v >= OVERCAST_FROM).length,
      }
    : null;

// День за видом опадів: лише дощ, лише сніг, змішані (і те, і те) або без опадів
const precipDaysOf = (daily, idx) => {
  const res = { rain: 0, snow: 0, mixed: 0, dry: 0 };
  let known = 0;
  idx.forEach((i) => {
    const total = daily.precipitation_sum?.[i];
    if (!Number.isFinite(total)) return;
    known += 1;
    const snow = daily.snowfall_sum?.[i] || 0; // см свіжого снігу
    const rain = daily.rain_sum?.[i] || 0;
    if (total < WET_FROM_MM) res.dry += 1;
    else if (snow > 0 && rain >= 0.1) res.mixed += 1;
    else if (snow > 0) res.snow += 1;
    else res.rain += 1;
  });
  return known ? res : null;
};

const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// Межі запиту: перше число місяця (ARCHIVE_MONTHS-1) тому … сьогодні мінус кілька діб
export const archiveRange = (today = new Date()) => {
  const start = new Date(today.getFullYear(), today.getMonth() - (ARCHIVE_MONTHS - 1), 1);
  const end = new Date(today);
  end.setDate(end.getDate() - ARCHIVE_LAG_DAYS);
  // Початок місяця може випасти пізніше за «кінець з відступом» — тоді береться попередній місяць
  if (end < start) start.setMonth(start.getMonth() - 1);
  return { start: ymd(start), end: ymd(end) };
};

export const buildArchiveUrl = (lat, lon, today = new Date()) => {
  const { start, end } = archiveRange(today);
  return (
    `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}` +
    `&start_date=${start}&end_date=${end}&daily=${DAILY_VARS.join(",")}` +
    "&wind_speed_unit=ms&timezone=auto"
  );
};

// УФ-індекс в архіві ERA5 порожній, тож оцінюємо його із сонячної радіації за добу (МДж/м²):
// пікова потужність ≈ добова сума × π / (2 × тривалість дня) (синусоїда за день),
// а УФ-індекс ≈ 0,0105 × піковий потік (Вт/м²). Це груба оцінка (без урахування озону та висоти Сонця).
export const dayLengthSeconds = (lat, isoDay) => {
  const [y, m, d] = isoDay.split("-").map(Number);
  const n = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86400000);
  const decl = ((23.44 * Math.PI) / 180) * Math.sin((2 * Math.PI * (284 + n)) / 365);
  const phi = (lat * Math.PI) / 180;
  const cosH = -Math.tan(phi) * Math.tan(decl);
  if (cosH >= 1) return 0; // полярна ніч
  if (cosH <= -1) return 86400; // полярний день
  return (2 * Math.acos(cosH) * 86400) / (2 * Math.PI);
};

export const estimateUvMax = (radiationMj, lat, isoDay) => {
  if (!Number.isFinite(radiationMj) || !Number.isFinite(lat)) return null;
  const len = dayLengthSeconds(lat, isoDay);
  if (len <= 0) return 0;
  const peak = ((radiationMj * 1e6) / len) * (Math.PI / 2);
  return Math.max(0, Math.min(16, 0.0105 * peak));
};

const mean = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
const sum = (arr) => arr.reduce((a, b) => a + b, 0);
const nums = (arr) => arr.filter((v) => typeof v === "number" && Number.isFinite(v));

// Денний ряд Open-Meteo → масив місяців (від старого до нового)
export const aggregateMonths = (daily, lat = null) => {
  const time = daily?.time || [];
  const byMonth = new Map();
  time.forEach((day, i) => {
    const key = day.slice(0, 7);
    if (!byMonth.has(key)) byMonth.set(key, []);
    byMonth.get(key).push(i);
  });
  const pick = (name, idx) => nums(idx.map((i) => daily[name]?.[i]));

  return [...byMonth.entries()].map(([key, idx]) => {
    const [year, month] = key.split("-").map(Number);
    const precip = pick("precipitation_sum", idx);
    const rain = pick("rain_sum", idx);
    const precipTotal = precip.length ? sum(precip) : null;
    // Різниця між усіма опадами та дощем — це сніг (у водному еквіваленті) і змішані опади
    const rainTotal = rain.length ? Math.min(sum(rain), precipTotal ?? Infinity) : null;
    const dayMax = pick("temperature_2m_max", idx);
    const dayMin = pick("temperature_2m_min", idx);
    // День, на який припав максимум/мінімум місяця (для «рекордів»)
    const extremeDay = (name, better) => {
      let best = null;
      idx.forEach((i) => {
        const v = daily[name]?.[i];
        if (typeof v === "number" && Number.isFinite(v) && (best === null || better(v, best.v))) best = { v, day: time[i] };
      });
      return best?.day ?? null;
    };
    const gusts = pick("wind_gusts_10m_max", idx);
    const snowfall = pick("snowfall_sum", idx);
    return {
      key,
      year,
      month, // 1–12
      days: idx.length,
      tMax: mean(dayMax),
      tMin: mean(dayMin),
      tAbsMax: dayMax.length ? Math.max(...dayMax) : null,
      tAbsMin: dayMin.length ? Math.min(...dayMin) : null,
      tAbsMaxDay: extremeDay("temperature_2m_max", (a, b) => a > b),
      tAbsMinDay: extremeDay("temperature_2m_min", (a, b) => a < b),
      cloud: mean(pick("cloud_cover_mean", idx)),
      precip: precipTotal,
      rain: rainTotal,
      snow: precipTotal !== null && rainTotal !== null ? Math.max(0, precipTotal - rainTotal) : null,
      wetDays: precip.filter((v) => v >= WET_FROM_MM).length,
      skyDays: skyDaysOf(pick("cloud_cover_mean", idx)),
      precipDays: precipDaysOf(daily, idx),
      gust: gusts.length ? Math.max(...gusts) : null,
      freshSnow: snowfall.length ? sum(snowfall) : null,
      wind: mean(pick("wind_speed_10m_mean", idx)),
      humidity: mean(pick("relative_humidity_2m_mean", idx)),
      pressure: mean(pick("pressure_msl_mean", idx)),
      uv: (() => {
        const est = nums(idx.map((i) => estimateUvMax(daily.shortwave_radiation_sum?.[i], lat, time[i])));
        return est.length ? mean(est) : null;
      })(),
    };
  });
};

// Рекорди за весь архів: найспекотніший і найхолодніший день, найдощовіший повний місяць.
// Місяць, що ще триває (або неповний через запізнення ERA5), в «найдощовіший» не береться.
export const getArchiveRecords = (months) => {
  if (!Array.isArray(months) || !months.length) return null;
  let hottest = null;
  let coldest = null;
  let wettest = null;
  months.forEach((m) => {
    if (m.tAbsMax != null && m.tAbsMaxDay && (!hottest || m.tAbsMax > hottest.value)) hottest = { value: m.tAbsMax, day: m.tAbsMaxDay };
    if (m.tAbsMin != null && m.tAbsMinDay && (!coldest || m.tAbsMin < coldest.value)) coldest = { value: m.tAbsMin, day: m.tAbsMinDay };
    const full = m.days >= new Date(m.year, m.month, 0).getDate();
    // менше пів міліметра за місяць показувалось би як «0 мм» — тоді плитки немає
    if (full && m.precip != null && m.precip >= 0.5 && (!wettest || m.precip > wettest.value)) wettest = { value: m.precip, year: m.year, month: m.month };
  });
  return hottest || coldest || wettest ? { hottest, coldest, wettest } : null;
};

const cacheKey = (lat, lon) => `${CACHE_PREFIX}${Number(lat).toFixed(2)}_${Number(lon).toFixed(2)}`;

const readCache = (lat, lon, now) => {
  try {
    const raw = JSON.parse(localStorage.getItem(cacheKey(lat, lon)) || "null");
    if (raw && now - raw.at < CACHE_TTL_MS && Array.isArray(raw.months)) return raw.months;
  } catch {
    /* сховище недоступне — просто йдемо в мережу */
  }
  return null;
};

const writeCache = (lat, lon, months, now) => {
  try {
    localStorage.setItem(cacheKey(lat, lon), JSON.stringify({ at: now, months }));
  } catch {
    /* переповнене сховище — не критично */
  }
};

export const fetchArchiveMonths = async (lat, lon, { signal, now = Date.now() } = {}) => {
  const cached = readCache(lat, lon, now);
  if (cached) return cached;
  const res = await fetch(buildArchiveUrl(lat, lon, new Date(now)), { signal });
  if (!res.ok) throw new Error(`archive ${res.status}`);
  const json = await res.json();
  const months = aggregateMonths(json.daily, Number(lat));
  if (!months.length) throw new Error("archive empty");
  writeCache(lat, lon, months, now);
  return months;
};
