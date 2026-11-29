// Джерело повітряних тривог для сервера (functions/api/air-alerts.js і dev-плагін у vite.config.mjs).
// Основне — офіційний API alerts.in.ua (потрібен ALERTS_TOKEN), запасне — ubilling.net.ua.
// Токен живе лише на сервері: у браузерний код цей модуль не імпортувати.
// Ліміт alerts.in.ua — 8–10 запитів/хв з IP, тому викликач кешує відповідь на 30 с.

const ALERTS_IN_UA_URL = "https://api.alerts.in.ua/v1/alerts/active.json";
const UBILLING_URL = "https://ubilling.net.ua/aerialalerts/";
const TIMEOUT_MS = 10_000;

// UID області в alerts.in.ua → назва, якою її знає карта (REGION_NAMES у styxiaAlerts.js)
export const REGION_BY_UID = {
  3: "Хмельницька область",
  4: "Вінницька область",
  5: "Рівненська область",
  8: "Волинська область",
  9: "Дніпропетровська область",
  10: "Житомирська область",
  11: "Закарпатська область",
  12: "Запорізька область",
  13: "Івано-Франківська область",
  14: "Київська область",
  15: "Кіровоградська область",
  16: "Луганська область",
  17: "Миколаївська область",
  18: "Одеська область",
  19: "Полтавська область",
  20: "Сумська область",
  21: "Тернопільська область",
  22: "Харківська область",
  23: "Херсонська область",
  24: "Черкаська область",
  25: "Чернігівська область",
  26: "Чернівецька область",
  27: "Львівська область",
  28: "Донецька область",
  29: "Автономна Республіка Крим",
  30: "Севастополь",
  31: "м. Київ",
};

const KYIV_FORMAT = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Kyiv",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** «2026-11-29 14:58:20» за Києвом (так само пише ubilling); незрозуміла дата — порожній рядок. */
export const kyivStamp = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const p = Object.fromEntries(KYIV_FORMAT.formatToParts(date).map((part) => [part.type, part.value]));
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
};

// «м. Київ» і «м. Севастополь» — окремі регіони, а не частина області
const plainTitle = (title) => String(title || "").replace("м. ", "");
const uidByTitle = (title) => Object.keys(REGION_BY_UID).find((uid) => plainTitle(REGION_BY_UID[uid]) === plainTitle(title));

/**
 * Список активних тривог alerts.in.ua → стан областей у форматі карти.
 * alertnow — червона тривога на всю область; partial — лише в частині області або жовтий
 * рівень (попередня загроза). Артобстріли та інші типи тривог тут не враховуються.
 */
export const statesFromAlerts = (alerts) => {
  const found = {};
  for (const alert of alerts) {
    if (alert.alert_type !== "air_raid" || alert.finished_at) continue;
    const own = REGION_BY_UID[alert.location_uid] ? String(alert.location_uid) : null;
    const uid = own || uidByTitle(alert.location_oblast);
    if (!uid) continue;
    const full = Boolean(own) && alert.alert_level !== "yellow";
    const entry = (found[uid] ||= { full: [], partial: [], yellow: false, alerts: [] });
    entry.alerts.push(alert);
    if (own && !full) entry.yellow = true;
    if (!own && alert.alert_level !== "yellow") entry.partRed = true;
    entry[full ? "full" : "partial"].push(Date.parse(alert.started_at));
  }
  return Object.fromEntries(
    Object.entries(REGION_BY_UID).map(([uid, name]) => {
      const { full = [], partial = [], yellow = false, partRed = false } = found[uid] || {};
      const starts = full.length ? full : partial;
      return [
        name,
        {
          alertnow: full.length > 0,
          partial: !full.length && partial.length > 0,
          // Жовтий рівень оголошено на всю область (а не лише в окремих районах)
          yellow: !full.length && yellow,
          // Серед тривог в окремих районах є червона
          partRed: !full.length && partRed,
          changed: starts.length ? kyivStamp(Math.min(...starts)) : "",
          threats: threatsOf(found[uid]?.alerts || []),
        },
      ];
    }),
  );
};

