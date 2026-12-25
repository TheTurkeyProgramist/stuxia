// Астрокалендар: повні, молодики, супермісяці, затемнення й ретроградний Меркурій на рік уперед.
// Усе рахується на пристрої (astronomy-engine), мережа не потрібна. Модуль важкий — вантажити ліниво.
import {
  Body,
  Ecliptic,
  Equator,
  GeoVector,
  Horizon,
  NextLunarApsis,
  NextGlobalSolarEclipse,
  NextLunarEclipse,
  Observer,
  SearchGlobalSolarEclipse,
  SearchLocalSolarEclipse,
  SearchLunarApsis,
  SearchLunarEclipse,
  SearchMoonPhase,
  SearchRiseSet,
  Seasons,
} from "astronomy-engine";
import { dateFormat } from "./intlCache.js";

const DAY = 86400000;
const MIN = 60000;

// Народні назви повень (північноамериканська традиція) за місяцями, січень — перший
export const MOON_NAMES = ["wolf", "snow", "worm", "pink", "flower", "strawberry", "buck", "sturgeon", "corn", "hunter", "beaver", "cold"];

/** Рік і місяць (0–11) моменту в часовому поясі міста. */
const localMonth = (date, timeZone) => {
  const p = dateFormat("en-US", { timeZone, year: "numeric", month: "numeric" }).formatToParts(date);
  const get = (type) => Number(p.find((x) => x.type === type).value);
  return { year: get("year"), month: get("month") - 1 };
};

// Рівнодення рахуються довго, а років у списку лише кілька
const seasonsCache = new Map();
const seasonsOf = (year) => {
  if (!seasonsCache.has(year)) seasonsCache.set(year, Seasons(year));
  return seasonsCache.get(year);
};

/** Назва повні. У південній півкулі пори року навпаки, тож назви зсунуті на пів року. */
export const fullMoonName = (date, lat, timeZone) => {
  const { year, month } = localMonth(date, timeZone);
  // Блакитний — друга повня за один календарний місяць
  const prev = SearchMoonPhase(180, new Date(date.getTime() - 32 * DAY), 10)?.date;
  if (prev) {
    const p = localMonth(prev, timeZone);
    if (p.year === year && p.month === month) return "blue";
  }
  // Місяць урожаю — повня, найближча до осіннього рівнодення
  const seasons = seasonsOf(year);
  const equinox = (lat < 0 ? seasons.mar_equinox : seasons.sep_equinox).date;
  if (Math.abs(date - equinox) < 14.77 * DAY) return "harvest";
  return MOON_NAMES[lat < 0 ? (month + 6) % 12 : month];
};

/** Супермісяць: повня в межах 90 % найближчого до Землі положення на цьому витку (означення Р. Нолла). */
const superMoonInfo = (moonTime, distanceKm) => {
  let apsis = SearchLunarApsis(new Date(moonTime.getTime() - 16 * DAY));
  let perigee = null;
  let apogee = null;
  for (let i = 0; i < 4; i++) {
    const gap = Math.abs(apsis.time.date - moonTime);
    if (apsis.kind === 0 && (!perigee || gap < Math.abs(perigee.time.date - moonTime))) perigee = apsis;
    if (apsis.kind === 1 && (!apogee || gap < Math.abs(apogee.time.date - moonTime))) apogee = apsis;
    apsis = NextLunarApsis(apsis);
  }
  return (apogee.dist_km - distanceKm) / (apogee.dist_km - perigee.dist_km) >= 0.9;
};

const AU_KM = 149597870.7;
const moonDistanceKm = (date) => GeoVector(Body.Moon, date, false).Length() * AU_KM;

const moonAltitude = (date, observer) => {
  const eq = Equator(Body.Moon, date, observer, true, true);
  return Horizon(date, observer, eq.ra, eq.dec, "normal").altitude;
};

