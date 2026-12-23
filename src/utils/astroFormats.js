// Дати, числа й назви країн для астрокалендаря. Chrome не має білоруської, сомалійської та кечуа
// (Intl мовчки бере мову пристрою), тому для них тут запасні формати. Решта мов — звичайний Intl.

const EXTRA = {
  be: {
    long: ["студзеня","лютага","сакавіка","красавіка","мая","чэрвеня","ліпеня","жніўня","верасня","кастрычніка","лістапада","снежня"],
    short: ["сту","лют","сак","кра","мая","чэр","ліп","жні","вер","кас","ліс","сне"],
    alone: ["студзень","люты","сакавік","красавік","май","чэрвень","ліпень","жнівень","верасень","кастрычнік","лістапад","снежань"],
    near: ["учора","сёння","заўтра"],
    // 1 дзень, 2 дні, 5 дзён, 11 дзён, 21 дзень
    days: (n) => `праз ${n} ${n % 10 === 1 && n % 100 !== 11 ? "дзень" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "дні" : "дзён"}`,
    year: " г.", km: "км", minute: "хв", second: "с", numbers: "uk",
  },
  so: {
    long: ["Janaayo","Febraayo","Maarso","Abriil","Maayo","Juun","Luulyo","Agosto","Sebtembar","Oktoobar","Noofeembar","Diseembar"],
    short: ["Jan","Feb","Mar","Abr","May","Jun","Lul","Ogs","Seb","Okt","Nof","Dis"],
    alone: ["Jannaayo","Febraayo","Maarso","Abriil","Maayo","Juun","Luulyo","Ogosto","Sebteembar","Oktoobar","Noofeembar","Diseembar"],
    near: ["Shalay","Maanta","Berri"],
    days: (n) => `${n} maalmood`,
    year: "", km: "km", minute: "daqiiqo", second: "ilbiriqsi", numbers: "en",
  },
  qu: {
    long: ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Setiembre","Octubre","Noviembre","Diciembre"],
    short: ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Set","Oct","Nov","Dic"],
    alone: ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Setiembre","Octubre","Noviembre","Diciembre"],
    near: ["qayna punchaw","kunan punchaw","paqarin"],
    days: (n) => `${n} punchawpi`,
    year: "", km: "km", minute: "min", second: "s", numbers: "es",
  },
};

const dateParts = (date, timeZone) => {
  const p = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date);
  const get = (type) => Number(p.find((x) => x.type === type).value);
  return { y: get("year"), m: get("month") - 1, d: get("day") };
};

/** Запасні формати з тим самим інтерфейсом, що й Intl. */
export const fallbackFormats = (lang, timeZone, hour12) => {
  const x = EXTRA[lang];
  const dates = (months) => ({
    format: (date) => {
      const { y, m, d } = dateParts(date, timeZone);
      return `${d} ${months[m]} ${y}${x.year}`;
    },
    formatRange: (from, to) => {
      const [a, b] = [dateParts(from, timeZone), dateParts(to, timeZone)];
      const end = `${b.d} ${months[b.m]} ${b.y}${x.year}`;
      if (a.y !== b.y) return `${a.d} ${months[a.m]} ${a.y}${x.year} – ${end}`;
      return a.m === b.m ? `${a.d}–${end}` : `${a.d} ${months[a.m]} – ${end}`;
    },
  });
  const num = new Intl.NumberFormat(x.numbers);
  return {
    dateFmt: dates(x.long),
    shortFmt: dates(x.short),
    timeFmt: new Intl.DateTimeFormat(hour12 ? "en-US" : "en-GB", { hour: "2-digit", minute: "2-digit", hour12, timeZone }),
    monthName: (month) => x.alone[month],
    inDays: (n) => x.near[n + 1] ?? x.days(n),
    kmFmt: { format: (v) => `${num.format(Math.round(v))} ${x.km}` },
    pctFmt: new Intl.NumberFormat(x.numbers, { style: "percent" }),
    listFmt: { format: (items) => items.join(", ") },
    unit: (v, unit) => `${num.format(v)} ${x[unit]}`,
    ownCountries: true, // назви країн — public/astro/countries-<мова>.json
  };
};

export const makeAstroFormats = (lang, timeZone, hour12) => {
  if (EXTRA[lang] && !Intl.DateTimeFormat.supportedLocalesOf(lang).length) return fallbackFormats(lang, timeZone, hour12);
  const month = new Intl.DateTimeFormat(lang, { month: "long", timeZone: "UTC" });
  const rel = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  return {
    dateFmt: new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone }),
    shortFmt: new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric", timeZone }),
    timeFmt: new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit", hour12, timeZone }),
    monthName: (m) => month.format(new Date(Date.UTC(2026, m, 15))),
    inDays: (n) => rel.format(n, "day"),
    kmFmt: new Intl.NumberFormat(lang, { style: "unit", unit: "kilometer", maximumFractionDigits: 0 }),
    pctFmt: new Intl.NumberFormat(lang, { style: "percent" }),
    listFmt: new Intl.ListFormat(lang, { type: "unit" }),
    unit: (v, unit) => new Intl.NumberFormat(lang, { style: "unit", unit, unitDisplay: "short" }).format(v),
    ownCountries: false,
  };
};
