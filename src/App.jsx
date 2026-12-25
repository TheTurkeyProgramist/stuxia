// Міста для тесту: Дубай (>30°C), Якутськ (<-30°C), Кейптаун (вітер >10 м/с). Графік have погодинну перевірку вітру та деталізовані причини небезпеки в підказках.
import React, {
  useState,
  useEffect,
  useCallback,
  memo,
  Suspense,
  useMemo,
  useRef,
  useLayoutEffect,
  lazy,
} from "react";
import styled, { keyframes, css, createGlobalStyle } from "styled-components";
import { setHour12 } from "./utils/timeFormat.js";
import { useHoldReorder } from "./utils/useHoldReorder.js";
import { swapIds } from "./components/ClimateMap/sourceDockOrder.js";
import MapPlaceholder from "./components/ClimateMap/MapPlaceholder.jsx";
import { CARD_ADD_EVENT, CARD_FIND_EVENT, CARD_OPEN_EVENT } from "./components/ClimateMap/styxiaCardEvents.js";
import localforage from "localforage";
import CardBgThumb from "./components/Weather/CardBgThumb";
import { ensureUniqueCardBgs } from "./components/Weather/cardBgUnique";
import { getPref, setPref, removePref } from "./utils/prefsStore.js";
import { useTurkeyLive, useTurkeyLiveEnabled } from "./utils/turkey/useTurkeyLive.js";
import {
  notifyWeatherHazardsLocal,
  isWeatherAlertsEnabled,
  isCardWeatherAlertsOn,
} from "./utils/emergencyAlerts.js";
import {
  FULL_REFRESH_MS,
  REFRESH_RETRY_MS,
  applyLightCurrent,
  buildLightCurrentUrl,
  pickRefreshKind,
} from "./utils/weatherRefresh.js";
import { buildForecastUrl, buildSeasonalUrl } from "./utils/openMeteoUrls.js";
import { findServerCity } from "./utils/serverCities.js";
import { fetchServerForecast, fetchServerNow, fetchServerSeasonal } from "./utils/serverWeather.js";
import {
  initPushNotifications,
  isPushSubscribed,
  setPushPlaces,
} from "./utils/pushNotifications.js";
import {
  claimPendingReferral,
  trackInviteeActivity,
  BADGES,
  INVITE_ACTIVE_DAYS,
} from "./utils/referral.js";
import { GiSnowing } from "react-icons/gi";
import { TbCloudOff } from "react-icons/tb";
import { MdPlace, MdWarning, MdDragIndicator } from "react-icons/md";
import WeatherViewOffer, { canOfferWeatherView } from "./components/DominoTutorial/WeatherViewOffer.jsx";
import { buildYesterdayTemps } from "./utils/yesterdayDiff.js";
import { getEagerChunk, loadWeather } from "./utils/eagerChunks.js";
import { lazyWithRetry } from "./utils/lazyWithRetry.js";
import { modalLoaders } from "./utils/modalChunks.js";
import { ModalSuspense } from "./components/Loader/ModalLoading.jsx";
import { setCommandHost, OPEN_HERO_MODAL_EVENT } from "./components/Commands/commandHost.js";
import { OPEN_INFORMER_EVENT } from "./utils/informerEvents.js";
import { OPEN_HOLIDAY_PICKER_EVENT } from "./utils/holidayPrefs.js";
//import { useSelector } from "react-redux";
// Картка погоди (~90 КБ) — окремим файлом. Телефон: після першого показу сторінки (поки вантажиться,
// на її місці WeatherCardSkeleton тієї ж висоти). ПК: уже завантажена до першого малювання (eagerChunks.js)
const LazyWeatherCard = lazy(loadWeather);
const WeatherCardComponent = (props) => {
  const EagerWeatherCard = getEagerChunk("Weather");
  return EagerWeatherCard ? <EagerWeatherCard {...props} /> : <LazyWeatherCard {...props} />;
};
import {
  AihelpTitle,
  CARD_BG_CHANGE_EVENT,
  DEFAULT_CARD_BG,
} from "./components/Weather/weatherShared.js";
import { loadFirebase } from "./firebaseLazy.js";
import fogBackground from "./media/backgrounds/scenes/foggy-forest-loader.webp";
import userDefault from "./media/ui/user-placeholder.webp";
import turkeys from "./media/turkeys/kate.webp";
// Ресурси для фонового завантаження кат-сцени
import startImage from "./media/backgrounds/scenes/foggy-forest-loader.webp";
import {
  assetMap,
  songAiKnowledge,
} from "./components/MusicPhoto/MusicPhoto.assets.jsx";
import { DEFAULT_SITE_SECTIONS } from "./components/Header/Menu.jsx";
import { BASE_BG_TRACKS } from "./utils/bgMusicCatalog";
import { useBgMusicSuspended } from "./utils/bgMusicSuspend";
import axios from "axios";
import "./App.css";
import Header from "./components/Header/Header.jsx";
// Довідник авторів (~10 КБ gzip) — лише при відкритті
// Модалки: повторні спроби завантаження + попереднє завантаження з кнопок шапки (utils/modalChunks.js)
const AuthorsDirectoryModal = lazyWithRetry(modalLoaders.authors);
import SupportBanner from "./components/Support/SupportBanner.jsx";
import { notifySupportMoment } from "./components/Support/supportNudge.js";
import Hero from "./components/Hero/Hero.jsx";
import HeroClock from "./components/Hero/HeroClock.jsx";
import { DecoratorProvider } from "./components/Decorator/DecoratorContext.jsx";
import { sanitizeWeatherCards } from "./utils/weatherPersistence.js";
import { IoThunderstorm, IoRainy } from "react-icons/io5";
import DecoratorOverlay from "./components/Decorator/DecoratorOverlay.jsx";
import SiteContextMenu from "./components/SiteContextMenu.jsx";
import { analyzeSearchQuery } from "./utils/searchAnalyzer.js";
import { findCityInDatabase, getCitySeoLocalized, getCityPagePath } from "./utils/citiesDatabase.js";
import { FaSmog } from "react-icons/fa6";
import { FaSun, FaCloudSun } from "react-icons/fa";
import { BsMoonStarsFill, BsLightningChargeFill } from "react-icons/bs";
import { FaCloudMoonRain, FaCloudMoon } from "react-icons/fa";
import { LiaCloudSunRainSolid, LiaCloudMoonRainSolid, LiaCloudSunSolid } from "react-icons/lia";
import { stripSecrets } from "./utils/passwordHash";
import { syncClock } from "./utils/serverClock";
import { useLanguageEffect } from "./i18n/useI18nHelpers.js";
import i18n from "./i18n/i18n.js";
import {
  getWeatherIcon,
  getWeatherSummaryText,
  formatShortDate,
  formatWeekdayShort,
  formatDayMonth,
  relocalizeCard,
} from "./utils/weatherText.js";
import toast from "react-hot-toast";
import {
  SETTINGS_SYNC_DAILY_LIMIT,
  SETTINGS_SYNC_COUNTER_KEY,
  SETTINGS_SYNC_PENDING_KEY,
  SETTINGS_SYNC_DEBOUNCE_MS,
  getTodayKey,
  countForToday,
  toDayKey,
  stableStringify,
  toFirestoreSafe,
} from "./utils/settingsSync";
import { MAX_CUSTOM_WEATHER_CARDS } from "./utils/ownLimits";
import { SOURCES_CHANGED_EVENT, readLocalSources, clearSourcesPending, mergeSourcesFromCloud } from "./utils/sourcesSync";
import {
  CLOUD_LIMITS,
  usedTodayFromCloud,
  writeWithDailyCounter,
} from "./utils/cloudCounter";
import { AnimatePresence, MotionConfig, motion, Reorder, useDragControls } from "framer-motion";
import { useAnimationsDisabled } from "./utils/animationsPref";
import MapScrollButton from "./components/MapScrollButton";
import { displayPlace, useShortPlaceNames } from "./utils/placeName.js";
import {
  useBeta,
  setBetaOn,
  usePrefValue,
  togglePrefFlag,
  CITY_SIDEBAR_HIDDEN_KEY,
  CAROUSEL_ARROWS_HIDDEN_KEY,
  CAROUSEL_NUMBERS_HIDDEN_KEY,
} from "./utils/betaFeatures";
import GpsCardReturnDialog from "./components/Weather/GpsCardReturnDialog.jsx";
import { aggregateHourlyByDay } from "./utils/dailyAggregates";
import {
  buildConsensusUrl,
  blendWithConsensus,
  blendCurrentWithConsensus,
} from "./utils/weatherConsensus";
import { deriveFromHourly } from "./utils/openMeteoDerive";
import { getStykhiiaFont } from "./utils/stykhiiaFont";
import { getFontPackId, ensureFontPack } from "./utils/customFonts";
import { FaMagnifyingGlass, FaGripVertical, FaArrowsUpDown, FaTrashCan, FaXmark, FaEyeSlash } from "react-icons/fa6";
import { LOADING_PHRASES } from "./utils/funPhrases";
import { useFunPhrases } from "./i18n/useFunPhrases.js";
// Вартість однієї картки в квоті Open-Meteo (виміряно заголовком X-RateLimit-Cost, 17.11.2026):
//   основний прогноз 3,64 + консенсус 4 моделей 3,2 + сезонний 1,51 = 8,35 «виклику» при першому
//   відкритті (до 21.11.2026 було 7 моделей: консенсус 5,6, разом 10,75); далі — повне
//   оновлення (6,84; було 9,24) раз на ~3 год і легке «зараз» (1,0) щогодини,
//   і лише для карток, які видно (див. utils/weatherRefresh.js). Геокодер у ліміт не рахується.
// Ліміт рахується на IP відвідувача: 600/хв, 5 000/год, 10 000/добу.
const WEATHER_CACHE_TTL_MS = 10 * 60 * 1000;
// Консенсус — найдорожчий запит до Open-Meteo (3,2 «виклику»: 32 ряди), а моделі оновлюються
// раз на 3–6 год, тож живе стільки ж, скільки повне оновлення картки (2:55): на ньому
// повне оновлення бере свіжі моделі, а легке «зараз» між ними — змішує з цим кешем.
const CONSENSUS_CACHE_TTL_MS = FULL_REFRESH_MS;
const consensusCacheKey = (lat, lon) =>
  `om_consensus_v1_${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;

// Для легкого оновлення: лише кеш, без мережі (до 6 год — ще краще за чистий best_match)
const readCachedConsensus = async (lat, lon) => {
  try {
    const cached = await localforage.getItem(consensusCacheKey(lat, lon));
    return cached?.data && Date.now() - cached.time < 2 * FULL_REFRESH_MS ? cached.data : null;
  } catch {
    return null;
  }
};

// Прогнози 4 незалежних моделей для звірки (див. utils/weatherConsensus.js).
// Не вдалося — повертаємо null, і картка лишається на best_match.
const fetchWeatherConsensus = async (lat, lon) => {
  const cacheKey = consensusCacheKey(lat, lon);
  try {
    const cached = await localforage.getItem(cacheKey);
    if (cached?.data && Date.now() - cached.time < CONSENSUS_CACHE_TTL_MS) {
      return cached.data;
    }
  } catch {
    // кеш недоступний — просто йдемо в мережу
  }
  try {
    const res = await axios.get(buildConsensusUrl(lat, lon), { timeout: 15000 });
    if (!res.data?.hourly?.time?.length) return null;
    localforage.setItem(cacheKey, { time: Date.now(), data: res.data }).catch(() => {});
    return res.data;
  } catch (error) {
    console.warn("Консенсус моделей недоступний, лишаємо best_match:", error?.message);
    return null;
  }
};
// Сезонні моделі оновлюються раз на добу, тож тримаємо запит 12 год на пару координат.
// Квоту Open-Meteo він майже не їсть: виміряно X-RateLimit-Cost = 1,51 «виклику»
// (для seasonal-api Open-Meteo ділить кількість змінних на 120). Найдорожчий — консенсус (3,2).
const SEASONAL_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const fetchSeasonalCached = async (lat, lon, url, serverSlug = null) => {
  // Дата в ключі: запит починається «з сьогодні», вчорашній кеш після півночі не годиться
  const today = new Date().toISOString().split("T")[0];
  const cacheKey = `om_seasonal_v1_${today}_${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
  try {
    const cached = await localforage.getItem(cacheKey);
    if (cached?.data && Date.now() - cached.time < SEASONAL_CACHE_TTL_MS) {
      return cached.data;
    }
  } catch {
    // кеш недоступний — просто йдемо в мережу
  }
  // Серверне місто — з нашого сервера (ліміт відвідувача не витрачається); не вдалося — напряму
  const fromServer = serverSlug ? await fetchServerSeasonal(serverSlug) : null;
  const data = fromServer || (await axios.get(url, { timeout: 8000 })).data;
  if (data?.daily?.time?.length) {
    localforage.setItem(cacheKey, { time: Date.now(), data }).catch(() => {});
  }
  return data;
};
// Ліміти карток погоди: власні картки (без GPS, ownLimits.js) і нові створення на добу (лічильник у Firestore)
// Картки, що з'явились від входу за адресою (/pohoda/<місто>/): зберігаємо лише останні 4
const MAX_URL_SEARCH_CARDS = 4;
// Бета «Вимкнути GPS-картку»: її місце можна віддати ще одній власній картці
const maxCustomCardsFor = (hideGpsCard) =>
  hideGpsCard ? MAX_CUSTOM_WEATHER_CARDS + 1 : MAX_CUSTOM_WEATHER_CARDS;
const cardLimitMessage = (hideGpsCard) =>
  hideGpsCard
    ? i18n.t("ui.App.mozhnaMatyNeBilshe", { v0: maxCustomCardsFor(true) })
    : i18n.t("ui.App.mozhnaMatyNeBilshe2", { MAX_CUSTOM_WEATHER_CARDS: MAX_CUSTOM_WEATHER_CARDS });
// Понад цю кількість — попередження про навантаження на пристрій
const SOFT_CUSTOM_WEATHER_CARDS = 7;
const MAX_DAILY_CARD_ADDITIONS = 10;
const Aihelp = lazyWithRetry(() => import("./components/Aihelp/Aihelp.jsx"));
// Святкова піксельна сцена внизу сторінки (місяць, свята, Доміно й Кейт) — окремим файлом
const PixelFestiveFooter = lazyWithRetry(() => import("./components/PixelFestive/PixelFestiveFooter.jsx"));
const SiteFooter = lazyWithRetry(() => import("./components/Footer/SiteFooter.jsx"));
const ShopModal = lazyWithRetry(modalLoaders.shop);
const OtherCitiesWeather = lazyWithRetry(() => import("./components/Weather/OtherCitiesWeather.jsx"));
const CityRecords = lazyWithRetry(() => import("./components/Weather/CityRecords.jsx"));
const InformerBanner = lazyWithRetry(() => import("./components/Weather/InformerBanner.jsx"));
const InformerModal = lazyWithRetry(() => import("./components/Modals/InformerModal.jsx"));
const loadClimateMap = () => import("./components/ClimateMap/ClimateMap.jsx");
const ClimateMap = lazyWithRetry(loadClimateMap);
const Modal = lazyWithRetry(modalLoaders.register);
const UserSettingsModal = lazyWithRetry(modalLoaders.settings);
const TermsModal = lazyWithRetry(modalLoaders.help);
const HolidayPickerModal = lazyWithRetry(() => import("./components/Modals/HolidayPickerModal.jsx"));

const GlobalFilterLock = createGlobalStyle`
  ${(props) =>
    props.$locked &&
    css`
      html,
      body,
      #root,
      .App {
        filter: none !important;
        backdrop-filter: none !important;
      }
      /* Візуальні фільтри тепер живуть на окремому шарі (useVisualFilters) */
      #visual-filters-layer,
      #visual-filters-blends {
        display: none !important;
      }
    `}
`;
const levitate = keyframes`
  0%, 100% {
    transform: translateY(-50%);
  }
  50% {
    transform: translateY(calc(-50% - 6px));
  }
`;
const pulseText = keyframes`
  0%, 100% {
    opacity: 1;
    text-shadow: 0 0 4px rgba(0, 255, 229, 0.4);
  }
  50% {
    opacity: 0.6;
    text-shadow: 0 0 12px rgba(0, 255, 229, 0.9);
  }
`;
const StyledSectionContainer = styled.div`
  background-color: ${(props) =>
    props.$isStickyBgMode
      ? "transparent"
      : props.$isDarkMode
        ? "#000000"
        : "#ffffff"};
  color: ${(props) => (props.$isDarkMode ? "#ffffff" : "#000000")};
  transition:
    background-color 0.5s ease,
    backdrop-filter 0.5s ease;
  border-radius: 20px;
  margin: ${(props) => (props.$isFirst ? "0 0 10px" : "10px 0")};
  display: ${(props) => (props.$isHidden ? "none" : "block")};
`;
// Системне сповіщення «Погода: Конотоп — температура, вітер…» — не частіше разу на годину
const notifyWeatherSummary = (displayName, current) => {
  if (!current || !("Notification" in window) || Notification.permission !== "granted") return;
  const now = Date.now();
  const lastNotificationMs = Number(getPref("weatherNotificationLastSentAt") || 0);
  if (now - lastNotificationMs < 60 * 60 * 1000) return;
  const temp = Math.round(current.temperature_2m);
  const feelsLike = Math.round(current.apparent_temperature);
  const wind = current.wind_speed_10m ?? 0;
  const humidity = current.relative_humidity_2m ?? 0;
  const weatherText = getWeatherSummaryText(current.weather_code, current.is_day);
  const body = i18n.t("weatherText.notifyBody", {
    temp,
    feels: feelsLike !== temp ? i18n.t("weatherText.notifyFeels", { feels: feelsLike }) : "",
    weather: weatherText,
    wind,
    humidity,
  });
  new Notification(i18n.t("weatherText.notifyTitle", { city: displayName }), { body, icon: "/favicon.ico" });
  setPref("weatherNotificationLastSentAt", String(now));
};

export const getWeatherIconSymbol = (code, isDay = 1) => {
  if (code === 0) return isDay ? <FaSun /> : <BsMoonStarsFill />;
  if (code >= 1 && code <= 3) return isDay ? <LiaCloudSunSolid /> : <FaCloudMoon />;
  if (code >= 45 && code <= 48) return <FaSmog/>;
  if (code >= 51 && code <= 55) return <IoRainy />;
  if (code >= 56 && code <= 57) return <IoRainy />;
  if (code >= 61 && code <= 65) return isDay ? <LiaCloudSunRainSolid /> : <FaCloudMoonRain />;
  if (code >= 66 && code <= 67) return isDay ? <LiaCloudSunRainSolid /> : <FaCloudMoonRain />;
  if (code >= 71 && code <= 75) return <GiSnowing />;
  if (code === 77) return <GiSnowing />;
  if (code >= 80 && code <= 82) return isDay ? <LiaCloudSunRainSolid /> : <LiaCloudMoonRainSolid />;
  if (code >= 85 && code <= 86) return <GiSnowing />;
  if (code >= 95 && code <= 99) return <IoThunderstorm />;
  return <FaSmog/>;
};
const ThemeWrapper = styled.div`
  background-color: ${(props) =>
    props.$isStickyBgMode
      ? "transparent"
      : props.$isDarkMode
        ? "#000000"
        : "transparent"};
  color: ${(props) => (props.$isDarkMode ? "#ffffff" : "inherit")};
  min-height: 100vh;
  transition:
    background-color 0.5s ease,
    background 0.5s ease,
    opacity 0.5s ease,
    filter 0.5s ease;
`;

const WeatherCardsContainer = styled.div`
  display: flex;
  /* Більше за бічний відступ (42px): сусідні картки не визирають, тож на першій/останній
     картці немає «порожнечі» замість сусіда — карусель виглядає однаково по колу */
  gap: 46px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  padding: 0 42px;
  /* Телефон: бічних стрілок немає — картка майже на всю ширину.
     Проміжок більший за поле, щоб сусідні картки не визирали */
  @media (max-width: 767px) {
    gap: 10px;
    padding: 0 4px;
    /* Кілька міст: пошук, картка й номери — один суцільний блок, без зазорів і заокруглень */
    &[data-glued] [data-weather-card] {
      border-radius: 0;
    }
  }
  /* Планшет/ПК: картки на всю ширину (під заголовком «Погода»), стрілки лежать на краях картки */
  @media (min-width: 768px) {
    padding: 0;
  }
  justify-content: flex-start;
  width: 100%;
  scroll-behavior: smooth;

  /* Без нижньої смужки прокрутки: гортають стрілки, номери, список міст і свайп/колесо */
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }

  > * {
    scroll-snap-align: center;
    flex: 0 0 100%;
    width: 100%;
    min-width: 100%;
    box-sizing: border-box;
  }
`;

/* Заглушка картки, поки перший прогноз ще не прийшов. Висота — як у справжньої картки
   (Weather.jsx: MainBannerArea / DesktopLayoutWrapper + рамка WeatherCard), інакше картка
   з'являлась пізніше й штовхала кліматичну карту вниз (зсув макета, CLS) */
const weatherSkeletonPulse = keyframes`
  0%, 100% { opacity: 0.55; }
  50% { opacity: 1; }
`;

const WeatherCardSkeletonBox = styled.div`
  box-sizing: border-box;
  width: 100%;
  /* Телефон: MainBannerArea 380px + поля WeatherCard 2×3px + рамка 2×1.5px = 389px.
     Змінюєш висоту картки на телефоні — зміни й тут, інакше екран стрибає після завантаження */
  height: 389px;
  border-radius: 5px;
  border: 1.5px solid #004cff;
  background: ${(props) => (props.$isDarkMode ? "#0000009e" : "#f5f5f5aa")};
  animation: ${weatherSkeletonPulse} 1.6s ease-in-out infinite;

  @media (min-width: 768px) {
    height: 573px;
    border-radius: 8px;
  }
  @media (min-width: 1024px) {
    height: 598px;
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
  html[data-animations-off] & {
    animation: none;
  }
`;

// Прогноз не прийшов за цей час (або немає мережі) — замість порожньої рамки показуємо помилку з кнопкою
const WEATHER_SKELETON_MAX_MS = 10000;

const WeatherCardErrorBox = styled(WeatherCardSkeletonBox)`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 16px;
  text-align: center;
  animation: none;
  color: ${(props) => (props.$isDarkMode ? "#e5e7eb" : "#1f2937")};

  svg {
    font-size: 40px;
    color: #94a3b8;
  }
  strong {
    font-size: 17px;
  }
  span {
    font-size: 14px;
    opacity: 0.75;
  }
  button {
    margin-top: 6px;
    padding: 8px 18px;
    border-radius: 8px;
    border: 1.5px solid #004cff;
    background: transparent;
    color: inherit;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }
  button:hover {
    background: #004cff33;
  }
`;