const phases = (from, to, observer, lat, timeZone, withRise = true) => {
  const out = [];
  for (const [kind, lon] of [["new", 0], ["full", 180]]) {
    let t = SearchMoonPhase(lon, from, 40);
    while (t && t.date < to) {
      const date = t.date;
      if (kind === "new") {
        out.push({ kind, date });
      } else {
        const km = moonDistanceKm(date);
        // Схід, найближчий до миті повні: саме тоді Місяць низько над обрієм і жовтуватий
        const rises = (withRise ? [-1, 0] : [])
          .map((d) => SearchRiseSet(Body.Moon, observer, 1, new Date(date.getTime() + d * DAY), 1.1)?.date)
          .filter(Boolean)
          .sort((a, b) => Math.abs(a - date) - Math.abs(b - date));
        out.push({
          kind,
          date,
          name: fullMoonName(date, lat, timeZone),
          isSuper: superMoonInfo(date, km),
          distanceKm: Math.round(km),
          rise: rises[0] || null,
        });
      }
      t = SearchMoonPhase(lon, new Date(date.getTime() + 20 * DAY), 20);
    }
  }
  return out;
};

const solarEclipses = (from, to, observer) => {
  const out = [];
  for (let e = SearchGlobalSolarEclipse(from); e.peak.date < to; e = NextGlobalSolarEclipse(e.peak)) {
    const local = SearchLocalSolarEclipse(new Date(e.peak.date.getTime() - DAY), observer);
    const seen =
      Math.abs(local.peak.time.date - e.peak.date) < DAY / 2 &&
      [local.partial_begin, local.peak, local.partial_end].some((p) => p.altitude > 0);
    let start = null;
    let end = null;
    let date = e.peak.date;
    if (seen) {
      start = local.partial_begin.time.date;
      end = local.partial_end.time.date;
      // Затемнення на сході чи заході: показуємо лише ту частину, коли Сонце над обрієм
      if (local.partial_begin.altitude <= 0) start = SearchRiseSet(Body.Sun, observer, 1, start, 1)?.date || start;
      if (local.partial_end.altitude <= 0) end = SearchRiseSet(Body.Sun, observer, -1, start, 1)?.date || end;
      date = new Date(Math.min(Math.max(local.peak.time.date, start), end));
    }
    out.push({
      kind: "solar",
      type: e.kind,
      visible: seen,
      date,
      start,
      end,
      // Частка закритого диска — лише коли сам максимум видно над обрієм
      localType: seen ? local.kind : null,
      obscuration: seen && local.peak.altitude > 0 ? local.obscuration : null,
    });
  }
  return out;
};

const lunarEclipses = (from, to, observer) => {
  const out = [];
  for (let e = SearchLunarEclipse(from); e.peak.date < to; e = NextLunarEclipse(e.peak)) {
    const half = (e.kind === "penumbral" ? e.sd_penum : e.sd_partial) * MIN;
    const peak = e.peak.date;
    let start = new Date(peak.getTime() - half);
    let end = new Date(peak.getTime() + half);
    const [atStart, atPeak, atEnd] = [start, peak, end].map((d) => moonAltitude(d, observer));
    const visible = Math.max(atStart, atPeak, atEnd) > 0;
    // Місяць сходить чи заходить під час затемнення — лишаємо тільки видиму частину
    if (visible && atStart <= 0) start = SearchRiseSet(Body.Moon, observer, 1, start, 1)?.date || start;
    if (visible && atEnd <= 0) end = SearchRiseSet(Body.Moon, observer, -1, start, 1)?.date || end;
    out.push({
      kind: "lunar",
      type: e.kind,
      visible,
      date: peak,
      start,
      end,
    });
  }
  return out;
};

const mercuryLongitude = (ms) => Ecliptic(GeoVector(Body.Mercury, new Date(ms), true)).elon;
// Видима швидкість уздовж екліптики; відʼємна — рух назад
const mercurySpeed = (ms) => {
  const d = mercuryLongitude(ms + DAY / 4) - mercuryLongitude(ms - DAY / 4);
  return ((d + 540) % 360) - 180;
};

