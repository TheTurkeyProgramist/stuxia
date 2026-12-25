import { fastDayText } from "../../../../utils/festiveCalendar.js";
import { fastColor } from "../../../../utils/chartFasts.js";
import { addCustomDay } from "../../../../features/counter/Counter.js";
import { isWeekendIso } from "../../../../utils/weatherText.js";
import { stripEmoji } from "../../WeatherConditionIcon.jsx";
import i18n from "../../../../i18n/i18n.js";
import { sixAxisLines, TEMP_STEPS, VALUE_STEPS } from "./chartSetup.js";
import { externalTooltipHandler, TOOLTIP_RICH_TITLE } from "./externalTooltip.js";
import { getWindDirectionLabel } from "./chartCanvas.js";

// Налаштування Chart.js для погодинного й денного графіків
export const buildChartOptions = ({
  rightAxis, dayMarks, isCapturing, animationsDisabled, tempSuffix, isDarkMode, axisTextColor,
  dailyList, dailyRightOn, visibleHourly, formatTemp, fmt, user, setSelectedDay, setTempReason,
  customHolidayName, dispatch,
}) => {
  const { rightBeginAtZero, isPercentMetric, rightMeta, rightMetric, rightTooltip } = rightAxis;
  const {
    fastLanes, getWeatherDescription, getDateType, isWeekend, calculateCountdown, fastsOfDay,
    holidayNameOn,
  } = dayMarks;

  const chartOptions = {
    // Коротка поява: після перемикання вкладки цифри видно одразу
    animation: isCapturing || animationsDisabled ? false : { duration: 400 },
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
        ticks: { color: axisTextColor, font: { size: 10 } },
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
              return axisTextColor;
            }
            const daily = dailyList[ctx.index];
            const dateType = getDateType(daily.date, daily.day, daily.fullDate);
            return dateType.color || axisTextColor;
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

  return { chartOptions, dailyChartOptions };
};
