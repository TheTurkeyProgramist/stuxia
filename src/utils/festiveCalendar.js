// Святковий календар піксельних прикрас: які предмети стоять у сцені внизу сторінки
// і що прикрашає лого «Стихії» в певний день. Свята — ті самі, що в календарі картки погоди
// (Weather.jsx бере їх звідси); тексти — ті самі ключі newsWeather.Weather.*.
// Великдень, Трійця, мусульманські та юдейські свята рахуються для кожного року. Файл без React та i18n — для тестів.

import { orthodoxEaster } from "./holidayWeather.js";

const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Групи для вікна «Які свята показувати»: faith — віра й традиція, решта — інші дні. */
export const FESTIVE_GROUPS = [
  { id: "christianNew", faith: true },
  { id: "christianOld", faith: true },
  { id: "christianWest", faith: true },
  { id: "islam", faith: true },
  { id: "judaism", faith: true },
  { id: "state" },
  { id: "family" },
  { id: "nature" },
  { id: "stuxia" },
];

/**
 * date — «MM-DD»; easter / westEaster — днів після православного / західного Великодня;
 * islamic — [місяць, день] за календарем Умм аль-Кура; hebrew — [місяць, день] за єврейським.
 * groups — до яких груп належить свято: видно, якщо ввімкнено хоч одну.
 * items — піксельні предмети (pixelSprites.js), перший — головний.
 */
