import { useEffect, useCallback, useMemo } from "react";
import { setPref, removePref } from "../../utils/prefsStore.js";
import i18n from "../../i18n/i18n.js";
import { usePrefValue } from "../../utils/betaFeatures";
import {
  QUICK_WEATHER_CITY_KEY, pickQuickWeatherCard, WEATHER_CAROUSEL_JUMP_EVENT,
} from "../../components/WeatherCarousel/weatherCarouselEvents.js";

// Коротка погода під пошуком на головному екрані
export const useQuickWeather = ({
  weatherCards, isHydrated, refreshIfStale, getInitialLocation, handleRefreshCard,
  quickWeatherCardIdRef, weatherCardsRef,
}) => {
  const quickWeatherChosenId = usePrefValue(QUICK_WEATHER_CITY_KEY, "");
  // Вибране вручну місто (якщо його картку не видалили), інакше — автоматичний вибір
  const quickWeatherCard = useMemo(
    () =>
      weatherCards.find((card) => card.current && String(card.id) === quickWeatherChosenId) ||
      pickQuickWeatherCard(weatherCards),
    [weatherCards, quickWeatherChosenId],
  );
  const quickWeatherCities = useMemo(
    () =>
      weatherCards
        .filter((card) => card.current)
        .map((card) => ({
          id: String(card.id),
          label:
            card.isMain && !card.isFallbackLocation
              ? `${card.locationName || i18n.t("ui.App.vashaLokatsiia")} (GPS)`
              : card.isMain
                ? i18n.t("ui.App.bezGps", { v0: card.locationName || "Київ" })
                : card.locationName || i18n.t("ui.App.misto"),
        })),
    [weatherCards],
  );
  // null — повернутись до автоматичного вибору (GPS → останнє додане → Київ)
  const handleSelectQuickWeatherCity = useCallback((id) => {
    if (id) setPref(QUICK_WEATHER_CITY_KEY, String(id));
    else removePref(QUICK_WEATHER_CITY_KEY);
  }, []);
  const quickWeatherCardId = quickWeatherCard?.id;
  // Коротку погоду під пошуком видно завжди — її картку теж тримаємо свіжою
  useEffect(() => {
    quickWeatherCardIdRef.current = quickWeatherCardId ?? null;
    if (!isHydrated || quickWeatherCardId == null) return;
    refreshIfStale(weatherCardsRef.current.find((c) => c.id === quickWeatherCardId));
  }, [quickWeatherCardId, isHydrated, refreshIfStale]);
  const handleOpenQuickWeather = useCallback(() => {
    document.getElementById("weather")?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (quickWeatherCardId != null) {
      window.dispatchEvent(
        new CustomEvent(WEATHER_CAROUSEL_JUMP_EVENT, { detail: { id: quickWeatherCardId } }),
      );
    }
  }, [quickWeatherCardId]);
  // «Спробувати ще» на короткій погоді: заново запитуємо GPS-картку (якщо її ще немає) і всі наявні
  const handleRetryQuickWeather = useCallback(() => {
    const cards = weatherCardsRef.current || [];
    if (!cards.some((card) => card.isMain)) getInitialLocation();
    cards.forEach((card) => handleRefreshCard(card));
  }, [getInitialLocation, handleRefreshCard]);

  return {
    quickWeatherCard, quickWeatherCities, handleSelectQuickWeatherCity, handleOpenQuickWeather,
    handleRetryQuickWeather,
  };
};
