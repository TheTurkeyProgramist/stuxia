import { isWeekendIso } from "../../../../utils/weatherText.js";
import { FaDroplet, FaCloudRain, FaCloud, FaSeedling } from "react-icons/fa6";
import { tempLabel, windLabel, precipLabel, convertSnow } from "../../../../utils/units.js";
import WeatherRows, {
  windCellStyle, uvCellStyle, precipCellStyle, chanceColor, tempColor,
} from "../../WeatherRows.jsx";
import { BsMoonStarsFill, BsCompass } from "react-icons/bs";
import { WeatherIcon, stripEmoji } from "../../WeatherConditionIcon.jsx";
import { BiWind } from "react-icons/bi";
import { FaSnowflake, FaSun } from "react-icons/fa";
import i18n from "../../../../i18n/i18n.js";

const DailyRows = ({
  dayMarks, rowFormat, dailyList, isDarkMode, fmt, rowsFit, effectiveDailyViewMode,
  ROWS_PHONE_MAX_HEIGHT, rowsCompact, rowsPicker, card, rowsPickerOpen, rowsPickerKey, isPastDay,
  todayIso,
}) => {
  const { fastLanes, getDateType, getWeatherDescription } = dayMarks;
  const { rowsNum, rowsTemp, rowsPercent, rowsPrecip, rowsWind, windDirCell } = rowFormat;

  const list = dailyList;
  if (!list || list.length === 0) {
    return (
      <div style={{ padding: "20px", textAlign: "center", color: isDarkMode ? "#aaa" : "#666" }}>
        {i18n.t("newsWeather.Weather.nemaieDanykh16Dennoho")}
      </div>
    );
  }
  const dark = isDarkMode;
  const columns = list.map((d, i) => {
    const dateType = getDateType(d.date, d.day, d.fullDate);
    const isWeekend = (d.fullDate ? isWeekendIso(d.fullDate) : /сб|нд/i.test(d.day || "")) || dateType.type === "weekend";
    return {
      key: d.fullDate || i,
      top: d.date,
      sub: d.day,
      icon: <WeatherIcon isDarkMode={isDarkMode} item={d} />,
      desc: d.description || getWeatherDescription(d.weather_code) || stripEmoji(d.iconPlaceholder),
      // Свята/події — їхній колір, вихідні — помаранчевий
      accent: dateType.color || (isWeekend ? "#ff9d3b" : undefined),
      past: isPastDay(d),
      current: d.fullDate === todayIso,
    };
  });
  const rows = [
    {
      key: "day", title: i18n.t("newsWeather.Weather.vden"), unit: tempLabel(fmt.units.temp), variant: "plain", icon: <FaSun style={{ color: "#ff9d3b" }} />,
      cells: list.map((d) => { const c = rowsNum(d.temp_day ?? d.temp); return { text: rowsTemp(c), fg: tempColor(c, dark) }; }),
    },
    {
      key: "night", title: i18n.t("newsWeather.Weather.vnochi"), unit: tempLabel(fmt.units.temp), variant: "plain", icon: <BsMoonStarsFill style={{ color: "#ff3399" }} />,
      cells: list.map((d) => { const c = rowsNum(d.temp_night ?? d.nightTemp); return { text: rowsTemp(c), fg: tempColor(c, dark) }; }),
    },
    {
      key: "chance", title: i18n.t("newsWeather.Weather.imovirnistOpadiv2"), icon: <FaDroplet style={{ color: "#4da6ff" }} />, unit: "%", variant: "plain",
      cells: list.map((d) => { const p = d.precipitation_probability_max ?? d.pop; return { text: rowsPercent(p), fg: chanceColor(p, dark) }; }),
    },
    {
      key: "precip", title: i18n.t("newsWeather.Weather.opady"), icon: <FaCloudRain style={{ color: "#3399ff" }} />, unit: precipLabel(fmt.units.precip), variant: "skew",
      cells: list.map((d) => { const mm = d.precipitation_sum ?? d.rain_sum ?? 0; return { text: rowsPrecip(mm), ...precipCellStyle(mm, dark) }; }),
    },
    {
      key: "snow", title: i18n.t("newsWeather.Weather.snih"), icon: <FaSnowflake style={{ color: "#80d4ff" }} />, unit: fmt.units.precip === "in" ? "in" : i18n.t("newsWeather.Weather.sm"), variant: "plain",
      cells: list.map((d) => {
        const v = convertSnow(d.snowfall_sum, fmt.units.precip);
        return { text: v === null ? "—" : v === 0 ? "0" : String(Math.round(v * 10) / 10), fg: v > 0 ? (dark ? "#9fdcff" : "#1f78b4") : undefined };
      }),
    },
    {
      key: "wind", title: i18n.t("newsWeather.Weather.viterMaks"), icon: <BiWind style={{ color: "#00c8e6" }} />, unit: windLabel(fmt.units.wind), variant: "skew",
      cells: list.map((d) => { const ms = rowsNum(d.wind_speed); return { text: rowsWind(ms), ...windCellStyle(ms, dark) }; }),
    },
    {
      key: "gusts", title: i18n.t("newsWeather.Weather.poryvyVitru"), icon: <BiWind style={{ color: "#ff9900" }} />, unit: windLabel(fmt.units.wind), variant: "skew",
      cells: list.map((d) => { const ms = rowsNum(d.wind_gusts_max); return { text: rowsWind(ms), ...windCellStyle(ms, dark) }; }),
    },
    { key: "dir", title: i18n.t("newsWeather.Weather.napriamokVitru"), icon: <BsCompass style={{ color: "#be90d4" }} />, variant: "arrow", cells: list.map((d) => windDirCell(d.wind_direction_10m)) },
    { key: "deg", title: i18n.t("newsWeather.Weather.hradusVitru"), icon: <BsCompass style={{ color: "#d9b8ff" }} />, unit: "°", variant: "plain", cells: list.map((d) => ({ text: d.wind_direction_10m == null ? "—" : `${Math.round(d.wind_direction_10m)}°` })) },
    {
      key: "uv", title: i18n.t("newsWeather.Weather.ufIndeks"), icon: <FaSun style={{ color: "#ffd700" }} />, variant: "skew",
      cells: list.map((d) => { const v = rowsNum(d.uv_index); return { text: v === null ? "—" : String(Math.round(v)), ...uvCellStyle(v, dark) }; }),
    },
    { key: "clouds", title: i18n.t("newsWeather.Weather.khmarnist"), icon: <FaCloud style={{ color: "#9fb3c8" }} />, unit: "%", variant: "plain", cells: list.map((d) => ({ text: rowsPercent(d.cloud_cover_mean) })) },
    // Пости цих днів: по рядку на піст, у клітинці — котрий це день
    ...fastLanes(list).map((lane) => ({
      key: `fast-${lane.key}`, title: lane.title, icon: <FaSeedling style={{ color: lane.color }} />, variant: "plain",
      cells: lane.days.map((m) => ({ text: m ? String(m.dayNo) : "—", fg: m ? lane.color : undefined })),
    })),
  ];
  return (
    <WeatherRows
      columns={columns}
      rows={rows}
      isDarkMode={isDarkMode}
      fit={rowsFit(effectiveDailyViewMode)}
      maxHeight={ROWS_PHONE_MAX_HEIGHT}
      ariaLabel={i18n.t("newsWeather.Weather.prohnozNa16Dniv")}
      compact={rowsCompact}
      withPicker={rowsPicker}
      cardId={card.id}
      pickerOpen={rowsPickerOpen}
      pickerKey={rowsPickerKey("daily")}
      key={rowsPickerKey("daily")}
    />
  );
};

export default DailyRows;
