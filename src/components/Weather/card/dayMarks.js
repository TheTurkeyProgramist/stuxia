import {
  fastDayText, fastsOn, fastText, festiveEventsOn, festiveLabel,
} from "../../../utils/festiveCalendar.js";
import { fastColor } from "../../../utils/chartFasts.js";
import { ddmmFromIso, isWeekendIso } from "../../../utils/weatherText.js";
import i18n from "../../../i18n/i18n.js";

// Позначки дня: свята, пости, дні народження, вихідні, власні дати
export const createDayMarks = ({ isHolidayShown, isFastShown, isDarkMode, user, customDays }) => {
  const getWeatherDescription = (code) => {
    if (code === 0) return i18n.t("newsWeather.Weather.iasno");
    if (code >= 1 && code <= 3) return i18n.t("newsWeather.Weather.chastkovoKhmarno");
    if (code >= 45 && code <= 48) return i18n.t("newsWeather.Weather.tuman");
    if (code >= 51 && code <= 55) return i18n.t("newsWeather.Weather.dribnaSiaka");
    if (code >= 61 && code <= 65) return i18n.t("newsWeather.Weather.doshch");
    if (code >= 71 && code <= 77) return i18n.t("newsWeather.Weather.snih");
    if (code >= 80 && code <= 82) return i18n.t("newsWeather.Weather.shkvalnyiDoshch");
    if (code >= 95 && code <= 99) return i18n.t("newsWeather.Weather.hroza");
    return i18n.t("newsWeather.Weather.khmarno");
  };
  // Назви свят дня (спільний календар festiveCalendar.js), лише ті, які людина хоче бачити
  const holidayNameOn = (fullDate) =>
    fullDate ? festiveEventsOn(fullDate, isHolidayShown).map((e) => festiveLabel(i18n.t, e)).join(" · ") : "";

  // Пости дня: [{ …, dayNo, total }]
  const fastsOfDay = (fullDate) => (fullDate ? fastsOn(fullDate, isFastShown) : []);
  // Один піст за обома стилями — одна позначка: [{ name, title, details, color, dayNo }]
  const fastMarks = (fullDate) => {
    const fasts = fastsOfDay(fullDate);
    const lists = [...new Set(fasts.map((f) => f.name))].map((name) => fasts.filter((f) => f.name === name));
    return lists.map((list) => ({
      name: list[0].name,
      title: i18n.t(`ui.HolidayPicker.${list[0].name}`),
      details: list.map((f) => fastDayText(i18n.t, f)).join("; "),
      color: fastColor(list[0], isDarkMode),
      dayNo: list[0].dayNo,
    }));
  };
  // Пости всього прогнозу: по смужці на графіку й по рядку в «Рядках»; новий і старий стиль — окремо:
  // [{ key, name, title, short, color, days: [піст дня | undefined] }]
  const fastLanes = (list) => {
    const byDay = (list || []).map((d) => fastsOfDay(d.fullDate));
    return [...new Map(byDay.flat().map((f) => [f.key, f])).values()].map((fast) => ({
      key: fast.key,
      name: fast.name,
      title: fastText(i18n.t, fast),
      // «(новий стиль)» без назви й дужок
      short: fast.style ? i18n.t(`ui.HolidayPicker.${fast.style}`, { name: "" }).replace(/[()（）]/g, "").trim() : "",
      color: fastColor(fast, isDarkMode),
      days: byDay.map((fasts) => fasts.find((f) => f.key === fast.key)),
    }));
  };

  const isWeekend = (dayName) => {
    const name = dayName.toLowerCase();
    return name.includes("сб") || name.includes("нд");
  };

  const isBirthday = (dateStr) => {
    if (!user?.birthDate || !dateStr) return false;
    // user.birthDate: YYYY-MM-DD, dateStr: DD.MM
    const [, uMonth, uDay] = user.birthDate.split("-");
    const [dDay, dMonth] = dateStr.split(".");
    return (
      parseInt(uDay) === parseInt(dDay) && parseInt(uMonth) === parseInt(dMonth)
    );
  };

  const getDateType = (dateStr, dayName, fullDate) => {
    // Ключ «DD.MM» і вихідний — з ISO-дати, бо підписи дати/дня залежать від мови
    const ddmm = ddmmFromIso(fullDate) || dateStr;
    const holidayName = holidayNameOn(fullDate);
    const isWknd = fullDate ? isWeekendIso(fullDate) : isWeekend(dayName || "");
    const isBday = isBirthday(ddmm);
    const customDay = customDays.find((d) => d.date === fullDate);

    // Пріоритет: Свято > День народження > Custom > Вихідний
    if (holidayName) {
      return {
        type: "holiday",
        color: "#ff6666",
        label: holidayName + (isWknd ? " " + i18n.t("newsWeather.Weather.vykhidnyi") : ""),
      };
    }
    if (isBday) {
      return {
        type: "birthday",
        color: "#e066ff", 
        label: i18n.t("newsWeather.Weather.zDnemNarodzhennia"),
        isRainbow: true,
      };
    }
    if (customDay) {
      return { type: "custom", color: "#00bfff", label: customDay.reason };
    }
    if (isWknd) {
      return {
        type: "weekend",
        color: "#ff9966",
        label: i18n.t("newsWeather.Weather.vykhidnyi2"),
      };
    }
    return { type: "regular", color: null, label: "" };
  };

  const calculateCountdown = (fullDate) => {
    const now = new Date();
    const target = new Date(fullDate);
    target.setHours(0, 0, 0, 0); // Початок дня події

    const diff = target.getTime() - now.getTime();
    if (diff <= 0) return null;

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (days > 0) return i18n.t("newsWeather.Weather.zalyshylosDH", { days: days, hours: hours });
    return i18n.t("newsWeather.Weather.pochnetsiaZaH", { hours: hours });
  };

  return {
    getWeatherDescription, holidayNameOn, fastsOfDay, fastMarks, fastLanes, isWeekend, getDateType,
    calculateCountdown,
  };
};
