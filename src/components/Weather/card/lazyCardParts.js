import { lazyWithRetry } from "../../../utils/lazyWithRetry.js";

// Модалки картки вантажаться лише при відкритті, а не на старті
// Вкладка «Архів» — лише коли її відкривають
const loadArchive = () => import("../WeatherArchive");
const fromArchive = (name) => lazyWithRetry(() => loadArchive().then((module) => ({ default: module[name] })));
export const WeatherArchive = fromArchive("default");
export const ArchiveStatus = fromArchive("ArchiveStatus");
export const ArchiveRecords = fromArchive("ArchiveRecords");
export const HolidayWeather = fromArchive("HolidayWeather");
// Індик у шапці картки — прикраса: довантажується окремо, місце під нього зарезервоване
export const WeatherTurkey = lazyWithRetry(() => import("../WeatherTurkey.jsx"));
// Смарт-прогноз (вкладка й повний звіт) разом із його правилами й народними прикметами — лише коли відкривають
const loadSmart = () => import("../SmartForecastTab.jsx");
export const SmartForecastTab = lazyWithRetry(loadSmart);
export const SmartReport = lazyWithRetry(() => loadSmart().then((module) => ({ default: module.SmartReport })));
export const ChartStyleModal = lazyWithRetry(() => import("../../Modals/ChartStyleModal"));
export const WeatherBgModal = lazyWithRetry(() => import("../../Modals/WeatherBgModal"));
export const CustomDatesModal = lazyWithRetry(() => import("../../Modals/CustomDatesModal"));
export const UnitsModal = lazyWithRetry(() => import("../../Modals/UnitsModal"));
export const ShareWeatherModal = lazyWithRetry(() => import("../../Modals/ShareWeatherModal"));

// Астрокалендар з astronomy-engine — окремий чанк, лише коли відкрили вкладку «Астро»
export const AstroCalendar = lazyWithRetry(() => import("../AstroCalendar.jsx"));
