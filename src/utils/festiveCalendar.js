// Святковий календар піксельних прикрас: які предмети стоять у сцені внизу сторінки
// і що прикрашає лого «Стихії» в певний день. Свята — ті самі, що в календарі картки погоди
// (HOLIDAYS_2027 у Weather.jsx); тексти — ті самі ключі newsWeather.Weather.*.
// Великдень, Вознесіння й Трійця рахуються для кожного року. Файл без React та i18n — для тестів.

import { orthodoxEaster } from "./holidayWeather.js";

const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * date — «MM-DD»; easter — днів після Великодня; year — лише в цьому році (рухомі свята без формули).
 * items — піксельні предмети (pixelSprites.js), перший — головний.
 */
export const FESTIVE_DAYS = [
  { date: "01-01", key: "vitaiuZNovymRokom", items: ["tree", "gift", "star"] },
  { date: "01-06", key: "bohoiavlenniaVodokhreshcheNovyiStyl", items: ["drop", "candle"] },
  { date: "01-07", key: "rizdvoKhrystoveStaryiStyl", items: ["star", "tree", "candle"] },
  { date: "01-12", key: "1SeriiaRealnoiMistyky", items: ["film", "moon"] },
  { date: "01-14", key: "vasyliaObrizanniaHospodnieStaryi", items: ["wheat", "star"] },
  { date: "01-19", key: "bohoiavlenniaVodokhreshcheStaryiStyl", items: ["drop", "candle"] },
  { date: "02-02", key: "stritenniaHospodnieNovyiStyl", items: ["candle"] },
  { date: "02-14", key: "zDnemSviatohoValentyna", items: ["heart", "heart", "tulip"] },
  { date: "02-15", key: "stritenniaHospodnieStaryiStyl", items: ["candle", "sun"] },
  { date: "03-08", key: "zhinkyVsikhVasVitaiu", items: ["tulip", "tulip", "heart"] },
  { date: "03-20", key: "vesnianeRivnodenniaSontseVstalo", items: ["sun", "moon", "flower"] },
  { date: "03-25", key: "blahovishchenniaPresviatoiBohorodytsiNov", items: ["candle", "flower"] },
  { date: "04-01", key: "sohodniDenDurniaNe", items: ["balloon", "balloon"] },
  { date: "04-07", key: "blahovishchenniaPresviatoiBohorodytsiSta", items: ["candle", "flower"] },
  { date: "04-23", key: "denSviatohoIuriiaHeorhiia", items: ["sprig", "flower"] },
  { date: "05-01", key: "denPratsiZhinkySpechit", items: ["cake", "wheat"] },
  { easter: 0, key: "zVelykodnem2027Bazhaiu", items: ["egg", "eggPink", "candle"] },
  { date: "05-06", key: "denSviatohoIuriiaHeorhiia2", items: ["sprig", "flower"] },
  { date: "05-08", key: "denPamiatiTaPeremohy", items: ["candle"] },
  { date: "05-09", key: "denMateriPodiakuiteIm", items: ["tulip", "heart"] },
  { date: "05-16", year: 2027, key: "kurbanBairam", items: ["moon", "star"] },
  { date: "05-27", key: "vypuskDragonVillage3", items: ["dragon"] },
  { date: "05-29", key: "osobysteSviatoUTsei", items: ["cake", "gift"] },
  { easter: 39, key: "voznesinniaHospodnie", items: ["candle", "sun"] },
  { easter: 49, key: "triitsiaPiatdesiatnytsia", items: ["sprig", "sprig"] },
  { date: "06-21", key: "prostoLitnieSontsestoianniaKupyv", items: ["sun", "wreath"] },
  { date: "06-24", key: "rizdvoIvanaKhrestyteliaKupala", items: ["wreath", "fire"] },
  { date: "06-28", key: "denKonstytutsiiUkrainy", items: ["book", "wheat"] },
  { date: "06-29", key: "sviatykhApostolivPetraI", items: ["candle"] },
  { date: "07-07", key: "rizdvoIvanaKhrestyteliaIvana", items: ["wreath", "fire"] },
  { date: "07-12", key: "sviatykhApostolivPetraI2", items: ["candle"] },
  { date: "08-01", key: "denMaliatkoTvShche", items: ["tv"] },
  { date: "08-06", key: "preobrazhenniaHospodnieSpasNovyi", items: ["apple", "apple"] },
  { date: "08-15", key: "uspinniaPresviatoiBohorodytsiNovyi", items: ["candle", "flower"] },
  { date: "08-19", key: "preobrazhenniaHospodnieSpasStaryi", items: ["apple", "apple"] },
  { date: "08-24", key: "denNezalezhnostiUkrainy", items: ["sunflower", "wheat"] },
  { date: "08-28", key: "uspinniaPresviatoiBohorodytsiStaryi", items: ["candle", "flower"] },
  { date: "09-01", key: "denZnanTseiDen", items: ["book", "quill"] },
  { date: "09-08", key: "rizdvoPresviatoiBohorodytsiNovyi", items: ["candle"] },
  { date: "09-11", key: "vypusk1ISerii", items: ["film"] },
  { date: "09-14", key: "vozdvyzhenniaKhrestaHospodnohoNovyi", items: ["candle"] },
  { date: "09-20", key: "vsesvitniiDenPrybyrannia", items: ["broom", "sprig"] },
  { date: "09-21", key: "rizdvoPresviatoiBohorodytsiStaryi", items: ["candle"] },
  { date: "09-23", key: "osinnieRivnodenniaDrevniusDarknis", items: ["leaf", "moon"] },
  { date: "09-27", key: "vozdvyzhenniaKhrestaHospodnohoStaryi", items: ["candle"] },
  { date: "10-01", key: "pokrovaPresviatoiBohorodytsiTa", items: ["candle", "leaf"] },
  { date: "10-14", key: "pokrovaPresviatoiBohorodytsiTa2", items: ["candle", "leaf"] },
  { date: "10-24", key: "pochavsiaRetrohradnyiMerkuriiIakshcho", items: ["planet"] },
  { date: "10-27", key: "denUkrainskoiPysemnostiTa", items: ["quill", "book"] },
  { date: "11-19", key: "mizhnarodnyiCholovichyiDenNash", items: ["mustache"] },
  { date: "11-21", key: "vvedenniaVKhramPresviatoi", items: ["candle"] },
  { date: "11-30", key: "denSviatohoAndriiaPervozvannoho", items: ["candle", "moon"] },
  { date: "12-04", key: "vvedenniaVKhramPresviatoi2", items: ["candle"] },
  { date: "12-06", key: "denSviatohoMykolaiaNovyi", items: ["gift", "star"] },
  { date: "12-13", key: "denSviatohoAndriiaPervozvannoho2", items: ["candle", "moon"] },
  { date: "12-19", key: "denSviatohoMykolaiaStaryi", items: ["gift", "giftGreen", "star"] },
  { date: "12-22", key: "zymoveSontsestoianniaNaitemnishyiDen", items: ["lantern", "moon"] },
  { date: "12-25", key: "rizdvoKhrystoveNovyiStyl", items: ["star", "tree", "gift"] },
];

