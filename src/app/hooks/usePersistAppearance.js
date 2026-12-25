import { useEffect } from "react";
import localforage from "localforage";
import { stripSecrets } from "../../utils/passwordHash";

// Зберігає на пристрої фони головної, тему, розділи й аватар
export const usePersistAppearance = ({
  heroBgState, isHydrated, isDarkMode, sectionThemes, hiddenSections, customHolidayName,
  selectedTimezone, weatherCardLayout, loadingStrategy, user, currentAvatar, setCurrentAvatar,
}) => {
  const {
    heroBg, heroBg2, heroBg3, customHeroBgs, bgRatings, heroBgMode, slideshowInterval,
    heroBgFilterCategory, heroBgBlur, heroBgPixelation, heroBgFocal1, heroBgFocal2, heroBgFocal3,
  } = heroBgState;

  // Фони можуть бути відео-Blob'ами (до 20мб), тож кожен пишемо окремо і лише
  // коли змінився саме він — інакше кожне перемикання/слайдер перезаписував
  // усі відео в IndexedDB, і відеофон підвисав.
  useEffect(() => {
    if (isHydrated) localforage.setItem("hero_background", heroBg);
  }, [heroBg, isHydrated]);
  useEffect(() => {
    if (isHydrated) localforage.setItem("hero_background_2", heroBg2);
  }, [heroBg2, isHydrated]);
  useEffect(() => {
    if (isHydrated) localforage.setItem("hero_background_3", heroBg3);
  }, [heroBg3, isHydrated]);
  useEffect(() => {
    if (isHydrated) localforage.setItem("custom_hero_backgrounds", customHeroBgs);
  }, [customHeroBgs, isHydrated]);

  useEffect(() => {
    if (isHydrated) {
      localforage.setItem("isDarkMode", isDarkMode);
      localforage.setItem("sectionThemes", sectionThemes);
      localforage.setItem("hiddenSections", hiddenSections);
      localforage.setItem("hero_bg_ratings", bgRatings);
      localforage.setItem("hero_bg_mode", heroBgMode);
      localforage.setItem("hero_slideshow_interval", slideshowInterval);
      localforage.setItem("hero_bg_filter_category", heroBgFilterCategory);
      localforage.setItem("hero_bg_blur", heroBgBlur);
      localforage.setItem("hero_bg_pixelation", heroBgPixelation);
      localforage.setItem("hero_bg_focal1", heroBgFocal1);
      localforage.setItem("hero_bg_focal2", heroBgFocal2);
      localforage.setItem("hero_bg_focal3", heroBgFocal3);
      localforage.setItem("custom_holiday_name", customHolidayName);
      localforage.setItem("selected_timezone", selectedTimezone);
      localforage.setItem("weather_card_layout", weatherCardLayout);
      localforage.setItem("modal_loading_strategy", loadingStrategy);
    }
  }, [
    bgRatings,
    heroBgMode,
    slideshowInterval,
    heroBgFilterCategory,
    heroBgBlur,
    heroBgPixelation,
    heroBgFocal1,
    heroBgFocal2,
    heroBgFocal3,
    isHydrated,
    isDarkMode,
    sectionThemes,
    hiddenSections,
    customHolidayName,
    selectedTimezone,
    weatherCardLayout,
    loadingStrategy,
  ]);

  useEffect(() => {
    if (user?.fastClicks) {
      document.body.classList.add("fast-clicks-enabled");
    } else {
      document.body.classList.remove("fast-clicks-enabled");
    }
  }, [user?.fastClicks]);

  useEffect(() => {
    if (isHydrated) {
      if (user) {
        const nextAvatar = user.photoURL || user.avatar || currentAvatar;
        localforage.setItem("active_user", { ...stripSecrets(user), photoURL: user.photoURL || user.avatar || "" });
        if (nextAvatar) {
          setCurrentAvatar(nextAvatar);
          localforage.setItem("currentAvatar", nextAvatar);
        }
      } else {
        localforage.removeItem("active_user");
      }
    }
  }, [user, isHydrated]);
};
