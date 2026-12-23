// Дні народження людей (born) й заснування установ (founded) з meteoContacts.js.
// Формат: "РРРР-ММ-ДД", лише "РРРР" (точний день невідомий чи джерела розходяться)
// або "ММ-ДД" (рік людина не вказує — вік не показуємо).

export const BIRTHDAY_ON_MAP_KEY = "birthday_on_map"; // "true" — вітати й над картою; типово вимкнено

export const bornOf = (contact) => contact.born ?? contact.founded;

const parts = (date) => {
  const p = date.split("-").map(Number);
  return p.length === 2 ? [undefined, ...p] : p;
};

/** Чи сьогодні річниця. 29 лютого у невисокосний рік святкують 28-го; без точного дня — ніколи. */
export const isBirthday = (date, today) => {
  if (!date) return false;
  const [, m, d] = parts(date);
  if (!m) return false;
  const leap = new Date(today.getFullYear(), 1, 29).getMonth() === 1;
  const day = m === 2 && d === 29 && !leap ? 28 : d;
  return today.getMonth() + 1 === m && today.getDate() === day;
};

/** Скільки повних років сьогодні. Відомий лише рік — різниця років (може бути на один менше); без року — null. */
export const ageOf = (date, today) => {
  const [y, m, d] = parts(date);
  if (!y) return null;
  const age = today.getFullYear() - y;
  if (!m || isBirthday(date, today)) return age;
  const month = today.getMonth() + 1;
  return month < m || (month === m && today.getDate() < d) ? age - 1 : age;
};

// Мови, яких немає в Intl браузерів
const YEARS = {
  be: (n) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? "год" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "гады" : "гадоў"}`,
  so: (n) => `${n} sano`,
  qu: (n) => `${n} wata`,
};

/** Дата мовою сайту: «15 квітня 1961 р.», «1887» або «29 травня». dateFmt — з makeAstroFormats, у UTC. */
export const formatBorn = (date, lang, dateFmt) => {
  if (date.length === 4) return date;
  if (date.length > 5) return dateFmt.format(new Date(date));
  const code = String(lang || "uk").split("-")[0];
  const day = new Date(`2000-${date}`);
  return YEARS[code]
    ? dateFmt.format(day).replace(/ 2000.*$/, "")
    : new Intl.DateTimeFormat(code, { day: "numeric", month: "long", timeZone: "UTC" }).format(day);
};

/** «66 років» мовою сайту; без року — порожньо. */
export const formatYears = (n, lang) => {
  if (n == null) return "";
  const code = String(lang || "uk").split("-")[0];
  return YEARS[code]?.(n) ?? new Intl.NumberFormat(code, { style: "unit", unit: "year", unitDisplay: "long" }).format(n);
};

/** Іменинники — першими, решта в тому ж порядку. */
export const birthdaysFirst = (list, today) => {
  const mine = list.filter((c) => isBirthday(bornOf(c), today));
  return mine.length ? [...mine, ...list.filter((c) => !mine.includes(c))] : list;
};