export const FESTIVE_DAYS = [
  { date: "01-01", groups: ["family"], key: "vitaiuZNovymRokom", items: ["tree", "gift", "star"] },
  { date: "01-06", groups: ["christianNew", "christianWest"], key: "bohoiavlenniaVodokhreshcheNovyiStyl", items: ["drop", "candle"] },
  { date: "01-07", groups: ["christianOld"], key: "rizdvoKhrystoveStaryiStyl", items: ["star", "tree", "candle"] },
  { date: "01-12", groups: ["stuxia"], key: "1SeriiaRealnoiMistyky", items: ["film", "moon"] },
  { date: "01-14", groups: ["christianOld"], key: "vasyliaObrizanniaHospodnieStaryi", items: ["wheat", "star"] },
  { date: "01-19", groups: ["christianOld"], key: "bohoiavlenniaVodokhreshcheStaryiStyl", items: ["drop", "candle"] },
  { date: "02-02", groups: ["christianNew", "christianWest"], key: "stritenniaHospodnieNovyiStyl", items: ["candle"] },
  { date: "02-14", groups: ["family"], key: "zDnemSviatohoValentyna", items: ["heart", "heart", "tulip"] },
  { date: "02-15", groups: ["christianOld"], key: "stritenniaHospodnieStaryiStyl", items: ["candle", "sun"] },
  { date: "03-08", groups: ["family"], key: "zhinkyVsikhVasVitaiu", items: ["tulip", "tulip", "heart"] },
  { date: "03-20", groups: ["nature"], key: "vesnianeRivnodenniaSontseVstalo", items: ["sun", "moon", "flower"] },
  { date: "03-25", groups: ["christianNew", "christianWest"], key: "blahovishchenniaPresviatoiBohorodytsiNov", items: ["candle", "flower"] },
  { date: "04-01", groups: ["family"], key: "sohodniDenDurniaNe", items: ["balloon", "balloon"] },
  { date: "04-07", groups: ["christianOld"], key: "blahovishchenniaPresviatoiBohorodytsiSta", items: ["candle", "flower"] },
  { date: "04-23", groups: ["christianNew", "christianWest"], key: "denSviatohoIuriiaHeorhiia", items: ["sprig", "flower"] },
  { date: "05-01", groups: ["state"], key: "denPratsiZhinkySpechit", items: ["cake", "wheat"] },
  { easter: 0, groups: ["christianNew", "christianOld"], key: "zVelykodnem2027Bazhaiu", items: ["egg", "eggPink", "candle"] },
  { date: "05-06", groups: ["christianOld"], key: "denSviatohoIuriiaHeorhiia2", items: ["sprig", "flower"] },
  { date: "05-08", groups: ["state"], key: "denPamiatiTaPeremohy", items: ["candle"] },
  { date: "05-09", groups: ["family"], key: "denMateriPodiakuiteIm", items: ["tulip", "heart"] },
  { islamic: [12, 10], groups: ["islam"], key: "kurbanBairam", items: ["moon", "star"] },
  { date: "05-27", groups: ["stuxia"], key: "vypuskDragonVillage3", items: ["dragon"] },
  { date: "05-29", groups: ["stuxia"], key: "osobysteSviatoUTsei", items: ["cake", "gift"] },
  { easter: 39, groups: ["christianNew", "christianOld"], key: "voznesinniaHospodnie", items: ["candle", "sun"] },
  { easter: 49, groups: ["christianNew", "christianOld"], key: "triitsiaPiatdesiatnytsia", items: ["sprig", "sprig"] },
  { date: "06-21", groups: ["nature"], key: "prostoLitnieSontsestoianniaKupyv", items: ["sun", "wreath"] },
  { date: "06-24", groups: ["christianNew", "christianWest"], key: "rizdvoIvanaKhrestyteliaKupala", items: ["wreath", "fire"] },
  { date: "06-28", groups: ["state"], key: "denKonstytutsiiUkrainy", items: ["book", "wheat"] },
  { date: "06-29", groups: ["christianNew", "christianWest"], key: "sviatykhApostolivPetraI", items: ["candle"] },
  { date: "07-07", groups: ["christianOld"], key: "rizdvoIvanaKhrestyteliaIvana", items: ["wreath", "fire"] },
  { date: "07-12", groups: ["christianOld"], key: "sviatykhApostolivPetraI2", items: ["candle"] },
  { date: "08-01", groups: ["stuxia"], key: "denMaliatkoTvShche", items: ["tv"] },
  { date: "08-06", groups: ["christianNew", "christianWest"], key: "preobrazhenniaHospodnieSpasNovyi", items: ["apple", "apple"] },
  { date: "08-15", groups: ["christianNew", "christianWest"], key: "uspinniaPresviatoiBohorodytsiNovyi", items: ["candle", "flower"] },
  { date: "08-19", groups: ["christianOld"], key: "preobrazhenniaHospodnieSpasStaryi", items: ["apple", "apple"] },
  { date: "08-24", groups: ["state"], key: "denNezalezhnostiUkrainy", items: ["sunflower", "wheat"] },
  { date: "08-28", groups: ["christianOld"], key: "uspinniaPresviatoiBohorodytsiStaryi", items: ["candle", "flower"] },
  { date: "09-01", groups: ["family"], key: "denZnanTseiDen", items: ["book", "quill"] },
  { date: "09-08", groups: ["christianNew", "christianWest"], key: "rizdvoPresviatoiBohorodytsiNovyi", items: ["candle"] },
  { date: "09-11", groups: ["stuxia"], key: "vypusk1ISerii", items: ["film"] },
  { date: "09-14", groups: ["christianNew", "christianWest"], key: "vozdvyzhenniaKhrestaHospodnohoNovyi", items: ["candle"] },
  { date: "09-20", groups: ["family"], key: "vsesvitniiDenPrybyrannia", items: ["broom", "sprig"] },
  { date: "09-21", groups: ["christianOld"], key: "rizdvoPresviatoiBohorodytsiStaryi", items: ["candle"] },
  { date: "09-23", groups: ["nature"], key: "osinnieRivnodenniaDrevniusDarknis", items: ["leaf", "moon"] },
  { date: "09-27", groups: ["christianOld"], key: "vozdvyzhenniaKhrestaHospodnohoStaryi", items: ["candle"] },
  { date: "10-01", groups: ["christianNew"], key: "pokrovaPresviatoiBohorodytsiTa", items: ["candle", "leaf"] },
  { date: "10-14", groups: ["christianOld"], key: "pokrovaPresviatoiBohorodytsiTa2", items: ["candle", "leaf"] },
  { date: "10-24", groups: ["nature"], key: "pochavsiaRetrohradnyiMerkuriiIakshcho", items: ["planet"] },
  { date: "10-27", groups: ["state"], key: "denUkrainskoiPysemnostiTa", items: ["quill", "book"] },
  { date: "11-19", groups: ["family"], key: "mizhnarodnyiCholovichyiDenNash", items: ["mustache"] },
  { date: "11-21", groups: ["christianNew", "christianWest"], key: "vvedenniaVKhramPresviatoi", items: ["candle"] },
  { date: "11-30", groups: ["christianNew", "christianWest"], key: "denSviatohoAndriiaPervozvannoho", items: ["candle", "moon"] },
  { date: "12-04", groups: ["christianOld"], key: "vvedenniaVKhramPresviatoi2", items: ["candle"] },
  { date: "12-06", groups: ["christianNew", "christianWest"], key: "denSviatohoMykolaiaNovyi", items: ["gift", "star"] },
  { date: "12-13", groups: ["christianOld"], key: "denSviatohoAndriiaPervozvannoho2", items: ["candle", "moon"] },
  { date: "12-19", groups: ["christianOld"], key: "denSviatohoMykolaiaStaryi", items: ["gift", "giftGreen", "star"] },
  { date: "12-22", groups: ["nature"], key: "zymoveSontsestoianniaNaitemnishyiDen", items: ["lantern", "moon"] },
  { date: "12-25", groups: ["christianNew", "christianWest"], key: "rizdvoKhrystoveNovyiStyl", items: ["star", "tree", "gift"] },
  // Західна традиція: Великдень за григоріанським календарем
  { westEaster: 0, groups: ["christianWest"], key: "westEaster", items: ["egg", "eggPink", "candle"] },
  { westEaster: 49, groups: ["christianWest"], key: "westPentecost", items: ["flower", "candle"] },
  { date: "11-01", groups: ["christianWest"], key: "allSaints", items: ["candle"] },
  { islamic: [9, 1], groups: ["islam"], key: "ramadanStart", items: ["moon", "lantern"] },
  { islamic: [10, 1], groups: ["islam"], key: "ramadanBairam", items: ["moon", "star"] },
  { hebrew: ["Nisan", 15], groups: ["judaism"], key: "pesach", items: ["wheat", "candle"] },
  { hebrew: ["Tishri", 1], groups: ["judaism"], key: "roshHashanah", items: ["apple", "candle"] },
  { hebrew: ["Tishri", 10], groups: ["judaism"], key: "yomKippur", items: ["candle"] },
  { hebrew: ["Kislev", 25], groups: ["judaism"], key: "hanukkah", items: ["candle", "candle", "star"] },
];

