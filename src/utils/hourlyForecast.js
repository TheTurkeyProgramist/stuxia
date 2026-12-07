import i18n from "../i18n/i18n.js";
import { dateLocale } from "./weatherText.js";
export const HOURLY_DAY_OPTIONS = [1, 2, 3, 5, 7];

export const getHourlyForecastItems = (hourly = [], { days = 1 } = {}) => {
  if (!Array.isArray(hourly)) return [];

  const safeDays = Number(days) > 0 ? Number(days) : 1;
  const maxItems = Math.min(safeDays * 24, hourly.length);

  return hourly.slice(0, maxItems);
};

const formatDayLabel = (dateLabel, index = 0) => {
  if (!dateLabel) return index === 0 ? i18n.t("newsWeather.hourlyForecast.sohodni") : i18n.t("newsWeather.hourlyForecast.den", { v0: index + 1 });

  const normalized = String(dateLabel).trim();
  const today = new Date();
  const baseDate = new Date(today);
  baseDate.setHours(0, 0, 0, 0);

  const [day, month] = normalized.split(".").map((part) => Number(part));
  if (day && month) {
    const candidate = new Date(today.getFullYear(), month - 1, day);
    const diffDays = Math.round((candidate - baseDate) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return i18n.t("newsWeather.hourlyForecast.sohodni2", { normalized: normalized });
    if (diffDays === 1) return i18n.t("newsWeather.hourlyForecast.zavtra", { normalized: normalized });
    if (diffDays === 2) return i18n.t("newsWeather.hourlyForecast.pisliazavtra", { normalized: normalized });

    const weekday = candidate.toLocaleDateString(dateLocale(), { weekday: "short" });
    return `${normalized} (${weekday})`;
  }

  return normalized;
};

// Лише слово з перекладу «{{normalized}} (Завтра)» → «Завтра» — без нових ключів у всіх мовах
const relativeWord = (key) => {
  const MARK = "\u0001";
  const word = String(i18n.t(key, { normalized: MARK }))
    .replace(MARK, "")
    .replace(/[()（）]/g, "")
    .trim();
  return word || null;
};

// Короткий підпис дня для вузького екрана: «Сьогодні», «Завтра», «Пн 08.12»
const formatDayShort = (dateLabel, index = 0) => {
  if (!dateLabel) return formatDayLabel(dateLabel, index);
  const normalized = String(dateLabel).trim();
  const [day, month] = normalized.split(".").map((part) => Number(part));
  if (!day || !month) return normalized;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const candidate = new Date(today.getFullYear(), month - 1, day);
  const diffDays = Math.round((candidate - today) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return i18n.t("newsWeather.hourlyForecast.sohodni");
  if (diffDays === 1) return relativeWord("newsWeather.hourlyForecast.zavtra") || normalized;

  const weekday = candidate.toLocaleDateString(dateLocale(), { weekday: "short" });
  const dm = normalized.split(".").slice(0, 2).join(".");
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${dm}`;
};

const DETAILED_DAYS = 1;
const THREE_HOUR_DAYS = 3;
const PART_OF_DAY_HOURS = [0, 6, 12, 18];

const getItemHour = (item) => {
  const hour = parseInt(String(item?.time ?? "").split(":")[0], 10);
  return Number.isNaN(hour) ? null : hour;
};

const PART_OF_DAY_NAMES = () => ({ 0: i18n.t("newsWeather.hourlyForecast.nich"), 6: i18n.t("newsWeather.hourlyForecast.ranok"), 12: i18n.t("newsWeather.hourlyForecast.den2"), 18: i18n.t("newsWeather.hourlyForecast.vechir") });
const SUM_FIELDS = ["precipitation", "snowfall", "evapotranspiration"];
const MAX_FIELDS = ["windNum", "wind_gusts_10m", "wind_gusts"];

// Одна відмітка на 6 годин: температура/стан — на початок проміжку,
// опади — сума, вітер і пориви — максимум за проміжок.
const aggregatePartsOfDay = (items) =>
  PART_OF_DAY_HOURS.map((start) => {
    const windowItems = items.filter((item) => {
      const hour = getItemHour(item);
      return hour !== null && hour >= start && hour < start + 6;
    });
    if (windowItems.length === 0) return null;

    const result = { ...windowItems[0], time: `${PART_OF_DAY_NAMES()[start]} ${String(start).padStart(2, "0")}:00` };

    SUM_FIELDS.forEach((field) => {
      const values = windowItems.map((i) => Number(i[field])).filter(Number.isFinite);
      if (values.length) result[field] = values.reduce((a, b) => a + b, 0);
    });
    MAX_FIELDS.forEach((field) => {
      const values = windowItems.map((i) => Number(i[field])).filter(Number.isFinite);
      if (values.length) result[field] = Math.max(...values);
    });

    return result;
  }).filter(Boolean);

// Завтра щогодини до цієї години включно, далі — кожні 3 год
const NEXT_DAY_HOURLY_UNTIL = 11;

// День 1: щогодини; день 2: щогодини до 11:00, потім кожні 3 год;
// день 3: кожні 3 год; далі: 00/06/12/18 (без графіка).
export const getHourlyForecastDetailGroups = (hourly = []) =>
  getHourlyForecastDayGroups(hourly).map((group, index) => {
    if (index < DETAILED_DAYS) return { ...group, chartAvailable: true };

    if (index < THREE_HOUR_DAYS) {
      const hourlyUntil = index === DETAILED_DAYS ? NEXT_DAY_HOURLY_UNTIL : -1;
      return {
        ...group,
        items: group.items.filter((item) => {
          const hour = getItemHour(item);
          return hour === null || hour <= hourlyUntil || hour % 3 === 0;
        }),
        chartAvailable: true,
      };
    }

    return { ...group, items: aggregatePartsOfDay(group.items), chartAvailable: false };
  });

export const getHourlyForecastDayGroups = (hourly = []) => {
  if (!Array.isArray(hourly) || hourly.length === 0) return [];

  const groups = [];
  const byDate = new Map();

  hourly.forEach((item, index) => {
    const label = item?.dateLabel || item?.date || "today";
    if (!byDate.has(label)) {
      byDate.set(label, []);
      groups.push({
        label,
        title: formatDayLabel(label, groups.length),
        short: formatDayShort(label, groups.length),
        items: [],
      });
    }
    byDate.get(label).push(item);
  });

  groups.forEach((group) => {
    group.items = byDate.get(group.label) || [];
  });

  return groups;
};
