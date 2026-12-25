import { formatTime } from "../../../../utils/timeFormat.js";
import { FaDroplet, FaCloudRain, FaCloud } from "react-icons/fa6";
import { tempLabel, windLabel, pressureLabel, precipLabel } from "../../../../utils/units.js";
import WeatherRows, {
  windCellStyle, uvCellStyle, precipCellStyle, chanceColor, tempColor,
} from "../../WeatherRows.jsx";
import { PiThermometerFill, PiPersonSimpleFill } from "react-icons/pi";
import { BsCompass } from "react-icons/bs";
import { WeatherIcon, stripEmoji } from "../../WeatherConditionIcon.jsx";
import { BiWind } from "react-icons/bi";
import { MdOutlineSpeed } from "react-icons/md";
import { FaSun } from "react-icons/fa";
import i18n from "../../../../i18n/i18n.js";

const HourlyRows = ({
  rowFormat, visibleHourly, card, isDarkMode, fmt, rowsFit, effectiveHourlyViewMode,
  ROWS_PHONE_MAX_HEIGHT, rowsCompact, rowsPicker, rowsPickerOpen, rowsPickerKey,
  getWeatherDescription,
}) => {
  const { rowsNum, rowsTemp, rowsPercent, rowsPrecip, rowsWind, windDirCell, rowsPressure } = rowFormat;

  const list = visibleHourly;
  if (!list || list.length === 0) {
    return (
      <div style={{ padding: "20px", textAlign: "center", color: isDarkMode ? "#aaa" : "#666" }}>
        {i18n.t("newsWeather.Weather.nemaieDanykhHodynnohoProhnozu")}
      </div>
    );
  }
  // Поточна година в часовому поясі міста — підсвічується в шапці
  const offset = Number.isFinite(card.utcOffsetSeconds) ? card.utcOffsetSeconds : -new Date().getTimezoneOffset() * 60;
  const nowKey = new Date(Date.now() + offset * 1000).toISOString().slice(0, 13);
  const dark = isDarkMode;
  const columns = list.map((h, i) => ({
    key: h.fullTime || i,
    top: formatTime(h.time || h.label || `${i}:00`),
    icon: <WeatherIcon isDarkMode={isDarkMode} item={h} />,
    // Стан погоди — у розгорнутому рядку списку (телефон)
    desc: h.description || getWeatherDescription(h.weather_code) || stripEmoji(h.iconPlaceholder),
    current: typeof h.fullTime === "string" && h.fullTime.slice(0, 13) === nowKey,
  }));
  const rows = [
    {
      key: "temp", title: i18n.t("newsWeather.Weather.temperatura"), icon: <PiThermometerFill style={{ color: "#ff9d3b" }} />, unit: tempLabel(fmt.units.temp), variant: "plain",
      cells: list.map((h) => { const c = rowsNum(h.tempNum ?? h.temp); return { text: rowsTemp(c), fg: tempColor(c, dark) }; }),
    },
    {
      key: "feels", title: i18n.t("newsWeather.Weather.vidchuvaietsia2"), icon: <PiPersonSimpleFill style={{ color: "#ff6fa8" }} />, unit: tempLabel(fmt.units.temp), variant: "plain",
      cells: list.map((h) => { const c = rowsNum(h.feels_like); return { text: rowsTemp(c), fg: tempColor(c, dark) }; }),
    },
    {
      key: "chance", title: i18n.t("newsWeather.Weather.imovirnistOpadiv2"), icon: <FaDroplet style={{ color: "#4da6ff" }} />, unit: "%", variant: "plain",
      cells: list.map((h) => ({ text: rowsPercent(h.precipitation_probability), fg: chanceColor(h.precipitation_probability, dark) })),
    },
    {
      key: "precip", title: i18n.t("newsWeather.Weather.opady"), icon: <FaCloudRain style={{ color: "#3399ff" }} />, unit: precipLabel(fmt.units.precip), variant: "skew",
      cells: list.map((h) => ({ text: rowsPrecip(h.precipitation ?? 0), ...precipCellStyle(h.precipitation, dark) })),
    },
    {
      key: "wind", title: i18n.t("newsWeather.Weather.viter"), icon: <BiWind style={{ color: "#00c8e6" }} />, unit: windLabel(fmt.units.wind), variant: "skew",
      cells: list.map((h) => { const ms = rowsNum(h.windNum ?? h.wind_speed); return { text: rowsWind(ms), ...windCellStyle(ms, dark) }; }),
    },
    {
      key: "gusts", title: i18n.t("newsWeather.Weather.poryvyVitru"), icon: <BiWind style={{ color: "#ff9900" }} />, unit: windLabel(fmt.units.wind), variant: "skew",
      cells: list.map((h) => { const ms = rowsNum(h.wind_gusts_10m ?? h.wind_gusts); return { text: rowsWind(ms), ...windCellStyle(ms, dark) }; }),
    },
    { key: "dir", title: i18n.t("newsWeather.Weather.napriamokVitru"), icon: <BsCompass style={{ color: "#be90d4" }} />, variant: "arrow", cells: list.map((h) => windDirCell(h.wind_direction_10m)) },
    { key: "deg", title: i18n.t("newsWeather.Weather.hradusVitru"), icon: <BsCompass style={{ color: "#d9b8ff" }} />, unit: "°", variant: "plain", cells: list.map((h) => ({ text: h.wind_direction_10m == null ? "—" : `${Math.round(h.wind_direction_10m)}°` })) },
    {
      key: "uv", title: i18n.t("newsWeather.Weather.ufIndeks"), icon: <FaSun style={{ color: "#ffd700" }} />, variant: "skew",
      cells: list.map((h) => { const v = rowsNum(h.uv_index); return { text: v === null ? "—" : String(Math.round(v)), ...uvCellStyle(v, dark) }; }),
    },
    { key: "hum", title: i18n.t("newsWeather.Weather.volohist"), icon: <FaDroplet style={{ color: "#00ccff" }} />, unit: "%", variant: "plain", cells: list.map((h) => ({ text: rowsPercent(h.relative_humidity_2m ?? h.humidity) })) },
    { key: "clouds", title: i18n.t("newsWeather.Weather.khmarnist"), icon: <FaCloud style={{ color: "#9fb3c8" }} />, unit: "%", variant: "plain", cells: list.map((h) => ({ text: rowsPercent(h.cloud_cover) })) },
    {
      key: "pressure", title: i18n.t("newsWeather.Weather.tysk"), icon: <MdOutlineSpeed style={{ color: "#ffb36c" }} />, unit: pressureLabel(fmt.units.pressure), variant: "plain",
      cells: list.map((h) => ({ text: rowsPressure(h.pressure_msl ?? h.pressure) })),
    },
  ];
  return (
    <WeatherRows
      columns={columns}
      rows={rows}
      isDarkMode={isDarkMode}
      fit={rowsFit(effectiveHourlyViewMode)}
      maxHeight={ROWS_PHONE_MAX_HEIGHT}
      ariaLabel={i18n.t("newsWeather.Weather.pohodynnyiProhnozRiadkamy")}
      compact={rowsCompact}
      withPicker={rowsPicker}
      cardId={card.id}
      pickerOpen={rowsPickerOpen}
      pickerKey={rowsPickerKey("hourly")}
      key={rowsPickerKey("hourly")}
    />
  );
};

export default HourlyRows;
