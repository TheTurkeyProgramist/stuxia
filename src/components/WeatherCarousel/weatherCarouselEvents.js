// Коротка погода під пошуком → прокрутити карусель до цієї картки (detail: { id })
export const WEATHER_CAROUSEL_JUMP_EVENT = "weather-carousel-jump";
// Карусель → App: яку картку зараз видно (оновлюємо лише її, решту — коли догортають).
// Остання відома — у змінній модуля: карусель (дочірня) повідомляє раніше, ніж App підпишеться.
export const WEATHER_ACTIVE_CARD_EVENT = "weather-carousel-active";
let lastActiveWeatherCardId = null;
export const getLastActiveWeatherCardId = () => lastActiveWeatherCardId;
export const setLastActiveWeatherCardId = (id) => {
  lastActiveWeatherCardId = id;
};
// Місто, яке людина сама вибрала для короткої погоди на головному екрані (id картки)
export const QUICK_WEATHER_CITY_KEY = "quick_weather_card_id";

// Яке місто показати коротко під пошуком: справжня GPS-локація → останнє додане місто → Київ (запасна GPS-картка)
export const pickQuickWeatherCard = (cards) => {
  const ready = (cards || []).filter((card) => card?.current);
  const main = ready.find((card) => card.isMain);
  if (main && !main.isFallbackLocation) return main;
  const custom = ready.filter((card) => !card.isMain);
  if (custom.length > 0) return custom[custom.length - 1];
  return main || null;
};