/** Повний ключ i18n тексту свята. */
export const festiveTextKey = (event) => `newsWeather.Weather.${event.key}`;

/** Текст свята: у вітанні з Великоднем стоїть рік — підставляємо рік самого свята. */
export const festiveText = (t, event) => {
  const text = t(festiveTextKey(event));
  return event.day ? text.replace("2027", event.day.slice(0, 4)) : text;
};

// Свята, чий текст — привітання чи жарт: для списків у них є окрема коротка назва (newsWeather.festiveNames)
export const NAMED_FESTIVE = new Set([
  "1SeriiaRealnoiMistyky",
  "denMaliatkoTvShche",
  "denMateriPodiakuiteIm",
  "denPamiatiTaPeremohy",
  "denPratsiZhinkySpechit",
  "denSviatohoMykolaiaNovyi",
  "denSviatohoMykolaiaStaryi",
  "denUkrainskoiPysemnostiTa",
  "denZnanTseiDen",
  "kurbanBairam",
  "mizhnarodnyiCholovichyiDenNash",
  "osinnieRivnodenniaDrevniusDarknis",
  "osobysteSviatoUTsei",
  "pochavsiaRetrohradnyiMerkuriiIakshcho",
  "prostoLitnieSontsestoianniaKupyv",
  "sohodniDenDurniaNe",
  "vesnianeRivnodenniaSontseVstalo",
  "vitaiuZNovymRokom",
  "vsesvitniiDenPrybyrannia",
  "vypusk1ISerii",
  "vypuskDragonVillage3",
  "zDnemSviatohoValentyna",
  "zVelykodnem2027Bazhaiu",
  "zhinkyVsikhVasVitaiu",
  "zymoveSontsestoianniaNaitemnishyiDen",
]);

/** Коротка назва свята — для списків і «Наступне свято». */
export const festiveName = (t, event) =>
  NAMED_FESTIVE.has(event.key) ? t(`newsWeather.festiveNames.${event.key}`) : festiveText(t, event);

/** У сам день свята — привітання, в усі інші дні — коротка назва. */
export const festiveLabel = (t, event, today = new Date()) =>
  event.day === ymd(today) ? festiveText(t, event) : festiveName(t, event);

/** Західний (григоріанський) Великдень — алгоритм Міуса — Джонса — Бутчера. */
export const westernEaster = (year) => {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return ymd(new Date(year, Math.floor(n / 31) - 1, (n % 31) + 1));
};

const shiftDay = (day, n) => {
  const [y, m, d] = day.split("-").map(Number);
  return ymd(new Date(y, m - 1, d + n));
};