// onRetry є лише в заглушці першого завантаження; у Suspense-запасі (картка вже є) помилки не буде
const WeatherCardSkeleton = ({ isDarkMode, onRetry }) => {
  const [isExpired, setIsExpired] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [offline, setOffline] = useState(
    () => typeof navigator !== "undefined" && navigator.onLine === false,
  );
  useEffect(() => {
    if (!onRetry) return undefined;
    const timer = setTimeout(() => setIsExpired(true), WEATHER_SKELETON_MAX_MS);
    return () => clearTimeout(timer);
  }, [attempt, onRetry]);
  useEffect(() => {
    const goOffline = () => setOffline(true);
    const goOnline = () => setOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);
  if (onRetry && (isExpired || offline)) {
    return (
      <WeatherCardErrorBox $isDarkMode={isDarkMode} role="alert">
        <TbCloudOff aria-hidden="true" />
        <strong>{i18n.t("newsWeather.QuickWeather.neVdalosiaZavantazhytyPohodu")}</strong>
        <span>
          {offline
            ? i18n.t("newsWeather.QuickWeather.nemaieZiednanniaZInternetom")
            : i18n.t("newsWeather.QuickWeather.servisProhnozuNeVidpovidaie")}
        </span>
        <button
          type="button"
          onClick={() => {
            setIsExpired(false);
            setOffline(typeof navigator !== "undefined" && navigator.onLine === false);
            setAttempt((n) => n + 1);
            onRetry();
          }}
        >
          {i18n.t("newsWeather.QuickWeather.sprobuvatyShche")}
        </button>
      </WeatherCardErrorBox>
    );
  }
  return (
    <WeatherCardSkeletonBox
      $isDarkMode={isDarkMode}
      role="status"
      aria-label={i18n.t("ui.App.zavantazhuiemoProhnozPohody")}
    />
  );
};

/* Плавне зникнення/поява стрілок і номерів, коли їх вимикають у налаштуваннях */
const CAROUSEL_TOGGLE_TRANSITION = "0.3s ease";
// Висота основної частини картки на планшеті/ПК, коли номери показано (MainBannerArea, Weather.jsx)
const CARD_MAIN_HEIGHT = 542;

/* Номери карток: на телефоні — під картками; на планшеті/ПК ($inCard) — у нижній смузі
   картки, під її основною частиною (координати з коду). Проміжки між кнопками кліки не ловлять.
   $hidden — вимкнені в налаштуваннях: плавно тануть і зсуваються вниз */
const CarouselNav = styled.div`
  position: relative;
  display: flex;
  justify-content: center;
  gap: 6px;
  flex-wrap: nowrap;
  @media (max-width: 480px) {
    gap: 3px;
    padding: 0 4px;
  }
  z-index: 9000;
  margin-top: 8px;
  /* Телефон: впритул під карткою, тієї ж ширини */
  @media (max-width: 767px) {
    gap: 0;
    margin-top: 0;
    padding: 0 4px;
  }
  max-height: 200px;
  /* Рівно висота ряду: згортається в лад із тим, як росте картка (MainBannerArea, Weather.jsx) */
  @media (max-width: 767px) {
    max-height: ${(props) => (props.$hidden ? 0 : "52px")};
  }
  overflow: hidden;
  transition:
    opacity ${CAROUSEL_TOGGLE_TRANSITION},
    transform ${CAROUSEL_TOGGLE_TRANSITION},
    max-height ${CAROUSEL_TOGGLE_TRANSITION},
    margin-top ${CAROUSEL_TOGGLE_TRANSITION},
    visibility ${CAROUSEL_TOGGLE_TRANSITION};

  ${(props) =>
    props.$hidden &&
    css`
      opacity: 0;
      visibility: hidden;
      max-height: 0;
      margin-top: 0;
      pointer-events: none;
    `}

  ${(props) =>
    props.$inCard &&
    css`
      position: absolute;
      margin: 0;
      max-height: none;
      overflow: visible;
      padding: 0 10px;
      box-sizing: border-box;
      transform: translateY(${props.$hidden ? "calc(-50% + 12px)" : "-50%"});
      pointer-events: none;

      & > button {
        pointer-events: ${props.$hidden ? "none" : "auto"};
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
      }
    `}

  ${(props) => props.$noAnim && "transition: none;"}
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
const CarouselNumberTrack = styled.div`
  display: flex;
  flex: 1;
  gap: 6px;
  min-width: 0;
  padding: 4px 1px;
  overflow-x: auto;
  scrollbar-width: none;
  overscroll-behavior-x: contain;

  &::-webkit-scrollbar {
    display: none;
  }

  /* Телефон: плитки зліплені — між ними лише тонка лінія */
  @media (max-width: 767px) {
    gap: 1px;
    padding: 0;
    background: #000;
    /* Зупиняється рівно на плитці — половинок по краях немає */
    scroll-snap-type: x mandatory;
  }
`;

const CarouselNumberArrow = styled.button`
  display: grid;
  place-items: center;
  flex: 0 0 36px;
  align-self: center;
  height: 52px;
  padding: 0;
  border: 1px solid rgba(0, 255, 229, 0.65);
  border-radius: 10px;
  background: #000;
  color: var(--brand-aqua);
  font-size: 22px;
  cursor: pointer;

  @media (max-width: 767px) {
    border-radius: 0;
  }

  &:active {
    background: rgba(0, 255, 229, 0.25);
  }
`;

const CarouselSideButton = styled.button`
  position: absolute;
  /* Посередині видимої частини карток (--carousel-arrow-y рахує WeatherCarousel при прокрутці),
     а не посередині всієї картки, яка буває вища за екран */
  top: var(--carousel-arrow-y, 50%);
  ${(props) => (props.$direction === "previous" ? "left: 0;" : "right: 0;")}
  width: 44px;
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  z-index: 9000;
  
  border: 2px solid var(--brand-aqua);
  border-radius: 6px;
  background: #000;
  color: var(--brand-aqua);
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
  transform: translateY(-50%);
  box-shadow: 0 0 12px rgba(0, 255, 229, 0.3);
  transition:
    background 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease,
    opacity ${CAROUSEL_TOGGLE_TRANSITION},
    visibility ${CAROUSEL_TOGGLE_TRANSITION};

  /* Вимкнені в налаштуваннях — плавно тануть (transform зайнятий левітацією, тож лише прозорість) */
  ${(props) =>
    props.$hidden &&
    css`
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    `}
  ${(props) =>
    props.$noAnim && "transition: background 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;"}
  @media (prefers-reduced-motion: reduce) {
    transition: background 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  }

  /* Підключення анімації левітації */
  animation: ${levitate} 3s ease-in-out infinite;

  /* Пульсація для іконки/тексту всередині кнопки */
  & > * {
    display: inline-block;
    animation: ${pulseText} 2.5s ease-in-out infinite;
  }

  /* 1. Задня грань */
  &::before {
    content: '';
    position: absolute;
    top: -10px;
    left: -10px;
    width: 44px;
    height: 40px;
    border-top: 2px solid rgb(0, 255, 229);
    border-left: 2px solid rgb(0, 255, 229);
    border-right: none;
    border-bottom: none;
    border-top-left-radius: 6px;
    z-index: -2;
    pointer-events: none;
    transition: all 0.2s ease;
  }

  /* 2. З'єднувальні лінії */
  &::after {
    content: '';
    position: absolute;
    top: -10px;
    left: -10px;
    width: 54px;
    height: 54px;
    z-index: -1;
    pointer-events: none;
    
    background: 
      linear-gradient(45deg, transparent 42%, rgba(0, 255, 229, 0.7) 42%, rgba(0, 255, 229, 0.7) 58%, transparent 58%) 0 0 / 14px 14px no-repeat,
      linear-gradient(45deg, transparent 42%, rgba(0, 255, 229, 0.7) 42%, rgba(0, 255, 229, 0.7) 58%, transparent 58%) 100% 0 / 14px 14px no-repeat,
      linear-gradient(45deg, transparent 42%, rgba(0, 255, 229, 0.7) 42%, rgba(0, 255, 229, 0.7) 58%, transparent 58%) 0 100% / 14px 14px no-repeat;
    transition: all 0.2s ease;
  }

  &:hover {
    background: #000;
    animation-play-state: paused;
    box-shadow: 0 0 18px rgba(0, 255, 229, 0.6);
    
    &::before {
      border-color: rgba(0, 255, 229, 0.9);
      top: -12px;
      left: -12px;
    }

    &::after {
      top: -12px;
      left: -12px;
      width: 56px;
      height: 56px;
      background-size: 16px 16px;
    }

    & > * { animation-duration: 1.2s;
    }
  }

  &:active {
    transform: translateY(calc(-50% + 2px)) scale(0.96);
  }

  /* Телефон: бічних стрілок немає — гортають свайпом і номерами внизу */
  @media (max-width: 767px) {
    display: none;
  }
`;
const CarouselPageButton = styled.button`
  /* стискаються, щоб усі номери вміщалися в один ряд навіть на вузькому телефоні */
  flex: 0 1 30px;
  min-width: 0;
  height: 30px;
  padding: 0;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  /* телефон: вищі, щоб пальцем було легко влучити */
  @media (max-width: 480px) {
    flex-basis: 30px;
    height: 42px;
    font-size: 15px;
  }
  /* Ряд зі стрілками (телефон): квадратні плитки під палець, не стискаються — ряд гортається */
  ${(props) =>
    props.$big &&
    css`
      && {
        flex: 0 0 52px;
        width: 52px;
        height: 52px;
        border-radius: 13px;
        font-size: 19px;
        /* Зліплений ряд: у ширину завжди вміщається ціле число плиток (--page-w рахує код) */
        @media (max-width: 767px) {
          flex: 1 0 var(--page-w, 52px);
          scroll-snap-align: start;
          border-radius: 0;
        }
      }
    `}
  /* «піднятий» номер, який зараз тягнуть */
  &[data-dragging="true"] {
    transform: scale(1.25);
    box-shadow: 0 6px 14px rgba(0, 0, 0, 0.55);
    z-index: 1;
  }
  background: ${(props) => (props.$active ? "#fc7a00" : "#00ffe5")};
  color: #000;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-weight: bold;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s ease;
  &:hover {
    background: ${(props) => (props.$active ? "#fdd9b6" : "#3095b7")};
  }
`;

const WeatherCarouselWrapper = styled.div`
  position: relative;
  z-index: 1800;
  isolation: isolate;
`;

const CityJumpWrapper = styled.div`
  position: relative;
  display: flex;
  gap: 5px;
  width: min(460px, calc(100% - 12px));
  margin: 0 auto 10px;
  z-index: 9500;
  /* Телефон: «Погода», пошук міста й перемикачі — суцільною смугою, без зазорів і заокруглень;
     впритул над карткою й тієї ж ширини */
  @media (max-width: 767px) {
    gap: 0;
    width: calc(100% - 8px);
    margin-bottom: 0;
    & > h2,
    & > button {
      border-radius: 0;
    }
  }
`;

/* Бета «Перетягування карток»: кнопка біля пошуку й список, який можна сортувати */
const ReorderToggle = styled.button`
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding: 4px 5px;
  border-radius: 5px;
  border: 1px solid ${(props) => (props.$active ? "#00ffe5" : "rgba(0, 255, 229, 0.4)")};
  background: ${(props) =>
    props.$active
      ? props.$isDarkMode
        ? /* Темна основа під бірюзовим відтінком — світле тло не просвічує */
          "linear-gradient(rgba(0, 255, 229, 0.16), rgba(0, 255, 229, 0.16)), rgba(6, 18, 22, 0.92)"
        : "linear-gradient(rgba(0, 191, 168, 0.22), rgba(0, 191, 168, 0.22)), rgba(255, 255, 255, 0.95)"
      : props.$isDarkMode
        ? "rgba(6, 18, 22, 0.92)"
        : "rgba(255, 255, 255, 0.95)"};
  color: ${(props) => (props.$isDarkMode ? (props.$active ? "#00ffe5" : "rgba(214, 255, 250, 0.65)") : "#006b61")};
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
  box-shadow: ${(props) => (props.$active ? "0 0 10px rgba(0, 255, 229, 0.35)" : "none")};

  &:hover {
    box-shadow: 0 0 16px rgba(0, 255, 229, 0.5);
  }
`;

/* Телефон: перемикачі «◀▶» і «123» у рядку над картками — бічної панелі з ними там немає */
const CarouselSwitchButton = styled.button`
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 46px;
  padding: 4px 5px;
  border-radius: 5px;
  border: 1px solid ${(props) => (props.$active ? "#00ffe5" : "rgba(0, 255, 229, 0.4)")};
  background: ${(props) =>
    props.$active
      ? props.$isDarkMode
        ? /* Темна основа під бірюзовим відтінком — світле тло не просвічує */
          "linear-gradient(rgba(0, 255, 229, 0.16), rgba(0, 255, 229, 0.16)), rgba(6, 18, 22, 0.92)"
        : "linear-gradient(rgba(0, 191, 168, 0.22), rgba(0, 191, 168, 0.22)), rgba(255, 255, 255, 0.95)"
      : props.$isDarkMode
        ? "rgba(6, 18, 22, 0.92)"
        : "rgba(255, 255, 255, 0.95)"};
  color: ${(props) => (props.$isDarkMode ? (props.$active ? "#00ffe5" : "rgba(214, 255, 250, 0.65)") : "#006b61")};
  font-size: 14px;
  font-weight: bold;
  letter-spacing: -0.5px;
  cursor: pointer;
  box-shadow: ${(props) => (props.$active ? "0 0 10px rgba(0, 255, 229, 0.35)" : "none")};
  transition:
    background 0.2s ease,
    color 0.2s ease,
    box-shadow 0.2s ease;

  &:hover {
    box-shadow: 0 0 16px rgba(0, 255, 229, 0.5);
  }

  @media (max-width: 380px) {
    min-width: 40px;
    padding: 4px 2px;
    font-size: 12px;
  }
`;

/* Перемикач «Стрілки»: на телефоні бічних стрілок немає зовсім — і кнопки теж */
const ArrowsSwitchButton = styled(CarouselSwitchButton)`
  @media (max-width: 767px) {
    display: none;
  }
`;

const ReorderHint = styled.p`
  margin: 0 0 6px;
  font-size: 12px;
  opacity: 0.75;
  color: ${(props) => (props.$isDarkMode ? "#e6fffc" : "#111")};
`;

const ReorderRowItem = styled(Reorder.Item)`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  margin-bottom: 4px;
  border-radius: 5px;
  list-style: none;
  border: 1px solid rgba(0, 255, 229, 0.35);
  background: ${(props) => (props.$isDarkMode ? "#111" : "#f5f8fc")};
  color: ${(props) => (props.$isDarkMode ? "#e6fffc" : "#111")};
  font-size: 15px;
  user-select: none;

  & > span {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

const EmptyWeatherNote = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  margin: 12px auto;
  padding: 18px 16px;
  max-width: 440px;
  text-align: center;
  border-radius: 10px;
  border: 2px dashed rgba(0, 255, 229, 0.5);
  background: ${(props) => (props.$isDarkMode ? "rgba(0, 0, 0, 0.85)" : "rgba(255, 255, 255, 0.92)")};
  color: ${(props) => (props.$isDarkMode ? "#e6fffc" : "#111")};
  font-size: 14px;

  & > button {
    padding: 8px 14px;
    border-radius: 8px;
    border: 2px solid var(--brand-aqua);
    background: transparent;
    color: inherit;
    font-weight: bold;
    cursor: pointer;
  }
`;

const DragHandle = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border: none;
  border-radius: 5px;
  background: rgba(0, 255, 229, 0.15);
  color: inherit;
  cursor: grab;
  touch-action: none;

  &:active {
    cursor: grabbing;
  }
`;

const ReorderRow = ({ item, index, isDarkMode, onDragEnd }) => {
  const controls = useDragControls();
  return (
    <ReorderRowItem
      value={item.id}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDragEnd}
      $isDarkMode={isDarkMode}
      whileDrag={{ scale: 1.03, boxShadow: "0 6px 18px rgba(0, 255, 229, 0.35)" }}
    >
      <DragHandle
        type="button"
        aria-label={i18n.t("ui.App.peretiahnutyKartku", { label: item.label })}
        onPointerDown={(e) => {
          e.preventDefault();
          controls.start(e);
        }}
      >
        <FaGripVertical />
      </DragHandle>
      <span title={item.label}>
        {index + 1}. {item.isMain && <MdPlace aria-hidden="true" style={{ verticalAlign: "-2px", color: "#00ffe5" }} />}{item.isMain ? " " : ""}
        {item.label}
      </span>
    </ReorderRowItem>
  );
};

/* Ряд із заголовком «Погода» над картками.
   З 768px пошук міст — бокова панель зліва від карток, на телефоні — випадаючий список над ними */
const WIDE_WEATHER_ROW_QUERY = "(min-width: 768px)";
// Коротка погода під пошуком → прокрутити карусель до цієї картки (detail: { id })
const WEATHER_CAROUSEL_JUMP_EVENT = "weather-carousel-jump";
// Карусель → App: яку картку зараз видно (оновлюємо лише її, решту — коли догортають).
// Остання відома — у змінній модуля: карусель (дочірня) повідомляє раніше, ніж App підпишеться.
const WEATHER_ACTIVE_CARD_EVENT = "weather-carousel-active";
let lastActiveWeatherCardId = null;
const getLastActiveWeatherCardId = () => lastActiveWeatherCardId;
// Місто, яке людина сама вибрала для короткої погоди на головному екрані (id картки)
const QUICK_WEATHER_CITY_KEY = "quick_weather_card_id";

// Яке місто показати коротко під пошуком: справжня GPS-локація → останнє додане місто → Київ (запасна GPS-картка)
const pickQuickWeatherCard = (cards) => {
  const ready = (cards || []).filter((card) => card?.current);
  const main = ready.find((card) => card.isMain);
  if (main && !main.isFallbackLocation) return main;
  const custom = ready.filter((card) => !card.isMain);
  if (custom.length > 0) return custom[custom.length - 1];
  return main || null;
};

/* z-index: над каруселлю (1800), але під фіксованою шапкою сайту (1900),
   інакше при прокрутці «Погода» налазить на шапку */
const WeatherTitleRow = styled.div`
  position: relative;
  z-index: 1850;
  display: flex;
  justify-content: flex-end;
  align-items: stretch;
  gap: 8px;
  margin-bottom: 4px;
  & > * {
    margin-left: 0 !important;
    margin-bottom: 0 !important;
    width: auto;
  }

  @media (max-width: 767px) {
    ${(props) => props.$inSearchRow && "display: none;"}
  }
  @media (min-width: 768px) {
    ${(props) => props.$inSidebar && "display: none;"}
  }
`;

/* Окремий ряд заголовка: з 768px «Погода» завжди стоїть угорі лівої панелі міст (якщо її
   не сховано); на телефоні — у ряду з пошуком, коли карток кілька */
// Скільки карток було минулого разу: поки збережені картки ще вантажаться,
// окремий заголовок «Погода» не з'являється на кілька секунд, щоб потім стрибнути в панель
const WEATHER_CARDS_COUNT_HINT_KEY = "weather_cards_count_hint";
const readCardsCountHint = () => {
  try {
    return Number(localStorage.getItem(WEATHER_CARDS_COUNT_HINT_KEY)) || 0;
  } catch {
    return 0;
  }
};

const WeatherTitleRowSlot = ({ cardsCount, cardsHydrated, children }) => {
  const isSidebarHidden = usePrefValue(CITY_SIDEBAR_HIDDEN_KEY, "false") === "true";
  const [countHint] = useState(readCardsCountHint);
  const count = cardsHydrated ? cardsCount : Math.max(cardsCount, countHint);
  return (
    <WeatherTitleRow $inSearchRow={count > 1} $inSidebar={!isSidebarHidden}>
      {children}
    </WeatherTitleRow>
  );
};

const useMediaQuery = (query) => {
  const getMatch = () =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(query).matches
      : false;
  const [matches, setMatches] = useState(getMatch);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener?.("change", onChange);
    return () => mql.removeEventListener?.("change", onChange);
  }, [query]);
  return matches;
};

const CityJumpToggle = styled.button`
  width: 100%;
  container-type: inline-size;

  /* Дуже вузько: стрілка ▼ поступається місцем тексту */
  @container (max-width: 140px) {
    & > span:last-child {
      display: none;
    }
  }
  box-sizing: border-box;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 40px;
  padding: 4px 8px;

  /* Лупа й стрілка не стискаються, текст обрізається трьома крапками */
  & > svg,
  & > span:last-child {
    flex-shrink: 0;
  }
  & > span:first-of-type {
    flex: 1;
    min-width: 0;
    text-align: left;
  }
  border-radius: 5px;
  border: 1px solid rgba(0, 255, 229, 0.55);
  background: ${(props) => (props.$isDarkMode ? "rgba(6, 18, 22, 0.92)" : "rgba(255, 255, 255, 0.95)")};
  color: ${(props) => (props.$isDarkMode ? "#00ffe5" : "#006b61")};
  font-size: 15px;
  font-weight: bold;
  cursor: pointer;
  box-shadow: inset 0 0 12px rgba(0, 255, 229, 0.12);

  & > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &:hover {
    box-shadow: 0 0 16px rgba(0, 255, 229, 0.5);
  }
`;

/* Пошук міста: назва дії і під нею — скільки міст створено */
const CityJumpLabel = styled.span`
  display: flex;
  flex-direction: column;
  line-height: 1.2;

  & > span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  & > small {
    font-size: 12px;
    font-weight: 500;
    opacity: 0.95;
  }
`;

/* Іконка над підписом (телефон), від планшета — зліва від тексту */
const WeatherTitleContent = styled.span`
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  white-space: nowrap;

  & > svg {
    font-size: 18px;
    color: var(--brand-amber);
  }

  @media (min-width: 768px) {
    flex-direction: row;
    gap: 7px;

    & > svg {
      font-size: 22px;
    }
  }
`;

/* «◀▶» і «123» на перемикачах: вимкнено — перекреслені */
const SwitchGlyph = styled.span`
  position: relative;

  &::after {
    content: "";
    position: absolute;
    top: 50%;
    left: -2px;
    right: -2px;
    height: 2px;
    margin-top: -1px;
    background: currentColor;
    /* Просвіт кольору кнопки обабіч лінії — щоб не зливалась із цифрами */
    box-shadow: 0 0 0 1.5px #fff;
    opacity: ${(props) => (props.$off ? 1 : 0)};
    transform: rotate(-32deg) scaleX(${(props) => (props.$off ? 1 : 0)});
    transition:
      transform 0.2s ease,
      opacity 0.2s ease;
  }
  html[data-theme="dark"] &::after {
    box-shadow: 0 0 0 1.5px #06121a;
  }
  @media (prefers-reduced-motion: reduce) {
    &::after {
      transition: none;
    }
  }
`;

/* Підпис під іконкою перемикача */
const SwitchCaption = styled.span`
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0;
  line-height: 1.1;
  white-space: nowrap;
`;

/* Телефон: заголовок «Погода» в одному ряду з пошуком і перемикачами */
const CityJumpTitle = styled.h2`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  margin: 0;
  justify-content: center;
  padding: 3px 8px;
  border-radius: 5px;
  border: 1px solid rgba(0, 255, 229, 0.4);
  background: ${(props) =>
    props.$isDarkMode
      ? "linear-gradient(135deg, rgba(0, 150, 136, 0.55), rgba(6, 18, 22, 0.95))"
      : "linear-gradient(135deg, rgba(0, 255, 229, 0.3), rgba(255, 255, 255, 0.95))"};
  color: ${(props) => (props.$isDarkMode ? "#fff" : "#00453e")};
  font-family: var(--font-family);
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
`;

const cityDeleteAsk = keyframes`
  0% { transform: scale(0.8); }
  60% { transform: scale(1.08); }
  100% { transform: scale(1); }
`;

// Поява міста в списку й «виліт» при видаленні: вправо, а рядки нижче плавно підтягуються
const cityRowMotion = (disabled) =>
  disabled
    ? {}
    : {
        initial: { opacity: 0, height: 0 },
        animate: { opacity: 1, height: "auto" },
        exit: { opacity: 0, x: 80, height: 0, marginBottom: 0, overflow: "hidden" },
        transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] },
      };

const CityJumpDropdown = styled.div`
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  padding: 8px;
  border-radius: 5px;
  border: 2px solid var(--brand-aqua);
  background: ${(props) => (props.$isDarkMode ? "#0a0a0a" : "#fff")};
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  transform-origin: top center;
`;

// Плавні відкриття й закриття випадаючих списків («Знайти місто» та «Порядок»)
const cityDropdownMotion = (disabled) =>
  disabled
    ? {}
    : {
        initial: { opacity: 0, y: -8, scale: 0.97 },
        animate: { opacity: 1, y: 0, scale: 1 },
        // Список, що закривається, уже не ловить дотики
        exit: { opacity: 0, y: -8, scale: 0.97, pointerEvents: "none" },
        transition: { duration: 0.22, ease: [0.4, 0, 0.2, 1] },
      };

const CityJumpInput = styled.input`
  width: 100%;
  box-sizing: border-box;
  padding: 9px 10px;
  margin-bottom: 8px;
  border-radius: 5px;
  border: 1.5px solid rgba(0, 255, 229, 0.6);
  background: ${(props) => (props.$isDarkMode ? "#000" : "#f5f8fc")};
  color: ${(props) => (props.$isDarkMode ? "#fff" : "#000")};
  font-size: 16px;
  outline: none;

  &::placeholder {
    color: ${(props) => (props.$isDarkMode ? "rgba(214, 255, 250, 0.7)" : "#4b5563")};
    opacity: 1;
  }

  &:focus {
    border-color: var(--brand-aqua);
    box-shadow: 0 0 0 3px rgba(0, 255, 229, 0.22);
  }
`;

/* Тонка смужка прокрутки в стилі панелі: без стрілок ▲▼ і товстої системної смуги.
   dark: true — темна панель, false — денна (темніший бірюзовий і підсвічена доріжка, щоб було видно на білому),
   без аргумента — для списків, що не знають теми */
const thinScrollbarFor = (dark) => {
  const thumb = dark === false ? "#00a896" : dark ? "#00ffe5" : "#00bfa8";
  const hover = dark === false ? "#007f70" : "#8bdcff";
  const track = dark === false ? "rgba(0, 107, 97, 0.14)" : dark ? "rgba(0, 255, 229, 0.14)" : "rgba(0, 191, 168, 0.18)";
  return css`
    scrollbar-width: thin;
    scrollbar-color: ${thumb} ${track};

    &::-webkit-scrollbar {
      width: 8px;
    }

    &::-webkit-scrollbar-track {
      background: ${track};
      border-radius: 999px;
    }

    &::-webkit-scrollbar-thumb {
      background: ${thumb};
      border-radius: 999px;
    }

    &::-webkit-scrollbar-thumb:hover {
      background: ${hover};
    }

    &::-webkit-scrollbar-button {
      display: none;
      width: 0;
      height: 0;
    }
  `;
};

const CityJumpList = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 320px;
  overflow-y: auto;
  /* Лише вертикальна прокрутка: довга назва не розтягує список і не дає нижньої смужки */
  overflow-x: hidden;
  ${thinScrollbarFor()}
`;

const CityJumpItem = styled.li`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;

  & > button:first-child {
    flex: 1;
    min-width: 0;
    min-height: 40px;
    text-align: left;
    padding: 8px 10px;
    border: none;
    border-radius: 5px;
    background: ${(props) => (props.$active ? "#fc7a00" : "transparent")};
    color: ${(props) => (props.$active ? "#000" : props.$isDarkMode ? "#fff" : "#111")};
    font-size: 16px;
    font-weight: ${(props) => (props.$active ? 700 : 500)};
    cursor: pointer;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  & > button:first-child:hover {
    background: ${(props) => (props.$active ? "#fdd9b6" : "rgba(0, 255, 229, 0.2)")};
  }
`;

/* Лупа всередині поля пошуку (випадаючий список на телефоні) */
const CityJumpSearchBox = styled.div`
  position: relative;

  & > svg {
    position: absolute;
    left: 11px;
    top: calc(50% - 4px);
    transform: translateY(-50%);
    color: ${(props) => (props.$isDarkMode ? "#00ffe5" : "#006b61")};
    pointer-events: none;
  }
  & > input {
    padding-left: 34px;
  }
`;

/* Видалення міста зі списку: перший дотик — запит «Видалити?», другий — видаляє */
const CityDeleteButton = styled.button`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 40px;
  height: 40px;
  padding: 0 8px;
  border-radius: 5px;
  border: 1px solid ${(props) => (props.$confirm ? "#d32f2f" : "rgba(255, 82, 82, 0.6)")};
  background: ${(props) => (props.$confirm ? "#d32f2f" : "transparent")};
  color: ${(props) => (props.$confirm ? "#fff" : "#ff5252")};
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s ease, color 0.2s ease, transform 0.15s ease, box-shadow 0.2s ease;
  ${(props) =>
    props.$confirm &&
    css`
      animation: ${cityDeleteAsk} 0.25s ease-out;
    `}

  &:hover {
    box-shadow: 0 0 10px rgba(255, 82, 82, 0.6);
  }
  &:active {
    transform: scale(0.9);
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
    transition: none;
  }
`;

/* Межа «ПК» для бокової панелі міст (планшет — вузька панель) */
const CITY_SIDEBAR_DESKTOP_MEDIA = "@media (min-width: 1200px)";

/* У боковій панелі кнопка видалення лежить у куті плитки міста.
   Відступ між плитками — у самого рядка, тож підтвердження накриває плитку рівно до низу */
const CitySidebarItem = styled.li`
  position: relative;
  margin-bottom: 6px;
  border-radius: 5px;

  /* Кошик і ручка ⠿ — однакові: темний напівпрозорий квадратик без рамки, біла іконка */
  & > [data-city-delete] {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 26px;
    min-width: 26px;
    height: 26px;
    padding: 0;
    border: none;
    border-radius: 6px;
    background: rgba(0, 0, 0, 0.6);
    color: #fff;
    font-size: 13px;
    box-shadow: none;

    &:hover {
      background: rgba(0, 0, 0, 0.85);
      box-shadow: none;
    }
  }
`;

/* Підтвердження видалення в панелі: плитка розмивається, питання і дві кнопки — «Видалити» й «Скасувати».
   На вузькій планшетній панелі кнопки лише з іконками, на ПК — з підписами */
const CitySidebarConfirm = styled.div`
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  /* На планшеті плитка низька (58px) — тісніше, щоб питання й кнопки вмістились */
  gap: 3px;
  padding: 2px 6px;
  box-sizing: border-box;
  border-radius: 5px;
  border: none;
  background: rgba(10, 6, 6, 0.5);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  color: #fff;

  & > span {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
    font-weight: 700;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);
  }

  & > div {
    display: flex;
    gap: 6px;
  }

  /* Кнопки «Так» / «Ні»: без рамок, іконка над текстом */
  button {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    /* Прямокутники, а не квадрати: на вузькій планшетній панелі (120px) — скільки влазить */
    min-width: 48px;
    padding: 4px 8px;
    border: none;
    border-radius: 8px;
    font-size: 11px;
    font-weight: 700;
    line-height: 1.1;
    white-space: nowrap;
    cursor: pointer;
    transition: transform 0.15s ease, filter 0.15s ease;

    &:hover {
      filter: brightness(1.12);
    }
    &:active {
      transform: scale(0.93);
    }
    /* Глобальне svg { max-width: 100%; height: auto } (App.css) стискало іконку до нуля */
    & > svg {
      flex: none;
      width: 14px;
      height: 14px;
      max-width: none;
    }
  }

  /* Без червоного — темний дуб (коричневий для Діми — це дерево, не рудий) з білим текстом */
  button[data-kind="delete"] {
    background: linear-gradient(180deg, #5c3d27, #3f2a1b);
    color: #fff;
  }
  button[data-kind="cancel"] {
    background: rgba(255, 255, 255, 0.16);
    color: #fff;

    /* Хрестик тонший за кошик — трохи більший, щоб виглядали однаково */
    & > svg {
      width: 17px;
      height: 17px;
      margin: -1px 0 -2px;
    }
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    gap: 6px;

    & > span {
      font-size: 13px;
    }
    button {
      min-width: 72px;
      font-size: 12px;
    }
  }

`;

/* Ручка ⠿ у лівому верхньому куті плитки — тягне одразу (як у картках джерел на карті) */
const CitySidebarDragHandle = styled.button`
  position: absolute;
  top: 4px;
  left: 4px;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  min-width: 0;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  cursor: grab;
  touch-action: none;
  transition: background 0.18s ease;

  &:hover {
    background: rgba(0, 0, 0, 0.85);
  }
  &:active {
    cursor: grabbing;
  }
  & > svg {
    flex: none;
    width: 18px;
    height: 18px;
    max-width: none;
  }
`;

/* Рядок панелі, який тягнуть за ручку ⠿: піднімається над іншими й іде за пальцем,
   сусіди плавно розсуваються, порожнього місця не лишається (Reorder з framer-motion) */
/* Без збільшення: список обрізає все, що ширше за нього. «Піднята» плитка — це тінь знизу
   (від'ємний розмах, щоб не вилазила з боків) і бірюзова рамка самої плитки */
const CITY_TILE_LIFT = {
  zIndex: 5,
  boxShadow: "0 14px 18px -8px rgba(0, 0, 0, 0.85)",
};
const SidebarReorderItem = ({ children, onDragEnd, ...props }) => {
  const controls = useDragControls();
  const [isLifted, setIsLifted] = useState(false);
  return (
    <CitySidebarItem
      as={Reorder.Item}
      dragListener={false}
      dragControls={controls}
      whileDrag={CITY_TILE_LIFT}
      onDragStart={() => setIsLifted(true)}
      onDragEnd={(...args) => {
        setIsLifted(false);
        onDragEnd?.(...args);
      }}
      {...props}
    >
      {children(controls, isLifted)}
    </CitySidebarItem>
  );
};

const CityJumpEmpty = styled.div`
  padding: 7px 10px;
  font-size: 15px;
  opacity: 0.9;
  color: ${(props) => (props.$isDarkMode ? "#e6fffc" : "#111")};
`;

/* Бокова панель міст зліва від карток: планшет — вузька (120px), ПК — ширша.
   На телефоні замість неї лишається випадаючий список над картками */
// (CITY_SIDEBAR_DESKTOP_MEDIA оголошено вище — біля CitySidebarItem)

const WeatherCarouselLayout = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 15px;
`;

/* Колонка з картками; від неї рахуються стрілки ◀ ▶ і позиції карток при прокрутці */
const CarouselMain = styled.div`
  position: relative;
  flex: 1;
  min-width: 0;
`;

const CITY_SIDEBAR_TRANSITION = "0.35s cubic-bezier(0.4, 0, 0.2, 1)";

/* Обгортка панелі: її ширина плавно їде 120/210px ↔ 0, і картки так само плавно
   розширюються/звужуються. Від'ємний відступ «з'їдає» проміжок між панеллю й картками.
   overflow: clip з запасом — щоб не обрізати світіння рамки панелі */
const CitySidebarShell = styled.div`
  flex: 0 0 ${(props) => (props.$collapsed ? "0px" : "120px")};
  min-width: 0;
  margin-right: ${(props) => (props.$collapsed ? "-15px" : "0px")};
  overflow: hidden;
  overflow: clip;
  overflow-clip-margin: 12px;
  transition:
    flex-basis ${CITY_SIDEBAR_TRANSITION},
    margin-right ${CITY_SIDEBAR_TRANSITION};

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    flex-basis: ${(props) => (props.$collapsed ? "0px" : "210px")};
  }

  ${(props) => props.$noAnim && "transition: none;"}
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

/* Панель стоїть на місці (не їде за прокруткою); верх і висота — точно як у рамки
   поточної картки (задаються з коду), зайві міста прокручуються всередині.
   Ширина фіксована — під час згортання панель не стискається, а виїжджає вліво й тьмяніє */
const CitySidebar = styled.aside`
  width: 120px;
  box-sizing: border-box;
  max-height: min(520px, 75vh);
  opacity: ${(props) => (props.$collapsed ? 0 : 1)};
  transform: translateX(${(props) => (props.$collapsed ? "-24px" : "0")});
  transition:
    opacity ${CITY_SIDEBAR_TRANSITION},
    transform ${CITY_SIDEBAR_TRANSITION};
  ${(props) => props.$noAnim && "transition: none;"}
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px;
  border-radius: 5px;
  border: 2px solid var(--brand-aqua);
  background: ${(props) => (props.$isDarkMode ? "rgba(0, 0, 0, 0.93)" : "#fff")};
  color: ${(props) => (props.$isDarkMode ? "#00ffe5" : "#006b61")};
  box-shadow: 0 0 10px rgba(0, 255, 229, 0.25);
  z-index: 9500;

  /* Список міст і режим перетягування — теж тонка смужка без горизонтальної прокрутки */
  ul {
    overflow-x: hidden;
    ${(props) => thinScrollbarFor(props.$isDarkMode)}
  }

  ${CityJumpInput} {
    margin: 0;
    padding: 5px 6px;
    font-size: 12px;
  }

  ${ReorderRowItem} {
    gap: 4px;
    padding: 4px;
    font-size: 12px;
  }

  ${DragHandle} {
    width: 22px;
    height: 22px;
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    width: 210px;
    padding: 8px;

    ${CityJumpInput} {
      padding: 7px 10px;
      font-size: 14px;
    }

    ${ReorderRowItem} {
      gap: 8px;
      padding: 6px 8px;
      font-size: 14px;
    }

    ${DragHandle} {
      width: 28px;
      height: 28px;
    }
  }
`;

/* Верх лівої панелі: «Погода» й «Міста (7)» в один ряд. Де не вміщаються (вузька панель
   планшета, довгі слова інших мов) — «Міста» самі переходять на другий рядок */
const CitySidebarTop = styled.div`
  flex-shrink: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  padding: 2px 0 6px;
  border-bottom: 1px solid rgba(0, 255, 229, 0.4);
`;

const CitySidebarTitle = styled.h2`
  flex: 1 1 auto;
  display: flex;
  justify-content: center;
  min-width: 0;
  margin: 0;
  text-align: center;

  /* Довга назва («Hava durumu») на вузькій панелі ділиться на два рядки, а не вилазить за рамку */
  & > span {
    min-width: 0;
    white-space: normal;
  }

  font-family: var(--font-family);
  font-size: 15px;
  font-weight: 700;

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    justify-content: flex-start;
    font-size: 16px;
  }
