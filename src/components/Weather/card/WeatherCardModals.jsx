import { ModalSuspense } from "../../Loader/ModalLoading.jsx";
import { BiTrendingUp } from "react-icons/bi";
import { BsThermometerSun, BsMoonStarsFill } from "react-icons/bs";
import { FaSun } from "react-icons/fa";
import i18n from "../../../i18n/i18n.js";
import { displayPlace } from "../../../utils/placeName.js";
import {
  SmartReport, CustomDatesModal, ChartStyleModal, UnitsModal, WeatherBgModal, ShareWeatherModal,
} from "./lazyCardParts.js";

// Вікна картки: смарт-звіт, власні дати, стиль графіка, одиниці, фон, «Поділитися»
const WeatherCardModals = ({
  chartPanels, chartStyleActions, isAiModalOpen, isCustomDatesModalOpen, isUnitsModalOpen,
  isBgModalOpen, shareTurkey, card, unit, forecastTimeString, isDarkMode, archiveMeta, rightMeta,
  rightMetric, units, changeUnits, unitsGlobal, toggleUnitsGlobal, bgMode, handleChangeBackground,
  shortNames, fmt, setIsAiModalOpen, setIsCustomDatesModalOpen, setIsUnitsModalOpen,
  setIsBgModalOpen, setShareTurkey,
}) => {
  const { styleModalChart, archiveRightMetric, lineStyles, globalLineStyles, setStyleModalChart } = chartPanels;
  const { toggleGlobalLineStyles, changeLineStyle, applyLineStyleToAll, resetLineStyles } = chartStyleActions;

  return (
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
  );
};

export default WeatherCardModals;
