import { BiLowVision, BiWind } from "react-icons/bi";
import { FiAlertTriangle } from "react-icons/fi";
import { FaDroplet, FaCloud, FaGift } from "react-icons/fa6";
import { PiThermometerFill } from "react-icons/pi";
import { GiGrassMushroom, GiMagnet, GiWaterRecycling, GiIceCube } from "react-icons/gi";
import { MdOutlineSpeed, MdAir } from "react-icons/md";
import { FaSnowflake, FaSun, FaExclamationTriangle, FaCar, FaShieldAlt } from "react-icons/fa";
import i18n from "../../../i18n/i18n.js";

/* Плитки докладного «Зараз», які можна сховати в меню ⚙ (вкладка «Вигляд»).
   Підписи беремо з наявних перекладів; двокрапку в кінці («Вологість:») прибираємо */
export const NOW_TILE_OPTIONS = [
  { key: "weather", label: "newsWeather.Weather.pohoda", Icon: FaCloud, color: "#ffd27a" },
  { key: "humidity", label: "newsWeather.Weather.volohist2", Icon: FaDroplet, color: "#38bdf8" },
  { key: "temp", label: "newsWeather.Weather.temperatura", Icon: PiThermometerFill, color: "#f97316" },
  { key: "wind", label: "newsWeather.Weather.viter", Icon: BiWind, color: "#00eeff" },
  { key: "dew", label: "newsWeather.Weather.tochkaRosy2", Icon: GiGrassMushroom, color: "#00ffcc" },
  { key: "pressure", label: "newsWeather.Weather.tysk", Icon: MdOutlineSpeed, color: "#ffb36c" },
  { key: "cloud", label: "newsWeather.Weather.khmarnist", Icon: FaCloud, color: "#c3cfdc" },
  { key: "visibility", label: "newsWeather.Weather.vydymist", Icon: BiLowVision, color: "#9fb3c8" },
  { key: "uv", label: "newsWeather.Weather.ufIndeks3", Icon: FaSun, color: "#ffd700" },
  { key: "snow", label: "newsWeather.Weather.snih2", Icon: FaSnowflake, color: "#80d4ff" },
  { key: "soil", label: "newsWeather.Weather.grunt2", Icon: GiIceCube, color: "#00cdff" },
  { key: "evap", label: "newsWeather.Weather.vyparovuvannia", Icon: GiWaterRecycling, color: "#00eeff" },
  { key: "air", label: "newsWeather.dailyTips.airTitle", Icon: MdAir, color: "#3ddc84" },
  { key: "kp", label: "newsWeather.dailyTips.kpTitle", Icon: GiMagnet, color: "#a78bfa" },
  { key: "eco", label: "newsWeather.dailyTips.ecoTitle", Icon: FaShieldAlt, color: "#3ddc84" },
  { key: "ice", label: "newsWeather.dailyTips.iceTitle", Icon: FaExclamationTriangle, color: "#ffb300" },
  { key: "car", label: "newsWeather.dailyTips.carTitle", Icon: FaCar, color: "#f59e0b" },
  { key: "holiday", label: "ui.HolidayPicker.open", Icon: FaGift, color: "#ffb36c" },
  // Плитка тривоги з'являється лише під час тривоги в області міста
  { key: "alert", label: "climateMap.styxia.dock.alerts", Icon: FiAlertTriangle, color: "#ff3b30" },
];
export const nowTileLabel = (labelKey) => i18n.t(labelKey).replace(/\s*[:：]\s*$/, "");
