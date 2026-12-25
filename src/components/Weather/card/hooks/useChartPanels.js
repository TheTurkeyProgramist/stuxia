import { useState, useEffect, useRef } from "react";
import { useArchiveMonths } from "../../useArchiveMonths.js";
import { DEFAULT_LINE_STYLES } from "../../../../utils/chartLineStyles";
import { useFlexWrapped } from "./useFlexWrapped.js";

// Посилання на графіки та їхній стан: повний екран, праві осі, стилі ліній, тренди, архів
export const useChartPanels = ({ card, activeTab, archiveViewMode }) => {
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

  return {
    hourlyChartPanelRef, hourlyChartInstanceRef, dailyChartRef, dailyChartPanelRef,
    dailyChartInstanceRef, archiveChartRef, archiveChartPanelRef, archiveChartInstanceRef,
    archiveHeaderRef, archiveHeaderWrapped, archiveFsHeaderRef, archiveFsHeaderWrapped,
    dailyHeaderRef, dailyHeaderWrapped, dailyFsHeaderRef, dailyFsHeaderWrapped, fullscreenChart,
    setFullscreenChart, isCapturing, setIsCapturing, dailyRightOn, setDailyRightOn, archiveRightOn,
    setArchiveRightOn, hiddenSeries, setHiddenSeries, legendFontSize, setLegendFontSize, lineStyles,
    setLineStyles, globalLineStyles, setGlobalLineStyles, styleModalChart, setStyleModalChart,
    showDailyTrend, setShowDailyTrend, showArchiveTrend, setShowArchiveTrend, archiveRightMetric,
    setArchiveRightMetric, archiveState,
  };
};