`;

const CitySidebarHeader = styled.div`
  flex: 0 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  font-size: 12px;
  font-weight: bold;

  & > span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    font-size: 14px;
  }
`;

const CitySidebarIconButton = styled.button`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border-radius: 5px;
  border: 1.5px solid var(--brand-aqua);
  background: ${(props) => (props.$active ? "#00ffe5" : "transparent")};
  color: ${(props) => (props.$active ? "#000" : "inherit")};
  cursor: pointer;

  &:hover {
    box-shadow: 0 0 10px rgba(0, 255, 229, 0.5);
  }
`;


/* Низ панелі: перемикачі стрілок ◀ ▶ і номерів 1, 2, 3… */
/* Заголовок над перемикачами — як «Погода» вгорі панелі, лише менший */
const CitySidebarFooterTitle = styled.h3`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  margin: 0;
  padding: 6px 0 4px;
  border-top: 1px solid rgba(0, 255, 229, 0.4);
  font-family: var(--font-family);
  font-size: 12px;
  font-weight: 700;
  text-align: center;
  line-height: 1.15;

  & > svg {
    flex: none;
    width: 13px;
    height: 13px;
    max-width: none;
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    font-size: 14px;

    & > svg {
      width: 15px;
      height: 15px;
    }
  }
`;

const CitySidebarFooter = styled.div`
  display: flex;
  gap: 4px;
  flex-shrink: 0;

  /* Як на телефоні: значок, під ним підпис «Стрілки» / «Номери» */
  & > button {
    flex: 1;
    flex-direction: column;
    gap: 1px;
    width: auto;
    min-width: 0;
    height: auto;
    min-height: 28px;
    padding: 3px 2px;
    font-size: 11px;
    font-weight: bold;
    letter-spacing: -0.5px;

    & > span {
      font-size: 11px;
    }
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    gap: 6px;

    & > button {
      font-size: 13px;
    }
    & > button > span {
      font-size: 12px;
    }
  }
`;

/* Список міст у панелі: тягнеться на всю доступну висоту, прокручується сам */
const CitySidebarList = styled(CityJumpList)`
  position: relative;
  flex: 1;
  min-height: 0;
  max-height: none;

  & > li {
    min-width: 0;
  }

  /* Плитку, яку тягнуть, видно */
  button[data-dragging="true"] {
    border-color: #fff;
    cursor: grabbing;
    opacity: 0.85;
  }
  button[data-hold-id] {
    user-select: none;
    -webkit-touch-callout: none;
  }
`;

/* Місто в панелі — плитка з фото фону цієї картки (як «Годинна» / «Прогноз на 16 днів») */
const CitySidebarTile = styled.button`
  width: 100%;
  max-width: 100%;
  /* Глобальне button { min-width: fit-content } (i18n.css) розтягувало плитку
     під довжину назви — вона вилазила за список, і ⚡ та область обрізались */
  min-width: 0;
  min-height: 58px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  /* stretch, а не flex-start: рядки отримують рівно ширину плитки, тож довга назва
     стискається з трикрапкою, а ⚡ не вилазить за правий край */
  align-items: stretch;
  gap: 1px;
  margin-bottom: 0;
  padding: 6px;
  border-radius: 5px;
  border: 2px solid
    ${(props) => (props.$lifted ? "#00ffe5" : props.$active ? "#fc7a00" : "rgba(0, 255, 229, 0.35)")};
  position: relative;
  isolation: isolate;
  background: #111;
  box-shadow: ${(props) => (props.$active ? "0 0 12px rgba(252, 122, 0, 0.6)" : "none")};

  /* Фон (картинка або відео) — шар під затемненням і текстом */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: 0;
    pointer-events: none;
    background: linear-gradient(rgba(0, 0, 0, 0.35), rgba(0, 0, 0, 0.8));
  }
  & > * {
    position: relative;
    z-index: 1;
  }
  & > [data-bg-thumb] {
    position: absolute;
    z-index: -1;
  }
  color: #fff;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    border-color: ${(props) => (props.$active ? "#fdd9b6" : "#00ffe5")};
    box-shadow: 0 0 10px rgba(0, 255, 229, 0.45);
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    min-height: 76px;
    padding: 8px 10px;
  }
`;

/* ⚡ біля міста, погоду для якого готує сервер Стихії (як у пошуку міст у Hero) */
const serverBoltGlow = keyframes`
  0%, 100% { box-shadow: 0 0 3px rgba(250, 204, 21, 0.35); }
  50% { box-shadow: 0 0 9px rgba(250, 204, 21, 0.9); }
`;
const ServerBoltMark = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 19px;
  height: 19px;
  margin-left: 7px;
  vertical-align: -4px;
  border-radius: 50%;
  border: 1px solid #ffd60a;
  background: #14110a;
  color: #ffd60a;
  animation: ${serverBoltGlow} 2.4s ease-in-out infinite;
  svg {
    width: 11px;
    height: 11px;
  }
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;
const ServerBolt = () => (
  <ServerBoltMark title={i18n.t("hero.server.hint")} aria-label={i18n.t("hero.server.hint")} role="img">
    <BsLightningChargeFill aria-hidden="true" />
  </ServerBoltMark>
);

const CitySidebarTileName = styled.span`
  display: flex;
  align-items: center;
  line-height: 1.15;
  max-width: 100%;
  min-width: 0;
  font-size: 13px;
  font-weight: bold;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);

  /* Довга назва стискається з трикрапкою, а ⚡ завжди лишається видимим */
  & > .city-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  & > span:not(.city-name) {
    flex: none;
  }

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    font-size: 16px;
  }
`;

/* Країна під назвою: на вузькій планшетній панелі ховаємо, щоб не тіснило */
const CitySidebarTileSub = styled.span`
  display: none;
  line-height: 1.15;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
  opacity: 0.95;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.9);

  ${CITY_SIDEBAR_DESKTOP_MEDIA} {
    display: block;
  }
`;

const sidebarReorderGroupStyle = {
  position: "relative",
  flex: 1,
  minHeight: 0,
  margin: 0,
  padding: 0,
  overflowY: "auto",
  overflowX: "hidden",
};

// Два місця ближче за це (км) вважаємо одним містом — щоб не було однакових карток
const DUPLICATE_CITY_RADIUS_KM = 3;

/** Власна картка (не GPS) з тими самими координатами, або null. */
const findDuplicateCityCard = (cards, lat, lon) => {
  const latNum = Number(lat);
  const lonNum = Number(lon);
  if (!Number.isFinite(latNum) || !Number.isFinite(lonNum)) return null;
  const kmPerDegLon = 111.32 * Math.cos((latNum * Math.PI) / 180);
  return (
    cards.find((card) => {
      if (card.isMain) return false;
      const cardLat = Number(card.lat);
      const cardLon = Number(card.lon);
      if (!Number.isFinite(cardLat) || !Number.isFinite(cardLon)) return false;
      const dy = (cardLat - latNum) * 110.57;
      const dx = (cardLon - lonNum) * kmPerDegLon;
      return Math.hypot(dx, dy) < DUPLICATE_CITY_RADIUS_KM;
    }) || null
  );
};

// Скільки карток ліворуч і праворуч від видимої тримати змонтованими
const CAROUSEL_MOUNT_RADIUS = 1;

const WeatherCarousel = ({ children, labels = [], items = [], onReorder, onSwap, onDelete, isDarkMode, title }) => {
  // З 768px (планшет/ПК) пошук міст — бокова панель зліва, на телефоні — випадаючий список
  const isWideRow = useMediaQuery(WIDE_WEATHER_ROW_QUERY);
  const [isSidebarReorder, setIsSidebarReorder] = useState(false);
  // Назви в списках міст: короткі чи повні (пошук іде за повною)
  const shortNames = useShortPlaceNames();
  const shownName = (label) => displayPlace(label, shortNames, labels);
  const sidebarListRef = useRef(null);
  const scrollRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [cityQuery, setCityQuery] = useState("");
  const [isCityJumpOpen, setIsCityJumpOpen] = useState(false);
  const [isReorderOpen, setIsReorderOpen] = useState(false);
  // Порядок у списку під час перетягування; у картки застосовується, коли палець/мишу відпустили
  const [reorderIds, setReorderIds] = useState([]);
  const reorderIdsRef = useRef([]);
  const pendingActiveIdRef = useRef(null);
  const cityJumpRef = useRef(null);
  const itemsKey = items.map((item) => item.id).join("|");

  useEffect(() => {
    const ids = items.map((item) => item.id);
    reorderIdsRef.current = ids;
    setReorderIds(ids);
    // Лише коли змінився склад/порядок карток, а не на кожен рендер
  }, [itemsKey]);

  // Бету вимкнули, поки список був відкритий
  useEffect(() => {
    if (!onReorder) {
      setIsReorderOpen(false);
      setIsSidebarReorder(false);
    }
  }, [onReorder]);

  useEffect(() => {
    if (!isCityJumpOpen && !isReorderOpen) return undefined;
    const closeAll = () => {
      setIsCityJumpOpen(false);
      setIsReorderOpen(false);
    };
    const handleOutside = (e) => {
      if (cityJumpRef.current && !cityJumpRef.current.contains(e.target)) {
        closeAll();
      }
    };
    const handleEscape = (e) => {
      if (e.key === "Escape") closeAll();
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isCityJumpOpen, isReorderOpen]);

  const childrenArray = React.Children.toArray(children);
  const childCount = childrenArray.length;
  const animationsDisabled = useAnimationsDisabled();

  // Стрілки ◀ ▶ — посередині ВИДИМОЇ частини карток: картка на телефоні вища за екран,
  // і стрілка посередині всієї картки то зникала за краєм, то сиділа на тексті.
  // Пишемо CSS-змінну напряму (без setState) — прокрутка не перемальовує карусель
  const carouselMainRef = useRef(null);
  useEffect(() => {
    if (childCount < 2) return undefined;
    let raf = 0;
    const EDGE = 30; // стрілка не підходить до краю картки ближче
    const update = () => {
      raf = 0;
      const main = carouselMainRef.current;
      const cards = scrollRef.current;
      if (!main || !cards) return;
      const m = main.getBoundingClientRect();
      const c = cards.getBoundingClientRect();
      const visTop = Math.max(c.top, 0);
      const visBottom = Math.min(c.bottom, window.innerHeight);
      const center = visBottom - visTop > 2 * EDGE ? (visTop + visBottom) / 2 : (c.top + c.bottom) / 2;
      const y = Math.min(Math.max(center, c.top + EDGE), c.bottom - EDGE) - m.top;
      main.style.setProperty("--carousel-arrow-y", `${Math.round(y)}px`);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    // capture: ловимо прокрутку і сторінки, і будь-якого контейнера-прокрутника
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
    };
  }, [childCount]);

  const activeItemId = items[activeIndex]?.id ?? null;
  useEffect(() => {
    lastActiveWeatherCardId = activeItemId;
    window.dispatchEvent(new CustomEvent(WEATHER_ACTIVE_CARD_EVENT, { detail: { id: activeItemId } }));
  }, [activeItemId]);

  const scrollToIndex = useCallback((index, behavior = "smooth") => {
    const container = scrollRef.current;
    if (!container) return;
    const card = container.children[index];
    if (card) {
      container.scrollTo({ left: card.offsetLeft, behavior });
    }
  }, []);

  // Безкінечна карусель: з останньої картки ▶ веде на першу (і навпаки) не перемоткою
  // через усі картки, а миттєвим стрибком; сама картка м'яко проявляється на місці
  const wrapPendingRef = useRef(false);
  const changeSlide = useCallback((direction) => {
    if (childCount < 2) return;
    const rawIndex = activeIndex + direction;
    const wraps = rawIndex < 0 || rawIndex >= childCount;
    const nextIndex = (rawIndex + childCount) % childCount;
    setActiveIndex(nextIndex);
    if (wraps) {
      wrapPendingRef.current = true;
      scrollToIndex(nextIndex, "instant");
    } else {
      scrollToIndex(nextIndex);
    }
  }, [activeIndex, childCount, scrollToIndex]);

  // Після рендеру картка вже змонтована (не порожня заглушка) — проявляємо саме її,
  // без зсуву контейнера, тож сусідні картки й порожнеча не визирають
  useLayoutEffect(() => {
    if (!wrapPendingRef.current) return;
    wrapPendingRef.current = false;
    const card = scrollRef.current?.children[activeIndex];
    if (!card || animationsDisabled || typeof card.animate !== "function") return;
    card.animate(
      [
        { opacity: 0.25, transform: "scale(0.985)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: 280, easing: "ease-out" },
    );
  }, [activeIndex, animationsDisabled]);

  useEffect(() => {
    if (activeIndex >= childCount && childCount > 0) {
      setActiveIndex(childCount - 1);
    }
  }, [childCount, activeIndex]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return undefined;

    let timeoutId;
    const updateActiveIndex = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        const cards = Array.from(container.children);
        if (cards.length === 0) return;
        const nearestIndex = cards.reduce((bestIndex, card, index) => {
          const bestDistance = Math.abs(cards[bestIndex].offsetLeft - container.scrollLeft);
          const distance = Math.abs(card.offsetLeft - container.scrollLeft);
          return distance < bestDistance ? index : bestIndex;
        }, 0);
        setActiveIndex(nearestIndex);
      }, 50);
    };

    container.addEventListener("scroll", updateActiveIndex, { passive: true });
    return () => {
      clearTimeout(timeoutId);
      container.removeEventListener("scroll", updateActiveIndex);
    };
  }, [childCount]);

  // Свайп мишею на ПК, як пальцем на телефоні: тягнеш картку вбік — вона їде за мишею,
  // відпустив — переходить на сусідню (по колу, як стрілки). Дотик і тачпад гортають
  // карусель самі (нативна прокрутка), тому тут лише миша
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || childCount < 2) return undefined;
    const START_PX = 8; // з цього зсуву вже свайп, а не клік
    const SWITCH_PX = 60; // з цього — перехід на сусідню картку
    let drag = null;

    // Не перехоплюємо поля вводу й елементи, що самі гортаються вбік (графіки, стрічки годин)
    const canStartFrom = (target) => {
      if (!(target instanceof Element)) return false;
      if (target.closest("input, textarea, select, [contenteditable='true'], [data-no-carousel-drag]")) return false;
      for (let el = target; el && el !== container; el = el.parentElement) {
        const ox = getComputedStyle(el).overflowX;
        if ((ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth + 1) return false;
      }
      return true;
    };

    // Курсор просто над літерами — людина хоче виділити текст, а не гортати картки
    const isOverText = (target, x, y) => {
      if (target.closest("button, a, [role='button'], [role='tab']")) return false;
      if (getComputedStyle(target).userSelect === "none") return false;
      const range = document.createRange();
      return [...target.childNodes].some((node) => {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) return false;
        range.selectNodeContents(node);
        return [...range.getClientRects()].some((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
      });
    };

    const restore = () => {
      container.style.scrollSnapType = "";
      container.style.scrollBehavior = "";
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };

    const onDown = (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || !canStartFrom(e.target)) return;
      if (isOverText(e.target, e.clientX, e.clientY)) return;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        scroll: container.scrollLeft,
        index: activeIndexRef.current,
        active: false,
      };
    };

    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.active) {
        if (Math.abs(dy) > START_PX && Math.abs(dy) >= Math.abs(dx)) {
          drag = null; // рух угору-вниз — це не свайп
          return;
        }
        if (Math.abs(dx) <= START_PX) return;
        drag.active = true;
        container.setPointerCapture?.(e.pointerId);
        container.style.scrollSnapType = "none";
        container.style.scrollBehavior = "auto";
        document.body.style.userSelect = "none";
        document.body.style.cursor = "grabbing";
        window.getSelection?.()?.removeAllRanges();
      }
      container.scrollLeft = drag.scroll - dx;
    };

    const onUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { active, index, x } = drag;
      drag = null;
      if (!active) return;
      const dx = e.clientX - x;
      restore();
      // Після свайпу кнопка/плитка під мишею не повинна «клацнути»
      const swallowClick = (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      window.addEventListener("click", swallowClick, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallowClick, { capture: true }), 0);

      const direction = dx <= -SWITCH_PX ? 1 : dx >= SWITCH_PX ? -1 : 0;
      const raw = index + direction;
      const wraps = raw < 0 || raw >= childCount;
      const next = (raw + childCount) % childCount;
      setActiveIndex(next);
      if (wraps) {
        wrapPendingRef.current = true;
        scrollToIndex(next, "instant");
      } else {
        scrollToIndex(next);
      }
    };

    const onCancel = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { active, index } = drag;
      drag = null;
      if (!active) return;
      restore();
      scrollToIndex(index);
    };

    // Картинки й посилання браузер інакше тягне як файл
    const onDragStart = (e) => {
      if (drag) e.preventDefault();
    };

    container.addEventListener("pointerdown", onDown);
    container.addEventListener("pointermove", onMove);
    container.addEventListener("pointerup", onUp);
    container.addEventListener("pointercancel", onCancel);
    container.addEventListener("dragstart", onDragStart);
    return () => {
      container.removeEventListener("pointerdown", onDown);
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerup", onUp);
      container.removeEventListener("pointercancel", onCancel);
      container.removeEventListener("dragstart", onDragStart);
      restore();
    };
  }, [childCount, scrollToIndex]);

  const jumpTo = (index) => {
    setActiveIndex(index);
    scrollToIndex(index);
    setIsCityJumpOpen(false);
    setCityQuery("");
  };

  useEffect(() => {
    const handleJump = (e) => {
      const index = items.findIndex((item) => item.id === e.detail?.id);
      if (index === -1) return;
      setActiveIndex(index);
      scrollToIndex(index);
    };
    window.addEventListener(WEATHER_CAROUSEL_JUMP_EVENT, handleJump);
    return () => window.removeEventListener(WEATHER_CAROUSEL_JUMP_EVENT, handleJump);
  }, [items, scrollToIndex]);

  const handleReorderPreview = (ids) => {
    reorderIdsRef.current = ids;
    setReorderIds(ids);
  };

  // Відпустили картку в списку — переставляємо самі картки, а на екрані лишаємо ту, що була
  const commitReorder = () => {
    const nextIds = reorderIdsRef.current;
    if (!onReorder || nextIds.join("|") === itemsKey) return;
    pendingActiveIdRef.current = items[activeIndex]?.id ?? null;
    onReorder(nextIds);
  };

  useEffect(() => {
    const activeId = pendingActiveIdRef.current;
    if (activeId === null) return;
    pendingActiveIdRef.current = null;
    const nextIndex = items.findIndex((item) => item.id === activeId);
    if (nextIndex === -1) return;
    setActiveIndex(nextIndex);
    requestAnimationFrame(() => {
      const container = scrollRef.current;
      const card = container?.children[nextIndex];
      if (card) container.scrollTo({ left: card.offsetLeft, behavior: "auto" });
    });
    // Спрацьовує, коли App застосував новий порядок карток
  }, [itemsKey]);

  // Яке місто чекає на підтвердження видалення (id картки)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  useEffect(() => {
    if (confirmDeleteId === null) return undefined;
    const timer = setTimeout(() => setConfirmDeleteId(null), 6000);
    return () => clearTimeout(timer);
  }, [confirmDeleteId]);
  useEffect(() => {
    setConfirmDeleteId(null);
  }, [isCityJumpOpen]);
  useEffect(() => {
    if (childCount < 2) setIsCityJumpOpen(false);
  }, [childCount]);

  const deleteCityAt = (index) => {
    const item = items[index];
    if (!item) return;
    setConfirmDeleteId(null);
    // Лишаємо на екрані ту саму картку (або сусідню, якщо видаляють поточну)
    const neighbor = items[index + 1] ? index + 1 : index - 1;
    const stayIndex = index === activeIndex ? neighbor : activeIndex;
    pendingActiveIdRef.current = items[stayIndex]?.id ?? null;
    onDelete(item.id);
  };

  // Панель: замість кутової кнопки — розмита плитка з «Видалити» і «Скасувати»
  const renderSidebarDeleteConfirm = (index) => {
    const deleteText = i18n.t("newsWeather.Weather.vydalyty");
    const cancelText = i18n.t("newsWeather.Weather.skasuvaty");
    const yesText = i18n.t("ui.App.tak");
    const noText = i18n.t("ui.App.ni");
    return (
      <CitySidebarConfirm
        key="confirm"
        as={motion.div}
        role="group"
        aria-label={`${deleteText}: ${items[index]?.label}?`}
        initial={animationsDisabled ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={animationsDisabled ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
      >
        <span>{deleteText}?</span>
        <div>
          <button type="button" data-kind="delete" title={deleteText} onClick={() => deleteCityAt(index)}>
            <FaTrashCan aria-hidden="true" />
            <span>{yesText}</span>
          </button>
          <button type="button" data-kind="cancel" title={cancelText} autoFocus onClick={() => setConfirmDeleteId(null)}>
            <FaXmark aria-hidden="true" />
            <span>{noText}</span>
          </button>
        </div>
      </CitySidebarConfirm>
    );
  };

  // GPS-картку не видаляють — у неї кнопки немає
  // plain: у панелі підтвердження показує окремий шар, а кнопка в куті лишається кошиком
  const renderDeleteButton = (index, { plain = false } = {}) => {
    const item = items[index];
    if (!onDelete || !item || item.isMain) return null;
    const isConfirm = !plain && confirmDeleteId === item.id;
    const deleteText = i18n.t("newsWeather.Weather.vydalyty");
    const hint = `${deleteText}: ${item.label}`;
    return (
      <CityDeleteButton
        type="button"
        data-city-delete=""
        $confirm={isConfirm}
        title={hint}
        aria-label={isConfirm ? `${hint}?` : hint}
        onClick={() => {
          if (!isConfirm) {
            setConfirmDeleteId(item.id);
            return;
          }
          deleteCityAt(index);
        }}
      >
        {isConfirm ? (
          <>
            <FaTrashCan aria-hidden="true" />
            {`${deleteText}?`}
          </>
        ) : (
          <FaTrashCan aria-hidden="true" />
        )}
      </CityDeleteButton>
    );
  };

  // Номери карток під каруселлю: затиснув і перетягнув — картки міняються місцями
  const pageIds = items.map((item) => String(item.id));
  const pageDrag = useHoldReorder(pageIds, (next) => {
    if (!onSwap) return;
    pendingActiveIdRef.current = items[activeIndex]?.id ?? null;
    onSwap(next.map((id) => items[pageIds.indexOf(id)].id));
  });

  // Плитки міст у боковій панелі: тягнуть за ручку ⠿. З клавіатури — Alt + стрілки вгору/вниз.
  // Поки тягнуть — порядок лише в панелі; відпустили — переставляємо самі картки
  const pageIdsKey = pageIds.join("|");
  const [sidebarOrder, setSidebarOrder] = useState(null);
  const sidebarOrderRef = useRef(null);
  useEffect(() => {
    sidebarOrderRef.current = null;
    setSidebarOrder(null);
  }, [pageIdsKey]);
  const handleSidebarReorder = (next) => {
    sidebarOrderRef.current = next;
    setSidebarOrder(next);
  };
  const commitSidebarOrder = () => {
    const next = sidebarOrderRef.current;
    sidebarOrderRef.current = null;
    if (!onSwap || !next || next.join("|") === pageIdsKey) {
      setSidebarOrder(null);
      return;
    }
    // Новий порядок лишається на екрані, доки картки не переставляться (без стрибка назад)
    pendingActiveIdRef.current = items[activeIndex]?.id ?? null;
    onSwap(next.map((id) => items[pageIds.indexOf(id)].id));
  };
  const setSidebarList = useCallback((node) => {
    sidebarListRef.current = node;
  }, []);
  const moveTile = (index, dir) => {
    const target = index + dir;
    if (!onSwap || target < 0 || target >= items.length) return;
    pendingActiveIdRef.current = items[activeIndex]?.id ?? null;
    onSwap(swapIds(pageIds, pageIds[index], pageIds[target]).map((id) => items[pageIds.indexOf(id)].id));
  };

  // Вибраний номер у ряду завжди на видноті (на телефоні ряд гортається)
  const numberTrackRef = useRef(null);
  const setNumberTrack = useCallback(
    (node) => {
      numberTrackRef.current = node;
      pageDrag.containerRef(node);
    },
    [pageDrag.containerRef],
  );
  useEffect(() => {
    const track = numberTrackRef.current;
    const button = track?.querySelector('[data-page-active="true"]');
    if (!button) return;
    const left = button.offsetLeft - track.offsetLeft - (track.clientWidth - button.offsetWidth) / 2;
    track.scrollTo({ left, behavior: "smooth" });
  }, [activeIndex, childCount]);

  // Телефон: ширина плитки така, щоб у ряд ставало ціле число номерів (не вужчих за 52px) без обрізаних
  useLayoutEffect(() => {
    const track = numberTrackRef.current;
    if (isWideRow || !track || typeof ResizeObserver === "undefined") return undefined;
    const fit = () => {
      const width = track.getBoundingClientRect().width;
      if (!width) return;
      const count = Math.max(1, Math.min(childCount, Math.floor((width + 1) / 53)));
      track.style.setProperty("--page-w", `${(width - (count - 1)) / count}px`);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(track);
    return () => observer.disconnect();
  }, [isWideRow, childCount]);

  // Кнопки з номерами карток (big — великі, для ряду зі стрілками на телефоні)
  const renderPageButtons = (big) =>
    pageDrag.order.map((id) => {
      // Номер картки до перестановки: поки тягнуть, видно, яка куди переїжджає
      const i = pageIds.indexOf(id);
      return (
        <CarouselPageButton
          key={id}
          type="button"
          $big={big}
          data-page-active={i === activeIndex}
          $active={i === activeIndex}
          {...pageDrag.bind(id)}
          title={items[i]?.label}
          onClick={() => {
            if (pageDrag.wasDragged()) return;
            setActiveIndex(i);
            scrollToIndex(i);
          }}
        >
          {i + 1}
        </CarouselPageButton>
      );
    });

  const reorderLabelById = Object.fromEntries(items.map((item) => [item.id, item]));

  const normalizedQuery = cityQuery.trim().toLowerCase();
  const matchingCities = labels
    .map((label, index) => ({ label: label || i18n.t("ui.App.kartka", { v0: index + 1 }), index }))
    .filter(({ label }) => !normalizedQuery || label.toLowerCase().includes(normalizedQuery));

  const showArrows = usePrefValue(CAROUSEL_ARROWS_HIDDEN_KEY, "false") !== "true";
  const showNumbers = usePrefValue(CAROUSEL_NUMBERS_HIDDEN_KEY, "false") !== "true";

  const cityJumpBlock = childCount > 1 && (
        <CityJumpWrapper ref={cityJumpRef}>
          {title && (
            <CityJumpTitle $isDarkMode={isDarkMode}>
              <WeatherTitleContent>
                <FaCloudSun aria-hidden="true" />
                {title}
              </WeatherTitleContent>
            </CityJumpTitle>
          )}
          <CityJumpToggle
            type="button"
            $isDarkMode={isDarkMode}
            aria-expanded={isCityJumpOpen}
            title={i18n.t("ui.App.znaitySeredStvorenykhKartok")}
            onClick={() => {
              setIsReorderOpen(false);
              setIsCityJumpOpen((open) => !open);
            }}
          >
            <FaMagnifyingGlass aria-hidden="true" />
            {/* Коротко, щоб влазило на вузькому телефоні; повне пояснення — у підказці */}
            <CityJumpLabel>
              <span>{i18n.t("ui.App.znaityMisto").replace(/\s*[(（]\s*$/, "")}</span>
              <small>{i18n.t("ui.App.stvorenoMist", { total: childCount })}</small>
            </CityJumpLabel>
            <span aria-hidden="true">{isCityJumpOpen ? "▲" : "▼"}</span>
          </CityJumpToggle>
          {onReorder && (
            <ReorderToggle
              type="button"
              $isDarkMode={isDarkMode}
              $active={isReorderOpen}
              aria-expanded={isReorderOpen}
              title={i18n.t("ui.App.zminytyPoriadokKartokBeta")}
              onClick={() => {
                setIsCityJumpOpen(false);
                setIsReorderOpen((open) => !open);
              }}
            >
              <FaArrowsUpDown aria-hidden="true" />
              <span>{i18n.t("ui.App.poriadok")}</span>
            </ReorderToggle>
          )}
          <ArrowsSwitchButton
            type="button"
            data-skin-btn=""
            role="switch"
            $isDarkMode={isDarkMode}
            $active={showArrows}
            aria-checked={showArrows}
            title={showArrows ? i18n.t("ui.App.skhovatyStrilky") : i18n.t("ui.App.pokazatyStrilky")}
            aria-label={i18n.t("ui.App.strilkyHortanniaKartok")}
            onClick={() => togglePrefFlag(CAROUSEL_ARROWS_HIDDEN_KEY)}
          >
            <SwitchGlyph $off={!showArrows}>◀▶</SwitchGlyph>
            <SwitchCaption>{i18n.t("ui.App.strilkyKorotko")}</SwitchCaption>
          </ArrowsSwitchButton>
          <CarouselSwitchButton
            type="button"
            role="switch"
            $isDarkMode={isDarkMode}
            $active={showNumbers}
            aria-checked={showNumbers}
            title={showNumbers ? i18n.t("ui.App.skhovatyNomeryKartok") : i18n.t("ui.App.pokazatyNomeryKartok")}
            aria-label={i18n.t("ui.App.nomeryKartok")}
            onClick={() => togglePrefFlag(CAROUSEL_NUMBERS_HIDDEN_KEY)}
          >
            <SwitchGlyph $off={!showNumbers}>123</SwitchGlyph>
            <SwitchCaption>{i18n.t("ui.App.nomeryKorotko")}</SwitchCaption>
          </CarouselSwitchButton>
          <AnimatePresence>
          {isReorderOpen && onReorder && (
            <CityJumpDropdown
              key="reorder"
              as={motion.div}
              {...cityDropdownMotion(animationsDisabled)}
              $isDarkMode={isDarkMode}
            >
              <ReorderHint $isDarkMode={isDarkMode}>
                {i18n.t("ui.App.potiahnitZaShchobZminyty")}
              </ReorderHint>
              <Reorder.Group
                as="ul"
                axis="y"
                values={reorderIds}
                onReorder={handleReorderPreview}
                layoutScroll
                style={{ margin: 0, padding: 0, maxHeight: 300, overflowY: "auto" }}
              >
                {reorderIds.map((id, index) =>
                  reorderLabelById[id] ? (
                    <ReorderRow
                      key={id}
                      item={{ ...reorderLabelById[id], label: shownName(reorderLabelById[id].label) }}
                      index={index}
                      isDarkMode={isDarkMode}
                      onDragEnd={commitReorder}
                    />
                  ) : null,
                )}
              </Reorder.Group>
            </CityJumpDropdown>
          )}
          {isCityJumpOpen && (
            <CityJumpDropdown
              key="search"
              as={motion.div}
              {...cityDropdownMotion(animationsDisabled)}
              $isDarkMode={isDarkMode}
            >
              <CityJumpSearchBox $isDarkMode={isDarkMode}>
              <FaMagnifyingGlass aria-hidden="true" />
              <CityJumpInput
                type="search"
                autoFocus
                $isDarkMode={isDarkMode}
                value={cityQuery}
                placeholder={i18n.t("ui.App.nazvaMista")}
                aria-label={i18n.t("ui.App.poshukSeredStvorenykhKartok")}
                onChange={(e) => setCityQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && matchingCities.length > 0) {
                    jumpTo(matchingCities[0].index);
                  }
                }}
              />
              </CityJumpSearchBox>
              <CityJumpList>
                <AnimatePresence initial={false}>
                {matchingCities.map(({ label, index }) => (
                  <CityJumpItem
                    as={motion.li}
                    {...cityRowMotion(animationsDisabled)}
                    key={`city-jump-${items[index]?.id ?? index}`}
                    $active={index === activeIndex}
                    $isDarkMode={isDarkMode}
                  >
                    <button type="button" title={label} onClick={() => jumpTo(index)}>
                      {index + 1}. {shownName(label)}
                      {items[index]?.isServer && <ServerBolt />}
                    </button>
                    {renderDeleteButton(index)}
                  </CityJumpItem>
                ))}
                </AnimatePresence>
              </CityJumpList>
              {matchingCities.length === 0 && (
                <CityJumpEmpty $isDarkMode={isDarkMode}>{i18n.t("ui.App.takohoMistaNemaieSered")}</CityJumpEmpty>
              )}
            </CityJumpDropdown>
          )}
          </AnimatePresence>
        </CityJumpWrapper>
      );

  // Сховати/показати — плитка «Сховати панель» у меню картки.
  // Схована панель лишається в розмітці згорнутою (ширина 0) — так згортання й розгортання плавні
  const isCitySidebarHidden = usePrefValue(CITY_SIDEBAR_HIDDEN_KEY, "false") === "true";
  // З планшета панель є завжди — навіть з однією карткою чи поки картки вантажаться
  const hasCitySidebar = isWideRow;

  // Після згортання/розгортання ширина карток змінилась — ставимо поточну точно на місце
  const handleSidebarTransitionEnd = (e) => {
    if (e.target !== e.currentTarget || e.propertyName !== "flex-basis") return;
    const container = scrollRef.current;
    const card = container?.children[activeIndex];
    if (card) container.scrollTo({ left: card.offsetLeft, behavior: "auto" });
  };

  // Планшет/ПК: міряємо рамку поточної картки — по ній панель міст бере верх і висоту,
  // а номери 1, 2, 3… стають у низ основної частини картки (не під карткою).
  // ResizeObserver — бо висота картки міняється (вкладки, графік, завантаження)
  const [sidebarBox, setSidebarBox] = useState(null);
  useEffect(() => {
    // Панель є і з однією карткою (рівняється по ній), і без карток — тоді має власну висоту
    if (!isWideRow || childCount < 1) {
      setSidebarBox(null);
      return undefined;
    }
    const container = scrollRef.current;
    const slide = container?.children[activeIndex];
    const card = slide?.querySelector("[data-weather-card]") || slide;
    if (!container || !card) return undefined;
    const measure = () => {
      const containerRect = container.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      if (cardRect.height <= 0) return;
      const main = card.querySelector("[data-weather-card-main]");
      const mainRect = main?.getBoundingClientRect();
      // Ліво рахуємо від картки, а не від екрана: під час гортання картка ще їде,
      // а на місці вона завжди стоїть біля лівого відступу контейнера
      const paddingLeft = parseFloat(getComputedStyle(container).paddingLeft) || 0;
      const next = {
        top: Math.max(0, Math.round(cardRect.top - containerRect.top)),
        height: Math.round(cardRect.height),
        mainLeft: Math.round(paddingLeft + (mainRect ? mainRect.left - cardRect.left : 0)),
        mainWidth: Math.round(mainRect ? mainRect.width : cardRect.width),
        // Без номерів основна частина вища (MainBannerArea) — рахуємо від звичайної висоти,
        // щоб номери зникали й з'являлися на своєму місці, а не стрибали
        mainBottom: Math.round(
          (mainRect ? mainRect.top + Math.min(mainRect.height, CARD_MAIN_HEIGHT) : cardRect.bottom) - containerRect.top,
        ),
        cardBottom: Math.round(cardRect.bottom - containerRect.top),
      };
      setSidebarBox((prev) =>
        prev && Object.keys(next).every((key) => prev[key] === next[key]) ? prev : next,
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    observer.observe(container);
    return () => observer.disconnect();
  }, [isWideRow, activeIndex, childCount]);

  // Окремо вимикаються в «Налаштування» картки та в панелі міст
  const numbersInCard = isWideRow && !!sidebarBox;
  // Номери — по центру смуги між основною частиною картки й її нижньою рамкою.
  // Якщо смуга вужча за кнопки (30px + запас) — ставимо по центру смуги 40px,
  // яку основна частина лишає під номери (padding-bottom у MainBannerArea, Weather.jsx)
  const NUMBER_BUTTON_ROOM = 40;
  const numbersCenterY = numbersInCard
    ? sidebarBox.cardBottom - sidebarBox.mainBottom >= NUMBER_BUTTON_ROOM
      ? (sidebarBox.mainBottom + sidebarBox.cardBottom) / 2
      : sidebarBox.mainBottom - NUMBER_BUTTON_ROOM / 2
    : 0;

  // Фото для плиток панелі — той самий фон, що обрано для кожної картки
  const [cardBgs, setCardBgs] = useState({});
  useEffect(() => {
    if (!hasCitySidebar) return undefined;
    let cancelled = false;
    Promise.all(
      items.map((item) =>
        localforage
          .getItem(`bgMode_${item.id}`)
          .then((src) => [item.id, src])
          .catch(() => [item.id, null]),
      ),
    ).then((entries) => {
      if (cancelled) return;
      setCardBgs(Object.fromEntries(entries.filter(([, src]) => src && src !== "wiki")));
    });
    return () => {
      cancelled = true;
    };
    // Перечитуємо, коли змінився склад карток або панель щойно з'явилась
  }, [itemsKey, hasCitySidebar]);

  useEffect(() => {
    const handleBgChange = (e) => {
      const { id, src } = e.detail || {};
      if (id != null) setCardBgs((prev) => ({ ...prev, [id]: src }));
    };
    window.addEventListener(CARD_BG_CHANGE_EVENT, handleBgChange);
    return () => window.removeEventListener(CARD_BG_CHANGE_EVENT, handleBgChange);
  }, []);

  // Поточне місто в панелі завжди видно: підкручуємо лише сам список, а не сторінку
  useEffect(() => {
    const list = sidebarListRef.current;
    if (!list) return;
    const activeItem = list.querySelector('[data-active="true"]');
    if (!activeItem) return;
    const itemTop = activeItem.offsetTop;
    const itemBottom = itemTop + activeItem.offsetHeight;
    if (itemTop < list.scrollTop) {
      list.scrollTop = itemTop;
    } else if (itemBottom > list.scrollTop + list.clientHeight) {
      list.scrollTop = itemBottom - list.clientHeight;
    }
  }, [activeIndex, hasCitySidebar, isSidebarReorder]);

  // Рядки панелі: з пошуком — знайдені, інакше — у порядку, який зараз тягнуть
  const sidebarRows = cityQuery.trim()
    ? matchingCities
    : (sidebarOrder || pageIds)
        .map((id) => matchingCities.find((city) => pageIds[city.index] === id))
        .filter(Boolean);

  const citySidebar = hasCitySidebar && (
    <CitySidebarShell
      $collapsed={isCitySidebarHidden}
      $noAnim={animationsDisabled}
      style={sidebarBox ? { marginTop: sidebarBox.top, height: sidebarBox.height } : undefined}
      onTransitionEnd={handleSidebarTransitionEnd}
      inert={isCitySidebarHidden}
      aria-hidden={isCitySidebarHidden || undefined}
    >
    <CitySidebar
      $isDarkMode={isDarkMode}
      $collapsed={isCitySidebarHidden}
      $noAnim={animationsDisabled}
      aria-label={i18n.t("ui.App.moiMista")}
      style={sidebarBox ? { height: "100%", maxHeight: "none" } : undefined}
    >
      <CitySidebarTop>
      {title && (
        <CitySidebarTitle>
          <WeatherTitleContent>
            <FaCloudSun aria-hidden="true" />
            {title}
          </WeatherTitleContent>
        </CitySidebarTitle>
      )}
      <CitySidebarHeader>
        <span title={i18n.t("ui.App.moiMista2", { childCount: childCount })}>{i18n.t("ui.App.mista")}{childCount})</span>
        {onReorder && (
          <CitySidebarIconButton
            type="button"
            $active={isSidebarReorder}
            aria-pressed={isSidebarReorder}
            title={i18n.t("ui.App.zminytyPoriadokKartokBeta")}
            aria-label={i18n.t("ui.App.zminytyPoriadokKartokBeta")}
            onClick={() => setIsSidebarReorder((on) => !on)}
          >
            <FaArrowsUpDown aria-hidden="true" />
          </CitySidebarIconButton>
        )}
      </CitySidebarHeader>
      </CitySidebarTop>
      {isSidebarReorder && onReorder ? (
        <>
          <ReorderHint $isDarkMode={isDarkMode}>{i18n.t("ui.App.tiahnitZaBeta")}</ReorderHint>
          <Reorder.Group
            as="ul"
            axis="y"
            values={reorderIds}
            onReorder={handleReorderPreview}
            layoutScroll
            style={sidebarReorderGroupStyle}
          >
            {reorderIds.map((id, index) =>
              reorderLabelById[id] ? (
                <ReorderRow
                  key={id}
                  item={{ ...reorderLabelById[id], label: shownName(reorderLabelById[id].label) }}
                  index={index}
                  isDarkMode={isDarkMode}
                  onDragEnd={commitReorder}
                />
              ) : null,
            )}
          </Reorder.Group>
        </>
      ) : (
        <>
          <CityJumpInput
            type="search"
            $isDarkMode={isDarkMode}
            value={cityQuery}
            placeholder={i18n.t("ui.App.poshuk")}
            aria-label={i18n.t("ui.App.poshukSeredStvorenykhKartok")}
            onChange={(e) => setCityQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matchingCities.length > 0) {
                jumpTo(matchingCities[0].index);
              }
            }}
          />
          <CitySidebarList
            ref={setSidebarList}
            as={Reorder.Group}
            axis="y"
            layoutScroll
            values={sidebarRows.map(({ index }) => pageIds[index])}
            onReorder={handleSidebarReorder}
          >
            <AnimatePresence initial={false}>
            {sidebarRows.map(({ label, index }) => {
              const isActive = index === activeIndex;
              // «Жмеринка (Вінницька обл., Україна)» → назва + «Вінницька обл., Україна»;
              // без дужок — як раніше, по першій комі
              // (лише формат бази з областю; у «Попівка, … район, … область (UA)» дужки — код країни)
              const parenAll = label.match(/^(.*?)\s*\((.*)\)\s*$/);
              const paren = parenAll && /обл\.|Україна/.test(parenAll[2]) ? parenAll : null;
              const [cityName, ...rest] = paren ? [paren[1]] : label.split(",");
              // Короткий режим: лише назва; область показуємо, тільки щоб розрізнити однакові
              const isShort = shownName(label) !== label;
              const cityRest = isShort ? "" : paren ? paren[2].trim() : rest.join(",").trim();
              const cardId = items[index]?.id;
              return (
                <SidebarReorderItem
                  {...cityRowMotion(animationsDisabled)}
                  key={`city-sidebar-${cardId ?? index}`}
                  value={pageIds[index]}
                  onDragEnd={commitSidebarOrder}
                  data-active={isActive ? "true" : undefined}
                  $confirm={confirmDeleteId === cardId}
                >
                  {(dragControls, isLifted) => (
                  <>
                  <CitySidebarTile
                    data-skin-photo=""
                    type="button"
                    title={label}
                    $active={isActive}
                    $lifted={isLifted}
                    aria-current={isActive ? "true" : undefined}
                    onClick={() => jumpTo(index)}
                    onKeyDown={(e) => {
                      if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
                      e.preventDefault();
                      moveTile(index, e.key === "ArrowUp" ? -1 : 1);
                    }}
                  >
                    <CardBgThumb src={cardBgs[cardId] || DEFAULT_CARD_BG} />
                    <CitySidebarTileName>
                      <span className="city-name">{index + 1}. {isShort ? shownName(label) : cityName.trim()}</span>
                      {items[index]?.isServer && <ServerBolt />}
                    </CitySidebarTileName>
                    {cityRest && <CitySidebarTileSub>{cityRest}</CitySidebarTileSub>}
                  </CitySidebarTile>
                  {onSwap && !cityQuery.trim() && (
                    <CitySidebarDragHandle
                      type="button"
                      title={i18n.t("climateMap.dragHint")}
                      aria-label={i18n.t("climateMap.dragItem", { title: label })}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        dragControls.start(e);
                      }}
                    >
                      <MdDragIndicator aria-hidden="true" />
                    </CitySidebarDragHandle>
                  )}
                  {renderDeleteButton(index, { plain: true })}
                  {/* Поява й зникнення (і «Ні», і самоскасування) — плавні */}
                  <AnimatePresence>
                    {confirmDeleteId === cardId && cardId != null && renderSidebarDeleteConfirm(index)}
                  </AnimatePresence>
                  </>
                  )}
                </SidebarReorderItem>
              );
            })}
            </AnimatePresence>
          </CitySidebarList>
          {matchingCities.length === 0 && labels.length > 0 && (
            <CityJumpEmpty $isDarkMode={isDarkMode}>{i18n.t("ui.App.nemaieTakohoMista")}</CityJumpEmpty>
          )}
        </>
      )}
      {/* Окремо вмикаємо/вимикаємо стрілки ◀ ▶ і номери 1, 2, 3… */}
      <CitySidebarFooterTitle>
        <FaEyeSlash aria-hidden="true" />
        {i18n.t("ui.App.prykhovatyElementy")}
      </CitySidebarFooterTitle>
      <CitySidebarFooter>
        <CitySidebarIconButton
          type="button"
          data-skin-btn=""
          role="switch"
          $active={showArrows}
          aria-checked={showArrows}
          title={showArrows ? i18n.t("ui.App.skhovatyStrilky") : i18n.t("ui.App.pokazatyStrilky")}
          aria-label={i18n.t("ui.App.strilkyHortanniaKartok")}
          onClick={() => togglePrefFlag(CAROUSEL_ARROWS_HIDDEN_KEY)}
        >
          <SwitchGlyph $off={!showArrows}>◀▶</SwitchGlyph>
          <SwitchCaption>{i18n.t("ui.App.strilkyKorotko")}</SwitchCaption>
        </CitySidebarIconButton>
        <CitySidebarIconButton
          type="button"
          data-skin-btn=""
          role="switch"
          $active={showNumbers}
          aria-checked={showNumbers}
          title={showNumbers ? i18n.t("ui.App.skhovatyNomeryKartok") : i18n.t("ui.App.pokazatyNomeryKartok")}
          aria-label={i18n.t("ui.App.nomeryKartok")}
          onClick={() => togglePrefFlag(CAROUSEL_NUMBERS_HIDDEN_KEY)}
        >
          <SwitchGlyph $off={!showNumbers}>123</SwitchGlyph>
          <SwitchCaption>{i18n.t("ui.App.nomeryKorotko")}</SwitchCaption>
        </CitySidebarIconButton>
      </CitySidebarFooter>
    </CitySidebar>
    </CitySidebarShell>
  );

  return (
    <WeatherCarouselWrapper>
      <WeatherCarouselLayout>
      {citySidebar}
      <CarouselMain ref={carouselMainRef}>
      {!isWideRow && cityJumpBlock}
      {/* data-card-numbers: номери 1, 2, 3… стоять у картці — вона лишає під них смугу внизу,
          щоб кнопки не лягали на плитки (див. MainBannerArea у Weather.jsx) */}
      <WeatherCardsContainer
        ref={scrollRef}
        data-glued={childCount > 1 ? "" : undefined}
        data-numbers-hidden={childCount > 1 && !showNumbers ? "" : undefined}
        data-no-anim={animationsDisabled ? "" : undefined}
        data-card-numbers={isWideRow && showNumbers && childCount > 1 ? "" : undefined}
      >
        {/* Монтуємо лише видиму картку та сусідні; далекі — порожні заглушки тієї ж ширини, щоб не тримати їх у пам'яті */}
        {childrenArray.map((child, i) =>
          Math.abs(i - activeIndex) <= CAROUSEL_MOUNT_RADIUS ? (
            child
          ) : (
            <div key={child.key} aria-hidden="true" />
          ),
        )}
      </WeatherCardsContainer>
      {childCount > 1 && (
        <CarouselNav
          ref={numbersInCard ? pageDrag.containerRef : undefined}
          $inCard={numbersInCard}
          $hidden={!showNumbers}
          $noAnim={animationsDisabled}
          inert={!showNumbers}
          aria-hidden={!showNumbers || undefined}
          style={
            numbersInCard
              ? {
                  left: sidebarBox.mainLeft,
                  width: sidebarBox.mainWidth,
                  top: numbersCenterY,
                }
              : undefined
          }
        >
          {numbersInCard ? (
            renderPageButtons(false)
          ) : (
            <>
              <CarouselNumberArrow type="button" aria-label={i18n.t("ui.App.poperedniaKartka")} onClick={() => jumpTo((activeIndex - 1 + childCount) % childCount)}>
                ‹
              </CarouselNumberArrow>
              <CarouselNumberTrack ref={setNumberTrack}>{renderPageButtons(true)}</CarouselNumberTrack>
              <CarouselNumberArrow type="button" aria-label={i18n.t("ui.App.nastupnaKartka")} onClick={() => jumpTo((activeIndex + 1) % childCount)}>
                ›
              </CarouselNumberArrow>
            </>
          )}
        </CarouselNav>
      )}
      {childCount > 1 && (
        <>
          <CarouselSideButton
            type="button"
            $direction="previous"
            $hidden={!showArrows}
            $noAnim={animationsDisabled}
            inert={!showArrows}
            aria-hidden={!showArrows || undefined}
            aria-label={i18n.t("ui.App.poperedniaKartka")}
            onClick={() => changeSlide(-1)}
          >
            ◀
          </CarouselSideButton>
          <CarouselSideButton
            type="button"
            $direction="next"
            $hidden={!showArrows}
            $noAnim={animationsDisabled}
            inert={!showArrows}
            aria-hidden={!showArrows || undefined}
            aria-label={i18n.t("ui.App.nastupnaKartka")}
            onClick={() => changeSlide(1)}
          >
            ▶
          </CarouselSideButton>
        </>
      )}
      </CarouselMain>
      </WeatherCarouselLayout>
    </WeatherCarouselWrapper>
  );
};

const phraseFlyOut = keyframes`
  0% { opacity: 0; transform: translate(calc(var(--x) * 0.1), calc(var(--y) * 0.1)) scale(0.5); }
  20% { opacity: 1; }
  80% { opacity: 0.8; }
  100% { opacity: 0; transform: translate(var(--x), var(--y)) scale(1.2); }