/**
 * Тривоги в районах: ключ «Область|Назва район», значення { level: "red" | "yellow", part, changed }.
 * part — тривога лише в громаді чи місті цього району, а не в усьому районі.
 */
export const raionsFromAlerts = (alerts) => {
  const found = {};
  for (const alert of alerts) {
    if (alert.alert_type !== "air_raid" || alert.finished_at) continue;
    const title = alert.location_type === "raion" ? alert.location_title : alert.location_raion;
    const raion = title?.replace(/[’ʼ]/g, "'");
    const uid = uidByTitle(alert.location_oblast);
    if (!raion || !uid) continue;
    const key = `${REGION_BY_UID[uid]}|${raion}`;
    const next = {
      level: alert.alert_level === "yellow" ? "yellow" : "red",
      part: alert.location_type !== "raion",
      started: Date.parse(alert.started_at),
    };
    // Важливіша та, що на весь район, далі — червона, далі — давніша
    const rank = (a) => (a.part ? 0 : 2) + (a.level === "red" ? 1 : 0);
    const old = found[key];
    next.alerts = [...(old?.alerts || []), alert];
    if (old) old.alerts = next.alerts;
    if (!old || rank(next) > rank(old) || (rank(next) === rank(old) && next.started < old.started)) found[key] = next;
  }
  return Object.fromEntries(
    Object.entries(found).map(([key, { level, part, started, alerts: list }]) => [
      key,
      { level, part, changed: kyivStamp(started), threats: threatsOf(list) },
    ]),
  );
};

// Типи загроз (дрони, балістика…) з кількох тривог без повторів; немає — поле не додається
const threatsOf = (list) => {
  const types = [...new Set(list.flatMap((alert) => (alert.threats || []).map((threat) => threat.threat_type)))];
  return types.length ? types : undefined;
};

const fromAlertsInUa = async (token, previous) => {
  const headers = { Authorization: `Bearer ${token}` };
  if (previous?.lastModified) headers["If-Modified-Since"] = previous.lastModified;
  const res = await fetch(ALERTS_IN_UA_URL, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) });
  // 304 — дані не змінилися: беремо попередні, оновлюємо лише час перевірки
  if (res.status === 304 && previous?.lastModified) {
    const data = JSON.parse(previous.body);
    return { body: JSON.stringify({ ...data, cachedat: kyivStamp(Date.now()) }), lastModified: previous.lastModified };
  }
  if (!res.ok) throw new Error(`alerts.in.ua ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data?.alerts)) throw new Error("alerts.in.ua: unexpected response");
  return {
    body: JSON.stringify({ source: "alerts.in.ua", cachedat: kyivStamp(Date.now()), states: statesFromAlerts(data.alerts), raions: raionsFromAlerts(data.alerts) }),
    lastModified: res.headers.get("Last-Modified") || "",
  };
};

const fromUbilling = async () => {
  const res = await fetch(UBILLING_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`ubilling ${res.status}`);
  const data = await res.json();
  if (typeof data?.states !== "object") throw new Error("ubilling: unexpected response");
  return { body: JSON.stringify({ ...data, source: "ubilling.net.ua" }), lastModified: "" };
};

/**
 * Свіжі тривоги: { body (JSON для карти), lastModified }.
 * previous — попередня відповідь цієї ж функції (для If-Modified-Since).
 */
export const loadAirAlerts = async (token, previous) => {
  if (token) {
    try {
      return await fromAlertsInUa(token, previous);
    } catch (error) {
      // Є свіжі дані alerts.in.ua — краще віддати їх (це робить викликач), ніж перескочити
      // на ubilling без районів і жовтого рівня
      if (previous?.body.includes('"source":"alerts.in.ua"')) throw error;
      console.warn(`Тривоги: ${error.message} — беру ubilling.net.ua`);
    }
  }
  return fromUbilling();
};
