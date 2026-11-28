// Формат часу на всьому сайті (24 год чи 12 год з AM/PM). Вибір робиться в налаштуваннях (user.hour12),
// App кладе його сюди, а картки, карта й новини читають.
import { getPref, setPref } from "./prefsStore.js";
import { usePrefValue } from "./betaFeatures";

export const HOUR12_KEY = "time_format_12";

export const isHour12 = () => getPref(HOUR12_KEY) === "true";

export const setHour12 = (value) => setPref(HOUR12_KEY, value ? "true" : "false");

/** Перерендерює компонент, коли формат змінили. */
export const useHour12 = () => usePrefValue(HOUR12_KEY, "false") === "true";

const to12 = (hours, minutes) => `${hours % 12 || 12}:${minutes} ${hours < 12 ? "AM" : "PM"}`;

/** Замінює всі «ГГ:ХХ» у рядку на вибраний формат; решту тексту не чіпає. */
export const formatTime = (text, hour12 = isHour12()) =>
  !hour12 || typeof text !== "string"
    ? text
    : text.replace(/(?<![\d:])([01]?\d|2[0-3]):([0-5]\d)(?![\d:])(?!\s?[AP]M)/g, (_, h, m) => to12(Number(h), m));

/** Коротко для вузьких колонок: «15» або «3 PM». */
export const formatHourShort = (hour, hour12 = isHour12()) => {
  const h = Number(hour);
  return hour12 ? `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}` : String(h).padStart(2, "0");
};
