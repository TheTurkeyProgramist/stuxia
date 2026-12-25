import React from "react";
import { isWeekendIso } from "../../../../utils/weatherText.js";
import { getWindDirectionText } from "../../../../utils/windUtils";
import { WeatherIcon } from "../../WeatherConditionIcon.jsx";
import { FaArrowDown } from "react-icons/fa";
import i18n from "../../../../i18n/i18n.js";

const DailyTable = ({
  dayMarks, dailyList, isDarkMode, isPastDay, card, formatTemp, dayBadge, fmt,
}) => {
  const { getDateType, fastMarks, getWeatherDescription } = dayMarks;

  const list = dailyList;
  if (!list || list.length === 0) {
    return (
      <div style={{ padding: "20px", textAlign: "center", color: isDarkMode ? "#aaa" : "#666" }}>
        {i18n.t("newsWeather.Weather.nemaieDanykh16Dennoho")}
      </div>
    );
  }
  return (
    <div style={{ marginTop: "12px", width: "100%" }}>
      {/* Перенос на новий рядок; неповний останній ряд розтягується на всю ширину */}
      <div className="wx-table-tags">
        {list.map((d, idx) => {
          const isPast = isPastDay(d) || d.isPast;
          const dateType = getDateType(d.date, d.day, d.fullDate);
          const isWeekend = (d.fullDate ? isWeekendIso(d.fullDate) : /сб|нд/i.test(d.day || "")) || dateType.type === "weekend";
          const windDeg = d.wind_direction_10m || 0;
          const windText = getWindDirectionText(windDeg);
          const dayTemp = parseInt(d.temp_day || d.temp);
          const nightTemp = parseInt(d.temp_night || d.nightTemp);
          const isPolarNight = d.isPolarNight || card.current?.isPolarNight;
          const isPolarDay = d.isPolarDay || card.current?.isPolarDay;

          // Звичайний день — колір тексту під тему (білий на білій картці зникав)
          let headerColor = isDarkMode ? "#fff" : "#1a1a1a";
          let borderColor = isDarkMode ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.1)";
          let badge = null;

          if (isPast) {
            headerColor = "#888";
            borderColor = "rgba(140, 140, 140, 0.35)";
            badge = (
              <span className="wx-table-tag-past">
              {i18n.t("newsWeather.Weather.mynuliDni")}
              </span>
            );
          } else if (dateType.type === "holiday") {
            headerColor = "#ff4d4d";
            borderColor = "rgba(255, 77, 77, 0.7)";
            badge = dayBadge(i18n.t("newsWeather.Weather.vitaiuZiSviatom"), "#ff4d4d", "rgba(255, 77, 77, 0.25)", dateType.label);
          } else if (dateType.type === "custom") {
            headerColor = "#00bfff";
            borderColor = "rgba(0, 191, 255, 0.7)";
            badge = dayBadge(i18n.t("newsWeather.Weather.vashaPodiia2"), "#00bfff", "rgba(0, 191, 255, 0.25)", dateType.label);
          } else if (dateType.type === "birthday") {
            headerColor = "#e066ff";
            borderColor = "rgba(224, 102, 255, 0.7)";
            badge = (
              <span className="wx-table-tag-birthday">
                {i18n.t("newsWeather.Weather.vitaiemoZDnemNarodzhennia2")}
              </span>
            );
          } else if (d.extended) {
            headerColor = isDarkMode ? "#c4b5fd" : "#6d28d9";
            borderColor = "rgba(167, 139, 250, 0.6)";
            badge = dayBadge(
              i18n.t("newsWeather.Weather.extendedBadge"),
              "#a78bfa",
              "rgba(167, 139, 250, 0.22)",
              d.spread
                ? i18n.t("newsWeather.Weather.extendedSpread", {
                    lo: fmt.temp(d.spread.tmaxLo),
                    hi: fmt.temp(d.spread.tmaxHi),
                  })
                : undefined,
            );
          } else if (isWeekend) {
            headerColor = "#ffb36c";
            borderColor = "rgba(255, 179, 108, 0.7)";
            badge = (
              <span className="wx-table-tag-holiday">
                {i18n.t("newsWeather.Weather.vykhidnyiDen")}
              </span>
            );
          }

          return (
            <div
              key={idx}
              style={{
                flex: "1 0 125px",
                background: isPast
                  ? (isDarkMode ? "rgba(20, 20, 26, 0.85)" : "rgba(230, 230, 235, 0.85)")
                  : (isDarkMode ? "rgba(25, 25, 35, 0.88)" : "rgba(255, 255, 255, 0.95)"),
                backdropFilter: "blur(8px)",
                border: isPast ? "1px dashed rgba(140, 140, 140, 0.4)" : `2px solid ${borderColor}`,
                borderRadius: "8px",
                padding: "7px 6px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "3px",
                textAlign: "center",
                color: isDarkMode ? "#fff" : "#1a1a1a",
                boxShadow: "0 4px 14px rgba(0,0,0,0.12)",
                filter: isPast ? "grayscale(100%)" : "none",
                opacity: isPast ? 0.75 : 1,
                transition: "all 0.2s ease",
              }}
            >
              {badge}
              {fastMarks(d.fullDate).map((m) => (
                <React.Fragment key={m.name}>{dayBadge(i18n.t("ui.HolidayPicker.fast"), m.color, `${m.color}33`, m.details)}</React.Fragment>
              ))}

              <div className="wx-table-date">
                <span style={{ fontSize: "12px", fontWeight: "bold", color: headerColor }}>
                  {d.date} {d.day}
                </span> 
              </div>

              <div className="wx-table-weather">
                <div style={{ fontSize: "28px" }}>
                  <WeatherIcon isDarkMode={isDarkMode} item={d} />
                </div>
                <div style={{ fontSize: "10px", lineHeight: 1.3, opacity: 0.8, color: headerColor, fontWeight: 600 }}>
                  {d.description || getWeatherDescription(d.weather_code ?? 0) || i18n.t("newsWeather.Weather.pohoda")}
                </div>
              </div>

              <div className="wx-table-temps">
                {!isPolarNight && (
                  <div className="wx-table-day-temp">
                    {i18n.t("newsWeather.Weather.den3")} {formatTemp(dayTemp)}
                  </div>
                )}
                {!isPolarDay && (
                  <div className="wx-table-night-temp">
                    {i18n.t("newsWeather.Weather.nich3")} {formatTemp(nightTemp)}
                  </div>
                )}
              </div>

              <div style={{ width: "85%", height: "1px", background: isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)", margin: "1px 0" }} />

              <div className="wx-table-wind-dir">
                {d.wind_direction_10m != null && (
                  <div className="wx-table-wind">
                    {i18n.t("newsWeather.Weather.napriamok")} <span style={{ display: "inline-block", transform: `rotate(${windDeg}deg)`, fontSize: "13px", verticalAlign: "-2px" }}><FaArrowDown aria-hidden="true" /></span>
                  </div>
                )}
                <div style={{ fontSize: "10px" }}><span>{i18n.t("newsWeather.Weather.sylaVitru")} {d.wind_speed || "0"}</span></div>
                {/* Дні 17–28 (EC46) без напрямку вітру — не показуємо вигаданий «Північний (0°)» */}
                {d.wind_direction_10m != null && (
                  <div style={{ fontSize: "10px" }}>
                    {windText} ({Math.round(windDeg)}°)
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DailyTable;
