import { useState, useEffect, useCallback, useRef, useMemo, Suspense } from "react";
import { useHour12 } from "../../utils/timeFormat.js";
import { useHolidayPrefs } from "../../utils/holidayPrefs.js";
import { useSelector, useDispatch } from "react-redux";
import "./weatherCells.css";
import localforage from "localforage";
import { BiSlider } from "react-icons/bi";
import {
  useBeta, usePrefValue, CITY_SIDEBAR_HIDDEN_KEY, CAROUSEL_ARROWS_HIDDEN_KEY,
  CAROUSEL_NUMBERS_HIDDEN_KEY,
} from "../../utils/betaFeatures";
import SimpleNowView from "./SimpleNowView.jsx";
import { WEATHER_VIEW_KEY } from "../../utils/betaFeatures";
import { useAnimationsDisabled } from "../../utils/animationsPref";
import { getHourlyForecastDetailGroups } from "../../utils/hourlyForecast";
import { localNowKey } from "../../utils/dailyTips";
import { DEFAULT_CARD_BG, CARD_BG_CHANGE_EVENT, CARD_ACTION_EVENT } from "./weatherShared";
import { claimCardBg } from "./cardBgUnique";
import { syncAndroidWidget } from "../../utils/androidWidget";
import { syncWindowsWidget } from "../DesktopWidget/miniWeather";
import { DEFAULT_UNITS, makeFormatters } from "../../utils/units.js";
import { CONSENSUS_MODEL_LABELS } from "../../utils/weatherConsensus";
import { useTutorial } from "../DominoTutorial/TutorialContext.jsx";
import { BsThermometerSun } from "react-icons/bs"; //Холодна температура / Ніч / Астрономія
import {
  getTwilightData, getMoonDetails, getDayLengthDiff, getPolarInfo,
} from "../../utils/astro";

import i18n from "../../i18n/i18n.js";
import { useActiveSkin } from "../../skins/skinStore.js";
import { useShortPlaceNames } from "../../utils/placeName.js";
import { useIsAiAttached } from "../AiShared/aiAttachments.js";
import { SmartForecastTab, AstroCalendar } from "./card/lazyCardParts.js";
import { CustomTimersDisplay } from "./card/CustomTimersDisplay.jsx";
import {
  WeatherCard, DesktopLayoutWrapper, MainBannerArea, TabContentArea, CurrentWeatherBanner,
} from "./card/styles/cardLayoutStyles.js";
import { CurrentWeatherBanne } from "./card/styles/tileStyles.js";
import { ViewToggleGroup, ViewToggleButton } from "./card/styles/chartButtonStyles.js";
import {
  BlockStatGrid, BlockStatTile, BlockStatLabel, BlockStatValue,
} from "./card/styles/forecastBlockStyles.js";
import {
  CHART_TIPS_OFF_KEY, TEMP_SCALE_OFF_KEY, RIGHT_SCALE_OFF_KEY,
} from "./card/charts/chartSetup.js";
import { useSpokenForecast } from "./card/hooks/useSpokenForecast.js";
import { useCardViewModes } from "./card/hooks/useCardViewModes.js";
import { useForecastDays } from "./card/hooks/useForecastDays.js";
import { buildSmartTileSteps } from "./card/smartTileSteps.js";
import { useDailyBlocksPaging } from "./card/hooks/useDailyBlocksPaging.js";
import { useNowTiles } from "./card/hooks/useNowTiles.jsx";
import { useCardUnitsSync } from "./card/hooks/useCardUnitsSync.js";
import { useCardAlerts } from "./card/hooks/useCardAlerts.js";
import { useChartPanels } from "./card/hooks/useChartPanels.js";
import { useRightAxis } from "./card/hooks/useRightAxis.jsx";
import { createChartStyleActions } from "./card/charts/chartStyleActions.js";
import { useChartFullscreen } from "./card/hooks/useChartFullscreen.js";
import { useSavedCardSettings } from "./card/hooks/useSavedCardSettings.js";
import { useHourlyBlocksPaging } from "./card/hooks/useHourlyBlocksPaging.js";
import { buildHourlyChart } from "./card/charts/buildHourlyChart.js";
import { createDayMarks } from "./card/dayMarks.js";
import { buildDailyChart } from "./card/charts/buildDailyChart.js";
import { buildChartOptions } from "./card/charts/buildChartOptions.js";
import { buildArchiveChart } from "./card/charts/buildArchiveChart.jsx";
import { createChartControls } from "./card/charts/chartControls.jsx";
import ArchiveChart from "./card/charts/ArchiveChart.jsx";
import { useTabAutoplay } from "./card/hooks/useTabAutoplay.js";
import HourlyBlocks from "./card/tabs/HourlyBlocks.jsx";
import { createRowFormat } from "./card/rowFormat.js";
import HourlyRows from "./card/tabs/HourlyRows.jsx";
import DailyRows from "./card/tabs/DailyRows.jsx";
import { createBlockPagers } from "./card/tabs/blockPagers.jsx";
import DailyBlocks from "./card/tabs/DailyBlocks.jsx";
import { createDayBadge } from "./card/tabs/dayBadge.jsx";
import DailyTable from "./card/tabs/DailyTable.jsx";
import WeatherCardHeader from "./card/WeatherCardHeader.jsx";
import MobileTabs from "./card/MobileTabs.jsx";
import NowTab from "./card/tabs/NowTab.jsx";
import HourlyTab from "./card/tabs/HourlyTab.jsx";
import DailyTab from "./card/tabs/DailyTab.jsx";
import ArchiveTab from "./card/tabs/ArchiveTab.jsx";
import SideCards from "./card/SideCards.jsx";
import WeatherCardModals from "./card/WeatherCardModals.jsx";

