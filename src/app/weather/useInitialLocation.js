import { useCallback } from "react";

// GPS-картка: геолокація, а без неї — запасне місто
export const useInitialLocation = ({ fetchWeather, isLocationEnabled, hideGpsCard }) => {
  const getInitialLocation = useCallback(() => {
    // GPS-картку вимкнено в бета-функціях: ні геолокації, ні запиту погоди
    if (hideGpsCard) return;
    if (!isLocationEnabled) {
      fetchWeather(
        {
          fullName: "Київ",
          id: "main-card",
          isFallback: true,
        },
        true,
        50.45,
        30.52,
      );
      return;
    }

    if ("geolocation" in navigator) {
      const optionsHigh = { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 };
      const optionsLow = { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 };

      const fallbackToKyiv = (err) => {
        console.warn("Geolocation failed on mobile device:", err);
        fetchWeather(
          {
            fullName: "Київ",
            id: "main-card",
            isFallback: true,
          },
          true,
          50.45,
          30.52,
        );
      };

      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeather(
            { id: "main-card" },
            true,
            position.coords.latitude,
            position.coords.longitude,
          );
        },
        () => {
          // Спробувати низьку точність (мережі/IP), якщо GPS-супутники недоступні/заблоковані на мобільному
          navigator.geolocation.getCurrentPosition(
            (position) => {
              fetchWeather(
                { id: "main-card" },
                true,
                position.coords.latitude,
                position.coords.longitude,
              );
            },
            fallbackToKyiv,
            optionsLow
          );
        },
        optionsHigh
      );
    } else {
      fetchWeather(
        {
          fullName: "Київ",
          id: "main-card",
          isFallback: true,
        },
        true,
        50.45,
        30.52,
      );
    }
  }, [fetchWeather, isLocationEnabled, hideGpsCard]);

  return { getInitialLocation };
};
