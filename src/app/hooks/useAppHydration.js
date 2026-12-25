import { useEffect } from "react";
import localforage from "localforage";
import { relocalizeCard } from "../../utils/weatherText.js";
import {
  normalizeHeroBgMode, mergeFanArtBackgrounds, MIN_SLIDESHOW_INTERVAL,
} from "../heroBackgrounds.js";
import { SECTION_ORDER_STORAGE_KEY, withNewSections } from "../siteSections.js";
import { mergeSavedWeatherCards } from "../weather/savedCards.js";

// Збережені на пристрої налаштування → стан застосунку (один раз на старті)
export const useAppHydration = ({
  heroBgState, bgMusicState, setIsDarkMode, setIsStickyBgMode, setSectionThemes, setHiddenSections,
  setUser, setCurrentAvatar, setSelectedTimezone, setLockFiltersInFs, setInitialBgPosition,
  setIsLocationEnabled, hadCardsBeforeRef, setWeatherCards, setHideDeleteModalUntil,
  setCustomHolidayName, setWeatherCardLayout, setIsHydrated, setSiteSections, setIsUpdatePending,
}) => {
  const {
    setHeroBg, setHeroBg2, setHeroBg3, setHeroBgMode, setHeroBgBlur, setHeroBgPixelation,
    setHeroBgFocal1, setHeroBgFocal2, setHeroBgFocal3, setIsHeroBgHydrated, setCustomHeroBgs,
    setSlideshowInterval, setHeroBgFilterCategory,
  } = heroBgState;
  const {
    setBgMusicEnabled, setAutoMuteBgMusic, setBgMusicSource, setCustomBgTracks, setBgMusicVolume,
    setSfxVolume, setBgMusicSpeed, setBgMusicMode, setBgMusicShuffle, setActiveBgTrackId,
    setLibraryBgSettings,
  } = bgMusicState;

  // Гідратація даних з localforage
  useEffect(() => {
    const hydrate = async () => {
      try {
        // Тема й фон головної — першими й одним запитом: поки їх не прочитано, Hero фон не малює.
        // Раніше фон читався через ~1 с після старту (після десятків інших налаштувань):
        // спершу видно стандартний фон, потім чорний кадр, поки вантажився свій, і лише тоді він
        const [
          savedDarkMode,
          savedStickyBgMode,
          legacyStickyBgMode,
          savedHeroBg,
          savedHeroBg2,
          savedHeroBg3,
          savedMode,
          savedBlur,
          savedPixelation,
          savedFocal1,
          savedFocal2,
          savedFocal3,
        ] = await Promise.all(
          [
            "isDarkMode",
            "isStickyBgMode_v2",
            "isStickyBgMode",
            "hero_background",
            "hero_background_2",
            "hero_background_3",
            "hero_bg_mode",
            "hero_bg_blur",
            "hero_bg_pixelation",
            "hero_bg_focal1",
            "hero_bg_focal2",
            "hero_bg_focal3",
          ].map((key) => localforage.getItem(key).catch(() => null)),
        );
        if (savedDarkMode !== null) setIsDarkMode(savedDarkMode);
        if (savedStickyBgMode !== null) setIsStickyBgMode(savedStickyBgMode);
        else if (legacyStickyBgMode === true) setIsStickyBgMode(true);
        if (savedHeroBg) setHeroBg(savedHeroBg);
        if (savedHeroBg2) setHeroBg2(savedHeroBg2);
        if (savedHeroBg3) setHeroBg3(savedHeroBg3);
        if (savedMode) setHeroBgMode(normalizeHeroBgMode(savedMode));
        if (savedBlur !== null) setHeroBgBlur(savedBlur);
        if (savedPixelation !== null) setHeroBgPixelation(savedPixelation);
        if (savedFocal1) setHeroBgFocal1(savedFocal1);
        if (savedFocal2) setHeroBgFocal2(savedFocal2);
        if (savedFocal3) setHeroBgFocal3(savedFocal3);
        setIsHeroBgHydrated(true);

        const savedSectionThemes = await localforage.getItem("sectionThemes");
        if (savedSectionThemes) setSectionThemes(savedSectionThemes);

        const savedHidden = await localforage.getItem("hiddenSections");
        if (savedHidden) setHiddenSections(savedHidden);

        const savedUser = await localforage.getItem("active_user");
        if (savedUser) setUser(savedUser);

        const savedAvatar = await localforage.getItem("currentAvatar");
        if (savedAvatar) setCurrentAvatar(savedAvatar);

        const savedTimezone = await localforage.getItem("selected_timezone");
        if (savedTimezone) setSelectedTimezone(savedTimezone);

        const savedBgMusic = await localforage.getItem("bg_music_enabled");
        if (savedBgMusic !== null) setBgMusicEnabled(savedBgMusic);
        const savedAutoMute = await localforage.getItem("auto_mute_bg_music");
        if (savedAutoMute !== null) setAutoMuteBgMusic(savedAutoMute);
        const savedLockFilters =
          await localforage.getItem("lock_filters_in_fs");
        if (savedLockFilters !== null) setLockFiltersInFs(savedLockFilters);
        const savedBgSource = await localforage.getItem("bg_music_source");
        if (savedBgSource) setBgMusicSource(savedBgSource);
        const savedCustomBg = await localforage.getItem("custom_bg_tracks");
        if (savedCustomBg) setCustomBgTracks(savedCustomBg);
        const savedBgVolume = await localforage.getItem("bg_music_volume");
        if (savedBgVolume !== null) setBgMusicVolume(savedBgVolume);
        const savedSfxVolume = await localforage.getItem("sfx_volume");
        if (savedSfxVolume !== null) setSfxVolume(savedSfxVolume);
        const savedBgSpeed = await localforage.getItem("bg_music_speed");
        if (savedBgSpeed !== null) setBgMusicSpeed(savedBgSpeed);
        const savedPos = await localforage.getItem("bg_music_position");
        if (savedPos !== null) setInitialBgPosition(savedPos);
        const savedBgMode = await localforage.getItem("bg_music_mode");
        if (savedBgMode) setBgMusicMode(savedBgMode);
        const savedShuffle = await localforage.getItem("bg_music_shuffle");
        if (savedShuffle !== null) setBgMusicShuffle(savedShuffle);
        const savedActiveId = await localforage.getItem("active_bg_track_id");
        if (savedActiveId) setActiveBgTrackId(savedActiveId);
        const savedLibSettings = await localforage.getItem(
          "library_bg_settings",
        );
        if (savedLibSettings) setLibraryBgSettings(savedLibSettings);

        const savedLocationEnabled = await localforage.getItem("isLocationEnabled");
        if (savedLocationEnabled !== null) setIsLocationEnabled(savedLocationEnabled);

        const savedCards = await localforage.getItem("weather_cards");
        // Збережені картки є — людина не нова: пропозиція простого вигляду прийде з наступною доданою карткою
        if (Array.isArray(savedCards) && savedCards.length) hadCardsBeforeRef.current = true;
        if (savedCards) setWeatherCards((prev) => mergeSavedWeatherCards(prev, savedCards).map(relocalizeCard));

        const savedHideUntil = await localforage.getItem(
          "hideDeleteModalUntil",
        );
        if (savedHideUntil) setHideDeleteModalUntil(parseInt(savedHideUntil));

        const savedOrder = await localforage.getItem(SECTION_ORDER_STORAGE_KEY);
        if (savedOrder) {
          const filteredOrder = savedOrder.filter(
            (s) => s.key !== "aihelp" && s.key !== "fanart",
          );
          setSiteSections(withNewSections(filteredOrder));
        }

        const savedCustomBgs = await localforage.getItem(
          "custom_hero_backgrounds",
        );
        const savedFanArtImages = await localforage.getItem(
          "fanart_custom_images",
        );
        const mergedBackgrounds = mergeFanArtBackgrounds(
          savedCustomBgs,
          savedFanArtImages,
        );
        if (mergedBackgrounds.length) setCustomHeroBgs(mergedBackgrounds);
        const savedInterval = await localforage.getItem(
          "hero_slideshow_interval",
        );
        if (savedInterval !== null)
          setSlideshowInterval(Math.max(MIN_SLIDESHOW_INTERVAL, savedInterval));
        const savedHeroFilter = await localforage.getItem(
          "hero_bg_filter_category",
        );
        if (savedHeroFilter) setHeroBgFilterCategory(savedHeroFilter);

        const savedCustomHolidayName = await localforage.getItem(
          "custom_holiday_name",
        );
        if (savedCustomHolidayName)
          setCustomHolidayName(savedCustomHolidayName);

        const lastSeenVersion = await localforage.getItem(
          "last_deployed_version",
        );
        const savedLayout = await localforage.getItem("weather_card_layout");
        if (savedLayout) setWeatherCardLayout(savedLayout);

        const deployId = import.meta.env.VITE_DEPLOY_ID;
        if (deployId && lastSeenVersion !== deployId) {
          setIsUpdatePending(true);
        }

        setIsHydrated(true);
      } catch (err) {
        console.error("Помилка завантаження з localforage:", err);
        setIsHeroBgHydrated(true);
        setIsHydrated(true);
      }
    };
    hydrate();
    // Сховище «зависло» (буває в приватному режимі) — не лишаємо головну без фону
    const fallback = setTimeout(() => setIsHeroBgHydrated(true), 1500);
    return () => clearTimeout(fallback);
  }, []);
};
