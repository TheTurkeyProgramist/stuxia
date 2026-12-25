import React, { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { formatTime, useHour12 } from "../../utils/timeFormat.js";
import styled, { css, keyframes } from "styled-components";
import {
  WiDaySunny,
  WiNightClear,
  WiDayCloudy,
  WiNightAltCloudy,
  WiCloudy,
  WiFog,
  WiSprinkle,
  WiRain,
  WiSnow,
  WiShowers,
  WiThunderstorm,
} from "react-icons/wi";
import { GiMonclerJacket, GiTShirt, GiShorts } from "react-icons/gi";
import { MdPlace, MdAccessTime, MdClose, MdAir, MdWaterDrop, MdSpeed, MdWbSunny } from "react-icons/md";
import { TbUmbrella, TbUmbrellaOff, TbCloudOff, TbCalendarWeek, TbChartAreaLine } from "react-icons/tb";
import { FiAlertTriangle } from "react-icons/fi";
import { useCityAlert } from "../../utils/useCityAlert.js";
import { lockScroll } from "../../utils/scrollLock.js";

import i18n from "../../i18n/i18n.js";
import { displayPlace, useShortPlaceNames } from "../../utils/placeName.js";
import { makeFormatters } from "../../utils/units.js";
import { useMapUnits } from "../ClimateMap/useMapUnits.js";
// Коротка погода одразу під пошуком: «+6° · Хмарно · Дощу не буде · Вдягніть куртку і шарф».
// Дані — з картки погоди, яку App уже завантажив (без окремого запиту до API).

const RAIN_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]);
const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);
const STORM_CODES = new Set([95, 96, 99]);
const isWetCode = (code) => RAIN_CODES.has(code) || SNOW_CODES.has(code) || STORM_CODES.has(code);

// Скільки годин наперед дивимось, чи будуть опади
const LOOKAHEAD_HOURS = 12;
// З якої ймовірності вважаємо, що опади «можливі»
const WET_PROBABILITY = 40;

// Скільки чекаємо прогноз, перш ніж показати «Не вдалося завантажити погоду»
const LOAD_TIMEOUT_MS = 10000;
// Як часто міняється рядок під містом (температура → стан → опади → одяг)
const TICKER_MS = 4000;

// Що показувати в рядку під містом — вибір людини, пам'ятаємо між візитами.
// mode: "rotate" — по черзі все з shown; "single" — завжди лише single
const TICKER_KEY = "quickWeatherTicker";
const TICKER_ITEMS = ["temp", "condition", "alert", "precip", "outfit", "time", "wind", "humidity", "pressure", "uv"];
const DEFAULT_TICKER = { mode: "rotate", shown: ["temp", "condition", "alert", "precip", "outfit"], single: "temp" };
const readTicker = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(TICKER_KEY) || "null");
    if (saved && typeof saved === "object") {
      return {
        mode: saved.mode === "single" ? "single" : "rotate",
        shown: Array.isArray(saved.shown) ? saved.shown.filter((k) => TICKER_ITEMS.includes(k)) : DEFAULT_TICKER.shown,
        single: TICKER_ITEMS.includes(saved.single) ? saved.single : DEFAULT_TICKER.single,
      };
    }
  } catch {
    /* зіпсований запис або немає доступу до сховища */
  }
  return DEFAULT_TICKER;
};
const saveTicker = (value) => {
  try {
    localStorage.setItem(TICKER_KEY, JSON.stringify(value));
  } catch {
    /* приватний режим — просто не запам'ятовуємо */
  }
};

const isOffline = () => typeof navigator !== "undefined" && navigator.onLine === false;

// Пункт у списку міст, що відкриває пошук для додавання нового
export const ADD_CITY_OPTION = "__add_city";

export const conditionText = (code, isDay = 1) => {
  if (code === 0) return isDay ? i18n.t("newsWeather.QuickWeather.iasno") : i18n.t("newsWeather.QuickWeather.iasnaNich");
  if (code === 1) return i18n.t("newsWeather.QuickWeather.perevazhnoIasno");
  if (code === 2) return i18n.t("newsWeather.QuickWeather.minlyvaKhmarnist");
  if (code === 3) return i18n.t("newsWeather.QuickWeather.khmarno");
  if (code === 45 || code === 48) return i18n.t("newsWeather.QuickWeather.tuman");
  if (code >= 51 && code <= 57) return i18n.t("newsWeather.QuickWeather.mriaka");
  if (code >= 61 && code <= 67) return i18n.t("newsWeather.QuickWeather.doshch");
  if (code >= 71 && code <= 77) return i18n.t("newsWeather.QuickWeather.snih");
  if (code >= 80 && code <= 82) return i18n.t("newsWeather.QuickWeather.zlyva");
  if (code === 85 || code === 86) return i18n.t("newsWeather.QuickWeather.snihopad");
  if (code >= 95) return i18n.t("newsWeather.QuickWeather.hroza");
  return i18n.t("newsWeather.QuickWeather.khmarno");
};

// Іконка погоди і її колір
const conditionIcon = (code, isDay = 1) => {
  if (code === 0) return isDay ? { Icon: WiDaySunny, color: "#fbbf24" } : { Icon: WiNightClear, color: "#fde68a" };
  if (code === 1 || code === 2)
    return isDay ? { Icon: WiDayCloudy, color: "#fcd34d" } : { Icon: WiNightAltCloudy, color: "#cbd5e1" };
  if (code === 45 || code === 48) return { Icon: WiFog, color: "#94a3b8" };
  if (SNOW_CODES.has(code)) return { Icon: WiSnow, color: "#bae6fd" };
  if (STORM_CODES.has(code)) return { Icon: WiThunderstorm, color: "#a78bfa" };
  if (code >= 51 && code <= 57) return { Icon: WiSprinkle, color: "#7dd3fc" };
  if (code >= 80 && code <= 82) return { Icon: WiShowers, color: "#60a5fa" };
  if (RAIN_CODES.has(code)) return { Icon: WiRain, color: "#60a5fa" };
  return { Icon: WiCloudy, color: "#cbd5e1" };
};

const formatTemp = (value) => {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return "—";
  return `${n > 0 ? "+" : ""}${n}°`;
};

// «HH:MM» зараз за часом міста
const cityTime = (utcOffsetSeconds) =>
  Number.isFinite(utcOffsetSeconds)
    ? new Date(Date.now() + utcOffsetSeconds * 1000).toISOString().slice(11, 16)
    : null;

