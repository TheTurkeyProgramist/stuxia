import { formatTime } from "../../../../utils/timeFormat.js";
import { lineStyleProps } from "../../../../utils/chartLineStyles";
import { tempGradient } from "../../../../utils/tempColors";
import i18n from "../../../../i18n/i18n.js";
import { areaGradient } from "./chartSetup.js";
import {
  createIconCanvas, formatChartTempLabel, createDirectionArrowCanvas,
} from "./chartCanvas.js";

export const buildHourlyChart = ({
  rightAxis, visibleHourly, tempSuffix, hourlyOpacity, unit, lineStyles, fmt, hour12, toDisplayTemp,
}) => {
  const { rightMetric, rightBorder, rightMeta, windArrowLabel, rightValue, rightPoint, rightLabelText } = rightAxis;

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

  return { hourlyChartData };
};