const mercuryRetrogrades = (from, to) => {
  const out = [];
  let start = null;
  // 30 днів назад — щоб упіймати період, який уже триває; 30 вперед — щоб знати його кінець
  let prev = mercurySpeed(from.getTime() - 30 * DAY);
  for (let ms = from.getTime() - 29 * DAY; ms < to.getTime() + 30 * DAY; ms += DAY) {
    const cur = mercurySpeed(ms);
    if (prev < 0 !== cur < 0) {
      let a = ms - DAY;
      let b = ms;
      while (b - a > MIN) {
        const mid = (a + b) / 2;
        if (mercurySpeed(mid) < 0 === prev < 0) a = mid;
        else b = mid;
      }
      if (cur < 0) start = new Date(b);
      else if (start) {
        const end = new Date(b);
        if (end > from && start < to) out.push({ kind: "mercury", date: start, start, end });
        start = null;
      }
    }
    prev = cur;
  }
  return out;
};

/** Усі події від from на days днів уперед для точки lat/lon, за датою. */
export const buildAstroCalendar = ({ lat, lon, timeZone, from = new Date(), days = 365 }) => {
  const observer = new Observer(lat, lon, 0);
  // Пів доби назад — щоб сьогоднішня подія не зникала одразу після свого піка
  const begin = new Date(from.getTime() - DAY / 2);
  const to = new Date(from.getTime() + days * DAY);
  return [
    ...phases(begin, to, observer, lat, timeZone),
    ...solarEclipses(begin, to, observer),
    ...lunarEclipses(begin, to, observer),
    ...mercuryRetrogrades(begin, to),
  ].sort((a, b) => a.date - b.date);
};

/** Стислий вигляд: найближча подія кожного виду. */
export const nextOfEachKind = (events) => events.filter((e, i) => events.findIndex((x) => x.kind === e.kind) === i);

/**
 * Розклад: для кожного виду події — count останніх і count наступних дат
 * та скільки таких подій у поточному календарному році міста.
 * Рахується частинами з паузами, щоб сторінка на телефоні не завмирала.
 */
export const buildAstroSchedule = async ({ lat, lon, timeZone, from = new Date(), count = 3 }) => {
  const observer = new Observer(lat, lon, 0);
  // Два роки в обидва боки: затемнень щонайменше по два на рік, тож трьох вистачить завжди
  const begin = new Date(from.getTime() - 731 * DAY);
  const to = new Date(from.getTime() + 731 * DAY);
  const pause = () => new Promise((resolve) => setTimeout(resolve, 0));
  const past = phases(begin, from, observer, lat, timeZone, false);
  await pause();
  const moon = [...past, ...phases(from, to, observer, lat, timeZone, false)].sort((a, b) => a.date - b.date);
  await pause();
  const solar = solarEclipses(begin, to, observer);
  await pause();
  const lunar = lunarEclipses(begin, to, observer);
  await pause();
  const { year } = localMonth(from, timeZone);
  return [
    ["new", moon.filter((e) => e.kind === "new")],
    ["full", moon.filter((e) => e.kind === "full")],
    ["super", moon.filter((e) => e.isSuper)],
    ["solar", solar],
    ["lunar", lunar],
    ["mercury", mercuryRetrogrades(begin, to)],
  ].map(([key, list]) => {
    // Меркурій, що саме зараз ретроградний, ще не минув
    const isPast = (e) => (e.kind === "mercury" ? e.end : e.date) < from;
    return {
      key,
      year,
      yearCount: list.filter((e) => localMonth(e.date, timeZone).year === year).length,
      past: list.filter(isPast).slice(-count),
      next: list.filter((e) => !isPast(e)).slice(0, count),
    };
  });
};