// «YYYY-MM-DDTHH» зараз у часовому поясі міста (fullTime погодинного ряду — місцевий час міста)
const cityHourKey = (utcOffsetSeconds) => {
  if (Number.isFinite(utcOffsetSeconds)) {
    return new Date(Date.now() + utcOffsetSeconds * 1000).toISOString().slice(0, 13);
  }
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}`;
};

// Рядок про опади на найближчі години. kind: "rain" | "snow" | "storm" | null
export const getPrecipitationLine = (card) => {
  const nowKey = cityHourKey(card?.utcOffsetSeconds);
  const upcoming = (card?.hourly || [])
    .filter((h) => typeof h?.fullTime === "string" && h.fullTime.slice(0, 13) >= nowKey)
    .slice(0, LOOKAHEAD_HOURS);
  if (upcoming.length === 0) return null;

  const isWetHour = (h) => (h.precipitation_probability ?? 0) >= WET_PROBABILITY || isWetCode(h.weather_code);
  // Зараз ллє чи сніжить, а далі опадів не очікується: «зараз дощ» поруч із «дощу не буде» виглядало б суперечністю
  const currentCode = card?.current?.weather_code;
  if (isWetCode(currentCode) && !upcoming.slice(1).some(isWetHour)) {
    const kind = STORM_CODES.has(currentCode) ? "storm" : SNOW_CODES.has(currentCode) ? "snow" : "rain";
    const text = {
      storm: i18n.t("newsWeather.QuickWeather.hrozaZakinchytsia"),
      snow: i18n.t("newsWeather.QuickWeather.snihZakinchytsia"),
      rain: i18n.t("newsWeather.QuickWeather.doshchZakinchytsia"),
    }[kind];
    return { wet: true, kind, text };
  }
  const wetIndex = upcoming.findIndex(isWetHour);
  if (wetIndex === -1) {
    const cold = (card?.current?.tempNum ?? 10) <= 0;
    return { wet: false, kind: null, text: i18n.t(cold ? "newsWeather.QuickWeather.noPrecipHours" : "newsWeather.QuickWeather.noRainHours", { length: upcoming.length }) };
  }

  const hour = upcoming[wetIndex];
  const code = hour.weather_code;
  const kind = STORM_CODES.has(code)
    ? "storm"
    : SNOW_CODES.has(code) || (!RAIN_CODES.has(code) && (hour.tempNum ?? 5) <= 0)
      ? "snow"
      : "rain";
  const words = {
    storm: { now: i18n.t("newsWeather.QuickWeather.zarazHroza"), later: i18n.t("newsWeather.QuickWeather.hrozaMozhlyva") },
    snow: { now: i18n.t("newsWeather.QuickWeather.zarazSnih"), later: i18n.t("newsWeather.QuickWeather.snihMozhlyvyi") },
    rain: { now: i18n.t("newsWeather.QuickWeather.zarazDoshch"), later: i18n.t("newsWeather.QuickWeather.doshchMozhlyvyi") },
  }[kind];
  const chance = hour.precipitation_probability ? ` (${hour.precipitation_probability}%)` : "";
  if (wetIndex === 0 && isWetCode(card?.current?.weather_code)) return { wet: true, kind, text: words.now };
  return { wet: true, kind, text: i18n.t("newsWeather.QuickWeather.o", { later: words.later, time: formatTime(hour.time), chance: chance }) };
};

// Найближча доба кроком у 3 години: 6 точок (час, іконка, температура)
const HOUR_STRIP_COUNT = 8;
const HOUR_STRIP_STEP = 3;
export const getHourStrip = (card) => {
  const nowKey = cityHourKey(card?.utcOffsetSeconds);
  const upcoming = (card?.hourly || []).filter(
    (h) => typeof h?.fullTime === "string" && h.fullTime.slice(0, 13) > nowKey,
  );
  const out = [];
  // Перша точка — через HOUR_STRIP_STEP год, щоб не дублювати «зараз»
  for (let i = HOUR_STRIP_STEP - 1; i < upcoming.length && out.length < HOUR_STRIP_COUNT; i += HOUR_STRIP_STEP) {
    out.push(upcoming[i]);
  }
  return out;
};

// Графік на добу: погодинно, 24 точки після поточної години
const DAY_CHART_HOURS = 24;
const getDayHours = (card) => {
  const nowKey = cityHourKey(card?.utcOffsetSeconds);
  return (card?.hourly || [])
    .filter((h) => typeof h?.fullTime === "string" && h.fullTime.slice(0, 13) >= nowKey && Number.isFinite(h.tempNum))
    .slice(0, DAY_CHART_HOURS);
};

// Крива температури + стовпчики ймовірності опадів. SVG розтягується на всю висоту блоку
// (preserveAspectRatio="none"), тому підписи — звичайним HTML поверх, у відсотках.
const DayChart = ({ hours, isDarkMode, hour12 }) => {
  if (hours.length < 2) return null;
  const temps = hours.map((h) => h.tempNum);
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  const span = Math.max(max - min, 4);
  const mid = (max + min) / 2;
  const lo = mid - span / 2;
  // Крива займає верхні ~70%, низ — під стовпчики опадів
  const x = (i) => (i / (hours.length - 1)) * 100;
  const y = (t) => 12 + (1 - (t - lo) / span) * 56;
  const line = hours.map((h, i) => `${i ? "L" : "M"}${x(i).toFixed(2)},${y(h.tempNum).toFixed(2)}`).join(" ");
  const area = `${line} L100,100 L0,100 Z`;
  const iMax = temps.indexOf(max);
  const iMin = temps.indexOf(min);
  const barW = 100 / hours.length;
  const marks = [iMax, iMin].filter((v, i, a) => a.indexOf(v) === i);
  const gradId = isDarkMode ? "qw-day-grad-dark" : "qw-day-grad-light";
  return (
    <DayChartBox $isDarkMode={isDarkMode} aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity={isDarkMode ? 0.35 : 0.3} />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </linearGradient>
        </defs>
        {hours.map((h, i) => {
          const p = h.precipitation_probability ?? 0;
          if (p <= 0) return null;
          const hgt = (p / 100) * 28;
          return (
            <rect
              key={h.fullTime}
              x={i * barW + barW * 0.15}
              y={100 - hgt}
              width={barW * 0.7}
              height={hgt}
              fill="#38bdf8"
              opacity={p >= WET_PROBABILITY ? 0.75 : 0.35}
            />
          );
        })}
        <path d={area} fill={`url(#${gradId})`} />
        <path d={line} fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {marks.map((i) => (
        <span
          key={i}
          className="mark"
          style={{ left: `${x(i)}%`, top: `${y(temps[i])}%` }}
          data-edge={i === 0 ? "start" : i === hours.length - 1 ? "end" : undefined}
        >
          <i />
          <b>{formatTemp(temps[i])}</b>
          <small>{formatTime(hours[i].time, hour12)}</small>
        </span>
      ))}
    </DayChartBox>
  );
};