// Дні року за іншим календарем: «місяць-день» → дати. Браузер без такого календаря просто не покаже цих свят.
const calendarCache = new Map();
const calendarYear = (calendar, month, year) => {
  const id = `${calendar}|${year}`;
  if (calendarCache.has(id)) return calendarCache.get(id);
  const map = new Map();
  try {
    const fmt = new Intl.DateTimeFormat(`en-u-ca-${calendar}`, { day: "numeric", month, timeZone: "UTC" });
    if (fmt.resolvedOptions().calendar === calendar) {
      for (let time = Date.UTC(year, 0, 1); time < Date.UTC(year + 1, 0, 1); time += 86_400_000) {
        const parts = fmt.formatToParts(time);
        const part = (type) => parts.find((p) => p.type === type)?.value;
        const key = `${part("month")}-${part("day")}`;
        map.set(key, [...(map.get(key) || []), new Date(time).toISOString().slice(0, 10)]);
      }
    }
  } catch {
    // календар не підтримується
  }
  calendarCache.set(id, map);
  return map;
};

/** Дати свята в році year: зазвичай одна; місячний рік коротший, тож мусульманське свято іноді буває двічі. */
export const festiveDatesIn = (event, year) => {
  if (event.easter != null) return [shiftDay(orthodoxEaster(year), event.easter)];
  if (event.westEaster != null) return [shiftDay(westernEaster(year), event.westEaster)];
  if (event.islamic) return calendarYear("islamic-umalqura", "numeric", year).get(event.islamic.join("-")) || [];
  if (event.hebrew) return calendarYear("hebrew", "long", year).get(event.hebrew.join("-")) || [];
  return [`${year}-${event.date}`];
};

// Усі свята року за датою: [{ ...свято, day: "YYYY-MM-DD" }]
const yearCache = new Map();
const festiveYear = (year) => {
  if (!yearCache.has(year)) {
    yearCache.set(
      year,
      FESTIVE_DAYS.flatMap((e) => festiveDatesIn(e, year).map((day) => ({ ...e, day }))).sort((a, b) =>
        a.day < b.day ? -1 : a.day > b.day ? 1 : 0,
      ),
    );
  }
  return yearCache.get(year);
};

// isShown — фільтр «які свята хоче бачити людина» (holidayPrefs.js); без нього — усі
const showAll = () => true;

/** Свята дня date (Date або «YYYY-MM-DD»). */
export const festiveEventsOn = (date, isShown = showAll) => {
  const day = typeof date === "string" ? date.slice(0, 10) : ymd(date);
  return festiveYear(Number(day.slice(0, 4))).filter((e) => e.day === day && isShown(e));
};

/** Свята місяця (month — 0…11), за датою: [{ ...свято, day: "YYYY-MM-DD", dom: число місяця }]. */
export const festiveEventsInMonth = (year, month, isShown = showAll) => {
  const prefix = `${year}-${pad(month + 1)}-`;
  return festiveYear(year)
    .filter((e) => e.day.startsWith(prefix) && isShown(e))
    .map((e) => ({ ...e, dom: Number(e.day.slice(8)) }));
};

/** Найближчий раз кожного свята, починаючи з date (разом із цим днем), за датою. */
export const upcomingFestive = (date) => {
  const today = ymd(date);
  const seen = new Set();
  return [date.getFullYear(), date.getFullYear() + 1]
    .flatMap(festiveYear)
    .filter((e) => e.day >= today && !seen.has(e.key) && seen.add(e.key));
};

/** Найближче свято після date (не враховуючи сам день) — у межах року вперед. */
export const nextFestiveEvent = (date, isShown = showAll) => {
  const today = ymd(date);
  return (
    [date.getFullYear(), date.getFullYear() + 1].flatMap(festiveYear).find((e) => e.day > today && isShown(e)) || null
  );
};

/**
 * Пости. from / to — «MM-DD» або днів від Великодня; old — старий стиль; groups — традиція, як у свят.
 * Великий піст: від Чистого понеділка до Великої суботи; західний — від Попільної середи.
 * Петрів: від понеділка після Неділі всіх святих. За нового стилю в роки пізнього Великодня його немає.
 */
