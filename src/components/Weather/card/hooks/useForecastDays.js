import { useState, useEffect, useRef, useMemo } from "react";
import { getPref, subscribePrefs } from "../../../../utils/prefsStore";
import { localNowKey } from "../../../../utils/dailyTips";
import {
  formatShortDate, formatWeekdayShort, getWeatherIcon, getWeatherSummaryText,
} from "../../../../utils/weatherText.js";
import { getWeatherIconSymbol } from "../../../../utils/weatherIcons.jsx";
import { fetchExtendedDays, pickExtensionDays } from "../../../../utils/extendedForecast";
import { formatDateLabel } from "../../../../utils/units.js";
import { EXTENDED_DAYS_PREF } from "../cardConstants.js";

// Список днів прогнозу: 16 днів, учорашній і дні 17–28
export const useForecastDays = ({ currentTimeString, card, units }) => {
  // currentTimeString змінюється щосекунди (годинник), тому для прогнозу
  // беремо "заморожений" час і оновлюємо його раз на 33 хв.
  const [forecastTimeString, setForecastTimeString] = useState(currentTimeString);
  const latestTimeStringRef = useRef(currentTimeString);
  latestTimeStringRef.current = currentTimeString;
  useEffect(() => {
    const timer = setInterval(
      () => setForecastTimeString(latestTimeStringRef.current),
      33 * 60 * 1000
    );
    return () => clearInterval(timer);
  }, []);

  // Минулий день (вчора) у 16-денному прогнозі показується лише з чекбоксом
  const [showPastDay, setShowPastDay] = useState(false);
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const isPastDay = (d) => Boolean(d?.fullDate) && d.fullDate < todayIso;
  // Дні 17–28: тенденція ансамблю ECMWF EC46 (Seasonal API Open-Meteo, безкоштовно).
  // Перемикач «28» спільний для всіх карток і запам'ятовується; за замовчуванням увімкнено
  const [showExtended, setShowExtended] = useState(() => getPref(EXTENDED_DAYS_PREF) !== "false");
  useEffect(
    () =>
      subscribePrefs((e) => {
        if (e?.detail?.key === EXTENDED_DAYS_PREF) setShowExtended(getPref(EXTENDED_DAYS_PREF) !== "false");
      }),
    [],
  );
  const [extendedRaw, setExtendedRaw] = useState([]);
  useEffect(() => {
    if (!showExtended || !Number.isFinite(card.lat) || !Number.isFinite(card.lon)) return undefined;
    const controller = new AbortController();
    fetchExtendedDays(card.lat, card.lon, controller.signal)
      .then(setExtendedRaw)
      .catch(() => {}); // без EC46 просто лишаються 16 днів
    return () => controller.abort();
  }, [showExtended, card.lat, card.lon]);
  const extendedDays = useMemo(() => {
    if (!showExtended || !extendedRaw.length) return [];
    const base = card.daily16 || card.daily || [];
    const lastDate = base.length ? base[base.length - 1]?.fullDate : null;
    const cityToday = localNowKey(card.utcOffsetSeconds).slice(0, 10);
    return pickExtensionDays(extendedRaw, lastDate, cityToday).map((x) => ({
      date: formatShortDate(x.fullDate),
      fullDate: x.fullDate,
      // «≈» видно в усіх виглядах (графік, таблиця, рядки, блоки): це тенденція, а не точний прогноз
      day: `${formatWeekdayShort(x.fullDate)} ≈`,
      temp_day: `${Math.round(x.tmax)}°C`,
      temp_night: `${Math.round(x.tmin)}°C`,
      uv_index: null,
      wind_speed: `${x.wind ?? 0} м/с`,
      wind_direction_10m: null,
      wind_gusts_max: x.gusts,
      precipitation_probability_max: x.precipProb ?? 0,
      rain_sum: x.precip ?? 0,
      precipitation_sum: x.precip ?? 0,
      snowfall_sum: x.snow,
      weather_code: x.code,
      is_day: 1,
      iconPlaceholder: getWeatherIcon(x.code, 1),
      iconSymbol: getWeatherIconSymbol(x.code, 1),
      description: getWeatherSummaryText(x.code, 1),
      extended: true,
      spread: { tmaxLo: x.tmaxLo, tmaxHi: x.tmaxHi, tminLo: x.tminLo, tminHi: x.tminHi },
    }));
  }, [showExtended, extendedRaw, card.daily16, card.daily, card.utcOffsetSeconds]);
  const dailyList = useMemo(() => {
    const all = card.daily16 || card.daily || [];
    const shown = showPastDay ? all : all.filter((d) => !(d?.fullDate && d.fullDate < todayIso));
    const list = extendedDays.length ? [...shown, ...extendedDays] : shown;
    // Формат підпису дня з «Одиниць»: 22.11 (за замовчуванням) або 22 лист
    if (units.date !== "month") return list;
    return list.map((d) => (d?.fullDate ? { ...d, date: formatDateLabel(d.fullDate, "month") } : d));
  }, [card.daily16, card.daily, showPastDay, todayIso, extendedDays, units.date]);
  // Чи є в даних учорашній день (інакше перемикач «вчора» не показуємо)
  const hasPastDay = (card.daily16 || card.daily || []).some(isPastDay);

  return {
    forecastTimeString, showPastDay, setShowPastDay, todayIso, isPastDay, showExtended, dailyList,
    hasPastDay,
  };
};