const joinUk = (list) =>
  list.length <= 1 ? list.join("") : i18n.t("newsWeather.QuickWeather.i", { v0: list.slice(0, -1).join(", "), v1: list[list.length - 1] });

/**
 * Що вдягнути — за температурою «відчувається» (враховує вітер і вологість), опадами, вітром і УФ.
 * Повертає { Icon, text } або null.
 */
export const getOutfitAdvice = (card, precipitation) => {
  const current = card?.current;
  if (!current) return null;
  const feelsRaw = parseFloat(current.feels_like);
  const feels = Number.isFinite(feelsRaw) ? feelsRaw : Number(current.tempNum);
  if (!Number.isFinite(feels)) return null;

  const wind = Number(current.windNum) || 0;
  const uv = Number(current.uv_index) || 0;
  const isDay = current.is_day ?? 1;

  let Icon = GiMonclerJacket;
  let wear;
  if (feels <= -10) {
    wear = [i18n.t("newsWeather.QuickWeather.pukhovyk"), i18n.t("newsWeather.QuickWeather.shapku"), i18n.t("newsWeather.QuickWeather.sharf"), i18n.t("newsWeather.QuickWeather.rukavytsi")];
  } else if (feels <= 0) {
    wear = [i18n.t("newsWeather.QuickWeather.tepluKurtku"), i18n.t("newsWeather.QuickWeather.shapku"), i18n.t("newsWeather.QuickWeather.sharf"), i18n.t("newsWeather.QuickWeather.rukavytsi")];
  } else if (feels <= 7) {
    wear = feels <= 4 ? [i18n.t("newsWeather.QuickWeather.kurtku"), i18n.t("newsWeather.QuickWeather.shapku"), i18n.t("newsWeather.QuickWeather.sharf")] : [i18n.t("newsWeather.QuickWeather.kurtku"), i18n.t("newsWeather.QuickWeather.sharf")];
  } else if (feels <= 14) {
    wear = [wind >= 8 ? i18n.t("newsWeather.QuickWeather.vitrovku") : i18n.t("newsWeather.QuickWeather.lehkuKurtku"), i18n.t("newsWeather.QuickWeather.svetrChyKhudi")];
  } else if (feels <= 20) {
    Icon = GiTShirt;
    wear = [wind >= 8 ? i18n.t("newsWeather.QuickWeather.vitrovku") : i18n.t("newsWeather.QuickWeather.koftu"), i18n.t("newsWeather.QuickWeather.lonhsliv")];
  } else {
    Icon = feels >= 25 ? GiShorts : GiTShirt;
    wear = feels >= 25 ? [i18n.t("newsWeather.QuickWeather.futbolku"), i18n.t("newsWeather.QuickWeather.shorty")] : [i18n.t("newsWeather.QuickWeather.futbolku")];
  }

  const take = [];
  if (precipitation?.wet) {
    take.push(precipitation.kind === "snow" ? i18n.t("newsWeather.QuickWeather.nepromokneVzuttia") : i18n.t("newsWeather.QuickWeather.parasoliu"));
  }
  if (isDay && uv >= 6 && feels > 15) take.push(i18n.t("newsWeather.QuickWeather.sontsezakhysniOkuliary"));

  let text = i18n.t("newsWeather.QuickWeather.vdiahnit", { v0: joinUk(wear) });
  if (take.length) text += i18n.t("newsWeather.QuickWeather.vizmit", { v0: joinUk(take) });
  return { Icon, text };
};

