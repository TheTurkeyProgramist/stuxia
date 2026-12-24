import React, { useState, useEffect, useCallback, useRef, useMemo, lazy, Suspense } from "react";
import { formatTime, useHour12 } from "../../utils/timeFormat.js";
import { createPortal } from "react-dom";
import { lazyWithRetry } from "../../utils/lazyWithRetry.js";
import { fastDayText, fastsOn, fastText, festiveEventsOn, festiveLabel } from "../../utils/festiveCalendar.js";
import { openHolidayPicker, useHolidayPrefs } from "../../utils/holidayPrefs.js";
import { fastColor, fastsPlugin } from "../../utils/chartFasts.js";
import { ModalSuspense } from "../Loader/ModalLoading.jsx";
import { motion } from "framer-motion";
import { useSelector, useDispatch } from "react-redux";
import styled, { keyframes, css } from "styled-components";
import daynight from "../../media/thumbs/day-night-clock.webp";
import daysthunders from "../../media/thumbs/night-river-burnt-tree.webp?format=webp&quality=45";
import archiveThumb from "../../media/thumbs/asium-winter-forest.webp?w=480&format=webp&quality=32";
import astroThumb from "../../media/backgrounds/scenes/black-hole.webp?w=480&format=webp&quality=40";
import smartThumb from "../../media/backgrounds/asium/sakura-field.webp?w=480&format=webp&quality=40";
import localforage from "localforage";
import {
  BiCog,
  BiEdit,
  BiImageAlt,
  BiLineChart,
  BiCurrentLocation,
  BiTrash,
  BiFullscreen,
  BiExitFullscreen,
  BiDownload,
  BiCheck,
  BiX,
  BiTable,
  BiGridAlt,
  BiTrendingUp,
  BiPalette,
  BiChevronDown,
  BiChevronLeft,
  BiChevronRight,
  BiHistory,
  BiParty,
  BiCalendarPlus,
  BiLowVision,
  BiVolumeFull,
  BiStopCircle,
  BiSidebar,
  BiListUl, BiSlider, BiChevronUp, BiShareAlt, BiHome, BiBell, BiMessageDetail } from "react-icons/bi";
import { FiPlus, FiMinus, FiAlertTriangle } from "react-icons/fi";
import toast from "react-hot-toast";
import {
  useBeta,
  usePrefValue,
  togglePrefFlag,
  CITY_SIDEBAR_HIDDEN_KEY,
  CAROUSEL_ARROWS_HIDDEN_KEY,
  CAROUSEL_NUMBERS_HIDDEN_KEY,
  TAB_AUTOPLAY_KEY,
  TAB_AUTOPLAY_DEFAULT,
  tabAutoplayCardKey,
  parseTabAutoplay,
  serializeTabAutoplay,
} from "../../utils/betaFeatures";
import TabAutoplayControl from "./TabAutoplayControl";
import { useArchiveMonths, archiveMonthName } from "./useArchiveMonths.js";
import SimpleNowView from "./SimpleNowView.jsx";
import { HolidayStrip, HolidayTile } from "./HolidayStatus.jsx";
import { WEATHER_VIEW_KEY, NOW_TILES_HIDDEN_KEY } from "../../utils/betaFeatures";
import { useCardPick, setCardPick, applyPickToAll, legacyLocal } from "../../utils/cardPicks.js";

/* Плитки докладного «Зараз», які можна сховати в меню ⚙ (вкладка «Вигляд»).
   Підписи беремо з наявних перекладів; двокрапку в кінці («Вологість:») прибираємо */
const NOW_TILE_OPTIONS = [
  { key: "weather", label: "newsWeather.Weather.pohoda", Icon: FaCloud, color: "#ffd27a" },
  { key: "humidity", label: "newsWeather.Weather.volohist2", Icon: FaDroplet, color: "#38bdf8" },
  { key: "temp", label: "newsWeather.Weather.temperatura", Icon: PiThermometerFill, color: "#f97316" },
  { key: "wind", label: "newsWeather.Weather.viter", Icon: BiWind, color: "#00eeff" },
  { key: "dew", label: "newsWeather.Weather.tochkaRosy2", Icon: GiGrassMushroom, color: "#00ffcc" },
  { key: "pressure", label: "newsWeather.Weather.tysk", Icon: MdOutlineSpeed, color: "#ffb36c" },
  { key: "cloud", label: "newsWeather.Weather.khmarnist", Icon: FaCloud, color: "#c3cfdc" },
  { key: "visibility", label: "newsWeather.Weather.vydymist", Icon: BiLowVision, color: "#9fb3c8" },
  { key: "uv", label: "newsWeather.Weather.ufIndeks3", Icon: FaSun, color: "#ffd700" },
  { key: "snow", label: "newsWeather.Weather.snih2", Icon: FaSnowflake, color: "#80d4ff" },
  { key: "soil", label: "newsWeather.Weather.grunt2", Icon: GiIceCube, color: "#00cdff" },
  { key: "evap", label: "newsWeather.Weather.vyparovuvannia", Icon: GiWaterRecycling, color: "#00eeff" },
  { key: "air", label: "newsWeather.dailyTips.airTitle", Icon: MdAir, color: "#3ddc84" },
  { key: "kp", label: "newsWeather.dailyTips.kpTitle", Icon: GiMagnet, color: "#a78bfa" },
  { key: "eco", label: "newsWeather.dailyTips.ecoTitle", Icon: FaShieldAlt, color: "#3ddc84" },
  { key: "ice", label: "newsWeather.dailyTips.iceTitle", Icon: FaExclamationTriangle, color: "#ffb300" },
  { key: "car", label: "newsWeather.dailyTips.carTitle", Icon: FaCar, color: "#f59e0b" },
  { key: "holiday", label: "ui.HolidayPicker.open", Icon: FaGift, color: "#ffb36c" },
  // Плитка тривоги з'являється лише під час тривоги в області міста
  { key: "alert", label: "climateMap.styxia.dock.alerts", Icon: FiAlertTriangle, color: "#ff3b30" },
];
const nowTileLabel = (labelKey) => i18n.t(labelKey).replace(/\s*[:：]\s*$/, "");
import { getPref, setPref, removePref, subscribePrefs } from "../../utils/prefsStore";
import { useAnimationsDisabled } from "../../utils/animationsPref";
import { buildForecastSpeech, getVoiceSettings, speak, stopSpeaking } from "../../utils/weatherSpeech";
import {
  removeCustomDay,
  addCustomDay,
} from "../../features/counter/Counter.js";
import { getHourlyForecastDetailGroups } from "../../utils/hourlyForecast";
import { localNowKey } from "../../utils/dailyTips";
import {
  ddmmFromIso,
  isWeekendIso,
  dateLocale,
  formatShortDate,
  formatWeekdayShort,
  getWeatherIcon,
  getWeatherSummaryText,
} from "../../utils/weatherText.js";
import { getWeatherIconSymbol } from "../../utils/weatherIcons.jsx";
import { fetchExtendedDays, pickExtensionDays } from "../../utils/extendedForecast"; // дні 17–28 (EC46)
import SeasonalOutlook from "./SeasonalOutlook"; // огляд сезону на 3 місяці (SEAS5)
import { DEFAULT_CARD_BG, CARD_BG_CHANGE_EVENT, CARD_ACTION_EVENT } from "./weatherShared";
import { claimCardBg } from "./cardBgUnique";
import { getWindDirectionText, getWindDirectionShort } from "../../utils/windUtils";
import { linearTrend } from "../../utils/chartTrend";
import { DEFAULT_LINE_STYLES, DEFAULT_DIM, mergeLineStyles, lineStyleProps } from "../../utils/chartLineStyles";
import { fadePlugin } from "../../utils/chartFade";
import { syncAndroidWidget } from "../../utils/androidWidget";
import MiniWeatherButton from "../DesktopWidget/MiniWeatherButton";
import { syncWindowsWidget } from "../DesktopWidget/miniWeather";
import { metricGradient, metricPointColor, metricScale } from "../../utils/metricColors";
import { tempScale, tempGradient, tempColorRgb, hotOutlinePlugin, TEMP_LEGEND_GRADIENT } from "../../utils/tempColors";
import { FaCalendarPlus, FaClock, FaDroplet, FaCloudRain, FaCalendarDays, FaEye, FaEyeSlash, FaMoon, FaPlantWilt, FaCloud, FaLightbulb } from "react-icons/fa6";
// Модалки картки вантажаться лише при відкритті, а не на старті
// Вкладка «Архів» — лише коли її відкривають
const loadArchive = () => import("./WeatherArchive");
const fromArchive = (name) => lazyWithRetry(() => loadArchive().then((module) => ({ default: module[name] })));
const WeatherArchive = fromArchive("default");
const ArchiveStatus = fromArchive("ArchiveStatus");
const ArchiveRecords = fromArchive("ArchiveRecords");
const HolidayWeather = fromArchive("HolidayWeather");
// Індик у шапці картки — прикраса: довантажується окремо, місце під нього зарезервоване
const WeatherTurkey = lazyWithRetry(() => import("./WeatherTurkey.jsx"));
// Смарт-прогноз (вкладка й повний звіт) разом із його правилами й народними прикметами — лише коли відкривають
const loadSmart = () => import("./SmartForecastTab.jsx");
const SmartForecastTab = lazyWithRetry(loadSmart);
const SmartReport = lazyWithRetry(() => loadSmart().then((module) => ({ default: module.SmartReport })));
const ChartStyleModal = lazyWithRetry(() => import("../Modals/ChartStyleModal"));
const WeatherBgModal = lazyWithRetry(() => import("../Modals/WeatherBgModal"));
const CustomDatesModal = lazyWithRetry(() => import("../Modals/CustomDatesModal"));
const UnitsModal = lazyWithRetry(() => import("../Modals/UnitsModal"));
const ShareWeatherModal = lazyWithRetry(() => import("../Modals/ShareWeatherModal"));
import { loadCardUnits, isUnitsEventForCard, cardUnitsKey, UNITS_GLOBAL_KEY, UNITS_USE_GLOBAL_KEY } from "../../utils/unitsStorage";
import { DEFAULT_UNITS, UNIT_GROUPS, makeFormatters, formatDateLabel, tempLabel, windLabel, pressureLabel, visibilityLabel, convertVisibility, precipLabel, snowLabel, heightLabel, convertHeight, convertTemp, convertWind, convertPrecip, convertPressure, convertSnow } from "../../utils/units.js";
import WeatherRows, { MetricPicker, windCellStyle, uvCellStyle, precipCellStyle, chanceColor, tempColor } from "./WeatherRows.jsx";
import { CONSENSUS_MODEL_LABELS } from "../../utils/weatherConsensus";
import { useTutorial } from "../DominoTutorial/TutorialContext.jsx";
import { PiThermometerFill, PiPersonSimpleFill } from "react-icons/pi"; //Нормальна температура; людина — «відчувається»
import { BsThermometerSun, BsMoonStarsFill, BsHourglassSplit, BsBuildings, BsCompass, BsStars } from "react-icons/bs"; //Холодна температура / Ніч / Астрономія
import { formatClock, getTwilightData, getDayLength, getMoonDetails, getDayLengthDiff, getScaleProgress, getPolarInfo } from "../../utils/astro";
import { isFoggy } from "../../utils/dailyAggregates";
import { getYesterdayDiff } from "../../utils/yesterdayDiff";
import { AnimWind, AnimSpin, AnimHourglass, AnimTwinkle, AnimCompass, MoonPhaseIcon, AstroScale } from "./BlockAstroIcons.jsx";
import { HumidityGlass, TempThermometer, PressureGauge, VisibilityFog, UvSun, CloudWithTrend, WindArrow, getCloudTrend, getSnowStyle } from "./AnimatedWeatherIcons.jsx"; //Анімовані іконки
import { WeatherIcon, stripEmoji, ICON_HALO_FILTER } from "./WeatherConditionIcon.jsx"; //Власні іконки погоди
import DailyTips from "./DailyTips.jsx"; // Повітря, ожеледиця вранці, сніг на машині
import { BiWind, BiWater } from "react-icons/bi";
import { FaCloudShowersHeavy } from "react-icons/fa"; //Пориви Вітру
import { GiGrassMushroom, GiWheat, GiMagnet } from "react-icons/gi"; //Точка роси; колосок — народні прикмети
import { MdOutlineSpeed, MdClose, MdStraighten, MdNotificationsActive, MdNotificationsOff, MdAutorenew, MdWbTwilight, MdSwapHoriz, MdFormatListNumbered, MdAir } from "react-icons/md"; //Тиск
import { FaArrowDown } from "react-icons/fa"; // Напрям вітру в блоках (замість ⬇)
import {
  isWeatherAlertsEnabled,
  isCardWeatherAlertsOn,
  setCardWeatherAlerts,
  isMorningBriefEnabled,
  getMorningCardId,
  setMorningCardId,
  MORNING_CARD_KEY,
  MORNING_ENABLED_KEY,
  MORNING_BRIEF_HOUR,
} from "../../utils/emergencyAlerts";
import { FaSnowflake, FaSun, FaExclamationTriangle, FaCar, FaShieldAlt } from "react-icons/fa"; //Іконки
import { GiSnowing, GiWaterRecycling, GiIceCube } from "react-icons/gi";//Сонячна радіація
import { Tooltip } from "../Tooltip/Tooltip";
import { createChartWeatherIcon, getChartIconKey, createChartWindArrow, valueLabelsPlugin, reactIconSvg } from "../../utils/chartWeatherIcon";
import { FaGift, FaCakeCandles, FaBookmark, FaMugHot, FaSeedling } from "react-icons/fa6";

import i18n from "../../i18n/i18n.js";
import { displayPlace, useShortPlaceNames } from "../../utils/placeName.js";
import { useIsAiAttached, removeAiAttachmentById } from "../AiShared/aiAttachments.js";
// Кеш canvas-іконок для точок графіків: картка рендериться щосекунди, і без кешу
// десятки іконок (з емодзі) малювались заново, а графік бачив «нові» дані
const chartCanvasCache = new Map();
const rememberChartCanvas = (key, canvas) => {
  if (chartCanvasCache.size > 400) chartCanvasCache.clear();
  chartCanvasCache.set(key, canvas);
};

// Астрокалендар з astronomy-engine — окремий чанк, лише коли відкрили вкладку «Астро»
const AstroCalendar = lazyWithRetry(() => import("./AstroCalendar.jsx"));
const LazyLineChart = lazy(() => import("./WeatherLineChart.jsx"));
const chartSpin = keyframes`to { transform: rotate(360deg); }`;
/* Поки модуль графіків довантажується (перше відкриття, слабкий інтернет) — не порожнеча, а пояснення */
const ChartLoading = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  height: 100%;
  /* Графік широкий і прокручується — напис тримаємо у видимій лівій частині */
  max-width: 600px;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);

  &::before {
    content: "";
    width: 22px;
    height: 22px;
    border-radius: 50%;
    border: 3px solid rgba(255, 255, 255, 0.35);
    border-top-color: #00eeff;
    animation: ${chartSpin} 0.8s linear infinite;
  }
  @media (prefers-reduced-motion: reduce) {
    &::before {
      animation: none;
    }
  }
`;
const Line = ({ showLoading = false, ...props }) => (
  <Suspense
    fallback={showLoading ? <ChartLoading role="status">{i18n.t("newsWeather.Weather.chartLoading")}</ChartLoading> : null}
  >
    <LazyLineChart {...props} />
  </Suspense>
);

const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const CustomTimersDisplay = ({ customDays, cardId }) => {
  const [now, setNow] = useState(new Date());
  const myEvents = customDays.filter(d => d.cardId === 'all' || d.cardId === cardId);
  const hasEvents = myEvents.length > 0;
  useEffect(() => {
    if (!hasEvents) return undefined;
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, [hasEvents]);

  if (!hasEvents) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "5px", padding: "10px", marginTop: "10px" }}>
      {myEvents.map(ev => {
        const evStart = new Date(`${ev.date}T${ev.time}:00`);
        const evEnd = new Date(evStart.getTime());
        if (ev.durationUnit === "days") evEnd.setDate(evEnd.getDate() + ev.duration);
        else evEnd.setHours(evEnd.getHours() + ev.duration);
        
        const diffToStart = evStart - now;
        const diffToEnd = evEnd - now;

        if (diffToEnd <= 0) return null; // past event, auto delete could be handled here or redux

        const formatDiff = (ms) => {
          const d = Math.floor(ms / (1000 * 60 * 60 * 24));
          const h = Math.floor((ms / (1000 * 60 * 60)) % 24);
          const m = Math.floor((ms / 1000 / 60) % 60);
          const s = Math.floor((ms / 1000) % 60);
          return i18n.t("newsWeather.Weather.dni", { d: d, v1: String(h).padStart(2,'0'), v2: String(m).padStart(2,'0'), v3: String(s).padStart(2,'0') });
        };

        return (
          <div key={ev.id} style={{
            background: "rgba(0,0,0,0.4)",
            color: "#00eaff",
            padding: "8px",
            borderRadius: "5px",
            fontSize: "12px",
            fontWeight: "bold",
            textAlign: "center"
          }}>
            {ev.reason}: {diffToStart > 0 ? i18n.t("newsWeather.Weather.doPodii", { v0: formatDiff(diffToStart) }) : i18n.t("newsWeather.Weather.podiiaTryvatymeShche", { v0: formatDiff(diffToEnd) })}
          </div>
        );
      })}
    </div>
  );
};

// Анімація для модалки деталей (плавне розгортання зверху вниз)
const expandDown = keyframes`
  from {
    clip-path: inset(0 0 100% 0);
    opacity: 0.5;
  }
  to {
    clip-path: inset(0 0 0 0);
    opacity: 1;
  }
`;
const menuSlideDown = keyframes`
  from { clip-path: inset(0 0 100% 0); }
  to { clip-path: inset(0 0 0 0); }
`;

const menuSlideUp = keyframes`
  from { clip-path: inset(0 0 0 0); }
  to { clip-path: inset(0 0 100% 0); }
`;

// AihelpTitle, DEFAULT_CARD_BG, CARD_BG_CHANGE_EVENT — у weatherShared.js (App бере їх
// без завантаження всієї картки); тут лише реекспорт для сумісності
export { AihelpTitle, DEFAULT_CARD_BG, CARD_BG_CHANGE_EVENT } from "./weatherShared";

const WeatherCard = styled.div`
  background: ${(props) => (props.$isDarkMode ? "#0000009e" : "#f5f5f5aa")};
  position: relative;
  color: #fff;
  border-radius: 5px;
  padding: 3px;
  width: 100%;
  min-width: 0;
  z-index: 100;
  max-width: 100%;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2);
  border: ${(props) =>
    props.$isMain ? "1.5px solid #004cff" : "1.5px solid #00fbff"};
  transition: all 0.3s ease;
  @media (min-width: 768px) {
    border-radius: 8px;
    padding: 0;
    overflow: hidden;
  }
`;
//
const CardHeader = styled.div`
  position: relative;
  z-index: 300;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  border-bottom: 1px solid rgb(0, 238, 255);
  overflow: visible;
  h3 {
    margin: 0;
    font-size: 13px;
    color: ${(props) => (props.$isMain ? "#008cff" : "skyblue")};
  }
`;

/* Кнопки в шапці картки — у стилі кнопок шапки сайту: прозорі, іконка + підпис під нею */
const ActionButtons = styled.div`
  position: relative;
  display: flex;
  align-self: center;
  align-items: center;
  gap: 2px;
  button {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1px;
    min-width: 44px;
    height: 40px;
    padding: 2px 4px;
    box-sizing: border-box;
    background: transparent;
    color: ${(props) => (props.$isDarkMode === false ? "#1a1a1a" : "#fff")};
    border: none;
    border-radius: 8px;
    cursor: pointer;
    font-size: 13px;
    transition: background-color 0.15s ease;
    &:hover,
    &[aria-expanded="true"] {
      background-color: ${(props) => (props.$isDarkMode === false ? "rgba(0, 0, 0, 0.06)" : "rgba(255, 255, 255, 0.1)")};
    }
    &:focus-visible {
      outline: 2px solid #00afce;
      outline-offset: 2px;
    }
  }
  /* Висота кнопок і підписи змінюються плавно — в обидва боки (згортання й розгортання) */
  button {
    transition: background-color 0.15s ease, height 0.28s ease, min-width 0.28s ease;
  }
  /* Згорнута шапка: лише іконки, нижчі кнопки */
  ${(p) =>
    p.$compact &&
    `
    button {
      height: 32px;
      min-width: 38px;
    }
    button > span:last-child {
      max-height: 0;
      opacity: 0;
    }
  `}
  @media (prefers-reduced-motion: reduce) {
    button,
    button > span:last-child {
      transition: none;
    }
  }
`;


/* Права частина шапки картки: Доміно й «Опції». На дуже вузьких екранах Доміно стоїть під
   шестернею — так назві міста й підказці лишається вся ширина */
const CardHeaderRight = styled.div`
  position: relative;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;

  /* Кнопку «Згорнути» перенесено до назви — тепер індик уміщається в ряд із кнопками
     і на телефоні; під шестерню стає лише на зовсім вузьких екранах */
  @media (max-width: 340px) {
    flex-direction: column-reverse;
    gap: 0;
  }
`;

/* Підказка й координати під назвою — плавно ховаються, коли шапку згорнуто (телефон) */
const HeaderDetails = styled.div`
  display: grid;
  grid-template-rows: ${(p) => (p.$hidden ? "0fr" : "1fr")};
  opacity: ${(p) => (p.$hidden ? 0 : 1)};
  transition: grid-template-rows 0.28s ease, opacity 0.2s ease;
  > div {
    min-height: 0;
    overflow: hidden;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/* Підпис під іконкою, як у шапці сайту */
const ActionLabel = styled.span`
  display: block;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.1;
  white-space: nowrap;
  opacity: 0.85;
  /* Для плавного згортання шапки: ховається через висоту, а не display */
  max-height: 14px;
  overflow: hidden;
  transition: max-height 0.28s ease, opacity 0.2s ease;
`;
const CurrentWeatherBanner = styled.div`
  gap: 4px;
  padding: 1px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: transparent;
  /* Телефон: без власної рамки й поля — плитки впритул до рамки картки */
  @media (max-width: 767px) {
    padding: 0;
    border: none;
  }
  @media (min-width: 768px) {
    /* Заповнює рівно доступну висоту вкладки, без прокрутки */
    height: 100%;
    min-height: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
`;
const DesktopLayoutWrapper = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;

  @media (min-width: 768px) {
    display: grid;
    /* Права колонка меню вузька: іконки стоять над заголовками, а не збоку */
    /* Планшет: вузька права колонка, щоб графіку лишалось більше місця */
    grid-template-columns: minmax(0, 1fr) 150px;
    gap: 8px;
    padding: 10px;
    height: 570px;
    box-sizing: border-box;
    background: ${(props) => (props.$isDarkMode ? "rgba(10, 10, 18, 0.6)" : "rgba(240, 244, 248, 0.8)")};
  }

  @media (min-width: 1024px) {
    grid-template-columns: minmax(0, 1fr) 190px;
    height: 595px;
  }
`;

const MainBannerArea = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  position: relative;
  padding: 8px;
  box-sizing: border-box;
  background: ${(props) =>
    props.$image
      ? `linear-gradient(rgba(10, 10, 10, 0.55), rgba(10, 10, 10, 0.55)), url(${props.$image}) center/cover no-repeat`
      : "transparent"};
  /* Телефон: однакова висота для всіх карток і вкладок; поля тонші — більше місця прогнозу */
  @media (max-width: 767px) {
    height: 380px;
    padding: 2px;
    transition: height 0.3s ease;
    /* Номери під карткою (52px, App.jsx) сховано — картка плавно займає їхнє місце */
    [data-numbers-hidden] & {
      height: 432px;
    }
  }
  @media (min-width: 768px) {
    height: 542px;
    padding: 0;
    overflow: hidden;
    transition:
      padding-bottom 0.3s ease,
      height 0.3s ease;
    /* Номери карток 1, 2, 3… стоять у низу цієї частини (App.jsx) — лишаємо під них смугу,
       інакше вони лягають на нижній ряд плиток («Повітря», «Сніг на машині»…) */
    [data-card-numbers] & {
      padding-bottom: 40px;
    }
    /* Номери сховано — вся висота DesktopLayoutWrapper без його полів, смуга внизу не порожня */
    [data-numbers-hidden] & {
      height: 550px;
    }
  }
  @media (min-width: 1024px) {
    /* ПК: номери вміщаються в смугу під основною частиною — всередині місце не потрібне */
    [data-card-numbers] & {
      padding-bottom: 0;
    }
    [data-numbers-hidden] & {
      height: 575px;
    }
  }
  [data-no-anim] & {
    transition: none;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/* Вміст вкладки займає решту висоти картки; на телефоні зайве прокручується всередині */
const TabContentArea = styled.div`
  display: flex;
  flex-direction: column;
  /* Власний вертикальний скролбар стоїть на темному фото-фоні картки — завжди білий.
     Вкладеним (горизонтальні в білих картках) — колір під тему з App.css */
  scrollbar-color: rgba(255, 255, 255, 0.85) transparent;
  & > * {
    scrollbar-color: var(--inner-scroll-thumb) transparent;
  }
  @media (max-width: 767px) {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    /* Активна вкладка розтягується на всю висоту і не стискається */
    & > * {
      flex: 1 0 auto;
    }
  }
  /* Планшет і комп'ютер: вміст вкладки не обрізається, а прокручується вертикально */
  @media (min-width: 768px) {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    /* Стрілка гортання ◀ висить над лівим краєм картки — відсуваємо вміст, щоб не закривала текст */
    ${(props) => props.$arrowsGap && "padding-left: 34px;"}
  }
`;

const SideCardsColumn = styled.div`
  display: none;
  @media (min-width: 768px) {
    display: flex;
    flex-direction: column;
    gap: 5px;
    justify-content: space-between;
    height: 542px;
    transition: height 0.3s ease;
    /* Разом з основною частиною (MainBannerArea) */
    [data-numbers-hidden] & {
      height: 550px;
    }
  }
  @media (min-width: 1024px) {
    [data-numbers-hidden] & {
      height: 575px;
    }
  }
  [data-no-anim] & {
    transition: none;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
/* Плитка меню праворуч: іконка зверху посередині, під нею заголовок і підпис (колонка вузька) */
const SIDE_CARD_INNER_STYLE = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  textAlign: "center",
  justifyContent: "center",
  gap: "1px",
  width: "100%",
  minWidth: 0,
};
const SIDE_CARD_ICON_STYLE = { fontSize: "20px", lineHeight: 1, display: "inline-flex" };
const SIDE_CARD_TEXT_STYLE = {
  color: "#fff",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  width: "100%",
  minWidth: 0,
};

/* Плитка «Налаштування»: шестерня різко обертається і перетворюється на іконку одного
   з налаштувань (підпис теж міняється), потім так само повертається в шестерню */
const settingsSpinIn = keyframes`
  0% { transform: rotate(-300deg) scale(0.3); opacity: 0; }
  70% { transform: rotate(15deg) scale(1.12); opacity: 1; }
  100% { transform: rotate(0deg) scale(1); opacity: 1; }
`;
const settingsTextIn = keyframes`
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: none; }
`;
const SettingsCycleIcon = styled.span`
  display: inline-flex;
  animation: ${settingsSpinIn} 0.55s cubic-bezier(0.2, 0.9, 0.3, 1) both;
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
const SettingsCycleText = styled.span`
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  animation: ${settingsTextIn} 0.35s ease both;
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// Скільки стоїть шестерня і скільки — іконка налаштування
const SETTINGS_GEAR_MS = 3500;
const SETTINGS_STEP_MS = 2200;

/** Вміст плитки «Налаштування». Окремий компонент: таймер перемальовує лише плитку,
    а не всю картку. Крутиться, тільки поки плитку видно і меню закрите.
    title / idleIcon / idleColor / idleText — щоб так само «оживити» й інші плитки (Смарт-прогноз) */
const SettingsTileContent = ({ active, steps, title, idleIcon, idleColor = "#a78bfa", idleText }) => {
  const animationsDisabled = useAnimationsDisabled();
  const iconRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  // -1 — шестерня, інакше номер налаштування в steps
  const [stepIndex, setStepIndex] = useState(-1);
  const nextStepRef = useRef(0);

  useEffect(() => {
    const el = iconRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(([entry]) => setIsVisible(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const isCycling = isVisible && !active && !animationsDisabled && !reducedMotion && steps.length > 0;

  useEffect(() => {
    if (!isCycling) {
      setStepIndex(-1);
      return undefined;
    }
    const timer = setTimeout(
      () => {
        if (stepIndex === -1) {
          const next = nextStepRef.current % steps.length;
          nextStepRef.current = next + 1;
          setStepIndex(next);
        } else {
          setStepIndex(-1);
        }
      },
      stepIndex === -1 ? SETTINGS_GEAR_MS : SETTINGS_STEP_MS,
    );
    return () => clearTimeout(timer);
  }, [isCycling, stepIndex, steps.length]);

  const step = stepIndex >= 0 ? steps[stepIndex] : null;
  const Icon = step ? step.Icon : idleIcon || BiCog;

  return (
    <div style={SIDE_CARD_INNER_STYLE}>
      <div ref={iconRef} style={{ ...SIDE_CARD_ICON_STYLE, color: step ? step.color : idleColor }}>
        <SettingsCycleIcon key={stepIndex}>
          <Icon />
        </SettingsCycleIcon>
      </div>
      <div style={SIDE_CARD_TEXT_STYLE}>
        <NameCardItem $active={active}>{title ?? i18n.t("newsWeather.Weather.nalashtuvannia")}</NameCardItem>
        <SubNameCardItem $active={active}>
          <SettingsCycleText key={stepIndex}>{step ? step.text : idleText ?? i18n.t("newsWeather.Weather.usiNalashtuvanniaKartky")}</SettingsCycleText>
        </SubNameCardItem>
      </div>
    </div>
  );
};

/* Довгий текст у вузькій плитці обрізається трьома крапками, а не ламає висоту */
const NameCardItem = styled.div`
font-size: 15px;
font-weight: 700;
line-height: 1.2;
white-space: nowrap;
overflow: hidden;
text-overflow: ellipsis;
max-width: 100%;
color: ${(props) => (props.$active ? "#00eeff" : "#fff")};
/* Планшет: колонка вузька (150px) — дрібніший шрифт */
@media (min-width: 768px) and (max-width: 1023px) {
  font-size: 13px;
}
`;
const SubNameCardItem = styled.div`
font-size: 13px;
line-height: 1.2;
white-space: nowrap;
overflow: hidden;
text-overflow: ellipsis;
max-width: 100%;
color: ${(props) => (props.$active ? "#00eeff" : "#fff")};
@media (min-width: 768px) and (max-width: 1023px) {
  font-size: 11px;
}
`;
const SideCardItem = styled.div`
  position: relative;
  height: 70px;
  border-radius: 8px;
  overflow: hidden;
  cursor: pointer;
  border: ${(props) => (props.$active ? "2px solid #00eeff" : "1px solid rgba(255, 255, 255, 0.15)")};
  box-shadow: ${(props) => (props.$active ? "0 0 12px rgba(0, 238, 255, 0.5)" : "0 2px 6px rgba(0, 0, 0, 0.3)")};
  background: ${(props) =>
    props.$bgImg
      ? `linear-gradient(rgba(0, 0, 0, 0.69), rgba(0,0,0,0.7)), url(${props.$bgImg}) center/cover no-repeat`
      : props.$active
        ? "linear-gradient(135deg, rgba(0, 238, 255, 0.25), rgba(15, 25, 45, 0.9))"
        : "rgba(20, 20, 30, 0.7)"};
  transition: all 0.25s ease;
  display: flex;
  align-items: center;
  padding: 8px 12px;

  @media (min-width: 768px) {
    /* Картки ділять висоту колонки порівну — скільки б їх не було */
    height: auto;
    flex: 1 1 0;
    min-height: 0;
    /* Менші відступи: іконка + заголовок + підпис мають влізти навіть коли плиток вісім */
    padding: 3px 10px;
  }
  @media (min-width: 768px) and (max-width: 1023px) {
    padding: 3px 6px;
  }

  &:hover {
    transform: translateY(-2px);
    border-color: ${(props) => (props.$active ? "#00eeff" : "rgba(0, 238, 255, 0.6)")};
  }
`;

const DesktopTwoRowIndicators = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-template-rows: repeat(8, minmax(0, 1fr));
  gap: 2px;
  width: 100%;
  height: 84%;
  padding: 1px;
  box-sizing: border-box;
  /* Телефон: кожен ряд — за вищою з двох своїх плиток (ряди різні, без порожнечі).
     1fr тут не годиться: при висоті «за вмістом» він робить УСІ ряди як найвищий у сітці */
  @media (max-width: 767px) {
    height: auto;
    padding: 0;
    grid-template-rows: none;
    /* Мінімум — щоб плитка з одним рядком тексту не сплющувалась */
    grid-auto-rows: minmax(52px, auto);
  }

  @media (min-width: 768px) {
    /* На всю висоту вкладки — без порожнечі під останнім рядом плиток */
    height: 100%;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    /* Рядів стільки, скільки треба плиткам (частину можна сховати в меню ⚙),
       і всі однакові — ділять висоту порівну */
    grid-template-rows: none;
    /* Мінімум — щоб при відкритих «Показниках» плитки не сплющувались (тоді вкладка гортається) */
    grid-auto-rows: minmax(56px, 1fr);
    gap: 3px;
    padding: 4px;
  }
  /* Телефон: сітка з 6 частин — плитка на 3 частини = 2 в ряд, на 2 частини = 3 в ряд.
     По 3 в ряд — короткі плитки 5–10 (точка роси, тиск, хмарність, видимість, УФ, сніг) */
  @media (max-width: 767px) {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    & > * { grid-column: span 3; }
    & > :nth-child(n + 5):nth-child(-n + 10) { grid-column: span 2; }
    & > :nth-child(odd):last-child { grid-column: span 6; }
    /* Хвіст після 10-ї (ґрунт, випаровування, поради дня) іде парами; якщо лишається одна —
       останні ТРИ стають рядом по 3, а не 2 + одна на всю ширину */
    @media (max-width: 479px) {
      & > :nth-child(n + 11):nth-child(odd):last-child,
      & > :nth-child(n + 11):nth-child(even):nth-last-child(2),
      & > :nth-child(n + 11):nth-child(odd):nth-last-child(3) { grid-column: span 2; }
    }
  }
  /* Від 480px (широкий телефон, планшет, ПК): по 4 в ряд. Сітка з 12 частин, щоб неповний
     хвіст ділився рівно, а не лишалась одна плитка на весь ряд:
     +1 → останні 5 = 3 + 2;  +2 → 2 по половині;  +3 → 3 по третині */
  @media (min-width: 480px) {
    grid-template-columns: repeat(12, minmax(0, 1fr));
    & > *,
    & > :nth-child(n + 5):nth-child(-n + 10),
    & > :nth-child(odd):last-child { grid-column: span 3; }
    /* +3 */
    & > :nth-child(4n + 1):nth-last-child(3),
    & > :nth-child(4n + 1):nth-last-child(3) ~ * { grid-column: span 4; }
    /* +2 */
    & > :nth-child(4n + 1):nth-last-child(2),
    & > :nth-child(4n + 1):nth-last-child(2) ~ * { grid-column: span 6; }
    /* +1: останні 5 → 3 по третині + 2 по половині */
    & > :nth-child(4n + 1):nth-last-child(5),
    & > :nth-child(4n + 1):nth-last-child(5) ~ * { grid-column: span 4; }
    & > :nth-child(4n + 1):nth-last-child(5) ~ :nth-last-child(-n + 2) { grid-column: span 6; }
  }
`;
const IndicatorCard = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: ${props => props.$pad || "2px"};
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  overflow: hidden;
  /* Телефон: мінімальні поля — у рядах по 3 кожен піксель ширини на рахунку */
  @media (max-width: 767px) {
    padding: 3px 2px;
  }
`;

const IconBox = styled.div`
  font-size: ${props => props.$size || "24px"};
  line-height: ${props => props.$lh || "normal"};
  color: ${props => props.$color || "inherit"};
  opacity: ${props => props.$opacity ?? 1};
  transform: ${props => props.$rotate ? `rotate(${props.$rotate}deg)` : "none"};
  display: ${props => props.$rotate ? "inline-block" : "block"};
  @media (min-width: 1200px) {
    font-size: 40px;
  }
       @media (min-width: 768px) {
    font-size: 28px;
  }
  /* Телефон: без зайвої висоти рядка під іконкою */
  @media (max-width: 767px) {
    line-height: 1;
  }
`;

const TextContent = styled.div`
  margin-top: ${props => props.$mt || "5px"};
  font-size: ${props => props.$size || "12px"};
  font-weight: ${props => props.$weight || "bold"};
  text-align: center;
  line-height: ${props => props.$lh || "normal"};
    @media (min-width: 1200px) {
    font-size: 14px;
  }
       @media (min-width: 768px) {
    font-size: 12px;
  }
  /* Телефон: текст ближче до іконки */
  @media (max-width: 767px) {
    margin-top: 3px;
  }
`;

const SubText = styled.div`
  font-size: ${props => props.$size || "10px"};
  font-weight: ${props => props.$weight || "normal"};
  opacity: ${props => props.$opacity || 0.8};
   @media (min-width: 1200px) {
    font-size: 12px;
  }
     @media (min-width: 768px) {
    font-size: 10px;
  }
`;
const MobileTabBar = styled.div`
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  border-bottom: 1px solid rgb(0, 238, 255);
  width: 100%;
  /* Щільне тло під вкладками: чорне в темній темі, біле у світлій — інакше підписи губляться на фото */
  background: ${(p) => (p.$isDarkMode ? "rgba(0, 0, 0, 0.85)" : "rgba(255, 255, 255, 0.92)")};

  @media (min-width: 768px) {
    display: none;
  }
`;

const CurrentWeatherBanne = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  height: 100%;
  width: 100%;
  min-width: 0;
  min-height: 0;
  box-sizing: border-box;
  align-self: stretch;
`;

const ChartScrollWrapper = styled.div`
  width: 100%;
  overflow-x: auto;
  &::-webkit-scrollbar {
    height: 10px;
  }
`;

const ChartInnerContainer = styled.div`
  width: ${(props) =>
    typeof props.$width === "number" ? `${props.$width}px` : props.$width};
  height: ${(props) => props.$height || "200px"};
`;

// Кнопки дій графіка: стиль, цифри, тренд, повний екран, скріншот.
// aria-pressed="true" — увімкнений перемикач (суцільна блакитна заливка).
// Світла тема — білі, як чипи легенди («Температура», «Вітер»); темна — темне скло.
const chartBtnTheme = (dark) =>
  dark
    ? {
        bg: "rgba(8, 14, 22, 0.55)",
        border: "rgba(0, 190, 235, 0.45)",
        color: "#5fd4ff",
        hoverBg: "rgba(0, 190, 235, 0.18)",
        hoverBorder: "rgba(0, 190, 235, 0.95)",
        hoverColor: "#a6ecff",
        offColor: "rgba(95, 212, 255, 0.6)",
        glow: "rgba(0, 191, 255, 0.45)",
      }
    : {
        bg: "#ffffff",
        border: "rgba(0, 150, 210, 0.55)",
        color: "#0778b0",
        hoverBg: "#e8f6fd",
        hoverBorder: "#0aa0e0",
        hoverColor: "#05628f",
        offColor: "rgba(7, 120, 176, 0.55)",
        glow: "rgba(0, 150, 210, 0.3)",
      };

const ChartActionBtn = styled.button`
  --btn-bg: ${(p) => chartBtnTheme(p.$isDarkMode).bg};
  --btn-border: ${(p) => chartBtnTheme(p.$isDarkMode).border};
  --btn-color: ${(p) => chartBtnTheme(p.$isDarkMode).color};
  --btn-hover-bg: ${(p) => chartBtnTheme(p.$isDarkMode).hoverBg};
  --btn-hover-border: ${(p) => chartBtnTheme(p.$isDarkMode).hoverBorder};
  --btn-hover-color: ${(p) => chartBtnTheme(p.$isDarkMode).hoverColor};
  --btn-off-color: ${(p) => chartBtnTheme(p.$isDarkMode).offColor};
  --btn-glow: ${(p) => chartBtnTheme(p.$isDarkMode).glow};

  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  /* Один рівень із кнопками легенди */
  box-sizing: border-box;
  height: 46px;
  min-width: 46px;
  padding: 0 5px;
  border: 1px solid var(--btn-border);
  border-radius: 3px;
  background: var(--btn-bg);
  color: var(--btn-color);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.3px;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease,
    box-shadow 0.15s ease, transform 0.1s ease;

  svg {
    width: 17px;
    height: 17px;
    max-width: none;
    flex: none;
  }

  &:hover {
    background: var(--btn-hover-bg);
    border-color: var(--btn-hover-border);
    color: var(--btn-hover-color);
  }

  &:active {
    transform: scale(0.94);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 2px rgba(0, 191, 255, 0.9);
  }

  /* вимкнений перемикач — приглушений, щоб різниця з увімкненим була очевидна */
  &[aria-pressed="false"] {
    color: var(--btn-off-color);
  }

  &[aria-pressed="true"] {
    background: #00bfff;
    border-color: #00bfff;
    color: #04202b;
    box-shadow: 0 0 10px var(--btn-glow);
  }

  &[aria-pressed="true"]:hover {
    background: #3fd0ff;
    border-color: #3fd0ff;
  }

  /* Значок (або «123», тренд з числом) — рядок угорі, під ним підпис */
  .ico {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 3px;
    height: 17px;
    line-height: 1;
  }
  small {
    font-size: 9.5px;
    font-weight: 700;
    line-height: 1.1;
    letter-spacing: 0;
    white-space: nowrap;
  }
`;

const ModePillButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  border: ${(props) =>
    props.$active
      ? "1.5px solid #00f0ff"
      : props.$isDarkMode
        ? "1px solid rgba(255, 255, 255, 0.2)"
        : "1px solid rgba(0, 0, 0, 0.15)"};
  background: ${(props) =>
    props.$active
      ? props.$isDarkMode
        ? "linear-gradient(135deg, rgba(0, 240, 255, 0.25), rgba(138, 43, 226, 0.35))"
        : "linear-gradient(135deg, rgba(0, 200, 255, 0.2), rgba(138, 43, 226, 0.2))"
      : props.$isDarkMode
        ? "rgba(255, 255, 255, 0.05)"
        : "rgba(0, 0, 0, 0.04)"};
  color: ${(props) =>
    props.$active
      ? props.$isDarkMode
        ? "#00f0ff"
        : "#0066cc"
      : props.$isDarkMode
        ? "#bbb"
        : "#555"};
  transition: all 0.2s ease;
  &:hover {
    color: ${(props) => (props.$isDarkMode ? "#fff" : "#000")};
    border-color: #00f0ff;
    transform: translateY(-1px);
  }
`;

// Темне тло в обох темах: перемикачі лежать поверх фото, і без нього губляться
const ViewToggleGroup = styled.div`
  display: inline-flex;
  align-items: stretch;
  background: rgba(10, 10, 18, 0.78);
  backdrop-filter: blur(6px);
  padding: 2px;
  gap: 2px;
  border: 1px solid rgba(255, 255, 255, 0.55);
  border-radius: 4px;

  @media (max-width: 480px) {
    padding: 1px;
    gap: 1px;
  }
`;

// Іконка, під нею підпис — як у кнопок графіка
const ViewToggleButton = styled.button`
  background: ${(props) => (props.$active ? (props.$isDarkMode ? "#8a2be2" : "#7000df") : "transparent")};
  color: ${(props) => (props.$active ? "#ffffff" : "#e4e4e7")};
  border: none;
  height: 42px;
  min-width: 48px;
  box-sizing: border-box;
  padding: 0 5px;
  border-radius: 3px;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  transition: all 0.2s ease;
  box-shadow: ${(props) => (props.$active ? "0 2px 8px rgba(138, 43, 226, 0.4)" : "none")};

  .ico {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    height: 18px;
    font-size: 12px;
    font-weight: 700;
    line-height: 1;
  }
  small {
    font-size: 9.5px;
    font-weight: 700;
    line-height: 1.1;
    white-space: nowrap;
  }

  @media (max-width: 480px) {
    height: 40px;
    min-width: 40px;
    padding: 0 3px;
    small {
      font-size: 9px;
    }
  }
`;

/* Перемикачі над 16/28 днями («Вчора», «28 днів», Графіки…Рядки).
   Один суцільний блок на всіх екранах — без проміжків і заокруглень, рамки впритул.
   Телефон — на всю ширину; дуже вузький (320) — два повні ряди */
const DailyViewsStrip = styled.div`
  display: flex;
  align-items: stretch;
  ${ViewToggleGroup},
  ${ViewToggleButton} {
    border-radius: 0;
  }
  /* Сусідні рамки зливаються в одну лінію, а не подвоюються */
  & > * + * {
    margin-left: -1px;
  }
  @media (max-width: 767px) {
    /* На всю ширину, а кнопки стискаються й ділять її: 8 кнопок не вилазять за лівий край */
    width: 100%;
    min-width: 0;
    /* Групи (і обгортки-підказки навколо них) ростуть за кількістю вмісту */
    & > * {
      flex: 1 1 auto;
      min-width: 0;
    }
    & > * > ${ViewToggleGroup} {
      flex: 1 1 auto;
      min-width: 0;
    }
    ${ViewToggleGroup} {
      padding: 1px;
      gap: 1px;
    }
    ${ViewToggleButton} {
      flex: 1 1 auto;
      min-width: 0;
      padding: 0 1px;
    }
    ${ViewToggleButton} small {
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      font-size: 8.5px;
    }
  }
  /* «Вчора · 28 · Свята · Показники» вгорі, «Графіки…Рядки» під ними — обидва ряди на всю ширину */
  @media (max-width: 359px) {
    flex-wrap: wrap;
    & > * {
      flex: 1 1 0;
    }
    & > *:last-child {
      flex: 1 1 100%;
      margin: -1px 0 0;
    }
    ${ViewToggleGroup} > ${ViewToggleButton} {
      flex: 1 1 0;
    }
    ${ViewToggleButton} small {
      font-size: 9.5px;
    }
  }
`;

/* Панель над годинним прогнозом. Телефон: вибір дня, гортання годин і перемикач вигляду — в одному рядку */
const HourlyToolbar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 6px;
  flex-shrink: 0;

  /* ПК, «Графіки»: зліва все тече рядом — день, «Температура / Вітер», кнопки графіка, компас;
     що не влізло, переходить на другий ряд. Режими завжди праворуч угорі */
  &.with-chart-head {
    flex-wrap: nowrap;
    align-items: flex-start;
  }
  .hourly-left {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px;
    flex: 1 1 0;
    min-width: 0;
  }
  /* Обгортки груп «розчиняються», щоб переносилась кожна кнопка окремо, а не вся група */
  .hourly-left > .hourly-chart-tools,
  .hourly-left > .hourly-chart-tools > div,
  .hourly-left > div:has(> span select) {
    display: contents !important;
  }
  /* Кнопки розтягуються й заповнюють ряд без порожнечі. Кожна кнопка загорнута в span підказки,
     тому тягнемо і span, і кнопку всередині */
  .hourly-left > div,
  .hourly-left > div > span,
  .hourly-left > .hourly-chart-tools > div > span {
    flex: 1 1 auto;
    /* Якщо кнопка все ж перенеслась, вона не стає смугою на весь ряд */
    max-width: 170px;
  }
  .hourly-left > .hourly-chart-tools > div > span > button {
    min-width: 40px;
    padding: 0 3px;
  }
  /* Довга назва показника («Сніговий покрив») — у два рядки, а не широкою кнопкою */
  .hourly-left > div > span select {
    max-width: 108px;
    white-space: normal;
    line-height: 1.1;
    text-align: center;
  }
  .hourly-left > div > span > button,
  .hourly-left > .hourly-chart-tools > div > span > button {
    flex: 1 1 auto;
    justify-content: center;
  }

  .hourly-pager {
    flex: 1 1 220px;
    min-width: 0;
  }
  /* «Показники» й режими — один суцільний блок, як у місячному прогнозі */
  .hourly-views > div,
  .hourly-views button {
    border-radius: 0;
  }
  .hourly-views > * + * {
    margin-left: -1px;
  }

  @media (max-width: 767px) {
    /* Без проміжків: вибір дня, гортання й перемикач вигляду — один суцільний блок,
       і впритул до вмісту під ним (список, вибір показників) */
    gap: 0;
    margin-bottom: 0;
    align-items: stretch;

    /* Усе в ОДНОМУ ряду без скорочень: день (за шириною тексту) | гортання годин | режими з підписами.
       Ряд не переноситься: гортання бере решту місця, а тісно — години стають у два рядки */
    flex-wrap: nowrap;
    > select {
      order: 0;
      flex: 0 0 auto;
      width: auto;
      min-width: 0;
      max-width: none;
      height: auto;
      min-height: 36px;
      padding-right: 22px;
      /* Текст «Сьогодні» трохи вище центру — на рівні іконок сусідніх кнопок */
      padding-bottom: 4px;
      background-position: right 6px center;
    }
    .hourly-views {
      order: 2;
      flex: 0 0 auto;
      margin-left: 0 !important;
    }
    .hourly-views button {
      min-width: 38px;
      padding: 0 2px;
    }
    .hourly-pager .jump {
      padding: 2px;
    }
    .hourly-pager .jump > span {
      white-space: nowrap;
      font-size: 12px;
      line-height: 1.1;
    }
    /* Стрілки ‹ › опущені в нижній рядок — обабіч «1 з 6»; години вгорі на всю ширину, в один рядок */
    .hourly-pager > div {
      display: grid;
      /* Точні висоти рядків: години (12px) і «1 з 6» (10px) — стрілки рівно в нижньому, не налазять на години */
      grid-template-columns: 22px minmax(0, 1fr) 22px;
      grid-template-rows: 16px 14px;
      align-content: center;
    }
    .hourly-pager > div > .jump {
      grid-column: 1 / -1;
      grid-row: 1 / 3;
      justify-content: center;
      padding: 0;
    }
    .hourly-pager > div > .jump > span {
      line-height: 16px;
    }
    .hourly-pager > div > .jump > span small {
      line-height: 14px;
    }
    .hourly-pager > div > button {
      grid-row: 2;
      align-self: stretch;
      width: 22px;
      height: 14px;
      font-size: 14px;
      position: relative;
      z-index: 1;
    }
    .hourly-pager > div > button:first-child {
      grid-column: 1;
    }
    .hourly-pager > div > button:last-child {
      grid-column: 3;
    }
    .hourly-pager .jump > span small {
      display: block;
      font-size: 10px;
    }
    .hourly-pager .pager-dot {
      display: none;
    }
    .hourly-pager {
      order: 1;
      flex: 1 1 0;
      min-width: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
      background: ${(p) => (p.$isDarkMode ? "rgba(10, 10, 18, 0.85)" : "rgba(255, 255, 255, 0.92)")};
    }
    .hourly-pager > div {
      gap: 0;
    }
    .hourly-pager button {
      width: 20px;
      height: 40px;
      flex-shrink: 0;
      padding: 0;
      border: none;
      background: transparent;
    }
    .hourly-pager button:disabled {
      opacity: 0.35;
    }
    .hourly-pager .jump {
      padding: 0;
    }
    /* Стрілочка списку не влазить — список відкривається натиском на самі години */
    .hourly-pager .jump > svg {
      display: none;
    }
    .hourly-views button {
      min-width: 40px;
      padding: 0 2px;
    }
    /* Суцільна смуга: вибір дня, «Показники» й режими впритул, без заокруглень */
    > select,
    .hourly-views > div,
    .hourly-views button {
      border-radius: 0;
    }
    /* Без гортання (Графіки / Рядки): вибір дня й перемикачі в ОДНОМУ рядку, склеєні між собою */
    ${(p) =>
      p.$inline &&
      `
      flex-wrap: nowrap;
      align-items: stretch;
      gap: 0;
      > select {
        flex: 1 1 auto;
        height: auto;
      }
      .hourly-views {
        flex: 0 0 auto;
        gap: 0 !important;
      }
      /* Підписи режимів («Графіки», «Блоки», «Рядки») лишаються й на телефоні */
      .hourly-views button {
        min-width: 36px;
      }
    `}
    /* «Блоки» (є «Показники»): 2 ряди — угорі день · Показники · режими, внизу гортання годин
       на всю ширину, стрілки ‹ › знову обабіч годин */
    ${(p) =>
      !p.$inline &&
      `
      flex-wrap: wrap;
      > select {
        flex: 1 1 auto;
      }
      .hourly-views {
        order: 1;
        gap: 0 !important;
      }
      .hourly-pager {
        order: 2;
        flex: 1 0 100%;
      }
      .hourly-pager > div {
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .hourly-pager > div > button {
        width: 36px;
        height: 34px;
        font-size: 20px;
      }
    `}
    /* Блоки годин: вибір дня й гортання липнуть зверху, коли картки годин прокручено вниз */
    ${(p) =>
      p.$sticky &&
      css`
        position: sticky;
        top: 0;
        z-index: 5;
        background: ${p.$isDarkMode ? "rgba(10, 10, 18, 0.92)" : "rgba(255, 255, 255, 0.95)"};
      `}
  }
`;

// Вибір дня погодинного прогнозу — у парі з перемикачем вигляду (та сама висота й акцент)
const DaySelect = styled.select`
  flex: 1 1 150px;
  min-width: 0;
  max-width: 240px;
  height: 33px;
  box-sizing: border-box;
  padding: 0 6px 0 3px;
  border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255, 255, 255, 0.25)" : "rgba(0, 0, 0, 0.2)")};
  background-color: ${(p) => (p.$isDarkMode ? "rgba(20, 20, 28, 0.85)" : "rgba(255, 255, 255, 0.92)")};
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23a970ff' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 10px center;
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#111")};
  font-size: 13px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    border-color: #a970ff;
  }
  &:focus-visible {
    border-color: #8a2be2;
    box-shadow: 0 0 0 2px rgba(138, 43, 226, 0.35);
  }
  option {
    color: #000;
    background: #fff;
  }

  /* Планшет/ПК: та сама висота, що в перемикача «Графіки / Блоки / Рядки»
     (кнопка 42px + поля 2×2px + рамка 2×1px) і вирівняно по верху ряду */
  @media (min-width: 768px) {
    height: 48px;
    font-size: 14px;
    padding-left: 8px;
    padding-right: 26px;
  }
`;

/* Планшет/ПК: вибір дня як сусідні кнопки — значок календаря вгорі, назва дня під ним.
   Значок лежить поверх нативного списку (у <select> свого значка не вставиш) і не ловить кліки */
const DaySelectWrap = styled.div`
  position: relative;
  flex: 0 0 auto;
  min-width: 0;

  /* Значок календаря вгорі по центру тексту (текст і стрілка — у нижньому рядку) */
  .day-ico {
    position: absolute;
    top: 6px;
    left: 8px;
    right: 26px;
    display: flex;
    justify-content: center;
    font-size: 16px;
    line-height: 1;
    color: #a970ff;
    pointer-events: none;
  }

  /* Як кнопка «Вітер»: кольорова рамка, фон під тему, жирний підпис і стрілка ∨ поруч.
     Текст — під тему: вдень чорний, вночі білий (не фіолетовий) */
  > select {
    width: 100%;
    max-width: none;
    flex: none;
    height: 46px;
    /* Ширина — за текстом вибраного дня, а не за найдовшим у списку */
    field-sizing: content;
    min-width: 70px;
    padding: 20px 26px 0 8px;
    border: 1px solid #a970ff;
    border-radius: 3px;
    background-color: ${(p) => (p.$isDarkMode ? "#222" : "#fff")};
    color: ${(p) => (p.$isDarkMode ? "#ffffff" : "#111111")};
    text-align: center;
    text-align-last: center;
    font-size: 11px;
    font-weight: 700;
    /* Більша стрілка, опущена на рівень тексту */
    background-image: url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2724%27 height=%2724%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23a970ff%27 stroke-width=%273%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27%3E%3Cpolyline points=%276 9 12 15 18 9%27/%3E%3C/svg%3E");
    background-size: 16px 16px;
    background-position: right 6px top 25px;
  }
  > select:hover {
    border-color: #c59bff;
  }
`;

/* Чекбокс-«пігулка» (напр. «Показати вчора») — висота й акцент як у вибору дня та перемикача вигляду */
const PillCheckbox = styled.label`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  box-sizing: border-box;
  padding: 0 12px 0 8px;
  border: 1px solid
    ${(p) => (p.$checked ? "#a970ff" : p.$isDarkMode ? "rgba(255, 255, 255, 0.25)" : "rgba(0, 0, 0, 0.2)")};
  background: ${(p) =>
    p.$checked
      ? "linear-gradient(135deg, rgba(138, 43, 226, 0.35), rgba(138, 43, 226, 0.12))"
      : p.$isDarkMode
        ? "rgba(20, 20, 28, 0.85)"
        : "rgba(255, 255, 255, 0.92)"};
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#111")};
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
  transition: border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    border-color: #a970ff;
  }
  &:focus-within {
    box-shadow: 0 0 0 2px rgba(138, 43, 226, 0.35);
  }

  /* Справжній чекбокс — невидимий, але доступний з клавіатури */
  input {
    position: absolute;
    opacity: 0;
    width: 1px;
    height: 1px;
    pointer-events: none;
  }

  .box {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    border-radius: 5px;
    border: 2px solid ${(p) => (p.$checked ? "#a970ff" : "rgba(160, 160, 160, 0.8)")};
    background: ${(p) => (p.$checked ? "#8a2be2" : "transparent")};
    transition: background 0.2s ease, border-color 0.2s ease;
  }
  .box svg {
    width: 12px;
    height: 12px;
    fill: none;
    stroke: #fff;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 16;
    stroke-dashoffset: ${(p) => (p.$checked ? 0 : 16)};
    transition: stroke-dashoffset 0.25s ease;
  }
`;

const SettingsDropdownMenu = styled.div`
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  width: 100%;
  max-width: 100%;
  min-width: 100%;
  background: ${(props) => (props.$isDarkMode ? "#222" : "#fff")};
  /* Пункти беруть колір і межі звідси — меню завжди знає тему */
  color: ${(props) => (props.$isDarkMode ? "#f1eeee" : "#1f2937")};
  --settings-item-border: ${(props) => (props.$isDarkMode ? "#020202" : "#e5e7eb")};
  border: 1px solid #ffb36c;
  border-radius: 8px 8px 0 0;
  display: grid;
  flex-direction: column;
  z-index: 200;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  transform-origin: top center;
  animation: ${(props) => (props.$isClosing ? menuSlideUp : menuSlideDown)} 0.35s
    ease forwards;
  overflow-x: hidden;
  overflow-y: auto;
  height: calc(522px - 100% - 6px);
  /* minmax(0, 1fr): довгий підпис (напр. «Одиниці виміру») не роздуває свою колонку —
     інакше на телефоні друга колонка стискалась до літери в рядок */
  grid-template-columns: repeat(2, minmax(0, 1fr));
  & > * {
    min-width: 0;
    min-height: min-content;
    overflow: hidden;
    overflow-wrap: break-word;
  }
  /* Ряди за висотою вмісту (а не всі як найвищий), вільне місце ділиться між ними —
     так усі пункти влазять без прокрутки */
  grid-template-rows: max-content;
  grid-auto-rows: auto;
  align-content: stretch;
  /* Перший ряд — вкладки. Останній пункт, що лишився сам у ряду, — на всю ширину */
  & > :last-child:nth-child(even) {
    grid-column: 1 / -1;
  }
  @media (max-width: 767px) {
    /* Висота за вмістом, щоб усі пункти було видно; прокрутка лише на дуже низьких екранах */
    height: auto;
    max-height: 90vh;
    /* Телефон: гнучкий ряд по 2 пункти. Пункт, що лишився сам у ряду (напр. GPS), розтягується
       сам — без залежності від парності, яку ламав широкий пункт автоперемикання */
    display: flex;
    /* row явно: у базових стилях лишився flex-direction: column (для сітки він не діяв),
       і пункти ставали в один стовпчик на всю ширину */
    flex-direction: row;
    flex-wrap: wrap;
    align-content: flex-start;
    & > * {
      flex: 1 1 calc(50% - 2px);
      box-sizing: border-box;
    }
    /* Пункт із перемикачем і шкалою у пів ширини не вміщається — на весь ряд */
    & > .wide-mobile {
      flex-basis: 100%;
    }
    overflow-y: auto;
    /* Рядки за висотою вмісту, щоб пояснення не обрізались */
    grid-auto-rows: auto;
  }
`;
/* Шестерня й хрестик лежать одне на одному і плавно змінюють одне одного */
const SettingsIconSwap = styled.span`
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  /* Як іконки в шапці сайту — разом із підписом «Опції» влазить у 40px */
  font-size: 22px;
  width: 1em;
  height: 1em;

  & > svg {
    position: absolute;
    inset: 0;
    width: 1em;
    height: 1em;
    transition: transform 0.3s ease, opacity 0.3s ease;
  }
  & > svg:first-child {
    opacity: ${(props) => (props.$open ? 0 : 1)};
    transform: rotate(${(props) => (props.$open ? "-90deg" : "0deg")});
  }
  & > svg:last-child {
    opacity: ${(props) => (props.$open ? 1 : 0)};
    transform: rotate(${(props) => (props.$open ? "0deg" : "90deg")});
  }
`;
/* Іконки пунктів меню: «вистрибують» при відкритті й погойдуються при наведенні.
   Вимикаються разом з усіма анімаціями (html[data-animations-off]) і при reduced-motion */
const menuIconPop = keyframes`
  0% { transform: scale(0.4) rotate(-25deg); opacity: 0; }
  65% { transform: scale(1.15) rotate(6deg); opacity: 1; }
  100% { transform: scale(1) rotate(0); opacity: 1; }
`;
const menuIconWiggle = keyframes`
  0%, 100% { transform: rotate(0) scale(1); }
  25% { transform: rotate(-12deg) scale(1.08); }
  75% { transform: rotate(12deg) scale(1.08); }
`;
const iconSpin = keyframes`
  to { transform: rotate(360deg); }
`;

const SettingsDropdownItem = styled.button`
 text-align: center;
 padding: 4px 4px;
 display: flex;
 flex-direction: column;
 align-items: center;
 justify-content: center;
  background: transparent;
  font-size: 16px;
 gap: 2px;
  color: inherit;
  border: 1px solid var(--settings-item-border, #f1eeee);
  @media (max-width: 767px) {
    padding: 4px 4px;
    gap: 2px;
    font-size: 14px;
    line-height: 1.2;
  }
  @media (min-width: 768px) {
     /* Компактно: усі пункти мають влізти в меню без прокрутки */
     padding: 2px 8px;
     gap: 1px;
     font-size: 14px;
     line-height: 1.2;
  }
svg {
    font-size: 24px;
    flex-shrink: 0;
    animation: ${menuIconPop} 0.5s cubic-bezier(0.2, 0.9, 0.3, 1.2) 0.15s both;
   @media (max-width: 767px) {
    font-size: 20px;
  }
   @media (min-width: 768px) {
    font-size: 20px;
  }
}
  &:hover svg {
    animation: ${menuIconWiggle} 0.5s ease;
  }
  @media (prefers-reduced-motion: reduce) {
    svg, &:hover svg { animation: none; }
  }
`;

/* Вкладки меню ⚙ — на кожній лише кілька пунктів, тож нічого не сплющується */
const SettingsTabs = styled.div`
  grid-column: 1 / -1;
  display: flex;
  border-bottom: 1px solid #ffb36c;

  button {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    flex: 1 1 0;
    min-width: 0;
    min-height: 48px;
    padding: 5px 4px;
    background: transparent;
    color: inherit;
    border: none;
    border-bottom: 3px solid transparent;
    font-size: 12px;
    font-weight: 700;
    line-height: 1.2;
    cursor: pointer;
  }
  svg {
    flex: none;
    font-size: 20px;
  }
  span {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  button[aria-selected="true"] {
    color: #ff9d3b;
    border-bottom-color: #ff9d3b;
  }
  button:focus-visible {
    outline: 2px solid #00afce;
    outline-offset: -2px;
  }
`;

/* Маленька кнопка-«пігулка» в пункті меню «Стиль графіка» (Годинний / 16 днів) */
const ChartStyleChip = styled.button`
  padding: 2px 10px;
  border-radius: 999px;
  border: 1px solid rgba(192, 132, 252, 0.6);
  background: rgba(192, 132, 252, 0.12);
  color: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
  &:hover,
  &:focus-visible {
    background: rgba(192, 132, 252, 0.3);
    border-color: #c084fc;
    outline: none;
  }
`;

/* Іконка автоперемикання крутиться, поки воно увімкнене: що частіше — то швидше */
const SpinningIcon = styled.span`
  display: inline-flex;
  ${(p) =>
    p.$on &&
    css`
      animation: ${iconSpin} ${Math.min(12, Math.max(2, p.$seconds / 10))}s linear infinite;
    `}
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/* Підпис «Одиниці виміру»: по черзі показує, що в яких одиницях (як плитка в правій панелі),
   поточна одиниця виділена, поруч — інші можливі варіанти.
   items: [{ title, current, others: [] }] */
const UNITS_CYCLE_MS = 2600;
const UNIT_SHORT_TITLES = {
  get temp() { return i18n.t("newsWeather.Weather.temperatura"); },
  get wind() { return i18n.t("newsWeather.Weather.viter"); },
  get pressure() { return i18n.t("newsWeather.Weather.tysk"); },
  get distance() { return i18n.t("newsWeather.Weather.vidstan"); },
  get precip() { return i18n.t("newsWeather.Weather.opady"); },
};
const UnitsCycleHint = ({ items }) => {
  const animationsDisabled = useAnimationsDisabled();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (animationsDisabled || items.length < 2) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % items.length), UNITS_CYCLE_MS);
    return () => clearInterval(timer);
  }, [animationsDisabled, items.length]);

  if (animationsDisabled) {
    return <SettingsItemHint>{items.map((it) => it.current).join(" · ")}</SettingsItemHint>;
  }
  const item = items[index % items.length];
  return (
    <SettingsItemHint aria-live="off">
      <SettingsCycleText key={index}>
        {item.title}: <b style={{ color: "#ffb36c", fontWeight: 700 }}>{item.current}</b>
        {item.others.length > 0 && <> {i18n.t("newsWeather.Weather.takozh")} {item.others.join(", ")}</>}
      </SettingsCycleText>
    </SettingsItemHint>
  );
};

/* Дрібне пояснення під назвою пункту налаштувань */
const SettingsItemHint = styled.span`
  font-size: 11px;
  line-height: 1.3;
  font-weight: 500;
  /* Розбірливіше: майже повна непрозорість; колір — від пункту (GPS зелений/червоний тощо) */
  opacity: 0.88;
  @media (max-width: 767px) {
    font-size: 11px;
  }
  @media (min-width: 768px) {
    font-size: 11.5px;
    line-height: 1.2;
  }
`;
/* Підказка під назвою головної картки, коли показано Київ замість GPS-локації */
/* Звичайний текст з іконкою всередині рядка — переноситься словами, а не стовпчиком */
const LocationHintText = styled.p`
  margin: 2px 0 0;
  font-size: 11px;
  line-height: 1.3;
  color: ${(props) => (props.$isDarkMode ? "#fcfcfc" : "#555")};
  opacity: 0.85;
  /* inline-block: загальні стилі роблять svg блоком, і шестерня падала на окремий рядок */
  svg {
    display: inline-block;
    font-size: 13px;
    vertical-align: -2px;
  }
  @media (max-width: 767px) {
    font-size: 9px;
    svg {
      font-size: 11px;
    }
  }
`;
const LocationHint = ({ isDarkMode }) => (
  <LocationHintText $isDarkMode={isDarkMode}>
    {i18n.t("newsWeather.Weather.natysnit")} <BiCog aria-label={i18n.t("newsWeather.Weather.shesterniu")} /> {i18n.t("newsWeather.Weather.dliaSvoieiLokatsii")}
  </LocationHintText>
);
/* Плитки блокового режиму (годинний / 16 днів) */
const BlockStatGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 3px;
  /* Телефон: непарна остання плитка (напр. «Хмари») — на всю ширину, без порожньої клітинки */
  @media (max-width: 767px) {
    & > :last-child:nth-child(odd) {
      grid-column: 1 / -1;
    }
  }
  /* Планшет і комп'ютер: плитки по 4 в ряд; неповний останній ряд розтягується на всю ширину */
  @media (min-width: 768px) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    & > :last-child:nth-child(4n + 1) {
      grid-column: 1 / -1;
    }
    & > :nth-last-child(2):nth-child(4n + 1),
    & > :last-child:nth-child(4n + 2) {
      grid-column: span 2;
    }
    & > :last-child:nth-child(4n + 3) {
      grid-column: span 2;
    }
  }
  /* Телефон, день на всю ширину: плитки по 3 в ряд (сітка з 6 частин). Неповний останній ряд
     без порожнечі: одна плитка — на всю ширину, дві — по половині */
  ${(p) =>
    p.$three &&
    css`
      @media (max-width: 767px) {
        && {
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 5px;
        }
        && > * {
          grid-column: span 2;
        }
        && > :last-child:nth-child(3n + 1) {
          grid-column: 1 / -1;
        }
        && > :nth-last-child(2):nth-child(3n + 1),
        && > :last-child:nth-child(3n + 2) {
          grid-column: span 3;
        }
      }
    `}
`;
const BlockStatTile = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  min-width: 0;
  min-height: 44px;
  padding: 3px 3px;
  box-sizing: border-box;
  text-align: center;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  /* Телефон: м’яко заокруглені, як половинки «День / Ніч» */
  @media (max-width: 767px) {
    border-radius: 8px;
  }
  svg {
    font-size: 19px;
    flex-shrink: 0;
    margin-bottom: 1px;
  }
  /* Телефон: плитка нижча — маленька іконка в одному рядку з підписом, значення під ними.
     Так картка дня (12 плиток у 2 стовпчики) коротша майже на третину */
  /* Рядок, що переноситься, а не сітка з центруванням: ширший за плитку вміст іде лише вправо
     (і обрізається), а не вилазить за лівий край, як було з justify-content: center */
  @media (max-width: 767px) {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    align-content: center;
    justify-content: flex-start;
    gap: 0 3px;
    min-height: 0;
    padding: 5px 6px;
    text-align: left;
    overflow: hidden;
    svg {
      font-size: 14px;
      margin-bottom: 0;
    }
    & > :first-child {
      flex: 0 0 auto;
      display: inline-flex;
    }
    /* Підпис — поруч з іконкою, переноситься словами */
    & > :nth-child(2) {
      flex: 1 1 0;
      min-width: 0;
    }
    /* Значення й допис (напрям, пориви) — на всю ширину плитки */
    & > :nth-child(n + 3) {
      flex: 0 0 100%;
      min-width: 0;
    }
  }
  /* Світла тема: темний ореол навколо іконки (перший дочірній) — бліді кольори
     (сніг, хмарність, видимість) інакше зливаються з білим фоном */
  & > :first-child {
    filter: ${(p) => (p.$halo ? ICON_HALO_FILTER : "none")};
  }
`;
const BlockStatLabel = styled.div`
  font-size: 10px;
  line-height: 1.15;
  opacity: 0.75;
  /* Слово, довше за вузьку плитку («Ймовірність»), переноситься, а не обрізається краєм */
  overflow-wrap: break-word;
`;
const BlockStatValue = styled.div`
  font-size: 13px;
  font-weight: 700;
  line-height: 1.2;
  overflow-wrap: anywhere;
  /* 4 плитки в ряд — значення трохи менші, щоб вміщались */
  @media (min-width: 768px) {
    font-size: 12px;
  }
  /* Телефон: значення — головне в плитці, трохи більше й з відступом від підпису */
  @media (max-width: 767px) {
    font-size: 14px;
    margin-top: 1px;
  }
`;
const EXTENDED_DAYS_PREF = "dailyExtended28"; // перемикач «28 днів» (дні 17–28 — тенденція EC46)
// Блоки 16 днів: "all" — усі в ряд, "2" — по 2 дні на сторінку
const DAILY_BLOCKS_GAP = 10; // px між картками днів (і годин)
// Блоки годин: планшет і ПК — по 4 на сторінку (2 вгорі, 2 внизу), телефон — парами, як дні
const HOURLY_PER_PAGE_WIDE = 4;
// Телефон — по ОДНІЙ годині на всю ширину (як дні): у пів ширини плитки були вузькі,
// підписи («Пориви», «Вологість») рвались посеред слова
const HOURLY_PER_PAGE_PHONE = 1;

/* Годинна картка 2×2: 8 плиток у два ряди по 4, значок — у кольоровому кружечку */
const CompactHourStats = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
`;
const CompactHourTile = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  min-width: 0;
  padding: 3px 2px;
  text-align: center;
  border-radius: 10px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--tint) 13%, transparent), rgba(127, 127, 127, 0.08));
  border: 1px solid color-mix(in srgb, var(--tint) 22%, transparent);

  .badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    /* Темна підкладка в обох темах — бліді значки (сніг, випаровування) видно й на білому */
    background: ${(p) => (p.$isDarkMode ? "color-mix(in srgb, var(--tint) 22%, transparent)" : "#1d2438")};
    box-shadow: 0 0 8px color-mix(in srgb, var(--tint) 35%, transparent);
  }
  .badge svg {
    font-size: 14px;
  }
  .label {
    max-width: 100%;
    font-size: 9.5px;
    line-height: 1.1;
    opacity: 0.72;
    /* Довге слово («Випаровування») у вузькій плитці переноситься, а не обрізається */
    overflow-wrap: anywhere;
    hyphens: auto;
  }
  .value {
    font-size: 13px;
    font-weight: 800;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
`;

// Панель гортання блоків 16 днів: ‹ 15.11 – 16.11 · 1 з 8 ›
const DailyPager = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
  font-weight: 700;
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#1a1a1a")};

  small {
    font-weight: 500;
    opacity: 0.7;
  }

  /* Підпис пари днів — кнопка-список (невидимий select поверх) */
  .jump {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    min-width: 0;
    padding: 4px 8px;
    border-radius: 8px;
    cursor: pointer;
    transition: background 0.15s ease;
    > svg {
      flex-shrink: 0;
      font-size: 16px;
      opacity: 0.8;
    }
    /* Дати — цілим рядком, без трикрапки; «1 з 8» на телефоні — дрібно другим рядком */
    > span {
      min-width: 0;
      white-space: nowrap;
      text-align: center;
      line-height: 1.15;
    }
    @media (max-width: 420px) {
      padding: 2px 4px;
      font-size: 12px;
      > span small {
        display: block;
        font-size: 10px;
      }
      .pager-dot {
        display: none;
      }
    }
    /* Місячний прогноз: поруч суцільна панель кнопок, тож «1 з 14» — другим рядком і на ПК */
    ${(p) => p.$stacked && `
      > span small { display: block; font-size: 10px; }
      .pager-dot { display: none; }
    `}
    /* На телефоні панель темна в обох темах — і дата має бути світла */
    ${(p) => p.$onDark && "color: #fff;"}
    &:hover {
      background: ${(p) => (p.$isDarkMode ? "rgba(138, 43, 226, 0.3)" : "rgba(138, 43, 226, 0.12)")};
    }
    &:focus-within {
      outline: 2px solid #a970ff;
      outline-offset: 1px;
    }
    select {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      cursor: pointer;
      font-size: 14px;
      /* Випадний список — під тему. Колір і фон задаємо ЯВНО і для select, і для option:
         інакше пункти успадковують білий текст панелі й зливаються з білим списком */
      color-scheme: ${(p) => (p.$isDarkMode ? "dark" : "light")};
      color: ${(p) => (p.$isDarkMode ? "#ffffff" : "#1a1a1a")};
      background: ${(p) => (p.$isDarkMode ? "#1e1e2a" : "#ffffff")};
    }
    option {
      color: ${(p) => (p.$isDarkMode ? "#ffffff" : "#1a1a1a")};
      background: ${(p) => (p.$isDarkMode ? "#1e1e2a" : "#ffffff")};
      font-weight: 600;
    }
    option:checked {
      color: #ffffff;
      background: #8a2be2;
    }
  }

  button {
    display: inline-grid;
    place-items: center;
    width: 34px;
    height: 30px;
    border-radius: 8px;
    border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255, 255, 255, 0.25)" : "rgba(0, 0, 0, 0.15)")};
    background: ${(p) => (p.$isDarkMode ? "rgba(20, 20, 28, 0.85)" : "rgba(255, 255, 255, 0.95)")};
    color: inherit;
    font-size: 20px;
    cursor: pointer;
    transition: border-color 0.15s ease, background 0.15s ease;

    &:hover:not(:disabled) {
      border-color: #a970ff;
      background: ${(p) => (p.$isDarkMode ? "rgba(138, 43, 226, 0.3)" : "rgba(138, 43, 226, 0.12)")};
    }
    &:focus-visible {
      outline: 2px solid #a970ff;
      outline-offset: 1px;
    }
    &:disabled {
      opacity: 0.35;
      cursor: default;
    }
    /* Телефон: кнопки ‹ Вчора / › без рамки */
    @media (max-width: 767px) {
      border: none;
    }
    svg {
      max-width: none;
    }
    @media (max-width: 420px) {
      width: 28px;
      height: 28px;
      font-size: 18px;
    }
    /* «‹ Вчора» — кнопка з підписом */
    &.wide {
      @media (max-width: 420px) {
        padding: 0 6px 0 2px;
        font-size: 12px;
      }
      display: inline-flex;
      align-items: center;
      gap: 2px;
      width: auto;
      padding: 0 10px 0 4px;
      font-size: 13px;
      font-weight: 700;
      svg {
        font-size: 20px;
      }
    }
  }
`;

// Плагіни Chart.js для основних графіків (стабільний масив — щоб графік не перестворювався)
const CHART_PLUGINS = [fastsPlugin, valueLabelsPlugin, hotOutlinePlugin, fadePlugin];

// Підказка над графіком: як читати стрілки вітру й підписи біля точок
// Підказка-компас стоїть у рядку легенди між кнопками, тож висоту графіка не забирає
/** Чи перенісся flex-рядок на 2+ ряди: останній дочірній елемент нижче за перший.
    Повертає [callback-ref для контейнера, wrapped] */
const useFlexWrapped = () => {
  const [wrapped, setWrapped] = useState(false);
  const observerRef = useRef(null);
  const ref = useCallback((el) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    if (!el || typeof ResizeObserver === "undefined") return;
    const check = () => {
      const kids = el.children;
      if (kids.length < 2) return;
      setWrapped(kids[kids.length - 1].offsetTop > kids[0].offsetTop + 4);
    };
    const observer = new ResizeObserver(check);
    observer.observe(el);
    // Діти теж: перенос міг статися через зміну вмісту (бейдж тренду, шрифти)
    Array.from(el.children).forEach((child) => observer.observe(child));
    observerRef.current = observer;
    check();
  }, []);
  // Окремого useEffect-очищення не треба: при розмонтуванні React сам
  // викликає ref(null) — там і disconnect.
  return [ref, wrapped];
};

// Спливні підказки на точках графіків: "true" — вимкнені
const CHART_TIPS_OFF_KEY = "chart_tooltips_off";
// Сховані кольорові шкали під графіком (спільно для всіх графіків і карток)
// Осі графіків: рівно 6 позначок на обох, щоб праві числа стояли напроти ліній сітки
const AXIS_LINES = 6;
const TEMP_STEPS = [1, 2, 3, 4, 5, 8, 10]; // температура — лише цілими градусами
const VALUE_STEPS = [1, 1.5, 2, 3, 4, 5, 8, 10];
const sixAxisLines = (steps) => (axis) => {
  const { min, max } = axis;
  if (!Number.isFinite(min) || !Number.isFinite(max)) return;
  const spaces = AXIS_LINES - 1;
  const raw = Math.max((max - min) / spaces, steps === TEMP_STEPS ? 1 : 0.1);
  let pow = 10 ** Math.floor(Math.log10(raw));
  let step;
  let low;
  for (let i = 0; ; i += 1) {
    if (i === steps.length) {
      i = 0;
      pow *= 10;
    }
    step = steps[i] * pow;
    low = Math.floor(min / step) * step;
    if (step >= raw - 1e-9 && low + step * spaces >= max - 1e-9) break;
  }
  // Вільне місце ділимо порівну зверху й знизу, але вітер чи опади не пускаємо нижче нуля
  const spare = Math.floor((low + step * spaces - max) / step + 1e-9);
  low -= Math.floor(spare / 2) * step;
  if (steps !== TEMP_STEPS && min >= 0) low = Math.max(0, low);
  const round = (v) => Number(v.toFixed(4));
  axis.ticks = Array.from({ length: AXIS_LINES }, (_, i) => ({ value: round(low + step * i) }));
  axis.min = axis.ticks[0].value;
  axis.max = axis.ticks[spaces].value;
};
const TEMP_SCALE_OFF_KEY = "chart_scale_temp_off";
const RIGHT_SCALE_OFF_KEY = "chart_scale_right_off";

/* Заливка під лінією правої осі: насичена біля лінії, донизу тане */
const areaGradient = (rgb, opacity) => (context) => {
  const { ctx, chartArea } = context.chart;
  if (!chartArea) return `rgba(${rgb}, ${opacity * 0.2})`;
  const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
  gradient.addColorStop(0, `rgba(${rgb}, ${opacity * 0.45})`);
  gradient.addColorStop(1, `rgba(${rgb}, 0)`);
  return gradient;
};

const WeatherCardComponent = ({
  user,
  card,
  isDarkMode,
  isLocationEnabled,
  isExtremeTemp,
  isExtremeWind,
  isExtremeUV,
  index,
  totalCards,
  handleRefreshCard,
  handleDeleteCard,
  handleRenameCard,
  setIsLocationEnabled,
  customHolidayName,
  currentTimeString,
  layout,
}) => {
  const dispatch = useDispatch();
  const { registerRef } = useTutorial?.() || { registerRef: () => {} };
  const customDays = useSelector((state) => state.calendar?.customDays || []);
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState(card.locationName);
  const shortNames = useShortPlaceNames();
  const hour12 = useHour12();

  // Бета «Озвучення прогнозу»
  const isVoiceBeta = useBeta("voiceForecast");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const handleSpeakForecast = async () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    const { engine } = getVoiceSettings();
    let progressToastShown = false;
    try {
      // Голоси українські — опис погоди беремо українською, тож її переклад має бути завантажений
      await i18n.loadLanguages("uk");
      await speak(buildForecastSpeech(card), {
        // Перший запуск Piper качає модель — показуємо хід завантаження
        onProgress: ({ loaded, total }) => {
          if (engine !== "piper" || !total || loaded >= total) return;
          progressToastShown = true;
          toast.loading(i18n.t("newsWeather.Weather.zavantazhenniaHolosu", { Math: Math.round((loaded / total) * 100) }), {
            id: "voice-model-download",
          });
        },
      });
    } catch (err) {
      console.error("Forecast speech failed:", err);
      toast.error(i18n.t("newsWeather.Weather.neVdalosiaOzvuchytyProhnoz"), {
        id: "voice-error",
      });
    } finally {
      if (progressToastShown) toast.dismiss("voice-model-download");
      setIsSpeaking(false);
    }
  };
  // Картку прибрали з екрана (карусель, видалення) — замовкаємо, але лише якщо говорила саме вона
  const isSpeakingRef = useRef(false);
  isSpeakingRef.current = isSpeaking;
  useEffect(
    () => () => {
      if (isSpeakingRef.current) stopSpeaking();
    },
    [],
  );

  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedHourlyDay, setSelectedHourlyDay] = useState(0);
  const [hourlyViewMode, setHourlyViewMode] = useState("charts");
  const [dailyViewMode, setDailyViewMode] = useState("charts");
  // Телефон, «Рядки»: розгорнутий список показників (кнопка в рядку перемикачів)
  const [rowsPickerOpen, setRowsPickerOpen] = useState(false);
  // Телефон: згорнута шапка картки — лише назва й кнопки в один рядок (пам'ятається)
  const [headerCollapsed, setHeaderCollapsed] = useState(() => {
    try {
      return localStorage.getItem("weatherCard.headerCollapsed") === "1";
    } catch {
      return false;
    }
  });
  const toggleHeaderCollapsed = () =>
    setHeaderCollapsed((v) => {
      try {
        localStorage.setItem("weatherCard.headerCollapsed", v ? "0" : "1");
      } catch {
        /* приватний режим */
      }
      return !v;
    });
  const [archiveViewMode, setArchiveViewMode] = useState("charts");
  const [isNarrowScreen, setIsNarrowScreen] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768
  );
  useEffect(() => {
    const onResize = () => setIsNarrowScreen(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  // «Блоки» годин: які плитки сховані (ключ — назва плитки), свій вибір у кожної картки;
  // «Застосувати до всіх карток» робить його загальним.
  // Телефон (година на всю ширину, плитки по 3) — окремий вибір: типово видно перші 6
  // (вітер, пориви, градус вітру, вологість, точка роси, опади), решта — у «Показниках».
  // ПК — як було: сховані лише ґрунт, випаровування, рівень 0°C
  const BLOCKS_PICK_KEY = isNarrowScreen ? "weatherBlocks.v3.hidden.hourly" : "weatherBlocks.v2.hidden.hourly";
  const blocksHiddenRaw = useCardPick(BLOCKS_PICK_KEY, card.id, isNarrowScreen ? undefined : legacyLocal(BLOCKS_PICK_KEY));
  const blocksHidden = useMemo(() => {
    try {
      const v = blocksHiddenRaw ? JSON.parse(blocksHiddenRaw) : null;
      if (Array.isArray(v)) return v;
    } catch {
      /* зіпсоване значення — беремо типове */
    }
    const keys = isNarrowScreen
      ? ["snihovyiPokryv", "grunt", "riven0C", "vyparovuvannia", "tysk"]
      : ["grunt", "vyparovuvannia", "riven0C"];
    return keys.map((k) => i18n.t(`newsWeather.Weather.${k}`));
  }, [blocksHiddenRaw, isNarrowScreen]);
  const setBlocksHidden = (update) =>
    setCardPick(BLOCKS_PICK_KEY, card.id, JSON.stringify(typeof update === "function" ? update(blocksHidden) : update));
  // «Блоки» днів: які плитки сховані (ключ — назва плитки), свій вибір у кожної картки.
  // Телефон — окремий вибір: типово видно перші 6 (вітер, градус вітру, УФ, ймовірність опадів,
  // дощ, сніг), решта — у «Показниках». На ПК типово видно все
  const DAILY_BLOCKS_PICK_KEY = isNarrowScreen ? "weatherBlocks.v1.hidden.daily" : "weatherBlocks.v1.hidden.daily.wide";
  const dailyBlocksHiddenRaw = useCardPick(DAILY_BLOCKS_PICK_KEY, card.id);
  const dailyBlocksHidden = useMemo(() => {
    try {
      const v = dailyBlocksHiddenRaw ? JSON.parse(dailyBlocksHiddenRaw) : null;
      if (Array.isArray(v)) return v;
    } catch {
      /* зіпсоване значення — беремо типове */
    }
    if (!isNarrowScreen) return [];
    return [
      "khmarnist",
      "vydymist",
      "vyparovuvannia",
      "tsyvilniSutinky",
      "navihatsiiniSutinky",
      "astronomichniSutinky",
    ].map((k) => i18n.t(`newsWeather.Weather.${k}`));
  }, [dailyBlocksHiddenRaw, isNarrowScreen]);
  const setDailyBlocksHidden = (update) =>
    setCardPick(
      DAILY_BLOCKS_PICK_KEY,
      card.id,
      JSON.stringify(typeof update === "function" ? update(dailyBlocksHidden) : update),
    );
  // Картка на комп'ютері має фіксовану висоту (542px): 295px — щоб під графіком вміщались
  // скролбар і шкала кольорів, без бокового скролбара картки
  const defaultChartHeight = isNarrowScreen ? "250px" : "295px";
  // Шапка погодинного графіка в ряду з вибором дня буває в 1 ряд (ПК) або в 2 (планшет) —
  // від цього залежить, скільки висоти лишається графіку
  const [hourlyHeadTall, setHourlyHeadTall] = useState(false);
  const hourlyHeadObserver = useRef(null);
  const hourlyLeftRef = useCallback((el) => {
    hourlyHeadObserver.current?.disconnect();
    if (!el || typeof ResizeObserver === "undefined") return;
    const check = () => setHourlyHeadTall(el.offsetHeight > 70);
    hourlyHeadObserver.current = new ResizeObserver(check);
    hourlyHeadObserver.current.observe(el);
    check();
  }, []);
  // Розділи «Смарт» на телефоні згортаються; спочатку відкритий лише перший
  const [openRuleSections, setOpenRuleSections] = useState(["dayNight"]);
  const [units, setUnits] = useState(DEFAULT_UNITS);
  const [unitsGlobal, setUnitsGlobal] = useState(true); // одиниці спільні для всіх карток
  const unit = units.temp; // "C", "K", "F"
  // Похибка прогнозу (розбіжність моделей) для підпису біля температури: «±1.0°C»; менше 0,1° — не показуємо
  const tempSpreadLabel =
    card.accuracy?.models?.length > 0 && typeof card.accuracy.tempSpread === "number" && card.accuracy.tempSpread >= 0.1
      ? `±${(unit === "F" ? card.accuracy.tempSpread * 1.8 : card.accuracy.tempSpread).toFixed(1)}${unit === "F" ? "°F" : unit === "K" ? "K" : "°C"}`
      : null;
  const tempSpreadTitle = tempSpreadLabel
    ? i18n.t("newsWeather.Weather.medianaProhnoziv", { v0: card.accuracy.models.map((m) => CONSENSUS_MODEL_LABELS[m] || m).join(", ") })
    : undefined;
  const fmt = makeFormatters(units);
  const [isUnitsModalOpen, setIsUnitsModalOpen] = useState(false);
  // «Поділитися погодою»: SVG індика з шапки картки; null — вікно закрите
  const turkeyRef = useRef(null);
  const [shareTurkey, setShareTurkey] = useState(null);
  const [menuTab, setMenuTab] = useState("main"); // вкладка меню ⚙
  const chartTipsOn = usePrefValue(CHART_TIPS_OFF_KEY, "false") !== "true";
  const tempScaleOff = usePrefValue(TEMP_SCALE_OFF_KEY, "false") === "true";
  const rightScaleOff = usePrefValue(RIGHT_SCALE_OFF_KEY, "false") === "true";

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

  // Плитка «Смарт-прогноз» по черзі показує розділи прогнозу з короткими фактами
  const smartTileSteps = (() => {
    const t = (k, o) => i18n.t(`newsWeather.Weather.${k}`, o);
    const num = (v) => {
      const n = parseFloat(v);
      return Number.isFinite(n) ? n : null;
    };
    const days = (card.daily16 || card.daily || []).filter((d) => !(d?.fullDate && d.fullDate < todayIso));
    const today = days[0];
    const steps = [];
    const dayT = num(today?.temp_day);
    const nightT = num(today?.temp_night);
    if (dayT !== null && nightT !== null) {
      steps.push({ Icon: BsMoonStarsFill, color: "#facc15", text: t("smartDenNich", { v0: fmt.temp(dayT), v1: fmt.temp(nightT) }) });
    }
    const prob = num(today?.precipitation_probability_max);
    if (prob !== null) {
      steps.push({ Icon: FaCloudRain, color: "#38bdf8", text: t("smartOpady", { v0: Math.round(prob) }) });
    }
    const gust = num(today?.wind_gusts_max) ?? num(card.current?.wind_gusts_10m);
    if (gust !== null) {
      steps.push({ Icon: BiWind, color: "#00eeff", text: t("smartPoryvy", { v0: fmt.wind(gust) }) });
    }
    const hum = num(card.current?.humidity);
    if (hum !== null) {
      steps.push({ Icon: FaDroplet, color: "#ec4899", text: t("smartVolohist", { v0: Math.round(hum) }) });
    }
    steps.push({ Icon: GiWheat, color: "#d97706", text: t("smartPrykmety") });
    const week = days.slice(0, 7).flatMap((d) => [num(d?.temp_day), num(d?.temp_night)]).filter((v) => v !== null);
    if (week.length) {
      steps.push({ Icon: BiLineChart, color: "#a855f7", text: t("smartTyzhden", { v0: fmt.temp(Math.min(...week)), v1: fmt.temp(Math.max(...week)) }) });
    }
    steps.push({ Icon: FaLightbulb, color: "#10b981", text: t("smartPorady") });
    return steps;
  })();

  // Блоки 16 днів: «all» — усі в ряд із прокруткою, «2» — по 2 дні на сторінку з гортанням.
  // Вибір спільний для всіх карток і запам'ятовується
  // Блоки 16 днів — завжди «по 2 дні»: усі дні в ряду (можна гортати скролом),
  // а стрілки ‹ › швидко перескакують на наступну пару
  // Телефон — по ОДНОМУ дню на всю ширину: у пів ширини (~190px) 12 плиток, день/ніч і опис
  // погоди переносились і обрізались. На всю ширину плитки стають по 3 в ряд
  const dailyBlocksPaging = isNarrowScreen ? 1 : 2;
  // Проміжок між картками блоків (години й дні): на телефоні вужчий — більше місця самим карткам
  const blocksGap = isNarrowScreen ? 0 : DAILY_BLOCKS_GAP;
  const [dailyBlocksPage, setDailyBlocksPage] = useState(0);
  const dailyBlocksPages = dailyBlocksPaging ? Math.max(1, Math.ceil(dailyList.length / dailyBlocksPaging)) : 1;
  const safeDailyBlocksPage = Math.min(dailyBlocksPage, dailyBlocksPages - 1);
  const dailyBlocksScrollRef = useRef(null);
  const dailyBlocksScrollRaf = useRef(0);

  // Ширина однієї «сторінки» (пари карток із проміжками) у пікселях прокрутки
  const getDailyBlocksStep = () => {
    const firstCard = dailyBlocksScrollRef.current?.firstElementChild?.firstElementChild;
    return firstCard ? (firstCard.offsetWidth + blocksGap) * dailyBlocksPaging : 0;
  };

  // Стрілки: плавно прокручуємо до потрібної пари днів
  const goToDailyBlocksPage = (page) => {
    const target = Math.max(0, Math.min(page, dailyBlocksPages - 1));
    setDailyBlocksPage(target);
    const el = dailyBlocksScrollRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: target * getDailyBlocksStep(), behavior: reduce ? "auto" : "smooth" });
  };

  // Прокрутка мишею/пальцем — номер сторінки й дати в підписі встигають за нею
  const handleDailyBlocksScroll = () => {
    cancelAnimationFrame(dailyBlocksScrollRaf.current);
    dailyBlocksScrollRaf.current = requestAnimationFrame(() => {
      const el = dailyBlocksScrollRef.current;
      const step = getDailyBlocksStep();
      if (!el || !step) return;
      const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2;
      setDailyBlocksPage(atEnd ? dailyBlocksPages - 1 : Math.round(el.scrollLeft / step));
    });
  };

  // Перемкнули режим або вчорашній день — починаємо з першої пари
  useEffect(() => {
    setDailyBlocksPage(0);
    dailyBlocksScrollRef.current?.scrollTo({ left: 0 });
  }, [dailyBlocksPaging, showPastDay]);
  useEffect(() => () => cancelAnimationFrame(dailyBlocksScrollRaf.current), []);

  // Астрономія для блоків 16-денного прогнозу (рахується лише при зміні даних картки)
  const dailyAstro = useMemo(
    () =>
      dailyList.map((d) => ({
        twilight: getTwilightData(d.fullDate, card.lat, card.lon),
        moon: getMoonDetails(d.fullDate, card.lat, card.lon),
        dayDiff: getDayLengthDiff(d.fullDate, card.lat, card.lon),
        polar: getPolarInfo(d.fullDate, card.lat, card.lon),
      })),
    [dailyList, card.lat, card.lon],
  );

  // Місяць сьогодні — для плитки «Астрокалендар» у бічному меню
  const astroToday = localNowKey(card.utcOffsetSeconds).slice(0, 10);
  const moonToday = useMemo(() => getMoonDetails(`${astroToday}T12:00:00`, card.lat, card.lon), [astroToday, card.lat, card.lon]);

  const [cityImage, setCityImage] = useState(card.cityImage || "");
  const [bgMode, setBgMode] = useState(DEFAULT_CARD_BG);
  const isCitySidebarHidden = usePrefValue(CITY_SIDEBAR_HIDDEN_KEY, "false") === "true";
  const carouselArrowsOn = usePrefValue(CAROUSEL_ARROWS_HIDDEN_KEY, "false") !== "true";
  const carouselNumbersOn = usePrefValue(CAROUSEL_NUMBERS_HIDDEN_KEY, "false") !== "true";
  // Простий вигляд «Зараз»: лише температура, опади й що вдягти (Параметри → вигляд картки погоди)
  const { isShown: isHolidayShown, isFastShown } = useHolidayPrefs();
  const isSimpleView = usePrefValue(WEATHER_VIEW_KEY, "detailed") === "simple";
  // Свій вибір у кожної картки (порожньо — усі показано); загальний — після «Застосувати до всіх»
  const nowTilesHiddenRaw = useCardPick(NOW_TILES_HIDDEN_KEY, card.id) ?? "";
  const hiddenNowTiles = useMemo(() => new Set(nowTilesHiddenRaw.split(",").filter(Boolean)), [nowTilesHiddenRaw]);
  const showNowTile = (key) => !hiddenNowTiles.has(key);
  const [isNowTilesOpen, setIsNowTilesOpen] = useState(false);
  const toggleNowTile = (key) => {
    const next = new Set(hiddenNowTiles);
    if (next.has(key)) next.delete(key);
    else {
      // Хоч одна плитка лишається, інакше вкладка була б порожня
      if (NOW_TILE_OPTIONS.filter((o) => !next.has(o.key)).length <= 1) return;
      next.add(key);
    }
    setCardPick(NOW_TILES_HIDDEN_KEY, card.id, [...next].join(","));
  };
  const shownNowTilesCount = NOW_TILE_OPTIONS.filter((o) => !hiddenNowTiles.has(o.key)).length;
  // Кнопка «Показники» прямо у вкладці «Зараз» (як у «Годинній») — свій стан, окремо від меню ⚙
  const [isNowPickerOpen, setIsNowPickerOpen] = useState(false);
  // Список лягає поверх плиток і може накрити саму плитку «Показники» — тож закривається
  // і тапом поза ним, і клавішею Esc
  const nowPickerRef = useRef(null);
  const nowPickerTileRef = useRef(null);
  useEffect(() => {
    if (!isNowPickerOpen) return undefined;
    const onDown = (e) => {
      if (nowPickerRef.current?.contains(e.target) || nowPickerTileRef.current?.contains(e.target)) return;
      setIsNowPickerOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setIsNowPickerOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [isNowPickerOpen]);
  // Той самий вибір, що «Показники» в погодинному: 2 колонки, іконка, галочка; «Авто» — усі плитки
  const renderNowTilesPicker = (open) => (
    <MetricPicker
      open={open}
      dark={isDarkMode}
      count={i18n.t("newsWeather.Weather.pokaznykyZ", { shown: shownNowTilesCount, total: NOW_TILE_OPTIONS.length })}
      items={NOW_TILE_OPTIONS.map(({ key, label, Icon, color }) => ({
        key,
        title: nowTileLabel(label),
        icon: <Icon style={{ color }} />,
      }))}
      isOn={(key) => !hiddenNowTiles.has(key)}
      onToggle={toggleNowTile}
      auto={hiddenNowTiles.size === 0}
      onAuto={() => setCardPick(NOW_TILES_HIDDEN_KEY, card.id, "")}
      onApplyAll={() => applyPickToAll(NOW_TILES_HIDDEN_KEY, nowTilesHiddenRaw)}
    />
  );
  const [isBgModalOpen, setIsBgModalOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isDropdownClosing, setIsDropdownClosing] = useState(false);
  const isAiAttached = useIsAiAttached(`weather-${card.id}`);

  useEffect(() => {
    loadCardUnits(card.id).then(({ useGlobal, units: loaded }) => {
      setUnitsGlobal(useGlobal);
      setUnits(loaded);
    });
    const handleUnitsChange = (e) => {
      const detail = e.detail;
      if (!isUnitsEventForCard(detail, card.id)) return;
      const next = { ...DEFAULT_UNITS, ...detail.units };
      setUnits(next);
      setUnitsGlobal(detail.useGlobal);
      // Вимкнули "для всіх карток": кожна картка зберігає поточні одиниці як власні
      if (!detail.useGlobal && detail.cardId === undefined) {
        localforage.setItem(cardUnitsKey(card.id), next);
      }
    };
    window.addEventListener("unitsChanged", handleUnitsChange);
    return () => window.removeEventListener("unitsChanged", handleUnitsChange);
  }, [card.id]);

  const changeUnits = (next) => {
    if (unitsGlobal) {
      localforage.setItem(UNITS_GLOBAL_KEY, next);
      window.dispatchEvent(new CustomEvent("unitsChanged", { detail: { units: next, useGlobal: true } }));
      return;
    }
    localforage.setItem(cardUnitsKey(card.id), next);
    window.dispatchEvent(
      new CustomEvent("unitsChanged", { detail: { units: next, useGlobal: false, cardId: card.id } }),
    );
  };

  // Увімкнення: одиниці цієї картки стають спільними для всіх
  const toggleUnitsGlobal = (enabled) => {
    localforage.setItem(UNITS_USE_GLOBAL_KEY, enabled);
    if (enabled) localforage.setItem(UNITS_GLOBAL_KEY, units);
    window.dispatchEvent(new CustomEvent("unitsChanged", { detail: { units, useGlobal: enabled } }));
  };

  const formatTemp = (tempVal) => {
    if (tempVal === null || tempVal === undefined || tempVal === "—") return "—";
    if (isNaN(parseFloat(tempVal))) return tempVal;
    return fmt.temp(tempVal);
  };


  // Кнопки в шапці картки й у меню ⚙ відкривають ті самі вікна
  const openShare = () => {
    setShareTurkey({ svg: turkeyRef.current?.querySelector("svg") ?? null });
    if (isDropdownOpen) handleCloseDropdown();
  };

  const cardActionsRef = useRef(null);
  cardActionsRef.current = { share: openShare };
  useEffect(() => {
    const onCardAction = (event) => {
      if (event.detail?.id === card.id) cardActionsRef.current[event.detail.action]?.();
    };
    window.addEventListener(CARD_ACTION_EVENT, onCardAction);
    return () => window.removeEventListener(CARD_ACTION_EVENT, onCardAction);
  }, [card.id]);

  const handleCloseDropdown = () => {
    setIsDropdownClosing(true);
    setTimeout(() => {
      setIsDropdownOpen(false);
      setIsDropdownClosing(false);
    }, 350);
  };
  const [isCustomDatesModalOpen, setIsCustomDatesModalOpen] = useState(false);
  const [newCustomDate, setNewCustomDate] = useState({ date: "", time: "", reason: "", duration: 1, durationUnit: "hours", targetCard: "all" });
  // Сповіщення про небезпечну погоду саме для цієї картки (загальний перемикач — у Налаштуваннях)
  const [cardAlertsOn, setCardAlertsOn] = useState(() => isCardWeatherAlertsOn(card.id));
  const toggleCardAlerts = () => {
    const next = !cardAlertsOn;
    setCardAlertsOn(next);
    setCardWeatherAlerts(card.id, next);
  };
  // Ранковий прогноз о 7:00: для якої картки (обрана в меню ⚙, інакше перша в списку)
  const [morningPrefs, setMorningPrefs] = useState(() => ({
    on: isMorningBriefEnabled(),
    cardId: getMorningCardId(),
  }));
  useEffect(
    () =>
      subscribePrefs((e) => {
        const key = e.detail?.key;
        if (key === MORNING_CARD_KEY || key === MORNING_ENABLED_KEY) {
          setMorningPrefs({ on: isMorningBriefEnabled(), cardId: getMorningCardId() });
        }
      }),
    [],
  );
  const isMorningCard = morningPrefs.cardId ? morningPrefs.cardId === String(card.id) : index === 0;
  const [activeTab, setActiveTab] = useState("current");
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  useEffect(() => {
    // Only main card responds to tutorial
    if (!card.isMain) return;
    // Навчання йде далі — меню шестерні, яке людина відкрила, закриваємо
    const closeSettings = () => setIsDropdownOpen(false);
    window.addEventListener('domino-close-weather-settings', closeSettings);
    return () => {
      window.removeEventListener('domino-close-weather-settings', closeSettings);
    };
  }, [card.isMain]);

  // Віджети Android і панелі Windows показують головне місто в одиницях температури з налаштувань
  const widgetLang = i18n.language;
  useEffect(() => {
    if (!card.isMain) return;
    syncAndroidWidget({ lat: card.lat, lon: card.lon, name: card.locationName, unit });
    syncWindowsWidget({ lat: card.lat, lon: card.lon, name: card.locationName, unit, lang: widgetLang });
  }, [card.isMain, card.lat, card.lon, card.locationName, unit, widgetLang]);

  const [useGlobalLayout, setUseGlobalLayout] = useState(true);
  const [localLayout, setLocalLayout] = useState([
    { key: "current", visible: true },
    { key: "ai", visible: true },
    { key: "hourly", visible: true },
    { key: "daily", visible: true },
  ]);
  const hourlyChartPanelRef = useRef(null);
  const hourlyChartInstanceRef = useRef(null);
  const dailyChartRef = useRef(null);
  const dailyChartPanelRef = useRef(null);
  const dailyChartInstanceRef = useRef(null);
  const archiveChartRef = useRef(null);
  const archiveChartPanelRef = useRef(null);
  const archiveChartInstanceRef = useRef(null);
  const [archiveHeaderRef, archiveHeaderWrapped] = useFlexWrapped();
  const [archiveFsHeaderRef, archiveFsHeaderWrapped] = useFlexWrapped();
  // Чи шапка 16-денного графіка в 2 ряди (тоді кнопка тренду — у рядку легенди)
  const [dailyHeaderRef, dailyHeaderWrapped] = useFlexWrapped();
  const [dailyFsHeaderRef, dailyFsHeaderWrapped] = useFlexWrapped();
  const [fullscreenChart, setFullscreenChart] = useState(null);
  const [isCapturing, setIsCapturing] = useState(false);
  
  // Легенда та видимість датасетів. Вимкнена лінія стає напівпрозорою,
  // а рівень прозорості береться зі стилю лінії (dimOpacity)
  // Місячний графік і архів спершу показують лише день і ніч; праву лінію вмикають натисканням
  const [dailyRightOn, setDailyRightOn] = useState(false);
  const [archiveRightOn, setArchiveRightOn] = useState(false);
  const [hiddenSeries, setHiddenSeries] = useState({
    day: false,
    night: false,
    wind: false,
  });
  const [legendFontSize, setLegendFontSize] = useState(12);
  const [lineStyles, setLineStyles] = useState(DEFAULT_LINE_STYLES); // стиль кожної лінії окремо
  const [globalLineStyles, setGlobalLineStyles] = useState(false); // спільні стилі для всіх карток
  const [styleModalChart, setStyleModalChart] = useState(null); // "hourly" | "daily" | null
  const [showDailyTrend, setShowDailyTrend] = useState(false);
  // Архів: власна права вісь (в ERA5 немає УФ і видимості — натомість вологість і тиск) і власний тренд
  const [showArchiveTrend, setShowArchiveTrend] = useState(false);
  const [archiveRightMetric, setArchiveRightMetric] = useState("precip"); // uv (оцінка) | wind | precip | clouds | humidity | pressure
  const archiveState = useArchiveMonths(card.lat, card.lon, activeTab === "archive");
  // Найсвіжіші місяці — праворуч: після завантаження прокручуємо графік у кінець
  useEffect(() => {
    const el = archiveChartRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [archiveState.months, archiveViewMode, activeTab]);
  const [rightMetric, setRightMetric] = useState("wind"); // wind | uv | precip | clouds | visibility | pressure | humidity | rainMm | dew | snowDepth | soil | et0 | freezing
  const RIGHT_METRICS = {
    wind: { label: i18n.t("newsWeather.Weather.viter"), axis: fmt.windAxis, color: "#0099ff", rgb: "0, 153, 255", icon: <BiWind /> },
    uv: { label: i18n.t("newsWeather.Weather.ufIndeks"), axis: i18n.t("newsWeather.Weather.ufIndeks"), color: "#a855f7", rgb: "168, 85, 247", icon: <FaSun /> },
    precip: { label: i18n.t("newsWeather.Weather.opady2"), axis: i18n.t("newsWeather.Weather.opady2"), color: "#14b8a6", rgb: "20, 184, 166", icon: <FaCloudRain /> },
    clouds: { label: i18n.t("newsWeather.Weather.khmarnist"), axis: i18n.t("newsWeather.Weather.khmarnist2"), color: "#9ca3af", rgb: "156, 163, 175", icon: <FaCloud /> },
    pressure: { label: i18n.t("newsWeather.Weather.tysk"), axis: `${i18n.t("newsWeather.Weather.tysk")}, ${pressureLabel(units.pressure)}`, color: "#a78bfa", rgb: "167, 139, 250", icon: <MdOutlineSpeed /> },
    humidity: { label: i18n.t("newsWeather.Weather.volohist"), axis: `${i18n.t("newsWeather.Weather.volohist")}, %`, color: "#38bdf8", rgb: "56, 189, 248", icon: <BiWater /> },
    rainMm: { label: `${i18n.t("newsWeather.Weather.opady")} (${precipLabel(units.precip)})`, axis: `${i18n.t("newsWeather.Weather.opady")}, ${precipLabel(units.precip)}`, color: "#3b82f6", rgb: "59, 130, 246", icon: <FaCloudShowersHeavy /> },
    dew: { label: i18n.t("newsWeather.Weather.tochkaRosy"), axis: `${i18n.t("newsWeather.Weather.tochkaRosy")}, ${tempLabel(units.temp)}`, color: "#2dd4bf", rgb: "45, 212, 191", icon: <GiGrassMushroom /> },
    snowDepth: { label: i18n.t("newsWeather.Weather.snihovyiPokryv"), axis: `${i18n.t("newsWeather.Weather.snihovyiPokryv")}, ${snowLabel(units.precip)}`, color: "#93c5fd", rgb: "147, 197, 253", icon: <FaSnowflake /> },
    soil: { label: i18n.t("newsWeather.Weather.grunt"), axis: `${i18n.t("newsWeather.Weather.grunt")}, ${tempLabel(units.temp)}`, color: "#a3e635", rgb: "163, 230, 53", icon: <PiThermometerFill /> },
    et0: { label: i18n.t("newsWeather.Weather.vyparovuvannia"), axis: `${i18n.t("newsWeather.Weather.vyparovuvannia")}, ${precipLabel(units.precip)}`, color: "#fbbf24", rgb: "251, 191, 36", icon: <GiWaterRecycling /> },
    freezing: { label: i18n.t("newsWeather.Weather.riven0C"), axis: `${i18n.t("newsWeather.Weather.riven0C")}, ${heightLabel(units.distance)}`, color: "#67e8f9", rgb: "103, 232, 249", icon: <GiIceCube /> },
    visibility: {
      label: i18n.t("newsWeather.Weather.vydymist"),
      axis: i18n.t("newsWeather.Weather.vydymist2", { v0: visibilityLabel(units.distance) }),
      color: "#7dd3fc",
      rgb: "125, 211, 252",
      icon: <BiLowVision />,
    },
  };
  const rightMeta = RIGHT_METRICS[rightMetric];
  // Колір правої лінії за значенням (небезпека/інтенсивність) — можна вимкнути в стилі лінії
  const rightConv =
    {
      wind: (v) => fmt.windValue(v),
      visibility: (v) => convertVisibility(v, units.distance),
      pressure: (v) => convertPressure(v, units.pressure),
      rainMm: (v) => convertPrecip(v, units.precip),
      et0: (v) => convertPrecip(v, units.precip),
      dew: (v) => toDisplayTemp(v),
      soil: (v) => toDisplayTemp(v),
      snowDepth: (v) => convertSnow(v, units.precip),
      freezing: (v) => convertHeight(v, units.distance),
    }[rightMetric] || null;
  const rightBorder = (style, alpha, plain) =>
    style?.dangerColor !== false ? metricGradient(rightMetric, rightConv, alpha, plain) : plain;
  const rightPoint = (style, v, alpha, plain) =>
    style?.dangerColor !== false ? metricPointColor(rightMetric, rightConv, v, alpha, plain) : plain;
  // Шкала «значення → колір» під графіком: підказує, що означає колір лінії
  const renderScaleBar = (title, stops, suffix, prefKey, off) => {
    if (!stops.length) return null;
    const lo = stops[0].v;
    const hi = stops[stops.length - 1].v;
    const pos = (v) => (hi === lo ? 0 : ((v - lo) / (hi - lo)) * 100);
    let lastShown = -100;
    const ticks = stops.filter((st) => {
      const p = pos(st.v);
      if (p - lastShown < 8) return false;
      lastShown = p;
      return true;
    });
    if (isCapturing && off) return null;
    const toggleLabel = i18n.t(off ? "newsWeather.Weather.pokazatyShkalu" : "newsWeather.Weather.skhovatyShkalu");
    const toggle = !isCapturing && (
      <button
        type="button"
        onClick={() => setPref(prefKey, off ? "false" : "true")}
        aria-label={`${toggleLabel}: ${title}`}
        aria-pressed={off}
        title={toggleLabel}
        style={{
          flex: "0 0 32px",
          height: "32px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: 0,
          borderRadius: "8px",
          cursor: "pointer",
          background: isDarkMode ? "#222" : "#fff",
          color: off ? "#888" : isDarkMode ? "#00e5ff" : "#007c91",
          border: `1px solid ${isDarkMode ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.2)"}`,
        }}
      >
        {off ? <FaEyeSlash /> : <FaEye />}
      </button>
    );
    // Схована шкала плавно згортається до кнопки з назвою: розмітка та сама, міняються лише стилі
    const ease = "0.3s ease";
    return (
      <div
        className="color-scale"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          flexGrow: off ? 0 : 1,
          flexShrink: 1,
          flexBasis: off ? "170px" : "260px",
          minWidth: off ? "170px" : "240px",
          fontSize: "11px",
          color: off ? "#888" : isDarkMode ? "#bbb" : "#555",
          transition: `flex-grow ${ease}, flex-basis ${ease}, min-width ${ease}, color ${ease}`,
        }}
      >
        {toggle}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: "bold" }}>{title}</div>
          <div
            aria-hidden={off}
            style={{
              display: "grid",
              gridTemplateRows: off ? "0fr" : "1fr",
              opacity: off ? 0 : 1,
              visibility: off ? "hidden" : "visible",
              transition: `grid-template-rows ${ease}, opacity ${ease}, visibility ${ease}`,
            }}
          >
            {/* запас з боків, щоб крайні підписи шкали не обрізались */}
            <div style={{ minHeight: 0, overflow: "hidden", margin: "0 -12px", padding: "0 12px" }}>
              <div
                style={{
                  height: "8px",
                  marginTop: "3px",
                  borderRadius: "4px",
                  background: `linear-gradient(90deg, ${stops.map((st) => `${st.css} ${pos(st.v).toFixed(1)}%`).join(", ")})`,
                  border: `1px solid ${isDarkMode ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.2)"}`,
                }}
              />
              <div style={{ position: "relative", height: "14px", marginTop: "2px" }}>
                {ticks.map((st) => (
                  <span
                    key={st.v}
                    style={{ position: "absolute", left: `${pos(st.v)}%`, transform: "translateX(-50%)", whiteSpace: "nowrap" }}
                  >
                    {st.v}{suffix}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };
  // ctx — інша права вісь (архів): { meta, metric, conv, percent }
  const renderColorScales = (rightStyle, ctx = null) => {
    const c = ctx || { meta: rightMeta, metric: rightMetric, conv: rightConv, percent: isPercentMetric };
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 24px", padding: "6px 52px 0 12px" }}>
        {renderScaleBar(i18n.t("newsWeather.Weather.temperatura2", { tempSuffix: tempSuffix }), tempScale(toDisplayTemp), "", TEMP_SCALE_OFF_KEY, tempScaleOff)}
        {rightStyle?.dangerColor !== false &&
          renderScaleBar(c.meta.axis, metricScale(c.metric, c.conv), c.percent ? "%" : "", RIGHT_SCALE_OFF_KEY, rightScaleOff)}
      </div>
    );
  };
  const isPercentMetric = rightMetric === "precip" || rightMetric === "clouds" || rightMetric === "humidity";
  // Осі, яким нуль не потрібен (тиск, температури)
  const rightBeginAtZero = !["pressure", "dew", "soil"].includes(rightMetric);
  const rightSuffix = {
    pressure: () => pressureLabel(units.pressure),
    rainMm: () => precipLabel(units.precip),
    et0: () => precipLabel(units.precip),
    dew: () => tempLabel(units.temp),
    soil: () => tempLabel(units.temp),
    snowDepth: () => snowLabel(units.precip),
    freezing: () => heightLabel(units.distance),
  };
  // Значення правої осі (крім вітру) для години (daily=false) або дня (daily=true)
  const rightValue = (item, daily) => {
    switch (rightMetric) {
      case "uv":
        return parseFloat(item.uv_index) || 0;
      case "precip":
        return parseFloat(daily ? item.precipitation_probability_max : item.precipitation_probability) || 0;
      case "clouds": {
        const v = daily ? item.cloud_cover_mean : item.cloud_cover;
        return v == null ? null : v;
      }
      case "visibility": {
        const m = daily ? item.visibility_min : item.visibility;
        return m == null ? null : Math.round(convertVisibility(m / 1000, units.distance) * 10) / 10;
      }
      case "pressure": {
        const v = daily ? item.pressure_mean : item.pressure_msl;
        return v == null ? null : Math.round(convertPressure(v, units.pressure) * 10) / 10;
      }
      case "humidity": {
        const v = daily ? item.humidity_mean : item.relative_humidity_2m;
        return v == null ? null : Math.round(v);
      }
      case "rainMm": {
        const v = daily ? item.precipitation_sum : item.precipitation;
        return v == null ? null : Math.round(convertPrecip(v, units.precip) * 100) / 100;
      }
      case "dew": {
        const v = daily ? item.dew_point_mean : item.dew_point_2m;
        return v == null ? null : toDisplayTemp(Math.round(v * 10) / 10);
      }
      case "snowDepth": {
        const v = daily ? item.snow_depth_max : item.snow_depth;
        return v == null ? null : Math.round(convertSnow(v * 100, units.precip) * 10) / 10;
      }
      case "soil": {
        const v = daily ? item.soil_mean : item.soil_temperature_0cm;
        return v == null ? null : toDisplayTemp(Math.round(v * 10) / 10);
      }
      case "et0": {
        const v = item.evapotranspiration;
        return v == null ? null : Math.round(convertPrecip(v, units.precip) * 100) / 100;
      }
      case "freezing": {
        const v = daily ? item.freezing_mean : item.freezing_level_height;
        return v == null ? null : Math.round(convertHeight(v, units.distance));
      }
      default:
        return 0;
    }
  };
  // Підказка графіка для правої осі (крім вітру)
  const rightTooltip = (value) => {
    if (rightMetric === "uv") return i18n.t("newsWeather.Weather.ufIndeks2", { v0: (value || 0).toFixed(1) });
    if (rightMetric === "precip") return i18n.t("newsWeather.Weather.imovirnistOpadiv", { Math: Math.round(value || 0) });
    if (rightMetric === "clouds") return i18n.t("newsWeather.Weather.khmarnist3", { Math: Math.round(value || 0) });
    if (rightMetric === "visibility") return i18n.t("newsWeather.Weather.vydymist3", { v0: value ?? "—", v1: visibilityLabel(units.distance) });
    if (rightMetric === "humidity") return `${rightMeta.label}: ${Math.round(value || 0)}%`;
    if (rightSuffix[rightMetric]) return `${rightMeta.label}: ${value ?? "—"} ${rightSuffix[rightMetric]()}`;
    return "";
  };
  // Маленькі підписи біля точок правої осі (одиниці — як на осі)
  const rightLabelText = (value) => {
    if (value === null || value === undefined || !Number.isFinite(Number(value))) return "";
    if (rightMetric === "uv") return `${Math.round(value * 10) / 10}`;
    if (isPercentMetric) return `${Math.round(value)}%`;
    return `${value}`;
  };
  // Підпис під стрілкою вітру — у вибраних одиницях (м/с, км/год…)
  const windLabelText = (ms) =>
    ms === null || ms === undefined || !Number.isFinite(Number(ms)) ? "" : String(fmt.windValue(Number(ms)));
  // Підпис біля стрілки: «4.9 Пд-Зх» — звідки вітер, словом (замість компаса-підказки)
  const windArrowLabel = (ms, deg) => {
    const value = windLabelText(ms);
    return value && deg != null ? `${value} ${getWindDirectionShort(deg)}` : value;
  };

  const toggleDatasetVisibility = (datasetKey) => {
    setHiddenSeries((prev) => ({ ...prev, [datasetKey]: !prev[datasetKey] }));
  };

  // Ключ легенди → лінія у стилях графіка
  const LEGEND_TO_LINE = {
    hourly: { day: "temp", wind: "right" },
    daily: { day: "day", night: "night", wind: "right" },
    archive: { day: "day", night: "night", wind: "right" },
  };
  const seriesOpacity = (chartKey) =>
    Object.fromEntries(
      Object.entries(hiddenSeries).map(([key, hidden]) => {
        const lineStyle = lineStyles[chartKey][LEGEND_TO_LINE[chartKey][key]];
        return [key, hidden ? lineStyle?.dimOpacity ?? DEFAULT_DIM : 1];
      }),
    );
  const hourlyOpacity = seriesOpacity("hourly");
  const dailyOpacity = { ...seriesOpacity("daily"), wind: dailyRightOn ? 1 : 0 };
  const archiveOpacity = { ...seriesOpacity("archive"), wind: archiveRightOn ? 1 : 0 };

  const handleLegendSizeChange = async (newSize) => {
    const finalSize = Math.max(8, Math.min(20, newSize));
    setLegendFontSize(finalSize);
    await localforage.setItem(`legendFontSize_${card.id}`, finalSize);
  };

  const saveLineStyles = (next) => {
    if (globalLineStyles) {
      // Решта карток підхопить зміни через подію (як і одиниці виміру)
      localforage.setItem("chartLineStyles_global", next);
      window.dispatchEvent(new CustomEvent("chartLineStylesChanged", { detail: { useGlobal: true, styles: next } }));
      return;
    }
    setLineStyles(next);
    localforage.setItem(`chartLineStyles_${card.id}`, next);
  };

  // Увімкнення: стилі цієї картки стають спільними для всіх.
  // Вимкнення: кожна картка зберігає поточні спільні стилі як власні.
  const toggleGlobalLineStyles = (enabled) => {
    localforage.setItem("chartLineStyles_useGlobal", enabled);
    if (enabled) localforage.setItem("chartLineStyles_global", lineStyles);
    window.dispatchEvent(new CustomEvent("chartLineStylesChanged", { detail: { useGlobal: enabled, styles: lineStyles } }));
  };

  const changeLineStyle = (chartKey, lineKey, patch) => {
    saveLineStyles({
      ...lineStyles,
      [chartKey]: { ...lineStyles[chartKey], [lineKey]: { ...lineStyles[chartKey][lineKey], ...patch } },
    });
  };

  // Застосувати до всіх ліній графіка (форму — лише звичайним лініям, не трендам)
  const applyLineStyleToAll = (chartKey, patch) => {
    const lines = Object.fromEntries(
      Object.entries(lineStyles[chartKey]).map(([k, s]) => [
        k,
        { ...s, ...Object.fromEntries(Object.entries(patch).filter(([field]) => field in s)) },
      ]),
    );
    saveLineStyles({ ...lineStyles, [chartKey]: lines });
  };

  const resetLineStyles = (chartKey) => {
    saveLineStyles({ ...lineStyles, [chartKey]: DEFAULT_LINE_STYLES[chartKey] });
  };

  const toggleArchiveTrend = () => setShowArchiveTrend((v) => !v);

  const toggleDailyTrend = () => {
    const next = !showDailyTrend;
    setShowDailyTrend(next);
    localforage.setItem(`dailyTrend_${card.id}`, next);
  };

  // Телефон: графік відкривається одразу на весь екран у горизонтальній орієнтації
  const phoneChartSessionRef = useRef(false);
  const [autoFullscreenChart, setAutoFullscreenChart] = useState(null);

  // Псевдо-повноекранний режим: коли браузер не вміє requestFullscreen (iPhone/Safari) —
  // панель графіка стає fixed-шаром на весь екран, а в портреті повертається на 90°
  const [pseudoFs, setPseudoFs] = useState(false);
  const [vp, setVp] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 1024,
    h: typeof window !== "undefined" ? window.innerHeight : 768,
  }));
  useEffect(() => {
    if (!pseudoFs) return undefined;
    const update = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, [pseudoFs]);
  const pseudoPortrait = pseudoFs && vp.h > vp.w;
  const pseudoPanelStyle = pseudoFs
    ? {
        position: "fixed",
        top: 0,
        left: 0,
        width: pseudoPortrait ? `${vp.h}px` : `${vp.w}px`,
        height: pseudoPortrait ? `${vp.w}px` : `${vp.h}px`,
        minHeight: 0,
        transform: pseudoPortrait ? `translateX(${vp.w}px) rotate(90deg)` : undefined,
        transformOrigin: "top left",
        zIndex: 100000,
        overflow: "auto",
      }
    : null;
  // Висота графіка в повноекранному режимі (offset — місце під шапку й шкалу)
  const fsChartHeight = (offset) =>
    isCapturing
      ? `${window.innerHeight - offset}px`
      : pseudoFs
        ? `${(pseudoPortrait ? vp.w : vp.h) - offset}px`
        : `calc(100vh - ${offset}px)`;
  const wrapFs = (key, node) => (pseudoFs && fullscreenChart === key ? createPortal(node, document.body) : node);

  const exitPseudoFs = () => {
    setPseudoFs(false);
    setFullscreenChart(null);
    if (phoneChartSessionRef.current) {
      phoneChartSessionRef.current = false;
      setHourlyViewMode("blocks");
      setDailyViewMode("blocks");
      setArchiveViewMode("rows");
    }
  };
  useEffect(() => {
    if (!pseudoFs) return undefined;
    const onKey = (e) => e.key === "Escape" && exitPseudoFs();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pseudoFs]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setFullscreenChart(null);
        try { window.screen?.orientation?.unlock?.(); } catch { /* не підтримується */ }
        if (phoneChartSessionRef.current) {
          // після виходу з повного екрана на телефоні повертаємось до блоків
          phoneChartSessionRef.current = false;
          setHourlyViewMode("blocks");
          setDailyViewMode("blocks");
          setArchiveViewMode("rows");
        }
        return;
      }

      requestAnimationFrame(() => {
        const chartInstance =
          fullscreenChart === "hourly"
            ? hourlyChartInstanceRef.current
            : dailyChartInstanceRef.current;
        chartInstance?.resize();
        chartInstance?.update("none");
      });
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, [fullscreenChart]);

  useEffect(() => {
    if (!fullscreenChart) return undefined;
    const timer = setTimeout(() => {
      const chartInstance =
        fullscreenChart === "hourly"
          ? hourlyChartInstanceRef.current
          : dailyChartInstanceRef.current;
      chartInstance?.resize();
      chartInstance?.update("none");
    }, 100);
    return () => clearTimeout(timer);
  }, [fullscreenChart]);

  const toggleChartFullscreen = async (chartKey, panelRef) => {
    if (pseudoFs) {
      exitPseudoFs();
      return;
    }
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    if (!panelRef.current?.requestFullscreen) {
      setFullscreenChart(chartKey);
      setPseudoFs(true);
      return;
    }
    setFullscreenChart(chartKey);
    try {
      await panelRef.current.requestFullscreen();
    } catch {
      // браузер відмовив — використовуємо псевдо-повний екран
      setPseudoFs(true);
      return;
    }
    if (isNarrowScreen || phoneChartSessionRef.current) {
      try { await window.screen?.orientation?.lock?.("landscape"); } catch { /* iOS / не підтримується */ }
    }
  };

  const pickChartsMode = (chartKey) => {
    (chartKey === "hourly" ? setHourlyViewMode : chartKey === "archive" ? setArchiveViewMode : setDailyViewMode)("charts");
    if (isNarrowScreen) setAutoFullscreenChart(chartKey);
  };

  useEffect(() => {
    if (!autoFullscreenChart) return undefined;
    const ref = autoFullscreenChart === "hourly" ? hourlyChartPanelRef : autoFullscreenChart === "archive" ? archiveChartPanelRef : dailyChartPanelRef;
    const timer = setTimeout(async () => {
      if (ref.current && !document.fullscreenElement && !pseudoFs) {
        phoneChartSessionRef.current = true;
        try {
          await toggleChartFullscreen(autoFullscreenChart, ref);
        } catch {
          phoneChartSessionRef.current = false;
        }
      }
      setAutoFullscreenChart(null);
    }, 60);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFullscreenChart]);

  const createChartImage = async (panelRef, targetWidth = undefined, targetHeight = undefined) => {
    if (!panelRef.current) return null;
    const { default: html2canvas } = await import("html2canvas");
    return html2canvas(panelRef.current, {
      backgroundColor: isDarkMode ? "#000000" : "#f5f5f5",
      scale: 2,
      useCORS: true,
      allowTaint: true,
      windowWidth: targetWidth || window.innerWidth,
      windowHeight: targetHeight || window.innerHeight,
    });
  };

  const captureFullChart = async (chartKey, panelRef) => {
    setIsCapturing(true);
    const wasChartFullscreen = fullscreenChart === chartKey;
    const el = panelRef.current;
    if (!el) {
      setIsCapturing(false);
      return null;
    }

    let clone = null;
    let placeholder = null;

    if (!wasChartFullscreen) {
      // Створюємо візуальний клон графіка, щоб користувач не помітив жодних змін (блимання або зникнення)
      const rect = el.getBoundingClientRect();
      clone = el.cloneNode(true);
      const originalCanvases = el.querySelectorAll('canvas');
      const clonedCanvases = clone.querySelectorAll('canvas');
      originalCanvases.forEach((canvas, i) => {
        if (clonedCanvases[i]) {
          clonedCanvases[i].getContext('2d').drawImage(canvas, 0, 0);
        }
      });
      
      clone.style.position = "fixed";
      clone.style.top = `${rect.top}px`;
      clone.style.left = `${rect.left}px`;
      clone.style.width = `${rect.width}px`;
      clone.style.height = `${rect.height}px`;
      clone.style.margin = "0";
      clone.style.zIndex = "99998";
      clone.style.pointerEvents = "none";
      document.body.appendChild(clone);

      // Створюємо "пустишку", щоб картка не схлопнулась по висоті
      placeholder = document.createElement("div");
      placeholder.style.width = `${rect.width}px`;
      placeholder.style.height = `${rect.height}px`;
      el.parentElement.insertBefore(placeholder, el);
      
      // Вмикаємо повноекранний режим під капотом
      setFullscreenChart(chartKey);
      await new Promise((r) => setTimeout(r, 100)); // чекаємо рендер React
    }

    const origCss = el.style.cssText;
    const targetWidth = Math.max(el.scrollWidth, window.innerWidth, chartKey === "hourly" ? hourlyChartWidth : 900);
    const targetHeight = Math.max(el.scrollHeight, window.innerHeight, 600);
    
    if (!wasChartFullscreen) {
      el.style.cssText += `
        position: fixed !important;
        top: -9999px !important;
        left: -9999px !important;
        width: ${targetWidth}px !important;
        height: ${targetHeight}px !important;
        min-height: ${targetHeight}px !important;
        max-width: none !important;
        max-height: none !important;
        z-index: -9999 !important;
        background: ${isDarkMode ? "#000" : "#f5f5f5"} !important;
      `;
    } else {
      // Якщо вже у повноекранному - просто фіксуємо розміри для ідеального знімку
      el.style.cssText += `
        width: ${targetWidth}px !important;
        height: ${targetHeight}px !important;
        min-height: ${targetHeight}px !important;
        max-width: none !important;
        max-height: none !important;
      `;
    }
    
    await new Promise((r) => setTimeout(r, 100));

    let canvas;
    try {
      canvas = await createChartImage(panelRef, targetWidth, targetHeight);
    } finally {
      el.style.cssText = origCss;

      if (!wasChartFullscreen) {
        setFullscreenChart(null);
      }

      setIsCapturing(false);

      // Чекаємо, поки React поверне оригінальний вигляд, і тільки потім прибираємо клон
      if (clone) {
        await new Promise((r) => setTimeout(r, 100));
        clone.remove();
        if (placeholder) placeholder.remove();
      }
    }

    return canvas;
  };

  const downloadChartScreenshot = async (chartKey, panelRef) => {
    const canvas = await captureFullChart(chartKey, panelRef);
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `${card.locationName}-${chartKey}-chart.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  // Кнопка лінії тренду (лише 16-денний графік). Стоїть серед кнопок дій,
  // а коли шапка перенеслась на 2 ряди — у рядку легенди
  const renderTrendButton = (chartKey = "daily") => {
    const isArchive = chartKey === "archive";
    const on = isArchive ? showArchiveTrend : showDailyTrend;
    const toggleFn = isArchive ? toggleArchiveTrend : toggleDailyTrend;
    const text = isArchive ? archiveTrendText : dailyTrendText;
    const badge = isArchive ? archiveTrendBadge : dailyTrendBadge;
    return (
      <Tooltip content={on ? i18n.t("newsWeather.Weather.skhovatyLiniiuTrendu", { dailyTrendText: text }) : i18n.t("newsWeather.Weather.pokazatyLiniiuTrenduTemperatury")} isDarkMode={isDarkMode}>
      <ChartActionBtn $isDarkMode={isDarkMode}
        type="button"
        onClick={toggleFn}
        aria-label={on ? i18n.t("newsWeather.Weather.skhovatyLiniiuTrendu2") : i18n.t("newsWeather.Weather.pokazatyLiniiuTrendu")}
        aria-pressed={on}
        $wide={on}
      >
        <span className="ico"><BiTrendingUp />{on && badge}</span>
        <small>{i18n.t("newsWeather.ChartTools.trend")}</small>
      </ChartActionBtn>
      </Tooltip>
    );
  };

  const renderChartActions = (chartKey, panelRef, trendInLegend = false) => {
    // Швидко ввімкнути/вимкнути цифри біля точок для всіх ліній цього графіка
    const labelsOn = Object.values(lineStyles[chartKey]).some((s) => s.labels === true);
    const isFullscreen = fullscreenChart === chartKey;
    return (
    <div
      style={{
        display: "flex",
        gap: "2px",
        alignItems: "center",
        flexShrink: 0,
      }}
    >
      <Tooltip content={i18n.t("newsWeather.Weather.stylLiniiHrafika")} isDarkMode={isDarkMode}>
      <ChartActionBtn $isDarkMode={isDarkMode}
        type="button"
        onClick={() => setStyleModalChart(chartKey)}
        aria-label={i18n.t("newsWeather.Weather.stylLiniiHrafika")}
      >
        <span className="ico"><BiPalette /></span>
        <small>{i18n.t("newsWeather.ChartTools.style")}</small>
      </ChartActionBtn>
      </Tooltip>
      <Tooltip content={labelsOn ? i18n.t("newsWeather.Weather.skhovatyTsyfryBiliaTochok") : i18n.t("newsWeather.Weather.pokazatyTsyfryBiliaTochok")} isDarkMode={isDarkMode}>
        <ChartActionBtn $isDarkMode={isDarkMode}
          type="button"
          onClick={() => applyLineStyleToAll(chartKey, { labels: !labelsOn })}
          aria-label={labelsOn ? i18n.t("newsWeather.Weather.skhovatyTsyfryBiliaTochok") : i18n.t("newsWeather.Weather.pokazatyTsyfryBiliaTochok")}
          aria-pressed={labelsOn}
          $wide
        >
          <span className="ico">123</span>
          <small>{i18n.t("newsWeather.ChartTools.numbers")}</small>
        </ChartActionBtn>
      </Tooltip>
      {(chartKey === "daily" || chartKey === "archive") && !trendInLegend && renderTrendButton(chartKey)}
      <Tooltip content={i18n.t(chartTipsOn ? "newsWeather.ChartTools.hideTips" : "newsWeather.ChartTools.showTips")} isDarkMode={isDarkMode}>
        <ChartActionBtn $isDarkMode={isDarkMode}
          type="button"
          onClick={() => {
            setPref(CHART_TIPS_OFF_KEY, chartTipsOn ? "true" : "false");
            const shown = document.getElementById("chartjs-external-tooltip");
            if (shown) shown.style.opacity = "0";
          }}
          aria-label={i18n.t(chartTipsOn ? "newsWeather.ChartTools.hideTips" : "newsWeather.ChartTools.showTips")}
          aria-pressed={chartTipsOn}
        >
          <span className="ico"><BiMessageDetail /></span>
          <small>{i18n.t("newsWeather.ChartTools.tips")}</small>
        </ChartActionBtn>
      </Tooltip>
      <Tooltip content={isFullscreen ? i18n.t("newsWeather.Weather.vyityZPovnohoEkrana") : i18n.t("newsWeather.Weather.naVesEkran")} isDarkMode={isDarkMode}>
      <ChartActionBtn $isDarkMode={isDarkMode}
        type="button"
        onClick={() => toggleChartFullscreen(chartKey, panelRef)}
        aria-label={isFullscreen ? i18n.t("newsWeather.Weather.vyityZPovnohoEkrana") : i18n.t("newsWeather.Weather.naVesEkran")}
      >
        <span className="ico">{isFullscreen ? <BiExitFullscreen /> : <BiFullscreen />}</span>
        <small>{i18n.t(isFullscreen ? "newsWeather.ChartTools.collapse" : "newsWeather.ChartTools.expand")}</small>
      </ChartActionBtn>
      </Tooltip>
      <Tooltip content={i18n.t("newsWeather.Weather.zavantazhytySkrinshotPovnoekrannohoHrafi")} isDarkMode={isDarkMode}>
      <ChartActionBtn $isDarkMode={isDarkMode}
        type="button"
        onClick={() => downloadChartScreenshot(chartKey, panelRef)}
        aria-label={i18n.t("newsWeather.Weather.zavantazhytySkrinshotPovnoekrannohoHrafi")}
      >
        <span className="ico"><BiDownload /></span>
        <small>{i18n.t("newsWeather.ChartTools.save")}</small>
      </ChartActionBtn>
      </Tooltip>
    </div>
    );
  };

  // extra — додатковий елемент у кінці легенди (кнопка тренду, коли шапка в 2 ряди)
  const renderChartLegend = (items, extra = null, metricCtx = null) => {
    const mc = metricCtx || { meta: rightMeta, metric: rightMetric, setMetric: setRightMetric, metrics: RIGHT_METRICS };
    return (
    <div
      style={{
        display: "flex",
        gap: "2px",
        flexWrap: "wrap",
        // Не стискаємо легенду — місце віддає підказка вітру (обрізається трикрапкою),
        // інакше «Вітер» переносився на другий рядок
        flexShrink: 0,
        maxWidth: "100%",
        fontSize: `${Math.max(10, legendFontSize - 1)}px`,
        alignItems: "center",
      }}
    >
      {items.map((item) => item.key === "wind" ? (
        <span
          key={item.key}
          style={{
            position: "relative",
            display: "inline-flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            boxSizing: "border-box",
            height: "46px",
            border: `1px solid ${mc.meta.color}`,
            borderRadius: "3px",
            background: isDarkMode ? "#222" : "#fff",
            color: mc.meta.color,
            opacity: (item.onToggle ? !item.on : hiddenSeries.wind) ? 0.45 : 1,
            fontWeight: "bold",
          }}
        >
          {/* Вимкнена лінія: уся плитка вмикає її, а не відкриває список */}
          {item.onToggle && !item.on && (
            <button
              type="button"
              onClick={item.onToggle}
              aria-label={i18n.t("newsWeather.Weather.skhovatyAboPokazatyPravu")}
              aria-pressed={false}
              title={i18n.t("newsWeather.Weather.natysnitShchobShkaluHrafika", { v0: i18n.t("newsWeather.Weather.showVerb") })}
              style={{ position: "absolute", inset: 0, zIndex: 1, border: "none", background: "transparent", cursor: "pointer" }}
            />
          )}
          <Tooltip content={i18n.t("newsWeather.Weather.natysnitShchobShkaluHrafika", { v0: !(item.onToggle ? !item.on : hiddenSeries.wind) ? i18n.t("newsWeather.Weather.hideVerb") : i18n.t("newsWeather.Weather.showVerb") })} isDarkMode={isDarkMode}>
            <button
              type="button"
              onClick={item.onToggle || (() => toggleDatasetVisibility("wind"))}
              aria-label={i18n.t("newsWeather.Weather.skhovatyAboPokazatyPravu")}
              style={{ display: "inline-flex", alignItems: "center", padding: "0 8px", border: "none", background: "transparent", color: "inherit", cursor: "pointer", fontSize: "14px" }}
            >
              {mc.meta.icon}
            </button>
          </Tooltip>
          <select
            className="themed-picker"
            value={mc.metric}
            onChange={(e) => mc.setMetric(e.target.value)}
            aria-label={i18n.t("newsWeather.Weather.pokaznykPravoiOsiHrafika")}
            // Ширина списку — за вибраним підписом, а не за найдовшим
            style={{ fieldSizing: "content", maxWidth: "100%", textAlign: "center", padding: "0 4px", border: "none", background: "transparent", color: "inherit", fontSize: "inherit", fontWeight: "bold", cursor: "pointer", outline: "none" }}
          >
            {Object.entries(mc.metrics).map(([k, m]) => (
              <option key={k} value={k} style={{ color: isDarkMode ? "#fff" : "#000", background: isDarkMode ? "#1c1c1f" : "#fff" }}>{m.label}</option>
            ))}
          </select>
        </span>
      ) : (
       <Tooltip key={item.key} content={i18n.t("newsWeather.Weather.natysnitShchobShkaluHrafika2", { v0: !hiddenSeries[item.key] ? i18n.t("newsWeather.Weather.hideVerb") : i18n.t("newsWeather.Weather.showVerb"), v1: item.label.toLowerCase() })} isDarkMode={isDarkMode}>
        <button
          type="button"
          onClick={() => toggleDatasetVisibility(item.key)}
          aria-label={i18n.t("newsWeather.Weather.natysnitShchobShkaluHrafika2", { v0: !hiddenSeries[item.key] ? i18n.t("newsWeather.Weather.hideVerb") : i18n.t("newsWeather.Weather.showVerb"), v1: item.label.toLowerCase() })}
          style={{
            display: "inline-flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "2px",
            boxSizing: "border-box",
            height: "46px",
            minWidth: "58px",
            padding: "0 8px",
            border: item.gradient ? "1px solid transparent" : `1px solid ${item.color}`,
            borderRadius: "3px",
            background: item.gradient
              ? `linear-gradient(${isDarkMode ? "#222" : "#fff"}, ${isDarkMode ? "#222" : "#fff"}) padding-box, ${TEMP_LEGEND_GRADIENT} border-box`
              : isDarkMode ? "#222" : "#fff",
            color: item.color,
            cursor: "pointer",
            opacity: hiddenSeries[item.key] ? 0.45 : 1,
            fontSize: "inherit",
            fontWeight: "bold",
          }}
        >
          {item.icon && <span style={{ display: "inline-flex", alignItems: "center", fontSize: "14px" }}>{item.icon}</span>}
          {item.gradient ? (
            <span style={{ background: TEMP_LEGEND_GRADIENT, WebkitBackgroundClip: "text", backgroundClip: "text", WebkitTextFillColor: "transparent", color: "transparent" }}>
              {item.label}
            </span>
          ) : item.label}
        </button>
        </Tooltip>
      ))}
      {extra}
    </div>
    );
  };

  // Стилі рядка шапки графіка — спільні для звичайної (sticky) і повноекранної шапки
  const chartHeaderRowStyle = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "2px",
    flexWrap: "wrap",
  };

  // Права група шапки: підказка-компас + кнопки дій (переходить на 2-й ряд цілком).
  // flex-basis 0 + мінімальна ширина «по вмісту»: перенос стається лише тоді, коли
  // не влазять кнопки й стиснута підказка, а не підказка на всю довжину в один рядок.
  const renderChartHeaderTools = (chartKey, panelRef, middle = null, trendInLegend = false) => (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "flex-end",
        gap: "2px",
        flex: "1 1 0",
        minWidth: "min-content",
      }}
    >
      {middle}
      {renderChartActions(chartKey, panelRef, trendInLegend)}
    </div>
  );

  // Легенда + (підказка-компас і кнопки дій). Якщо в один рядок не влазить —
  // друга група цілком переходить на 2-й ряд, де підказка стискається, а кнопки ні.
  // У 2 ряди кнопка тренду (16 днів) переїжджає в рядок легенди.
  // headerRef/wrapped — з useFlexWrapped для цієї шапки.
  const renderChartHeader = (chartKey, panelRef, items, middle = null, headerRef = undefined, wrapped = false) => {
    const trendInLegend = (chartKey === "daily" || chartKey === "archive") && wrapped;
    return (
      <div ref={headerRef} style={{ ...chartHeaderRowStyle, marginBottom: "4px" }}>
        {renderChartLegend(items, trendInLegend ? renderTrendButton(chartKey) : null, chartKey === "archive" ? archiveMetricCtx : null)}
        {renderChartHeaderTools(chartKey, panelRef, middle, trendInLegend)}
      </div>
    );
  };

  // Підказка-компас у рядку легенди (лише коли на правій осі вітер)

  useEffect(() => {
    if (dailyChartRef.current) {
      const timer = setTimeout(() => {
        if (dailyChartRef.current) {
          // Scroll to index 2 (today)
          dailyChartRef.current.scrollLeft = (1300 / 18) * 2;
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [card.id, useGlobalLayout, localLayout]);

  useEffect(() => {
    const loadCardLayoutSettings = async () => {
      const savedUseGlobal = await localforage.getItem(
        `useGlobalLayout_${card.id}`,
      );
      if (savedUseGlobal !== null) setUseGlobalLayout(savedUseGlobal);
      const savedLayout = await localforage.getItem(`localLayout_${card.id}`);
      if (savedLayout) setLocalLayout(savedLayout);
    };
    loadCardLayoutSettings();
  }, [card.id]);
  useEffect(() => {
    const loadBgMode = async () => {
      const savedBg = await localforage.getItem(`bgMode_${card.id}`);
      // Старе значення "wiki" (фото з Вікіпедії) більше не підтримується
      if (savedBg && savedBg !== "wiki") {
        setBgMode(savedBg);
      }
    };
    loadBgMode();
    // Ексклюзивні фони: картці призначили вільний фон або вона помінялась фоном з іншою
    const onAutoBg = (e) => {
      const { id, src, auto } = e.detail || {};
      if (auto && id === card.id && src) setBgMode(src);
    };
    window.addEventListener(CARD_BG_CHANGE_EVENT, onAutoBg);
    return () => window.removeEventListener(CARD_BG_CHANGE_EVENT, onAutoBg);
  }, [card.id]);

  useEffect(() => {
    const loadLegendSize = async () => {
      const savedSize = await localforage.getItem(`legendFontSize_${card.id}`);
      if (savedSize) {
        setLegendFontSize(savedSize);
      }
    };
    loadLegendSize();
  }, [card.id]);

  useEffect(() => {
    const loadChartStyle = async () => {
      const useGlobal = (await localforage.getItem("chartLineStyles_useGlobal")) === true;
      const savedStyles = await localforage.getItem(
        useGlobal ? "chartLineStyles_global" : `chartLineStyles_${card.id}`,
      );
      setGlobalLineStyles(useGlobal);
      let merged = mergeLineStyles(savedStyles);
      // Одноразова міграція: колишнє типове «70%» для вимкнених ліній зливалось з іншими —
      // тепер за замовчуванням вони повністю сховані (усі збережені значення скидаємо один раз)
      try {
        const flagKey = `dimOpacityResetV2_${useGlobal ? "global" : card.id}`;
        if (localStorage.getItem(flagKey) !== "1") {
          merged = Object.fromEntries(
            Object.entries(merged).map(([chartKey, lines]) => [
              chartKey,
              Object.fromEntries(
                Object.entries(lines).map(([k, s]) => [k, s.dimOpacity !== undefined ? { ...s, dimOpacity: DEFAULT_DIM } : s]),
              ),
            ]),
          );
          await localforage.setItem(useGlobal ? "chartLineStyles_global" : `chartLineStyles_${card.id}`, merged);
          localStorage.setItem(flagKey, "1");
        }
      } catch { /* localStorage недоступний — просто покажемо збережене */ }
      setLineStyles(merged);
      const savedTrend = await localforage.getItem(`dailyTrend_${card.id}`);
      if (savedTrend !== null) setShowDailyTrend(savedTrend);
    };
    loadChartStyle();

    const handleLineStylesChange = (e) => {
      const { useGlobal, styles } = e.detail || {};
      const merged = mergeLineStyles(styles);
      setGlobalLineStyles(useGlobal);
      setLineStyles(merged);
      if (!useGlobal) localforage.setItem(`chartLineStyles_${card.id}`, merged);
    };
    window.addEventListener("chartLineStylesChanged", handleLineStylesChange);
    return () => window.removeEventListener("chartLineStylesChanged", handleLineStylesChange);
  }, [card.id]);

  const handleChangeBackground = (newMode) => {
    const prevMode = bgMode;
    setBgMode(newMode);
    localforage.setItem(`bgMode_${card.id}`, newMode);
    // Фон уже в іншої картки — вона забирає попередній фон цієї (без повторів)
    claimCardBg(card.id, newMode, prevMode);
    window.dispatchEvent(
      new CustomEvent(CARD_BG_CHANGE_EVENT, { detail: { id: card.id, src: newMode } }),
    );
    setIsBgModalOpen(false);
  };

  // Колір пункту GPS: на світлому тлі темніший, щоб читався
  const gpsColor = isLocationEnabled
    ? isDarkMode ? "#00c84d" : "#047a35"
    : isDarkMode ? "#ff6b6b" : "#b30000";

  const handleGpsToggle = () => {
    const nextEnabled = !isLocationEnabled;
    setIsLocationEnabled(nextEnabled);
    handleCloseDropdown();
    // App.jsx має useEffect(() => { getInitialLocation(); }, [getInitialLocation])
    // який автоматично спрацює після зміни isLocationEnabled
    // (getInitialLocation перестворюється через useCallback з [isLocationEnabled])
  };

  useEffect(() => {
    setCityImage(bgMode);
  }, [bgMode]);

  useEffect(() => {
    return () => {};
  }, []);



  const [isEditingReason, setIsEditingReason] = useState(false);
  const [tempReason, setTempReason] = useState("");

  useEffect(() => {
    setIsEditingReason(false);
  }, [selectedDay]);

  // item — погодинний/денний запис (потрібні weather_code та is_day)
  const createIconCanvas = (item, size = 28, dangerColor = null, opacity = 1) => {
    // Однакові іконки не малюємо заново: той самий canvas — і графік не бачить змін
    const cacheKey = `wicon|${getChartIconKey(item)}|${size}|${dangerColor}|${opacity}`;
    const cached = chartCanvasCache.get(cacheKey);
    if (cached) return cached;
    const canvas = createChartWeatherIcon(item, size, dangerColor, opacity);
    rememberChartCanvas(cacheKey, canvas);
    return canvas;
  };
// Стрілка вітру (react-icons, векторно): показує, КУДИ дме вітер — як ⬇ у блоках прогнозу
const createDirectionArrowCanvas = (degrees, size = 22, opacity = 1, strong = false) => {
  // Кут з кроком 5° — точно, але варіантів небагато, тож кешуємо
  const snapped = (Math.round(((((Number(degrees) || 0) % 360) + 360) % 360) / 5) * 5) % 360;
  const cacheKey = `arrow2|${snapped}|${size}|${opacity}|${strong ? 1 : 0}`;
  const cached = chartCanvasCache.get(cacheKey);
  if (cached) return cached;
  const canvas = createChartWindArrow(snapped, size, opacity, strong);
  rememberChartCanvas(cacheKey, canvas);
  return canvas;
};

// Короткий підпис значення біля точки графіка
const formatChartTempLabel = (value, suffix) => {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "";
  return suffix === "K" ? `${value}K` : suffix === "°F" ? `${value}°F` : `${value}°`;
};
  const getWindDirectionLabel = (degrees) => {
    const normalizedDegrees = ((Number(degrees) || 0) % 360 + 360) % 360;
    const snappedDegrees = Math.round(normalizedDegrees / 45) * 45;
    return getWindDirectionText(snappedDegrees % 360);
  };

  const handleRenameSubmit = () => {
    if (newName.trim()) {
      handleRenameCard(card.id, newName);
      setIsEditing(false);
    }
  };

  const hourlyDayGroups = getHourlyForecastDetailGroups(card.hourly || []);
  const visibleHourly = hourlyDayGroups[selectedHourlyDay]?.items || [];
  const groupIso = (group) => String(group?.items?.[0]?.fullTime || "").slice(0, 10);
  const hourlyDayIso = groupIso(hourlyDayGroups[selectedHourlyDay]);

  // Блоки годин — «по 2», як у 16 днях: усі години в ряду (скрол), стрілки ‹ › і список пар
  const [hourlyBlocksPage, setHourlyBlocksPage] = useState(0);
  const hourlyPerPage = isNarrowScreen ? HOURLY_PER_PAGE_PHONE : HOURLY_PER_PAGE_WIDE;
  const hourlyBlocksPages = Math.max(1, Math.ceil(visibleHourly.length / hourlyPerPage));
  const safeHourlyBlocksPage = Math.min(hourlyBlocksPage, hourlyBlocksPages - 1);
  const hourlyBlocksScrollRef = useRef(null);
  const hourlyBlocksScrollRaf = useRef(0);

  const getHourlyBlocksStep = () => {
    const firstCard = hourlyBlocksScrollRef.current?.firstElementChild?.firstElementChild;
    // ПК: перший елемент ряду — уже ціла сторінка 2×2; телефон — одна картка з двох
    return firstCard ? (firstCard.offsetWidth + blocksGap) * (isNarrowScreen ? hourlyPerPage : 1) : 0;
  };

  const goToHourlyBlocksPage = (page) => {
    const target = Math.max(0, Math.min(page, hourlyBlocksPages - 1));
    setHourlyBlocksPage(target);
    const el = hourlyBlocksScrollRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: target * getHourlyBlocksStep(), behavior: reduce ? "auto" : "smooth" });
  };

  // Прокрутка мишею/пальцем — підпис годин встигає за нею
  const handleHourlyBlocksScroll = () => {
    cancelAnimationFrame(hourlyBlocksScrollRaf.current);
    hourlyBlocksScrollRaf.current = requestAnimationFrame(() => {
      const el = hourlyBlocksScrollRef.current;
      const step = getHourlyBlocksStep();
      if (!el || !step) return;
      const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2;
      setHourlyBlocksPage(atEnd ? hourlyBlocksPages - 1 : Math.round(el.scrollLeft / step));
    });
  };

  // Інший день — починаємо з перших годин
  useEffect(() => {
    setHourlyBlocksPage(0);
    hourlyBlocksScrollRef.current?.scrollTo({ left: 0 });
  }, [selectedHourlyDay]);
  useEffect(() => () => cancelAnimationFrame(hourlyBlocksScrollRaf.current), []);
  const hourlyChartAvailable = hourlyDayGroups[selectedHourlyDay]?.chartAvailable !== false;
  // Графіки на телефонах заблоковані — показуємо блоки
  const canShowHourlyChart = hourlyChartAvailable;
  // На телефоні графік показується лише на весь екран (його відкриває pickChartsMode)
  const phoneChartHidden = isNarrowScreen && !fullscreenChart && !autoFullscreenChart;
  const effectiveHourlyViewMode =
    hourlyViewMode === "charts" && (!canShowHourlyChart || phoneChartHidden) ? "blocks" : hourlyViewMode;
  const effectiveDailyViewMode =
    dailyViewMode === "charts" && phoneChartHidden ? "blocks" : dailyViewMode;
  // Графіки на телефоні (до 768 px) заблоковані — в архіві замість них лінійний вигляд
  const effectiveArchiveViewMode =
    archiveViewMode === "charts" && phoneChartHidden ? "rows" : archiveViewMode;
  const hourlyChartWidth = Math.max(873, (visibleHourly?.length || 24) * 35);
  // Денний графік: ~56 px на день, як було для 16 днів (900 px). З днями 17–28 він ширшає
  // і гортається, а не стискає іконки й підписи один на одного
  const dailyChartWidth = Math.max(900, (dailyList?.length || 16) * 56);
  const tempSuffix = unit === "F" ? "°F" : unit === "K" ? "K" : "°C";
  const toDisplayTemp = (c) => {
    if (!Number.isFinite(c)) return c;
    if (unit === "F") return Math.round(((c * 9) / 5 + 32) * 10) / 10;
    if (unit === "K") return Math.round((c + 273.15) * 10) / 10;
    return c;
  };
  const hourlyChartData = {
    labels: visibleHourly?.map((h) => formatTime(h.time, hour12)) || [],
    datasets: [
      {
        label: i18n.t("newsWeather.Weather.temperatura2", { tempSuffix: tempSuffix }),
        data: visibleHourly?.map((h) => toDisplayTemp(h.tempNum ?? 0)) || [],
        backgroundColor: `rgba(255, 179, 108, ${hourlyOpacity.day * 0.2})`,
        borderColor: tempGradient(unit, hourlyOpacity.day, `rgba(255, 179, 108, ${hourlyOpacity.day})`),
        hotOutline: { unit, alpha: hourlyOpacity.day },
        hidden: hourlyOpacity.day === 0,
        pointStyle: visibleHourly?.map((h) => {
          let danger = null;
          if ((h.tempNum ?? 0) > 30) danger = "#ff0000";
          else if ((h.tempNum ?? 0) < -30) danger = "#004cff";
          else if ((h.windNum ?? 0) > 10) danger = "#ff6a00";
          return createIconCanvas(h, 26, danger, hourlyOpacity.day);
        }),
        valueLabels: lineStyles.hourly.temp.labels
          ? visibleHourly?.map((h) => formatChartTempLabel(toDisplayTemp(h.tempNum ?? 0), tempSuffix))
          : null,
        valueLabelOffset: -15,
        valueLabelColor: "#ffd2a6",
        valueLabelOpacity: hourlyOpacity.day,
        ...lineStyleProps(lineStyles.hourly.temp, { tension: 0.4, pointRadius: 12, fill: true }),
        yAxisID: "y",
      },
      rightMetric === "wind"
        ? {
            label: fmt.windAxis,
            data: visibleHourly?.map((h) => fmt.windValue(h.windNum ?? 0)) || [],
            borderColor: rightBorder(lineStyles.hourly.right, hourlyOpacity.wind, `rgba(0, 190, 235, ${hourlyOpacity.wind})`),
            backgroundColor: areaGradient("0, 190, 235", hourlyOpacity.wind),
            hidden: hourlyOpacity.wind === 0,
            pointBackgroundColor:
              visibleHourly?.map((h) =>
                (h.windNum ?? 0) > 10 ? "#ff6a00" : `rgba(0, 190, 235, ${hourlyOpacity.wind})`,
              ) || [],
            pointStyle: visibleHourly?.map((h) =>
              createDirectionArrowCanvas(h.wind_direction_10m, 22, hourlyOpacity.wind, (h.windNum ?? 0) > 10),
            ) || [],
            valueLabels: lineStyles.hourly.right.labels
              ? visibleHourly?.map((h) =>
                  windArrowLabel(lineStyles.hourly.right.windLabel === "gusts" ? h.wind_gusts_10m : h.windNum ?? 0, h.wind_direction_10m),
                )
              : null,
            valueLabelOffset: 13,
            valueLabelColor: "#9be3ff",
            valueLabelOpacity: hourlyOpacity.wind,
            ...lineStyleProps(lineStyles.hourly.right, { tension: 0.4, pointRadius: 11, fill: "start" }),
            yAxisID: "y1",
          }
        : {
            label: rightMeta.axis,
            data:
              visibleHourly?.map((h) => rightValue(h, false)) || [],
            borderColor: rightBorder(lineStyles.hourly.right, hourlyOpacity.wind, `rgba(${rightMeta.rgb}, ${hourlyOpacity.wind})`),
            backgroundColor: areaGradient(rightMeta.rgb, hourlyOpacity.wind),
            hidden: hourlyOpacity.wind === 0,
            pointStyle: "circle",
            pointBackgroundColor:
              visibleHourly?.map((h) =>
                rightPoint(lineStyles.hourly.right, rightValue(h, false), hourlyOpacity.wind, `rgba(${rightMeta.rgb}, ${hourlyOpacity.wind})`),
              ) || [],
            valueLabels: lineStyles.hourly.right.labels
              ? visibleHourly?.map((h) => rightLabelText(rightValue(h, false)))
              : null,
            valueLabelOffset: 8,
            valueLabelColor: rightMeta.color,
            valueLabelOpacity: hourlyOpacity.wind,
            ...lineStyleProps(lineStyles.hourly.right, { tension: 0.4, pointRadius: 4, fill: "start" }),
            yAxisID: "y1",
          },
    ],
  };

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

  // Маркер заголовка тултіпа, у якому замість тексту — JSON з датою та подією
  const TOOLTIP_RICH_TITLE = "\u0002";

  // Лінія тренду (як в Excel) для денної та нічної температури за 16 днів
  const dailyDayTemps = dailyList?.map((d) => toDisplayTemp(parseInt(d.temp_day))) || [];
  const dailyNightTemps = dailyList?.map((d) => toDisplayTemp(parseInt(d.temp_night))) || [];
  const dailyDayTrend = linearTrend(dailyDayTemps);
  const dailyNightTrend = linearTrend(dailyNightTemps);
  const fmtSlope = (trend) => {
    if (!trend) return "—";
    const v = Math.round(trend.slope * 10) / 10;
    return `${v > 0 ? "+" : ""}${v}°`;
  };
  const dailyTrendText = i18n.t("newsWeather.Weather.trendDenDenNich", { v0: fmtSlope(dailyDayTrend), v1: fmtSlope(dailyNightTrend) });
  const dailyTrendBadge = `${fmtSlope(dailyDayTrend)} / ${fmtSlope(dailyNightTrend)}`;
  const trendDataset = (label, trend, rgb, opacity, style) => ({
    label,
    data: trend.data,
    isTrend: true,
    borderColor: `rgba(${rgb}, ${opacity * 0.9})`,
    hidden: opacity === 0,
    pointRadius: 0,
    pointHoverRadius: 0,
    fill: false,
    tension: 0,
    ...lineStyleProps(style),
    yAxisID: "y",
  });
  const dailyTrendDatasets = showDailyTrend
    ? [
        dailyDayTrend && trendDataset(i18n.t("newsWeather.Weather.trendDen"), dailyDayTrend, "255, 179, 108", dailyOpacity.day, lineStyles.daily.trendDay),
        dailyNightTrend && trendDataset(i18n.t("newsWeather.Weather.trendNich"), dailyNightTrend, "255, 20, 147", dailyOpacity.night, lineStyles.daily.trendNight),
      ].filter(Boolean)
    : [];

  // Дні 17–28 (тенденція EC46) — пунктиром
  const extendedSegment = {
    borderDash: (ctx) => (dailyList?.[ctx.p1DataIndex]?.extended ? [6, 4] : undefined),
  };
  const dailyChartData = {
    // Масив — два рядки (дата / день): Chart.js не розбиває «\n» у рядку, і довгий підпис
    // повертався під 45°, залазячи першим днем під чорну смугу осі зліва
    labels: dailyList?.map((d) => [d.date, d.day]) || [],
    datasets: [
      {
        label: i18n.t("newsWeather.Weather.den", { tempSuffix: tempSuffix }),
        data: dailyDayTemps,
        borderColor: tempGradient(unit, dailyOpacity.day, `rgba(255, 179, 108, ${dailyOpacity.day})`),
        hotOutline: { unit, alpha: dailyOpacity.day },
        backgroundColor: `rgba(255, 179, 108, ${dailyOpacity.day * 0.5})`,
        hidden: dailyOpacity.day === 0,
        pointStyle: dailyList?.map((d) =>
          createIconCanvas(d, 28, null, dailyOpacity.day),
        ),
        pointBorderColor: dailyList?.map((d) => {
          const dateType = getDateType(d.date, d.day, d.fullDate);
          const color = dateType.color || "#ffb36c";
          return color;
        }),
        pointBorderWidth: dailyList?.map((d) => {
          const dateType = getDateType(d.date, d.day, d.fullDate);
          return dateType.color ? 3 : 2;
        }),
        valueLabels: lineStyles.daily.day.labels
          ? dailyDayTemps.map((v) => formatChartTempLabel(v, tempSuffix))
          : null,
        valueLabelOffset: -16,
        valueLabelColor: "#ffd2a6",
        valueLabelOpacity: dailyOpacity.day,
        ...lineStyleProps(lineStyles.daily.day, { tension: 0.3, pointRadius: 12, fill: false }),
        segment: extendedSegment,
        yAxisID: "y",
      },
      {
        label: i18n.t("newsWeather.Weather.nich", { tempSuffix: tempSuffix }),
        data: dailyNightTemps,
        borderColor: tempGradient(unit, dailyOpacity.night, `rgba(255, 20, 147, ${dailyOpacity.night})`),
        hotOutline: { unit, alpha: dailyOpacity.night },
        backgroundColor: `rgba(255, 20, 147, ${dailyOpacity.night * 0.2})`,
        hidden: dailyOpacity.night === 0,
        pointStyle: "circle",
        valueLabels: lineStyles.daily.night.labels
          ? dailyNightTemps.map((v) => formatChartTempLabel(v, tempSuffix))
          : null,
        valueLabelOffset: 8,
        valueLabelColor: "#ff8fd0",
        valueLabelOpacity: dailyOpacity.night,
        ...lineStyleProps(lineStyles.daily.night, { tension: 0.3, pointRadius: 4, fill: false }),
        segment: extendedSegment,
        yAxisID: "y",
      },
      rightMetric === "wind"
        ? {
            label: fmt.windAxis,
            data: dailyList?.map((d) => fmt.windValue(parseFloat(d.wind_speed) || 0)) || [],
            borderColor: rightBorder(lineStyles.daily.right, dailyOpacity.wind, `rgba(0, 153, 255, ${dailyOpacity.wind})`),
            backgroundColor: areaGradient("0, 153, 255", dailyOpacity.wind),
            hidden: dailyOpacity.wind === 0,
            // Дні 17–28 (EC46) без напрямку — звичайна точка замість стрілки «на північ»
            pointStyle: dailyList?.map((d) =>
              d.wind_direction_10m == null
                ? "circle"
                : createDirectionArrowCanvas(d.wind_direction_10m, 22, dailyOpacity.wind, parseFloat(d.wind_speed) > 10),
            ),
            pointBorderColor: "#ffffff",
            pointBorderWidth: 1.5,
            pointBackgroundColor: dailyList?.map((d) =>
              parseFloat(d.wind_speed) > 10 ? "#ff6a00" : "#0099ff",
            ),
            valueLabels: lineStyles.daily.right.labels
              ? dailyList?.map((d) =>
                  windArrowLabel(
                    lineStyles.daily.right.windLabel === "gusts" ? d.wind_gusts_max : parseFloat(d.wind_speed) || 0,
                    d.wind_direction_10m,
                  ),
                )
              : null,
            valueLabelOffset: 13,
            valueLabelColor: "#9be3ff",
            valueLabelOpacity: dailyOpacity.wind,
            ...lineStyleProps(lineStyles.daily.right, { tension: 0.3, pointRadius: 11, fill: "start" }),
            yAxisID: "y1",
          }
        : {
            label: rightMeta.axis,
            data:
              dailyList?.map((d) => rightValue(d, true)) || [],
            borderColor: rightBorder(lineStyles.daily.right, dailyOpacity.wind, `rgba(${rightMeta.rgb}, ${dailyOpacity.wind})`),
            backgroundColor: areaGradient(rightMeta.rgb, dailyOpacity.wind),
            hidden: dailyOpacity.wind === 0,
            pointStyle: "circle",
            pointBackgroundColor:
              dailyList?.map((d) =>
                rightPoint(lineStyles.daily.right, rightValue(d, true), dailyOpacity.wind, `rgba(${rightMeta.rgb}, ${dailyOpacity.wind})`),
              ) || [],
            valueLabels: lineStyles.daily.right.labels
              ? dailyList?.map((d) => rightLabelText(rightValue(d, true)))
              : null,
            valueLabelOffset: 8,
            valueLabelColor: rightMeta.color,
            valueLabelOpacity: dailyOpacity.wind,
            ...lineStyleProps(lineStyles.daily.right, { tension: 0.3, pointRadius: 4, fill: "start" }),
            yAxisID: "y1",
          },
      ...dailyTrendDatasets,
    ],
  };

  const chartOptions = {
    animation: isCapturing ? false : undefined,
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: "index",
      intersect: false,
    },
    plugins: {
      legend: {
        display: false, // Вимкнути вбудовану легенду - створимо свою липку
      },
      tooltip: {
        enabled: false,
        mode: "index",
        intersect: false,
        external: externalTooltipHandler,
        filter: (item) => !item.dataset.isTrend, // лінії тренду не показуємо в підказці
        callbacks: {
          title: (items) => i18n.t("newsWeather.Weather.chas", { label: items[0].label }),
          label: (context) => {
            if (context.datasetIndex === 0) {
              // Температура
              const temp = visibleHourly?.[context.dataIndex]?.tempNum ?? 0;
              let label = i18n.t("newsWeather.Weather.temperatura3", { v0: formatTemp(temp) });

              let dangers = [];
              if (temp > 30) dangers.push(i18n.t("newsWeather.Weather.speka"));
              if (temp < -30) dangers.push(i18n.t("newsWeather.Weather.moroz"));

              if (dangers.length > 0) {
                label += ` · ${dangers.join(", ")}`; // підказка графіка — текст на canvas, без емодзі
              }
              return label;
            } else if (context.datasetIndex === 1 && rightMetric !== "wind") {
              return ` ${rightTooltip(context.parsed.y)}`;
            } else if (context.datasetIndex === 1) {
              const wind = visibleHourly?.[context.dataIndex]?.windNum ?? 0;
              let label = " " + i18n.t("newsWeather.Weather.viter2", { fmt: fmt.wind(wind) });
              if (wind > 10) label += " " + i18n.t("newsWeather.Weather.sylnyiViter");
              const hourlyData = visibleHourly?.[context.dataIndex];
              if (hourlyData) {
                label += ` | ${getWindDirectionLabel(hourlyData.wind_direction_10m)} (${Math.round(hourlyData.wind_direction_10m || 0)}°)`;
              }
              return label;
            }
            return "";
          },
          afterBody: (contextItems) => {
            if (contextItems.length === 0) return "";
            const firstContext = contextItems[0];
            const hourlyData = visibleHourly?.[firstContext.dataIndex];
            if (!hourlyData) return "";
            const desc = hourlyData.description || getWeatherDescription(hourlyData.weather_code) || stripEmoji(hourlyData.iconPlaceholder) || i18n.t("newsWeather.Weather.pohoda");
            return i18n.t("newsWeather.Weather.stanPohody", { desc: desc });
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: false,
        afterBuildTicks: sixAxisLines(TEMP_STEPS),
        title: { display: true, text: i18n.t("newsWeather.Weather.temperatura2", { tempSuffix: tempSuffix }), color: "#ffb36c" },
        ticks: { color: isDarkMode ? "#aaa" : "#888", font: { size: 10 }, autoSkip: false },
        grid: {
          color: isDarkMode
            ? "rgba(255, 255, 255, 0.1)"
            : "rgba(128, 128, 128, 0.1)",
        },
      },
      y1: {
        type: "linear",
        display: true,
        position: "right",
        beginAtZero: rightBeginAtZero,
        ...(isPercentMetric ? { max: 100 } : {}),
        title: {
          display: true,
          text: rightMeta.axis,
          color: rightMetric === "wind" ? "rgba(0, 190, 235, 1)" : rightMeta.color,
        },
        afterBuildTicks: sixAxisLines(VALUE_STEPS),
        ticks: { color: rightMetric === "wind" ? "rgba(0, 190, 235, 1)" : rightMeta.color, font: { size: 10 }, autoSkip: false },
        grid: { drawOnChartArea: false },
      },
      x: {
        offset: true,
        ticks: { color: "#fff", font: { size: 10 } },
        grid: { display: false },
      },
    },
  };

  const dailyChartOptions = {
    ...chartOptions,
    plugins: {
      ...chartOptions.plugins,
      legend: {
        display: false, // Вимкнути вбудовану легенду - створимо свою липку
      },
      fasts: {
        // Графік темний в обох темах
        lanes: fastLanes(dailyList).map((lane) => ({ color: fastColor(lane, true), short: lane.short, labels: lane.days.map((m) => (m ? lane.title : "")) })),
      },
      tooltip: {
        ...chartOptions.plugins.tooltip,
        enabled: false,
        external: externalTooltipHandler,
        callbacks: {
          title: (items) => {
            const daily = dailyList?.[items[0].dataIndex];
            if (!daily) return items[0].label;
            // Одна структура замість кількох рядків: дата, подія (без повторів) і відлік
            const dateType = getDateType(daily.date, daily.day, daily.fullDate);
            const isWknd = daily.fullDate ? isWeekendIso(daily.fullDate) : isWeekend(daily.day || "");
            let kicker = "";
            let text = "";
            if (dateType.type === "holiday") {
              kicker = i18n.t("newsWeather.Weather.vitaiuZiSviatom");
              text = holidayNameOn(daily.fullDate);
            } else if (dateType.type === "birthday") {
              kicker = user?.firstName
                ? i18n.t("newsWeather.Weather.vitaiemoZDnemNarodzhennia", { v0: user.firstName })
                : i18n.t("newsWeather.Weather.vitaiemoZDnemNarodzhennia2");
            } else if (dateType.type === "custom") {
              kicker = i18n.t("newsWeather.Weather.vashaPodiia2");
              text = dateType.label;
            } else if (dateType.type === "weekend") {
              kicker = i18n.t("newsWeather.Weather.vykhidnyi2");
            }
            const isEvent = ["holiday", "birthday", "custom"].includes(dateType.type);
            return [
              TOOLTIP_RICH_TITLE +
                JSON.stringify({
                  date: `${daily.date} ${String(daily.day || "").toLowerCase()}`.trim(),
                  type: dateType.type,
                  color: dateType.color,
                  kicker,
                  text,
                  weekend: isWknd && dateType.type !== "weekend" ? i18n.t("newsWeather.Weather.vykhidnyi2") : "",
                  countdown: isEvent ? calculateCountdown(daily.fullDate) || "" : "",
                  fasts: fastsOfDay(daily.fullDate).map((f) => ({ text: fastDayText(i18n.t, f), color: fastColor(f, true) })),
                }),
            ];
          },
          label: (context) => {
            const isDay = context.datasetIndex === 0;
            const isNight = context.datasetIndex === 1;
            const isWind = context.datasetIndex === 2;
            if (isDay) {
              return i18n.t("newsWeather.Weather.den2", { v0: formatTemp(parseInt(dailyList?.[context.dataIndex]?.temp_day)) });
            } else if (isNight) {
              return i18n.t("newsWeather.Weather.nich2", { v0: formatTemp(parseInt(dailyList?.[context.dataIndex]?.temp_night)) });
            } else if (isWind && rightMetric !== "wind") {
              return rightTooltip(context.parsed.y);
            } else if (isWind) {
              const daily = dailyList?.[context.dataIndex];
              const direction = daily?.wind_direction_10m || 0;
              return i18n.t("newsWeather.Weather.viter3", { fmt: fmt.wind(parseFloat(daily?.wind_speed) || 0), v1: getWindDirectionLabel(direction), Math: Math.round(direction) });
            }
            return "";
          },
          afterBody: (contextItems) => {
            if (contextItems.length === 0) return "";
            const firstContext = contextItems[0];
            const daily = dailyList?.[firstContext.dataIndex];
            if (!daily) return "";
            const desc = daily.description || getWeatherDescription(daily.weather_code) || stripEmoji(daily.iconPlaceholder) || "—";
            return i18n.t("newsWeather.Weather.stanPohody", { desc: desc });
          },
        },
      },
    },
    scales: {
      ...chartOptions.scales,
      y: {
        beginAtZero: false,
        afterBuildTicks: sixAxisLines(TEMP_STEPS),
        title: { display: true, text: i18n.t("newsWeather.Weather.temperatura2", { tempSuffix: tempSuffix }), color: "#ffb36c" },
        ticks: { color: isDarkMode ? "#aaa" : "#888", font: { size: 10 }, autoSkip: false },
        grid: {
          color: isDarkMode
            ? "rgba(255, 255, 255, 0.1)"
            : "rgba(128, 128, 128, 0.1)",
        },
      },
      y1: {
        type: "linear",
        display: dailyRightOn,
        position: "right",
        beginAtZero: rightBeginAtZero,
        ...(isPercentMetric ? { max: 100 } : {}),
        title: {
          display: true,
          text: rightMeta.axis,
          color: rightMeta.color,
        },
        afterBuildTicks: sixAxisLines(VALUE_STEPS),
        ticks: { color: rightMeta.color, font: { size: 10 }, autoSkip: false },
        grid: { drawOnChartArea: false },
      },
      x: {
        ...chartOptions.scales.x,
        ticks: {
          ...chartOptions.scales.x.ticks,
          // Два рядки вміщаються в ~56 px дня — без повороту й пропусків
          maxRotation: 0,
          autoSkip: false,
          color: (ctx) => {
            if (!dailyList || ctx.index >= dailyList.length) {
              return "#fff";
            }
            const daily = dailyList[ctx.index];
            const dateType = getDateType(daily.date, daily.day, daily.fullDate);
            return dateType.color || "#fff";
          },
          font: {
            ...chartOptions.scales.x.ticks.font,
            weight: (ctx) => {
              if (!dailyList || ctx.index >= dailyList.length)
                return "normal";
              const daily = dailyList[ctx.index];
              const dateType = getDateType(
                daily.date,
                daily.day,
                daily.fullDate,
              );
              return dateType.color ? "bold" : "normal";
            },
          },
        },
      },
    },
    onClick: (event, elements) => {
      if (elements.length > 0) {
        const index = elements[0].index;
        const daily = dailyList[index];
        const dateType = getDateType(daily.date, daily.day, daily.fullDate);
        if (dateType.type === "holiday" || dateType.type === "birthday") {
          setSelectedDay(daily);
        } else if (dateType.type === "custom") {
          setSelectedDay(daily);
          setTempReason(dateType.label);
        } else {
          if (customHolidayName.trim()) {
            if (customHolidayName.trim().length > 12) {
              alert(i18n.t("newsWeather.Weather.nazvaSviataZanadtoDovha"));
              return;
            }
            dispatch(
              addCustomDay({
                date: daily.fullDate,
                reason: customHolidayName.trim(),
              }),
            );
          } else {
            setSelectedDay(daily);
          }
        }
      }
    },
  };
  // ───────── Архів погоди ─────────
  // Права вісь архіву: у реаналізі ERA5 немає видимості, а УФ-індекс порожній (самі null) —
  // УФ оцінюємо із сонячної радіації (utils/weatherArchive.js, з приміткою під графіком).
  const archiveMonths = archiveState.months;
  const ARCHIVE_RIGHT = {
    uv: { label: `≈ ${i18n.t("newsWeather.Weather.ufIndeks")}`, axis: `≈ ${i18n.t("newsWeather.Weather.ufIndeks")}`, color: "#a855f7", rgb: "168, 85, 247", icon: <FaSun /> },
    wind: { label: i18n.t("newsWeather.Weather.viter"), axis: fmt.windAxis, color: "#0099ff", rgb: "0, 153, 255", icon: <BiWind /> },
    precip: { label: i18n.t("newsWeather.Weather.opady"), axis: `${i18n.t("newsWeather.Weather.opady")}, ${precipLabel(units.precip)}`, color: "#14b8a6", rgb: "20, 184, 166", icon: <FaCloudRain /> },
    clouds: { label: i18n.t("newsWeather.Weather.khmarnist"), axis: i18n.t("newsWeather.Weather.khmarnist2"), color: "#9ca3af", rgb: "156, 163, 175", icon: <FaCloud /> },
    humidity: { label: i18n.t("newsWeather.Weather.volohist"), axis: `${i18n.t("newsWeather.Weather.volohist")}, %`, color: "#38bdf8", rgb: "56, 189, 248", icon: <BiWater /> },
    pressure: { label: i18n.t("newsWeather.Weather.tysk"), axis: `${i18n.t("newsWeather.Weather.tysk")}, ${pressureLabel(units.pressure)}`, color: "#a78bfa", rgb: "167, 139, 250", icon: <MdOutlineSpeed /> },
  };
  const archiveMeta = ARCHIVE_RIGHT[archiveRightMetric];
  const archiveConv =
    { wind: (v) => fmt.windValue(v), precip: (v) => convertPrecip(v, units.precip), pressure: (v) => convertPressure(v, units.pressure) }[archiveRightMetric] || null;
  const archivePercent = archiveRightMetric === "clouds" || archiveRightMetric === "humidity";
  const archiveMetricCtx = { meta: archiveMeta, metric: archiveRightMetric, setMetric: setArchiveRightMetric, metrics: ARCHIVE_RIGHT };
  const archiveRound1 = (v) => Math.round(v * 10) / 10;
  const archiveRightValue = (m) => {
    const num = (v, f) => (v === null || v === undefined ? null : f(v));
    switch (archiveRightMetric) {
      case "uv": return num(m.uv, archiveRound1);
      case "wind": return num(m.wind, (v) => fmt.windValue(v));
      case "precip": return num(m.precip, (v) => archiveRound1(convertPrecip(v, units.precip)));
      case "clouds": return num(m.cloud, Math.round);
      case "humidity": return num(m.humidity, Math.round);
      default: return num(m.pressure, (v) => archiveRound1(convertPressure(v, units.pressure)));
    }
  };
  const archiveRightLabelText = (v) => (v === null || v === undefined ? "" : archivePercent ? `${v}%` : `${v}`);
  const archiveDayTemps = (archiveMonths || []).map((m) => (m.tMax == null ? null : toDisplayTemp(archiveRound1(m.tMax))));
  const archiveNightTemps = (archiveMonths || []).map((m) => (m.tMin == null ? null : toDisplayTemp(archiveRound1(m.tMin))));
  const archiveRightValues = (archiveMonths || []).map(archiveRightValue);
  const archiveDayTrend = linearTrend(archiveDayTemps);
  const archiveNightTrend = linearTrend(archiveNightTemps);
  const archiveTrendText = i18n.t("newsWeather.WeatherArchive.trendText", { v0: fmtSlope(archiveDayTrend), v1: fmtSlope(archiveNightTrend) });
  const archiveTrendBadge = `${fmtSlope(archiveDayTrend)} / ${fmtSlope(archiveNightTrend)}`;
  const archiveChartWidth = Math.max(900, (archiveMonths?.length || 14) * 70);
  const archiveChartData = {
    labels: (archiveMonths || []).map((m) =>
      m.month === 1 || m === archiveMonths[0] ? [archiveMonthName(m), String(m.year)] : archiveMonthName(m),
    ),
    datasets: [
      {
        label: i18n.t("newsWeather.Weather.den", { tempSuffix: tempSuffix }),
        data: archiveDayTemps,
        borderColor: tempGradient(unit, archiveOpacity.day, `rgba(255, 179, 108, ${archiveOpacity.day})`),
        hotOutline: { unit, alpha: archiveOpacity.day },
        backgroundColor: `rgba(255, 179, 108, ${archiveOpacity.day * 0.5})`,
        hidden: archiveOpacity.day === 0,
        pointStyle: "circle",
        pointBackgroundColor: (archiveMonths || []).map((m) => `rgba(${tempColorRgb(m.tMax).join(", ")}, ${archiveOpacity.day})`),
        pointBorderColor: "#ffffff",
        pointBorderWidth: 1.5,
        valueLabels: lineStyles.archive.day.labels ? archiveDayTemps.map((v) => formatChartTempLabel(v, tempSuffix)) : null,
        valueLabelOffset: -12,
        valueLabelColor: "#ffd2a6",
        valueLabelOpacity: archiveOpacity.day,
        ...lineStyleProps(lineStyles.archive.day, { tension: 0.3, pointRadius: 5, fill: false }),
        yAxisID: "y",
      },
      {
        label: i18n.t("newsWeather.Weather.nich", { tempSuffix: tempSuffix }),
        data: archiveNightTemps,
        borderColor: tempGradient(unit, archiveOpacity.night, `rgba(255, 20, 147, ${archiveOpacity.night})`),
        hotOutline: { unit, alpha: archiveOpacity.night },
        backgroundColor: `rgba(255, 20, 147, ${archiveOpacity.night * 0.2})`,
        hidden: archiveOpacity.night === 0,
        pointStyle: "circle",
        pointBackgroundColor: (archiveMonths || []).map((m) => `rgba(${tempColorRgb(m.tMin).join(", ")}, ${archiveOpacity.night})`),
        pointBorderColor: "#ffffff",
        pointBorderWidth: 1.5,
        valueLabels: lineStyles.archive.night.labels ? archiveNightTemps.map((v) => formatChartTempLabel(v, tempSuffix)) : null,
        valueLabelOffset: 16,
        valueLabelColor: "#ff8fd0",
        valueLabelOpacity: archiveOpacity.night,
        ...lineStyleProps(lineStyles.archive.night, { tension: 0.3, pointRadius: 5, fill: false }),
        yAxisID: "y",
      },
      {
        label: archiveMeta.axis,
        data: archiveRightValues,
        borderColor:
          lineStyles.archive.right.dangerColor !== false
            ? metricGradient(archiveRightMetric, archiveConv, archiveOpacity.wind, `rgba(${archiveMeta.rgb}, ${archiveOpacity.wind})`)
            : `rgba(${archiveMeta.rgb}, ${archiveOpacity.wind})`,
        backgroundColor: `rgba(${archiveMeta.rgb}, ${archiveOpacity.wind * 0.2})`,
        hidden: archiveOpacity.wind === 0,
        pointStyle: "circle",
        pointBackgroundColor: archiveRightValues.map((v) =>
          lineStyles.archive.right.dangerColor !== false
            ? metricPointColor(archiveRightMetric, archiveConv, v, archiveOpacity.wind, `rgba(${archiveMeta.rgb}, ${archiveOpacity.wind})`)
            : `rgba(${archiveMeta.rgb}, ${archiveOpacity.wind})`,
        ),
        pointBorderColor: "#ffffff",
        pointBorderWidth: 1.5,
        valueLabels: lineStyles.archive.right.labels ? archiveRightValues.map(archiveRightLabelText) : null,
        valueLabelOffset: 12,
        valueLabelColor: archiveMeta.color,
        valueLabelOpacity: archiveOpacity.wind,
        ...lineStyleProps(lineStyles.archive.right, { tension: 0.3, pointRadius: 5, fill: false }),
        yAxisID: "y1",
      },
      ...(showArchiveTrend
        ? [
            archiveDayTrend && trendDataset(i18n.t("newsWeather.Weather.trendDen"), archiveDayTrend, "255, 179, 108", archiveOpacity.day, lineStyles.archive.trendDay),
            archiveNightTrend && trendDataset(i18n.t("newsWeather.Weather.trendNich"), archiveNightTrend, "255, 20, 147", archiveOpacity.night, lineStyles.archive.trendNight),
          ].filter(Boolean)
        : []),
    ],
  };
  const archiveChartOptions = {
    ...chartOptions,
    plugins: {
      ...chartOptions.plugins,
      legend: { display: false },
      tooltip: {
        ...chartOptions.plugins.tooltip,
        enabled: false,
        external: externalTooltipHandler,
        callbacks: {
          title: (items) => {
            const m = archiveMonths?.[items[0].dataIndex];
            return m ? `${archiveMonthName(m)} ${m.year}` : items[0].label;
          },
          label: (context) => {
            const m = archiveMonths?.[context.dataIndex];
            if (!m) return "";
            if (context.datasetIndex === 0) return i18n.t("newsWeather.Weather.den2", { v0: formatTemp(m.tMax) });
            if (context.datasetIndex === 1) return i18n.t("newsWeather.Weather.nich2", { v0: formatTemp(m.tMin) });
            return `${archiveMeta.label}: ${archiveRightLabelText(context.parsed.y)}`;
          },
          afterBody: (items) => {
            const m = archiveMonths?.[items[0]?.dataIndex];
            if (!m) return "";
            return [
              `${i18n.t("newsWeather.WeatherArchive.extremes")}: ${formatTemp(m.tAbsMin)} … ${formatTemp(m.tAbsMax)}`,
              `${i18n.t("newsWeather.WeatherArchive.wetDays")}: ${m.wetDays}`,
            ].join("\n");
          },
        },
      },
    },
    scales: {
      ...chartOptions.scales,
      y: {
        beginAtZero: false,
        afterBuildTicks: sixAxisLines(TEMP_STEPS),
        title: { display: true, text: i18n.t("newsWeather.Weather.temperatura2", { tempSuffix: tempSuffix }), color: "#ffb36c" },
        ticks: { color: isDarkMode ? "#aaa" : "#888", font: { size: 10 }, autoSkip: false },
        grid: { color: isDarkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(128, 128, 128, 0.1)" },
      },
      y1: {
        type: "linear",
        display: archiveRightOn,
        position: "right",
        beginAtZero: archiveRightMetric !== "pressure",
        ...(archivePercent ? { max: 100 } : {}),
        title: { display: true, text: archiveMeta.axis, color: archiveMeta.color },
        afterBuildTicks: sixAxisLines(VALUE_STEPS),
        ticks: { color: archiveMeta.color, font: { size: 10 }, autoSkip: false },
        grid: { drawOnChartArea: false },
      },
      x: { ...chartOptions.scales.x },
    },
    onClick: undefined,
  };

  // Графік архіву — та сама шапка, шкали й повний екран, що й у «16 днів»
  const renderArchiveChart = () => {
    const isFs = fullscreenChart === "archive";
    const legendItems = (gradient) => [
      { key: "day", label: i18n.t("newsWeather.Weather.den4"), color: "#ffb36c", icon: <FaSun />, gradient },
      { key: "night", label: i18n.t("newsWeather.Weather.nich4"), color: "#ff1493", icon: <BsMoonStarsFill />, gradient },
      { key: "wind", label: archiveMeta.label, color: archiveMeta.color, icon: archiveMeta.icon, on: archiveRightOn, onToggle: () => setArchiveRightOn((v) => !v) },
    ];
    const axisOverlay = (side) => (
      <div
        style={{
          position: "absolute",
          top: 0,
          [side]: 0,
          width: "50px",
          height: "calc(100% - 29px)",
          background: isDarkMode ? "#000" : "#f5f5f5",
          overflow: "hidden",
          pointerEvents: "none",
          display: isFs || (side === "right" && !archiveRightOn) ? "none" : "block",
        }}
      >
        <div style={{ position: "absolute", top: 0, [side]: 0, width: "1300px", height: defaultChartHeight }}>
          <ChartInnerContainer $width={1300} $height={defaultChartHeight}>
            <Line
              options={{ ...archiveChartOptions, plugins: { ...archiveChartOptions.plugins, tooltip: { ...archiveChartOptions.plugins.tooltip, enabled: chartTipsOn } } }}
              data={archiveChartData}
            />
          </ChartInnerContainer>
        </div>
      </div>
    );
    return (
      <>
        <div ref={archiveHeaderRef} style={{
          ...chartHeaderRowStyle,
          position: "sticky",
          top: 0,
          padding: "6px 8px",
          background: isDarkMode ? "rgba(0, 0, 0, 0.7)" : "rgba(255, 255, 255, 0.7)",
          backdropFilter: "blur(4px)",
          borderBottom: "1px solid #ffb36c",
          zIndex: 10,
        }}>
          {renderChartLegend(legendItems(false), archiveHeaderWrapped ? renderTrendButton("archive") : null, archiveMetricCtx)}
          {/* Рекорди за весь архів — у вільному місці шапки між легендою та кнопками */}
          <Suspense fallback={null}>
            <ArchiveRecords compact months={archiveMonths} fmt={fmt} formatTemp={formatTemp} isDarkMode={isDarkMode} />
          </Suspense>
          {renderChartHeaderTools("archive", archiveChartPanelRef, null, archiveHeaderWrapped)}
        </div>
        {wrapFs("archive", (
          <div
            ref={archiveChartPanelRef}
            style={{
              position: "relative",
              width: "100%",
              minHeight: isFs ? (isCapturing ? `${window.innerHeight}px` : "100vh") : undefined,
              ...(isFs ? pseudoPanelStyle : null),
              padding: isFs ? "16px" : undefined,
              boxSizing: "border-box",
              background: isFs ? (isDarkMode ? "#000" : "#f5f5f5") : "transparent",
            }}
          >
            {isFs && renderChartHeader("archive", archiveChartPanelRef, legendItems(true), null, archiveFsHeaderRef, archiveFsHeaderWrapped)}
            <div style={{ position: "relative", width: "100%" }}>
              <ChartScrollWrapper ref={archiveChartRef}>
                <ChartInnerContainer
                  $width={isFs ? `max(100%, ${archiveChartWidth}px)` : archiveChartWidth}
                  $height={isFs ? fsChartHeight(170) : defaultChartHeight}
                >
                  <Line
                    key={`archive-${isFs ? "fs" : "normal"}`}
                    ref={archiveChartInstanceRef}
                    options={archiveChartOptions}
                    data={archiveChartData}
                    plugins={CHART_PLUGINS}
                  />
                </ChartInnerContainer>
              </ChartScrollWrapper>
              {axisOverlay("left")}
              {axisOverlay("right")}
            </div>
            {renderColorScales(archiveRightOn ? lineStyles.archive.right : { dangerColor: false }, { meta: archiveMeta, metric: archiveRightMetric, conv: archiveConv, percent: archivePercent })}
            {archiveRightOn && archiveRightMetric === "uv" && (
              <div style={{ padding: "4px 52px 0", fontSize: "11px", color: isDarkMode ? "#bbb" : "#555" }}>
                {i18n.t("newsWeather.WeatherArchive.uvNote")}
              </div>
            )}
          </div>
        ))}
      </>
    );
  };

  function externalTooltipHandler(context) {
    // Отримуємо об'єкт тултіпа та графік
    const { chart, tooltip } = context;

    // Вимкнено кнопкою «Підказки» — ховаємо вже показану й нову не створюємо.
    // Читаємо напряму: графік міг запам'ятати обробник зі старого рендера
    if (getPref(CHART_TIPS_OFF_KEY) === "true") {
      const shown = document.getElementById("chartjs-external-tooltip");
      if (shown) shown.style.opacity = "0";
      return;
    }

    // Визначаємо контейнер (fullscreen або body)
    const fsEl = document.fullscreenElement;
    const container = fsEl || document.body;

    // Шукаємо або створюємо DOM-елемент тултіпа в правильному контейнері
    let tooltipEl = container.querySelector("#chartjs-external-tooltip");

    if (!tooltipEl) {
      // Видаляємо старий тултіп з іншого контейнера (якщо є)
      const old = document.getElementById("chartjs-external-tooltip");
      if (old) old.remove();

      tooltipEl = document.createElement("div");
      tooltipEl.id = "chartjs-external-tooltip";
      tooltipEl.style.position = "fixed";
      tooltipEl.style.zIndex = "2147483647";
      tooltipEl.style.maxWidth = "min(240px, calc(100vw - 24px))";
      tooltipEl.style.boxSizing = "border-box";
      tooltipEl.style.whiteSpace = "pre-line";
      tooltipEl.style.background = "rgba(15, 15, 25, 0.92)";
      tooltipEl.style.color = "#fff";
      tooltipEl.style.borderRadius = "8px";
      tooltipEl.style.padding = "6px";
      tooltipEl.style.pointerEvents = "none";
      tooltipEl.style.transition = "all 0.1s ease";
      tooltipEl.style.boxShadow = "0 8px 20px rgba(0,0,0,0.4)";
      tooltipEl.style.border = "1px solid rgba(255, 179, 108, 0.4)";
      tooltipEl.style.fontSize = "12px";
      tooltipEl.style.backdropFilter = "blur(6px)";
      tooltipEl.setAttribute("role", "dialog");
      container.appendChild(tooltipEl);
    }

    // Ховаємо тултіп, якщо курсор вийшов за межі точок або за межі графіка
    if (tooltip.opacity === 0 || !chart.isPointInArea({ x: tooltip.caretX, y: tooltip.caretY })) {
      tooltipEl.style.opacity = "0";
      return;
    }

    // Наповнюємо вмістом
    if (tooltip.body) {
      const titleLines = tooltip.title || [];
      const bodyLines = tooltip.body.map((b) => b.lines);
      const afterLines = tooltip.afterBody || [];

      // Кожне значення — плитка: значок зверху, підпис і число під ним
      const ICONS = {
        clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
        temp: '<path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/>',
        wind: '<path d="M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2"/>',
        gauge: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
        cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
      };
      // Колір значка залежить від величини: так плитки легко розрізняти з першого погляду
      const COLORS = { clock: "#ffb36c", temp: "#ff8a5c", wind: "#4dd0ff", gauge: "#7be0a8", cloud: "#c4b5fd" };
      const icon = (name, size = 16) =>
        `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${COLORS[name]}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
      const splitLine = (line) => {
        const text = String(line).trim();
        const at = text.indexOf(":");
        return at > 0 && at < 30 ? [text.slice(0, at).trim(), text.slice(at + 1).trim()] : ["", text];
      };
      const tile = (name, label, value, extra, wide) =>
        `<div style="display:flex;flex-direction:column;align-items:center;gap:1px;${wide ? "flex:1 1 100%;flex-direction:row;justify-content:center;gap:6px;" : "flex:1 1 auto;"}padding:4px 8px;border-radius:7px;background:rgba(255,255,255,0.06);border-top:2px solid ${COLORS[name]};text-align:center;">${icon(name)}${wide ? "" : `<div style="font-size:9px;opacity:0.65;line-height:1.1;">${label}</div>`}<div style="font-weight:700;font-size:12px;line-height:1.2;">${value}</div>${extra ? `<div style="font-size:9px;opacity:0.75;line-height:1.1;">${extra}</div>` : ""}</div>`;

      const esc = (value) =>
        String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
      const chip = (iconSvg, label, color) =>
        `<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:999px;background:${color}22;border:1px solid ${color}55;color:${color};font-size:10px;font-weight:700;line-height:1.2;">${iconSvg}${esc(label)}</span>`;
      // Заголовок дня: дата, привітання (один раз, без дужок) і відлік — усе з react-іконками
      const richTitle = (data) => {
        const color = data.color || "#ffb36c";
        const EVENT_ICONS = { holiday: ["gift", FaGift], birthday: ["cake", FaCakeCandles], custom: ["bookmark", FaBookmark], weekend: ["mug", FaMugHot] };
        let out = `<div style="display:flex;align-items:center;justify-content:center;gap:5px;font-weight:800;font-size:13px;color:#ffb36c;margin-bottom:4px;">${reactIconSvg("calendar", FaCalendarDays, 13, "#ffb36c")}${esc(data.date)}</div>`;
        if (data.kicker) {
          const [key, Icon] = EVENT_ICONS[data.type] || EVENT_ICONS.holiday;
          out += `<div style="margin:0 0 5px;padding:5px 8px;border-radius:7px;background:${color}1a;border-left:3px solid ${color};">`;
          out += `<div style="display:flex;align-items:center;gap:5px;font-size:11px;font-weight:800;color:${color};text-transform:uppercase;letter-spacing:0.03em;">${reactIconSvg(key, Icon, 12, color)}${esc(data.kicker)}</div>`;
          if (data.text) out += `<div style="margin-top:3px;font-size:12px;font-weight:600;line-height:1.35;color:#fff;white-space:normal;">${esc(data.text)}</div>`;
          if (data.weekend || data.countdown) {
            out += '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;">';
            if (data.countdown) out += chip(reactIconSvg("hourglass", BsHourglassSplit, 10, "#ffb36c"), data.countdown, "#ffb36c");
            if (data.weekend) out += chip(reactIconSvg("mug", FaMugHot, 10, "#ff9966"), data.weekend, "#ff9966");
            out += "</div>";
          }
          out += "</div>";
        }
        (data.fasts || []).forEach((fast) => {
          out += `<div style="display:flex;align-items:center;gap:6px;margin:0 0 5px;padding:4px 8px;border-radius:7px;background:${fast.color}1a;border-left:3px solid ${fast.color};">${reactIconSvg("seedling", FaSeedling, 12, fast.color)}<div style="font-size:12px;font-weight:600;line-height:1.35;color:#fff;white-space:normal;">${esc(fast.text)}</div></div>`;
        });
        return out;
      };

      let html = "";
      titleLines.forEach((title) => {
        const raw = String(title);
        if (raw.startsWith(TOOLTIP_RICH_TITLE)) {
          try {
            html += richTitle(JSON.parse(raw.slice(TOOLTIP_RICH_TITLE.length)));
            return;
          } catch {
            /* звичайний заголовок нижче */
          }
        }
        const [, time] = splitLine(raw);
        html += `<div style="display:flex;align-items:center;justify-content:center;gap:5px;font-weight:800;font-size:13px;color:#ffb36c;margin-bottom:4px;">${reactIconSvg("clock", FaClock, 13, "#ffb36c")}${esc(time || raw)}</div>`;
      });
      html += '<div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:center;">';
      bodyLines.forEach((body, index) => {
        const [label, value] = splitLine([].concat(body).join(" "));
        const [main, extra] = value.split("|").map((part) => part.trim());
        const name = value.includes("|") ? "wind" : index === 0 ? "temp" : "gauge";
        html += tile(name, label, main, extra);
      });
      afterLines.forEach((after) => {
        const [, value] = splitLine(after);
        html += tile("cloud", "", value, "", true);
      });
      html += "</div>";

      tooltipEl.innerHTML = html;
    }

    // Позиціонування — getBoundingClientRect() дає viewport-координати навіть у fullscreen
    const position = chart.canvas.getBoundingClientRect();
    const tooltipWidth = tooltipEl.offsetWidth;
    const tooltipHeight = tooltipEl.offsetHeight;
    const vw = fsEl ? fsEl.clientWidth : window.innerWidth;
    const vh = fsEl ? fsEl.clientHeight : window.innerHeight;
    const left = Math.min(
      Math.max(12, position.left + tooltip.caretX + 10),
      vw - tooltipWidth - 12,
    );
    const top = Math.min(
      Math.max(12, position.top + tooltip.caretY - tooltipHeight - 10),
      vh - tooltipHeight - 12,
    );

    tooltipEl.style.opacity = "1";
    tooltipEl.style.left = `${left}px`;
    tooltipEl.style.top = `${top}px`;
  }

  const [isBannerHovered, setIsBannerHovered] = useState(false);

  // Автоперемикання вкладок: своє для картки або загальне ({ on, seconds })
  const tabAutoplayGlobal =
    parseTabAutoplay(usePrefValue(TAB_AUTOPLAY_KEY, null)) || TAB_AUTOPLAY_DEFAULT;
  const tabAutoplayCard = parseTabAutoplay(usePrefValue(tabAutoplayCardKey(card.id), null));
  const tabAutoplay = tabAutoplayCard || tabAutoplayGlobal;
  const tabAutoplaySeconds = tabAutoplay.on ? tabAutoplay.seconds : 0;
  const setCardTabAutoplay = (value) =>
    setPref(tabAutoplayCardKey(card.id), serializeTabAutoplay(value));
  const resetCardTabAutoplay = () => removePref(tabAutoplayCardKey(card.id));

  // Сенсорні екрани не мають наведення: дотик чи прокрутка картки ставлять
  // автоперемикання на паузу (щонайменше хвилина) і заново відлічують інтервал.
  const [touchPauseTick, setTouchPauseTick] = useState(0);
  const touchPausedUntilRef = useRef(0);
  const pauseAutoplayOnTouch = useCallback((event) => {
    if (event.type === "pointerdown" && event.pointerType === "mouse") return;
    const now = Date.now();
    // Прокрутка шле десятки подій — оновлюємо паузу не частіше ніж раз на 2 с
    if (touchPausedUntilRef.current - now > 58_000) return;
    touchPausedUntilRef.current = now + 60_000;
    setTouchPauseTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    if (isBannerHovered || !(tabAutoplaySeconds > 0)) return;
    const interval = setInterval(() => {
      if (Date.now() < touchPausedUntilRef.current) return;
      if (window.innerWidth >= 768) {
        setActiveTab((prev) => {
          const order = ["current", "hourly", "daily", "ai", "astro", "archive"];
          const nextIndex = (order.indexOf(prev) + 1) % order.length;
          return order[nextIndex];
        });
      }
    }, tabAutoplaySeconds * 1000);
    return () => clearInterval(interval);
  }, [isBannerHovered, tabAutoplaySeconds, touchPauseTick]);

  // Значення з % (дані можуть уже містити знак %)
  const formatPercent = (val) =>
    val === undefined || val === null || val === "" ? "—" : `${String(val).replace(/%/g, "")}%`;

  // Сітка плиток у блоковому режимі — як плитки вкладки «Зараз»
  const renderBlockStats = (stats, { three = false } = {}) => (
    <BlockStatGrid $three={three}>
      {stats.map(({ icon, label, value, sub }) => (
        <BlockStatTile key={label} $halo={!isDarkMode}>
          {icon}
          <BlockStatLabel>{label}</BlockStatLabel>
          <BlockStatValue>{value}</BlockStatValue>
          {sub && <BlockStatLabel>{sub}</BlockStatLabel>}
        </BlockStatTile>
      ))}
    </BlockStatGrid>
  );

  const renderHourlyBlocks = () => {
    if (!visibleHourly || visibleHourly.length === 0) {
      return (
        <div style={{ padding: "20px", textAlign: "center", color: isDarkMode ? "#aaa" : "#666" }}>
          {i18n.t("newsWeather.Weather.nemaieDanykhHodynnohoProhnozu")}
        </div>
      );
    }

    const compact = !isNarrowScreen;
    // Стиснуті плитки: колір кружечка — з кольору самого значка
    const renderCompactStats = (stats) => (
      <CompactHourStats>
        {stats.map(({ icon, label, value, sub }) => {
          const tint = icon.props.style?.color ?? icon.props.children?.props?.style?.color ?? "#9fb3c8";
          return (
            <CompactHourTile key={label} $isDarkMode={isDarkMode} style={{ "--tint": tint }}>
              <span className="badge" aria-hidden="true">{icon}</span>
              <span className="label">{label}</span>
              <span className="value">{value}</span>
              {sub && <span className="label">{sub}</span>}
            </CompactHourTile>
          );
        })}
      </CompactHourStats>
    );
    // Плитки години — одним списком: і для карток, і для вибору «Показники» (телефон)
    const buildHourStats = (item) => {
      const windDeg = item.wind_direction_10m || 0;
      const windText = getWindDirectionText(windDeg);
      return [
        { icon: <AnimWind><BiWind style={{ color: "#00eeff" }} /></AnimWind>, label: i18n.t("newsWeather.Weather.viter"), value: fmt.wind(item.windNum ?? item.wind_speed ?? item.windSpeed ?? 0),
          // Складений напрям («Північно-східний») у вузьку плитку не влазить — тоді скорочено «Пн-Сх»
          sub: compact || windText.includes("-") || windText.length > 10 ? getWindDirectionShort(windDeg) : windText },
        { icon: <AnimWind><BiWind style={{ color: "#ff9900" }} /></AnimWind>, label: i18n.t("newsWeather.Weather.poryvy"), value: item.wind_gusts_10m ? fmt.wind(item.wind_gusts_10m) : "—" },
        // Градус вітру — точніше за назву напрямку (напрям лишається в плитці «Вітер»)
        ...(item.wind_direction_10m != null ? [{ icon: <BsCompass style={{ color: "#be90d4" }} />, label: i18n.t("newsWeather.Weather.hradusVitru"), value: `${Math.round(windDeg)}°` }] : []),
        { icon: <FaDroplet style={{ color: "#4da6ff" }} />, label: i18n.t("newsWeather.Weather.volohist"), value: formatPercent(item.relative_humidity_2m ?? item.humidity) },
        { icon: <GiGrassMushroom style={{ color: "#00ffcc" }} />, label: i18n.t("newsWeather.Weather.tochkaRosy"), value: item.dew_point_2m != null ? formatTemp(item.dew_point_2m) : "—" },
        { icon: <FaCloudRain style={{ color: "#3399ff" }} />, label: i18n.t("newsWeather.Weather.opady"), value: fmt.precip(item.precipitation ?? 0) },
        { icon: <FaSnowflake style={{ color: "#80d4ff" }} />, label: i18n.t("newsWeather.Weather.snihovyiPokryv"), value: fmt.snow((item.snow_depth ?? 0) * 100) },
        ...(compact ? [] : [{ icon: <GiIceCube style={{ color: "#00cdff" }} />, label: i18n.t("newsWeather.Weather.grunt"), value: item.soil_temperature_0cm != null ? formatTemp(item.soil_temperature_0cm) : "—" }]),
        { icon: <PiThermometerFill style={{ color: "#ff9d3b" }} />, label: i18n.t("newsWeather.Weather.riven0C"), value: item.freezing_level_height != null ? fmt.height(item.freezing_level_height) : "—" },
        ...(compact ? [] : [{ icon: <GiWaterRecycling style={{ color: "#00eeff" }} />, label: i18n.t("newsWeather.Weather.vyparovuvannia"), value: item.evapotranspiration !== undefined ? fmt.precip(item.evapotranspiration, 2) : "—" }]),
        { icon: <MdOutlineSpeed style={{ color: "#ffb36c" }} />, label: i18n.t("newsWeather.Weather.tysk"), value: fmt.pressure(item.pressure_msl ?? item.pressure ?? card.current?.pressure) },
        // Хмарність окремою плиткою не показуємо — вона в рядку опису (і на ПК, і на телефоні)
      ];
    };
    // Сховані у «Показниках» плитки не показуємо (телефон, планшет, ПК; на скріншоті — усі)
    const filterBlockStats = (list) => (isCapturing ? list : list.filter((st) => !blocksHidden.includes(st.label)));
    const blockItems = rowsPicker ? buildHourStats(visibleHourly[0]).map((st) => ({ key: st.label, title: st.label, icon: st.icon })) : [];
    const toggleBlockStat = (key) =>
      setBlocksHidden((h) => {
        if (h.includes(key)) return h.filter((k) => k !== key);
        // Щонайменше 2 плитки лишаються
        if (blockItems.filter((it) => !h.includes(it.key)).length <= 2) return h;
        return [...h, key];
      });
    const blocksPicker = rowsPicker && (
      <MetricPicker
        open={rowsPickerOpen}
        dark={isDarkMode}
        count={i18n.t("newsWeather.Weather.pokaznykyZ", { shown: blockItems.filter((it) => !blocksHidden.includes(it.key)).length, total: blockItems.length })}
        items={blockItems}
        isOn={(key) => !blocksHidden.includes(key)}
        onToggle={toggleBlockStat}
        onApplyAll={() => applyPickToAll(BLOCKS_PICK_KEY, JSON.stringify(blocksHidden))}
      />
    );
    const renderHourCard = (item, idx) => {
            const isPolarNight = card.current?.isPolarNight || item.isPolarNight;
            const isPolarDay = card.current?.isPolarDay || item.isPolarDay;

            return (
              <div
                key={idx}
                style={{
                  // Висота — за власним вмістом, а не за найвищою карткою ряду (без порожнечі знизу)
                  alignSelf: compact ? undefined : "flex-start",
                  // По 2 години на «сторінку»: картка рівно пів ширини ряду (ряд = ширина вкладки).
                  // Без max(200px…) і min-content у ряду — інакше картка роздувалась ширше за екран
                  flex: compact ? undefined : `0 0 calc((100% - ${blocksGap * (HOURLY_PER_PAGE_PHONE - 1)}px) / ${HOURLY_PER_PAGE_PHONE})`,
                  minWidth: 0,
                  scrollSnapAlign: !compact && idx % HOURLY_PER_PAGE_PHONE === 0 ? "start" : undefined,
                  boxSizing: "border-box",
                  background: isDarkMode ? "rgba(20, 20, 30, 0.92)" : "rgba(255, 255, 255, 0.95)",
                  backdropFilter: "blur(8px)",
                  border: isDarkMode ? "1px solid rgba(0, 238, 255, 0.3)" : "1px solid rgba(0, 140, 255, 0.3)",
                  borderRadius: "10px",
                  padding: compact ? "6px" : "7px",
                  display: "flex",
                  flexDirection: "column",
                  gap: compact ? "2px" : "6px",
                  color: isDarkMode ? "#fff" : "#1a1a1a",
                  boxShadow: "0 4px 14px rgba(0,0,0,0.2)",
                  fontSize: "11px",
                }}
              >
                {compact ? (
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: "2px 8px", textAlign: "center" }}>
                    <strong style={{ fontSize: "12px", padding: "2px 10px", borderRadius: "999px", background: "rgba(0, 190, 255, 0.18)", border: "1px solid rgba(0, 190, 255, 0.45)" }}>{formatTime(item.time || item.label || `${idx}:00`)}</strong>
                    <span style={{ fontSize: "24px", display: "inline-flex" }}><WeatherIcon isDarkMode={isDarkMode} item={item} /></span>
                    <strong style={{ fontSize: "20px", lineHeight: 1, color: "#ff9d3b" }}>{formatTemp(item.tempNum ?? item.temp)}</strong>
                    {item.feels_like && (
                      <span style={{ fontSize: "10px", opacity: 0.8 }}>
                        {i18n.t("newsWeather.Weather.vidchuvaietsia")} {formatTemp(item.feels_like)}
                      </span>
                    )}
                    <span style={{ flexBasis: "100%", fontSize: "11px", fontWeight: 600, opacity: 0.9 }}>
                      {item.description || getWeatherDescription(item.weather_code) || stripEmoji(item.iconPlaceholder) || i18n.t("newsWeather.Weather.pohoda")}
                      {` · ${i18n.t("newsWeather.Weather.khmary")}: ${formatPercent(item.cloud_cover ?? card.current?.cloud_cover)}`}
                      {isPolarNight && ` · ${i18n.t("newsWeather.Weather.poliarnaNich")}`}
                      {isPolarDay && ` · ${i18n.t("newsWeather.Weather.poliarnyiDen")}`}
                    </span>
                  </div>
                ) : (
                  (() => {
                    const descr = item.description || getWeatherDescription(item.weather_code) || stripEmoji(item.iconPlaceholder) || i18n.t("newsWeather.Weather.pohoda");
                    // Півплитка з кольоровою рамкою — як «День / Ніч» у блоках днів
                    const half = (color) => ({
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      minWidth: 0,
                      padding: "5px 8px",
                      borderRadius: "8px",
                      background: `${color}1f`,
                      border: `1px solid ${color}55`,
                    });
                    return (
                      <>
                        {/* Телефон: ліворуч велика година, праворуч значок і опис погоди в один рядок */}
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "0 2px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "16px", fontWeight: 800, whiteSpace: "nowrap" }}>
                            <FaClock style={{ flexShrink: 0, fontSize: "17px" }} /> {formatTime(item.time || item.label || `${idx}:00`)}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0 }}>
                            <span style={{ fontSize: "28px", flexShrink: 0, lineHeight: 1 }}><WeatherIcon isDarkMode={isDarkMode} item={item} /></span>
                            <span title={descr} style={{ fontSize: "13px", fontWeight: 700, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {descr}
                            </span>
                          </div>
                        </div>

                        {/* Температура (з «відчувається») і хмари — дві однакові половинки */}
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "6px" }}>
                          <div style={half("#ff9d3b")} title={i18n.t("newsWeather.Weather.temperatura4")}>
                            <PiThermometerFill aria-hidden="true" style={{ flexShrink: 0, fontSize: "22px", color: "#ff9d3b" }} />
                            <div style={{ minWidth: 0, lineHeight: 1.15 }}>
                              {!isPolarNight && (
                                <div style={{ fontSize: "20px", fontWeight: 800, color: "#ff9d3b", whiteSpace: "nowrap" }}>
                                  {/* Слово лише для екранних читалок (візуально приховане) */}
                                  <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>
                                    {i18n.t("newsWeather.Weather.temperatura4")}{" "}
                                  </span>
                                  {formatTemp(item.tempNum ?? item.temp)}
                                </div>
                              )}
                              {item.feels_like && (
                                <div style={{ fontSize: "10px", fontWeight: 600, opacity: 0.8 }}>
                                  {i18n.t("newsWeather.Weather.vidchuvaietsia")} {formatTemp(item.feels_like)}
                                </div>
                              )}
                              {isPolarNight && (
                                <div style={{ fontSize: "10px", color: "#4da6ff", fontWeight: "bold", display: "flex", alignItems: "center", gap: "4px" }}>
                                  <BsMoonStarsFill /> {i18n.t("newsWeather.Weather.poliarnaNich")}
                                </div>
                              )}
                              {isPolarDay && (
                                <div style={{ fontSize: "10px", color: "#ffd700", fontWeight: "bold", display: "flex", alignItems: "center", gap: "4px" }}>
                                  <FaSun /> {i18n.t("newsWeather.Weather.poliarnyiDen")}
                                </div>
                              )}
                            </div>
                          </div>
                          <div style={half("#9fb3c8")}>
                            <FaCloud aria-hidden="true" style={{ flexShrink: 0, fontSize: "22px", color: "#9fb3c8", filter: isDarkMode ? "none" : ICON_HALO_FILTER }} />
                            <div style={{ minWidth: 0, lineHeight: 1.15 }}>
                              <div style={{ fontSize: "11px", fontWeight: 700, opacity: 0.85 }}>{i18n.t("newsWeather.Weather.khmary")}</div>
                              <div style={{ fontSize: "20px", fontWeight: 800, whiteSpace: "nowrap" }}>{formatPercent(item.cloud_cover ?? card.current?.cloud_cover)}</div>
                            </div>
                          </div>
                        </div>
                      </>
                    );
                  })()
                )}

                {compact
                  ? renderCompactStats(filterBlockStats(buildHourStats(item)))
                  : renderBlockStats(filterBlockStats(buildHourStats(item)), { three: true })}
              </div>
            );
    };
    // ПК: ряд складається зі сторінок 2×2
    const pages = Array.from({ length: hourlyBlocksPages }, (_, p) => p);

    return (
      <>
      {blocksPicker}
      <div
        ref={hourlyBlocksScrollRef}
        onScroll={handleHourlyBlocksScroll}
        style={{
          width: "100%",
          overflowX: "auto",
          // Планшет і комп'ютер: ряд займає решту висоти вкладки — горизонтальний скролбар завжди видно
          ...(hourlyBlocksFitArea && { flex: "1 1 auto", minHeight: 0, overflowY: "auto" }),
          // Ряд притягується до пари годин і при прокрутці мишею/пальцем
          scrollSnapType: "x mandatory",
        }}
      >
        <div style={{ display: "flex", gap: `${blocksGap}px`, paddingBottom: "2px" }}>
          {compact
            ? pages.map((p) => (
                <div
                  key={p}
                  style={{
                    flex: "0 0 100%",
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    alignContent: "start",
                    gap: "6px",
                    scrollSnapAlign: "start",
                  }}
                >
                  {visibleHourly
                    .slice(p * hourlyPerPage, (p + 1) * hourlyPerPage)
                    .map((item, i) => renderHourCard(item, p * hourlyPerPage + i))}
                </div>
              ))
            : visibleHourly.map(renderHourCard)}
        </div>
      </div>
      </>
    );
  };

  /* ---------- Режим «Рядки» (як на метеосайтах) ---------- */
  const rowsNum = (v) => {
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : null;
  };
  const rowsTemp = (c) => {
    const v = convertTemp(c, fmt.units.temp);
    return v === null ? "—" : `${Math.round(v)}°`;
  };
  const rowsWind = (ms) => {
    const v = convertWind(ms, fmt.units.wind);
    return v === null ? "—" : String(Math.round(v));
  };
  const rowsPrecip = (mm) => {
    const v = convertPrecip(mm, fmt.units.precip);
    if (v === null) return "—";
    if (v === 0) return "0";
    return fmt.units.precip === "in" ? v.toFixed(2) : String(Math.round(v * 10) / 10);
  };
  const rowsPressure = (hpa) => {
    const v = convertPressure(hpa, fmt.units.pressure);
    if (v === null) return "—";
    const d = fmt.units.pressure === "inhg" ? 2 : fmt.units.pressure === "kpa" ? 1 : 0;
    return v.toFixed(d);
  };
  const rowsPercent = (v) => (rowsNum(v) === null ? "—" : `${Math.round(rowsNum(v))}`);
  const windDirCell = (deg) =>
    deg == null
      ? { deg: null, label: "" }
      : // Стрілка показує, КУДИ дме вітер (напрям «звідки» + 180°)
        { deg: (Number(deg) + 180) % 360, label: getWindDirectionShort(deg), title: `${getWindDirectionText(deg)} (${Math.round(deg)}°)` };
  // «Рядки» вписуються у висоту вкладки скрізь (і на телефоні) — шапка годин лишається липкою
  const rowsFit = (mode) => mode === "rows" && !isCapturing;
  // Шапку картки згортаємо лише на телефоні (на скріншоті — завжди повна)
  const headerCompact = headerCollapsed && isNarrowScreen && !isCapturing;
  // «Показники» — на всіх екранах; телефонний вертикальний список — лише на вузькому
  const rowsPicker = !isCapturing;
  const rowsCompact = isNarrowScreen && !isCapturing;
  // На ПК свій вибір: на телефоні частину ховає вузький екран, і це не повинно ховати їх на ПК
  const rowsPickerKey = (base) => (isNarrowScreen ? base : `${base}.wide`);
  // Плитки «Зараз» на телефоні: коротка назва («Вітер:» замість «Швидкість вітру:»).
  // Двокрапку беремо з довгого перекладу — у fr « :», у ja/zh «：»
  const nowLabel = (longKey, shortKey) => {
    const long = i18n.t(`newsWeather.Weather.${longKey}`);
    if (!isNarrowScreen) return long;
    const colon = String(long).match(/\s?[:：]$/)?.[0] ?? ":";
    return `${i18n.t(`newsWeather.Weather.${shortKey}`)}${colon}`;
  };
  // Кнопка «Показники» — поруч із перемикачами вигляду, щоб не з'їдати окремий рядок
  const renderRowsPickerButton = () =>
    rowsPicker ? (
      <ViewToggleGroup $isDarkMode={isDarkMode}>
        <ViewToggleButton
          type="button"
          $active={rowsPickerOpen}
          $isDarkMode={isDarkMode}
          aria-pressed={rowsPickerOpen}
          aria-label={i18n.t("newsWeather.Weather.pokaznyky")}
          title={i18n.t("newsWeather.Weather.pokaznyky")}
          onClick={(e) => {
            const opening = !rowsPickerOpen;
            setRowsPickerOpen((o) => !o);
            // Список відкривається над картками; якщо вкладку прокручено вниз, він опинявся
            // за липкою панеллю кнопок і здавалось, що нічого не сталося — показуємо його
            if (opening) {
              const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
              e.currentTarget.closest("[data-tab-scroll]")?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
            }
          }}
        >
          <span className="ico"><BiSlider size={18} /></span>
          <small>{i18n.t("newsWeather.Weather.pokaznyky")}</small>
        </ViewToggleButton>
      </ViewToggleGroup>
    ) : null;
  // Телефон: власна висота, щоб липка шапка працювала всередині прокрутки
  const ROWS_PHONE_MAX_HEIGHT = isCapturing ? undefined : "70vh";

  // Шапка погодинного графіка. На ПК у звичайному вигляді — в одному ряду з вибором дня
  // й «Графіки / Блоки / Рядки»; на весь екран, на скріншоті й на телефоні — над графіком
  const hourlyHeaderInline =
    !isNarrowScreen && !isCapturing && effectiveHourlyViewMode === "charts" && fullscreenChart !== "hourly";
  const hourlyLegendItems = [
    { key: "day", label: i18n.t("newsWeather.Weather.temperatura"), color: "#ffb36c", icon: <BsThermometerSun />, gradient: true },
    { key: "wind", label: rightMeta.label, color: rightMeta.color, icon: rightMeta.icon },
  ];
  const renderHourlyChartHeader = () =>
    renderChartHeader("hourly", hourlyChartPanelRef, hourlyLegendItems);

  // ПК (шапка в 1 ряд) — графік вищий, щоб не лишалось порожнечі знизу;
  // планшет (2 ряди) — нижчий, щоб номери карток не накривали шкалу кольорів
  const hourlyChartHeight = !hourlyHeaderInline ? defaultChartHeight : hourlyHeadTall ? "214px" : "299px"; // решту місця займає рядок зі святом

  const renderHourlyRows = () => {
    const list = visibleHourly;
    if (!list || list.length === 0) {
      return (
        <div style={{ padding: "20px", textAlign: "center", color: isDarkMode ? "#aaa" : "#666" }}>
          {i18n.t("newsWeather.Weather.nemaieDanykhHodynnohoProhnozu")}
        </div>
      );
    }
    // Поточна година в часовому поясі міста — підсвічується в шапці
    const offset = Number.isFinite(card.utcOffsetSeconds) ? card.utcOffsetSeconds : -new Date().getTimezoneOffset() * 60;
    const nowKey = new Date(Date.now() + offset * 1000).toISOString().slice(0, 13);
    const dark = isDarkMode;
    const columns = list.map((h, i) => ({
      key: h.fullTime || i,
      top: formatTime(h.time || h.label || `${i}:00`),
      icon: <WeatherIcon isDarkMode={isDarkMode} item={h} />,
      // Стан погоди — у розгорнутому рядку списку (телефон)
      desc: h.description || getWeatherDescription(h.weather_code) || stripEmoji(h.iconPlaceholder),
      current: typeof h.fullTime === "string" && h.fullTime.slice(0, 13) === nowKey,
    }));
    const rows = [
      {
        key: "temp", title: i18n.t("newsWeather.Weather.temperatura"), icon: <PiThermometerFill style={{ color: "#ff9d3b" }} />, unit: tempLabel(fmt.units.temp), variant: "plain",
        cells: list.map((h) => { const c = rowsNum(h.tempNum ?? h.temp); return { text: rowsTemp(c), fg: tempColor(c, dark) }; }),
      },
      {
        key: "feels", title: i18n.t("newsWeather.Weather.vidchuvaietsia2"), icon: <PiPersonSimpleFill style={{ color: "#ff6fa8" }} />, unit: tempLabel(fmt.units.temp), variant: "plain",
        cells: list.map((h) => { const c = rowsNum(h.feels_like); return { text: rowsTemp(c), fg: tempColor(c, dark) }; }),
      },
      {
        key: "chance", title: i18n.t("newsWeather.Weather.imovirnistOpadiv2"), icon: <FaDroplet style={{ color: "#4da6ff" }} />, unit: "%", variant: "plain",
        cells: list.map((h) => ({ text: rowsPercent(h.precipitation_probability), fg: chanceColor(h.precipitation_probability, dark) })),
      },
      {
        key: "precip", title: i18n.t("newsWeather.Weather.opady"), icon: <FaCloudRain style={{ color: "#3399ff" }} />, unit: precipLabel(fmt.units.precip), variant: "skew",
        cells: list.map((h) => ({ text: rowsPrecip(h.precipitation ?? 0), ...precipCellStyle(h.precipitation, dark) })),
      },
      {
        key: "wind", title: i18n.t("newsWeather.Weather.viter"), icon: <BiWind style={{ color: "#00c8e6" }} />, unit: windLabel(fmt.units.wind), variant: "skew",
        cells: list.map((h) => { const ms = rowsNum(h.windNum ?? h.wind_speed); return { text: rowsWind(ms), ...windCellStyle(ms, dark) }; }),
      },
      {
        key: "gusts", title: i18n.t("newsWeather.Weather.poryvyVitru"), icon: <BiWind style={{ color: "#ff9900" }} />, unit: windLabel(fmt.units.wind), variant: "skew",
        cells: list.map((h) => { const ms = rowsNum(h.wind_gusts_10m ?? h.wind_gusts); return { text: rowsWind(ms), ...windCellStyle(ms, dark) }; }),
      },
      { key: "dir", title: i18n.t("newsWeather.Weather.napriamokVitru"), icon: <BsCompass style={{ color: "#be90d4" }} />, variant: "arrow", cells: list.map((h) => windDirCell(h.wind_direction_10m)) },
      { key: "deg", title: i18n.t("newsWeather.Weather.hradusVitru"), icon: <BsCompass style={{ color: "#d9b8ff" }} />, unit: "°", variant: "plain", cells: list.map((h) => ({ text: h.wind_direction_10m == null ? "—" : `${Math.round(h.wind_direction_10m)}°` })) },
      {
        key: "uv", title: i18n.t("newsWeather.Weather.ufIndeks"), icon: <FaSun style={{ color: "#ffd700" }} />, variant: "skew",
        cells: list.map((h) => { const v = rowsNum(h.uv_index); return { text: v === null ? "—" : String(Math.round(v)), ...uvCellStyle(v, dark) }; }),
      },
      { key: "hum", title: i18n.t("newsWeather.Weather.volohist"), icon: <FaDroplet style={{ color: "#00ccff" }} />, unit: "%", variant: "plain", cells: list.map((h) => ({ text: rowsPercent(h.relative_humidity_2m ?? h.humidity) })) },
      { key: "clouds", title: i18n.t("newsWeather.Weather.khmarnist"), icon: <FaCloud style={{ color: "#9fb3c8" }} />, unit: "%", variant: "plain", cells: list.map((h) => ({ text: rowsPercent(h.cloud_cover) })) },
      {
        key: "pressure", title: i18n.t("newsWeather.Weather.tysk"), icon: <MdOutlineSpeed style={{ color: "#ffb36c" }} />, unit: pressureLabel(fmt.units.pressure), variant: "plain",
        cells: list.map((h) => ({ text: rowsPressure(h.pressure_msl ?? h.pressure) })),
      },
    ];
    return (
      <WeatherRows
        columns={columns}
        rows={rows}
        isDarkMode={isDarkMode}
        fit={rowsFit(effectiveHourlyViewMode)}
        maxHeight={ROWS_PHONE_MAX_HEIGHT}
        ariaLabel={i18n.t("newsWeather.Weather.pohodynnyiProhnozRiadkamy")}
        compact={rowsCompact}
        withPicker={rowsPicker}
        cardId={card.id}
        pickerOpen={rowsPickerOpen}
        pickerKey={rowsPickerKey("hourly")}
        key={rowsPickerKey("hourly")}
      />
    );
  };

  const renderDailyRows = () => {
    const list = dailyList;
    if (!list || list.length === 0) {
      return (
        <div style={{ padding: "20px", textAlign: "center", color: isDarkMode ? "#aaa" : "#666" }}>
          {i18n.t("newsWeather.Weather.nemaieDanykh16Dennoho")}
        </div>
      );
    }
    const dark = isDarkMode;
    const columns = list.map((d, i) => {
      const dateType = getDateType(d.date, d.day, d.fullDate);
      const isWeekend = (d.fullDate ? isWeekendIso(d.fullDate) : /сб|нд/i.test(d.day || "")) || dateType.type === "weekend";
      return {
        key: d.fullDate || i,
        top: d.date,
        sub: d.day,
        icon: <WeatherIcon isDarkMode={isDarkMode} item={d} />,
        desc: d.description || getWeatherDescription(d.weather_code) || stripEmoji(d.iconPlaceholder),
        // Свята/події — їхній колір, вихідні — помаранчевий
        accent: dateType.color || (isWeekend ? "#ff9d3b" : undefined),
        past: isPastDay(d),
        current: d.fullDate === todayIso,
      };
    });
    const rows = [
      {
        key: "day", title: i18n.t("newsWeather.Weather.vden"), unit: tempLabel(fmt.units.temp), variant: "plain", icon: <FaSun style={{ color: "#ff9d3b" }} />,
        cells: list.map((d) => { const c = rowsNum(d.temp_day ?? d.temp); return { text: rowsTemp(c), fg: tempColor(c, dark) }; }),
      },
      {
        key: "night", title: i18n.t("newsWeather.Weather.vnochi"), unit: tempLabel(fmt.units.temp), variant: "plain", icon: <BsMoonStarsFill style={{ color: "#ff3399" }} />,
        cells: list.map((d) => { const c = rowsNum(d.temp_night ?? d.nightTemp); return { text: rowsTemp(c), fg: tempColor(c, dark) }; }),
      },
      {
        key: "chance", title: i18n.t("newsWeather.Weather.imovirnistOpadiv2"), icon: <FaDroplet style={{ color: "#4da6ff" }} />, unit: "%", variant: "plain",
        cells: list.map((d) => { const p = d.precipitation_probability_max ?? d.pop; return { text: rowsPercent(p), fg: chanceColor(p, dark) }; }),
      },
      {
        key: "precip", title: i18n.t("newsWeather.Weather.opady"), icon: <FaCloudRain style={{ color: "#3399ff" }} />, unit: precipLabel(fmt.units.precip), variant: "skew",
        cells: list.map((d) => { const mm = d.precipitation_sum ?? d.rain_sum ?? 0; return { text: rowsPrecip(mm), ...precipCellStyle(mm, dark) }; }),
      },
      {
        key: "snow", title: i18n.t("newsWeather.Weather.snih"), icon: <FaSnowflake style={{ color: "#80d4ff" }} />, unit: fmt.units.precip === "in" ? "in" : i18n.t("newsWeather.Weather.sm"), variant: "plain",
        cells: list.map((d) => {
          const v = convertSnow(d.snowfall_sum, fmt.units.precip);
          return { text: v === null ? "—" : v === 0 ? "0" : String(Math.round(v * 10) / 10), fg: v > 0 ? (dark ? "#9fdcff" : "#1f78b4") : undefined };
        }),
      },
      {
        key: "wind", title: i18n.t("newsWeather.Weather.viterMaks"), icon: <BiWind style={{ color: "#00c8e6" }} />, unit: windLabel(fmt.units.wind), variant: "skew",
        cells: list.map((d) => { const ms = rowsNum(d.wind_speed); return { text: rowsWind(ms), ...windCellStyle(ms, dark) }; }),
      },
      {
        key: "gusts", title: i18n.t("newsWeather.Weather.poryvyVitru"), icon: <BiWind style={{ color: "#ff9900" }} />, unit: windLabel(fmt.units.wind), variant: "skew",
        cells: list.map((d) => { const ms = rowsNum(d.wind_gusts_max); return { text: rowsWind(ms), ...windCellStyle(ms, dark) }; }),
      },
      { key: "dir", title: i18n.t("newsWeather.Weather.napriamokVitru"), icon: <BsCompass style={{ color: "#be90d4" }} />, variant: "arrow", cells: list.map((d) => windDirCell(d.wind_direction_10m)) },
      { key: "deg", title: i18n.t("newsWeather.Weather.hradusVitru"), icon: <BsCompass style={{ color: "#d9b8ff" }} />, unit: "°", variant: "plain", cells: list.map((d) => ({ text: d.wind_direction_10m == null ? "—" : `${Math.round(d.wind_direction_10m)}°` })) },
      {
        key: "uv", title: i18n.t("newsWeather.Weather.ufIndeks"), icon: <FaSun style={{ color: "#ffd700" }} />, variant: "skew",
        cells: list.map((d) => { const v = rowsNum(d.uv_index); return { text: v === null ? "—" : String(Math.round(v)), ...uvCellStyle(v, dark) }; }),
      },
      { key: "clouds", title: i18n.t("newsWeather.Weather.khmarnist"), icon: <FaCloud style={{ color: "#9fb3c8" }} />, unit: "%", variant: "plain", cells: list.map((d) => ({ text: rowsPercent(d.cloud_cover_mean) })) },
      // Пости цих днів: по рядку на піст, у клітинці — котрий це день
      ...fastLanes(list).map((lane) => ({
        key: `fast-${lane.key}`, title: lane.title, icon: <FaSeedling style={{ color: lane.color }} />, variant: "plain",
        cells: lane.days.map((m) => ({ text: m ? String(m.dayNo) : "—", fg: m ? lane.color : undefined })),
      })),
    ];
    return (
      <WeatherRows
        columns={columns}
        rows={rows}
        isDarkMode={isDarkMode}
        fit={rowsFit(effectiveDailyViewMode)}
        maxHeight={ROWS_PHONE_MAX_HEIGHT}
        ariaLabel={i18n.t("newsWeather.Weather.prohnozNa16Dniv")}
        compact={rowsCompact}
        withPicker={rowsPicker}
        cardId={card.id}
        pickerOpen={rowsPickerOpen}
        pickerKey={rowsPickerKey("daily")}
        key={rowsPickerKey("daily")}
      />
    );
  };

  // Блоки 16 днів і годин на планшеті/комп'ютері вписуються у висоту вкладки (див. renderDailyBlocks)
  const dailyBlocksFitArea = !isNarrowScreen && effectiveDailyViewMode === "blocks" && !isCapturing;
  const hourlyBlocksFitArea = !isNarrowScreen && effectiveHourlyViewMode === "blocks" && !isCapturing;

  // Панель гортання блоків (16 днів і години): ‹ [підпис-список ▾] ›.
  // Підпис поточної пари — він же список: натиск відкриває всі пари, вибір — перехід до неї.
  // Невидимий нативний select поверх підпису (зручний і на телефоні)
  const renderBlocksPager = ({ page, pages, onGo, current, options, prevButton, what, stacked, onDark }) => (
    <DailyPager $isDarkMode={isDarkMode} $stacked={stacked} $onDark={onDark}>
      {prevButton || (
        <button type="button" onClick={() => onGo(page - 1)} disabled={page === 0} aria-label={i18n.t("newsWeather.Weather.poperedni", { what: what })}>
          <BiChevronLeft />
        </button>
      )}
      <label className="jump" title={i18n.t("newsWeather.Weather.pereityDo", { what: what })}>
        <span aria-live="polite">
          {current}
          <small>
            <span className="pager-dot"> · </span>
            {page + 1} {i18n.t("newsWeather.Weather.z")} {pages}
          </small>
        </span>
        <BiChevronDown aria-hidden="true" />
        <select value={page} onChange={(e) => onGo(Number(e.target.value))} aria-label={i18n.t("newsWeather.Weather.pereityDo", { what: what })}>
          {options.map((text, p) => (
            <option key={p} value={p}>{text}</option>
          ))}
        </select>
      </label>
      <button type="button" onClick={() => onGo(page + 1)} disabled={page >= pages - 1} aria-label={i18n.t("newsWeather.Weather.nastupni", { what: what })}>
        <BiChevronRight />
      </button>
    </DailyPager>
  );

  // Підписи пар для списку: [a, b] → «a – b»
  const pairLabels = (list, perPage, fmt) =>
    Array.from({ length: Math.max(1, Math.ceil(list.length / perPage)) }, (_, p) => {
      const a = list[p * perPage];
      const b = list[Math.min((p + 1) * perPage, list.length) - 1];
      return `${fmt(a)}${b && b !== a ? ` – ${fmt(b)}` : ""}`;
    });

  // Найближчі дні підписані словами («Сьогодні», «Завтра»…), а не датою. «Сьогодні» — за
  // місцевим часом міста картки, бо дні прогнозу теж у його часі
  const cityTodayMs = Date.parse(`${localNowKey(card.utcOffsetSeconds).slice(0, 10)}T00:00:00Z`);
  const RELATIVE_DAY_KEYS = {
    "-1": "newsWeather.Weather.vchora",
    0: "hero.danger.today",
    1: "hero.danger.tomorrow",
    2: "hero.danger.dayAfter",
  };
  const relativeDayLabel = (fullDate) => {
    if (!fullDate) return null;
    const diff = Math.round((Date.parse(`${fullDate}T00:00:00Z`) - cityTodayMs) / 86400000);
    const key = RELATIVE_DAY_KEYS[diff];
    return key ? i18n.t(key) : null;
  };

  // Гортання «по 2 дні» — стоїть в одному рядку з перемикачами вигляду (компактніше по висоті)
  const renderDailyPager = () => {
    const list = dailyList;
    if (!dailyBlocksPaging || !list || list.length === 0) return null;
    // Усі дні лишаються в ряду (скролбар не зникає), картка — пів ширини,
    // а сторінка — це позиція прокрутки. Підпис — дати поточної пари
    const fmtDay = (x) => `${x.date} ${x.day || ""}`.trim();
    // Телефон (по 1 дню): найближчі дні словом — «Сьогодні, 22.12 вт», далі просто дата
    const single = dailyBlocksPaging === 1;
    const options = single
      ? list.map((x) => {
          const rel = relativeDayLabel(x.fullDate);
          return rel ? `${rel}, ${fmtDay(x)}` : fmtDay(x);
        })
      : pairLabels(list, dailyBlocksPaging, fmtDay).map((text, p) =>
          isPastDay(list[p * dailyBlocksPaging]) ? i18n.t("newsWeather.Weather.uchora", { text: text }) : text
        );
    const start = safeDailyBlocksPage * dailyBlocksPaging;
    const first = list[start];
    const last = list[Math.min(start + dailyBlocksPaging, list.length) - 1];
    const firstRel = single ? relativeDayLabel(first?.fullDate) : null;
    return renderBlocksPager({
      page: safeDailyBlocksPage,
      pages: dailyBlocksPages,
      onGo: goToDailyBlocksPage,
      current: single
        ? firstRel ? `${firstRel}, ${first?.date}` : fmtDay(first || {})
        : `${first?.date}${last && last !== first ? ` – ${last.date}` : ""}`,
      options,
      what: i18n.t("newsWeather.Weather.dni2"),
      stacked: true,
      onDark: isNarrowScreen && !isCapturing,
      // На першій сторінці «назад» веде до вчорашнього дня (якщо він є й ще схований)
      prevButton:
        safeDailyBlocksPage === 0 && hasPastDay && !showPastDay ? (
          <button type="button" className="wide" onClick={() => setShowPastDay(true)} aria-label={i18n.t("newsWeather.Weather.pokazatyVchorashniiDen")}>
            <BiChevronLeft /> {i18n.t("newsWeather.Weather.vchora")}
          </button>
        ) : null,
    });
  };

  // Гортання годин «по 2» — як у блоках 16 днів, для орієнтації в добі
  const renderHourlyPager = () => {
    const list = visibleHourly;
    if (!list || list.length === 0) return null;
    const fmtHour = (x) => formatTime(x?.time || x?.label || "");
    const start = safeHourlyBlocksPage * hourlyPerPage;
    const first = list[start];
    const last = list[Math.min(start + hourlyPerPage, list.length) - 1];
    return renderBlocksPager({
      page: safeHourlyBlocksPage,
      pages: hourlyBlocksPages,
      onGo: goToHourlyBlocksPage,
      current: `${fmtHour(first)}${last && last !== first ? ` – ${fmtHour(last)}` : ""}`,
      options: pairLabels(list, hourlyPerPage, fmtHour),
      what: i18n.t("newsWeather.Weather.hodyny"),
    });
  };

  const renderDailyBlocks = () => {
    const list = dailyList;
    if (!list || list.length === 0) {
      return (
        <div style={{ padding: "20px", textAlign: "center", color: isDarkMode ? "#aaa" : "#666" }}>
          {i18n.t("newsWeather.Weather.nemaieDanykh16Dennoho")}
        </div>
      );
    }

    // Плитки дня — одним списком: і для картки, і для вибору «Показники»
    const buildDayStats = (d, idx) => {
      const windDeg = d.wind_direction_10m || 0;
      const windText = getWindDirectionText(windDeg);
      const { twilight } = dailyAstro[idx] || {};
      const rainChance = Number(d.precipitation_probability_max ?? d.pop);
      return [
        {
          icon: <AnimWind><BiWind style={{ color: "#00eeff" }} /></AnimWind>,
          label: i18n.t("newsWeather.Weather.viter"),
          value: fmt.wind(d.wind_speed ?? 0),
          // Напрям — скорочено (Пд-Сх), повна назва в підказці
          sub: (
            <span title={d.wind_direction_10m != null ? windText : undefined}>
              {d.wind_direction_10m != null && getWindDirectionShort(windDeg)}
              {d.wind_gusts_max != null && (
                <span style={{ display: "block", color: "#ff9900", fontWeight: 600, opacity: 1, whiteSpace: "nowrap" }}>{i18n.t("newsWeather.Weather.por")} {fmt.wind(d.wind_gusts_max)}</span>
              )}
            </span>
          ),
        },
        // Градус вітру — точніше за назву напрямку (напрям лишається в плитці «Вітер»)
        ...(d.wind_direction_10m != null ? [{ icon: <BsCompass style={{ color: "#be90d4" }} />, label: i18n.t("newsWeather.Weather.hradusVitru"), value: `${Math.round(windDeg)}°` }] : []),
        { icon: <AnimSpin><FaSun style={{ color: "#ffd700" }} /></AnimSpin>, label: i18n.t("newsWeather.Weather.ufIndeks"), value: d.uv_index ?? "—" },
        {
          // Чим вища ймовірність опадів, тим насиченіша крапля
          icon: <FaDroplet style={{ color: "#4da6ff", opacity: isNaN(rainChance) ? 0.4 : 0.2 + 0.8 * Math.min(rainChance, 100) / 100 }} />,
          label: i18n.t("newsWeather.Weather.imovirnistOpadiv2"),
          value: formatPercent(d.precipitation_probability_max ?? d.pop),
        },
        { icon: <FaCloudRain style={{ color: "#3399ff" }} />, label: i18n.t("newsWeather.Weather.doshch"), value: fmt.precip(d.rain_sum ?? d.rain ?? 0) },
        { icon: <FaSnowflake style={{ color: "#80d4ff" }} />, label: i18n.t("newsWeather.Weather.snih"), value: d.snowfall_sum != null ? fmt.snow(d.snowfall_sum) : "—" },
        { icon: <FaCloud style={{ color: "#c3cfdc" }} />, label: i18n.t("newsWeather.Weather.khmarnist"), value: formatPercent(d.cloud_cover_mean) },
        {
          // Найгірша видимість за день; менше 1 км або код «туман» — це туман
          icon: (
            <span style={{ display: "inline-flex", color: isFoggy(d.visibility_min, d.weather_code) ? "#ff9900" : "#9fb3c8" }}>
              <VisibilityFog />
            </span>
          ),
          id: i18n.t("newsWeather.Weather.vydymist"),
          label: isFoggy(d.visibility_min, d.weather_code) ? i18n.t("newsWeather.Weather.tumanVydymist") : i18n.t("newsWeather.Weather.vydymist"),
          value: d.visibility_min != null ? fmt.visibility(d.visibility_min / 1000) : "—",
        },
        { icon: <GiWaterRecycling style={{ color: "#00eeff" }} />, label: i18n.t("newsWeather.Weather.vyparovuvannia"), value: d.evapotranspiration !== undefined ? fmt.precip(d.evapotranspiration, 2) : "—" },
        { icon: <BsBuildings style={{ color: "#ffb36c" }} />, label: i18n.t("newsWeather.Weather.tsyvilniSutinky"), value: twilight ? `${twilight.civilDawn}–${twilight.civilDusk}` : "—" },
        { icon: <AnimCompass><BsCompass style={{ color: "#be90d4" }} /></AnimCompass>, label: i18n.t("newsWeather.Weather.navihatsiiniSutinky"), value: twilight ? `${twilight.nauticalDawn}–${twilight.nauticalDusk}` : "—" },
        { icon: <AnimTwinkle><BsStars style={{ color: "#a855f7" }} /></AnimTwinkle>, label: i18n.t("newsWeather.Weather.astronomichniSutinky"), value: twilight ? `${twilight.astroDawn}–${twilight.astroDusk}` : "—" },
      ];
    };
    // Ключ плитки — її назва; у видимості назва міняється на «Туман» — ключ лишається «Видимість»
    const dayStatKey = (st) => st.id || st.label;
    // Сховані в «Показниках» плитки не показуємо (на скріншоті — усі)
    const filterDayStats = (stats) => (isCapturing ? stats : stats.filter((st) => !dailyBlocksHidden.includes(dayStatKey(st))));
    const dayStatItems = rowsPicker
      ? buildDayStats(list[0], 0).map((st) => ({ key: dayStatKey(st), title: dayStatKey(st), icon: st.icon }))
      : [];
    const toggleDayStat = (key) =>
      setDailyBlocksHidden((h) => {
        if (h.includes(key)) return h.filter((k) => k !== key);
        // Щонайменше 2 плитки лишаються
        if (dayStatItems.filter((it) => !h.includes(it.key)).length <= 2) return h;
        return [...h, key];
      });
    const dayStatsPicker = rowsPicker && (
      <MetricPicker
        open={rowsPickerOpen}
        dark={isDarkMode}
        count={i18n.t("newsWeather.Weather.pokaznykyZ", { shown: dayStatItems.filter((it) => !dailyBlocksHidden.includes(it.key)).length, total: dayStatItems.length })}
        items={dayStatItems}
        isOn={(key) => !dailyBlocksHidden.includes(key)}
        onToggle={toggleDayStat}
        onApplyAll={() => applyPickToAll(DAILY_BLOCKS_PICK_KEY, JSON.stringify(dailyBlocksHidden))}
      />
    );

    // Планшет і комп'ютер: ряд блоків займає рівно решту висоти вкладки й прокручується
    // всередині — горизонтальний скролбар завжди внизу видимої частини
    const fit = dailyBlocksFitArea ? { flex: "1 1 auto", minHeight: 0, display: "flex", flexDirection: "column" } : null;
    return (
      <div style={{ width: "100%", ...fit }}>
      {dayStatsPicker}
      <div
        ref={dailyBlocksScrollRef}
        onScroll={dailyBlocksPaging ? handleDailyBlocksScroll : undefined}
        style={{
          width: "100%",
          overflowX: "auto",
          ...(fit && { flex: "1 1 auto", minHeight: 0, overflowY: "auto" }),
          // «По 2 дні»: ряд притягується до пари днів і при прокрутці мишею/пальцем
          scrollSnapType: dailyBlocksPaging ? "x mandatory" : undefined,
        }}
      >
        <div style={{ display: "flex", gap: `${blocksGap}px`, paddingBottom: "2px" }}>
          {list.map((d, idx) => {
            const dateType = getDateType(d.date, d.day, d.fullDate);
            const isPolarNight = d.isPolarNight || card.current?.isPolarNight;
            const isPolarDay = d.isPolarDay || card.current?.isPolarDay;
            const isPolarEndDay = d.isPolarEndDay;
            const { moon, dayDiff, polar } = dailyAstro[idx] || {};
            const sunScale = getScaleProgress(d.sunrise, d.sunset);
            const moonScale = getScaleProgress(moon?.riseDate, moon?.setDate);
            // Полярна ніч/день: замість прочерків — скільки діб лишилось і коли Сонце повернеться
            const polarKey = polar ? (polar.type === "night" ? "Night" : "Day") : null;
            const polarEnd = polar?.endDate
              ? polar.endDate.toLocaleDateString(dateLocale(), { day: "numeric", month: "long" })
              : null;

            return (
              <div
                key={idx}
                style={{
                  // «По 2 дні» — картка рівно пів ширини ряду (без max(210px…): разом із min-content
                  // у ряду картка роздувалась ширше за екран);
                  // «Усі»: планшет і комп'ютер — блок у 1.6 раза ширший за третину області (~1.9 блока видно)
                  flex: dailyBlocksPaging
                    ? `0 0 calc((100% - ${blocksGap * (dailyBlocksPaging - 1)}px) / ${dailyBlocksPaging})`
                    : isNarrowScreen ? "0 0 210px" : "0 0 calc((100% - 20px) / 3 * 1.6)",
                  minWidth: 0,
                  // Точки притягування — початок кожної пари днів
                  scrollSnapAlign: dailyBlocksPaging && idx % dailyBlocksPaging === 0 ? "start" : undefined,
                  // Минулий день (вчора) — повністю чорно-білий
                  filter: isPastDay(d) ? "grayscale(1)" : "none",
                  boxSizing: "border-box",
                  background: isDarkMode ? "rgba(25, 25, 38, 0.92)" : "rgba(255, 255, 255, 0.95)",
                  backdropFilter: "blur(8px)",
                  border: dateType.color ? `2px solid ${dateType.color}` : isDarkMode ? "1px solid rgba(255, 255, 255, 0.15)" : "1px solid rgba(0,0,0,0.1)",
                  borderRadius: isNarrowScreen ? "10px" : "12px",
                  padding: isNarrowScreen ? "7px" : "5px",
                  display: "flex",
                  flexDirection: "column",
                  gap: isNarrowScreen ? "6px" : "3px",
                  color: isDarkMode ? "#fff" : "#1a1a1a",
                  boxShadow: "0 4px 14px rgba(0,0,0,0.15)",
                  fontSize: "11px",
                }}
              >
                {/* Телефон (день на всю ширину): ліворуч велике «Сьогодні» і дрібно дата під ним,
                    праворуч значок і опис погоди в один рядок */}
                {isNarrowScreen ? (() => {
                  const relLabel = relativeDayLabel(d.fullDate);
                  const descr = d.description || getWeatherDescription(d.weather_code) || stripEmoji(d.iconPlaceholder) || i18n.t("newsWeather.Weather.pohoda");
                  return (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", padding: "0 2px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0, color: dateType.color || "inherit" }}>
                        <FaCalendarDays style={{ flexShrink: 0, fontSize: "18px" }} />
                        <div style={{ minWidth: 0, lineHeight: 1.15 }}>
                          <div style={{ fontSize: "16px", fontWeight: 800, whiteSpace: "nowrap" }}>{relLabel || d.date}</div>
                          <div style={{ fontSize: "11px", fontWeight: 600, opacity: 0.75, whiteSpace: "nowrap" }}>
                            {relLabel ? `${d.date} ${d.day}` : d.day}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0 }}>
                        <span style={{ fontSize: "28px", flexShrink: 0, lineHeight: 1 }}><WeatherIcon isDarkMode={isDarkMode} item={d} /></span>
                        <span title={descr} style={{ fontSize: "13px", fontWeight: 700, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {descr}
                        </span>
                      </div>
                    </div>
                  );
                })() : (
                /* Дата й опис погоди — в один ряд */
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", alignItems: "center", gap: "6px" }}>
                  {/* Вчора / Сьогодні / Завтра / Післязавтра — словом (дата в підказці), далі — дата й день тижня */}
                  {(() => {
                    const relLabel = relativeDayLabel(d.fullDate);
                    return (
                      <div
                        title={relLabel ? `${d.date} ${d.day}` : undefined}
                        style={{ fontSize: "13px", fontWeight: "bold", color: dateType.color || "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: "5px", whiteSpace: "nowrap" }}
                      >
                        <FaCalendarDays style={{ flexShrink: 0 }} /> {relLabel || `${d.date} ${d.day}`}
                      </div>
                    );
                  })()}
                  {(() => {
                    const descr = d.description || getWeatherDescription(d.weather_code) || stripEmoji(d.iconPlaceholder) || i18n.t("newsWeather.Weather.pohoda");
                    return (
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", minWidth: 0 }}>
                        <span style={{ fontSize: "22px", flexShrink: 0, lineHeight: 1 }}><WeatherIcon isDarkMode={isDarkMode} item={d} /></span>
                        <span style={{ fontSize: "11px", fontWeight: "600" }}>{descr}</span>
                      </div>
                    );
                  })()}
                </div>
                )}

                {/* Піст: назва в один рядок, а стиль і котрий день — у підказці */}
                {fastMarks(d.fullDate).map((m) => (
                  <Tooltip key={m.name} content={m.details} isDarkMode={isDarkMode}>
                    <div tabIndex={0} aria-label={m.details} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "5px", padding: "2px 8px", borderRadius: "6px", background: `${m.color}2e`, color: m.color, fontSize: "11px", fontWeight: 700, cursor: "help" }}>
                      <FaSeedling aria-hidden="true" style={{ flexShrink: 0 }} />
                      <span style={{ minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.title}</span>
                    </div>
                  </Tooltip>
                ))}

                {/* Телефон: день і ніч — дві однакові половинки з великою температурою й «відчувається»
                    під нею (полярні дні/ночі — звичайним блоком нижче) */}
                {isNarrowScreen && !isPolarNight && !isPolarDay && !isPolarEndDay ? (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "6px" }}>
                    {[
                      { key: "day", Icon: FaSun, color: "#ff9d3b", label: i18n.t("newsWeather.Weather.den3"), temp: d.temp_day || d.temp, feels: d.feels_like_max },
                      { key: "night", Icon: BsMoonStarsFill, color: "#ff3399", label: i18n.t("newsWeather.Weather.nich3"), temp: d.temp_night || d.nightTemp, feels: d.feels_like_min },
                    ].map(({ key, Icon, color, label, temp, feels }) => (
                      <div
                        key={key}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          minWidth: 0,
                          padding: "5px 8px",
                          borderRadius: "8px",
                          background: `${color}1f`,
                          border: `1px solid ${color}55`,
                        }}
                      >
                        <Icon style={{ flexShrink: 0, fontSize: "22px", color }} />
                        <div style={{ minWidth: 0, lineHeight: 1.15 }}>
                          <div style={{ fontSize: "11px", fontWeight: 700, color }}>{label}</div>
                          <div style={{ fontSize: "20px", fontWeight: 800, color, whiteSpace: "nowrap" }}>{formatTemp(temp)}</div>
                          {feels != null && (
                            <div style={{ fontSize: "10px", fontWeight: 600, opacity: 0.8, whiteSpace: "nowrap" }}>
                              {i18n.t("newsWeather.Weather.vidch")} {formatTemp(Math.round(feels))})
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                /* День і ніч — в один ряд; полярні примітки на всю ширину */
                <div style={{ background: "rgba(255,255,255,0.08)", borderRadius: "8px", padding: isNarrowScreen ? "4px 6px" : "3px 6px", display: "flex", flexWrap: "wrap", ...(isNarrowScreen && { flexDirection: "column", flexWrap: "nowrap", alignItems: "flex-start", gap: "2px" }), ...(!isNarrowScreen && { justifyContent: "space-around", alignItems: "center", gap: "2px 8px" }), fontSize: isNarrowScreen ? "12px" : "13px", lineHeight: 1.3 }}>
                  {!isPolarNight && (
                    <div style={{ fontWeight: "800", color: "#ff9d3b", display: "flex", flexWrap: "wrap", alignItems: "center", gap: isNarrowScreen ? "0 3px" : "0 4px", whiteSpace: "nowrap" }}>
                      <FaSun style={{ flexShrink: 0 }} /> <span>{i18n.t("newsWeather.Weather.den3")} {formatTemp(d.temp_day || d.temp)}</span>
                      {d.feels_like_max != null && (
                        <span style={{ fontSize: isNarrowScreen ? "9px" : "10px", fontWeight: 600, opacity: 0.8 }}>
                          {i18n.t("newsWeather.Weather.vidch")} {formatTemp(Math.round(d.feels_like_max))})
                        </span>
                      )}
                    </div>
                  )}
                  {!isPolarDay && (
                    <div style={{ fontWeight: "700", color: "#ff3399", display: "flex", flexWrap: "wrap", alignItems: "center", gap: isNarrowScreen ? "0 3px" : "0 4px", whiteSpace: "nowrap" }}>
                      <BsMoonStarsFill style={{ flexShrink: 0 }} /> <span>{i18n.t("newsWeather.Weather.nich3")} {formatTemp(d.temp_night || d.nightTemp)}</span>
                      {d.feels_like_min != null && (
                        <span style={{ fontSize: isNarrowScreen ? "9px" : "10px", fontWeight: 600, opacity: 0.8 }}>
                          {i18n.t("newsWeather.Weather.vidch")} {formatTemp(Math.round(d.feels_like_min))})
                        </span>
                      )}
                    </div>
                  )}
                  {isPolarNight && (
                    <div style={{ flexBasis: "100%", justifyContent: "center", fontSize: "10px", color: "#4da6ff", fontWeight: "bold", display: "flex", alignItems: "center", gap: "4px" }}>
                      <BsMoonStarsFill /> {i18n.t("newsWeather.Weather.poliarnaNichDenNe")}
                    </div>
                  )}
                  {isPolarDay && (
                    <div style={{ flexBasis: "100%", justifyContent: "center", fontSize: "10px", color: "#ffd700", fontWeight: "bold", display: "flex", alignItems: "center", gap: "4px" }}>
                      <FaSun /> {i18n.t("newsWeather.Weather.poliarnyiDenNichNe")}
                    </div>
                  )}
                  {isPolarEndDay && (
                    <div style={{ flexBasis: "100%", justifyContent: "center", fontSize: "10px", color: "#00eeff", fontWeight: "bold", display: "flex", alignItems: "center", gap: "4px" }}>
                      <FaExclamationTriangle /> {i18n.t("newsWeather.Weather.zakinchenniaPoliarnohoPeriodu")}
                    </div>
                  )}
                </div>
                )}

                {renderBlockStats(filterDayStats(buildDayStats(d, idx)), { three: isNarrowScreen })}
                <AstroScale
                  icon={<AnimHourglass><BsHourglassSplit style={{ color: "#3498db" }} /></AnimHourglass>}
                  title={polar
                    ? i18n.t(`astro.polar${polarKey}Title`, { n: polar.days ?? "200+" })
                    : i18n.t("newsWeather.Weather.tryvalistDnia", { v0: getDayLength(d.sunrise, d.sunset) })}
                  riseLabel={polar ? i18n.t(polar.type === "night" ? "astro.noRise" : "astro.noSet") : formatClock(d.sunrise)}
                  setLabel={polar ? i18n.t(polar.type === "night" ? "astro.noRise" : "astro.noSet") : formatClock(d.sunset)}
                  progress={polar ? null : sunScale.progress}
                  isActive={polar ? false : sunScale.isActive}
                  color="#ffd700"
                  footer={
                    polar
                      ? (polarEnd ? i18n.t(`astro.polar${polarKey}End`, { date: polarEnd }) : null)
                      : dayDiff === null || dayDiff === undefined
                      ? null
                      : dayDiff === 0
                        ? i18n.t("newsWeather.Weather.tryvalistDniaIakUchora")
                        : i18n.t(dayDiff > 0 ? "newsWeather.Weather.dayLonger" : "newsWeather.Weather.dayShorter", { Math: Math.abs(dayDiff) })
                  }
                />
                {moon && (
                  <AstroScale
                    icon={<MoonPhaseIcon phase={moon.phase} />}
                    title={`${moon.name}: ${(moon.fraction * 100).toFixed(1).replace(".", ",")}%`}
                    riseLabel={moon.rise}
                    setLabel={moon.set}
                    progress={moonScale.progress}
                    isActive={moonScale.isActive}
                    color="#9fb3c8"
                    footer={
                      moon.nextPhase
                        ? `${moon.nextPhase.name} — ${moon.nextPhase.date.toLocaleDateString(dateLocale(), { day: "numeric", month: "long" })}`
                        : null
                    }
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
      </div>
    );
  };
  // Бейдж дня у плитках. hint — що за свято/подія: показується підказкою на «?»
  const dayBadge = (text, color, bg, hint) => {
    const el = (
      <span
        tabIndex={hint ? 0 : undefined}
        aria-label={hint ? `${text} ${hint}` : undefined}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "4px",
          fontSize: "9px",
          background: bg,
          color,
          padding: "1px 4px 1px 6px",
          borderRadius: "4px",
          fontWeight: "bold",
          cursor: hint ? "help" : undefined,
        }}
      >
        {text}
        {hint && (
          <span
            aria-hidden="true"
            style={{
              display: "inline-grid",
              placeItems: "center",
              width: "11px",
              height: "11px",
              borderRadius: "50%",
              background: color,
              color: "#fff",
              fontSize: "8px",
              lineHeight: 1,
            }}
          >
            ?
          </span>
        )}
      </span>
    );
    return hint ? <Tooltip content={hint} isDarkMode={isDarkMode}>{el}</Tooltip> : el;
  };

  const renderDailyTable = () => {
    const list = dailyList;
    if (!list || list.length === 0) {
      return (
        <div style={{ padding: "20px", textAlign: "center", color: isDarkMode ? "#aaa" : "#666" }}>
          {i18n.t("newsWeather.Weather.nemaieDanykh16Dennoho")}
        </div>
      );
    }
    return (
      <div style={{ marginTop: "12px", width: "100%" }}>
        {/* Перенос на новий рядок; неповний останній ряд розтягується на всю ширину */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
          {list.map((d, idx) => {
            const isPast = isPastDay(d) || d.isPast;
            const dateType = getDateType(d.date, d.day, d.fullDate);
            const isWeekend = (d.fullDate ? isWeekendIso(d.fullDate) : /сб|нд/i.test(d.day || "")) || dateType.type === "weekend";
            const windDeg = d.wind_direction_10m || 0;
            const windText = getWindDirectionText(windDeg);
            const dayTemp = parseInt(d.temp_day || d.temp);
            const nightTemp = parseInt(d.temp_night || d.nightTemp);
            const isPolarNight = d.isPolarNight || card.current?.isPolarNight;
            const isPolarDay = d.isPolarDay || card.current?.isPolarDay;

            // Звичайний день — колір тексту під тему (білий на білій картці зникав)
            let headerColor = isDarkMode ? "#fff" : "#1a1a1a";
            let borderColor = isDarkMode ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.1)";
            let badge = null;

            if (isPast) {
              headerColor = "#888";
              borderColor = "rgba(140, 140, 140, 0.35)";
              badge = (
                <span style={{ fontSize: "9px", background: "rgba(120,120,120,0.3)", color: "#bbb", padding: "1px 6px", borderRadius: "4px" }}>
                {i18n.t("newsWeather.Weather.mynuliDni")}
                </span>
              );
            } else if (dateType.type === "holiday") {
              headerColor = "#ff4d4d";
              borderColor = "rgba(255, 77, 77, 0.7)";
              badge = dayBadge(i18n.t("newsWeather.Weather.vitaiuZiSviatom"), "#ff4d4d", "rgba(255, 77, 77, 0.25)", dateType.label);
            } else if (dateType.type === "custom") {
              headerColor = "#00bfff";
              borderColor = "rgba(0, 191, 255, 0.7)";
              badge = dayBadge(i18n.t("newsWeather.Weather.vashaPodiia2"), "#00bfff", "rgba(0, 191, 255, 0.25)", dateType.label);
            } else if (dateType.type === "birthday") {
              headerColor = "#e066ff";
              borderColor = "rgba(224, 102, 255, 0.7)";
              badge = (
                <span style={{ fontSize: "9px", background: "rgba(224, 102, 255, 0.25)", color: "#e066ff", padding: "1px 6px", borderRadius: "4px", fontWeight: "bold" }}>
                  {i18n.t("newsWeather.Weather.vitaiemoZDnemNarodzhennia2")}
                </span>
              );
            } else if (d.extended) {
              headerColor = isDarkMode ? "#c4b5fd" : "#6d28d9";
              borderColor = "rgba(167, 139, 250, 0.6)";
              badge = dayBadge(
                i18n.t("newsWeather.Weather.extendedBadge"),
                "#a78bfa",
                "rgba(167, 139, 250, 0.22)",
                d.spread
                  ? i18n.t("newsWeather.Weather.extendedSpread", {
                      lo: fmt.temp(d.spread.tmaxLo),
                      hi: fmt.temp(d.spread.tmaxHi),
                    })
                  : undefined,
              );
            } else if (isWeekend) {
              headerColor = "#ffb36c";
              borderColor = "rgba(255, 179, 108, 0.7)";
              badge = (
                <span style={{ fontSize: "9px", background: "rgba(255, 179, 108, 0.25)", color: "#ffb36c", padding: "1px 6px", borderRadius: "4px", fontWeight: "bold" }}>
                  {i18n.t("newsWeather.Weather.vykhidnyiDen")}
                </span>
              );
            }

            return (
              <div
                key={idx}
                style={{
                  flex: "1 0 125px",
                  background: isPast
                    ? (isDarkMode ? "rgba(20, 20, 26, 0.85)" : "rgba(230, 230, 235, 0.85)")
                    : (isDarkMode ? "rgba(25, 25, 35, 0.88)" : "rgba(255, 255, 255, 0.95)"),
                  backdropFilter: "blur(8px)",
                  border: isPast ? "1px dashed rgba(140, 140, 140, 0.4)" : `2px solid ${borderColor}`,
                  borderRadius: "8px",
                  padding: "7px 6px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "3px",
                  textAlign: "center",
                  color: isDarkMode ? "#fff" : "#1a1a1a",
                  boxShadow: "0 4px 14px rgba(0,0,0,0.12)",
                  filter: isPast ? "grayscale(100%)" : "none",
                  opacity: isPast ? 0.75 : 1,
                  transition: "all 0.2s ease",
                }}
              >
                {badge}
                {fastMarks(d.fullDate).map((m) => (
                  <React.Fragment key={m.name}>{dayBadge(i18n.t("ui.HolidayPicker.fast"), m.color, `${m.color}33`, m.details)}</React.Fragment>
                ))}

                <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", fontWeight: "bold", color: headerColor }}>
                    {d.date} {d.day}
                  </span> 
                </div>

                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1px" }}>
                  <div style={{ fontSize: "28px" }}>
                    <WeatherIcon isDarkMode={isDarkMode} item={d} />
                  </div>
                  <div style={{ fontSize: "10px", lineHeight: 1.3, opacity: 0.8, color: headerColor, fontWeight: 600 }}>
                    {d.description || getWeatherDescription(d.weather_code ?? 0) || i18n.t("newsWeather.Weather.pohoda")}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "2px", width: "100%" }}>
                  {!isPolarNight && (
                    <div style={{
                      background: "rgba(255, 179, 108, 0.15)",
                      borderRadius: "6px",
                      padding: "2px 4px",
                      fontSize: "14px",
                      fontWeight: "800",
                      color: "#ff9d3b",
                    }}>
                      {i18n.t("newsWeather.Weather.den3")} {formatTemp(dayTemp)}
                    </div>
                  )}
                  {!isPolarDay && (
                    <div style={{
                      background: "rgba(255, 20, 147, 0.12)",
                      borderRadius: "6px",
                      padding: "2px 4px",
                      fontSize: "12px",
                      fontWeight: "700",
                      color: "#ff3399",
                    }}>
                      {i18n.t("newsWeather.Weather.nich3")} {formatTemp(nightTemp)}
                    </div>
                  )}
                </div>

                <div style={{ width: "85%", height: "1px", background: isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)", margin: "1px 0" }} />

                <div style={{ fontSize: "11px", display: "flex", flexDirection: "column", alignItems: "center", gap: "2px" }}>
                  {d.wind_direction_10m != null && (
                    <div style={{ display: "flex", alignItems: "center", gap: "4px", fontWeight: "700", color: "#0099ff" }}>
                      {i18n.t("newsWeather.Weather.napriamok")} <span style={{ display: "inline-block", transform: `rotate(${windDeg}deg)`, fontSize: "13px", verticalAlign: "-2px" }}><FaArrowDown aria-hidden="true" /></span>
                    </div>
                  )}
                  <div style={{ fontSize: "10px" }}><span>{i18n.t("newsWeather.Weather.sylaVitru")} {d.wind_speed || "0"}</span></div>
                  {/* Дні 17–28 (EC46) без напрямку вітру — не показуємо вигаданий «Північний (0°)» */}
                  {d.wind_direction_10m != null && (
                    <div style={{ fontSize: "10px" }}>
                      {windText} ({Math.round(windDeg)}°)
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (

    <div
      style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
    >
      {/* data-weather-card: по цій рамці бокова панель міст підганяє свою висоту */}
      <WeatherCard $isMain={card.isMain} $isDarkMode={isDarkMode} data-weather-card="">
        <DesktopLayoutWrapper
          $isDarkMode={isDarkMode}
          onMouseEnter={() => setIsBannerHovered(true)}
          onMouseLeave={() => setIsBannerHovered(false)}
          onPointerDown={tabAutoplaySeconds > 0 ? pauseAutoplayOnTouch : undefined}
          onScrollCapture={tabAutoplaySeconds > 0 ? pauseAutoplayOnTouch : undefined}
        >
          {/* data-weather-card-main: у низ цієї частини на планшеті/ПК стають номери карток 1, 2, 3… */}
          <MainBannerArea $image={cityImage || card.cityImage} data-weather-card-main="">
        <CardHeader
          $isMain={card.isMain}
          style={{
            position: "relative",
            zIndex: 300,
            background: isDarkMode ? "#040404" : "rgb(246, 246, 246)",
          }}
        >
          {/* Назва може стискатись і переноситись — індик і «Опції» праворуч завжди вміщаються */}
          <div style={{ flex: "1 1 0%", minWidth: 0 }}>
            {/* Назва + шеврон «Згорнути/Розгорнути» (телефон) в одному рядку — праворуч лишається місце індику */}
            <div style={{ display: "flex", alignItems: "center", gap: "2px", minWidth: 0 }}>
            <div style={{ minWidth: 0 }}>
            {isEditing ? (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                style={{ display: "flex", alignItems: "center", gap: "6px" }}
              >
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleRenameSubmit();
                    } else if (e.key === "Escape") {
                      setIsEditing(false);
                    }
                  }}
                  autoFocus
                  style={{
                    padding: "4px 10px",
                    fontSize: "13px",
                    fontWeight: "600",
                    borderRadius: "8px",
                    border: "1.5px solid #00eeff",
                    background: isDarkMode ? "rgba(10, 15, 25, 0.9)" : "#ffffff",
                    color: isDarkMode ? "#ffffff" : "#1a1a1a",
                    outline: "none",
                    boxShadow: "0 0 12px rgba(0, 238, 255, 0.4)",
                  }}
                />
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={handleRenameSubmit}
                  title={i18n.t("newsWeather.Weather.zberehtyEnter")}
                  aria-label={i18n.t("newsWeather.Weather.zberehty")}
                  style={{
                    background: "linear-gradient(135deg, #00eeff 0%, #008cff 100%)",
                    color: "#000000",
                    border: "none",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontSize: "14px",
                    padding: "5px 8px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 2px 8px rgba(0, 238, 255, 0.4)",
                  }}
                >
                  <BiCheck size={18} />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setIsEditing(false)}
                  title={i18n.t("newsWeather.Weather.skasuvatyEsc")}
                  aria-label={i18n.t("newsWeather.Weather.skasuvaty")}
                  style={{
                    background: "linear-gradient(135deg, #ff416c 0%, #ff4b2b 100%)",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontSize: "14px",
                    padding: "5px 8px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 2px 8px rgba(255, 65, 108, 0.4)",
                  }}
                >
                  <BiX size={18} />
                </motion.button>
              </motion.div>
            ) : (
              <Tooltip content={i18n.t("newsWeather.Weather.dvichiKlatsnitShchobZminyty")} isDarkMode={isDarkMode}>
                <h3
                  onDoubleClick={() => setIsEditing(true)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    margin: 0,
                    cursor: "pointer",
                    userSelect: "none",
                  }}
                >
                  <span style={{ color: isDarkMode ? "white" : "black", fontWeight: 900 }}>
                    #{index + 1}
                  </span>
                  <span style={{ color: isDarkMode ? "white" : "black", fontWeight: 900 }}>{displayPlace(card.locationName, shortNames)}</span>
                </h3>
              </Tooltip>
            )}
            </div>
            {isNarrowScreen && !isCapturing && !isEditing && (
              <button
                type="button"
                onClick={toggleHeaderCollapsed}
                aria-expanded={!headerCompact}
                aria-label={headerCompact ? i18n.t("newsWeather.ChartTools.expand") : i18n.t("newsWeather.ChartTools.collapse")}
                title={headerCompact ? i18n.t("newsWeather.ChartTools.expand") : i18n.t("newsWeather.ChartTools.collapse")}
                style={{
                  flexShrink: 0,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "32px",
                  height: "32px",
                  padding: 0,
                  border: "none",
                  borderRadius: "8px",
                  background: "transparent",
                  color: isDarkMode ? "#ffffff" : "#1a1a1a",
                  cursor: "pointer",
                }}
              >
                <BiChevronUp
                  aria-hidden="true"
                  style={{ fontSize: "22px", transition: "transform 0.25s ease", transform: headerCompact ? "rotate(180deg)" : "none" }}
                />
              </button>
            )}
            </div>
            <HeaderDetails $hidden={headerCompact} aria-hidden={headerCompact}>
              <div>
                {card.isMain && card.isFallbackLocation && <LocationHint isDarkMode={isDarkMode} />}
                <p style={{ fontSize: "10px", whiteSpace: "nowrap", color: isDarkMode ? "rgba(255, 255, 255, 0.7)" : "#555" }}>
                  {/* Широта й довгота завжди в один ряд */}
                  {/* У перекладі «Довгота» починається з коми — переносимо кому в кінець першого шматка */}
                  <span>{i18n.t("newsWeather.Weather.shyrota")} {card.lat?.toFixed(2)},</span>{" "}
                  <span>{i18n.t("newsWeather.Weather.dovhota").replace(/^\s*,\s*/, "")} {card.lon?.toFixed(2)}</span>
                </p>
              </div>
            </HeaderDetails>
          </div>
          <CardHeaderRight>
            {/* Згорнута шапка: індик лише схований (не знятий) — його бере картинка «Поділитися» */}
            {card.current && (
              <div
                ref={turkeyRef}
                aria-hidden={headerCompact || undefined}
                style={{
                  flexShrink: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  // Плавно в обидва боки: ширина й прозорість замість display: none
                  width: headerCompact ? 0 : isNarrowScreen ? 36 : 46,
                  height: headerCompact ? 0 : isNarrowScreen ? 36 : 46,
                  opacity: headerCompact ? 0 : 1,
                  overflow: "hidden",
                  transition: "width 0.28s ease, height 0.28s ease, opacity 0.2s ease",
                }}
              >
                <Suspense fallback={null}>
                  <WeatherTurkey item={card.current} isDarkMode={isDarkMode} size={isNarrowScreen ? 36 : 46} />
                </Suspense>
              </div>
            )}
            <ActionButtons $isDarkMode={isDarkMode} $compact={headerCompact} style={{ position: "relative", zIndex: 2 }}>
              {isVoiceBeta && (
                <Tooltip content={isSpeaking ? i18n.t("newsWeather.Weather.zupynytyOzvuchennia") : i18n.t("newsWeather.Weather.ozvuchytyProhnozBeta")} isDarkMode={isDarkMode}>
                  <button
                    type="button"
                    onClick={handleSpeakForecast}
                    aria-label={isSpeaking ? i18n.t("newsWeather.Weather.zupynytyOzvuchennia") : i18n.t("newsWeather.Weather.ozvuchytyProhnoz")}
                    aria-pressed={isSpeaking}
                    style={{
                      fontSize: "21px",
                      ...(isSpeaking && { color: "#facc15" }),
                    }}
                  >
                    {isSpeaking ? <BiStopCircle /> : <BiVolumeFull />}
                  </button>
                </Tooltip>
              )}
              {card.current && (
                <MiniWeatherButton
                  lat={card.lat}
                  lon={card.lon}
                  name={card.locationName}
                  unit={unit}
                  isDarkMode={isDarkMode}
                />
              )}
              {card.current && (
                <button
                  type="button"
                  className="phone-share"
                  onClick={openShare}
                  aria-label={i18n.t("newsWeather.ShareCompare.menuShare")}
                >
                  <BiShareAlt aria-hidden="true" style={{ fontSize: "21px" }} />
                  <ActionLabel aria-hidden="true">{i18n.t("newsWeather.ShareCompare.share")}</ActionLabel>
                </button>
              )}
              <Tooltip content={i18n.t("newsWeather.Weather.nalashtuvanniaKartky")} isDarkMode={isDarkMode}>
              <button
                ref={(el) => { if (card.isMain && registerRef) registerRef('weatherGear', el); }}
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('domino-weather-gear-clicked'));
                  if (isDropdownOpen) handleCloseDropdown();
                  else setIsDropdownOpen(true);
                }}
                aria-label={i18n.t("newsWeather.Weather.nalashtuvanniaKartky")}
                aria-expanded={isDropdownOpen && !isDropdownClosing}
              >
                <SettingsIconSwap $open={isDropdownOpen && !isDropdownClosing}>
                  <BiCog />
                  <MdClose />
                </SettingsIconSwap>
                <ActionLabel aria-hidden="true">{i18n.t("ui.Header.parametry")}</ActionLabel>
              </button>
              </Tooltip>
            </ActionButtons>
          </CardHeaderRight>
          {(isDropdownOpen || isDropdownClosing) && (
            <SettingsDropdownMenu
              $isDarkMode={isDarkMode}
              $isClosing={isDropdownClosing}
            >
                <SettingsTabs className="wide-mobile" role="tablist">
                  {[
                    { key: "main", label: i18n.t("newsWeather.CardMenu.tabMain"), Icon: BiHome },
                    { key: "view", label: i18n.t("newsWeather.CardMenu.tabView"), Icon: BiPalette },
                    { key: "alerts", label: i18n.t("newsWeather.CardMenu.tabAlerts"), Icon: BiBell },
                  ].map(({ key, label, Icon }) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={menuTab === key}
                      onClick={() => setMenuTab(key)}
                    >
                      <Icon aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  ))}
                </SettingsTabs>
                {menuTab === "main" && (
                  <>
                    <SettingsDropdownItem
                      isDarkMode={isDarkMode}
                      onClick={() => setIsUnitsModalOpen(true)}
                      aria-label={i18n.t("newsWeather.Weather.zminytyOdynytsiVymiru")}
                      style={{ padding: "4px 12px", gap: "0" }}
                    >
                      <MdStraighten style={{ color: "#ffb36c" }} />
                      <span>{i18n.t("newsWeather.Weather.odynytsiVymiru")}</span>
                      <UnitsCycleHint
                        items={UNIT_GROUPS.map((group) => {
                          const current =
                            group.options.find((o) => o.key === units[group.key]) || group.options[0];
                          return {
                            title: UNIT_SHORT_TITLES[group.key] || group.title,
                            current: current.label,
                            others: group.options.filter((o) => o !== current).map((o) => o.label),
                          };
                        })}
                      />
                    </SettingsDropdownItem>
                    {/* У першому ряду поруч з «Одиниці виміру» */}
                    <SettingsDropdownItem
                      onClick={() => {
                        handleCloseDropdown();
                        // Уже прикріплена — кнопка відкріплює. Ключ Gemini не потрібен:
                        // у ШІ-чаті є офлайн-модель, провайдера людина обирає вже там
                        if (isAiAttached) {
                          removeAiAttachmentById(`weather-${card.id}`);
                          return;
                        }
                        window.dispatchEvent(
                          new CustomEvent("attachCardToAiHelp", {
                            detail: {
                              id: `weather-${card.id}`,
                              type: "weather",
                              title: card.locationName,
                              details: i18n.t("newsWeather.Weather.mistoKoordynatyTemperaturaC", { locationName: card.locationName, v1: card.lat?.toFixed(2), v2: card.lon?.toFixed(2), v3: card.current?.temp, v4: card.current?.feels_like, v5: card.current?.wind_speed, v6: card.current?.humidity, v7: card.current?.pressure }),
                            },
                          })
                        );
                      }}
                      style={{
                        textAlign: "center",
                        padding: "4px 12px",
                        gap: "0",
                        background: isAiAttached
                          ? "linear-gradient(135deg, #3a3a46, #2c2c36)"
                          : "linear-gradient(135deg, #5c1d3c, #62123d)",
                        color: "#ffffff",
                        cursor: "pointer",
                      }}
                    >
                      {isAiAttached ? (
                        <>
                          <FiMinus style={{ transform: "scale(1.2)" }} /> {i18n.t("ui.aiAttachments.vidkripytyVidShi")}
                          <SettingsItemHint>{i18n.t("ui.aiAttachments.prybratyZChatu")}</SettingsItemHint>
                        </>
                      ) : (
                        <>
                          <FiPlus style={{ transform: "scale(1.2)" }} /> {i18n.t("newsWeather.Weather.prykripytyDoShi")}
                          <SettingsItemHint>{i18n.t("newsWeather.Weather.zapytatyShiProTsiu")}</SettingsItemHint>
                        </>
                      )}
                    </SettingsDropdownItem>
                    <SettingsDropdownItem
                     isDarkMode={isDarkMode}
                      onClick={() => {
                        setIsBgModalOpen(true);
                          handleCloseDropdown();
                        }}
                      >
                        <BiImageAlt  /> {i18n.t("newsWeather.Weather.zminytyFon")}
                        <SettingsItemHint>{i18n.t("newsWeather.Weather.kartynkaPozaduPohody")}</SettingsItemHint>
                      </SettingsDropdownItem>
                    {/* Простий / Докладний вигляд «Зараз» — те саме, що в Параметрах (для всіх карток) */}
                    <SettingsDropdownItem
                      isDarkMode={isDarkMode}
                      role="switch"
                      aria-checked={isSimpleView}
                      onClick={() => setPref(WEATHER_VIEW_KEY, isSimpleView ? "detailed" : "simple")}
                    >
                      <BiGridAlt style={{ color: "#00eeff", opacity: isSimpleView ? 1 : 0.6 }} />
                      {i18n.t("newsWeather.Weather.vyhliadZaraz")}{" "}
                      {isSimpleView ? i18n.t("newsWeather.Weather.vyhliadProstyi") : i18n.t("newsWeather.Weather.vyhliadDokladnyi")}
                      <SettingsItemHint>{i18n.t("newsWeather.Weather.vyhliadHint")}</SettingsItemHint>
                    </SettingsDropdownItem>
                    {!isEditing && (
                      <SettingsDropdownItem
                        isDarkMode={isDarkMode}
                        onClick={() => {
                          setIsEditing(true);
                          handleCloseDropdown();
                        }}
                      >
                        <BiEdit/> {i18n.t("newsWeather.Weather.zminytyNazvu")}
                        <SettingsItemHint>{i18n.t("newsWeather.Weather.svoiaNazvaDliaTsiiei")}</SettingsItemHint>
                      </SettingsDropdownItem>
                    )}
                    {card.isMain ? (
                      <SettingsDropdownItem
                        onClick={handleGpsToggle}
                        onTouchEnd={(e) => {
                          e.preventDefault();
                          handleGpsToggle();
                        }}
                        title={isLocationEnabled ? i18n.t("newsWeather.Weather.vymknutyGpsZarazUvimkneno") : i18n.t("newsWeather.Weather.uvimknutyGpsZarazVymkneno")}
                        style={{
                          background: isLocationEnabled
                            ? "rgba(0,200,80,0.12)"
                            : "rgba(180,0,0,0.08)",
                          border: `1px solid ${gpsColor}`,
                          color: gpsColor,
                          transition: "all 0.2s ease",
                        }}
                      >
                        <BiCurrentLocation style={{ transform: "scale(1.12)" }} />{" "}
                        {isLocationEnabled ? i18n.t("newsWeather.Weather.gpsUvimk") : i18n.t("newsWeather.Weather.gpsVymk")}
                        <SettingsItemHint>
                          {isLocationEnabled
                            ? i18n.t("newsWeather.Weather.pohodaTamDeVy")
                            : i18n.t("newsWeather.Weather.uvimknitShchobBachytySvoiu")}
                        </SettingsItemHint>
                      </SettingsDropdownItem>
                    ) : (
                      <SettingsDropdownItem
                        onClick={() => {
                          handleDeleteCard(card.id);
                        }}
                        style={{
                          background: "transparent",
                          color: "red",
                        }}
                      >
                        <BiTrash style={{ transform: "scale(1.08)" }} /> {i18n.t("newsWeather.Weather.vydalyty")}
                        <SettingsItemHint>{i18n.t("newsWeather.Weather.prybratyTsiuKartku")}</SettingsItemHint>
                      </SettingsDropdownItem>
                    )}
                  </>
                )}
                {menuTab === "view" && (
                  <>
                    {/* Скільки плиток у докладному «Зараз»: натиснув назву — сховав/показав */}
                    <SettingsDropdownItem as="div" className="wide-mobile" role="group" aria-label={i18n.t("newsWeather.Weather.nowTilesTitle", { n: shownNowTilesCount, total: NOW_TILE_OPTIONS.length })}>
                      <button
                        type="button"
                        aria-expanded={isNowTilesOpen}
                        onClick={() => setIsNowTilesOpen((open) => !open)}
                        style={{ background: "none", border: "none", padding: 0, color: "inherit", font: "inherit", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "6px" }}
                      >
                        <BiGridAlt style={{ color: "#00eeff" }} />
                        {i18n.t("newsWeather.Weather.nowTilesTitle", { n: shownNowTilesCount, total: NOW_TILE_OPTIONS.length })}
                        <span aria-hidden="true">{isNowTilesOpen ? "▲" : "▼"}</span>
                      </button>
                      {/* Той самий вибір, що «Показники» в погодинному: 2 колонки, іконка, галочка;
                          «Авто» — показати всі плитки */}
                      <div style={{ width: "100%", textAlign: "left", marginTop: isNowTilesOpen ? "4px" : 0 }}>
                        {renderNowTilesPicker(isNowTilesOpen)}
                      </div>
                      <SettingsItemHint>{i18n.t("newsWeather.Weather.nowTilesHint")}</SettingsItemHint>
                    </SettingsDropdownItem>
                    {/* Стиль ліній графіка — у ряду з GPS / «Видалити»; два графіки на вибір */}
                    <SettingsDropdownItem as="div" role="group" aria-label={i18n.t("newsWeather.Weather.stylHrafika")}>
                      <BiPalette style={{ color: "#c084fc" }} /> {i18n.t("newsWeather.Weather.stylHrafika")}
                      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px", marginTop: "2px" }}>
                        {[
                          { key: "hourly", label: i18n.t("newsWeather.Weather.hodynnyi") },
                          { key: "daily", label: i18n.t("newsWeather.Weather.16Dniv") },
                        ].map(({ key, label }) => (
                          <ChartStyleChip
                            key={key}
                            type="button"
                            onClick={() => {
                              setStyleModalChart(key);
                              handleCloseDropdown();
                            }}
                          >
                            {label}
                          </ChartStyleChip>
                        ))}
                      </div>
                    </SettingsDropdownItem>
                    {/* Кнопки гортання карток — спільні для всіх карток, вмикаються окремо */}
                    {totalCards > 1 && (
                      <>
                        {/* На телефоні бічних стрілок немає — і перемикача теж */}
                        {!isNarrowScreen && (
                        <SettingsDropdownItem
                          isDarkMode={isDarkMode}
                          role="switch"
                          aria-checked={carouselArrowsOn}
                          onClick={() => togglePrefFlag(CAROUSEL_ARROWS_HIDDEN_KEY)}
                        >
                          <span aria-hidden="true" style={{ opacity: carouselArrowsOn ? 1 : 0.6 }}>
                            ◀▶
                          </span>
                          {i18n.t("newsWeather.Weather.strilkyHortannia")} {carouselArrowsOn ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk")}
                          <SettingsItemHint>{i18n.t("newsWeather.Weather.knopkyPoBokakhKartok")}</SettingsItemHint>
                        </SettingsDropdownItem>
                        )}
                        <SettingsDropdownItem
                          isDarkMode={isDarkMode}
                          role="switch"
                          aria-checked={carouselNumbersOn}
                          onClick={() => togglePrefFlag(CAROUSEL_NUMBERS_HIDDEN_KEY)}
                        >
                          <span aria-hidden="true" style={{ opacity: carouselNumbersOn ? 1 : 0.6 }}>
                            123
                          </span>
                          {i18n.t("newsWeather.Weather.nomeryKartok")} {carouselNumbersOn ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk")}
                          <SettingsItemHint>{i18n.t("newsWeather.Weather.knopky123")}</SettingsItemHint>
                        </SettingsDropdownItem>
                      </>
                    )}
                    {/* Автоперемикання вкладок для цієї картки: перемикач + шкала 10 с – 5 хв */}
                    <SettingsDropdownItem as="div" className="wide-mobile" role="group" aria-label={i18n.t("newsWeather.Weather.avtoperemykanniaVkladok")}>
                      <SpinningIcon $on={tabAutoplaySeconds > 0} $seconds={tabAutoplay.seconds}>
                        <MdAutorenew style={{ color: "#00eeff", opacity: tabAutoplaySeconds > 0 ? 1 : 0.6 }} />
                      </SpinningIcon>
                      <TabAutoplayControl
                        title={i18n.t("newsWeather.Weather.avtoperemykanniaVkladok")}
                        value={tabAutoplay}
                        onChange={setCardTabAutoplay}
                      />
                      <SettingsItemHint>
                        {tabAutoplayCard === null ? (
                          i18n.t("newsWeather.Weather.iakUZahalnykhNalashtuvanniakh")
                        ) : (
                          <>
                            {i18n.t("newsWeather.Weather.lysheDliaTsiieiKartky")}{" "}
                            <button
                              type="button"
                              onClick={resetCardTabAutoplay}
                              style={{ background: "none", border: "none", padding: 0, color: "#00eeff", textDecoration: "underline", cursor: "pointer", font: "inherit" }}
                            >
                              {i18n.t("newsWeather.Weather.iakUZahalnykh")}
                            </button>
                          </>
                        )}
                      </SettingsItemHint>
                    </SettingsDropdownItem>
                  </>
                )}
                {menuTab === "alerts" && (
                  <>
                    <SettingsDropdownItem
                      isDarkMode={isDarkMode}
                      role="switch"
                      aria-checked={cardAlertsOn}
                      onClick={toggleCardAlerts}
                    >
                      {cardAlertsOn ? (
                        <MdNotificationsActive style={{ color: "#facc15" }} />
                      ) : (
                        <MdNotificationsOff style={{ opacity: 0.6 }} />
                      )}
                      {i18n.t("newsWeather.Weather.spovishchenniaProNebezpeku")} {cardAlertsOn ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk")}
                      <SettingsItemHint>
                        {isWeatherAlertsEnabled()
                          ? i18n.t("newsWeather.Weather.hrozaUrahanZlyvaOzheled")
                          : i18n.t("newsWeather.Weather.spershuUvimknitUNalashtuvanniakh")}
                      </SettingsItemHint>
                    </SettingsDropdownItem>
                    <SettingsDropdownItem
                      isDarkMode={isDarkMode}
                      role="radio"
                      aria-checked={isMorningCard}
                      onClick={() => setMorningCardId(card.id)}
                    >
                      <MdWbTwilight style={{ color: "#fb923c", opacity: isMorningCard ? 1 : 0.6 }} />
                      {i18n.t("newsWeather.Weather.rankovyiProhnozO")} {MORNING_BRIEF_HOUR}:00: {isMorningCard ? i18n.t("newsWeather.Weather.tsiaKartka") : i18n.t("newsWeather.Weather.obratyTsiu")}
                      <SettingsItemHint>
                        {morningPrefs.on
                          ? i18n.t("newsWeather.Weather.shchorankuTemperaturaOpadyI")
                          : i18n.t("newsWeather.Weather.spershuUvimknitUNalashtuvanniakh")}
                      </SettingsItemHint>
                    </SettingsDropdownItem>
                    <SettingsDropdownItem
                      isDarkMode={isDarkMode}
                      onClick={() => {
                        setIsCustomDatesModalOpen(true);
                        handleCloseDropdown();
                      }}
                    >
                      <FaCalendarPlus /> {i18n.t("newsWeather.Weather.vstanovytyDaty")}
                      <SettingsItemHint>{i18n.t("newsWeather.Weather.svoiSviataIPodii")}</SettingsItemHint>
                    </SettingsDropdownItem>
                  </>
                )}
              </SettingsDropdownMenu>
            )}
        </CardHeader>
        <CustomTimersDisplay customDays={customDays} cardId={card.id} />
        <MobileTabBar $isDarkMode={isDarkMode}>
          {[
            { key: "current", label: i18n.t("newsWeather.Weather.zaraz"), icon: <BiCurrentLocation /> },
            { key: "hourly",  label: i18n.t("newsWeather.Weather.hodynna"), icon: <BiLineChart /> },
            { key: "daily",   label: i18n.t("newsWeather.Weather.misiachna"), icon: <FaCalendarPlus /> },
            { key: "ai",      label: i18n.t("newsWeather.Weather.smart"), icon: <BsStars /> },
            { key: "astro",   label: i18n.t("astro.calendarTab"), icon: <BsMoonStarsFill /> },
            { key: "archive", label: i18n.t("newsWeather.WeatherArchive.tab"), icon: <BiHistory /> },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() =>
                setActiveTab(tab.key)
              }
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "2px",
                minWidth: 0,
                padding: "4px 1px",
                border: "none",
                borderBottom: activeTab === tab.key ? `2px solid ${isDarkMode ? "#00eeff" : "#006d75"}` : "2px solid transparent",
                background: "transparent",
                color: activeTab === tab.key ? (isDarkMode ? "#00eeff" : "#006d75") : isDarkMode ? "#fff" : "#1a1a1a",
                fontWeight: activeTab === tab.key ? 700 : 400,
                // 10px і трохи щільніше — «Годинна», «Місячна» вміщаються навіть на вузькому телефоні
                fontSize: "10px",
                letterSpacing: "-0.2px",
                cursor: "pointer",
                transition: "all 0.2s",
              }}
            >
              <span aria-hidden="true" style={{ display: "inline-flex", fontSize: "18px", lineHeight: 1 }}>{tab.icon}</span>
              {/* Підпис в один рядок: довгий — обрізається трикрапкою, а не рветься по літерах */}
              <span style={{ maxWidth: "100%", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", lineHeight: 1.2 }}>
                {tab.label}
              </span>
            </button>
          ))}
        </MobileTabBar>

        <TabContentArea $arrowsGap={carouselArrowsOn} data-tab-scroll="">

          {activeTab === "current" && isSimpleView && (
            <CurrentWeatherBanner style={{ borderRadius: 0 }}>
              <CurrentWeatherBanne style={{ position: "relative", borderRadius: 0, padding: isNarrowScreen ? 0 : "2px", background: "rgba(0, 0, 0, 0.43)" }}>
                <SimpleNowView card={card} isDarkMode={isDarkMode} formatTemp={formatTemp} tempSpreadLabel={tempSpreadLabel} />
              </CurrentWeatherBanne>
            </CurrentWeatherBanner>
          )}
          {activeTab === "current" && !isSimpleView && (
            <CurrentWeatherBanner
              style={{ borderRadius: 0 }}
            >
              <CurrentWeatherBanne
                style={{
                  position: "relative",
                  borderRadius: 0,
                  padding: isNarrowScreen ? 0 : "2px",
                  background: "rgba(0, 0, 0, 0.43)",
                  flexDirection: "column",
                  flexWrap: "nowrap",
                }}
              >
                {/* «Показники» — остання плитка сітки (нижче); список лягає поверх плиток зверху,
                    а не штовхає їх — плитки не сплющуються */}
                {!isCapturing && (
                  <div
                    ref={nowPickerRef}
                    style={{
                      position: "absolute",
                      top: isNarrowScreen ? "3px" : "4px",
                      left: isNarrowScreen ? "3px" : "4px",
                      right: isNarrowScreen ? "3px" : "4px",
                      zIndex: 6,
                      boxShadow: isNowPickerOpen ? "0 10px 28px rgba(0, 0, 0, 0.55)" : "none",
                      pointerEvents: isNowPickerOpen ? "auto" : "none",
                    }}
                  >
                    {renderNowTilesPicker(isNowPickerOpen)}
                  </div>
                )}
                <DesktopTwoRowIndicators style={{ height: "auto", flex: "1 1 auto", minHeight: 0 }}>
  {/* «Показники» — перша плитка сітки, а не окремий рядок над плитками */}
  {!isCapturing && (
  <IndicatorCard
    as="button"
    type="button"
    ref={nowPickerTileRef}
    aria-pressed={isNowPickerOpen}
    aria-label={i18n.t("newsWeather.Weather.nowTilesTitle", { n: shownNowTilesCount, total: NOW_TILE_OPTIONS.length })}
    title={i18n.t("newsWeather.Weather.nowTilesTitle", { n: shownNowTilesCount, total: NOW_TILE_OPTIONS.length })}
    onClick={(e) => {
      const opening = !isNowPickerOpen;
      setIsNowPickerOpen(opening);
      // Список відкривається вгорі вкладки — прокручуємо до нього, якщо вкладку прокручено вниз
      if (opening) {
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        e.currentTarget.closest("[data-tab-scroll]")?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      }
    }}
    style={{
      color: "inherit",
      font: "inherit",
      cursor: "pointer",
      border: `1px solid ${isNowPickerOpen ? "#a970ff" : "rgba(138, 43, 226, 0.55)"}`,
      background: isNowPickerOpen ? "rgba(138, 43, 226, 0.4)" : "rgba(138, 43, 226, 0.14)",
    }}
  >
    <IconBox $color="#c084fc"><BiSlider /></IconBox>
    <TextContent $size="10px">{i18n.t("newsWeather.Weather.pokaznyky")}</TextContent>
    <SubText>{shownNowTilesCount}/{NOW_TILE_OPTIONS.length}</SubText>
  </IndicatorCard>
  )}
  {showNowTile("weather") && (
  <IndicatorCard aria-label={stripEmoji(card.current.iconPlaceholder)}>
    <IconBox $size="32px" $lh="1"><WeatherIcon isDarkMode={isDarkMode} item={card.current} /></IconBox>
    <TextContent $size="11px" $lh="1.2">
      {stripEmoji(card.current.iconPlaceholder) || i18n.t("newsWeather.Weather.minlyvaKhmarnist")}
    </TextContent>
  </IndicatorCard>
  )}

  {/* Вологість — поруч із погодою (обидві низькі), а температура — в ряд із вітром (обидві високі) */}
  {showNowTile("humidity") && (
  <IndicatorCard aria-label={i18n.t("newsWeather.Weather.vidnosnaVolohist")}>
    <IconBox $color="#a8d8ff">
      <HumidityGlass humidity={card.current.humidity} />
    </IconBox>
    <TextContent $mt="10px">{i18n.t("newsWeather.Weather.volohist2")} {card.current.humidity ?? "—"}</TextContent>
  </IndicatorCard>
  )}

  {showNowTile("temp") && (
  <IndicatorCard aria-label={i18n.t("newsWeather.Weather.temperaturaVidchuvaietsiaIak")}>
    <IconBox $color={parseFloat(card.current.temp) < 5 ? "#4da6ff" : parseFloat(card.current.temp) > 25 ? "#ff4d4d" : "#ffb36c"}>
      <TempThermometer
        temp={card.current.temp}
        mercuryColor={parseFloat(card.current.temp) < 5 ? "#4da6ff" : parseFloat(card.current.temp) > 25 ? "#ff4d4d" : "#ff9d3b"}
      />
    </IconBox>
    <TextContent $mt="0px">
      {formatTemp(card.current.temp)}
      {tempSpreadLabel && (
        // Похибка прогнозу: розбіжність моделей — сірим у дужках біля температури; які моделі — у підказці
        <span style={{ marginLeft: "4px", fontSize: "11px", fontWeight: 500, color: "#9aa4b2", cursor: "help" }} title={tempSpreadTitle}>
          ({tempSpreadLabel})
        </span>
      )}
      <SubText $size="9px">{i18n.t("newsWeather.Weather.vidchuvaietsia")} {formatTemp(card.current.feels_like)}</SubText>
      {(() => {
        // «Порівняно з учора»: різниця з учорашньою температурою о цій же годині
        const diffC = getYesterdayDiff(card);
        if (diffC === null) return null;
        const diff = Math.round(units.temp === "F" ? diffC * 1.8 : diffC);
        const key = diff === 0 ? "vsYesterdaySame" : diff > 0 ? "vsYesterdayWarmer" : "vsYesterdayColder";
        return <SubText $size="9px" $weight="bold">{i18n.t(`newsWeather.Weather.${key}`, { n: Math.abs(diff) })}</SubText>;
      })()}
    </TextContent>
  </IndicatorCard>
  )}

  {showNowTile("wind") && (
  <IndicatorCard aria-label={i18n.t("newsWeather.Weather.viterNapriamokPoryvyM", { wind_speed: card.current.wind_speed, wind_direction_10m: card.current.wind_direction_10m, v2: getWindDirectionText(card.current.wind_direction_10m), wind_gusts_10m: card.current.wind_gusts_10m })}>
    <IconBox $size="28px" $color="#00eeff" $rotate={Math.round((card.current.wind_direction_10m || 0) / 45) * 45 % 360} style={{ lineHeight: 1 }}><WindArrow size={26} /></IconBox>
    <TextContent $mt="0px" $lh="1.15">
      {nowLabel("shvydkistVitru", "viter")} {fmt.wind(card.current.windNum ?? card.current.wind_speed)}
      <SubText title={`${getWindDirectionText(card.current.wind_direction_10m)} (${card.current.wind_direction_10m}°)`} style={{ whiteSpace: "nowrap" }}>{card.current.wind_direction_10m}° {getWindDirectionShort(card.current.wind_direction_10m)}</SubText>
      <SubText $weight="bold" $opacity={0.9} style={{ color: isExtremeWind ? "#ff4d4d" : "inherit" }}>
        {i18n.t("newsWeather.Weather.poryvy2")} {fmt.wind(card.current.wind_gusts_10m)}
      </SubText>
    </TextContent>
  </IndicatorCard>
  )}

  {showNowTile("dew") && (
  <Tooltip content={i18n.t("newsWeather.Weather.tochkaRosyTemperaturaPry")} isDarkMode={isDarkMode}>
    <IndicatorCard aria-label={i18n.t("newsWeather.Weather.tochkaRosyTemperaturaPry")}>
      <IconBox $color="#00ffcc"><GiGrassMushroom /></IconBox>
      <TextContent>{i18n.t("newsWeather.Weather.tochkaRosy2")} {formatTemp(card.current.dew_point_2m)}</TextContent>
    </IndicatorCard>
  </Tooltip>
  )}

  {showNowTile("pressure") && (
  <IndicatorCard aria-label={i18n.t("newsWeather.Weather.atmosfernyiTysk")} $pad="10px">
    <IconBox $color={parseFloat(card.current.pressure) < 1000 ? "#4da6ff" : parseFloat(card.current.pressure) > 1020 ? "#ff4d4d" : "#ffb36c"}>
      <PressureGauge pressure={card.current.pressure} />
    </IconBox>
    <TextContent>{nowLabel("atmosfernyiTysk2", "tysk")} {fmt.pressure(card.current.pressure)}</TextContent>
  </IndicatorCard>
  )}

  {showNowTile("cloud") && (
  <IndicatorCard aria-label={i18n.t("newsWeather.Weather.khmarnist")}>
    <IconBox $color="#c3cfdc">
      <CloudWithTrend cloudCover={card.current.cloud_cover} trend={getCloudTrend(card.current.cloud_cover, card.hourly)} />
    </IconBox>
    <TextContent $size="11px">{i18n.t("newsWeather.Weather.khmarnist4")} {card.current.cloud_cover}%</TextContent>
  </IndicatorCard>
  )}

  {showNowTile("visibility") && (
  <IndicatorCard aria-label={i18n.t("newsWeather.Weather.vydymist")} $pad="0px">
    <IconBox 
      $opacity={Math.min(1, Math.max(0.3, (card.current.visibility || 10000) / 10000))}
      $color={(card.current.visibility || 10000) < 2000 ? "#ff4d4d" : "#9fb3c8"}
    >
      <VisibilityFog />
    </IconBox>
    <TextContent $size="10px">{i18n.t("newsWeather.Weather.vydymist4")} {card.current.visibility !== undefined ? fmt.visibility(card.current.visibility / 1000) : "—"}</TextContent>
  </IndicatorCard>
  )}

  {showNowTile("uv") && (
  <IndicatorCard aria-label={i18n.t("newsWeather.Weather.ufIndeksSoniachnaRadiatsiia")} $pad="10px">
    <IconBox $color={(card.current.uv_index || 0) > 5 ? "#ff4d4d" : (card.current.uv_index || 0) > 2 ? "#ff9900" : "#ffd700"}>
      <UvSun uv={card.current.uv_index} />
    </IconBox>
    <TextContent $size="10px">{i18n.t("newsWeather.Weather.ufIndeks3")} {card.current.uv_index ?? 0}</TextContent>
  </IndicatorCard>
  )}

  {showNowTile("snow") && (
  <Tooltip content={i18n.t("newsWeather.Weather.tovshchynaSnihovohoPokryvuSm")} isDarkMode={isDarkMode}>
    <IndicatorCard aria-label={i18n.t("newsWeather.Weather.snihovyiPokryv")}>
      <IconBox $color={getSnowStyle((card.current.snow_depth || 0) * 100).color} $opacity={getSnowStyle((card.current.snow_depth || 0) * 100).opacity}>
        <FaSnowflake />
      </IconBox>
      <TextContent $size="10px">
        {i18n.t("newsWeather.Weather.snih2")} {fmt.snow((card.current.snow_depth || 0) * 100)}
      </TextContent>
    </IndicatorCard>
  </Tooltip>
  )}

  {showNowTile("soil") && (
  <Tooltip content={i18n.t("newsWeather.Weather.temperaturaGruntu0Sm")} isDarkMode={isDarkMode}>
    <IndicatorCard aria-label={i18n.t("newsWeather.Weather.zamerzanniaTaTemperaturaGruntu")}>
      <IconBox $color={card.current.soil_temperature_0cm <= 0 ? "#4da6ff" : "#00cdff"}>
        <GiIceCube />
      </IconBox>
      <TextContent $size="10px">
        {i18n.t("newsWeather.Weather.grunt2")} {card.current.soil_temperature_0cm !== undefined ? formatTemp(card.current.soil_temperature_0cm) : "—"}
        <SubText $size="9px">{i18n.t("newsWeather.Weather.riven0C2")} {card.current.freezing_level_height != null ? fmt.height(card.current.freezing_level_height) : "—"}</SubText>
      </TextContent>
    </IndicatorCard>
  </Tooltip>
  )}

  {showNowTile("evap") && (
  <Tooltip content={i18n.t("newsWeather.Weather.vyparovuvanniaEt0MmPokazuie")} isDarkMode={isDarkMode}>
    <IndicatorCard aria-label={i18n.t("newsWeather.Weather.vyparovuvannia")}>
      <IconBox $color={card.current.evapotranspiration > 3 ? "#ff9900" : "#00eeff"}>
        <GiWaterRecycling />
      </IconBox>
      <TextContent $size="10px">
        {i18n.t("newsWeather.Weather.vyparovuvannia2")} {fmt.precip(card.current.evapotranspiration ?? 0, 2)}
      </TextContent>
    </IndicatorCard>
  </Tooltip>
  )}
  {showNowTile("holiday") && (
    <HolidayTile day={astroToday} isDarkMode={isDarkMode} ui={{ IndicatorCard, IconBox, TextContent, SubText }} />
  )}
  <DailyTips
    hourly={card.hourly}
    current={card.current}
    lat={card.lat}
    lon={card.lon}
    utcOffsetSeconds={card.utcOffsetSeconds}
    isDarkMode={isDarkMode}
    ui={{ IndicatorCard, IconBox, TextContent, SubText }}
    hidden={hiddenNowTiles}
  />
</DesktopTwoRowIndicators>
              </CurrentWeatherBanne>
            </CurrentWeatherBanner>
          )}


          {/* Годинний прогноз */}
          {activeTab === "hourly" && (
            <div style={hourlyBlocksFitArea || rowsFit(effectiveHourlyViewMode) ? { flex: "1 1 auto", minHeight: 0, display: "flex", flexDirection: "column" } : undefined}>
              <HourlyToolbar className={hourlyHeaderInline ? "with-chart-head" : undefined} $isDarkMode={isDarkMode} $inline={effectiveHourlyViewMode !== "blocks"} $sticky={effectiveHourlyViewMode === "blocks" && !isCapturing}>
                {((left) => (hourlyHeaderInline ? <div className="hourly-left" ref={hourlyLeftRef}>{left}</div> : left))(<>
                {/* Вибір дня зліва, перемикач вигляду справа — в одному рядку */}
                {hourlyDayGroups.length > 1 && (() => {
                  const daySelect = (
                    <DaySelect
                      className="themed-picker day-picker"
                      $isDarkMode={isDarkMode}
                      value={selectedHourlyDay}
                      onChange={(event) => setSelectedHourlyDay(Number(event.target.value))}
                      aria-label={i18n.t("newsWeather.Weather.denPohodynnohoProhnozu")}
                    >
                      {hourlyDayGroups.map((group, index) => (
                        // Святкові дні — червоні, як дати в місячному прогнозі
                        <option key={group.label} value={index} style={holidayNameOn(groupIso(group)) ? { color: "#e5484d" } : undefined}>
                          {(isNarrowScreen && group.short) || group.title || group.label}
                        </option>
                      ))}
                    </DaySelect>
                  );
                  // Телефон — як було (там свої правила для select у ряду)
                  if (isNarrowScreen) return daySelect;
                  return (
                    <DaySelectWrap $isDarkMode={isDarkMode}>
                      <span className="day-ico" aria-hidden="true"><FaCalendarDays /></span>
                      {daySelect}
                    </DaySelectWrap>
                  );
                })()}
                {/* ПК: шапка графіка в тому ж потоці */}
                {hourlyHeaderInline && renderChartLegend(hourlyLegendItems)}
                {hourlyHeaderInline && (
                  <div className="hourly-chart-tools">
                    {renderChartActions("hourly", hourlyChartPanelRef)}
                  </div>
                )}
                </>)}
                {/* Блоки — гортання годин парами, як у 16 днях */}
                {effectiveHourlyViewMode === "blocks" && visibleHourly.length > 0 && (
                  <div className="hourly-pager">{renderHourlyPager()}</div>
                )}
                <div className="hourly-views" style={{ display: "flex", alignItems: "stretch", marginLeft: "auto" }}>
                  {(effectiveHourlyViewMode === "rows" || effectiveHourlyViewMode === "blocks") && renderRowsPickerButton()}
                  <ViewToggleGroup $isDarkMode={isDarkMode}>
                    <ViewToggleButton
                      $active={effectiveHourlyViewMode === "charts"}
                      $isDarkMode={isDarkMode}
                      onClick={() => canShowHourlyChart && pickChartsMode("hourly")}
                      disabled={!canShowHourlyChart}
                      aria-label={i18n.t("newsWeather.Weather.hrafiky")}
                      style={!canShowHourlyChart ? { opacity: 0.35, cursor: "not-allowed" } : undefined}
                      title={
                        hourlyChartAvailable
                          ? i18n.t("newsWeather.Weather.hrafiky")
                          : i18n.t("newsWeather.Weather.hrafikDostupnyiLysheNa")
                      }
                    >
                      <span className="ico"><BiLineChart size={18} /></span>
                      <small>{i18n.t("newsWeather.Weather.hrafiky")}</small>
                    </ViewToggleButton>
                    <ViewToggleButton
                      $active={effectiveHourlyViewMode === "blocks"}
                      $isDarkMode={isDarkMode}
                      onClick={() => setHourlyViewMode("blocks")}
                      aria-label={i18n.t("newsWeather.Weather.bloky")}
                      title={i18n.t("newsWeather.Weather.bloky")}
                    >
                      <span className="ico"><BiGridAlt size={18} /></span>
                      <small>{i18n.t("newsWeather.Weather.bloky")}</small>
                    </ViewToggleButton>
                    <ViewToggleButton
                      $active={effectiveHourlyViewMode === "rows"}
                      $isDarkMode={isDarkMode}
                      onClick={() => setHourlyViewMode("rows")}
                      aria-label={i18n.t("newsWeather.Weather.riadky")}
                      title={i18n.t("newsWeather.Weather.riadky")}
                    >
                      <span className="ico"><BiListUl size={18} /></span>
                      <small>{i18n.t("newsWeather.Weather.riadky")}</small>
                    </ViewToggleButton>
                  </ViewToggleGroup>
                </div>
              </HourlyToolbar>
              {/* Статус вибраного дня: свято, піст або коли наступне свято */}
              {hourlyDayIso && <HolidayStrip day={hourlyDayIso} todayIso={astroToday} isDarkMode={isDarkMode} />}

              {effectiveHourlyViewMode === "charts" ? (
                visibleHourly && visibleHourly.length > 0 && wrapFs("hourly", (
                  <div
                    ref={hourlyChartPanelRef}
                    style={{
                      position: "relative",
                      width: "100%",
                      minHeight: fullscreenChart === "hourly" ? (isCapturing ? `${window.innerHeight}px` : "100vh") : undefined,
                      ...(fullscreenChart === "hourly" ? pseudoPanelStyle : null),
                      padding: fullscreenChart === "hourly" ? "16px" : undefined,
                      boxSizing: "border-box",
                      background: fullscreenChart === "hourly"
                        ? isDarkMode ? "#000" : "#f5f5f5"
                        : "transparent",
                    }}
                  >
                    {!hourlyHeaderInline && renderHourlyChartHeader()}
                    <div style={{ position: "relative", width: "100%" }}>
                      <ChartScrollWrapper>
                        <ChartInnerContainer
                          $width={fullscreenChart === "hourly" ? `max(100%, ${hourlyChartWidth}px)` : hourlyChartWidth}
                          $height={fullscreenChart === "hourly" ? fsChartHeight(140) : hourlyChartHeight}
                        >
                          <Line
                            showLoading
                            key={`hourly-${fullscreenChart || "normal"}`}
                            ref={hourlyChartInstanceRef}
                            options={chartOptions}
                            data={hourlyChartData}
                            plugins={CHART_PLUGINS}
                          />
                        </ChartInnerContainer>
                      </ChartScrollWrapper>
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          width: "50px",
                          height: "calc(100% - 29px)",
                          background: isDarkMode ? "#000" : "#f5f5f5",
                          overflow: "hidden",
                          pointerEvents: "none",
                          display: fullscreenChart === "hourly" ? "none" : "block",
                        }}
                      >
                        <ChartInnerContainer $width={hourlyChartWidth} $height={hourlyChartHeight}>
                          <Line
                            options={{ ...chartOptions, plugins: { ...chartOptions.plugins, tooltip: { ...chartOptions.plugins.tooltip, enabled: chartTipsOn } } }}
                            data={hourlyChartData}
                          />
                        </ChartInnerContainer>
                      </div>
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          right: 0,
                          width: "50px",
                          height: "calc(100% - 29px)",
                          background: isDarkMode ? "#000" : "#f5f5f5",
                          overflow: "hidden",
                          pointerEvents: "none",
                          display: fullscreenChart === "hourly" ? "none" : "block",
                        }}
                      >
                        <div style={{ position: "absolute", top: 0, right: 0, width: `${hourlyChartWidth}px`, height: hourlyChartHeight }}>
                          <ChartInnerContainer $width={hourlyChartWidth} $height={hourlyChartHeight}>
                            <Line
                              options={{ ...chartOptions, plugins: { ...chartOptions.plugins, tooltip: { ...chartOptions.plugins.tooltip, enabled: chartTipsOn } } }}
                              data={hourlyChartData}
                            />
                          </ChartInnerContainer>
                        </div>
                      </div>
                    </div>
                    {renderColorScales(lineStyles.hourly.right)}
                  </div>
                ))
              ) : effectiveHourlyViewMode === "rows" ? (
                renderHourlyRows()
              ) : (
                renderHourlyBlocks()
              )}
            </div>
          )}

          {/* Прогноз на 16 днів */}
          {activeTab === "daily" && (
            <div style={dailyBlocksFitArea || rowsFit(effectiveDailyViewMode) ? { flex: "1 1 auto", minHeight: 0, display: "flex", flexDirection: "column" } : undefined}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  alignItems: "center",
                  gap: "8px",
                  flexWrap: "wrap",
                  // Телефон, блоки: картка дня — впритул під перемикачами, без проміжку
                  marginBottom: isNarrowScreen && effectiveDailyViewMode === "blocks" ? 0 : "6px",
                  flexShrink: 0,
                  // Таблиця (і блоки на телефоні): перемикачі й гортання днів липнуть зверху при
                  // прокрутці — картка дня вища за вкладку, а гортати треба й з її низу.
                  // Фон темний в обох темах — кнопки розраховані на темне фото (світлий текст неактивних)
                  ...((effectiveDailyViewMode === "table" || (isNarrowScreen && effectiveDailyViewMode === "blocks")) && !isCapturing && {
                    position: "sticky",
                    top: 0,
                    zIndex: 5,
                    // Телефон, блоки: знизу без поля — картка дня одразу під перемикачами
                    padding: effectiveDailyViewMode === "blocks" ? "4px 4px 0" : "4px 6px",
                    borderRadius: effectiveDailyViewMode === "blocks" ? 0 : "10px",
                    background: "rgba(10, 10, 18, 0.72)",
                    backdropFilter: "blur(6px)",
                  }),
                }}
              >
                {/* «По 2 дні» — гортання ліворуч у тому ж рядку, щоб нижній скролбар блоків був видно */}
                {effectiveDailyViewMode === "blocks" && dailyBlocksPaging > 0 && (
                  <div style={{ flex: "1 1 240px", minWidth: 0 }}>{renderDailyPager()}</div>
                )}
                <DailyViewsStrip>
                  {/* Вчорашній день — маленький перемикач-іконка (замість великого чекбокса) */}
                  {hasPastDay && (
                    <Tooltip content={showPastDay ? i18n.t("newsWeather.Weather.skhovatyVchorashniiDen") : i18n.t("newsWeather.Weather.pokazatyVchorashniiDen")} isDarkMode={isDarkMode}>
                      <ViewToggleGroup $isDarkMode={isDarkMode}>
                        <ViewToggleButton
                          type="button"
                          $active={showPastDay}
                          $isDarkMode={isDarkMode}
                          aria-pressed={showPastDay}
                          aria-label={i18n.t("newsWeather.Weather.pokazatyVchorashniiDen")}
                          onClick={() => setShowPastDay((v) => !v)}
                        >
                          <span className="ico"><BiHistory size={18} /></span>
                          <small>{i18n.t("newsWeather.ChartTools.yesterday")}</small>
                        </ViewToggleButton>
                      </ViewToggleGroup>
                    </Tooltip>
                  )}
                  {/* Дні 17–28 (тенденція EC46) — спільний перемикач для всіх карток */}
                  <Tooltip
                    content={showExtended ? i18n.t("newsWeather.Weather.extendedHide") : i18n.t("newsWeather.Weather.extendedShow")}
                    isDarkMode={isDarkMode}
                  >
                    <ViewToggleGroup $isDarkMode={isDarkMode}>
                      <ViewToggleButton
                        type="button"
                        $active={showExtended}
                        $isDarkMode={isDarkMode}
                        aria-pressed={showExtended}
                        aria-label={i18n.t("newsWeather.Weather.extendedShow")}
                        onClick={() => setPref(EXTENDED_DAYS_PREF, showExtended ? "false" : "true")}
                      >
                        <span className="ico"><BiCalendarPlus size={16} />28</span>
                        <small>{i18n.t("newsWeather.ChartTools.days")}</small>
                      </ViewToggleButton>
                    </ViewToggleGroup>
                  </Tooltip>
                  {/* Які свята показувати: за традицією та видом */}
                  <ViewToggleGroup $isDarkMode={isDarkMode}>
                    <ViewToggleButton
                      type="button"
                      $isDarkMode={isDarkMode}
                      aria-haspopup="dialog"
                      title={i18n.t("ui.HolidayPicker.title")}
                      onClick={openHolidayPicker}
                    >
                      <span className="ico"><BiParty size={18} /></span>
                      <small>{i18n.t("ui.HolidayPicker.open")}</small>
                    </ViewToggleButton>
                  </ViewToggleGroup>
                  {(effectiveDailyViewMode === "rows" || effectiveDailyViewMode === "blocks") && renderRowsPickerButton()}
                  <ViewToggleGroup $isDarkMode={isDarkMode}>
                    <ViewToggleButton
                      $active={effectiveDailyViewMode === "charts"}
                      $isDarkMode={isDarkMode}
                      onClick={() => pickChartsMode("daily")}
                      title={i18n.t("newsWeather.Weather.hrafiky")}
                    >
                      <span className="ico"><BiLineChart size={18} /></span>
                      <small>{i18n.t("newsWeather.Weather.hrafiky")}</small>
                    </ViewToggleButton>
                    <ViewToggleButton
                      $active={effectiveDailyViewMode === "table"}
                      $isDarkMode={isDarkMode}
                      onClick={() => setDailyViewMode("table")}
                      title={i18n.t("newsWeather.Weather.tablytsia")}
                    >
                      <span className="ico"><BiTable size={18} /></span>
                      <small>{i18n.t("newsWeather.Weather.tablytsia")}</small>
                    </ViewToggleButton>
                    <ViewToggleButton
                      $active={effectiveDailyViewMode === "blocks"}
                      $isDarkMode={isDarkMode}
                      onClick={() => setDailyViewMode("blocks")}
                      title={i18n.t("newsWeather.Weather.bloky")}
                    >
                      <span className="ico"><BiGridAlt size={18} /></span>
                      <small>{i18n.t("newsWeather.Weather.bloky")}</small>
                    </ViewToggleButton>
                    <ViewToggleButton
                      $active={effectiveDailyViewMode === "rows"}
                      $isDarkMode={isDarkMode}
                      onClick={() => setDailyViewMode("rows")}
                      title={i18n.t("newsWeather.Weather.riadky")}
                    >
                      <span className="ico"><BiListUl size={18} /></span>
                      <small>{i18n.t("newsWeather.Weather.riadky")}</small>
                    </ViewToggleButton>
                  </ViewToggleGroup>
                </DailyViewsStrip>
              </div>

              {effectiveDailyViewMode === "charts" ? (
                <>
                  <div ref={dailyHeaderRef} style={{
                    ...chartHeaderRowStyle,
                    position: "sticky",
                    top: 0,
                    padding: "6px 8px",
                    background: isDarkMode ? "rgba(0, 0, 0, 0.7)" : "rgba(255, 255, 255, 0.7)",
                    backdropFilter: "blur(4px)",
                    borderBottom: "1px solid #ffb36c",
                    zIndex: 10,
                  }}>
                    {renderChartLegend([
                      { key: "day", label: i18n.t("newsWeather.Weather.den4"), color: "#ffb36c", icon: <FaSun /> },
                      { key: "night", label: i18n.t("newsWeather.Weather.nich4"), color: "#ff1493", icon: <BsMoonStarsFill /> },
                      { key: "wind", label: rightMeta.label, color: rightMeta.color, icon: rightMeta.icon, on: dailyRightOn, onToggle: () => setDailyRightOn((v) => !v) },
                    ], dailyHeaderWrapped ? renderTrendButton() : null)}
                    {renderChartHeaderTools("daily", dailyChartPanelRef, null, dailyHeaderWrapped)}
                  </div>
                  {wrapFs("daily", (
                  <div
                    ref={dailyChartPanelRef}
                    style={{
                      position: "relative",
                      width: "100%",
                      minHeight: fullscreenChart === "daily" ? (isCapturing ? `${window.innerHeight}px` : "100vh") : undefined,
                      ...(fullscreenChart === "daily" ? pseudoPanelStyle : null),
                      padding: fullscreenChart === "daily" ? "16px" : undefined,
                      boxSizing: "border-box",
                      background: fullscreenChart === "daily"
                        ? isDarkMode ? "#000" : "#f5f5f5"
                        : "transparent",
                    }}
                  >
                    {fullscreenChart === "daily" && renderChartHeader("daily", dailyChartPanelRef, [
                      { key: "day", label: i18n.t("newsWeather.Weather.den4"), color: "#ffb36c", icon: <FaSun />, gradient: true },
                      { key: "night", label: i18n.t("newsWeather.Weather.nich4"), color: "#ff1493", icon: <BsMoonStarsFill />, gradient: true },
                      { key: "wind", label: rightMeta.label, color: rightMeta.color, icon: rightMeta.icon, on: dailyRightOn, onToggle: () => setDailyRightOn((v) => !v) },
                    ], null, dailyFsHeaderRef, dailyFsHeaderWrapped)}
                    <div style={{ position: "relative", width: "100%" }}>
                      <ChartScrollWrapper ref={dailyChartRef}>
                        <ChartInnerContainer
                          $width={fullscreenChart === "daily" ? `max(100%, ${dailyChartWidth}px)` : dailyChartWidth}
                          $height={fullscreenChart === "daily" ? fsChartHeight(170) : defaultChartHeight}
                        >
                          <Line
                            key={`daily-${fullscreenChart || "normal"}`}
                            ref={dailyChartInstanceRef}
                            options={dailyChartOptions}
                            data={dailyChartData}
                            plugins={CHART_PLUGINS}
                          />
                        </ChartInnerContainer>
                      </ChartScrollWrapper>
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          width: "50px",
                          height: "calc(100% - 29px)",
                          background: isDarkMode ? "#000" : "#f5f5f5",
                          overflow: "hidden",
                          pointerEvents: "none",
                          display: fullscreenChart === "daily" ? "none" : "block",
                        }}
                      >
                        <ChartInnerContainer $width={1300} $height={defaultChartHeight}>
                          <Line
                            options={{ ...dailyChartOptions, plugins: { ...dailyChartOptions.plugins, tooltip: { ...dailyChartOptions.plugins.tooltip, enabled: chartTipsOn } } }}
                            data={dailyChartData}
                          />
                        </ChartInnerContainer>
                      </div>
                      <div
                        style={{
                          position: "absolute",
                          top: 0,
                          right: 0,
                          width: "50px",
                          height: "calc(100% - 29px)",
                          background: isDarkMode ? "#000" : "#f5f5f5",
                          overflow: "hidden",
                          pointerEvents: "none",
                          display: fullscreenChart === "daily" || !dailyRightOn ? "none" : "block",
                        }}
                      >
                        <div style={{ position: "absolute", top: 0, right: 0, width: "1300px", height: defaultChartHeight }}>
                          <ChartInnerContainer $width={1300} $height={defaultChartHeight}>
                            <Line
                              options={{ ...dailyChartOptions, plugins: { ...dailyChartOptions.plugins, tooltip: { ...dailyChartOptions.plugins.tooltip, enabled: chartTipsOn } } }}
                              data={dailyChartData}
                            />
                          </ChartInnerContainer>
                        </div>
                      </div>
                    </div>
                    {renderColorScales(dailyRightOn ? lineStyles.daily.right : { dangerColor: false })}
                  </div>
                  ))}
                </>
              ) : effectiveDailyViewMode === "table" ? (
                renderDailyTable()
              ) : showExtended && (dailyBlocksFitArea || rowsFit(effectiveDailyViewMode)) ? (
                // Сезонний огляд під 28 днями не стискає «Рядки» й «Блоки»: вони на всю вкладку, огляд — нижче, у прокрутці
                <div style={{ flex: "0 0 calc(100% - 56px)", minHeight: 0, display: "flex", flexDirection: "column" }}>
                  {effectiveDailyViewMode === "rows" ? renderDailyRows() : renderDailyBlocks()}
                </div>
              ) : effectiveDailyViewMode === "rows" ? (
                renderDailyRows()
              ) : (
                renderDailyBlocks()
              )}
              {/* Разом із 28 днями — уявлення про пору року: цей місяць і 2 наступні */}
              {showExtended && (
                <SeasonalOutlook
                  lat={card.lat}
                  lon={card.lon}
                  todayIso={localNowKey(card.utcOffsetSeconds).slice(0, 10)}
                  units={units}
                  isDarkMode={isDarkMode}
                />
              )}
            </div>
          )}

          {/* Смарт-прогноз (експертні правила) */}
          {activeTab === "ai" && (
            <Suspense fallback={<div style={{ minHeight: "260px" }} aria-busy="true" />}>
              <SmartForecastTab
                card={card}
                unit={unit}
                fmt={fmt}
                isDarkMode={isDarkMode}
                isNarrowScreen={isNarrowScreen}
                forecastTimeString={forecastTimeString}
                openSections={openRuleSections}
                setOpenSections={setOpenRuleSections}
                onOpenReport={() => setIsAiModalOpen(true)}
              />
            </Suspense>
          )}

          {/* Астрокалендар: повні, молодики, затемнення, ретроградний Меркурій */}
          {activeTab === "astro" && (
            <Suspense fallback={<div style={{ minHeight: "260px" }} aria-busy="true" />}>
              <AstroCalendar
                lat={card.lat}
                lon={card.lon}
                timeZone={card.timeZone}
                utcOffsetSeconds={card.utcOffsetSeconds}
                todayIso={astroToday}
                isDarkMode={isDarkMode}
              />
            </Suspense>
          )}

          {/* Архів погоди: помісячні підсумки за ~14 місяців (Open-Meteo Archive) */}
          {activeTab === "archive" && (
            <Suspense fallback={<div style={{ minHeight: "260px" }} aria-busy="true" />}>
            <div>
              <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "6px" }}>
                <ViewToggleGroup $isDarkMode={isDarkMode}>
                  {[
                    { key: "charts", icon: <BiLineChart size={18} />, title: i18n.t("newsWeather.Weather.hrafiky") },
                    { key: "table", icon: <BiTable size={18} />, title: i18n.t("newsWeather.Weather.tablytsia") },
                    { key: "rows", icon: <BiListUl size={18} />, title: i18n.t("newsWeather.Weather.riadky") },
                  ].map((m) => (
                    <ViewToggleButton
                      key={m.key}
                      $active={effectiveArchiveViewMode === m.key}
                      $isDarkMode={isDarkMode}
                      onClick={() => (m.key === "charts" ? pickChartsMode("archive") : setArchiveViewMode(m.key))}
                      title={m.title}
                    >
                      <span className="ico">{m.icon}</span>
                      <small>{m.title}</small>
                    </ViewToggleButton>
                  ))}
                </ViewToggleGroup>
              </div>
              {/* У графіках рекорди стоять у шапці графіка, тут — для таблиці й рядків */}
              {archiveMonths && effectiveArchiveViewMode !== "charts" && (
                <div style={{ marginBottom: "6px" }}>
                  <ArchiveRecords months={archiveMonths} fmt={fmt} formatTemp={formatTemp} isDarkMode={isDarkMode} />
                </div>
              )}
              {!archiveMonths ? (
                <ArchiveStatus error={archiveState.error} retry={archiveState.retry} isDarkMode={isDarkMode} />
              ) : effectiveArchiveViewMode === "charts" ? (
                renderArchiveChart()
              ) : (
                <WeatherArchive months={archiveMonths} viewMode={effectiveArchiveViewMode} fmt={fmt} formatTemp={formatTemp} isDarkMode={isDarkMode} />
              )}
              {/* Погода на свята (Новий рік, Різдво, Великдень) за останні роки — окремий запит до архіву */}
              <div style={{ marginTop: "6px" }}>
                <HolidayWeather lat={card.lat} lon={card.lon} fmt={fmt} formatTemp={formatTemp} isDarkMode={isDarkMode} />
              </div>
            </div>
            </Suspense>
          )}

        </TabContentArea>
          </MainBannerArea>

          <SideCardsColumn>
            <SideCardItem
              $active={activeTab === "current"}
              $bgImg={cityImage || card.cityImage}
              onClick={() => setActiveTab("current")}
            >
              <div style={SIDE_CARD_INNER_STYLE}>
                {/* Погодна іконка трохи більша, щоб на око була як інші;
                    від'ємний відступ не дає плитці вирости */}
                <div style={{ ...SIDE_CARD_ICON_STYLE, fontSize: "26px", margin: "-3px 0" }}>
                  <WeatherIcon isDarkMode={isDarkMode} item={card.current} />
                </div>
                <div style={SIDE_CARD_TEXT_STYLE}>
                  <NameCardItem $active={activeTab === "current"}>{i18n.t("newsWeather.Weather.zaraz2")} {formatTemp(card.current?.temp)}{tempSpreadLabel && (<span style={{ marginLeft: "4px", fontSize: "0.75em", fontWeight: 500, color: "#9aa4b2" }} title={tempSpreadTitle}>({tempSpreadLabel})</span>)}</NameCardItem>
                  <SubNameCardItem $active={activeTab === "current"}>{i18n.t("newsWeather.Weather.vidchuvaietsia")} {formatTemp(card.current?.feels_like)}</SubNameCardItem>
                </div>
              </div>
            </SideCardItem>
            <SideCardItem
              $active={activeTab === "hourly"}
               $bgImg={daynight}
              onClick={() => setActiveTab("hourly")}
            >
              <div style={SIDE_CARD_INNER_STYLE}>
                <div style={{ ...SIDE_CARD_ICON_STYLE, color: "#ffb36c" }}><BiLineChart /></div>
                <div style={SIDE_CARD_TEXT_STYLE}>
                  <NameCardItem $active={activeTab === "hourly"}>{i18n.t("newsWeather.Weather.hodynna72h")}</NameCardItem>
                  <SubNameCardItem $active={activeTab === "hourly"}>{i18n.t("newsWeather.Weather.detalno72hDaliDo")}</SubNameCardItem>
                </div>
              </div>
            </SideCardItem>

            <SideCardItem
              $active={activeTab === "daily"}
              onClick={() => setActiveTab("daily")}
              $bgImg={daysthunders}
            >
              <div style={SIDE_CARD_INNER_STYLE}>
                <div style={{ ...SIDE_CARD_ICON_STYLE, color: "#ff1493" }}><FaCalendarPlus /></div>
                <div style={SIDE_CARD_TEXT_STYLE}>
                  <NameCardItem $active={activeTab === "daily"}>{i18n.t("newsWeather.Weather.prohnozNa16Dniv2")}</NameCardItem>
                  <SubNameCardItem $active={activeTab === "daily"}>{i18n.t("newsWeather.Weather.bundiuchyiHrafik")}</SubNameCardItem>
                </div>
              </div>
            </SideCardItem>

            <SideCardItem
              $active={activeTab === "ai"}
              $bgImg={smartThumb}
              onClick={() => setActiveTab("ai")}
            >
              {/* Як «Налаштування»: іконка по черзі стає іконкою розділу Смарт-прогнозу,
                  а підпис — коротким фактом із нього (дані вже є в картці, без важкого модуля правил) */}
              <SettingsTileContent
                active={activeTab === "ai"}
                title={i18n.t("newsWeather.Weather.smartProhnoz")}
                idleIcon={BiLineChart}
                idleColor="#00eeff"
                idleText={i18n.t("newsWeather.Weather.ekspertniPravyla")}
                steps={smartTileSteps}
              />
            </SideCardItem>

            <SideCardItem $active={activeTab === "astro"} $bgImg={astroThumb} onClick={() => setActiveTab("astro")}>
              <div style={SIDE_CARD_INNER_STYLE}>
                <div style={SIDE_CARD_ICON_STYLE}><MoonPhaseIcon phase={moonToday?.phase} size={20} /></div>
                <div style={SIDE_CARD_TEXT_STYLE}>
                  <NameCardItem $active={activeTab === "astro"}>{i18n.t("astro.calendarTitle")}</NameCardItem>
                  <SubNameCardItem $active={activeTab === "astro"}>{moonToday?.name}</SubNameCardItem>
                </div>
              </div>
            </SideCardItem>

            <SideCardItem
              $active={activeTab === "archive"}
              $bgImg={archiveThumb}
              onClick={() => setActiveTab("archive")}
            >
              <div style={SIDE_CARD_INNER_STYLE}>
                <div style={{ ...SIDE_CARD_ICON_STYLE, color: "#a3e635" }}><BiHistory /></div>
                <div style={SIDE_CARD_TEXT_STYLE}>
                  <NameCardItem $active={activeTab === "archive"}>{i18n.t("newsWeather.WeatherArchive.sideTitle")}</NameCardItem>
                  <SubNameCardItem $active={activeTab === "archive"}>{i18n.t("newsWeather.WeatherArchive.sideSub")}</SubNameCardItem>
                </div>
              </div>
            </SideCardItem>

            {/* Налаштування — відкриває те саме меню, що й шестерня вгорі */}
            <SideCardItem
              $active={isDropdownOpen && !isDropdownClosing}
              role="button"
              aria-label={i18n.t("newsWeather.Weather.nalashtuvanniaKartky")}
              onClick={() => {
                if (isDropdownOpen) handleCloseDropdown();
                else setIsDropdownOpen(true);
              }}
            >
              <SettingsTileContent
                active={isDropdownOpen && !isDropdownClosing}
                steps={[
                  {
                    Icon: MdStraighten,
                    color: "#ffb36c",
                    text: i18n.t("newsWeather.Weather.odynytsi", { v0: tempLabel(units.temp), v1: windLabel(units.wind) }),
                  },
                  { Icon: BiImageAlt, color: "#7dd3fc", text: i18n.t("newsWeather.Weather.zminytyFon") },
                  { Icon: FaCalendarPlus, color: "#ff1493", text: i18n.t("newsWeather.Weather.svoiDatyISviata") },
                  { Icon: BiEdit, color: "#a3e635", text: i18n.t("newsWeather.Weather.zminytyNazvu") },
                  {
                    Icon: cardAlertsOn ? MdNotificationsActive : MdNotificationsOff,
                    color: "#facc15",
                    text: i18n.t("newsWeather.Weather.spovishchennia", { v0: cardAlertsOn ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk") }),
                  },
                  // Решта пунктів меню ⚙ — у тому ж порядку, що й у вкладках меню, зі станом
                  {
                    Icon: isAiAttached ? FiMinus : FiPlus,
                    color: "#f472b6",
                    text: isAiAttached ? i18n.t("ui.aiAttachments.vidkripytyVidShi") : i18n.t("newsWeather.Weather.prykripytyDoShi"),
                  },
                  {
                    Icon: BiGridAlt,
                    color: "#00eeff",
                    text: `${i18n.t("newsWeather.Weather.vyhliadZaraz")} ${isSimpleView ? i18n.t("newsWeather.Weather.vyhliadProstyi") : i18n.t("newsWeather.Weather.vyhliadDokladnyi")}`,
                  },
                  {
                    Icon: BiGridAlt,
                    color: "#7dd3fc",
                    text: i18n.t("newsWeather.Weather.nowTilesTitle", { n: shownNowTilesCount, total: NOW_TILE_OPTIONS.length }),
                  },
                  ...(card.isMain
                    ? [{
                        Icon: BiCurrentLocation,
                        color: isLocationEnabled ? "#22c55e" : "#9ca3af",
                        text: isLocationEnabled ? i18n.t("newsWeather.Weather.gpsUvimk") : i18n.t("newsWeather.Weather.gpsVymk"),
                      }]
                    : []),
                  { Icon: BiPalette, color: "#c084fc", text: i18n.t("newsWeather.Weather.stylHrafika") },
                  ...(totalCards > 1 && !isNarrowScreen
                    ? [{
                        Icon: MdSwapHoriz,
                        color: "#38bdf8",
                        text: `${i18n.t("newsWeather.Weather.strilkyHortannia")} ${carouselArrowsOn ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk")}`,
                      }]
                    : []),
                  ...(totalCards > 1
                    ? [{
                        Icon: MdFormatListNumbered,
                        color: "#a3e635",
                        text: `${i18n.t("newsWeather.Weather.nomeryKartok")} ${carouselNumbersOn ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk")}`,
                      }]
                    : []),
                  {
                    Icon: MdAutorenew,
                    color: "#00eeff",
                    text: `${i18n.t("newsWeather.Weather.avtoperemykanniaVkladok")}: ${tabAutoplaySeconds > 0 ? i18n.t("newsWeather.Weather.uvimk") : i18n.t("newsWeather.Weather.vymk")}`,
                  },
                  {
                    Icon: MdWbTwilight,
                    color: "#fb923c",
                    text: `${i18n.t("newsWeather.Weather.rankovyiProhnozO")} ${MORNING_BRIEF_HOUR}:00${isMorningCard ? " ✓" : ""}`,
                  },
                ]}
              />
            </SideCardItem>

            {/* Сховати/показати бокову панель міст (з планшета вона є завжди) */}
            {(
              <SideCardItem
                $active={!isCitySidebarHidden}
                role="button"
                aria-pressed={!isCitySidebarHidden}
                aria-label={isCitySidebarHidden ? i18n.t("newsWeather.Weather.pokazatyPanelMist") : i18n.t("newsWeather.Weather.skhovatyPanelMist")}
                onClick={() =>
                  setPref(CITY_SIDEBAR_HIDDEN_KEY, isCitySidebarHidden ? "false" : "true")
                }
              >
                <div style={SIDE_CARD_INNER_STYLE}>
                  <div style={{ ...SIDE_CARD_ICON_STYLE, color: "#fc7a00" }}>
                    <BiSidebar />
                  </div>
                  <div style={SIDE_CARD_TEXT_STYLE}>
                    <NameCardItem $active={!isCitySidebarHidden}>
                      {isCitySidebarHidden ? i18n.t("newsWeather.Weather.pokazatyPanel") : i18n.t("newsWeather.Weather.skhovatyPanel")}
                    </NameCardItem>
                    <SubNameCardItem $active={!isCitySidebarHidden}>
                      {i18n.t("newsWeather.Weather.spysokMistZliva")}
                    </SubNameCardItem>
                  </div>
                </div>
              </SideCardItem>
            )}
          </SideCardsColumn>
        </DesktopLayoutWrapper>
      </WeatherCard>

      <ModalSuspense
        active={isAiModalOpen || isCustomDatesModalOpen || !!styleModalChart || isUnitsModalOpen || isBgModalOpen || !!shareTurkey}
        onCancel={() => {
          setIsAiModalOpen(false);
          setIsCustomDatesModalOpen(false);
          setStyleModalChart(null);
          setIsUnitsModalOpen(false);
          setIsBgModalOpen(false);
          setShareTurkey(null);
        }}
      >
      {isAiModalOpen && (
        <SmartReport
          card={card}
          unit={unit}
          forecastTimeString={forecastTimeString}
          isDarkMode={isDarkMode}
          onClose={() => setIsAiModalOpen(false)}
        />
      )}


      {isCustomDatesModalOpen && (
        <CustomDatesModal
          isDarkMode={isDarkMode}
          currentCardId={card.id}
          onClose={() => setIsCustomDatesModalOpen(false)}
        />
      )}

      {styleModalChart && (
        <ChartStyleModal
          title={styleModalChart === "hourly" ? i18n.t("newsWeather.Weather.stylLiniiPohodynnyiHrafik") : styleModalChart === "archive" ? i18n.t("newsWeather.WeatherArchive.title") : i18n.t("newsWeather.Weather.stylLiniiHrafikNa")}
          lines={
            styleModalChart === "archive"
              ? [
                  { key: "day", label: i18n.t("newsWeather.Weather.den4"), color: "#ffb36c", icon: <FaSun /> },
                  { key: "night", label: i18n.t("newsWeather.Weather.nich4"), color: "#ff1493", icon: <BsMoonStarsFill /> },
                  { key: "right", label: archiveMeta.label, color: archiveMeta.color, icon: archiveMeta.icon, wind: archiveRightMetric === "wind" },
                  { key: "trendDay", label: i18n.t("newsWeather.Weather.trendDnia"), color: "#ffb36c", icon: <BiTrendingUp />, trend: true },
                  { key: "trendNight", label: i18n.t("newsWeather.Weather.trendNochi"), color: "#ff1493", icon: <BiTrendingUp />, trend: true },
                ]
              : styleModalChart === "hourly"
              ? [
                  { key: "temp", label: i18n.t("newsWeather.Weather.temperatura"), color: "#ffb36c", icon: <BsThermometerSun /> },
                  { key: "right", label: rightMeta.label, color: rightMeta.color, icon: rightMeta.icon, autoFill: rightMetric === "precip", wind: rightMetric === "wind" },
                ]
              : [
                  { key: "day", label: i18n.t("newsWeather.Weather.den4"), color: "#ffb36c", icon: <FaSun /> },
                  { key: "night", label: i18n.t("newsWeather.Weather.nich4"), color: "#ff1493", icon: <BsMoonStarsFill /> },
                  { key: "right", label: rightMeta.label, color: rightMeta.color, icon: rightMeta.icon, wind: rightMetric === "wind" },
                  { key: "trendDay", label: i18n.t("newsWeather.Weather.trendDnia"), color: "#ffb36c", icon: <BiTrendingUp />, trend: true },
                  { key: "trendNight", label: i18n.t("newsWeather.Weather.trendNochi"), color: "#ff1493", icon: <BiTrendingUp />, trend: true },
                ]
          }
          styles={lineStyles[styleModalChart]}
          onChange={(lineKey, patch) => changeLineStyle(styleModalChart, lineKey, patch)}
          onApplyAll={(patch) => applyLineStyleToAll(styleModalChart, patch)}
          onReset={() => resetLineStyles(styleModalChart)}
          allCards={globalLineStyles}
          onToggleAllCards={toggleGlobalLineStyles}
          isDarkMode={isDarkMode}
          onClose={() => setStyleModalChart(null)}
        />
      )}

      {isUnitsModalOpen && (
        <UnitsModal
          units={units}
          onChange={changeUnits}
          allCards={unitsGlobal}
          onToggleAllCards={toggleUnitsGlobal}
          isDarkMode={isDarkMode}
          onClose={() => setIsUnitsModalOpen(false)}
        />
      )}

      {isBgModalOpen && (
        <WeatherBgModal
          locationName={card.locationName}
          bgMode={bgMode}
          onSelect={handleChangeBackground}
          onClose={() => setIsBgModalOpen(false)}
        />
      )}

      {shareTurkey && (
        <ShareWeatherModal
          card={card}
          placeName={displayPlace(card.locationName, shortNames)}
          fmt={fmt}
          turkeySvg={shareTurkey.svg}
          isDarkMode={isDarkMode}
          onClose={() => setShareTurkey(null)}
        />
      )}
      </ModalSuspense>
    </div>
  );
};
export default WeatherCardComponent;
