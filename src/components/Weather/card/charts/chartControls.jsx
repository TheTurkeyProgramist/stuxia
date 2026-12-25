import {
  BiFullscreen, BiExitFullscreen, BiDownload, BiTrendingUp, BiPalette, BiMessageDetail,
} from "react-icons/bi";
import { setPref } from "../../../../utils/prefsStore";
import { TEMP_LEGEND_GRADIENT } from "../../../../utils/tempColors";
import { Tooltip } from "../../../Tooltip/Tooltip";
import i18n from "../../../../i18n/i18n.js";
import { CHART_TIPS_OFF_KEY } from "./chartSetup.js";
import { ChartActionBtn } from "../styles/chartButtonStyles.js";
import {
  ChartActions, PickerBackdrop, LegendIconBtn, LegendSelect, LegendIcon, ChartToolsMiddle,
} from "../styles/tabStyles.js";

// Шапка графіка: легенда, тренд, стиль, повний екран, завантаження
export const createChartControls = ({
  chartPanels, rightAxis, chartStyleActions, archiveChart, dailyTrendText, dailyTrendBadge,
  isDarkMode, chartTipsOn, toggleChartFullscreen, downloadChartScreenshot,
}) => {
  const {
    showArchiveTrend, showDailyTrend, lineStyles, fullscreenChart, setStyleModalChart,
    legendFontSize, hiddenSeries,
  } = chartPanels;
  const { rightMeta, rightMetric, setRightMetric, RIGHT_METRICS } = rightAxis;
  const { toggleArchiveTrend, toggleDailyTrend, applyLineStyleToAll, toggleDatasetVisibility } = chartStyleActions;
  const { archiveTrendText, archiveTrendBadge, archiveMetricCtx } = archiveChart;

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
    <ChartActions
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
    </ChartActions>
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
          data-skin-btn="group"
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
            <PickerBackdrop
              type="button"
              onClick={item.onToggle}
              aria-label={i18n.t("newsWeather.Weather.skhovatyAboPokazatyPravu")}
              aria-pressed={false}
              title={i18n.t("newsWeather.Weather.natysnitShchobShkaluHrafika", { v0: i18n.t("newsWeather.Weather.showVerb") })}
            />
          )}
          <Tooltip content={i18n.t("newsWeather.Weather.natysnitShchobShkaluHrafika", { v0: !(item.onToggle ? !item.on : hiddenSeries.wind) ? i18n.t("newsWeather.Weather.hideVerb") : i18n.t("newsWeather.Weather.showVerb") })} isDarkMode={isDarkMode}>
            <LegendIconBtn
              type="button"
              onClick={item.onToggle || (() => toggleDatasetVisibility("wind"))}
              aria-label={i18n.t("newsWeather.Weather.skhovatyAboPokazatyPravu")}
            >
              {mc.meta.icon}
            </LegendIconBtn>
          </Tooltip>
          <LegendSelect
            className="themed-picker"
            value={mc.metric}
            onChange={(e) => mc.setMetric(e.target.value)}
            aria-label={i18n.t("newsWeather.Weather.pokaznykPravoiOsiHrafika")}
            // Ширина списку — за вибраним підписом, а не за найдовшим
          >
            {Object.entries(mc.metrics).map(([k, m]) => (
              <option key={k} value={k} style={{ color: isDarkMode ? "#fff" : "#000", background: isDarkMode ? "#1c1c1f" : "#fff" }}>{m.label}</option>
            ))}
          </LegendSelect>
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
          {item.icon && <LegendIcon>{item.icon}</LegendIcon>}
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
    <ChartToolsMiddle
    >
      {middle}
      {renderChartActions(chartKey, panelRef, trendInLegend)}
    </ChartToolsMiddle>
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

  return {
    renderTrendButton, renderChartActions, renderChartLegend, chartHeaderRowStyle,
    renderChartHeaderTools, renderChartHeader,
  };
};