const QuickWeather = ({ card, cities = [], isDarkMode, onOpen, onSelectCity, onRetry }) => {
  const hasData = Boolean(card?.current);
  const shortNames = useShortPlaceNames();
  const hour12 = useHour12();
  // Спільні одиниці вимірювання (ті самі, що в картках погоди)
  const [units] = useMapUnits();
  const cityAlert = useCityAlert(card?.lat, card?.lon);
  // Прогноз не прийшов за LOAD_TIMEOUT_MS (або немає інтернету) — показуємо помилку замість вічного «Завантажуємо…»
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [offline, setOffline] = useState(isOffline);
  // «Розгорнути» — модалка з усією погодою і вибором, що показувати в рядку
  const [modalOpen, setModalOpen] = useState(false);
  const [tickerPrefs, setTickerPrefs] = useState(readTicker);
  const updateTicker = useCallback((patch) => {
    setTickerPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveTicker(next);
      return next;
    });
  }, []);

  // Esc закриває модалку
  useEffect(() => {
    if (!modalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    document.addEventListener("keydown", onKey);
    // Сторінка під модалкою не прокручується — інакше два скролбари.
    // scrollbar-gutter тримає місце скролбара сайту, щоб сторінка під модалкою не стрибала вбік.
    const html = document.documentElement;
    const prevGutter = html.style.scrollbarGutter;
    html.style.scrollbarGutter = "stable";
    const unlock = lockScroll();
    return () => {
      document.removeEventListener("keydown", onKey);
      unlock();
      html.style.scrollbarGutter = prevGutter;
    };
  }, [modalOpen]);

  // Рядок під містом: по черзі показуємо різну інфу (якщо вибрано більше одного)
  const [tickerIndex, setTickerIndex] = useState(0);
  const rotating = hasData && tickerPrefs.mode === "rotate" && tickerPrefs.shown.length > 1;
  useEffect(() => {
    if (!rotating) return undefined;
    const timer = setInterval(() => setTickerIndex((n) => n + 1), TICKER_MS);
    return () => clearInterval(timer);
  }, [rotating]);

  // Раз на 15 с перемальовуємось, щоб місцевий час міста не відставав
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (hasData) {
      setFailed(false);
      return undefined;
    }
    if (isOffline()) {
      setFailed(true);
      return undefined;
    }
    const timer = setTimeout(() => setFailed(true), LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [hasData, attempt]);

  const handleRetry = useCallback(() => {
    setOffline(isOffline());
    setFailed(false);
    setAttempt((n) => n + 1);
    onRetry?.();
  }, [onRetry]);

  // Інтернет зник / з'явився: одразу показуємо помилку або самі пробуємо ще раз
  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => {
      setOffline(false);
      if (!hasData) handleRetry();
    };
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, [hasData, handleRetry]);

  if (!hasData && (failed || offline)) {
    return (
      <Box $isDarkMode={isDarkMode} role="alert">
        <Body as="div">
          <WeatherIcon aria-hidden="true" style={{ color: "#94a3b8", fontSize: 26, margin: 0 }}>
            <TbCloudOff />
          </WeatherIcon>
          <Main>
            <Line>
              <strong>{i18n.t("newsWeather.QuickWeather.neVdalosiaZavantazhytyPohodu")}</strong>
            </Line>
            <Line>
              <Muted $isDarkMode={isDarkMode}>
                {offline ? i18n.t("newsWeather.QuickWeather.nemaieZiednanniaZInternetom") : i18n.t("newsWeather.QuickWeather.servisProhnozuNeVidpovidaie")}
              </Muted>
            </Line>
          </Main>
          <RetryButton type="button" $isDarkMode={isDarkMode} onClick={handleRetry}>
            {i18n.t("newsWeather.QuickWeather.sprobuvatyShche")}
          </RetryButton>
        </Body>
      </Box>
    );
  }

  if (!hasData) {
    return (
      <Box $isDarkMode={isDarkMode} $loading aria-busy="true" aria-label={i18n.t("newsWeather.QuickWeather.zavantazhuiemoPohodu")}>
        <Body as="div">
          <WeatherIcon aria-hidden="true" style={{ color: "#cbd5e1" }}>
            <WiDayCloudy />
          </WeatherIcon>
          <Main>
            <Line>
              <Muted $isDarkMode={isDarkMode}>{i18n.t("newsWeather.QuickWeather.zavantazhuiemoPohodu2")}</Muted>
            </Line>
          </Main>
        </Body>
      </Box>
    );
  }

  const { current } = card;
  const code = Number(current.weather_code ?? 3);
  const isDay = current.is_day ?? 1;
  const tempValue = current.tempNum ?? parseFloat(current.temp);
  const temp = formatTemp(tempValue);
  const feelsValue = parseFloat(current.feels_like);
  const feels = Number.isFinite(feelsValue) && Math.round(feelsValue) !== Math.round(tempValue)
    ? formatTemp(feelsValue)
    : null;
  const condition = conditionText(code, isDay);
  const { Icon: ConditionIcon, color: conditionColor } = conditionIcon(code, isDay);
  const precipitation = getPrecipitationLine(card);
  const outfit = getOutfitAdvice(card, precipitation);
  const hours = getHourStrip(card);
  const dayHours = getDayHours(card);
  const fmt = makeFormatters(units);
  // Додаткові показники для широкого екрана; чого немає в даних — не показуємо
  const details = [
    { key: "wind", Icon: MdAir, label: i18n.t("newsWeather.Weather.viter"), value: current.windNum != null && fmt.wind(current.windNum) },
    { key: "humidity", Icon: MdWaterDrop, label: i18n.t("newsWeather.Weather.volohist"), value: current.humidity },
    { key: "pressure", Icon: MdSpeed, label: i18n.t("newsWeather.Weather.tysk"), value: current.pressure != null && fmt.pressure(current.pressure) },
    { key: "uv", Icon: MdWbSunny, label: i18n.t("newsWeather.Weather.ufIndeks"), value: current.uv_index },
  ].filter((d) => d.value !== false && d.value != null && d.value !== "" && d.value !== "—");
  const place = card.locationName || i18n.t("newsWeather.QuickWeather.vashaLokatsiia");
  const selectedId = String(card.id);
  const localTime = cityTime(card.utcOffsetSeconds);
  const optionLabel = (label) => displayPlace(label, shortNames, cities.map((c) => c.label));

  // Усе, що можна показати в рядку під містом (і в списку налаштувань у модалці)
  const mutedColor = isDarkMode ? "rgba(244,247,251,0.85)" : "#3c4350";
  const detailItem = (key) => {
    const d = details.find((x) => x.key === key);
    return d && { Icon: d.Icon, color: mutedColor, text: `${d.label}: ${d.value}` };
  };
  const tickerSources = {
    temp: { Icon: ConditionIcon, color: conditionColor, text: temp, strong: true },
    condition: { Icon: ConditionIcon, color: conditionColor, text: feels ? `${condition} ${i18n.t("newsWeather.QuickWeather.vidchuvaietsia")} ${feels}` : condition },
    alert: cityAlert && {
      Icon: FiAlertTriangle,
      color: cityAlert.level === "red" ? (isDarkMode ? "#ff6b6b" : "#b91c1c") : isDarkMode ? "#ffd93b" : "#854d0e",
      text: cityAlert.title,
    },
    precip: precipitation && {
      Icon: precipitation.wet ? TbUmbrella : TbUmbrellaOff,
      color: precipitation.wet ? (isDarkMode ? "#7dd3fc" : "#0369a1") : isDarkMode ? "#86efac" : "#15803d",
      text: precipitation.text,
    },
    outfit: outfit && { Icon: outfit.Icon, color: isDarkMode ? "#fde68a" : "#92400e", text: outfit.text },
    time: localTime && {
      Icon: MdAccessTime,
      color: mutedColor,
      text: i18n.t("newsWeather.QuickWeather.mistsevyiChas", { time: formatTime(localTime, hour12) }),
    },
    wind: detailItem("wind"),
    humidity: detailItem("humidity"),
    pressure: detailItem("pressure"),
    uv: detailItem("uv"),
  };
  const tickerLabels = {
    temp: i18n.t("newsWeather.QuickWeather.itemTemp"),
    condition: i18n.t("newsWeather.QuickWeather.itemCondition"),
    alert: i18n.t("newsWeather.QuickWeather.itemAlert"),
    precip: i18n.t("newsWeather.QuickWeather.itemPrecip"),
    outfit: i18n.t("newsWeather.QuickWeather.itemOutfit"),
    time: i18n.t("newsWeather.QuickWeather.itemTime"),
    wind: i18n.t("newsWeather.Weather.viter"),
    humidity: i18n.t("newsWeather.Weather.volohist"),
    pressure: i18n.t("newsWeather.Weather.tysk"),
    uv: i18n.t("newsWeather.Weather.ufIndeks"),
  };
  // Те, що зараз іде в рядок; чого немає в даних (напр. тривоги) — пропускаємо, а порожньо — температура
  const tickerKeys = (tickerPrefs.mode === "single" ? [tickerPrefs.single] : tickerPrefs.shown).filter((k) => tickerSources[k]);
  const ticker = (tickerKeys.length ? tickerKeys : ["temp"]).map((key) => ({ key, ...tickerSources[key] }));
  const tick = ticker[tickerIndex % ticker.length];

  const handleCityChange = (e) => {
    const value = e.target.value;
    if (value === ADD_CITY_OPTION) {
      // Не лишаємо «Додати…» вибраним у списку
      e.target.value = selectedId;
    }
    onSelectCity?.(value);
  };

  const forecastLabel = i18n.t("newsWeather.QuickWeather.prohnoz").replace(/\s*[↓↑]\s*$/, "");

  return (
    <Box $isDarkMode={isDarkMode}>
      <Head>
        <CityPicker $isDarkMode={isDarkMode}>
          <MdPlace aria-hidden="true" className="pin" />
          <select value={selectedId} onChange={handleCityChange} aria-label={i18n.t("newsWeather.QuickWeather.mistoDliaKorotkoiPohody")}>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {optionLabel(city.label)}
              </option>
            ))}
            {!cities.some((city) => city.id === selectedId) && <option value={selectedId}>{displayPlace(place, shortNames)}</option>}
            <option value={ADD_CITY_OPTION}>{i18n.t("newsWeather.QuickWeather.dodatyInsheMisto")}</option>
          </select>
        </CityPicker>
        <TileButton type="button" $isDarkMode={isDarkMode} $accent onClick={onOpen}>
          <TbCalendarWeek aria-hidden="true" />
          {/* стрілка «↓» з перекладу тут зайва — є іконка */}
          <span>{forecastLabel}</span>
        </TileButton>
        <TileButton type="button" $isDarkMode={isDarkMode} onClick={() => setModalOpen(true)} aria-haspopup="dialog">
          <TbChartAreaLine aria-hidden="true" />
          <span>{i18n.t("newsWeather.QuickWeather.todayButton")}</span>
        </TileButton>
      </Head>

      <MiniNow
        type="button"
        onClick={() => setModalOpen(true)}
        aria-label={(cityAlert ? `${cityAlert.title}. ` : "") + `${temp}, ${condition}`}
        title={tick.text}
      >
        <MiniSlide key={tick.key} aria-hidden="true" style={tick.strong ? undefined : { color: tick.color }}>
          <tick.Icon style={{ color: tick.color }} />
          {tick.strong ? <strong>{tick.text}</strong> : <span>{tick.text}</span>}
        </MiniSlide>
      </MiniNow>

      {modalOpen && createPortal(
        <ModalBackdrop
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <ModalDialog role="dialog" aria-modal="true" aria-labelledby="quick-weather-title" $isDarkMode={isDarkMode}>
            <ModalHeader $isDarkMode={isDarkMode}>
              <div>
                <h2 id="quick-weather-title">
                  <MdPlace aria-hidden="true" className="pin" />
                  {displayPlace(place, shortNames)}
                </h2>
                {localTime && (
                  <LocalTime $isDarkMode={isDarkMode}>
                    <MdAccessTime aria-hidden="true" />
                    {i18n.t("newsWeather.QuickWeather.mistsevyiChas", { time: formatTime(localTime, hour12) })}
                  </LocalTime>
                )}
              </div>
              <ModalClose
                type="button"
                $isDarkMode={isDarkMode}
                onClick={() => setModalOpen(false)}
                aria-label={i18n.t("common.close")}
                title={i18n.t("common.close")}
              >
                <MdClose aria-hidden="true" />
              </ModalClose>
            </ModalHeader>

            {/* Альбомна орієнтація: зліва погода, справа — що показувати в рядку */}
            <ModalBody>
            <ModalColumn>
            <ModalNow>
              <WeatherIcon aria-hidden="true" style={{ color: conditionColor, fontSize: 52 }}>
                <ConditionIcon />
              </WeatherIcon>
              <Temp style={{ fontSize: 34 }}>{temp}</Temp>
              <Line $wrap style={{ fontSize: 15 }}>
                <strong>{condition}</strong>
                {feels && <Muted $isDarkMode={isDarkMode}> {i18n.t("newsWeather.QuickWeather.vidchuvaietsia")} {feels}</Muted>}
              </Line>
            </ModalNow>

            <ModalLines>
              {cityAlert && (
                <AlertLine $level={cityAlert.level} $isDarkMode={isDarkMode} role="status" title={i18n.t("climateMap.styxia.alertsDisclaimer")}>
                  <FiAlertTriangle aria-hidden="true" />
                  <span>
                    {cityAlert.title}
                    {cityAlert.details && ` · ${cityAlert.details}`}
                  </span>
                </AlertLine>
              )}
              {precipitation && (
                <Precip $wet={precipitation.wet} $isDarkMode={isDarkMode}>
                  {precipitation.wet ? <TbUmbrella aria-hidden="true" /> : <TbUmbrellaOff aria-hidden="true" />}
                  <span>{precipitation.text}</span>
                </Precip>
              )}
              {outfit && (
                <Outfit $isDarkMode={isDarkMode}>
                  <outfit.Icon aria-hidden="true" />
                  <span>{outfit.text}</span>
                </Outfit>
              )}
              {details.length > 0 && (
                <ModalDetails $isDarkMode={isDarkMode}>
                  {details.map(({ key, Icon, label, value }) => (
                    <span key={key}>
                      <Icon aria-hidden="true" />
                      {label}: <strong>{value}</strong>
                    </span>
                  ))}
                </ModalDetails>
              )}
            </ModalLines>

            {hours.length > 0 && (
              <ModalSection $bottom>
                <h3>{i18n.t("newsWeather.QuickWeather.hoursTitle")}</h3>
                <DayChart hours={dayHours} isDarkMode={isDarkMode} hour12={hour12} />
                <ModalHours $isDarkMode={isDarkMode}>
                  {hours.map((h) => {
                    const { Icon: HourIcon, color } = conditionIcon(h.weather_code, h.is_day);
                    const wet = (h.precipitation_probability ?? 0) >= WET_PROBABILITY;
                    return (
                      <HourItem key={h.fullTime} $isDarkMode={isDarkMode}>
                        <span className="time">{formatTime(h.time, hour12)}</span>
                        <HourIcon style={{ color }} aria-hidden="true" />
                        <span className="temp">{formatTemp(h.tempNum)}</span>
                        {wet && <span className="rain">{h.precipitation_probability}%</span>}
                      </HourItem>
                    );
                  })}
                </ModalHours>
              </ModalSection>
            )}
            </ModalColumn>

            <ModalColumn>
            <ModalSection $first>
              <h3>{i18n.t("newsWeather.QuickWeather.tickerTitle")}</h3>
              <ModeSwitch $isDarkMode={isDarkMode} role="radiogroup" aria-label={i18n.t("newsWeather.QuickWeather.tickerTitle")}>
                {["rotate", "single"].map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="radio"
                    aria-checked={tickerPrefs.mode === mode}
                    onClick={() => {
                      updateTicker({ mode });
                      setTickerIndex(0);
                    }}
                  >
                    {mode === "rotate" ? i18n.t("newsWeather.QuickWeather.tickerRotate") : i18n.t("newsWeather.QuickWeather.tickerSingle")}
                  </button>
                ))}
              </ModeSwitch>
              <Muted $isDarkMode={isDarkMode} as="p" style={{ margin: "6px 0 8px", fontSize: 13 }}>
                {tickerPrefs.mode === "rotate"
                  ? i18n.t("newsWeather.QuickWeather.tickerRotateHint")
                  : i18n.t("newsWeather.QuickWeather.tickerSingleHint")}
              </Muted>
              <TickerList $isDarkMode={isDarkMode}>
                {TICKER_ITEMS.map((key) => {
                  const source = tickerSources[key];
                  const single = tickerPrefs.mode === "single";
                  const checked = single ? tickerPrefs.single === key : tickerPrefs.shown.includes(key);
                  const ItemIcon = source?.Icon;
                  return (
                    <li key={key}>
                      <label>
                        <input
                          type={single ? "radio" : "checkbox"}
                          name="quick-weather-ticker"
                          checked={checked}
                          onChange={() => {
                            setTickerIndex(0);
                            if (single) {
                              updateTicker({ single: key });
                            } else {
                              // порядок — як у списку, а не як натискали
                              const shown = checked
                                ? tickerPrefs.shown.filter((k) => k !== key)
                                : TICKER_ITEMS.filter((k) => k === key || tickerPrefs.shown.includes(k));
                              updateTicker({ shown });
                            }
                          }}
                        />
                        <span className="icon" aria-hidden="true" style={{ color: source?.color }}>
                          {ItemIcon && <ItemIcon />}
                        </span>
                        <span className="text">
                          <span className="name">{tickerLabels[key]}</span>
                          <span className="preview">{source ? source.text : "—"}</span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </TickerList>
            </ModalSection>

            <ModalFooter>
              <TileButton
                type="button"
                $isDarkMode={isDarkMode}
                $accent
                $wide
                onClick={() => {
                  setModalOpen(false);
                  onOpen?.();
                }}
              >
                <TbCalendarWeek aria-hidden="true" />
                <span>{forecastLabel}</span>
              </TileButton>
            </ModalFooter>
            </ModalColumn>
            </ModalBody>
          </ModalDialog>
        </ModalBackdrop>,
        document.body,
      )}
    </Box>
  );
};