`;

const ParticleSymbol = styled.span`
  position: absolute;
  top: 50%;
  left: 50%;
  /* Середина іскри — на середині фрази, інакше вона звисає на копірайт */
  margin: -10px 0 0 -7px;
  line-height: 20px;
  pointer-events: none;
  color: ${(props) => (props.$isNew ? "#94fffa" : "#ffb36c")};
  font-size: 14px;
  z-index: 10001;
  animation: ${phraseFlyOut} 3s ease-out infinite;
  animation-delay: ${(props) => props.$delay}s;
  --x: ${(props) => props.$x}px;
  --y: ${(props) => props.$y}px;
`;

const LoadingPhraseWrapper = styled.div`
  position: relative;
  display: inline-block;
  transition: all 0.5s ease;
  ${(props) =>
    props.$isNew &&
    css`
      color: #94fffa;
      text-shadow: 0 0 12px rgba(148, 255, 250, 0.9);
      font-weight: bold;
      &::before {
        /* Підпис мовою сайту — з атрибута data-new-label */
        content: attr(data-new-label) ": ";
        font-size: 0.8em;
        color: orange;
      }
    `}
`;

// Назва угоди у faqData.json — за нею довідка знаходить питання
const AGREEMENT_QUESTION = "Угода користувача";

const SECTION_ORDER_STORAGE_KEY = "siteSectionsOrder";

// Збережений порядок розділів не знає про розділи, додані пізніше, — дописуємо їх у кінець
const withNewSections = (list) => [
  ...list,
  ...DEFAULT_SITE_SECTIONS.filter((d) => !list.some((s) => s.key === d.key)),
];

// Збережені картки не повинні затирати ті, що вже встигли завантажитися (напр. Київ у нового відвідувача)
const mergeSavedWeatherCards = (prev, savedCards) => {
  const saved = sanitizeWeatherCards(savedCards);
  if (saved.length === 0) return prev;
  const savedIds = new Set(saved.map((c) => c.id));
  return [
    ...saved.map((s) => prev.find((p) => p.id === s.id) ?? s),
    ...prev.filter((p) => !savedIds.has(p.id)),
  ];
};

// Завантажені користувачем фони (фото/відео) живуть лише в IndexedDB,
// у Firestore потрапляють тільки стандартні фони сайту
const isUploadedBg = (src, customBgs = []) =>
  src instanceof Blob ||
  (typeof src === "string" &&
    (src.startsWith("data:") ||
      src.startsWith("blob:") ||
      src.startsWith("[object ") ||
      customBgs.some((bg) => bg?.src === src)));

// Часта зміна фону-відео підвантажує декодер, тож не частіше ніж раз на хвилину
const MIN_SLIDESHOW_INTERVAL = 60;
// Режим «4 слоти» прибрано — старі збереження переводимо на 3 слоти
const normalizeHeroBgMode = (mode) =>
  mode === "slideshow-4" ? "slideshow-3" : mode;

const mergeFanArtBackgrounds = (backgrounds, fanArtImages) => {
  const merged = Array.isArray(backgrounds) ? [...backgrounds] : [];
  const images = Array.isArray(fanArtImages) ? fanArtImages : [];
  const existingKeys = new Set();

  const addKeys = (image) => {
    if (image?.id) existingKeys.add(`id:${image.id}`);
    if (typeof image?.src === "string") {
      existingKeys.add(`src:${image.src}`);
    }
  };

  merged.forEach(addKeys);

  images.forEach((image) => {
    if (!image?.src) return;
    const keys = [
      image.id ? `id:${image.id}` : null,
      typeof image.src === "string" ? `src:${image.src}` : null,
    ].filter(Boolean);
    if (keys.some((key) => existingKeys.has(key))) return;

    merged.push({
      ...image,
      category: image.category || i18n.t("ui.App.vashiZobrazhennia"),
    });
    keys.forEach((key) => existingKeys.add(key));
  });

  return merged;
};

// Монтуємо ClimateMap (відео + iframe) лише коли секція наближається до viewport.
const LazyClimateMap = (props) => {
  const placeholderRef = useRef(null);
  const [isNearViewport, setIsNearViewport] = useState(false);

  useEffect(() => {
    if (isNearViewport) return;
    const el = placeholderRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          setIsNearViewport(true);
        }
      },
      { rootMargin: "300px", threshold: 0 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isNearViewport]);

  // Код карти — з першою ж прокруткою: поки людина догортає до неї, він уже завантажений
  useEffect(() => {
    const stop = () => window.removeEventListener("scroll", load, { capture: true });
    const load = (e) => {
      // Каруселі всередині сторінки теж шлють scroll — чекаємо саме на прокрутку сторінки
      // (у дзеркальному режимі скролиться body)
      if (e.target !== document && e.target !== document.body) return;
      stop();
      loadClimateMap().catch(() => {}); // не вийшло — lazyWithRetry спробує ще
    };
    window.addEventListener("scroll", load, { capture: true, passive: true });
    return stop;
  }, []);

  const placeholder = <MapPlaceholder ref={placeholderRef} isDarkMode={props.isDarkMode} />;

  if (!isNearViewport) return placeholder;

  return (
    <Suspense fallback={placeholder}>
      <ClimateMap {...props} />
    </Suspense>
  );
};

const SectionContent = memo(
  ({
    section,
    isDarkMode,
    isStickyBgMode,
    isLocationEnabled,
    handleRefreshCard,
    handleDeleteCard,
    handleRenameCard,
    setIsLocationEnabled,
    user,
    customHolidayName,
    weatherCards,
    cardsHydrated,
    weatherCardLayout,
    heroDateString,
    hideGpsCard,
    onReorderCards,
    onSwapCards,
    onRetryWeather,
  }) => {
    if (!section) return null;

    if (section.key === "weather") {
      return (
        <div id="weather">
          <WeatherTitleRowSlot cardsCount={weatherCards.length} cardsHydrated={cardsHydrated}>
            <AihelpTitle
              $isStickyBgMode={isStickyBgMode}
              $isDarkMode={isDarkMode}
            >
              <WeatherTitleContent>
                <FaCloudSun aria-hidden="true" />
                {i18n.t("ui.App.pohoda")}
              </WeatherTitleContent>
            </AihelpTitle>
          </WeatherTitleRowSlot>
          {hideGpsCard && weatherCards.length === 0 && (
            <EmptyWeatherNote $isDarkMode={isDarkMode}>
              {i18n.t("ui.App.gpsKartkuVymknenoV")}
              <button
                type="button"
                onClick={() =>
                  document.getElementById("hero")?.scrollIntoView({ behavior: "smooth" })
                }
              >
                {i18n.t("ui.App.dodatyMistoCherezPoshuk")}
              </button>
            </EmptyWeatherNote>
          )}
          <WeatherCarousel
            isDarkMode={isDarkMode}
            labels={weatherCards.map((card) => card.locationName)}
            items={weatherCards.map((card) => ({
              id: card.id,
              label: card.locationName || i18n.t("ui.App.kartka2"),
              isMain: !!card.isMain,
              // Блискавка: погоду для цього міста готує сервер Стихії
              isServer: !!findServerCity(card.lat, card.lon),
            }))}
            onReorder={onReorderCards}
            onSwap={onSwapCards}
            onDelete={handleDeleteCard}
            title={i18n.t("ui.App.pohoda")}
          >
            {weatherCards.length === 0 && !hideGpsCard && (
              <div key="weather-skeleton">
                <WeatherCardSkeleton isDarkMode={isDarkMode} onRetry={onRetryWeather} />
              </div>
            )}
            {weatherCards.map((card, index) => {
              const isExtremeTemp =
                card.current.tempNum > 30 || card.current.tempNum < -30;
              const isExtremeWind = card.current.windNum > 10;
              const isExtremeUV = card.current.uv_index > 7;
              return (
                <div key={card.id}>
                  <Suspense fallback={<WeatherCardSkeleton isDarkMode={isDarkMode} />}>
                  <WeatherCardComponent
                    isStickyBgMode={isStickyBgMode}
                    user={user}
                    card={card}
                    isDarkMode={isDarkMode}
                    isLocationEnabled={isLocationEnabled}
                    isExtremeTemp={isExtremeTemp}
                    isExtremeWind={isExtremeWind}
                    isExtremeUV={isExtremeUV}
                    index={index}
                    totalCards={weatherCards.length}
                    handleRefreshCard={handleRefreshCard}
                    handleDeleteCard={handleDeleteCard}
                    handleRenameCard={handleRenameCard}
                    setIsLocationEnabled={setIsLocationEnabled}
                    customHolidayName={customHolidayName}
                    layout={weatherCardLayout}
                    currentTimeString={heroDateString}
                  />
                  </Suspense>
                </div>
              );
            })}
          </WeatherCarousel>
          <Suspense fallback={null}>
            <OtherCitiesWeather isDarkMode={isDarkMode} isStickyBgMode={isStickyBgMode} />
          </Suspense>
          <Suspense fallback={null}>
            <CityRecords isDarkMode={isDarkMode} isStickyBgMode={isStickyBgMode} />
          </Suspense>
        </div>
      );
    }
    if (section.key === "informer") {
      return (
        // -5px: між розділами 10px, а банер стоїть щільніше — 5px до блоку над ним
        <div id="informer" style={{ marginTop: -5 }}>
          <Suspense fallback={null}>
            <InformerBanner isDarkMode={isDarkMode} isStickyBgMode={isStickyBgMode} />
          </Suspense>
        </div>
      );
    }
    //{section.key === "puzzles" && <Puzzles />}
    return (
      <div id={section.key}>
        {section.key === "map" && (
          <LazyClimateMap
            isDarkMode={isDarkMode}
            isStickyBgMode={isStickyBgMode}
            // Власні картки — точками на «Карті Стихії» (бета, лише localhost)
            weatherCards={import.meta.env.DEV ? weatherCards : undefined}
            // Поки GPS на картці вимкнено, головна картка — звичайна, без позначки GPS
            gpsEnabled={import.meta.env.DEV ? isLocationEnabled : undefined}
          />
        )}
        {section.key === "prison" && <Prison />}
      </div>
    );
  },
);

const App = () => {
  useLanguageEffect();
  // Фраза дня, що раніше була на заставці завантаження, — тепер у блоці «Працює на базі» на головній
  // index — номер фрази; текст береться мовою сайту, «вже бачили» — за українським текстом
  const [phraseData, setPhraseData] = useState({ index: -1, isNew: false });
  const funPhrases = useFunPhrases();
  const loadingPhraseText = (phraseData.index >= 0 && funPhrases?.LOADING[phraseData.index]) || "";
  const [isDarkMode, setIsDarkMode] = useState(true);
  // Тема скролбара на <html> (App.css: світлий повзунок у темній темі, темний у світлій).
  // Окремий атрибут, а не data-theme — той вмикає color-scheme: dark для всіх полів форм.
  useEffect(() => {
    document.documentElement.dataset.scrollTheme = isDarkMode ? "dark" : "light";
  }, [isDarkMode]);
  // Липкий фон за замовчуванням: на планшеті й комп'ютері увімкнений, на телефоні вимкнений
  const [isStickyBgMode, setIsStickyBgMode] = useState(
    () => window.matchMedia?.("(min-width: 768px)").matches ?? false,
  );
  const [hiddenSections, setHiddenSections] = useState([]);
  const [sectionThemes, setSectionThemes] = useState({}); // { weather: false, aihelp: true, ... }
  const [user, setUser] = useState(null);
  // Формат часу з налаштувань діє на всьому сайті, не лише в годиннику головної
  useEffect(() => {
    // Лише коли в акаунті є свій вибір — інакше не затираємо вибраний на цьому пристрої
    if (typeof user?.hour12 === "boolean") setHour12(user.hour12);
  }, [user?.hour12]);
  const userRef = useRef(null);

  useEffect(() => {
    const theme = isDarkMode ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    document.body.dataset.theme = theme;
  }, [isDarkMode]);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const [heroBg, setHeroBg] = useState(null);
  // Збережений фон головної вже прочитано (до цього Hero фон не малює — див. hydrate)
  const [isHeroBgHydrated, setIsHeroBgHydrated] = useState(false);
  const [customHeroBgs, setCustomHeroBgs] = useState([]);
  const [heroBg2, setHeroBg2] = useState(null);
  const [heroBg3, setHeroBg3] = useState(null);
  const [heroBgMode, setHeroBgMode] = useState("static"); // "static", "slideshow-2", "slideshow-3", "random"
  const [bgRatings, setBgRatings] = useState({});
  const [slideshowInterval, setSlideshowInterval] = useState(MIN_SLIDESHOW_INTERVAL);
  const [heroBgFilterCategory, setHeroBgFilterCategory] = useState("all");
  const [heroBgBlur, setHeroBgBlur] = useState(0);
  const [heroBgPixelation, setHeroBgPixelation] = useState(0);
  const [heroBgFocal1, setHeroBgFocal1] = useState({ x: 50, y: 50 });
  const [heroBgFocal2, setHeroBgFocal2] = useState({ x: 50, y: 50 });
  const [heroBgFocal3, setHeroBgFocal3] = useState({ x: 50, y: 50 });

  const [weatherCardLayout, setWeatherCardLayout] = useState([
    { key: "current", visible: true },
    { key: "ai", visible: true },
    { key: "hourly", visible: true },
    { key: "daily", visible: true },
  ]);

  const [customHolidayName, setCustomHolidayName] = useState("");

  const [currentAvatar, setCurrentAvatar] = useState(userDefault);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  // Вкладка, з якої відкрити налаштування (напр. секція новин → «Секції та новини»)
  const [settingsInitialTab, setSettingsInitialTab] = useState(null);
  useEffect(() => {
    const open = (e) => {
      setSettingsInitialTab(e.detail?.tab || null);
      setIsSettingsModalOpen(true);
    };
    window.addEventListener("stykhiia:open-settings", open);
    return () => window.removeEventListener("stykhiia:open-settings", open);
  }, []);
  const [isVipModalOpen, setIsVipModalOpen] = useState(false);
  const [isShopOpen, setIsShopOpen] = useState(false);
  // Модалка «Інформер»: null — закрита, інакше обраний спосіб ("script" | "react")
  const [informerTab, setInformerTab] = useState(null);
  useEffect(() => {
    const open = (e) => setInformerTab(e.detail?.tab === "react" ? "react" : "script");
    window.addEventListener(OPEN_INFORMER_EVENT, open);
    return () => window.removeEventListener(OPEN_INFORMER_EVENT, open);
  }, []);
  const [isAchivmentsOpen, setIsAchivmentsOpen] = useState(false);
  const [isUserSearchOpen, setIsUserSearchOpen] = useState(false);
  // Питання, на якому одразу відкрити довідку (угода — з футера)
  const [helpQuestion, setHelpQuestion] = useState(null);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  // «Які свята показувати»: відкривають прогноз на місяць, прикраса лого й Параметри
  const [isHolidayPickerOpen, setIsHolidayPickerOpen] = useState(false);
  useEffect(() => {
    const open = () => setIsHolidayPickerOpen(true);
    window.addEventListener(OPEN_HOLIDAY_PICKER_EVENT, open);
    return () => window.removeEventListener(OPEN_HOLIDAY_PICKER_EVENT, open);
  }, []);
  const [isAuthorsDirectoryOpen, setIsAuthorsDirectoryOpen] = useState(false);
  // Після першого відкриття лишається змонтованим (пам'ятає сторінку книги)
  const [authorsDirectoryMounted, setAuthorsDirectoryMounted] = useState(false);
  if (isAuthorsDirectoryOpen && !authorsDirectoryMounted) setAuthorsDirectoryMounted(true);
  const [isOtherOptionsOpen, setIsOtherOptionsOpen] = useState(false);
  const [bgMusicEnabled, setBgMusicEnabled] = useState(false);
  const [autoMuteBgMusic, setAutoMuteBgMusic] = useState(true);
  const [bgMusicSource, setBgMusicSource] = useState("");
  const [bgMusicMode, setBgMusicMode] = useState("loop"); // 'loop' або 'order'
  const [bgMusicShuffle, setBgMusicShuffle] = useState(false);
  const [activeBgTrackId, setActiveBgTrackId] = useState(23); // ID для індиків за замовчуванням
  const [trackRepeatCounter, setTrackRepeatCounter] = useState(0);
  const [bgMusicVolume, setBgMusicVolume] = useState(0.2);
  const [sfxVolume, setSfxVolume] = useState(0);
  const [loadingStrategy, setLoadingStrategy] = useState("eager"); // eager, lazy, delayed
  const [bgMusicSpeed, setBgMusicSpeed] = useState(1);
  const [customBgTracks, setCustomBgTracks] = useState([]); // [{name, file}]
  const [libraryBgSettings, setLibraryBgSettings] = useState({}); // {trackId: {repeats, enabled}}
  const [lockFiltersInFs, setLockFiltersInFs] = useState(false);
  const [isFsActive, setIsFsActive] = useState(false);

  // Функція для розрахунку секунд до початку наступної години
  const calculateSecondsUntilNextHour = useCallback(() => {
    const now = new Date();
    const secondsRemaining = 3600 - (now.getMinutes() * 60 + now.getSeconds());
    return secondsRemaining <= 0 ? 3600 : secondsRemaining;
  }, []);

  const weatherCardsRef = useRef([]);
  const appHiddenAtRef = useRef(null);
  const bgAudioRef = useRef(null);
  const bgAudioRef2 = useRef(null); // Для Crossfade
  // Титри та інші сцени можуть тимчасово «відпустити» фонову музику (плавне затихання)
  const bgMusicSuspended = useBgMusicSuspended();
  const [initialBgPosition, setInitialBgPosition] = useState(0);
  const bgPositionApplied = useRef(false);

  const [hasInteracted, setHasInteracted] = useState(false);
  const [isUpdatePending, setIsUpdatePending] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);
  const [isFirstTimeHelpOpen, setIsFirstTimeHelpOpen] = useState(false);
  const [selectedTimezone, setSelectedTimezone] = useState("UTC");
  const [isHydrated, setIsHydrated] = useState(false);

  // Гідратація даних з localforage
  useEffect(() => {
    const hydrate = async () => {
      try {
        // Тема й фон головної — першими й одним запитом: поки їх не прочитано, Hero фон не малює.
        // Раніше фон читався через ~1 с після старту (після десятків інших налаштувань):
        // спершу видно стандартний фон, потім чорний кадр, поки вантажився свій, і лише тоді він
        const [
          savedDarkMode,
          savedStickyBgMode,
          legacyStickyBgMode,
          savedHeroBg,
          savedHeroBg2,
          savedHeroBg3,
          savedMode,
          savedBlur,
          savedPixelation,
          savedFocal1,
          savedFocal2,
          savedFocal3,
        ] = await Promise.all(
          [
            "isDarkMode",
            "isStickyBgMode_v2",
            "isStickyBgMode",
            "hero_background",
            "hero_background_2",
            "hero_background_3",
            "hero_bg_mode",
            "hero_bg_blur",
            "hero_bg_pixelation",
            "hero_bg_focal1",
            "hero_bg_focal2",
            "hero_bg_focal3",
          ].map((key) => localforage.getItem(key).catch(() => null)),
        );
        if (savedDarkMode !== null) setIsDarkMode(savedDarkMode);
        if (savedStickyBgMode !== null) setIsStickyBgMode(savedStickyBgMode);
        else if (legacyStickyBgMode === true) setIsStickyBgMode(true);
        if (savedHeroBg) setHeroBg(savedHeroBg);
        if (savedHeroBg2) setHeroBg2(savedHeroBg2);
        if (savedHeroBg3) setHeroBg3(savedHeroBg3);
        if (savedMode) setHeroBgMode(normalizeHeroBgMode(savedMode));
        if (savedBlur !== null) setHeroBgBlur(savedBlur);
        if (savedPixelation !== null) setHeroBgPixelation(savedPixelation);
        if (savedFocal1) setHeroBgFocal1(savedFocal1);
        if (savedFocal2) setHeroBgFocal2(savedFocal2);
        if (savedFocal3) setHeroBgFocal3(savedFocal3);
        setIsHeroBgHydrated(true);

        const savedSectionThemes = await localforage.getItem("sectionThemes");
        if (savedSectionThemes) setSectionThemes(savedSectionThemes);

        const savedHidden = await localforage.getItem("hiddenSections");
        if (savedHidden) setHiddenSections(savedHidden);

        const savedUser = await localforage.getItem("active_user");
        if (savedUser) setUser(savedUser);

        const savedAvatar = await localforage.getItem("currentAvatar");
        if (savedAvatar) setCurrentAvatar(savedAvatar);

        const savedTimezone = await localforage.getItem("selected_timezone");
        if (savedTimezone) setSelectedTimezone(savedTimezone);

        const savedBgMusic = await localforage.getItem("bg_music_enabled");
        if (savedBgMusic !== null) setBgMusicEnabled(savedBgMusic);
        const savedAutoMute = await localforage.getItem("auto_mute_bg_music");
        if (savedAutoMute !== null) setAutoMuteBgMusic(savedAutoMute);
        const savedLockFilters =
          await localforage.getItem("lock_filters_in_fs");
        if (savedLockFilters !== null) setLockFiltersInFs(savedLockFilters);
        const savedBgSource = await localforage.getItem("bg_music_source");
        if (savedBgSource) setBgMusicSource(savedBgSource);
        const savedCustomBg = await localforage.getItem("custom_bg_tracks");
        if (savedCustomBg) setCustomBgTracks(savedCustomBg);
        const savedBgVolume = await localforage.getItem("bg_music_volume");
        if (savedBgVolume !== null) setBgMusicVolume(savedBgVolume);
        const savedSfxVolume = await localforage.getItem("sfx_volume");
        if (savedSfxVolume !== null) setSfxVolume(savedSfxVolume);
        const savedBgSpeed = await localforage.getItem("bg_music_speed");
        if (savedBgSpeed !== null) setBgMusicSpeed(savedBgSpeed);
        const savedPos = await localforage.getItem("bg_music_position");
        if (savedPos !== null) setInitialBgPosition(savedPos);
        const savedBgMode = await localforage.getItem("bg_music_mode");
        if (savedBgMode) setBgMusicMode(savedBgMode);
        const savedShuffle = await localforage.getItem("bg_music_shuffle");
        if (savedShuffle !== null) setBgMusicShuffle(savedShuffle);
        const savedActiveId = await localforage.getItem("active_bg_track_id");
        if (savedActiveId) setActiveBgTrackId(savedActiveId);
        const savedLibSettings = await localforage.getItem(
          "library_bg_settings",
        );
        if (savedLibSettings) setLibraryBgSettings(savedLibSettings);

        const savedLocationEnabled = await localforage.getItem("isLocationEnabled");
        if (savedLocationEnabled !== null) setIsLocationEnabled(savedLocationEnabled);

        const savedCards = await localforage.getItem("weather_cards");
        // Збережені картки є — людина не нова: пропозиція простого вигляду прийде з наступною доданою карткою
        if (Array.isArray(savedCards) && savedCards.length) hadCardsBeforeRef.current = true;
        if (savedCards) setWeatherCards((prev) => mergeSavedWeatherCards(prev, savedCards).map(relocalizeCard));

        const savedHideUntil = await localforage.getItem(
          "hideDeleteModalUntil",
        );
        if (savedHideUntil) setHideDeleteModalUntil(parseInt(savedHideUntil));

        const savedOrder = await localforage.getItem(SECTION_ORDER_STORAGE_KEY);
        if (savedOrder) {
          const filteredOrder = savedOrder.filter(
            (s) => s.key !== "aihelp" && s.key !== "fanart",
          );
          setSiteSections(withNewSections(filteredOrder));
        }

        const savedCustomBgs = await localforage.getItem(
          "custom_hero_backgrounds",
        );
        const savedFanArtImages = await localforage.getItem(
          "fanart_custom_images",
        );
        const mergedBackgrounds = mergeFanArtBackgrounds(
          savedCustomBgs,
          savedFanArtImages,
        );
        if (mergedBackgrounds.length) setCustomHeroBgs(mergedBackgrounds);
        const savedInterval = await localforage.getItem(
          "hero_slideshow_interval",
        );
        if (savedInterval !== null)
          setSlideshowInterval(Math.max(MIN_SLIDESHOW_INTERVAL, savedInterval));
        const savedHeroFilter = await localforage.getItem(
          "hero_bg_filter_category",
        );
        if (savedHeroFilter) setHeroBgFilterCategory(savedHeroFilter);

        const savedCustomHolidayName = await localforage.getItem(
          "custom_holiday_name",
        );
        if (savedCustomHolidayName)
          setCustomHolidayName(savedCustomHolidayName);

        const lastSeenVersion = await localforage.getItem(
          "last_deployed_version",
        );
        const savedLayout = await localforage.getItem("weather_card_layout");
        if (savedLayout) setWeatherCardLayout(savedLayout);

        const deployId = import.meta.env.VITE_DEPLOY_ID;
        if (deployId && lastSeenVersion !== deployId) {
          setIsUpdatePending(true);
        }

        setIsHydrated(true);
      } catch (err) {
        console.error("Помилка завантаження з localforage:", err);
        setIsHeroBgHydrated(true);
        setIsHydrated(true);
      }
    };
    hydrate();
    // Сховище «зависло» (буває в приватному режимі) — не лишаємо головну без фону
    const fallback = setTimeout(() => setIsHeroBgHydrated(true), 1500);
    return () => clearTimeout(fallback);
  }, []);

  useEffect(() => {
    if (isHydrated) {
      localforage.setItem("isStickyBgMode_v2", isStickyBgMode);
      localforage.setItem("bg_music_enabled", bgMusicEnabled);
      localforage.setItem("auto_mute_bg_music", autoMuteBgMusic);
      localforage.setItem("lock_filters_in_fs", lockFiltersInFs);
      if (bgMusicSource instanceof Blob || typeof bgMusicSource === "string") {
        localforage.setItem("bg_music_source", bgMusicSource);
      }
      localforage.setItem("custom_bg_tracks", customBgTracks);
      localforage.setItem("bg_music_volume", bgMusicVolume);
      localforage.setItem("sfx_volume", sfxVolume);
      localforage.setItem("bg_music_speed", bgMusicSpeed);
      localforage.setItem("bg_music_mode", bgMusicMode);
      localforage.setItem("bg_music_shuffle", bgMusicShuffle);
      localforage.setItem("active_bg_track_id", activeBgTrackId); // This should be activeBgTrackId, not bgMusicSource
      localforage.setItem("library_bg_settings", libraryBgSettings);
    }
  }, [
    bgMusicEnabled,
    autoMuteBgMusic,
    lockFiltersInFs,
    bgMusicSource,
    customBgTracks,
    libraryBgSettings,
    bgMusicVolume,
    sfxVolume,
    bgMusicSpeed,
    bgMusicMode,
    bgMusicShuffle,
    activeBgTrackId,
    isHydrated,
  ]);

  // Логіка вибору фрази та перевірки на новизну
  useEffect(() => {
    const initPhrase = async () => {
      const seen = (await localforage.getItem("seen_loading_phrases")) || [];
      const randomIndex = Math.floor(Math.random() * LOADING_PHRASES.length);
      const selectedText = LOADING_PHRASES[randomIndex];
      const isNew = !seen.includes(selectedText);

      if (isNew) {
        const updatedSeen = [...seen, selectedText];
        // Зберігаємо історію останніх 100 фраз
        await localforage.setItem(
          "seen_loading_phrases",
          updatedSeen.slice(-100),
        );
      }

      setPhraseData({ index: randomIndex, isNew });
    };
    initPhrase();
  }, []);

  // Лише те, що видно одразу. Модалки (ШІ, магазин, вхід, налаштування) вантажаться
  // при відкритті: інакше разом з ними на старті тягнулись Firebase (~200 КБ gzip),
  // UserSettingsModal (~45 КБ) і freeWebSearch (~41 КБ).
  const preloadComponents = useCallback(async () => {
    await Promise.all([
      import("./components/News/News.jsx"),
      import("./components/Modals/UserSearchModal.jsx"),
    ]);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    preloadComponents().catch((error) => {
      console.error("Помилка попереднього завантаження модулів:", error);
    });
  }, [isHydrated, preloadComponents]);

  const phraseParticles = useMemo(() => {
    const count = phraseData.isNew ? 12 : 6;
    return Array.from({ length: count }).map((_, i) => ({
      id: i,
      // вздовж фрази, а не вгору-вниз: інакше іскри налазять на копірайт і кнопки футера
      x: (Math.random() - 0.5) * 300,
      y: (Math.random() - 0.5) * 16,
      delay: Math.random() * 2,
    }));
  }, [phraseData]);

  // Таймер на 8 секунд після старту
  useEffect(() => {
    const timer = setTimeout(() => setTimerFinished(true), 8000);
    return () => clearTimeout(timer);
  }, []);

  // Підключення власного шрифту
  useEffect(() => {
    const stykhiiaFont = getStykhiiaFont(user?.fontFamily);
    const fontPackId = getFontPackId(user?.fontFamily);
    let cancelled = false;
    if (fontPackId) {
      // Власний пакет з IndexedDB; якщо на цьому пристрої його немає — звичайний шрифт
      document.getElementById("custom-google-font")?.remove();
      ensureFontPack(fontPackId).then((stack) => {
        if (cancelled) return;
        if (stack) document.documentElement.style.setProperty("--font-family", stack);
        else document.documentElement.style.removeProperty("--font-family");
      });
    } else if (stykhiiaFont) {
      // Шрифти Стихії лежать локально (media/fonts/stykhiia) — Google Fonts не потрібні
      document.getElementById("custom-google-font")?.remove();
      document.documentElement.style.setProperty("--font-family", stykhiiaFont.stack);
    } else if (user?.fontFamily) {
      const fontName = user.fontFamily
        .trim()
        .replace(/ /g, "+")
        .replace(/['"]/g, "");
      const linkId = "custom-google-font";
      let link = document.getElementById(linkId);
      if (!link) {
        link = document.createElement("link");
        link.id = linkId;
        link.rel = "stylesheet";
        document.head.appendChild(link);
      }
      link.href = `https://fonts.googleapis.com/css2?family=${fontName}:wght@400;700;900&display=swap`;

      document.documentElement.style.setProperty(
        "--font-family",
        `"${user.fontFamily.replace(/['"]/g, "")}", sans-serif`,
      );
    } else {
      document.getElementById("custom-google-font")?.remove();
      document.documentElement.style.removeProperty("--font-family");
    }
    return () => {
      cancelled = true;
    };
  }, [user?.fontFamily]);

  // Відстеження взаємодії (клік або скрол)
  useEffect(() => {
    const handleInteraction = () => {
      setHasInteracted(true);
      window.removeEventListener("mousedown", handleInteraction);
      window.removeEventListener("scroll", handleInteraction, true);
      window.removeEventListener("touchstart", handleInteraction);
    };
    window.addEventListener("mousedown", handleInteraction);
    window.addEventListener("scroll", handleInteraction, true);
    window.addEventListener("touchstart", handleInteraction);
    return () => {
      window.removeEventListener("mousedown", handleInteraction);
      window.removeEventListener("scroll", handleInteraction, true);
      window.removeEventListener("touchstart", handleInteraction);
    };
  }, []);

  useEffect(() => {
    if (
      isUpdatePending &&
      timerFinished &&
      hasInteracted &&
      !isFirstTimeHelpOpen
    ) {
      setIsInfoOpen(true);
      setIsUpdatePending(false);
      setIsFirstTimeHelpOpen(true);
      localforage.setItem(
        "last_deployed_version",
        import.meta.env.VITE_DEPLOY_ID,
      );
    }
  }, [isUpdatePending, timerFinished, hasInteracted, isFirstTimeHelpOpen]);

  const [isLocationEnabled, setIsLocationEnabled] = useState(false);
  const [weatherCards, setWeatherCards] = useState([]);

  // Пропозиція Доміно «Хочете менше інформації в картці?» (простий вигляд) — один раз.
  // Новий відвідувач — після першої своєї картки (GPS чи доданої). Хто прийшов з пошуковика
  // (картка з адреси) або вже мав картки раніше — коли сам додасть наступну картку.
  const [isViewOfferOpen, setIsViewOfferOpen] = useState(false);
  const viewOfferTimerRef = useRef(null);
  const hadCardsBeforeRef = useRef(getPref("weather_cards_seen") === "true");
  const isSearchEntryRef = useRef(
    typeof window !== "undefined" &&
      analyzeSearchQuery(window.location.search, window.location.hash, window.location.pathname).isSearchEntry,
  );
  // firstCard — показ «новому відвідувачу»: перевіряємо ще раз у момент показу, бо збережені
  // картки з пам'яті пристрою могли підвантажитись уже після появи GPS-картки
  const requestViewOffer = useCallback((firstCard = false) => {
    if (viewOfferTimerRef.current || !canOfferWeatherView()) return;
    // Невелика пауза: спершу людина бачить саму картку
    viewOfferTimerRef.current = setTimeout(() => {
      viewOfferTimerRef.current = null;
      if (firstCard && hadCardsBeforeRef.current) return;
      if (canOfferWeatherView()) setIsViewOfferOpen(true);
    }, 2500);
  }, []);
  useEffect(() => () => clearTimeout(viewOfferTimerRef.current), []);
  // Ексклюзивні фони карток: у кожної свій, без повторів (див. cardBgUnique.js)
  // id беремо з самих карток (не з рядка-ключа): число лишається числом, і картка впізнає подію
  const cardIdsKey = weatherCards.map((card) => card.id).join("|");
  const cardIdsRef = useRef([]);
  cardIdsRef.current = weatherCards.map((card) => card.id);
  useEffect(() => {
    if (!isHydrated || !cardIdsKey) return;
    ensureUniqueCardBgs(cardIdsRef.current);
  }, [isHydrated, cardIdsKey]);

  // Запам'ятовуємо кількість карток — щоб наступного разу заголовок «Погода» одразу стояв де треба
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(WEATHER_CARDS_COUNT_HINT_KEY, String(weatherCards.length));
    } catch {
      /* приватний режим — без підказки */
    }
  }, [isHydrated, weatherCards.length]);
  useEffect(() => {
    if (!weatherCards.some((c) => c.current)) return;
    setPref("weather_cards_seen", "true");
    if (!hadCardsBeforeRef.current && !isSearchEntryRef.current && weatherCards.some((c) => c.current && !c.fromUrl)) {
      requestViewOffer(true);
    }
  }, [weatherCards, requestViewOffer]);

  // Зміна мови — перебудовуємо підписи погоди (опис, дні тижня, дати) у вже завантажених картках
  useEffect(() => {
    const onLang = () => setWeatherCards((prev) => prev.map(relocalizeCard));
    i18n.on("languageChanged", onLang);
    return () => i18n.off("languageChanged", onLang);
  }, []);
  // Бета-функції «Вимкнути GPS-картку» та «Перетягування карток»
  const hideGpsCard = useBeta("hideGpsCard");
  const isDragCardsBeta = useBeta("dragCards");
  const hideGpsCardRef = useRef(hideGpsCard);
  hideGpsCardRef.current = hideGpsCard;
  const maxCustomCards = maxCustomCardsFor(hideGpsCard);
  // { cards, removeCount } — діалог вибору картки, яку прибрати при поверненні GPS-картки
  const [gpsReturnRequest, setGpsReturnRequest] = useState(null);

  // GPS-картку вимкнено — прибираємо її, звідки б вона не з'явилась (кеш, хмара, старий запит)
  useEffect(() => {
    if (hideGpsCard && weatherCards.some((card) => card.isMain)) {
      setWeatherCards((prev) => prev.filter((card) => !card.isMain));
    }
  }, [hideGpsCard, weatherCards]);
  // Скільки карток створено сьогодні (лише для акаунта; лічильник живе у Firestore)
  const [dailyCardAdditions, setDailyCardAdditions] = useState(0);

  const [hideDeleteModalUntil, setHideDeleteModalUntil] = useState(0);
  useEffect(() => {
    if (!hasInteracted) return undefined;
    const preloadKatScene = async () => {
      const assets = [...new Set([startImage, fogBackground, turkeys])];
      try {
        await Promise.all(assets.map((url) => fetch(url, { cache: "force-cache" })));
      } catch (err) {
        console.warn("Failed to preload KatScene assets:", err);
      }
    };
    const timer = setTimeout(preloadKatScene, 4000);
    return () => clearTimeout(timer);
  }, [hasInteracted]);
  const [siteSections, setSiteSections] = useState([...DEFAULT_SITE_SECTIONS]);
  const lastSavedCardsKeyRef = useRef(null);
  // uid, для якого хмарні дані (config/{uid}) уже прочитано після входу
  const cloudSettingsLoadedForRef = useRef(null);
  // pushCardsToCloud оголошено нижче — беремо через ref, щоб не міняти порядок хуків
  const pushCardsToCloudRef = useRef(null);
  useEffect(() => {
    if (isHydrated) {
      const cleanWeatherCards = sanitizeWeatherCards(weatherCards);
      localforage.setItem("weather_cards", cleanWeatherCards).catch((err) => {
        console.error("weather_cards persistence failed:", err);
      });
      if (userRef.current?.uid) {
        const metadata = toFirestoreSafe(
          cleanWeatherCards.slice(0, MAX_CUSTOM_WEATHER_CARDS + 1).map((c) => ({
            id: c.id,
            isMain: c.isMain,
            locationName: c.locationName,
            lat: c.lat,
            lon: c.lon,
          })),
        );
        const uid = userRef.current.uid;
        // Пишемо лише коли змінився сам список (назви, координати, порядок),
        // а не після кожного щогодинного оновлення погоди
        const metadataKey = `${uid}|${stableStringify(metadata)}`;
        // Поки не прочитали хмару — не затираємо картки з інших пристроїв
        if (
          metadataKey !== lastSavedCardsKeyRef.current &&
          cloudSettingsLoadedForRef.current === uid
        ) {
          lastSavedCardsKeyRef.current = metadataKey;
          pushCardsToCloudRef.current?.(uid, metadata);
        }
      }
    }
  }, [weatherCards, isHydrated]);

  // ── Синхронізація налаштувань з акаунтом: до 200 записів на добу ──
  const settingsSyncRef = useRef({ date: null, count: 0 }); // використано сьогодні
  const lastSyncedSettingsRef = useRef(null); // стабільний JSON того, що вже в хмарі
  const latestSettingsRef = useRef(null); // поточні налаштування для відправки
  const settingsSyncTimerRef = useRef(null);
  const settingsLimitToastDateRef = useRef(null);

  const pushSettingsToCloud = useCallback(async () => {
    const uid = userRef.current?.uid;
    const settings = latestSettingsRef.current;
    if (!uid || !settings) return;
    // Поки не прочитали хмарні налаштування — не затираємо їх локальними
    if (cloudSettingsLoadedForRef.current !== uid) return;

    const json = stableStringify(settings);
    if (json === lastSyncedSettingsRef.current) {
      localforage.removeItem(SETTINGS_SYNC_PENDING_KEY).catch(() => {});
      return;
    }

    const today = getTodayKey();
    const markPending = () =>
      localforage
        .setItem(SETTINGS_SYNC_PENDING_KEY, { uid, date: today })
        .catch(() => {});

    try {
      const result = await writeWithDailyCounter({
        uid,
        data: { settings },
        limitConfig: CLOUD_LIMITS.settings,
        counterRef: settingsSyncRef,
        storageKey: SETTINGS_SYNC_COUNTER_KEY,
      });
      if (result.ok) {
        lastSyncedSettingsRef.current = json;
        localforage.removeItem(SETTINGS_SYNC_PENDING_KEY).catch(() => {});
        return;
      }
      // Ліміт вичерпано — зміни лишаються на пристрої до наступної доби
      markPending();
      if (settingsLimitToastDateRef.current !== today) {
        settingsLimitToastDateRef.current = today;
        toast(
          i18n.t("ui.App.limitSynkhronizatsiiNalashtuvanNa", { SETTINGS_SYNC_DAILY_LIMIT: SETTINGS_SYNC_DAILY_LIMIT }),
          { id: "settings-sync-limit", duration: 5000 },
        );
      }
    } catch (e) {
      console.error("Firestore settings sync failed:", e);
      markPending();
    }
  }, []);

  // ── Власні стрічки й фрейми: той самий добовий ліміт, що й у налаштувань ──
  const lastSyncedSourcesRef = useRef(null);
  const pushSourcesToCloud = useCallback(async () => {
    const uid = userRef.current?.uid;
    // Спершу треба прочитати акаунт, щоб не затерти списки з інших пристроїв
    if (!uid || cloudSettingsLoadedForRef.current !== uid) return;
    try {
      const data = await readLocalSources();
      const json = `${uid}|${stableStringify(data)}`;
      if (json === lastSyncedSourcesRef.current) {
        clearSourcesPending();
        return;
      }
      const result = await writeWithDailyCounter({
        uid,
        data,
        limitConfig: CLOUD_LIMITS.settings,
        counterRef: settingsSyncRef,
        storageKey: SETTINGS_SYNC_COUNTER_KEY,
      });
      if (result.ok) {
        lastSyncedSourcesRef.current = json;
        clearSourcesPending();
        return;
      }
      toast(
        i18n.t("ui.App.limitSynkhronizatsiiNalashtuvanNa", { SETTINGS_SYNC_DAILY_LIMIT: SETTINGS_SYNC_DAILY_LIMIT }),
        { id: "settings-sync-limit", duration: 5000 },
      );
    } catch (e) {
      // Позначка pending лишилась — відправиться з наступною зміною або входом
      console.error("Firestore sources sync failed:", e);
    }
  }, []);

  useEffect(() => {
    let timer = null;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(pushSourcesToCloud, SETTINGS_SYNC_DEBOUNCE_MS);
    };
    window.addEventListener(SOURCES_CHANGED_EVENT, schedule);
    return () => {
      window.removeEventListener(SOURCES_CHANGED_EVENT, schedule);
      clearTimeout(timer);
    };
  }, [pushSourcesToCloud]);

  // ── Синхронізація списку карток погоди: до 100 записів на добу ──
  const cardsSyncRef = useRef({ date: null, count: 0 });
  const pushCardsToCloud = useCallback(async (uid, metadata) => {
    try {
      const result = await writeWithDailyCounter({
        uid,
        data: { savedWeatherCards: metadata },
        limitConfig: CLOUD_LIMITS.cards,
        counterRef: cardsSyncRef,
      });
      if (!result.ok) {
        // Картки й так збережені на пристрої; в акаунт підуть з наступною зміною
        lastSavedCardsKeyRef.current = null;
        console.warn("Ліміт синхронізації карток погоди на сьогодні вичерпано");
      }
    } catch (e) {
      lastSavedCardsKeyRef.current = null;
      console.error("Firestore cards sync failed:", e);
    }
  }, []);
  pushCardsToCloudRef.current = pushCardsToCloud;

  useEffect(() => {
    const syncFromFirestore = async () => {
      if (userRef.current?.uid && isHydrated) {
        try {
          const { db, doc, getDoc } = await loadFirebase();
          const userDocRef = doc(db, "config", userRef.current.uid);
          const userDoc = await getDoc(userDocRef);
          const cloudData = userDoc.exists() ? userDoc.data() : {};
          setDailyCardAdditions(
            toDayKey(cloudData.cardAdditionsAt) === getTodayKey()
              ? cloudData.cardAdditionsCount || 0
              : 0,
          );

          // Лічильник синхронізації налаштувань: беремо більший з хмари й пристрою
          const syncUid = userRef.current.uid;
          const [localSettingsCounter, settingsPending] = await Promise.all([
            localforage.getItem(SETTINGS_SYNC_COUNTER_KEY).catch(() => null),
            localforage.getItem(SETTINGS_SYNC_PENDING_KEY).catch(() => null),
          ]);
          settingsSyncRef.current = {
            date: getTodayKey(),
            count: Math.max(
              usedTodayFromCloud(cloudData, CLOUD_LIMITS.settings),
              countForToday(localSettingsCounter, syncUid),
            ),
          };
          cardsSyncRef.current = {
            date: getTodayKey(),
            count: usedTodayFromCloud(cloudData, CLOUD_LIMITS.cards),
          };
          // На пристрої є зміни, що не вмістились у ліміт, — вони новіші за хмарні
          const hasPendingSettings = settingsPending?.uid === syncUid;
          if (!cloudData.savedWeatherCards && weatherCardsRef.current.length) {
            // Перший вхід: у хмарі ще немає карток — вивантажуємо локальні.
            pushCardsToCloud(
              syncUid,
              toFirestoreSafe(
                weatherCardsRef.current
                  .slice(0, MAX_CUSTOM_WEATHER_CARDS + 1)
                  .map((c) => ({
                    id: c.id,
                    isMain: c.isMain,
                    locationName: c.locationName,
                    lat: c.lat,
                    lon: c.lon,
                  })),
              ),
            );
          }
          if (userDoc.exists()) {
            const data = userDoc.data();
            if (data.savedWeatherCards) {
              const cloudCards = data.savedWeatherCards;
              const newCards = cloudCards.filter(
                (cc) => !weatherCardsRef.current.some((lc) => lc.id === cc.id),
              );
              newCards.forEach((c) => {
                if (c.isMain) {
                  getInitialLocation();
                } else {
                  fetchWeather(
                    {
                      id: c.id,
                      fullName: c.locationName,
                      lat: c.lat,
                      lon: c.lon,
                    },
                    false,
                    c.lat,
                    c.lon,
                  );
                }
              });
            }
            if (data.settings) {
              // Запам'ятовуємо, що вже лежить у хмарі, щоб не перезаписувати те саме
              lastSyncedSettingsRef.current = stableStringify(data.settings);
            }
            if (data.settings && !hasPendingSettings) {
              const s = data.settings;
              if (s.isDarkMode !== undefined) setIsDarkMode(s.isDarkMode);
              if (s.hiddenSections) setHiddenSections(s.hiddenSections);
              if (s.weatherCardLayout)
                setWeatherCardLayout(s.weatherCardLayout);
              if (s.siteSections) {
                setSiteSections(
                  withNewSections(s.siteSections.filter((section) => section.key !== "fanart")),
                );
              }
              if (s.isStickyBgMode !== undefined)
                setIsStickyBgMode(s.isStickyBgMode);
              if (s.sectionThemes) setSectionThemes(s.sectionThemes);
              // Завантажені фони (і старі записи з ними) з Firestore не беремо
              if (s.heroBg && !isUploadedBg(s.heroBg)) setHeroBg(s.heroBg);
              if (s.heroBg2 && !isUploadedBg(s.heroBg2)) setHeroBg2(s.heroBg2);
              if (s.heroBg3 && !isUploadedBg(s.heroBg3)) setHeroBg3(s.heroBg3);
              if (s.heroBgMode) setHeroBgMode(normalizeHeroBgMode(s.heroBgMode));
              if (s.bgRatings) {
                // Оцінки завантажених фонів зберігаються лише локально
                setBgRatings((prev) => ({
                  ...Object.fromEntries(
                    Object.entries(prev || {}).filter(([src]) => isUploadedBg(src)),
                  ),
                  ...Object.fromEntries(
                    Object.entries(s.bgRatings).filter(([src]) => !isUploadedBg(src)),
                  ),
                }));
              }
            }
          }

          // Хмару прочитано — тепер можна відправляти зміни. Якщо на пристрої
          // лишились невідправлені зміни (або в хмарі ще нічого немає), шлемо їх.
          cloudSettingsLoadedForRef.current = syncUid;
          if (hasPendingSettings || !cloudData.settings) {
            pushSettingsToCloud();
          }
          if (await mergeSourcesFromCloud(syncUid, cloudData)) await pushSourcesToCloud();
        } catch (e) {
          console.error("Error syncing from Firestore:", e);
        }
      }
    };
    syncFromFirestore();
  }, [user, isHydrated]);

  useEffect(() => {
    const hydrateWeatherCards = async () => {
      try {
        const savedCards = await localforage.getItem("weather_cards");
        if (savedCards) {
          setWeatherCards((prev) => mergeSavedWeatherCards(prev, savedCards));
        }
      } catch (error) {
        console.error("weather_cards hydration failed:", error);
      }
    };

    if (isHydrated) {
      hydrateWeatherCards();
    }
  }, [isHydrated]);

  useEffect(() => {
    if (isHydrated) {
      localforage.setItem("isLocationEnabled", isLocationEnabled);
      localforage.setItem(SECTION_ORDER_STORAGE_KEY, siteSections);
      localforage.setItem("hiddenSections", hiddenSections);
      localforage.setItem("weatherCardLayout", weatherCardLayout);
      localforage.setItem("isStickyBgMode_v2", isStickyBgMode);
      localforage.setItem("sectionThemes", sectionThemes);
      localforage.setItem("isDarkMode", isDarkMode);

      if (userRef.current?.uid) {
        const uid = userRef.current.uid;
        const syncableBg = (src) =>
          isUploadedBg(src, customHeroBgs) ? null : src;
        const syncableRatings = Object.fromEntries(
          Object.entries(bgRatings || {}).filter(
            ([src]) => !isUploadedBg(src, customHeroBgs),
          ),
        );
        const settings = {
          isDarkMode,
          hiddenSections,
          weatherCardLayout,
          siteSections,
          isStickyBgMode,
          sectionThemes,
          heroBg3: syncableBg(heroBg3),
          heroBgMode,
          bgRatings: syncableRatings,
        };
        // У випадковому режимі фон міняється сам кожні кілька секунд —
        // таку зміну не синхронізуємо (лишаємо в хмарі останній обраний вручну)
        if (heroBgMode !== "random") {
          settings.heroBg = syncableBg(heroBg);
          settings.heroBg2 = syncableBg(heroBg2);
        }
        latestSettingsRef.current = toFirestoreSafe(settings);
        // Кілька швидких змін поспіль — один запис (і одна позиція в добовому ліміті)
        clearTimeout(settingsSyncTimerRef.current);
        settingsSyncTimerRef.current = setTimeout(() => {
          if (userRef.current?.uid === uid) pushSettingsToCloud();
        }, SETTINGS_SYNC_DEBOUNCE_MS);
      }
    }
  }, [
    isLocationEnabled,
    siteSections,
    hiddenSections,
    weatherCardLayout,
    isStickyBgMode,
    sectionThemes,
    isDarkMode,
    heroBg,
    heroBg2,
    heroBg3,
    heroBgMode,
    customHeroBgs,
    bgRatings,
    isHydrated,
  ]);

  const [currentAudioUrl, setCurrentAudioUrl] = useState("");

  useEffect(() => {
    let url = bgMusicSource;
    if (bgMusicSource instanceof Blob) {
      url = URL.createObjectURL(bgMusicSource);
    }
    setCurrentAudioUrl(url);
    return () => {
      if (bgMusicSource instanceof Blob && url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [bgMusicSource]);

  // «Живий звук» .turkey: звук фонової музики змінюється за порою року, фазою місяця, днем і ніччю
  const turkeyLiveEnabled = useTurkeyLiveEnabled();
  const turkeyRateRef = useTurkeyLive({
    source: bgMusicSource,
    enabled: turkeyLiveEnabled,
    getElements: () => [bgAudioRef.current, bgAudioRef2.current],
    getLocation: () => {
      const c = weatherCardsRef.current.find((x) => Number.isFinite(x?.lat) && Number.isFinite(x?.lon));
      return c ? { lat: c.lat, lon: c.lon } : null;
    },
    getBaseRate: () => bgMusicSpeed,
  });

  const prevSourceRef = useRef(null);

  // Реалізація Crossfade
  useEffect(() => {
    const a1 = bgAudioRef.current;
    const a2 = bgAudioRef2.current;
    if (!a1 || !a2) return;

    if (prevSourceRef.current !== currentAudioUrl) {
      setTrackRepeatCounter(0);
      prevSourceRef.current = currentAudioUrl;
    }

    const shouldPlay =
      bgMusicEnabled && (!isFsActive || !autoMuteBgMusic) && !bgMusicSuspended;
    const targetVolume = shouldPlay ? bgMusicVolume : 0;
    const fadeStep = 0.02;

    let activeAudio = a1;
    let inactiveAudio = a2;

    if (a1.src && currentAudioUrl && a1.src.includes(currentAudioUrl)) {
      activeAudio = a1;
      inactiveAudio = a2;
    } else if (a2.src && currentAudioUrl && a2.src.includes(currentAudioUrl)) {
      activeAudio = a2;
      inactiveAudio = a1;
    } else {
      activeAudio = a1.paused || a1.volume === 0 ? a1 : a2;
      inactiveAudio = activeAudio === a1 ? a2 : a1;
    }

    if (shouldPlay) {
      const needsNewSrc =
        activeAudio.src === "" || !activeAudio.src.includes(currentAudioUrl);

      if (needsNewSrc) {
        activeAudio.src = currentAudioUrl;

        if (!bgPositionApplied.current && initialBgPosition > 0) {
          activeAudio.currentTime = initialBgPosition;
          bgPositionApplied.current = true;
        } else {
          activeAudio.currentTime = 0;
        }

        activeAudio.volume = 0;
        activeAudio.playbackRate = bgMusicSpeed * turkeyRateRef.current;
        activeAudio.play().catch(() => {});
      } else {
        activeAudio.playbackRate = bgMusicSpeed * turkeyRateRef.current;
        if (activeAudio.paused) {
          activeAudio.play().catch(() => {});
        }
      }
    }
    // Якщо музика не має грати — не обриваємо її, а плавно стишуємо до 0 і ставимо на паузу (нижче)

    const crossfadeInterval = setInterval(() => {
      if (activeAudio.volume < targetVolume) {
        activeAudio.volume = Math.min(
          targetVolume,
          activeAudio.volume + fadeStep,
        );
      } else if (!shouldPlay) {
        activeAudio.volume = Math.max(0, activeAudio.volume - fadeStep);
      } else {
        activeAudio.volume = targetVolume;
      }

      if (inactiveAudio.volume > 0) {
        inactiveAudio.volume = Math.max(0, inactiveAudio.volume - fadeStep);
      } else {
        inactiveAudio.pause();
      }

      if (activeAudio.volume === targetVolume && inactiveAudio.volume === 0) {
        if (!shouldPlay && !activeAudio.paused) activeAudio.pause();
        clearInterval(crossfadeInterval);
      }
    }, 50);

    return () => clearInterval(crossfadeInterval);
  }, [
    bgMusicEnabled,
    isFsActive,
    autoMuteBgMusic,
    currentAudioUrl,
    bgMusicVolume,
    bgMusicSpeed,
    initialBgPosition,
    bgMusicSuspended,
  ]);

  // Негайне оновлення швидкості відтворення фонової музики
  useEffect(() => {
    if (bgAudioRef.current) bgAudioRef.current.playbackRate = bgMusicSpeed * turkeyRateRef.current;
    if (bgAudioRef2.current) bgAudioRef2.current.playbackRate = bgMusicSpeed * turkeyRateRef.current;
  }, [bgMusicSpeed]);

  // Збереження позиції фонової музики
  useEffect(() => {
    const saveInterval = setInterval(() => {
      const a1 = bgAudioRef.current;
      const a2 = bgAudioRef2.current;
      if (!a1 || !a2) return;

      const active = a1 && !a1.paused ? a1 : a2 && !a2.paused ? a2 : null;
      if (active && active.currentTime > 0) {
        localforage.setItem("bg_music_position", active.currentTime);
      }
    }, 5000); // зберігаємо кожні 5 секунд

    return () => clearInterval(saveInterval);
  }, []);

  const handleResetBgPosition = useCallback(async () => {
    setInitialBgPosition(0);
    await localforage.setItem("bg_music_position", 0);
    // Також миттєво перемотуємо активні плеєри
    if (bgAudioRef.current) bgAudioRef.current.currentTime = 0;
    if (bgAudioRef2.current) bgAudioRef2.current.currentTime = 0;
    // Дозволяємо логіці відновлення спрацювати знову, якщо це потрібно
    bgPositionApplied.current = false;
  }, []);

  // Наступний не прихований трек у порядку бібліотеки: базові → власні → треки сайту
  const skipToNextBgTrack = useCallback(() => {
    const libPool = [
      ...BASE_BG_TRACKS.map((t) => ({ id: t.id, file: t.file })),
      ...songAiKnowledge
        .filter((s) => !BASE_BG_TRACKS.some((b) => b.id === s.id))
        .map((s) => ({ id: s.id, file: assetMap[s.audio] || s.audio })),
    ].filter((t) => libraryBgSettings[t.id]?.enabled !== false);

    const customPool = (customBgTracks || []).filter(
      (t) => t && t.file && t.enabled !== false,
    );

    const fullPool = [
      ...libPool.filter((t) => BASE_BG_TRACKS.some((b) => b.id === t.id)).map((t) => ({ ...t, isCustom: false })),
      ...customPool.map((t) => ({ id: null, file: t.file, isCustom: true })),
      ...libPool.filter((t) => !BASE_BG_TRACKS.some((b) => b.id === t.id)).map((t) => ({ ...t, isCustom: false })),
    ];
    if (fullPool.length === 0) return;

    const others = fullPool.filter((t) => t.file !== bgMusicSource);
    let next;
    if (bgMusicShuffle) {
      next = others.length > 0
        ? others[Math.floor(Math.random() * others.length)]
        : fullPool[0];
    } else {
      const currentIndex = fullPool.findIndex((t) => t.file === bgMusicSource);
      next = fullPool[(currentIndex + 1) % fullPool.length];
    }
    setTrackRepeatCounter(0);
    setBgMusicSource(next.file);
    setActiveBgTrackId(next.isCustom ? null : next.id);
  }, [customBgTracks, libraryBgSettings, bgMusicSource, bgMusicShuffle]);

  const handleBgMusicEnded = useCallback(() => {
    const a1 = bgAudioRef.current;
    const a2 = bgAudioRef2.current;
    if (!a1 || !a2) return;

    // Визначаємо активний плеєр - той, що насправді грав
    let activeAudio = a1;
    if (a2.src && currentAudioUrl && a2.src.includes(currentAudioUrl)) {
      activeAudio = a2;
    }

    if (bgMusicMode === "loop") {
      // В режимі автоповтору просто перемотуємо музику і продовжуємо відтворення
      activeAudio.currentTime = 0;
      activeAudio.play().catch(() => {});
      return;
    }

    // Знаходимо кількість повторів: спочатку в кастомних, потім у бібліотеці сайту
    const currentTrack = (customBgTracks || []).find(
      (t) => t && t.file === bgMusicSource,
    );
    let maxRepeats = 1;
    if (currentTrack) {
      maxRepeats = currentTrack.repeats || 1;
    } else if (activeBgTrackId) {
      maxRepeats = libraryBgSettings[activeBgTrackId]?.repeats || 1;
    }

    const nextCount = trackRepeatCounter + 1;
    if (nextCount < maxRepeats) {
      activeAudio.currentTime = 0;
      activeAudio.play().catch(() => {});
      setTrackRepeatCounter(nextCount);
    } else if (bgMusicMode === "order") {
      skipToNextBgTrack();
    } else {
      setTrackRepeatCounter(0);
    }
  }, [
    trackRepeatCounter,
    bgMusicMode,
    bgMusicSource,
    customBgTracks,
    activeBgTrackId,
    libraryBgSettings,
    currentAudioUrl,
    skipToNextBgTrack,
  ]);

  // При зміні режиму перезапускаємо трек, щоб новий режим застосувався відразу
  useEffect(() => {
    if (bgMusicEnabled) {
      if (bgAudioRef.current && !bgAudioRef.current.paused) {
        bgAudioRef.current.currentTime = 0;
      } else if (bgAudioRef2.current && !bgAudioRef2.current.paused) {
        bgAudioRef2.current.currentTime = 0;
      }
    }
  }, [bgMusicMode, bgMusicEnabled]);

  // Фони можуть бути відео-Blob'ами (до 20мб), тож кожен пишемо окремо і лише
  // коли змінився саме він — інакше кожне перемикання/слайдер перезаписував
  // усі відео в IndexedDB, і відеофон підвисав.
  useEffect(() => {
    if (isHydrated) localforage.setItem("hero_background", heroBg);
  }, [heroBg, isHydrated]);
  useEffect(() => {
    if (isHydrated) localforage.setItem("hero_background_2", heroBg2);
  }, [heroBg2, isHydrated]);
  useEffect(() => {
    if (isHydrated) localforage.setItem("hero_background_3", heroBg3);
  }, [heroBg3, isHydrated]);
  useEffect(() => {
    if (isHydrated) localforage.setItem("custom_hero_backgrounds", customHeroBgs);
  }, [customHeroBgs, isHydrated]);

  useEffect(() => {
    if (isHydrated) {
      localforage.setItem("isDarkMode", isDarkMode);
      localforage.setItem("sectionThemes", sectionThemes);
      localforage.setItem("hiddenSections", hiddenSections);
      localforage.setItem("hero_bg_ratings", bgRatings);
      localforage.setItem("hero_bg_mode", heroBgMode);
      localforage.setItem("hero_slideshow_interval", slideshowInterval);
      localforage.setItem("hero_bg_filter_category", heroBgFilterCategory);
      localforage.setItem("hero_bg_blur", heroBgBlur);
      localforage.setItem("hero_bg_pixelation", heroBgPixelation);
      localforage.setItem("hero_bg_focal1", heroBgFocal1);
      localforage.setItem("hero_bg_focal2", heroBgFocal2);
      localforage.setItem("hero_bg_focal3", heroBgFocal3);
      localforage.setItem("custom_holiday_name", customHolidayName);
      localforage.setItem("selected_timezone", selectedTimezone);
      localforage.setItem("weather_card_layout", weatherCardLayout);
      localforage.setItem("modal_loading_strategy", loadingStrategy);
    }
  }, [
    bgRatings,
    heroBgMode,
    slideshowInterval,
    heroBgFilterCategory,
    heroBgBlur,
    heroBgPixelation,
    heroBgFocal1,
    heroBgFocal2,
    heroBgFocal3,
    isHydrated,
    isDarkMode,
    sectionThemes,
    hiddenSections,
    customHolidayName,
    selectedTimezone,
    weatherCardLayout,
    loadingStrategy,
  ]);

  useEffect(() => {
    if (user?.fastClicks) {
      document.body.classList.add("fast-clicks-enabled");
    } else {
      document.body.classList.remove("fast-clicks-enabled");
    }
  }, [user?.fastClicks]);

  useEffect(() => {
    if (isHydrated) {
      if (user) {
        const nextAvatar = user.photoURL || user.avatar || currentAvatar;
        localforage.setItem("active_user", { ...stripSecrets(user), photoURL: user.photoURL || user.avatar || "" });
        if (nextAvatar) {
          setCurrentAvatar(nextAvatar);
          localforage.setItem("currentAvatar", nextAvatar);
        }
      } else {
        localforage.removeItem("active_user");
      }
    }
  }, [user, isHydrated]);

  // Push-сповіщення: щотижневе підтвердження токена й синхронізація налаштувань
  useEffect(() => initPushNotifications(), []);

  // «Запроси друга»: новий акаунт, що прийшов за посиланням, записується як запрошений,
  // а далі раз на добу зараховується день активності (потрібно 3 різні дні, без строку)
  useEffect(() => {
    if (!user?.uid) return;
    const uid = user.uid;
    (async () => {
      const claimed = await claimPendingReferral(user);
      if (claimed) {
        toast.success(
          i18n.t("ui.App.vitaiemoUStykhiiVas", { INVITE_ACTIVE_DAYS: INVITE_ACTIVE_DAYS, INVITE_ACTIVE_DAYS2: INVITE_ACTIVE_DAYS }),
          { duration: 7000 },
        );
        return;
      }
      const res = await trackInviteeActivity(user);
      if (!res?.justCounted) return;
      if (res.justDone) {
        setUser((prev) => (prev?.uid === uid ? { ...prev, isInvitee: true } : prev));
        toast.success(i18n.t("ui.App.znachokVashVashDruh", { emoji: BADGES.invitee.emoji, name: BADGES.invitee.name }), { duration: 7000 });
      } else {
        toast.success(i18n.t("ui.App.denZUStykhii", { activeDays: res.activeDays, INVITE_ACTIVE_DAYS: INVITE_ACTIVE_DAYS }));
      }
    })();
  }, [user?.uid]); // лише при зміні акаунта

  // Дозвіл на системні сповіщення НЕ питаємо при відкритті: якщо людина натисне «Блокувати»,
  // push до неї вже не дійде. Браузер питає лише після кліку на перемикач у налаштуваннях.

  useEffect(() => {
    weatherCardsRef.current = weatherCards;
    // Сервер стереже ці місця від небезпечної погоди (лише якщо пристрій підписаний на push;
    // профіль записується, тільки коли список місць справді змінився)
    setPushPlaces(weatherCards);
  }, [weatherCards]);

  const fetchWeather = useCallback(
    async (cityData, isMain, lat = null, lon = null, insertAtFirst = false, notify = null) => {
      // notify(text) — куди повідомити про відмову (консоль команд); без нього — alert/toast як завжди
      const report = notify || ((text) => alert(text));
      // GPS-картку вимкнено в бета-функціях — не робимо зайвих запитів
      if (isMain && hideGpsCardRef.current) return;
      try {
        let targetLat = lat;
        let targetLon = lon;
        let displayName =
          typeof cityData === "string"
            ? cityData
            : cityData?.fullName || i18n.t("ui.App.vashaLokatsiia");

        if (cityData && typeof cityData === "object" && cityData.lat) {
          targetLat = cityData.lat;
          targetLon = cityData.lon;
          displayName = cityData.fullName || displayName;
        } else if (typeof cityData === "string") {
          const dbMatch = findCityInDatabase(cityData);
          if (dbMatch) {
            targetLat = dbMatch.lat;
            targetLon = dbMatch.lon;
            displayName = dbMatch.fullName;
            cityData = { id: `search-${dbMatch.name.toLowerCase()}` };
          } else {
            const geo = await axios.get(
              `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityData)}&count=1&language=uk`,
              { timeout: 8000 }
            );
            if (geo.data.results && geo.data.results[0]) {
              targetLat = geo.data.results[0].latitude;
              targetLon = geo.data.results[0].longitude;
              displayName = geo.data.results[0].name;
              cityData = { id: Date.now() }; // Створюємо об'єкт для нової картки
            } else {
              report(i18n.t("ui.App.mistoNeZnaidenoV"));
              return false;
            }
          }
        }

        const id = isMain ? "main-card" : cityData?.id || Date.now();
        const isNewCard =
          !isMain && !weatherCardsRef.current.find((c) => c.id === id);

        if (isNewCard) {
          // Те саме місто вже є серед власних карток — другу не створюємо
          const duplicateCard = findDuplicateCityCard(
            weatherCardsRef.current,
            targetLat,
            targetLon,
          );
          if (duplicateCard) {
            if (notify) {
              notify(i18n.t("ui.App.vzheIeSeredVashykh", { locationName: duplicateCard.locationName }));
              return false;
            }
            toast(i18n.t("ui.App.vzheIeSeredVashykh", { locationName: duplicateCard.locationName }), {
              id: "duplicate-city-card",
              icon: <MdPlace style={{ color: "#00ffe5", fontSize: "18px" }} />,
            });
            return false;
          }

          const customCardsCount = weatherCardsRef.current.filter(
            (card) => !card.isMain,
          ).length;
          if (customCardsCount >= maxCustomCardsFor(hideGpsCardRef.current)) {
            report(cardLimitMessage(hideGpsCardRef.current));
            return false;
          }
          if (customCardsCount >= SOFT_CUSTOM_WEATHER_CARDS) {
            toast(i18n.t("ui.App.bilsheKartokSprychyniaieNavantazhennia", { SOFT_CUSTOM_WEATHER_CARDS: SOFT_CUSTOM_WEATHER_CARDS }), { icon: <MdWarning style={{ color: "#ffb300", fontSize: "18px" }} />, duration: 4000 });
          }

          // Незареєстровані користувачі не мають ліміту на 3 картки/тиждень
          if (userRef.current) {
            try {
              const { db, doc, getDoc } = await loadFirebase();
              const uid = userRef.current.uid;
              const userDoc = await getDoc(doc(db, "config", uid));
              // Доба за UTC, як у правилах Firestore (час запису ставить сервер)
              const counterRef = {
                current: {
                  date: getTodayKey(),
                  count: usedTodayFromCloud(
                    userDoc.exists() ? userDoc.data() : {},
                    CLOUD_LIMITS.cardAdditions,
                  ),
                },
              };

              setDailyCardAdditions(counterRef.current.count);
              const result = await writeWithDailyCounter({
                uid,
                data: {},
                limitConfig: CLOUD_LIMITS.cardAdditions,
                counterRef,
              });
              setDailyCardAdditions(counterRef.current.count);
              if (!result.ok) {
                report(i18n.t("ui.App.vyDosiahlyLimituV", { MAX_DAILY_CARD_ADDITIONS: MAX_DAILY_CARD_ADDITIONS }));
                return false;
              }
            } catch (e) {
              console.error("Помилка перевірки ліміту Firestore:", e);
            }
          }
        }

        const url = buildForecastUrl(targetLat, targetLon);
        // Кеш відповіді Open-Meteo: 10 хв на пару координат
        // v2: вітер у м/с (раніше API віддавав км/год)
        const cacheKey = `om_cache_v2_${Number(targetLat).toFixed(2)},${Number(targetLon).toFixed(2)}`;
        // Серверне місто (усі міста бази, а GPS — у межах 5 км від них): прогноз і консенсус
        // готує сервер Стихії, ліміт Open-Meteo відвідувача не витрачається.
        // Сервер недоступний — далі звичайний шлях напряму до Open-Meteo.
        const serverCity = findServerCity(targetLat, targetLon);
        const serverData = serverCity ? await fetchServerForecast(serverCity.slug) : null;
        if (serverData?.consensus?.hourly) {
          // Легке оновлення «зараз» змішує з консенсусом із цього кешу
          localforage
            .setItem(consensusCacheKey(targetLat, targetLon), { time: Date.now(), data: serverData.consensus })
            .catch(() => {});
        }
        // Звірка з іншими моделями йде паралельно й ніколи не кидає помилку
        const consensusPromise = serverData
          ? Promise.resolve(serverData.consensus?.hourly ? serverData.consensus : null)
          : fetchWeatherConsensus(targetLat, targetLon);
        let d = serverData?.main || null;
        // Коли отримано повний прогноз — від цього рахуємо наступне повне оновлення (weatherRefresh.js).
        // Для серверних — момент отримання: сервер сам стежить за свіжістю, а час його даних
        // не має змушувати картку перепитувати щохвилини
        let fetchedAt = Date.now();
        if (!d) {
          try {
            const cached = await localforage.getItem(cacheKey);
            if (cached?.data && Date.now() - cached.time < WEATHER_CACHE_TTL_MS) {
              d = cached.data;
              fetchedAt = cached.time;
            }
          } catch {
            d = null;
          }
        }

        if (!d) {
          let res;
          let lastRequestError;
          for (let attempt = 0; attempt < 2; attempt += 1) {
            try {
              res = await axios.get(url, { timeout: 20000 });
              break;
            } catch (error) {
              lastRequestError = error;
              if (attempt === 0) {
                await new Promise((resolve) => setTimeout(resolve, 1000));
              }
            }
          }
          if (!res) throw lastRequestError;
          d = res.data;
          localforage
            .setItem(cacheKey, { time: Date.now(), data: d })
            .catch(() => {});
        }

        // Денні дані й повільні величини «зараз» — з погодинного ряду
        d = deriveFromHourly(d);

        // Медіана 4 моделей замість однієї; сирий best_match лишаємо для попереджень
        // про небезпеку — там краще перестрахуватися, ніж згладити пік пориву
        const rawData = d;
        const { data: blendedData, accuracy: forecastAccuracy } = blendWithConsensus(
          d,
          await consensusPromise,
        );
        d = blendedData;
        if (forecastAccuracy) {
          console.log(
            `🎯 Консенсус ${forecastAccuracy.models.length} моделей для ${displayName}, розкид ±${forecastAccuracy.tempSpread ?? "?"}°C`,
          );
        }

        // СИРИЙ лог для перевірки що повертає API
        console.log("💾 RAW API RESPONSE for", displayName, d);

        // Детальне логування для діагностики
        console.log("API Response raw data:", {
          hasResponse: !!d,
          currentData: d.current,
          hourlyData: d.hourly
            ? {
                time: d.hourly.time?.slice(0, 2),
                wind: d.hourly.wind_speed_10m?.slice(0, 2),
              }
            : null,
          dailyData: d.daily
            ? {
                time: d.daily.time?.slice(0, 2),
                uv_index_max: d.daily.uv_index_max?.slice(0, 2),
                wind_speed_10m_max: d.daily.wind_speed_10m_max?.slice(0, 2),
              }
            : null,
        });

        // Попередження за відсутність даних
        if (!d.current || d.current.wind_speed_10m === undefined) {
          console.error("❌ Wind speed data missing from current!", {
            hasCurrentData: !!d.current,
            currentKeys: d.current ? Object.keys(d.current) : [],
            windSpeed: d.current?.wind_speed_10m,
          });
        }
        if (!d.daily?.uv_index_max || d.daily.uv_index_max.length === 0) {
          console.error("❌ UV index data missing from daily!", {
            hasDailyData: !!d.daily,
            dailyKeys: d.daily ? Object.keys(d.daily) : [],
            uvIndex: d.daily?.uv_index_max,
            uvLength: d.daily?.uv_index_max?.length,
          });
        }
        if (!d.hourly?.wind_speed_10m) {
          console.error("❌ Hourly wind data missing!", {
            hasHourlyData: !!d.hourly,
            hourlyKeys: d.hourly ? Object.keys(d.hourly) : [],
            wind: d.hourly?.wind_speed_10m,
          });
        }

        // Один короткий огляд погоди на годину без спаму (спільне з легким оновленням)
        notifyWeatherSummary(displayName, d.current);
        // Гроза, ураган, ожеледь… у найближчі години — поки Стихія відкрита.
        // Якщо пристрій підписаний на push, цю картку стереже сервер — не дублюємо.
        notifyWeatherHazardsLocal({
          cardId: id,
          placeName: displayName,
          hourly: rawData.hourly,
          utcOffsetSeconds: rawData.utc_offset_seconds,
          skip: isPushSubscribed(),
        }).catch(() => {});
        const nowLocal = new Date();
        let targetHour = nowLocal.getHours();
        if (targetHour >= 18) {
          targetHour = 18;
        }
        const localHourStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, "0")}-${String(nowLocal.getDate()).padStart(2, "0")}T${String(targetHour).padStart(2, "0")}:00`;
        let hStartIndex = (d.hourly?.time || []).findIndex((t) =>
          t.startsWith(localHourStr),
        );
        if (hStartIndex === -1) hStartIndex = 0;


        const hourlyForecastLimit = 7 * 24;

        setWeatherCards((prev) => {
          // Поки йшов запит, GPS-картку вимкнули
          if (isMain && hideGpsCardRef.current) return prev;
          const existingCard = prev.find((c) => c.id === id);

          // Логування перед створенням карти
          console.log(`Creating weather card for ${displayName}`, {
            windSpeedCurrent: d.current?.wind_speed_10m,
            windSpeedHourly: d.hourly?.wind_speed_10m?.slice(0, 3),
            uvIndexDaily: d.daily?.uv_index_max?.slice(0, 3),
          });

          const hourlyByDay = aggregateHourlyByDay(d.hourly);

          const newCardData = {
            id: id,
            isMain: isMain,
            windUnit: "ms",
            // Температура вчорашніх 24 годин — для рядка «Порівняно з учора»
            yesterdayTemps: buildYesterdayTemps(d.hourly, d.daily?.time?.[0]),
            fetchedAt,
            updatedAt: fetchedAt,
            // Серверне місто (slug) — дані з нашого сервера, а не з ліміту відвідувача
            serverCity: serverData ? serverCity.slug : null,
            // Київ за замовчуванням, коли GPS вимкнено або недоступний — картка покаже підказку
            isFallbackLocation: isMain && !!cityData?.isFallback,
            locationName:
              isMain && !cityData?.fullName
                ? i18n.t("ui.App.vashaLokatsiia")
                : isMain && cityData?.isFallback
                  ? displayName
                  : existingCard
                  ? existingCard.locationName
                  : displayName,
            lat: targetLat,
            lon: targetLon,
            // Зсув часового поясу міста — щоб знати, яке «вчора» там (див. ефект №2)
            utcOffsetSeconds: Number.isFinite(d.utc_offset_seconds) ? d.utc_offset_seconds : null,
            // Назва поясу (Europe/Kyiv): астрокалендар дивиться на рік уперед, а зсув міняється влітку й узимку
            timeZone: d.timezone || null,
            // Скільки моделей звірено і наскільки вони розходяться (null — лише best_match)
            accuracy: forecastAccuracy,
            current: {
              temp: `${Math.round(d.current.temperature_2m)}°C`,
              tempNum: Math.round(d.current.temperature_2m),
              feels_like: `${Math.round(d.current.apparent_temperature)}°C`,
              humidity: `${d.current.relative_humidity_2m}%`,
              // Тиск на рівні моря — як у погодинному списку (зі старого кешу — біля поверхні)
              pressure: `${Math.round(d.current.pressure_msl ?? d.current.surface_pressure)} hPa`,
              wind_speed: `${d.current.wind_speed_10m ?? 0} м/с`,
              windNum: d.current.wind_speed_10m ?? 0,
              wind_direction_10m: d.current.wind_direction_10m ?? 0,
              wind_gusts_10m: d.current.wind_gusts_10m ?? 0,
              uv_index: d.daily?.uv_index_max?.[0] ?? 0,
              cloud_cover: d.current.cloud_cover ?? 0,
              visibility: d.current.visibility ?? 0,
              dew_point_2m: d.current.dew_point_2m ?? 0,
              snow_depth: d.current.snow_depth ?? 0,
              evapotranspiration: d.current.et0_fao_evapotranspiration ?? 0,
              freezing_level_height: d.current.freezing_level_height ?? 0,
              soil_temperature_0cm: d.current.soil_temperature_0cm ?? 0,
              description: i18n.t("newsWeather.weatherRefresh.zaKodom", { v0: d.current.weather_code }),
              weather_code: d.current.weather_code,
              is_day: d.current.is_day,
              iconPlaceholder: getWeatherIcon(d.current.weather_code, d.current.is_day),
              iconSymbol: getWeatherIconSymbol(d.current.weather_code, d.current.is_day),
            },
            hourly: (d.hourly?.time || [])
              .slice(hStartIndex, hStartIndex + hourlyForecastLimit)
              .map((t, i) => {
                const dataIdx = hStartIndex + i;
                const timestamp = new Date(t);
                const dateStr = t.slice(0, 10);
                const dayIdx = (d.daily?.time || []).indexOf(dateStr);
                let hourIsDay;
                if (dayIdx !== -1 && d.daily?.sunrise?.[dayIdx] && d.daily?.sunset?.[dayIdx]) {
                  hourIsDay = (t >= d.daily.sunrise[dayIdx] && t <= d.daily.sunset[dayIdx]) ? 1 : 0;
                } else {
                  const hr = timestamp.getHours();
                  hourIsDay = (hr >= 6 && hr < 21) ? 1 : 0;
                }
                return {
                  time: `${String(timestamp.getHours()).padStart(2, "0")}:00`,
                  dateLabel: formatDayMonth(timestamp),
                  fullTime: t,
                  temp: `${Math.round(d.hourly?.temperature_2m?.[dataIdx] ?? 0)}°C`,
                  tempNum: Math.round(d.hourly?.temperature_2m?.[dataIdx] ?? 0),
                  feels_like: `${Math.round(d.hourly?.apparent_temperature?.[dataIdx] ?? 0)}°C`,
                  windNum: d.hourly?.wind_speed_10m?.[dataIdx] ?? 0,
                  wind_direction_10m:
                    d.hourly?.wind_direction_10m?.[dataIdx] ?? 0,
                  wind_gusts_10m: d.hourly?.wind_gusts_10m?.[dataIdx] ?? 0,
                  relative_humidity_2m:
                    d.hourly?.relative_humidity_2m?.[dataIdx] ?? null,
                  dew_point_2m: d.hourly?.dew_point_2m?.[dataIdx] ?? null,
                  precipitation: d.hourly?.precipitation?.[dataIdx] ?? null,
                  precipitation_probability:
                    d.hourly?.precipitation_probability?.[dataIdx] ?? 0,
                  uv_index: d.hourly?.uv_index?.[dataIdx] ?? 0,
                  rain: d.hourly?.rain?.[dataIdx] ?? null,
                  pressure_msl: d.hourly?.pressure_msl?.[dataIdx] ?? null,
                  cloud_cover: d.hourly?.cloud_cover?.[dataIdx] ?? null,
                  visibility: d.hourly?.visibility?.[dataIdx] ?? 0,
                  snow_depth: d.hourly?.snow_depth?.[dataIdx] ?? null,
                  evapotranspiration: d.hourly?.et0_fao_evapotranspiration?.[dataIdx] ?? 0,
                  freezing_level_height: d.hourly?.freezing_level_height?.[dataIdx] ?? null,
                  soil_temperature_0cm: d.hourly?.soil_temperature_0cm?.[dataIdx] ?? null,
                  weather_code: d.hourly?.weather_code?.[dataIdx] ?? 0,
                  is_day: hourIsDay,
                  iconPlaceholder: getWeatherIcon(
                    d.hourly?.weather_code?.[dataIdx] ?? 0,
                    hourIsDay
                  ),
                  iconSymbol: getWeatherIconSymbol(
                    d.hourly?.weather_code?.[dataIdx] ?? 0,
                    hourIsDay
                  ),
                  description: getWeatherSummaryText(
                    d.hourly?.weather_code?.[dataIdx] ?? 0,
                    hourIsDay,
                  ),
                };
              }),
            daily16: (d.daily?.time || []).map((t, i) => ({
              date: formatShortDate(t),
              fullDate: t,
              day: formatWeekdayShort(t),
              temp_day: `${Math.round(d.daily.temperature_2m_max[i] ?? 0)}°C`,
              temp_night: `${Math.round(d.daily.temperature_2m_min[i] ?? 0)}°C`,
              uv_index: d.daily.uv_index_max?.[i] ?? 0,
              wind_speed: `${d.daily.wind_speed_10m_max?.[i] ?? 0} м/с`,
              wind_direction_10m:
                d.daily.wind_direction_10m_dominant?.[i] ?? 0,
              precipitation_probability_max:
                d.daily.precipitation_probability_max?.[i] ?? 0,
              rain_sum: d.daily.rain_sum?.[i] ?? 0,
              precipitation_sum: d.daily.precipitation_sum?.[i] ?? 0,
              evapotranspiration: d.daily.et0_fao_evapotranspiration?.[i] ?? 0,
              sunrise: d.daily.sunrise?.[i] ?? null,
              sunset: d.daily.sunset?.[i] ?? null,
              wind_gusts_max: d.daily.wind_gusts_10m_max?.[i] ?? null,
              feels_like_max: d.daily.apparent_temperature_max?.[i] ?? null,
              feels_like_min: d.daily.apparent_temperature_min?.[i] ?? null,
              snowfall_sum: d.daily.snowfall_sum?.[i] ?? null,
              // Середня хмарність і найгірша видимість за день — з погодинних даних
              cloud_cover_mean: hourlyByDay[t]?.cloudCoverMean ?? null,
              visibility_min: hourlyByDay[t]?.visibilityMin ?? null,
              // Середні за добу з погодинних даних — для правої осі графіка «16 днів»
              pressure_mean: hourlyByDay[t]?.pressureMean ?? null,
              humidity_mean: hourlyByDay[t]?.humidityMean ?? null,
              dew_point_mean: hourlyByDay[t]?.dewPointMean ?? null,
              snow_depth_max: hourlyByDay[t]?.snowDepthMax ?? null,
              freezing_mean: hourlyByDay[t]?.freezingMean ?? null,
              soil_mean: hourlyByDay[t]?.soilMean ?? null,
              weather_code: d.daily.weather_code[i] ?? 0,
              is_day: 1,
              iconPlaceholder: getWeatherIcon(d.daily.weather_code[i] ?? 0, 1),
              iconSymbol: getWeatherIconSymbol(d.daily.weather_code[i] ?? 0, 1),
              description: getWeatherSummaryText(d.daily.weather_code[i] ?? 0, 1),
            })),
          };

          console.log(`Card data created for ${displayName}:`, {
            windSpeedStored: newCardData.current.windNum,
            uvIndexStored: newCardData.current.uv_index,
            hourlyWindSample: newCardData.hourly
              ?.slice(0, 2)
              .map((h) => h.windNum),
            dailyWindSample: newCardData.daily16
              ?.slice(0, 2)
              .map((d) => d.wind_speed),
          });

          if (insertAtFirst) {
            const wasManual = prev.some((c) => c.id === id && !c.isMain && !c.fromUrl);
            const filtered = prev.filter((c) => c.id !== id);
            // Пошукові картки (з адреси) — не більше 4; найстарша з них випадає.
            // Власні картки, додані вручну, ніколи не видаляються.
            const urlCard = wasManual ? newCardData : { ...newCardData, fromUrl: true };
            let urlKept = urlCard.fromUrl ? 1 : 0;
            let customTotal = 1; // нова картка вже займає одне місце
            const limit = maxCustomCardsFor(hideGpsCardRef.current);
            const kept = [];
            for (const c of filtered) {
              if (c.isMain) { kept.push(c); continue; }
              customTotal += 1;
              if (c.fromUrl) {
                urlKept += 1;
                if (urlKept > MAX_URL_SEARCH_CARDS) { customTotal -= 1; continue; }
              }
              kept.push(c);
            }
            // Понад загальний ліміт — прибираємо з кінця лише ті, що з адреси
            for (let i = kept.length - 1; i >= 0 && customTotal > limit; i--) {
              if (kept[i].fromUrl) { kept.splice(i, 1); customTotal -= 1; }
            }
            return [urlCard, ...kept];
          }

          if (isMain) {
            const hasMain = prev.some((c) => c.isMain);
            if (hasMain) return prev.map((c) => (c.isMain ? newCardData : c));
            return [newCardData, ...prev];
          } else {
            return existingCard
              ? prev.map((c) => (c.id === id ? newCardData : c))
              : prev.filter((c) => !c.isMain).length >=
                  maxCustomCardsFor(hideGpsCardRef.current)
                ? prev
                : [...prev, newCardData];
          }
        });

        // Сезонний прогноз (до ~210 днів) — окремий запит, не блокує основний
        try {
          const sd = await fetchSeasonalCached(
            targetLat,
            targetLon,
            buildSeasonalUrl(targetLat, targetLon),
            serverCity?.slug,
          );
          if (sd?.daily?.time?.length) {
            const seasonalData = sd.daily.time.map((t, i) => ({
              fullDate: t,
              date: formatShortDate(t),
              day: formatWeekdayShort(t),
              // Seasonal API returns ensemble means (arrays of arrays) — take index 0 (mean)
              temp_day: `${Math.round(
                Array.isArray(sd.daily.temperature_2m_max?.[0])
                  ? sd.daily.temperature_2m_max[0][i] ?? 0
                  : sd.daily.temperature_2m_max?.[i] ?? 0
              )}°C`,
              temp_night: `${Math.round(
                Array.isArray(sd.daily.temperature_2m_min?.[0])
                  ? sd.daily.temperature_2m_min[0][i] ?? 0
                  : sd.daily.temperature_2m_min?.[i] ?? 0
              )}°C`,
              wind_speed: `${Math.round(
                Array.isArray(sd.daily.wind_speed_10m_max?.[0])
                  ? sd.daily.wind_speed_10m_max[0][i] ?? 0
                  : sd.daily.wind_speed_10m_max?.[i] ?? 0
              )} м/с`,
              precipitation_sum:
                Array.isArray(sd.daily.precipitation_sum?.[0])
                  ? sd.daily.precipitation_sum[0][i] ?? 0
                  : sd.daily.precipitation_sum?.[i] ?? 0,
              isSeasonal: true,
            }));
            setWeatherCards((prev) =>
              prev.map((c) =>
                c.id === id ? { ...c, seasonal: seasonalData } : c
              )
            );
          }
        } catch (sErr) {
          console.warn("Seasonal forecast unavailable:", sErr.message);
        }
      } catch (error) {
        console.error("Помилка завантаження погоди", error);
        if (notify) {
          notify(i18n.t("ui.App.neVdalosiaZavantazhytyPohodu"));
          return false;
        }
      }
    },
    [],
  );

  // Мітки небезпеки для підказок пошуку: один запит на всі точки, вітер у м/с.
  // Повертає масив тієї ж довжини: { level: "now" | "soon", dayIndex, reasons } або null.
  const checkWeatherDanger = useCallback(async (points) => {
    if (!Array.isArray(points) || points.length === 0) return [];
    try {
      const lats = points.map((p) => Number(p.lat).toFixed(4)).join(",");
      const lons = points.map((p) => Number(p.lon).toFixed(4)).join(",");
      const res = await axios.get(
        `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}&current=temperature_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,uv_index_max,wind_speed_10m_max&wind_speed_unit=ms&timezone=auto&forecast_days=3`,
        { timeout: 8000 },
      );
      // Для однієї точки Open-Meteo віддає об'єкт, для кількох — масив
      const list = Array.isArray(res.data) ? res.data : [res.data];

      const getReasons = (tMax, tMin, wind, uv) => {
        const reasons = [];
        if (tMax > 30) reasons.push({ type: "heat", value: Math.round(tMax) });
        if (tMin < -30) reasons.push({ type: "frost", value: Math.round(tMin) });
        if (wind > 10) reasons.push({ type: "wind", value: Math.round(wind) });
        if (uv > 7) reasons.push({ type: "uv", value: Math.round(uv) });
        return reasons;
      };

      return points.map((_, idx) => {
        const { current, daily } = list[idx] || {};
        if (!current || !daily) return null;

        // Сьогодні: денні макс./мін. температури, вітер зараз, макс. УФ за день
        const todayReasons = getReasons(
          daily.temperature_2m_max?.[0] ?? current.temperature_2m ?? 0,
          daily.temperature_2m_min?.[0] ?? current.temperature_2m ?? 0,
          current.wind_speed_10m ?? 0,
          daily.uv_index_max?.[0] ?? 0,
        );
        if (todayReasons.length > 0) {
          return { level: "now", dayIndex: 0, reasons: todayReasons };
        }

        // Найближчі 2 дні після сьогодні
        for (let i = 1; i < (daily.time?.length ?? 0); i++) {
          const reasons = getReasons(
            daily.temperature_2m_max?.[i] ?? 0,
            daily.temperature_2m_min?.[i] ?? 0,
            daily.wind_speed_10m_max?.[i] ?? 0,
            daily.uv_index_max?.[i] ?? 0,
          );
          if (reasons.length > 0) return { level: "soon", dayIndex: i, reasons };
        }
        return null;
      });
    } catch (error) {
      console.error("Weather danger check error:", error);
      return points.map(() => null);
    }
  }, []);

  const getInitialLocation = useCallback(() => {
    // GPS-картку вимкнено в бета-функціях: ні геолокації, ні запиту погоди
    if (hideGpsCard) return;
    if (!isLocationEnabled) {
      fetchWeather(
        {
          fullName: "Київ",
          id: "main-card",
          isFallback: true,
        },
        true,
        50.45,
        30.52,
      );
      return;
    }

    if ("geolocation" in navigator) {
      const optionsHigh = { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 };
      const optionsLow = { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 };

      const fallbackToKyiv = (err) => {
        console.warn("Geolocation failed on mobile device:", err);
        fetchWeather(
          {
            fullName: "Київ",
            id: "main-card",
            isFallback: true,
          },
          true,
          50.45,
          30.52,
        );
      };

      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeather(
            { id: "main-card" },
            true,
            position.coords.latitude,
            position.coords.longitude,
          );
        },
        () => {
          // Спробувати низьку точність (мережі/IP), якщо GPS-супутники недоступні/заблоковані на мобільному
          navigator.geolocation.getCurrentPosition(
            (position) => {
              fetchWeather(
                { id: "main-card" },
                true,
                position.coords.latitude,
                position.coords.longitude,
              );
            },
            fallbackToKyiv,
            optionsLow
          );
        },
        optionsHigh
      );
    } else {
      fetchWeather(
        {
          fullName: "Київ",
          id: "main-card",
          isFallback: true,
        },
        true,
        50.45,
        30.52,
      );
    }
  }, [fetchWeather, isLocationEnabled, hideGpsCard]);

  const handleRefreshCard = useCallback(
    (card) => {
      card.isMain ? getInitialLocation() : fetchWeather(card, false);
    },
    [getInitialLocation, fetchWeather],
  );

  // ── Економне автооновлення (utils/weatherRefresh.js) ──
  // Легке оновлення: лише «зараз» — 1 «виклик» Open-Meteo замість 6,84 за повний прогноз.
  // Змішуємо з консенсусом моделей із кешу (без мережі), прогноз на години й дні не чіпаємо.
  const refreshCurrentLight = useCallback(
    async (card) => {
      const lat = Number(card?.lat);
      const lon = Number(card?.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        handleRefreshCard(card);
        return;
      }
      try {
        const serverSlug = findServerCity(lat, lon)?.slug;
        const [serverNow, consensus] = await Promise.all([
          serverSlug ? fetchServerNow(serverSlug) : null,
          readCachedConsensus(lat, lon),
        ]);
        // Серверне місто — «зараз» з нашого сервера; не вдалося — напряму (1 «виклик» відвідувача)
        const own =
          serverNow ||
          (await axios.get(buildLightCurrentUrl(lat, lon), { timeout: 10000 })).data?.current;
        if (!own) return;
        const { current, tempSpread } = blendCurrentWithConsensus(own, consensus);
        const now = Date.now();
        const decorate = (code, isDay) => ({
          iconPlaceholder: getWeatherIcon(code, isDay),
          iconSymbol: getWeatherIconSymbol(code, isDay),
        });
        setWeatherCards((prev) =>
          prev.map((c) =>
            c.id === card.id
              ? applyLightCurrent(c, current, {
                  now,
                  tempSpread: consensus ? tempSpread : undefined,
                  decorate,
                })
              : c,
          ),
        );
        notifyWeatherSummary(card.locationName || i18n.t("ui.App.vashaLokatsiia"), current);
      } catch (error) {
        console.warn("Легке оновлення погоди не вдалося:", error?.message);
      }
    },
    [handleRefreshCard],
  );

  // Картка, яку зараз видно в каруселі, і картка короткої погоди під пошуком
  const activeCardIdRef = useRef(null);
  const quickWeatherCardIdRef = useRef(null);
  // Коли востаннє смикали картку (id → мс): не частіше REFRESH_RETRY_MS, навіть після помилки
  const refreshAttemptRef = useRef(new Map());

  // Оновлює картку, лише якщо дані застаріли: повністю (раз на ~3 год, нова доба) або «зараз»
  const refreshIfStale = useCallback(
    (card) => {
      if (!card) return null;
      const now = Date.now();
      const kind = pickRefreshKind(card, now);
      if (!kind) return null;
      const key = String(card.id);
      if (now - (refreshAttemptRef.current.get(key) || 0) < REFRESH_RETRY_MS) return null;
      refreshAttemptRef.current.set(key, now);
      if (kind === "full") handleRefreshCard(card);
      else refreshCurrentLight(card);
      return kind;
    },
    [handleRefreshCard, refreshCurrentLight],
  );

  // Решта карток оновиться, коли до неї догортають (подія з каруселі)
  const getVisibleCards = useCallback(() => {
    const cards = weatherCardsRef.current;
    const ids = new Set(
      [activeCardIdRef.current, quickWeatherCardIdRef.current].filter((v) => v != null).map(String),
    );
    const visible = cards.filter((c) => ids.has(String(c.id)));
    return visible.length ? visible : cards.slice(0, 1);
  }, []);

  // Картки, які зараз не оновлювались повністю, все одно стережемо від небезпечної погоди —
  // одним запитом на всі: 2 змінні на 7 годин = 1 «виклик» на місто (як серверний sendAlerts).
  // Пристрій із push стереже сервер — тоді нічого не робимо.
  const checkHazardsCheaply = useCallback(async (cards) => {
    if (!isWeatherAlertsEnabled() || isPushSubscribed()) return;
    const list = cards.filter(
      (c) =>
        isCardWeatherAlertsOn(c.id) && Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lon)),
    );
    if (list.length === 0) return;
    try {
      const lats = list.map((c) => Number(c.lat).toFixed(2)).join(",");
      const lons = list.map((c) => Number(c.lon).toFixed(2)).join(",");
      const res = await axios.get(
        `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}` +
          "&hourly=weather_code,wind_gusts_10m&wind_speed_unit=ms&timezone=GMT&forecast_hours=7",
        { timeout: 10000 },
      );
      const data = Array.isArray(res.data) ? res.data : [res.data];
      list.forEach((c, i) => {
        if (!data[i]?.hourly) return;
        notifyWeatherHazardsLocal({
          cardId: c.id,
          placeName: c.locationName || i18n.t("ui.App.vashaLokatsiia"),
          hourly: data[i].hourly,
          utcOffsetSeconds: 0,
        }).catch(() => {});
      });
    } catch (error) {
      console.warn("Перевірка небезпечної погоди не вдалася:", error?.message);
    }
  }, []);

  // Щогодини й після повернення на вкладку: видимі картки — за потреби; решта — лише небезпека
  const runScheduledRefresh = useCallback(() => {
    const fullIds = new Set();
    getVisibleCards().forEach((card) => {
      if (refreshIfStale(card) === "full") fullIds.add(String(card.id));
    });
    checkHazardsCheaply(weatherCardsRef.current.filter((c) => !fullIds.has(String(c.id))));
  }, [getVisibleCards, refreshIfStale, checkHazardsCheaply]);

  // 1. Початкове завантаження локації
  useEffect(() => {
    // GPS-картку і так зараз запитуємо — перевірка «чи застаріло» не має дублювати запит
    refreshAttemptRef.current.set("main-card", Date.now());
    getInitialLocation();
  }, [getInitialLocation]);

  // 1.5. Аналіз пошукового запиту під капотом ("погода конотоп" -> індекс 0 + автоскрол)
  useEffect(() => {
    if (!isHydrated) return;
    const analysis = analyzeSearchQuery(
      window.location.search,
      window.location.hash,
      window.location.pathname,
    );
    if (analysis.isSearchEntry && analysis.cityName) {
      const city = analysis.cityData;

      // Динамічне оновлення заголовка та мета-опису. Для міст із бази — ті самі тексти,
      // що й у статичній сторінці /pohoda/<slug>/ чи /en/<slug>/ (getCitySeoLocalized),
      // щоб Google бачив один заголовок. Мова — з адреси (для ?q=… — українська, як було)
      const dbCity = findCityInDatabase(analysis.cityName);
      const pageLang = analysis.pageLang || "uk";
      const seo = dbCity
        ? getCitySeoLocalized(dbCity, pageLang, (key, vars) => i18n.t(`seo.cityPage.${key}`, vars))
        : null;
      document.title =
        seo?.title || i18n.t("ui.App.pohodaVMistiTochnyi", { cityName: analysis.cityName });
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute(
          "content",
          seo?.description ||
            i18n.t("ui.App.tochnyiProhnozPohodyV", { cityName: analysis.cityName })
        );
      }

      // Канонічне посилання та розширена мікророзмітка Schema.org для Google
      let canonical = document.querySelector('link[rel="canonical"]');
      if (canonical) {
        // Для міст із бази — статична сторінка /pohoda/<slug>/ (її і індексує Google)
        // Адреса пошуку однакова для всіх мов — не перекладається
        const seoSearchUrl = `https://stuxia.com/?q=погода+${encodeURIComponent(analysis.cityName.toLowerCase())}`;
        canonical.setAttribute(
          "href",
          dbCity ? `https://stuxia.com${getCityPagePath(dbCity, pageLang)}` : seoSearchUrl
        );
      }

      let jsonLd = document.getElementById("city-jsonld");
      if (!jsonLd) {
        jsonLd = document.createElement("script");
        jsonLd.id = "city-jsonld";
        jsonLd.type = "application/ld+json";
        document.head.appendChild(jsonLd);
      }
      jsonLd.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Place",
        "name": analysis.cityName,
        "description": seo?.heading || i18n.t("ui.App.tochnyiProhnozPohodyV2", { cityName: analysis.cityName }),
        "address": {
          "@type": "PostalAddress",
          "addressCountry": "UA",
          "addressLocality": analysis.cityName
        }
      });

      fetchWeather(
        city.lat !== null
          ? { id: city.id, fullName: city.fullName, lat: city.lat, lon: city.lon }
          : city.name,
        false,
        city.lat,
        city.lon,
        true // insertAtFirst = true (індекс 0, для першості)
      );

      // Карусель лишає активною стару (GPS) картку, тож після появи картки міста
      // переходимо на неї явно; чекаємо, поки вона з'явиться в стані
      let jumpTries = 0;
      const jumpTimer = setInterval(() => {
        jumpTries += 1;
        if (weatherCardsRef.current.some((c) => c.id === city.id)) {
          clearInterval(jumpTimer);
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent(WEATHER_CAROUSEL_JUMP_EVENT, { detail: { id: city.id } }));
          }, 150);
        } else if (jumpTries > 50) {
          clearInterval(jumpTimer);
        }
      }, 200);

      // Автоскрол до картки погоди
      setTimeout(() => {
        const weatherEl = document.getElementById("weather");
        if (weatherEl) {
          weatherEl.scrollIntoView({ behavior: "smooth" });
        }
      }, 700);
    }
  }, [isHydrated, fetchWeather]);

  // 2. Видима картка: під час запуску і щоразу, коли в каруселі гортнули на іншу.
  // Застарілі дані (нова доба, понад ~3 год, старий формат) — повне оновлення, понад годину —
  // лише «зараз». Невидимі картки не чіпаємо, доки до них не догортають.
  useEffect(() => {
    if (!isHydrated) return undefined;
    activeCardIdRef.current = getLastActiveWeatherCardId();
    getVisibleCards().forEach((card) => refreshIfStale(card));
    const handleActive = (e) => {
      activeCardIdRef.current = e.detail?.id ?? null;
      const card = weatherCardsRef.current.find(
        (c) => String(c.id) === String(activeCardIdRef.current),
      );
      if (card) refreshIfStale(card);
    };
    window.addEventListener(WEATHER_ACTIVE_CARD_EVENT, handleActive);
    return () => window.removeEventListener(WEATHER_ACTIVE_CARD_EVENT, handleActive);
  }, [isHydrated, getVisibleCards, refreshIfStale]);

  // 3. Автоматичне оновлення кожну годину (тільки якщо вкладка активна)
  useEffect(() => {
    if (!isHydrated) return;

    let prevRemaining = calculateSecondsUntilNextHour();
    const timerId = setInterval(() => {
      if (document.visibilityState === "visible") {
        const remaining = calculateSecondsUntilNextHour();
        // Якщо ми перетнули межу години (було мало секунд, а стало знову близько 3600)
        if (prevRemaining <= 5 && remaining > 3590) runScheduledRefresh();
        prevRemaining = remaining;
      }
    }, 1000);

    return () => clearInterval(timerId);
  }, [isHydrated, runScheduledRefresh, calculateSecondsUntilNextHour]);

  useEffect(() => {
    if (!isHydrated) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        appHiddenAtRef.current = Date.now();
        return;
      }

      const hiddenDuration = appHiddenAtRef.current
        ? Date.now() - appHiddenAtRef.current
        : 0;
      appHiddenAtRef.current = null;

      if (hiddenDuration < 5 * 60 * 1000) return;

      // Раніше тут повністю оновлювались УСІ картки (до 10 × 9,94 «виклику» за кожне повернення)
      runScheduledRefresh();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [isHydrated, runScheduledRefresh]);

  const handleDeleteCard = useCallback((id) => {
    setWeatherCards((prev) => prev.filter((card) => card.id !== id));
  }, []);
  // Міста з Hero додаються строго по черзі: перевірка ліміту й лічильник у Firestore
  // мають бачити результат попереднього додавання (швидкі кліки по кількох підказках)
  const addCityQueueRef = useRef(Promise.resolve());
  // Прогорнути сторінку до погоди й гортнути карусель на потрібну картку
  const scrollToWeatherCard = useCallback((id) => {
    document.getElementById("weather")?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.dispatchEvent(new CustomEvent(WEATHER_CAROUSEL_JUMP_EVENT, { detail: { id } }));
  }, []);
  // Картка, яка вже є для цього міста (для позначки в підказках пошуку)
  const findCardForCity = useCallback(
    (lat, lon) => findDuplicateCityCard(weatherCards, lat, lon),
    [weatherCards],
  );
  const handleAddCityFromHero = useCallback(
    (cityObj, notify = null) => {
      const task = addCityQueueRef.current.then(async () => {
        const customCardsCount = weatherCardsRef.current.filter(
          (card) => !card.isMain,
        ).length;
        if (customCardsCount >= maxCustomCardsFor(hideGpsCardRef.current)) {
          (notify || alert)(cardLimitMessage(hideGpsCardRef.current));
          return false;
        }
        const added = (await fetchWeather(cityObj, false, null, null, false, notify)) !== false;
        // Приємний момент: людина вже стежить за 3+ містами
        if (added && customCardsCount + 1 >= 3) notifySupportMoment("cards");
        // Людина сама додала картку — слушний момент запропонувати простий вигляд
        if (added) requestViewOffer();
        return added;
      });
      addCityQueueRef.current = task.catch(() => {});
      return task;
    },
    [fetchWeather, requestViewOffer],
  );

  // Панель прогнозу на карті: «є картка?», «створити», «відкрити». Карта не отримує самі картки,
  // тому спілкується подіями
  useEffect(() => {
    const find = (event) => {
      const { lat, lon } = event.detail;
      event.detail.id = findDuplicateCityCard(weatherCardsRef.current, lat, lon)?.id ?? null;
    };
    const open = (event) => scrollToWeatherCard(event.detail.id);
    const add = async (event) => {
      const { name, lat, lon, done } = event.detail;
      const added = await handleAddCityFromHero({ name, fullName: name, lat, lon }, (text) => toast.error(text)).catch(() => false);
      if (added === false) return done(null);
      // Стан карток оновлюється не миттєво — трохи чекаємо на нову
      let tries = 0;
      const timer = setInterval(() => {
        const created = findDuplicateCityCard(weatherCardsRef.current, lat, lon);
        tries += 1;
        if (!created && tries < 40) return;
        clearInterval(timer);
        done(created?.id ?? null);
      }, 150);
      return undefined;
    };
    window.addEventListener(CARD_FIND_EVENT, find);
    window.addEventListener(CARD_OPEN_EVENT, open);
    window.addEventListener(CARD_ADD_EVENT, add);
    return () => {
      window.removeEventListener(CARD_FIND_EVENT, find);
      window.removeEventListener(CARD_OPEN_EVENT, open);
      window.removeEventListener(CARD_ADD_EVENT, add);
    };
  }, [handleAddCityFromHero, scrollToWeatherCard]);

  const handleRenameCard = useCallback((id, newName) => {
    setWeatherCards((prev) =>
      prev.map((card) =>
        card.id === id ? { ...card, locationName: newName } : card,
      ),
    );
  }, []);

  // Бета «Перетягування карток»: новий порядок id зі списку над картками
  const reorderWeatherCards = useCallback((orderedIds) => {
    setWeatherCards((prev) => {
      const byId = new Map(prev.map((card) => [card.id, card]));
      const ordered = orderedIds.map((id) => byId.get(id)).filter(Boolean);
      // Картки, що з'явились під час перетягування, не губимо — ставимо в кінець
      const rest = prev.filter((card) => !orderedIds.includes(card.id));
      return [...ordered, ...rest];
    });
  }, []);

  // Бета «Вимкнути GPS-картку». Повертаючи її, перевіряємо ліміт власних карток
  const handleToggleHideGpsCard = useCallback((nextHidden) => {
    if (nextHidden) {
      setBetaOn("hideGpsCard", true);
      return;
    }
    const customCards = weatherCardsRef.current.filter((card) => !card.isMain);
    const removeCount = customCards.length - MAX_CUSTOM_WEATHER_CARDS;
    if (removeCount > 0) {
      setGpsReturnRequest({ cards: customCards, removeCount });
      return;
    }
    setBetaOn("hideGpsCard", false);
  }, []);

  const confirmGpsCardReturn = useCallback((idsToRemove) => {
    setWeatherCards((prev) => prev.filter((card) => !idsToRemove.includes(card.id)));
    setBetaOn("hideGpsCard", false);
    setGpsReturnRequest(null);
    toast.success(i18n.t("ui.App.gpsKartkuPovernuto"), { id: "gps-card-return" });
  }, []);

  const cancelGpsCardReturn = useCallback(() => setGpsReturnRequest(null), []);

  useEffect(() => {
    syncClock();
  }, []);
  const handleLogout = () => {
    loadFirebase()
      .then(({ signOut, auth }) => signOut(auth))
      .catch((err) => console.warn("Firebase signOut:", err));
    setUser(null);
    setCurrentAvatar(userDefault);
    localforage.removeItem("currentAvatar");
    setIsSettingsModalOpen(false);
  };

  const toggleTheme = useCallback(() => {
    setIsDarkMode((prevMode) => {
      const nextMode = !prevMode;
      // При зміні глобальної теми скидаємо індивідуальні налаштування секцій,
      // щоб вони всі перейшли в новий глобальний режим
      setSectionThemes({});
      return nextMode;
    });
  }, []);

  const toggleSectionTheme = useCallback((key) => {
    setSectionThemes((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }, []);

  const resetSectionThemes = useCallback(() => {
    setSectionThemes({});
  }, []);

  const toggleSectionVisibility = useCallback((key) => {
    setHiddenSections((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      if (DEFAULT_SITE_SECTIONS.length - prev.length <= 2) return prev; // Мінімум 2 видимі
      return [...prev, key];
    });
  }, []);
  // Годинник оновлює себе сам, щоб не перерендерювати весь App щосекунди
  const heroDateString = <HeroClock user={user} timeZone={selectedTimezone} />;

  const moveSiteSection = (idx, dir) => {
    setSiteSections((prev) => {
      const arr = [...prev];
      const newIdx = idx + dir;
      if (newIdx < 0 || newIdx >= arr.length) return arr;
      [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
      return arr;
    });
  };

  // Плашка «Доміно й Кейт», поки вантажиться файл модалки: показуємо, лише коли модалка справді відкрита
  const isAnyModalOpen =
    isModalOpen ||
    isSettingsModalOpen ||
    isOtherOptionsOpen ||
    isVipModalOpen ||
    isShopOpen ||
    informerTab !== null ||
    isAchivmentsOpen ||
    isUserSearchOpen ||
    isFirstTimeHelpOpen ||
    isInfoOpen ||
    isAuthorsDirectoryOpen;
  // «Закрити» на плашці — людина не хоче чекати: закриваємо все, що вантажилось
  const closeAllModals = useCallback(() => {
    setIsModalOpen(false);
    setIsSettingsModalOpen(false);
    setIsOtherOptionsOpen(false);
    setSettingsInitialTab(null);
    setIsVipModalOpen(false);
    setIsShopOpen(false);
    setInformerTab(null);
    setIsAchivmentsOpen(false);
    setIsUserSearchOpen(false);
    setIsFirstTimeHelpOpen(false);
    setIsInfoOpen(false);
    setIsAuthorsDirectoryOpen(false);
  }, []);

  // Консоль команд у шапці (/open, /soundtrack, /create weather…) бере дії звідси.
  // Оновлюємо після кожного рендеру — замикання завжди бачать свіжий стан.
  useEffect(() => {
    setCommandHost({
      openModal: (name, { tab } = {}) => {
        switch (name) {
          case "settings":
            setSettingsInitialTab(tab || null);
            setIsSettingsModalOpen(true);
            return true;
          case "shop":
            setIsShopOpen(true);
            return true;
          case "informer":
            setInformerTab(tab === "react" ? "react" : "script");
            return true;
          case "help":
            setIsUserSearchOpen(true);
            return true;
          case "authors":
            setIsAuthorsDirectoryOpen(true);
            return true;
          case "account":
            if (user) {
              setSettingsInitialTab("security");
              setIsSettingsModalOpen(true);
            } else {
              setIsModalOpen(true);
            }
            return true;
          case "ai":
          case "language":
            window.dispatchEvent(new CustomEvent(OPEN_HERO_MODAL_EVENT, { detail: { name } }));
            return true;
          default:
            return false;
        }
      },
      closeModals: closeAllModals,
      getSoundtrack: () => ({ enabled: bgMusicEnabled, volume: bgMusicVolume }),
      setSoundtrack: (enabled) => {
        setHasInteracted(true);
        setBgMusicEnabled(enabled);
      },
      setSoundtrackVolume: setBgMusicVolume,
      getCards: () => weatherCardsRef.current,
      // Причина відмови — у консоль, а не системним alert
      addCity: async (name) => {
        let message = "";
        const added = await handleAddCityFromHero(name, (text) => {
          message = text;
        });
        return { added: !!added, message };
      },
      deleteCard: handleDeleteCard,
      isDarkMode: () => isDarkMode,
      setDarkMode: (dark) => {
        if (dark !== isDarkMode) toggleTheme();
      },
      scrollTo: (target) => {
        if (target === "top") window.scrollTo({ top: 0, behavior: "smooth" });
        else document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
    });
  });

  const quickWeatherChosenId = usePrefValue(QUICK_WEATHER_CITY_KEY, "");
  // Вибране вручну місто (якщо його картку не видалили), інакше — автоматичний вибір
  const quickWeatherCard = useMemo(
    () =>
      weatherCards.find((card) => card.current && String(card.id) === quickWeatherChosenId) ||
      pickQuickWeatherCard(weatherCards),
    [weatherCards, quickWeatherChosenId],
  );
  const quickWeatherCities = useMemo(
    () =>
      weatherCards
        .filter((card) => card.current)
        .map((card) => ({
          id: String(card.id),
          label:
            card.isMain && !card.isFallbackLocation
              ? `${card.locationName || i18n.t("ui.App.vashaLokatsiia")} (GPS)`
              : card.isMain
                ? i18n.t("ui.App.bezGps", { v0: card.locationName || "Київ" })
                : card.locationName || i18n.t("ui.App.misto"),
        })),
    [weatherCards],
  );
  // null — повернутись до автоматичного вибору (GPS → останнє додане → Київ)
  const handleSelectQuickWeatherCity = useCallback((id) => {
    if (id) setPref(QUICK_WEATHER_CITY_KEY, String(id));
    else removePref(QUICK_WEATHER_CITY_KEY);
  }, []);
  const quickWeatherCardId = quickWeatherCard?.id;
  // Коротку погоду під пошуком видно завжди — її картку теж тримаємо свіжою
  useEffect(() => {
    quickWeatherCardIdRef.current = quickWeatherCardId ?? null;
    if (!isHydrated || quickWeatherCardId == null) return;
    refreshIfStale(weatherCardsRef.current.find((c) => c.id === quickWeatherCardId));
  }, [quickWeatherCardId, isHydrated, refreshIfStale]);
  const handleOpenQuickWeather = useCallback(() => {
    document.getElementById("weather")?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (quickWeatherCardId != null) {
      window.dispatchEvent(
        new CustomEvent(WEATHER_CAROUSEL_JUMP_EVENT, { detail: { id: quickWeatherCardId } }),
      );
    }
  }, [quickWeatherCardId]);
  // «Спробувати ще» на короткій погоді: заново запитуємо GPS-картку (якщо її ще немає) і всі наявні
  const handleRetryQuickWeather = useCallback(() => {
    const cards = weatherCardsRef.current || [];
    if (!cards.some((card) => card.isMain)) getInitialLocation();
    cards.forEach((card) => handleRefreshCard(card));
  }, [getInitialLocation, handleRefreshCard]);

  // Перша видима секція під Hero (зазвичай погода) — без верхнього відступу, впритул до кнопок новин
  const firstVisibleSectionKey = siteSections.find(
    (section) => section.key !== "hero" && !hiddenSections.includes(section.key),
  )?.key;

  const LandingPage = (
    <>
      <div id="hero">
        <Hero
          quickWeatherCard={quickWeatherCard}
          quickWeatherCities={quickWeatherCities}
          onSelectQuickWeatherCity={handleSelectQuickWeatherCity}
          hideQuickWeather={hideGpsCard && weatherCards.length === 0}
          onOpenQuickWeather={handleOpenQuickWeather}
          onRetryQuickWeather={handleRetryQuickWeather}
          heroDateString={heroDateString}
          onAddCity={handleAddCityFromHero}
          findCardForCity={findCardForCity}
          onOpenCard={scrollToWeatherCard}
          cardLimits={{
            custom: weatherCards.filter((c) => !c.isMain).length,
            maxCustom: maxCustomCards,
            // Денний ліміт рахується лише для акаунта
            daily: user ? dailyCardAdditions : null,
            maxDaily: MAX_DAILY_CARD_ADDITIONS,
          }}
          startAnimation
          bgReady={isHeroBgHydrated}
          user={user}
          isDarkMode={isDarkMode}
          checkWeatherDanger={checkWeatherDanger}
          heroBg={heroBg}
          setHeroBg={setHeroBg}
          heroBg2={heroBg2}
          setHeroBg2={setHeroBg2}
          heroBg3={heroBg3}
          setHeroBg3={setHeroBg3} 
          customHeroBgs={customHeroBgs}
          setCustomHeroBgs={setCustomHeroBgs}
          heroBgMode={heroBgMode}
          setHeroBgMode={setHeroBgMode}
          bgRatings={bgRatings}
          setBgRatings={setBgRatings}
          slideshowInterval={slideshowInterval}
          setSlideshowInterval={setSlideshowInterval}
          filterCategory={heroBgFilterCategory}
          setFilterCategory={setHeroBgFilterCategory}
          heroBgBlur={heroBgBlur}
          setHeroBgBlur={setHeroBgBlur}
          heroBgPixelation={heroBgPixelation}
          setHeroBgPixelation={setHeroBgPixelation}
          heroBgFocal1={heroBgFocal1}
          setHeroBgFocal1={setHeroBgFocal1}
          heroBgFocal2={heroBgFocal2}
          setHeroBgFocal2={setHeroBgFocal2}
          heroBgFocal3={heroBgFocal3}
          setHeroBgFocal3={setHeroBgFocal3}
          selectedTimezone={selectedTimezone}
          setSelectedTimezone={setSelectedTimezone}
          customHolidayName={customHolidayName}
          isStickyBgMode={isStickyBgMode}
          setCustomHolidayName={setCustomHolidayName}
        />
      </div>
      <div className="container">
        {siteSections.map(
          (section) =>
            section.key !== "hero" && (
              <StyledSectionContainer
                $isDarkMode={sectionThemes[section.key] ?? isDarkMode}
                $isStickyBgMode={isStickyBgMode}
                $isHidden={hiddenSections.includes(section.key)}
                $isFirst={section.key === firstVisibleSectionKey}
                key={section.key}
              >
                <SectionContent
                  section={section}
                  weatherCards={weatherCards}
                  cardsHydrated={isHydrated}
                  isDarkMode={sectionThemes[section.key] ?? isDarkMode}
                  isLocationEnabled={isLocationEnabled}
                  handleRefreshCard={handleRefreshCard}
                  handleDeleteCard={handleDeleteCard}
                  handleRenameCard={handleRenameCard}
                  setIsLocationEnabled={setIsLocationEnabled}
                  user={user}
                  customHolidayName={customHolidayName}
                  isStickyBgMode={isStickyBgMode}
                  weatherCardLayout={weatherCardLayout}
                  heroDateString={heroDateString}
                  hideGpsCard={hideGpsCard}
                  onReorderCards={isDragCardsBeta ? reorderWeatherCards : undefined}
                  onSwapCards={reorderWeatherCards}
                  onRetryWeather={handleRetryQuickWeather}
                />
              </StyledSectionContainer>
            ),
        )}
      </div>
    </>
  );

  return (
    <DecoratorProvider isDarkMode={isDarkMode}>
      <SiteContextMenu isDarkMode={isDarkMode} onToggleTheme={toggleTheme}>
      <DominoTutorial user={user} />
      <SingleDeviceGuard signedIn={Boolean(user)} />
      <WeatherViewOffer open={isViewOfferOpen} onClose={() => setIsViewOfferOpen(false)} />
      <GlobalFilterLock $locked={isFsActive && lockFiltersInFs} />
      <ThemeWrapper $isDarkMode={isDarkMode} $isStickyBgMode={isStickyBgMode}>
        <div className="App">
          <audio ref={bgAudioRef} onEnded={handleBgMusicEnded} preload="auto" />
          <audio
            ref={bgAudioRef2}
            onEnded={handleBgMusicEnded}
            preload="auto"
          />
          {isHydrated && <MapScrollButton />}
          <div className="container">
            <Header
              sfxVolume={sfxVolume}
              onOpenRegister={() => setIsModalOpen(true)}
              onOpenSettings={() => setIsSettingsModalOpen(true)}
              onOpenVip={() => setIsVipModalOpen(true)}
              onOpenShop={() => setIsShopOpen(true)}
              onOpenAchievements={() => setIsAchivmentsOpen(true)}
              onOpenHelp={() => setIsUserSearchOpen(true)}
              onOpenInfo={() => setIsInfoOpen(true)}
              onOpenAuthorsDirectory={() => setIsAuthorsDirectoryOpen(true)}
              onOpenOtherOptions={() => setIsSettingsModalOpen(true)}
              onCloseInfo={() => setIsInfoOpen(false)}
              isInfoOpen={isInfoOpen}
              user={user}
              isDarkMode={isDarkMode}
              toggleTheme={toggleTheme}
              currentAvatar={currentAvatar}
              onLogout={handleLogout}
              loadingStrategy={loadingStrategy}
              onSetLoadingStrategy={setLoadingStrategy}
              setIsFsActive={setIsFsActive}
              isStickyBgMode={isStickyBgMode}
              setIsStickyBgMode={setIsStickyBgMode}
            />
          </div>
          <main>
            <Suspense fallback={null}>
              {LandingPage}
            </Suspense>
          </main>
          {isHydrated && (
            <Suspense fallback={null}>
              <PixelFestiveFooter />
              <SiteFooter
                isDarkMode={isDarkMode}
                onOpenAgreement={() => {
                  setHelpQuestion(AGREEMENT_QUESTION);
                  setIsUserSearchOpen(true);
                }}
                onOpenHelp={() => setIsUserSearchOpen(true)}
                phrase={
                  loadingPhraseText && (
                    <LoadingPhraseWrapper
                      $isNew={phraseData.isNew}
                      data-new-label={i18n.t("newsWeather.News.nove")}
                    >
                      {loadingPhraseText}
                      {phraseParticles.map((p) => (
                        <ParticleSymbol
                          key={p.id}
                          $x={p.x}
                          $y={p.y}
                          $delay={p.delay}
                          $isNew={phraseData.isNew}
                        >
                          ✧
                        </ParticleSymbol>
                      ))}
                    </LoadingPhraseWrapper>
                  )
                }
              />
            </Suspense>
          )}
          <ModalSuspense active={isAnyModalOpen} onCancel={closeAllModals}>
            {isModalOpen && (
              <Modal
                onClose={() => setIsModalOpen(false)}
                onRegister={(data) => {
                  setUser(data);
                  setIsModalOpen(false);
                }}
                isDarkMode={isDarkMode}
              />
            )}
            {(isSettingsModalOpen || isOtherOptionsOpen) && (
              <UserSettingsModal
                initialTab={settingsInitialTab}
                onClose={() => {
                  setIsSettingsModalOpen(false);
                  setIsOtherOptionsOpen(false);
                  setSettingsInitialTab(null);
                }}
                user={user}
                onUpdate={setUser}
                onLogout={handleLogout}
                weatherCardLayout={weatherCardLayout}
                onUpdateLayout={setWeatherCardLayout}
                isDarkMode={isDarkMode}
                bgMusicEnabled={bgMusicEnabled}
                setBgMusicEnabled={setBgMusicEnabled}
                autoMuteBgMusic={autoMuteBgMusic}
                setAutoMuteBgMusic={setAutoMuteBgMusic}
                bgMusicSource={bgMusicSource}
                setBgMusicSource={setBgMusicSource}
                customBgTracks={customBgTracks}
                setCustomBgTracks={setCustomBgTracks}
                bgMusicVolume={bgMusicVolume}
                setBgMusicVolume={setBgMusicVolume}
                bgMusicSpeed={bgMusicSpeed}
                setBgMusicSpeed={setBgMusicSpeed}
                bgMusicMode={bgMusicMode}
                setBgMusicMode={setBgMusicMode}
                bgMusicShuffle={bgMusicShuffle}
                setBgMusicShuffle={setBgMusicShuffle}
                libraryBgSettings={libraryBgSettings}
                setLibraryBgSettings={setLibraryBgSettings}
                activeBgTrackId={activeBgTrackId}
                setActiveBgTrackId={setActiveBgTrackId}
                onResetBgPosition={handleResetBgPosition}
                onSkipBgTrack={skipToNextBgTrack}
                sfxVolume={sfxVolume}
                setSfxVolume={setSfxVolume}
                bgAudioRef={bgAudioRef}
                bgAudioRef2={bgAudioRef2}
                onToggleTheme={toggleTheme}
                siteSections={siteSections}
                moveSiteSection={moveSiteSection}
                resetSiteSections={() =>
                  setSiteSections([...DEFAULT_SITE_SECTIONS])
                }
                sectionThemes={sectionThemes}
                hiddenSections={hiddenSections}
                onToggleSectionVisibility={toggleSectionVisibility}
                onToggleSectionTheme={toggleSectionTheme}
                onResetSectionThemes={resetSectionThemes}
                loadingStrategy={loadingStrategy}
                onSetLoadingStrategy={setLoadingStrategy}
                isStickyBgMode={isStickyBgMode}
                onToggleStickyBg={() => setIsStickyBgMode(!isStickyBgMode)}
                onToggleHideGpsCard={handleToggleHideGpsCard}
              />
            )}
            {gpsReturnRequest && (
              <GpsCardReturnDialog
                cards={gpsReturnRequest.cards}
                removeCount={gpsReturnRequest.removeCount}
                maxWithGps={MAX_CUSTOM_WEATHER_CARDS}
                onConfirm={confirmGpsCardReturn}
                onCancel={cancelGpsCardReturn}
              />
            )}
            {isVipModalOpen && (
              <VipModal onClose={() => setIsVipModalOpen(false)} />
            )}
            {isShopOpen && (
              <ShopModal onClose={() => setIsShopOpen(false)} hasVip={!!user} user={user} onUserUpdate={setUser} />
            )}
            {isAchivmentsOpen && (
              <AchivmentsModal
                onClose={() => setIsAchivmentsOpen(false)}
                isDarkMode={isDarkMode}
              />
            )}
            {isUserSearchOpen && (
              <TermsModal
                isDarkMode={isDarkMode}
                isOpen={isUserSearchOpen}
                initialFaqQuestion={helpQuestion}
                onClose={() => {
                  setIsUserSearchOpen(false);
                  setHelpQuestion(null);
                }}
              />
            )}
            {isFirstTimeHelpOpen && (
              <TermsModal
                isOpen={isFirstTimeHelpOpen}
                onClose={() => setIsFirstTimeHelpOpen(false)}
              />
            )}
            {isInfoOpen && <TermsModal onClose={() => setIsInfoOpen(false)} />}
            {isHolidayPickerOpen && (
              <HolidayPickerModal isDarkMode={isDarkMode} onClose={() => setIsHolidayPickerOpen(false)} />
            )}
            {informerTab !== null && (
              <InformerModal tab={informerTab} onTabChange={setInformerTab} onClose={() => setInformerTab(null)} />
            )}
            {authorsDirectoryMounted && (
              <AuthorsDirectoryModal
                isOpen={isAuthorsDirectoryOpen}
                onClose={() => setIsAuthorsDirectoryOpen(false)}
                isDarkMode={isDarkMode}
              />
            )}

          </ModalSuspense>
          <DecoratorOverlay isStickyBgMode={isStickyBgMode} />
          <SupportBanner
            isDarkMode={isDarkMode}
            user={user}
            onOpenDetails={() => setIsShopOpen(true)}
          />
        </div>
      </ThemeWrapper>
      </SiteContextMenu>
    </DecoratorProvider>
  );
};
import DominoTutorial from "./components/DominoTutorial/DominoTutorial";
import SingleDeviceGuard from "./components/SingleDeviceGuard";
import { TutorialProvider } from "./components/DominoTutorial/TutorialContext.jsx";

// Програвач .turkey: десктопна Стихія, відкрита подвійним кліком по файлу, або адреса #turkey-player
const TurkeyPlayer = lazy(() => import("./components/TurkeyPlayer/TurkeyPlayer.jsx"));
const tauriInvoke = typeof window !== "undefined" ? window.__TAURI__?.core?.invoke : undefined;

export default function AppWrapper() {
  // «Вимкнути анімації та розмиття» з налаштувань (або авто на слабких пристроях):
  // CSS гасить animationsPref.css, framer-motion — MotionConfig
  const animationsDisabled = useAnimationsDisabled();
  const [turkeyPlayer, setTurkeyPlayer] = useState(() =>
    typeof window !== "undefined" && window.location.hash === "#turkey-player" ? { file: null } : null,
  );
  const [checkingLaunchFile, setCheckingLaunchFile] = useState(!!tauriInvoke);
  // Кнопка «Програвач .turkey» у налаштуваннях просто ставить #turkey-player
  useEffect(() => {
    const onHash = () => {
      if (window.location.hash === "#turkey-player") setTurkeyPlayer((p) => p || { file: null });
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    if (!tauriInvoke) return;
    (async () => {
      try {
        const name = await tauriInvoke("opened_turkey_name");
        if (name) {
          const buf = await tauriInvoke("opened_turkey_bytes");
          setTurkeyPlayer({ file: { name, bytes: new Uint8Array(buf) } });
        }
      } catch {
        // старіша збірка без цих команд — просто відкриваємо Стихію
      } finally {
        setCheckingLaunchFile(false);
      }
    })();
  }, []);

  if (checkingLaunchFile) return null;
  if (turkeyPlayer) {
    const openStuxia = () => {
      if (window.location.hash === "#turkey-player") {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      setTurkeyPlayer(null);
    };
    return (
      <Suspense fallback={null}>
        <TurkeyPlayer initialFile={turkeyPlayer.file} onOpenStuxia={openStuxia} />
      </Suspense>
    );
  }
  return (
    <MotionConfig reducedMotion={animationsDisabled ? "always" : "user"}>
      <TutorialProvider>
        <App />
      </TutorialProvider>
    </MotionConfig>
  );
}
