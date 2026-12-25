import { archiveMonthName } from "../../useArchiveMonths.js";
import { linearTrend } from "../../../../utils/chartTrend";
import { lineStyleProps } from "../../../../utils/chartLineStyles";
import { metricGradient, metricPointColor } from "../../../../utils/metricColors";
import { tempGradient, tempColorRgb } from "../../../../utils/tempColors";
import { FaCloudRain, FaCloud } from "react-icons/fa6";
import {
  pressureLabel, precipLabel, convertPrecip, convertPressure,
} from "../../../../utils/units.js";
import { BiWind, BiWater } from "react-icons/bi";
import { MdOutlineSpeed } from "react-icons/md";
import { FaSun } from "react-icons/fa";
import i18n from "../../../../i18n/i18n.js";
import { sixAxisLines, TEMP_STEPS, VALUE_STEPS } from "./chartSetup.js";
import { externalTooltipHandler } from "./externalTooltip.js";
import { formatChartTempLabel } from "./chartCanvas.js";

// Дані й налаштування графіка архіву
export const buildArchiveChart = ({
  chartPanels, fmt, units, fmtSlope, tempSuffix, unit, archiveOpacity, trendDataset, chartOptions,
  isDarkMode, toDisplayTemp, formatTemp,
}) => {
  const {
    archiveState, archiveRightMetric, setArchiveRightMetric, lineStyles, showArchiveTrend,
    archiveRightOn,
  } = chartPanels;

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

  return {
    archiveMonths, archiveMeta, archiveConv, archivePercent, archiveMetricCtx, archiveTrendText,
    archiveTrendBadge, archiveChartWidth, archiveChartData, archiveChartOptions,
  };
};