const pulse = keyframes`
  0%, 100% { opacity: 1; }
  50% { opacity: 0.55; }
`;

const Box = styled.div`
  width: 100%;
  box-sizing: border-box;
  padding: 3px 8px 5px;
  border-radius: 9px;
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.12)")};
  background: ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.06)" : "rgba(0,120,212,0.06)")};
  color: ${(p) => (p.$isDarkMode ? "#f4f7fb" : "#1b1f26")};
  font-family: var(--font-family);
  transition: border-color 0.2s ease;

  &:hover {
    border-color: var(--brand-cyan);
  }

  ${(p) =>
    p.$loading &&
    css`
      min-height: 48px;
      display: flex;
      align-items: center;
      animation: ${pulse} 1.6s ease-in-out infinite;
      @media (prefers-reduced-motion: reduce) {
        animation: none;
      }
    `}
`;

const Head = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-width: 0;
`;

const LocalTime = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-right: auto;

  svg {
    flex: 0 0 auto;
    font-size: 1.15em;
  }
  font-size: 11px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  color: ${(p) => (p.$isDarkMode ? "rgba(244,247,251,0.7)" : "#5b6270")};

  @media (min-width: 900px) {
    font-size: 13px;
  }
`;

/* Місто — «пігулка» в тон плиткам «Прогноз» / «Згорнути»: той самий фон, рамка й висота */
const CityPicker = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 1px;
  min-width: 0;
  height: 34px;
  box-sizing: border-box;
  padding: 0 4px 0 6px;
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)")};
  border-radius: 10px;
  background: ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.045)")};
  font-size: 11px;
  transition: border-color 0.15s ease, background-color 0.15s ease;

  &:hover,
  &:focus-within {
    border-color: var(--brand-cyan);
  }

  @media (min-width: 900px) {
    height: 38px;

    select {
      font-size: 14px;
    }
  }

  .pin {
    flex: 0 0 auto;
    font-size: 14px;
    color: #f43f5e;
  }

  select {
    /* ширина за вибраним містом, а не за найдовшим — стрілка поруч із назвою */
    field-sizing: content;
    min-width: 0;
    max-width: 100%;
    /* 24px — мінімальна область дотику (Lighthouse «Області дотику») */
    min-height: 24px;
    box-sizing: border-box;
    padding: 1px 2px;
    border: 1px solid transparent;
    border-radius: 6px;
    background: transparent;
    color: ${(p) => (p.$isDarkMode ? "rgba(244,247,251,0.85)" : "#3c4350")};
    font-family: inherit;
    font-size: 11px;
    font-weight: 600;
    text-overflow: ellipsis;
    cursor: pointer;
    /* темний випадний список у темній темі */
    color-scheme: ${(p) => (p.$isDarkMode ? "dark" : "light")};

    /* пункти списку — явні кольори: інакше Windows малює світлий текст на білому */
    option {
      background: ${(p) => (p.$isDarkMode ? "#1b1f26" : "#ffffff")};
      color: ${(p) => (p.$isDarkMode ? "#f4f7fb" : "#1b1f26")};
      font-weight: 500;
    }

    /* рамку при наведенні й фокусі малює вся «пігулка» (CityPicker) */
    &:focus-visible {
      outline: none;
    }
  }

  &:has(select:focus-visible) {
    box-shadow: 0 0 0 1px var(--brand-cyan);
  }
