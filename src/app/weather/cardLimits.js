import i18n from "../../i18n/i18n.js";
import { MAX_CUSTOM_WEATHER_CARDS } from "../../utils/ownLimits";

// Ліміти карток погоди: власні картки (без GPS, ownLimits.js) і нові створення на добу (лічильник у Firestore)
// Картки, що з'явились від входу за адресою (/pohoda/<місто>/): зберігаємо лише останні 4
export const MAX_URL_SEARCH_CARDS = 4;
// Бета «Вимкнути GPS-картку»: її місце можна віддати ще одній власній картці
export const maxCustomCardsFor = (hideGpsCard) =>
  hideGpsCard ? MAX_CUSTOM_WEATHER_CARDS + 1 : MAX_CUSTOM_WEATHER_CARDS;
export const cardLimitMessage = (hideGpsCard) =>
  hideGpsCard
    ? i18n.t("ui.App.mozhnaMatyNeBilshe", { v0: maxCustomCardsFor(true) })
    : i18n.t("ui.App.mozhnaMatyNeBilshe2", { MAX_CUSTOM_WEATHER_CARDS: MAX_CUSTOM_WEATHER_CARDS });
// Понад цю кількість — попередження про навантаження на пристрій
export const SOFT_CUSTOM_WEATHER_CARDS = 7;
export const MAX_DAILY_CARD_ADDITIONS = 10;
