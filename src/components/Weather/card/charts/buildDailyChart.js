import { linearTrend } from "../../../../utils/chartTrend";
import { lineStyleProps } from "../../../../utils/chartLineStyles";
import { tempGradient } from "../../../../utils/tempColors";
import i18n from "../../../../i18n/i18n.js";
import { areaGradient } from "./chartSetup.js";
import {
  createIconCanvas, formatChartTempLabel, createDirectionArrowCanvas,
} from "./chartCanvas.js";

// Дані графіка «16 днів» і лінії тренду
export const buildDailyChart = ({
  rightAxis, dailyList, showDailyTrend, dailyOpacity, lineStyles, tempSuffix, unit, fmt,
  toDisplayTemp, getDateType,
}) => {
  const { rightMetric, rightBorder, rightMeta, windArrowLabel, rightValue, rightPoint, rightLabelText } = rightAxis;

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

  return { fmtSlope, dailyTrendText, dailyTrendBadge, trendDataset, dailyChartData };
};