`;

/* Плитка як у шапці сайту («Тема», «Опції», «Меню»): іконка зверху, дрібний підпис під нею */
const TileButton = styled.button`
  flex: 0 0 auto;
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0;
  /* обидві плитки однакової ширини */
  min-width: 54px;
  height: 34px;
  box-sizing: border-box;
  padding: 1px 6px;
  ${(p) => p.$accent && !p.$wide && "margin-left: auto;"}
  ${(p) => p.$wide && "flex: 1 1 auto;"}
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)")};
  border-radius: 10px;
  background: ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.045)")};
  color: ${(p) =>
    p.$accent ? (p.$isDarkMode ? "#7dd3fc" : "#0369a1") : p.$isDarkMode ? "#f4f7fb" : "#1b1f26"};
  font-family: inherit;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.1;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease;

  svg {
    font-size: 16px;
  }

  &:hover {
    border-color: var(--brand-cyan);
    background: ${(p) => (p.$isDarkMode ? "rgba(0,175,206,0.16)" : "rgba(0,175,206,0.1)")};
  }

  &:focus-visible {
    outline: 2px solid var(--brand-cyan);
    outline-offset: 1px;
  }

  @media (min-width: 900px) {
    height: 38px;
    font-size: 11px;

    svg {
      font-size: 18px;
    }
  }