export const FASTS = [
  { key: "greatLent", name: "greatLent", groups: ["christianNew", "christianOld"], from: -48, to: -1, items: ["sprig"] },
  { key: "westLent", name: "westLent", groups: ["christianWest"], west: true, from: -46, to: -1, items: ["sprig"] },
  { key: "ramadanFast", name: "ramadanFast", groups: ["islam"], ramadan: true, items: ["moon"] },
  { key: "apostlesFastNew", name: "apostlesFast", style: "newStyle", groups: ["christianNew"], from: 57, to: "06-28", items: ["wheat"] },
  { key: "apostlesFastOld", name: "apostlesFast", style: "oldStyle", groups: ["christianOld"], from: 57, to: "07-11", items: ["wheat"] },
  { key: "dormitionFastNew", name: "dormitionFast", style: "newStyle", groups: ["christianNew"], from: "08-01", to: "08-14", items: ["apple"] },
  { key: "dormitionFastOld", name: "dormitionFast", style: "oldStyle", groups: ["christianOld"], from: "08-14", to: "08-27", items: ["apple"] },
  { key: "nativityFastNew", name: "nativityFast", style: "newStyle", groups: ["christianNew"], from: "11-15", to: "12-24", items: ["star"] },
  { key: "nativityFastOld", name: "nativityFast", style: "oldStyle", groups: ["christianOld"], from: "11-28", to: "01-06", items: ["star"] },
];

const daysFromTo = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

// Пости, що починаються в році year: [{ ...піст, day: початок, end: останній день, total: скільки днів }]
const fastCache = new Map();
const fastsOfYear = (year) => {
  if (fastCache.has(year)) return fastCache.get(year);
  const list = FASTS.flatMap((f) => {
    if (f.ramadan) {
      return festiveDatesIn({ islamic: [9, 1] }, year).map((day) => {
        // У місяці 29 або 30 днів: чи є тридцятий, каже сам календар
        const last = shiftDay(day, 29);
        const has30 = festiveDatesIn({ islamic: [9, 30] }, Number(last.slice(0, 4))).includes(last);
        return { ...f, day, end: has30 ? last : shiftDay(day, 28) };
      });
    }
    const easter = f.west ? westernEaster(year) : orthodoxEaster(year);
    const at = (v) => (typeof v === "number" ? shiftDay(easter, v) : `${year}-${v}`);
    const day = at(f.from);
    // Різдвяний піст старого стилю закінчується вже в січні
    const end = typeof f.from === "string" && f.to < f.from ? `${year + 1}-${f.to}` : at(f.to);
    return end < day ? [] : [{ ...f, day, end }];
  }).map((f) => ({ ...f, total: daysFromTo(f.day, f.end) + 1 }));
  fastCache.set(year, list);
  return list;
};

/** Пости в день date (Date або «YYYY-MM-DD»): dayNo — котрий це день посту. */
export const fastsOn = (date, isShown = showAll) => {
  const day = typeof date === "string" ? date.slice(0, 10) : ymd(date);
  const year = Number(day.slice(0, 4));
  return [year - 1, year]
    .flatMap(fastsOfYear)
    .filter((f) => f.day <= day && day <= f.end && isShown(f))
    .map((f) => ({ ...f, dayNo: daysFromTo(f.day, day) + 1 }));
};

/** Кожен піст: той, що триває, або найближчий наступний — за датою початку. */
export const upcomingFasts = (date) => {
  const today = ymd(date);
  const year = date.getFullYear();
  const seen = new Set();
  return [year - 1, year, year + 1, year + 2, year + 3]
    .flatMap(fastsOfYear)
    .filter((f) => f.end >= today)
    .sort((a, b) => (a.day < b.day ? -1 : 1))
    .filter((f) => !seen.has(f.key) && seen.add(f.key));
};

/** «Різдвяний піст (новий стиль)» */
export const fastText = (t, fast) => {
  const name = t(`ui.HolidayPicker.${fast.name}`);
  return fast.style ? t(`ui.HolidayPicker.${fast.style}`, { name }) : name;
};

/** «Різдвяний піст (новий стиль), день 39 з 40» */
export const fastDayText = (t, fast) =>
  `${fastText(t, fast)}, ${t("ui.HolidayPicker.fastDay", { n: fast.dayNo, total: fast.total })}`;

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
export const logoDecorFor = (date, isShown = showAll) => {
  const [event] = festiveEventsOn(date, isShown);
  if (event) return { sprites: event.items.slice(0, 2), event };
  if (isChristmasSeason(date)) return { sprites: ["sledGifts"], event: null };
  return { sprites: [MONTH_LOGO[date.getMonth()]], event: null };
};