/** Повний ключ i18n тексту свята. */
export const festiveTextKey = (event) => `newsWeather.Weather.${event.key}`;

/** Дата свята в році year (рядок YYYY-MM-DD) або null, якщо цього року його немає. */
export const festiveDateIn = (event, year) => {
  if (event.year && event.year !== year) return null;
  if (event.easter != null) {
    const [y, m, d] = orthodoxEaster(year).split("-").map(Number);
    return ymd(new Date(y, m - 1, d + event.easter));
  }
  return `${year}-${event.date}`;
};

/** Свята дня date (Date). */
export const festiveEventsOn = (date) => {
  const day = ymd(date);
  return FESTIVE_DAYS.filter((e) => festiveDateIn(e, date.getFullYear()) === day).map((e) => ({ ...e, day }));
};

/** Свята місяця (month — 0…11), за датою: [{ ...свято, day: "YYYY-MM-DD", dom: число місяця }]. */
export const festiveEventsInMonth = (year, month) => {
  const prefix = `${year}-${pad(month + 1)}-`;
  return FESTIVE_DAYS.map((e) => ({ ...e, day: festiveDateIn(e, year) }))
    .filter((e) => e.day && e.day.startsWith(prefix))
    .map((e) => ({ ...e, dom: Number(e.day.slice(8)) }))
    .sort((a, b) => a.dom - b.dom);
};

/** Найближче свято після date (не враховуючи сам день) — у межах року вперед. */
export const nextFestiveEvent = (date) => {
  const today = ymd(date);
  const all = [date.getFullYear(), date.getFullYear() + 1].flatMap((y) =>
    FESTIVE_DAYS.map((e) => ({ ...e, day: festiveDateIn(e, y) })).filter((e) => e.day),
  );
  return all.filter((e) => e.day > today).sort((a, b) => (a.day < b.day ? -1 : 1))[0] || null;
};

/** Святковий період: від Миколая (6 грудня) до Водохреща (19 січня) — сани біля лого, зірка й подарунок у героїв. */
export const isChristmasSeason = (date) => {
  const m = date.getMonth();
  const d = date.getDate();
  return (m === 11 && d >= 6) || (m === 0 && d <= 19);
};

// Прикраса лого, коли свята немає: місяць → спрайт
const MONTH_LOGO = ["snowflake", "snowflake", "tulip", "flower", "flower", "sun", "sunflower", "apple", "leaf", "leaf", "drop", "tree"];

/**
 * Що стоїть біля лого в день date:
 * свято → його головні предмети; від Миколая (6.12) до Водохреща (19.01) — сани з подарунками;
 * інакше — прикраса місяця. { sprites: [...], event | null }
 */
export const logoDecorFor = (date) => {
  const [event] = festiveEventsOn(date);
  if (event) return { sprites: event.items.slice(0, 2), event };
  if (isChristmasSeason(date)) return { sprites: ["sledGifts"], event: null };
  return { sprites: [MONTH_LOGO[date.getMonth()]], event: null };
};