`;

/* Згорнута картка: поруч із містом по черзі температура, стан, опади, одяг */
const MiniNow = styled.button`
  /* окремим рядком під містом і кнопками — на всіх екранах */
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
  min-height: 26px;
  margin-top: 2px;
  padding: 0 4px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-align: left;
  cursor: pointer;

  @media (min-width: 900px) {
    font-size: 15px;
  }

  &:focus-visible {
    outline: 2px solid var(--brand-cyan);
    outline-offset: 1px;
  }
`;

const slideIn = keyframes`
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: none; }
`;

const MiniSlide = styled.span`
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  animation: ${slideIn} 0.35s ease-out;

  svg {
    flex: 0 0 auto;
    font-size: 18px;
    margin: -3px 0;
  }

  strong {
    flex: 0 0 auto;
    font-size: 1.15em;
    white-space: nowrap;
  }

  span {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/* ---------- Модалка «Розгорнути» ---------- */
const modalRise = keyframes`
  from { opacity: 0; transform: translateY(14px) scale(0.98); }
  to { opacity: 1; transform: none; }
`;

const ModalBackdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  /* Без анімації появи: підкладка лежить поза aria-modal, і pageActivity.css ставить її анімацію
     на паузу — вона застигала напівпрозорою, і крізь модалку просвічувала сторінка. */
`;

// «Деталі» — на весь екран; вміст по центру, на широкому екрані — дві колонки (ModalBody)
const ModalDialog = styled.div`
  width: 100%;
  height: 100dvh;
  box-sizing: border-box;
  overflow-y: auto;
  /* Верхній відступ — у липкій шапці, щоб вміст не просвічував над нею */
  padding: 0 max(18px, env(safe-area-inset-right)) max(18px, env(safe-area-inset-bottom)) max(18px, env(safe-area-inset-left));
  border: 0;
  border-radius: 0;

  & > * {
    max-width: 1180px;
    margin-left: auto;
    margin-right: auto;
  }
  background: ${(p) => (p.$isDarkMode ? "#171b22" : "#f8fafc")};
  color: ${(p) => (p.$isDarkMode ? "#f4f7fb" : "#1b1f26")};
  font-family: var(--font-family);
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.5);
  animation: ${modalRise} 200ms ease-out;
  text-align: left;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// Липка шапка: місто і хрестик лишаються зверху під час прокрутки.
// Фон розтягнуто на всю ширину тінню (clip-path обрізає її лише по вертикалі), знизу — тонка лінія.
const ModalHeader = styled.div`
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: max(16px, env(safe-area-inset-top)) 0 10px;
  background: ${(p) => (p.$isDarkMode ? "#171b22" : "#f8fafc")};
  box-shadow:
    0 0 0 100vmax ${(p) => (p.$isDarkMode ? "#171b22" : "#f8fafc")},
    0 1px 0 100vmax ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)")};
  clip-path: inset(0 -100vmax -1px);

  h2 {
    display: flex;
    align-items: center;
    gap: 4px;
    margin: 0 0 2px;
    font-size: 19px;
    font-weight: 700;
    line-height: 1.25;
  }

  .pin {
    flex: 0 0 auto;
    color: #f43f5e;
  }
`;

const ModalClose = styled.button`
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 36px;
  height: 36px;
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)")};
  border-radius: 10px;
  background: ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.045)")};
  color: inherit;
  font-size: 20px;
  cursor: pointer;

  &:hover {
    border-color: var(--brand-cyan);
  }

  &:focus-visible {
    outline: 2px solid var(--brand-cyan);
    outline-offset: 1px;
  }
`;

const ModalNow = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin: 12px 0 8px;
`;

const ModalLines = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 14px;
  line-height: 1.35;

  svg {
    flex: 0 0 auto;
    font-size: 16px;
  }
`;

const ModalDetails = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin-top: 2px;
  font-size: 13px;
  color: ${(p) => (p.$isDarkMode ? "rgba(244,247,251,0.75)" : "#4b5260")};

  & > span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }
  strong {
    color: ${(p) => (p.$isDarkMode ? "#f4f7fb" : "#1b1f26")};
  }
`;

const ModalBody = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0 32px;

  /* Альбомна орієнтація (планшет, ПК, телефон боком): погода зліва, налаштування рядка справа */
  @media (min-width: 900px), (orientation: landscape) and (min-width: 640px) {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    /* обидві колонки однакової висоти, низ вирівняно (години зліва, кнопка справа) */
    align-items: stretch;
  }
`;

const ModalColumn = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const ModalSection = styled.section`
  margin-top: 16px;

  @media (min-width: 900px), (orientation: landscape) and (min-width: 640px) {
    ${(p) => p.$bottom && "flex: 1 1 auto; display: flex; flex-direction: column;"}
  }

  @media (min-width: 900px), (orientation: landscape) and (min-width: 640px) {
    ${(p) => p.$first && "margin-top: 12px;"}
  }

  h3 {
    margin: 0 0 8px;
    font-size: 14px;
    font-weight: 700;
  }
`;

const DayChartBox = styled.div`
  position: relative;
  flex: 1 1 auto;
  height: 130px;
  min-height: 130px;
  margin: 18px 0 8px;
  border-bottom: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)")};

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .mark {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: center;
    transform: translate(-50%, -100%);
    padding-bottom: 6px;
    line-height: 1.1;
    white-space: nowrap;
    pointer-events: none;
  }
  .mark[data-edge="start"] {
    transform: translate(0, -100%);
    align-items: flex-start;
  }
  .mark[data-edge="end"] {
    transform: translate(-100%, -100%);
    align-items: flex-end;
  }
  .mark i {
    position: absolute;
    bottom: -4px;
    left: 50%;
    width: 8px;
    height: 8px;
    margin-left: -4px;
    border: 2px solid #f59e0b;
    border-radius: 50%;
    background: ${(p) => (p.$isDarkMode ? "#171b22" : "#f8fafc")};
  }
  .mark[data-edge="start"] i {
    left: 0;
  }
  .mark[data-edge="end"] i {
    left: auto;
    right: -4px;
  }
  .mark b {
    font-size: 13px;
  }
  .mark small {
    font-size: 11px;
    color: ${(p) => (p.$isDarkMode ? "rgba(244,247,251,0.6)" : "#5b6270")};
  }

  @media (min-width: 900px), (orientation: landscape) and (min-width: 640px) {
    height: auto;
  }
`;

const ModalHours = styled.div`
  display: flex;
  gap: 2px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: thin;

  /* На весь екран години розходяться на всю ширину колонки */
  & > * {
    flex: 1 0 auto;
  }
`;

