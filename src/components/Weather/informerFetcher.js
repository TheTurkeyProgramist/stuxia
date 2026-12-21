// Прев'ю інформера на сайті бере дані так само, як справжній віджет: напряму з Open-Meteo
// з браузера відвідувача. `api` ігноруємо навмисно: після гарячого оновлення Vite у браузері
// може лишитися старий клас елемента, який ще передає адресу колишнього проксі.
import { fetchWeather } from "../../../packages/stuxia-widget/src/core.js";

// eslint-disable-next-line no-unused-vars
export const siteWidgetFetcher = ({ api, ...opts }) => fetchWeather(opts);
