import localforage from "localforage";
import { DEFAULT_LINE_STYLES, DEFAULT_DIM } from "../../../../utils/chartLineStyles";

// Легенда, стилі ліній і тренди: дії кнопок графіка
export const createChartStyleActions = ({ chartPanels, card }) => {
  const {
    dailyRightOn, archiveRightOn, setHiddenSeries, hiddenSeries, lineStyles, setLegendFontSize,
    globalLineStyles, setLineStyles, setShowArchiveTrend, showDailyTrend, setShowDailyTrend,
  } = chartPanels;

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

  return {
    toggleDatasetVisibility, hourlyOpacity, dailyOpacity, archiveOpacity, toggleGlobalLineStyles,
    changeLineStyle, applyLineStyleToAll, resetLineStyles, toggleArchiveTrend, toggleDailyTrend,
  };
};
