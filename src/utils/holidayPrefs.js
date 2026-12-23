// Які свята хоче бачити людина: вимкнені групи (традиція чи вид дня) та окремі сховані свята.
// Живе у prefsStore цього браузера одним рядком «g:islam,d:kurbanBairam»; порожній рядок — видно все.
// Доки людина нічого не вибрала (рядка немає), діє набір за мовою сайту.
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { usePrefValue } from "./betaFeatures.js";
import { removePref, setPref } from "./prefsStore.js";
import { FESTIVE_GROUPS } from "./festiveCalendar.js";

export const HOLIDAYS_HIDDEN_KEY = "holidays_hidden";
/** Подія, якою будь-яка частина сайту відкриває вікно вибору свят (слухає App.jsx). */
export const OPEN_HOLIDAY_PICKER_EVENT = "open-holiday-picker";
export const openHolidayPicker = () => window.dispatchEvent(new Event(OPEN_HOLIDAY_PICKER_EVENT));

export const FAITH_GROUPS = FESTIVE_GROUPS.filter((g) => g.faith).map((g) => g.id);
export const OTHER_GROUPS = FESTIVE_GROUPS.filter((g) => !g.faith).map((g) => g.id);

// Традиції, увімкнені спершу для кожної мови: найпоширеніший церковний календар або мусульманський.
// Це лише початковий набір. Мови без переважної з наших традицій (zh, ja, ko) починають без релігійних свят.
const WEST = ["christianWest"];
const ISLAM = ["islam"];
const NEW_STYLE = ["christianNew"];
export const FAITH_BY_LANG = {
  uk: ["christianNew", "christianOld"], // в Україні святкують за обома стилями
  bg: NEW_STYLE, ro: NEW_STYLE, el: NEW_STYLE,
  be: ["christianOld", "christianWest"], // у Білорусі вихідні обидва Різдва
  en: WEST, de: WEST, fr: WEST, es: WEST, it: WEST, pl: WEST, nl: WEST, pt: WEST, cs: WEST, hu: WEST,
  sv: WEST, fi: WEST, lt: WEST, qu: WEST,
  ar: ISLAM, fa: ISLAM, tr: ISLAM, so: ISLAM,
  zh: [], ja: [], ko: [],
};

/** Що сховано, доки людина не вибрала сама. Державні дні в календарі українські — спершу лише для української. */
export const defaultHidden = (lang) => {
  const code = String(lang || "uk").split("-")[0];
  const on = FAITH_BY_LANG[code] || [];
  const off = FAITH_GROUPS.filter((g) => !on.includes(g));
  return { groups: new Set(code === "uk" ? off : [...off, "state"]), days: new Set() };
};

export const parseHidden = (raw) => {
  const groups = new Set();
  const days = new Set();
  String(raw || "").split(",").forEach((part) => {
    if (part.startsWith("g:")) groups.add(part.slice(2));
    if (part.startsWith("d:")) days.add(part.slice(2));
  });
  return { groups, days };
};

export const serializeHidden = ({ groups, days }) =>
  [...[...groups].map((g) => `g:${g}`), ...[...days].map((d) => `d:${d}`)].join(",");

/** Свято видно, якщо його не сховали окремо й увімкнено хоч одну його групу (Великдень — і нового, і старого стилю). */
export const isHolidayShown = (event, { groups, days }) =>
  !days.has(event.key) && event.groups.some((g) => !groups.has(g));

/** Піст видно, якщо ввімкнено пости загалом і його традицію. */
export const FASTS_GROUP = "fasts";
export const isFastShown = (fast, hidden) => !hidden.groups.has(FASTS_GROUP) && isHolidayShown(fast, hidden);

/** Швидкі набори: які групи вимкнути. */
export const HOLIDAY_PRESETS = [
  { id: "all", off: [] },
  { id: "noFaith", off: FAITH_GROUPS },
  { id: "noState", off: ["state"] },
  { id: "none", off: [...FAITH_GROUPS, ...OTHER_GROUPS] },
];

export const activePreset = ({ groups, days }) =>
  days.size > 0
    ? null
    : HOLIDAY_PRESETS.find((p) => p.off.length === groups.size && p.off.every((g) => groups.has(g)))?.id ?? null;

export const saveHidden = (hidden) => setPref(HOLIDAYS_HIDDEN_KEY, serializeHidden(hidden));

/** Назад до набору за мовою сайту. */
export const resetHidden = () => removePref(HOLIDAYS_HIDDEN_KEY);

/** { hidden, byLang, isShown, isFastShown } — перемальовує компонент, щойно вибір змінився (і в іншій вкладці). */
export const useHolidayPrefs = () => {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const raw = usePrefValue(HOLIDAYS_HIDDEN_KEY, null);
  return useMemo(() => {
    const byLang = raw === null;
    const hidden = byLang ? defaultHidden(lang) : parseHidden(raw);
    return {
      hidden,
      byLang,
      isShown: (event) => isHolidayShown(event, hidden),
      isFastShown: (fast) => isFastShown(fast, hidden),
    };
  }, [raw, lang]);
};