/* Перемикач «По черзі / Лише одне» */
const ModeSwitch = styled.div`
  display: inline-flex;
  padding: 3px;
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)")};
  border-radius: 10px;
  background: ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)")};

  button {
    min-height: 30px;
    padding: 4px 12px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
  }

  button[aria-checked="true"] {
    background: ${(p) => (p.$isDarkMode ? "rgba(0,175,206,0.25)" : "rgba(0,175,206,0.16)")};
    color: ${(p) => (p.$isDarkMode ? "#7dd3fc" : "#0369a1")};
  }

  button:focus-visible {
    outline: 2px solid var(--brand-cyan);
    outline-offset: 1px;
  }
`;

/* Список «що показувати в рядку»: галочка (по черзі) або перемикач (лише одне) */
const TickerList = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;

  /* Широкий екран: список у дві колонки, щоб права частина не була вдвічі вища за ліву */
  @media (min-width: 900px), (orientation: landscape) and (min-width: 640px) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  label {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    padding: 4px 10px;
    border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)")};
    border-radius: 10px;
    background: ${(p) => (p.$isDarkMode ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.7)")};
    cursor: pointer;
  }

  label:hover {
    border-color: var(--brand-cyan);
  }

  label:has(input:checked) {
    background: ${(p) => (p.$isDarkMode ? "rgba(0,175,206,0.1)" : "rgba(0,175,206,0.08)")};
  }

  input {
    flex: 0 0 auto;
    width: 17px;
    height: 17px;
    margin: 0;
    accent-color: var(--brand-cyan);
    cursor: pointer;
  }

  .icon {
    display: inline-flex;
    flex: 0 0 auto;
    width: 22px;
    justify-content: center;
    font-size: 19px;
  }

  .text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .name {
    font-size: 13px;
    font-weight: 600;
  }

  .preview {
    overflow: hidden;
    font-size: 12px;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: ${(p) => (p.$isDarkMode ? "rgba(244,247,251,0.6)" : "#5b6270")};
  }
`;

const ModalFooter = styled.div`
  display: flex;
  margin-top: auto;
  padding-top: 16px;
`;

const RetryButton = styled.button`
  flex: 0 0 auto;
  padding: 5px 10px;
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(125,211,252,0.5)" : "rgba(3,105,161,0.4)")};
  border-radius: 8px;
  background: ${(p) => (p.$isDarkMode ? "rgba(125,211,252,0.12)" : "rgba(3,105,161,0.08)")};
  color: ${(p) => (p.$isDarkMode ? "#7dd3fc" : "#0369a1")};
  font-family: inherit;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;

  &:hover {
    background: ${(p) => (p.$isDarkMode ? "rgba(125,211,252,0.22)" : "rgba(3,105,161,0.15)")};
  }

  &:focus-visible {
    outline: 2px solid var(--brand-cyan);
    outline-offset: 1px;
  }
`;

const Main = styled.span`
  display: flex;
  flex-direction: column;
  gap: 1px;
  flex: 1;
  min-width: 0;
`;

const Body = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin-top: 1px;
  padding: 1px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font-family: inherit;
  text-align: left;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--brand-cyan);
    outline-offset: 2px;
  }

  /* Телефон: іконка, температура і стан — в один ряд, поради під ними на всю ширину
     (інакше під температурою лишалась порожня колонка, а текст переносився) */
  ${(p) =>
    p.$stack &&
    css`
      @media (max-width: 639px) {
        flex-wrap: wrap;
        row-gap: 2px;

        & > ${Main} {
          display: contents;
        }
        & > ${Main} > :first-child {
          flex: 1;
          min-width: 0;
        }
        & > ${Main} > :not(:first-child) {
          flex-basis: 100%;
        }
      }

      /* ПК: рядки стоять поруч і переносяться — картка нижча, без порожнього місця */
      @media (min-width: 900px) {
        & > ${Main} {
          flex-direction: row;
          flex-wrap: wrap;
          align-items: center;
          align-content: center;
          gap: 2px 14px;
        }
      }
    `}
`;

const WeatherIcon = styled.span`
  display: inline-flex;
  font-size: 30px;
  line-height: 1;
  flex: 0 0 auto;
  /* іконки Weather Icons мають порожні поля — трохи підтягуємо */
  margin: -4px -2px;
`;

const Temp = styled.span`
  font-size: 21px;
  font-weight: 700;
  line-height: 1;
  flex: 0 0 auto;
  font-variant-numeric: tabular-nums;
`;

const Line = styled.span`
  font-size: 12px;
  line-height: 1.3;

  @media (min-width: 900px) {
    font-size: 14px;
  }

  svg {
    flex: 0 0 auto;
    font-size: 14px;
  }
  ${(p) =>
    p.$wrap
      ? css`
          white-space: normal;
        `
      : css`
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        `}
`;

const Muted = styled.span`
  color: ${(p) => (p.$isDarkMode ? "rgba(244,247,251,0.7)" : "#5b6270")};
`;

const Precip = styled.span`
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  font-weight: 600;

  span {
    min-width: 0;
    white-space: normal;
  }
  color: ${(p) =>
    p.$wet ? (p.$isDarkMode ? "#7dd3fc" : "#0369a1") : p.$isDarkMode ? "#86efac" : "#15803d"};
`;

const AlertLine = styled.span`
  display: flex;
  align-items: flex-start;
  gap: 4px;
  font-weight: 700;
  color: ${(p) => (p.$level === "paused" ? (p.$isDarkMode ? "#cbd5e1" : "#4b5260") : p.$level === "red" ? (p.$isDarkMode ? "#ff6b6b" : "#b91c1c") : p.$isDarkMode ? "#ffd93b" : "#854d0e")};
`;

const Outfit = styled.span`
  display: flex;
  align-items: flex-start;
  gap: 4px;
  font-weight: 600;

  svg {
    margin-top: 1px;
  }
  color: ${(p) => (p.$isDarkMode ? "#fde68a" : "#92400e")};
`;

const HourItem = styled.span`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 46px;
  font-variant-numeric: tabular-nums;

  .time {
    font-size: 10px;
    color: ${(p) => (p.$isDarkMode ? "rgba(244,247,251,0.6)" : "#5b6270")};
  }

  svg {
    font-size: 24px;
    margin: -3px 0;
  }

  .temp {
    font-size: 12px;
    font-weight: 700;
  }

  /* ймовірність опадів — дрібно в куті, щоб не збільшувати висоту картки */
  .rain {
    position: absolute;
    top: 12px;
    right: 0;
    font-size: 9px;
    font-weight: 700;
    color: ${(p) => (p.$isDarkMode ? "#7dd3fc" : "#0369a1")};
  }

  @media (min-width: 900px) {
    width: 52px;

    .time {
      font-size: 12px;
    }
    .temp {
      font-size: 14px;
    }
    .rain {
      font-size: 10px;
    }
  }
`;

export default QuickWeather;
