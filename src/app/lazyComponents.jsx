import { lazy } from "react";
import { getEagerChunk, loadWeather } from "../utils/eagerChunks.js";
import { lazyWithRetry } from "../utils/lazyWithRetry.js";
import { modalLoaders } from "../utils/modalChunks.js";

//import { useSelector } from "react-redux";
// Картка погоди (~90 КБ) — окремим файлом. Телефон: після першого показу сторінки (поки вантажиться,
// на її місці WeatherCardSkeleton тієї ж висоти). ПК: уже завантажена до першого малювання (eagerChunks.js)
const LazyWeatherCard = lazy(loadWeather);
export const WeatherCardComponent = (props) => {
  const EagerWeatherCard = getEagerChunk("Weather");
  return EagerWeatherCard ? <EagerWeatherCard {...props} /> : <LazyWeatherCard {...props} />;
};

// Довідник авторів (~10 КБ gzip) — лише при відкритті
// Модалки: повторні спроби завантаження + попереднє завантаження з кнопок шапки (utils/modalChunks.js)
export const AuthorsDirectoryModal = lazyWithRetry(modalLoaders.authors);

const Aihelp = lazyWithRetry(() => import("../components/Aihelp/Aihelp.jsx"));
// Святкова піксельна сцена внизу сторінки (місяць, свята, Доміно й Кейт) — окремим файлом
export const PixelFestiveFooter = lazyWithRetry(() => import("../components/PixelFestive/PixelFestiveFooter.jsx"));
export const SiteFooter = lazyWithRetry(() => import("../components/Footer/SiteFooter.jsx"));
export const ShopModal = lazyWithRetry(modalLoaders.shop);
export const OtherCitiesWeather = lazyWithRetry(() => import("../components/Weather/OtherCitiesWeather.jsx"));
export const CityRecords = lazyWithRetry(() => import("../components/Weather/CityRecords.jsx"));
export const InformerBanner = lazyWithRetry(() => import("../components/Weather/InformerBanner.jsx"));
export const InformerModal = lazyWithRetry(() => import("../components/Modals/InformerModal.jsx"));

export const Modal = lazyWithRetry(modalLoaders.register);
export const UserSettingsModal = lazyWithRetry(modalLoaders.settings);
export const TermsModal = lazyWithRetry(modalLoaders.help);
export const HolidayPickerModal = lazyWithRetry(() => import("../components/Modals/HolidayPickerModal.jsx"));