// AihelpTitle, DEFAULT_CARD_BG, CARD_BG_CHANGE_EVENT — у weatherShared.js (App бере їх
// без завантаження всієї картки); тут лише реекспорт для сумісності
export { AihelpTitle, DEFAULT_CARD_BG, CARD_BG_CHANGE_EVENT } from "./weatherShared";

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
  // Підписи осей малює canvas, тож стилі теми їх не дістають: на світлому папері білі були б невидимі
  const axisTextColor = useActiveSkin() && !isDarkMode ? "#33281c" : "#fff";
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState(card.locationName);
  const shortNames = useShortPlaceNames();
  const hour12 = useHour12();

  // Бета «Озвучення прогнозу»
  const isVoiceBeta = useBeta("voiceForecast");
  const { isSpeaking, handleSpeakForecast } = useSpokenForecast({ card });

  const viewModes = useCardViewModes({ card });
  const {
    selectedDay, setSelectedDay, selectedHourlyDay, hourlyViewMode, dailyViewMode, setDailyViewMode,
    rowsPickerOpen, setRowsPickerOpen, headerCollapsed, toggleHeaderCollapsed, archiveViewMode,
    setArchiveViewMode, isNarrowScreen,
  } = viewModes;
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

  const {
    forecastTimeString, showPastDay, setShowPastDay, todayIso, isPastDay, showExtended, dailyList,
    hasPastDay,
  } = useForecastDays({
    currentTimeString, card, units,
  });

  const { smartTileSteps } = buildSmartTileSteps({ card, todayIso, fmt });

  const dailyPaging = useDailyBlocksPaging({ isNarrowScreen, dailyList, showPastDay });
  const { dailyBlocksPaging, blocksGap } = dailyPaging;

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
  const nowTiles = useNowTiles({ card, isDarkMode });
  const { shownNowTilesCount } = nowTiles;
  const [isBgModalOpen, setIsBgModalOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isDropdownClosing, setIsDropdownClosing] = useState(false);
  const isAiAttached = useIsAiAttached(`weather-${card.id}`);

  const { changeUnits, toggleUnitsGlobal } = useCardUnitsSync({
    card, setUnitsGlobal, setUnits, unitsGlobal, units,
  });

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
  const { cardAlertsOn, toggleCardAlerts, morningPrefs, isMorningCard } = useCardAlerts({ card, index });
  const [activeTab, setActiveTab] = useState("current");
  const animationsDisabled = useAnimationsDisabled();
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
  const chartPanels = useChartPanels({ card, activeTab, archiveViewMode });
  const {
    hourlyChartPanelRef, dailyChartRef, fullscreenChart, isCapturing, dailyRightOn, lineStyles,
    setStyleModalChart, showDailyTrend, archiveState,
  } = chartPanels;
  const tempSuffix = unit === "F" ? "°F" : unit === "K" ? "K" : "°C";
  const toDisplayTemp = (c) => {
    if (!Number.isFinite(c)) return c;
    if (unit === "F") return Math.round(((c * 9) / 5 + 32) * 10) / 10;
    if (unit === "K") return Math.round((c + 273.15) * 10) / 10;
    return c;
  };
  const rightAxis = useRightAxis({
    fmt, units, toDisplayTemp, isCapturing, isDarkMode, tempSuffix, tempScaleOff, rightScaleOff,
  });
  const { rightMetric, rightMeta, renderColorScales } = rightAxis;

  const chartStyleActions = createChartStyleActions({ chartPanels, card });
  const { hourlyOpacity, dailyOpacity, archiveOpacity } = chartStyleActions;

  // Картка рендериться щосекунди (годинник), а дні змінюються лише з даними, мовою чи опівночі пристрою
  const deviceDay = new Date().toDateString();
  const hourlyDayGroups = useMemo(
    () => getHourlyForecastDetailGroups(card.hourly || []),
    [card.hourly, i18n.language, deviceDay],
  );
  const visibleHourly = hourlyDayGroups[selectedHourlyDay]?.items || [];
  const hourlyChartWidth = Math.max(873, (visibleHourly?.length || 24) * 35);

  const chartFullscreen = useChartFullscreen({
    viewModes, chartPanels, isDarkMode, hourlyChartWidth, card,
  });
  const { autoFullscreenChart, toggleChartFullscreen, pickChartsMode, downloadChartScreenshot } = chartFullscreen;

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

  useSavedCardSettings({ chartPanels, card, setUseGlobalLayout, setLocalLayout, setBgMode });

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

  const handleRenameSubmit = () => {
    if (newName.trim()) {
      handleRenameCard(card.id, newName);
      setIsEditing(false);
    }
  };
  const groupIso = (group) => String(group?.items?.[0]?.fullTime || "").slice(0, 10);
  const hourlyDayIso = groupIso(hourlyDayGroups[selectedHourlyDay]);

  const hourlyPaging = useHourlyBlocksPaging({
    isNarrowScreen, visibleHourly, selectedHourlyDay, blocksGap,
  });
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
  // Денний графік: ~56 px на день, як було для 16 днів (900 px). З днями 17–28 він ширшає
  // і гортається, а не стискає іконки й підписи один на одного
  const dailyChartWidth = Math.max(900, (dailyList?.length || 16) * 56);
  const { hourlyChartData } = buildHourlyChart({
    rightAxis, visibleHourly, tempSuffix, hourlyOpacity, unit, lineStyles, fmt, hour12,
    toDisplayTemp,
  });

  const dayMarks = createDayMarks({ isHolidayShown, isFastShown, isDarkMode, user, customDays });
  const { getWeatherDescription, holidayNameOn, getDateType } = dayMarks;

  const {
    fmtSlope, dailyTrendText, dailyTrendBadge, trendDataset, dailyChartData,
  } = buildDailyChart({
    rightAxis, dailyList, showDailyTrend, dailyOpacity, lineStyles, tempSuffix, unit, fmt,
    toDisplayTemp, getDateType,
  });

  const { chartOptions, dailyChartOptions } = buildChartOptions({
    rightAxis, dayMarks, isCapturing, animationsDisabled, tempSuffix, isDarkMode, axisTextColor,
    dailyList, dailyRightOn, visibleHourly, formatTemp, fmt, user, setSelectedDay, setTempReason,
    customHolidayName, dispatch,
  });
  const archiveChart = buildArchiveChart({
    chartPanels, fmt, units, fmtSlope, tempSuffix, unit, archiveOpacity, trendDataset, chartOptions,
    isDarkMode, toDisplayTemp, formatTemp,
  });
  const { archiveMonths, archiveMeta } = archiveChart;

  const chartControls = createChartControls({
    chartPanels, rightAxis, chartStyleActions, archiveChart, dailyTrendText, dailyTrendBadge,
    isDarkMode, chartTipsOn, toggleChartFullscreen, downloadChartScreenshot,
  });
  const { renderChartActions, renderChartLegend, renderChartHeader } = chartControls;

  // Графік архіву — та сама шапка, шкали й повний екран, що й у «16 днів»
  const renderArchiveChart = () => (
    <ArchiveChart
      chartPanels={chartPanels}
      chartFullscreen={chartFullscreen}
      archiveChart={archiveChart}
      chartControls={chartControls}
      isDarkMode={isDarkMode}
      fmt={fmt}
      formatTemp={formatTemp}
      defaultChartHeight={defaultChartHeight}
      renderColorScales={renderColorScales}
    />
  );

  const tabAutoplayState = useTabAutoplay({ card, setActiveTab });
  const { setIsBannerHovered, tabAutoplaySeconds, pauseAutoplayOnTouch } = tabAutoplayState;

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

  const renderHourlyBlocks = () => (
    <HourlyBlocks
      viewModes={viewModes}
      hourlyPaging={hourlyPaging}
      visibleHourly={visibleHourly}
      rowsPicker={rowsPicker}
      isDarkMode={isDarkMode}
      hourlyBlocksFitArea={hourlyBlocksFitArea}
      blocksGap={blocksGap}
      fmt={fmt}
      formatTemp={formatTemp}
      card={card}
      isCapturing={isCapturing}
      getWeatherDescription={getWeatherDescription}
      renderBlockStats={renderBlockStats}
    />
  );

  const rowFormat = createRowFormat({ fmt });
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

  const renderHourlyRows = () => (
    <HourlyRows
      rowFormat={rowFormat}
      visibleHourly={visibleHourly}
      card={card}
      isDarkMode={isDarkMode}
      fmt={fmt}
      rowsFit={rowsFit}
      effectiveHourlyViewMode={effectiveHourlyViewMode}
      ROWS_PHONE_MAX_HEIGHT={ROWS_PHONE_MAX_HEIGHT}
      rowsCompact={rowsCompact}
      rowsPicker={rowsPicker}
      rowsPickerOpen={rowsPickerOpen}
      rowsPickerKey={rowsPickerKey}
      getWeatherDescription={getWeatherDescription}
    />
  );

  const renderDailyRows = () => (
    <DailyRows
      dayMarks={dayMarks}
      rowFormat={rowFormat}
      dailyList={dailyList}
      isDarkMode={isDarkMode}
      fmt={fmt}
      rowsFit={rowsFit}
      effectiveDailyViewMode={effectiveDailyViewMode}
      ROWS_PHONE_MAX_HEIGHT={ROWS_PHONE_MAX_HEIGHT}
      rowsCompact={rowsCompact}
      rowsPicker={rowsPicker}
      card={card}
      rowsPickerOpen={rowsPickerOpen}
      rowsPickerKey={rowsPickerKey}
      isPastDay={isPastDay}
      todayIso={todayIso}
    />
  );

  // Блоки 16 днів і годин на планшеті/комп'ютері вписуються у висоту вкладки (див. renderDailyBlocks)
  const dailyBlocksFitArea = !isNarrowScreen && effectiveDailyViewMode === "blocks" && !isCapturing;
  const hourlyBlocksFitArea = !isNarrowScreen && effectiveHourlyViewMode === "blocks" && !isCapturing;

  const { relativeDayLabel, renderDailyPager, renderHourlyPager } = createBlockPagers({
    dailyPaging, hourlyPaging, card, isDarkMode, dailyList, isNarrowScreen, isCapturing, hasPastDay,
    showPastDay, isPastDay, setShowPastDay, visibleHourly,
  });

  const renderDailyBlocks = () => (
    <DailyBlocks
      viewModes={viewModes}
      dailyPaging={dailyPaging}
      dayMarks={dayMarks}
      dailyList={dailyList}
      rowsPicker={rowsPicker}
      isDarkMode={isDarkMode}
      dailyBlocksFitArea={dailyBlocksFitArea}
      dailyAstro={dailyAstro}
      fmt={fmt}
      isCapturing={isCapturing}
      card={card}
      isPastDay={isPastDay}
      formatTemp={formatTemp}
      renderBlockStats={renderBlockStats}
      relativeDayLabel={relativeDayLabel}
    />
  );
  const { dayBadge } = createDayBadge({ isDarkMode });

  const renderDailyTable = () => (
    <DailyTable
      dayMarks={dayMarks}
      dailyList={dailyList}
      isDarkMode={isDarkMode}
      isPastDay={isPastDay}
      card={card}
      formatTemp={formatTemp}
      dayBadge={dayBadge}
      fmt={fmt}
    />
  );

  return (

    <div
      className="wx-table-date"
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
        <WeatherCardHeader
          nowTiles={nowTiles}
          tabAutoplayState={tabAutoplayState}
          card={card}
          isDarkMode={isDarkMode}
          isEditing={isEditing}
          newName={newName}
          handleRenameSubmit={handleRenameSubmit}
          index={index}
          shortNames={shortNames}
          isNarrowScreen={isNarrowScreen}
          isCapturing={isCapturing}
          toggleHeaderCollapsed={toggleHeaderCollapsed}
          headerCompact={headerCompact}
          turkeyRef={turkeyRef}
          isVoiceBeta={isVoiceBeta}
          isSpeaking={isSpeaking}
          handleSpeakForecast={handleSpeakForecast}
          unit={unit}
          openShare={openShare}
          isDropdownOpen={isDropdownOpen}
          isDropdownClosing={isDropdownClosing}
          menuTab={menuTab}
          isAiAttached={isAiAttached}
          isSimpleView={isSimpleView}
          handleGpsToggle={handleGpsToggle}
          isLocationEnabled={isLocationEnabled}
          gpsColor={gpsColor}
          totalCards={totalCards}
          carouselArrowsOn={carouselArrowsOn}
          carouselNumbersOn={carouselNumbersOn}
          cardAlertsOn={cardAlertsOn}
          toggleCardAlerts={toggleCardAlerts}
          isMorningCard={isMorningCard}
          morningPrefs={morningPrefs}
          setNewName={setNewName}
          setIsEditing={setIsEditing}
          registerRef={registerRef}
          handleCloseDropdown={handleCloseDropdown}
          setIsDropdownOpen={setIsDropdownOpen}
          setMenuTab={setMenuTab}
          setIsUnitsModalOpen={setIsUnitsModalOpen}
          units={units}
          setIsBgModalOpen={setIsBgModalOpen}
          handleDeleteCard={handleDeleteCard}
          setStyleModalChart={setStyleModalChart}
          setIsCustomDatesModalOpen={setIsCustomDatesModalOpen}
        />
        <CustomTimersDisplay customDays={customDays} cardId={card.id} />
        <MobileTabs isDarkMode={isDarkMode} activeTab={activeTab} setActiveTab={setActiveTab} />

        <TabContentArea $arrowsGap={carouselArrowsOn} data-tab-scroll="">

          {activeTab === "current" && isSimpleView && (
            <CurrentWeatherBanner style={{ borderRadius: 0 }}>
              <CurrentWeatherBanne style={{ position: "relative", borderRadius: 0, padding: isNarrowScreen ? 0 : "2px", background: "rgba(0, 0, 0, 0.43)" }}>
                <SimpleNowView card={card} isDarkMode={isDarkMode} formatTemp={formatTemp} tempSpreadLabel={tempSpreadLabel} />
              </CurrentWeatherBanne>
            </CurrentWeatherBanner>
          )}
          {activeTab === "current" && !isSimpleView && (
            <NowTab
              nowTiles={nowTiles}
              isNarrowScreen={isNarrowScreen}
              isCapturing={isCapturing}
              card={card}
              isDarkMode={isDarkMode}
              formatTemp={formatTemp}
              tempSpreadLabel={tempSpreadLabel}
              tempSpreadTitle={tempSpreadTitle}
              nowLabel={nowLabel}
              fmt={fmt}
              isExtremeWind={isExtremeWind}
              astroToday={astroToday}
              units={units}
            />
          )}

          {/* Годинний прогноз */}
          {activeTab === "hourly" && (
            <HourlyTab
              viewModes={viewModes}
              chartPanels={chartPanels}
              chartFullscreen={chartFullscreen}
              hourlyBlocksFitArea={hourlyBlocksFitArea}
              rowsFit={rowsFit}
              effectiveHourlyViewMode={effectiveHourlyViewMode}
              hourlyHeaderInline={hourlyHeaderInline}
              isDarkMode={isDarkMode}
              hourlyDayGroups={hourlyDayGroups}
              renderChartLegend={renderChartLegend}
              hourlyLegendItems={hourlyLegendItems}
              renderChartActions={renderChartActions}
              visibleHourly={visibleHourly}
              renderHourlyPager={renderHourlyPager}
              renderRowsPickerButton={renderRowsPickerButton}
              canShowHourlyChart={canShowHourlyChart}
              hourlyChartAvailable={hourlyChartAvailable}
              hourlyDayIso={hourlyDayIso}
              astroToday={astroToday}
              renderHourlyChartHeader={renderHourlyChartHeader}
              hourlyChartWidth={hourlyChartWidth}
              hourlyChartHeight={hourlyChartHeight}
              chartOptions={chartOptions}
              hourlyChartData={hourlyChartData}
              renderColorScales={renderColorScales}
              renderHourlyRows={renderHourlyRows}
              renderHourlyBlocks={renderHourlyBlocks}
              hourlyLeftRef={hourlyLeftRef}
              holidayNameOn={holidayNameOn}
              groupIso={groupIso}
            />
          )}

          {/* Прогноз на 16 днів */}
          {activeTab === "daily" && (
            <DailyTab
              chartPanels={chartPanels}
              chartFullscreen={chartFullscreen}
              chartControls={chartControls}
              dailyBlocksFitArea={dailyBlocksFitArea}
              rowsFit={rowsFit}
              effectiveDailyViewMode={effectiveDailyViewMode}
              isNarrowScreen={isNarrowScreen}
              dailyBlocksPaging={dailyBlocksPaging}
              renderDailyPager={renderDailyPager}
              hasPastDay={hasPastDay}
              showPastDay={showPastDay}
              isDarkMode={isDarkMode}
              showExtended={showExtended}
              renderRowsPickerButton={renderRowsPickerButton}
              rightMeta={rightMeta}
              dailyChartWidth={dailyChartWidth}
              defaultChartHeight={defaultChartHeight}
              dailyChartOptions={dailyChartOptions}
              dailyChartData={dailyChartData}
              renderColorScales={renderColorScales}
              renderDailyTable={renderDailyTable}
              renderDailyRows={renderDailyRows}
              renderDailyBlocks={renderDailyBlocks}
              card={card}
              units={units}
              setShowPastDay={setShowPastDay}
              setDailyViewMode={setDailyViewMode}
            />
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
            <ArchiveTab
              isDarkMode={isDarkMode}
              archiveMonths={archiveMonths}
              effectiveArchiveViewMode={effectiveArchiveViewMode}
              fmt={fmt}
              formatTemp={formatTemp}
              archiveState={archiveState}
              renderArchiveChart={renderArchiveChart}
              card={card}
              pickChartsMode={pickChartsMode}
              setArchiveViewMode={setArchiveViewMode}
            />
            </Suspense>
          )}

        </TabContentArea>
          </MainBannerArea>

          <SideCards
            activeTab={activeTab}
            cityImage={cityImage}
            card={card}
            isDarkMode={isDarkMode}
            formatTemp={formatTemp}
            tempSpreadLabel={tempSpreadLabel}
            tempSpreadTitle={tempSpreadTitle}
            smartTileSteps={smartTileSteps}
            moonToday={moonToday}
            isDropdownOpen={isDropdownOpen}
            isDropdownClosing={isDropdownClosing}
            units={units}
            cardAlertsOn={cardAlertsOn}
            isAiAttached={isAiAttached}
            isSimpleView={isSimpleView}
            shownNowTilesCount={shownNowTilesCount}
            isLocationEnabled={isLocationEnabled}
            totalCards={totalCards}
            isNarrowScreen={isNarrowScreen}
            carouselArrowsOn={carouselArrowsOn}
            carouselNumbersOn={carouselNumbersOn}
            tabAutoplaySeconds={tabAutoplaySeconds}
            isMorningCard={isMorningCard}
            isCitySidebarHidden={isCitySidebarHidden}
            setActiveTab={setActiveTab}
            handleCloseDropdown={handleCloseDropdown}
            setIsDropdownOpen={setIsDropdownOpen}
          />
        </DesktopLayoutWrapper>
      </WeatherCard>

      <WeatherCardModals
        chartPanels={chartPanels}
        chartStyleActions={chartStyleActions}
        isAiModalOpen={isAiModalOpen}
        isCustomDatesModalOpen={isCustomDatesModalOpen}
        isUnitsModalOpen={isUnitsModalOpen}
        isBgModalOpen={isBgModalOpen}
        shareTurkey={shareTurkey}
        card={card}
        unit={unit}
        forecastTimeString={forecastTimeString}
        isDarkMode={isDarkMode}
        archiveMeta={archiveMeta}
        rightMeta={rightMeta}
        rightMetric={rightMetric}
        units={units}
        changeUnits={changeUnits}
        unitsGlobal={unitsGlobal}
        toggleUnitsGlobal={toggleUnitsGlobal}
        bgMode={bgMode}
        handleChangeBackground={handleChangeBackground}
        shortNames={shortNames}
        fmt={fmt}
        setIsAiModalOpen={setIsAiModalOpen}
        setIsCustomDatesModalOpen={setIsCustomDatesModalOpen}
        setIsUnitsModalOpen={setIsUnitsModalOpen}
        setIsBgModalOpen={setIsBgModalOpen}
        setShareTurkey={setShareTurkey}
      />
    </div>
  );
};
export default WeatherCardComponent;
