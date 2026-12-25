import { useEffect, useCallback, useRef } from "react";
import localforage from "localforage";
import { loadFirebase } from "../../firebaseLazy.js";
import { sanitizeWeatherCards } from "../../utils/weatherPersistence.js";
import i18n from "../../i18n/i18n.js";
import toast from "react-hot-toast";
import {
  SETTINGS_SYNC_DAILY_LIMIT, SETTINGS_SYNC_COUNTER_KEY, SETTINGS_SYNC_PENDING_KEY,
  SETTINGS_SYNC_DEBOUNCE_MS, getTodayKey, countForToday, toDayKey, stableStringify, toFirestoreSafe,
} from "../../utils/settingsSync";
import { MAX_CUSTOM_WEATHER_CARDS } from "../../utils/ownLimits";
import {
  SOURCES_CHANGED_EVENT, readLocalSources, clearSourcesPending, mergeSourcesFromCloud,
} from "../../utils/sourcesSync";
import {
  CLOUD_LIMITS, usedTodayFromCloud, writeWithDailyCounter,
} from "../../utils/cloudCounter";
import { isUploadedBg, normalizeHeroBgMode } from "../heroBackgrounds.js";
import { withNewSections, SECTION_ORDER_STORAGE_KEY } from "../siteSections.js";
import { mergeSavedWeatherCards } from "../weather/savedCards.js";

// Картки й налаштування: збереження на пристрої та синхронізація з акаунтом (config/{uid})
export const useCloudSync = ({
  heroBgState, weatherCards, isHydrated, user, isLocationEnabled, siteSections, hiddenSections,
  weatherCardLayout, isStickyBgMode, sectionThemes, isDarkMode, userRef, setDailyCardAdditions,
  weatherCardsRef, getInitialLocation, fetchWeather, setIsDarkMode, setHiddenSections,
  setWeatherCardLayout, setIsStickyBgMode, setSectionThemes, setSiteSections, setWeatherCards,
}) => {
  const {
    heroBg, heroBg2, heroBg3, heroBgMode, customHeroBgs, bgRatings, setHeroBg, setHeroBg2,
    setHeroBg3, setHeroBgMode, setBgRatings,
  } = heroBgState;

  const lastSavedCardsKeyRef = useRef(null);
  // uid, для якого хмарні дані (config/{uid}) уже прочитано після входу
  const cloudSettingsLoadedForRef = useRef(null);
  // pushCardsToCloud оголошено нижче — беремо через ref, щоб не міняти порядок хуків
  const pushCardsToCloudRef = useRef(null);
  useEffect(() => {
    if (isHydrated) {
      const cleanWeatherCards = sanitizeWeatherCards(weatherCards);
      localforage.setItem("weather_cards", cleanWeatherCards).catch((err) => {
        console.error("weather_cards persistence failed:", err);
      });
      if (userRef.current?.uid) {
        const metadata = toFirestoreSafe(
          cleanWeatherCards.slice(0, MAX_CUSTOM_WEATHER_CARDS + 1).map((c) => ({
            id: c.id,
            isMain: c.isMain,
            locationName: c.locationName,
            lat: c.lat,
            lon: c.lon,
          })),
        );
        const uid = userRef.current.uid;
        // Пишемо лише коли змінився сам список (назви, координати, порядок),
        // а не після кожного щогодинного оновлення погоди
        const metadataKey = `${uid}|${stableStringify(metadata)}`;
        // Поки не прочитали хмару — не затираємо картки з інших пристроїв
        if (
          metadataKey !== lastSavedCardsKeyRef.current &&
          cloudSettingsLoadedForRef.current === uid
        ) {
          lastSavedCardsKeyRef.current = metadataKey;
          pushCardsToCloudRef.current?.(uid, metadata);
        }
      }
    }
  }, [weatherCards, isHydrated]);

  // ── Синхронізація налаштувань з акаунтом: до 200 записів на добу ──
  const settingsSyncRef = useRef({ date: null, count: 0 }); // використано сьогодні
  const lastSyncedSettingsRef = useRef(null); // стабільний JSON того, що вже в хмарі
  const latestSettingsRef = useRef(null); // поточні налаштування для відправки
  const settingsSyncTimerRef = useRef(null);
  const settingsLimitToastDateRef = useRef(null);

  const pushSettingsToCloud = useCallback(async () => {
    const uid = userRef.current?.uid;
    const settings = latestSettingsRef.current;
    if (!uid || !settings) return;
    // Поки не прочитали хмарні налаштування — не затираємо їх локальними
    if (cloudSettingsLoadedForRef.current !== uid) return;

    const json = stableStringify(settings);
    if (json === lastSyncedSettingsRef.current) {
      localforage.removeItem(SETTINGS_SYNC_PENDING_KEY).catch(() => {});
      return;
    }

    const today = getTodayKey();
    const markPending = () =>
      localforage
        .setItem(SETTINGS_SYNC_PENDING_KEY, { uid, date: today })
        .catch(() => {});

    try {
      const result = await writeWithDailyCounter({
        uid,
        data: { settings },
        limitConfig: CLOUD_LIMITS.settings,
        counterRef: settingsSyncRef,
        storageKey: SETTINGS_SYNC_COUNTER_KEY,
      });
      if (result.ok) {
        lastSyncedSettingsRef.current = json;
        localforage.removeItem(SETTINGS_SYNC_PENDING_KEY).catch(() => {});
        return;
      }
      // Ліміт вичерпано — зміни лишаються на пристрої до наступної доби
      markPending();
      if (settingsLimitToastDateRef.current !== today) {
        settingsLimitToastDateRef.current = today;
        toast(
          i18n.t("ui.App.limitSynkhronizatsiiNalashtuvanNa", { SETTINGS_SYNC_DAILY_LIMIT: SETTINGS_SYNC_DAILY_LIMIT }),
          { id: "settings-sync-limit", duration: 5000 },
        );
      }
    } catch (e) {
      console.error("Firestore settings sync failed:", e);
      markPending();
    }
  }, []);

  // ── Власні стрічки й фрейми: той самий добовий ліміт, що й у налаштувань ──
  const lastSyncedSourcesRef = useRef(null);
  const pushSourcesToCloud = useCallback(async () => {
    const uid = userRef.current?.uid;
    // Спершу треба прочитати акаунт, щоб не затерти списки з інших пристроїв
    if (!uid || cloudSettingsLoadedForRef.current !== uid) return;
    try {
      const data = await readLocalSources();
      const json = `${uid}|${stableStringify(data)}`;
      if (json === lastSyncedSourcesRef.current) {
        clearSourcesPending();
        return;
      }
      const result = await writeWithDailyCounter({
        uid,
        data,
        limitConfig: CLOUD_LIMITS.settings,
        counterRef: settingsSyncRef,
        storageKey: SETTINGS_SYNC_COUNTER_KEY,
      });
      if (result.ok) {
        lastSyncedSourcesRef.current = json;
        clearSourcesPending();
        return;
      }
      toast(
        i18n.t("ui.App.limitSynkhronizatsiiNalashtuvanNa", { SETTINGS_SYNC_DAILY_LIMIT: SETTINGS_SYNC_DAILY_LIMIT }),
        { id: "settings-sync-limit", duration: 5000 },
      );
    } catch (e) {
      // Позначка pending лишилась — відправиться з наступною зміною або входом
      console.error("Firestore sources sync failed:", e);
    }
  }, []);

  useEffect(() => {
    let timer = null;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(pushSourcesToCloud, SETTINGS_SYNC_DEBOUNCE_MS);
    };
    window.addEventListener(SOURCES_CHANGED_EVENT, schedule);
    return () => {
      window.removeEventListener(SOURCES_CHANGED_EVENT, schedule);
      clearTimeout(timer);
    };
  }, [pushSourcesToCloud]);

  // ── Синхронізація списку карток погоди: до 100 записів на добу ──
  const cardsSyncRef = useRef({ date: null, count: 0 });
  const pushCardsToCloud = useCallback(async (uid, metadata) => {
    try {
      const result = await writeWithDailyCounter({
        uid,
        data: { savedWeatherCards: metadata },
        limitConfig: CLOUD_LIMITS.cards,
        counterRef: cardsSyncRef,
      });
      if (!result.ok) {
        // Картки й так збережені на пристрої; в акаунт підуть з наступною зміною
        lastSavedCardsKeyRef.current = null;
        console.warn("Ліміт синхронізації карток погоди на сьогодні вичерпано");
      }
    } catch (e) {
      lastSavedCardsKeyRef.current = null;
      console.error("Firestore cards sync failed:", e);
    }
  }, []);
  pushCardsToCloudRef.current = pushCardsToCloud;

  useEffect(() => {
    const syncFromFirestore = async () => {
      if (userRef.current?.uid && isHydrated) {
        try {
          const { db, doc, getDoc } = await loadFirebase();
          const userDocRef = doc(db, "config", userRef.current.uid);
          const userDoc = await getDoc(userDocRef);
          const cloudData = userDoc.exists() ? userDoc.data() : {};
          setDailyCardAdditions(
            toDayKey(cloudData.cardAdditionsAt) === getTodayKey()
              ? cloudData.cardAdditionsCount || 0
              : 0,
          );

          // Лічильник синхронізації налаштувань: беремо більший з хмари й пристрою
          const syncUid = userRef.current.uid;
          const [localSettingsCounter, settingsPending] = await Promise.all([
            localforage.getItem(SETTINGS_SYNC_COUNTER_KEY).catch(() => null),
            localforage.getItem(SETTINGS_SYNC_PENDING_KEY).catch(() => null),
          ]);
          settingsSyncRef.current = {
            date: getTodayKey(),
            count: Math.max(
              usedTodayFromCloud(cloudData, CLOUD_LIMITS.settings),
              countForToday(localSettingsCounter, syncUid),
            ),
          };
          cardsSyncRef.current = {
            date: getTodayKey(),
            count: usedTodayFromCloud(cloudData, CLOUD_LIMITS.cards),
          };
          // На пристрої є зміни, що не вмістились у ліміт, — вони новіші за хмарні
          const hasPendingSettings = settingsPending?.uid === syncUid;
          if (!cloudData.savedWeatherCards && weatherCardsRef.current.length) {
            // Перший вхід: у хмарі ще немає карток — вивантажуємо локальні.
            pushCardsToCloud(
              syncUid,
              toFirestoreSafe(
                weatherCardsRef.current
                  .slice(0, MAX_CUSTOM_WEATHER_CARDS + 1)
                  .map((c) => ({
                    id: c.id,
                    isMain: c.isMain,
                    locationName: c.locationName,
                    lat: c.lat,
                    lon: c.lon,
                  })),
              ),
            );
          }
          if (userDoc.exists()) {
            const data = userDoc.data();
            if (data.savedWeatherCards) {
              const cloudCards = data.savedWeatherCards;
              const newCards = cloudCards.filter(
                (cc) => !weatherCardsRef.current.some((lc) => lc.id === cc.id),
              );
              newCards.forEach((c) => {
                if (c.isMain) {
                  getInitialLocation();
                } else {
                  fetchWeather(
                    {
                      id: c.id,
                      fullName: c.locationName,
                      lat: c.lat,
                      lon: c.lon,
                    },
                    false,
                    c.lat,
                    c.lon,
                  );
                }
              });
            }
            if (data.settings) {
              // Запам'ятовуємо, що вже лежить у хмарі, щоб не перезаписувати те саме
              lastSyncedSettingsRef.current = stableStringify(data.settings);
            }
            if (data.settings && !hasPendingSettings) {
              const s = data.settings;
              if (s.isDarkMode !== undefined) setIsDarkMode(s.isDarkMode);
              if (s.hiddenSections) setHiddenSections(s.hiddenSections);
              if (s.weatherCardLayout)
                setWeatherCardLayout(s.weatherCardLayout);
              if (s.siteSections) {
                setSiteSections(
                  withNewSections(s.siteSections.filter((section) => section.key !== "fanart")),
                );
              }
              if (s.isStickyBgMode !== undefined)
                setIsStickyBgMode(s.isStickyBgMode);
              if (s.sectionThemes) setSectionThemes(s.sectionThemes);
              // Завантажені фони (і старі записи з ними) з Firestore не беремо
              if (s.heroBg && !isUploadedBg(s.heroBg)) setHeroBg(s.heroBg);
              if (s.heroBg2 && !isUploadedBg(s.heroBg2)) setHeroBg2(s.heroBg2);
              if (s.heroBg3 && !isUploadedBg(s.heroBg3)) setHeroBg3(s.heroBg3);
              if (s.heroBgMode) setHeroBgMode(normalizeHeroBgMode(s.heroBgMode));
              if (s.bgRatings) {
                // Оцінки завантажених фонів зберігаються лише локально
                setBgRatings((prev) => ({
                  ...Object.fromEntries(
                    Object.entries(prev || {}).filter(([src]) => isUploadedBg(src)),
                  ),
                  ...Object.fromEntries(
                    Object.entries(s.bgRatings).filter(([src]) => !isUploadedBg(src)),
                  ),
                }));
              }
            }
          }

          // Хмару прочитано — тепер можна відправляти зміни. Якщо на пристрої
          // лишились невідправлені зміни (або в хмарі ще нічого немає), шлемо їх.
          cloudSettingsLoadedForRef.current = syncUid;
          if (hasPendingSettings || !cloudData.settings) {
            pushSettingsToCloud();
          }
          if (await mergeSourcesFromCloud(syncUid, cloudData)) await pushSourcesToCloud();
        } catch (e) {
          console.error("Error syncing from Firestore:", e);
        }
      }
    };
    syncFromFirestore();
  }, [user, isHydrated]);

  useEffect(() => {
    const hydrateWeatherCards = async () => {
      try {
        const savedCards = await localforage.getItem("weather_cards");
        if (savedCards) {
          setWeatherCards((prev) => mergeSavedWeatherCards(prev, savedCards));
        }
      } catch (error) {
        console.error("weather_cards hydration failed:", error);
      }
    };

    if (isHydrated) {
      hydrateWeatherCards();
    }
  }, [isHydrated]);

  useEffect(() => {
    if (isHydrated) {
      localforage.setItem("isLocationEnabled", isLocationEnabled);
      localforage.setItem(SECTION_ORDER_STORAGE_KEY, siteSections);
      localforage.setItem("hiddenSections", hiddenSections);
      localforage.setItem("weatherCardLayout", weatherCardLayout);
      localforage.setItem("isStickyBgMode_v2", isStickyBgMode);
      localforage.setItem("sectionThemes", sectionThemes);
      localforage.setItem("isDarkMode", isDarkMode);

      if (userRef.current?.uid) {
        const uid = userRef.current.uid;
        const syncableBg = (src) =>
          isUploadedBg(src, customHeroBgs) ? null : src;
        const syncableRatings = Object.fromEntries(
          Object.entries(bgRatings || {}).filter(
            ([src]) => !isUploadedBg(src, customHeroBgs),
          ),
        );
        const settings = {
          isDarkMode,
          hiddenSections,
          weatherCardLayout,
          siteSections,
          isStickyBgMode,
          sectionThemes,
          heroBg3: syncableBg(heroBg3),
          heroBgMode,
          bgRatings: syncableRatings,
        };
        // У випадковому режимі фон міняється сам кожні кілька секунд —
        // таку зміну не синхронізуємо (лишаємо в хмарі останній обраний вручну)
        if (heroBgMode !== "random") {
          settings.heroBg = syncableBg(heroBg);
          settings.heroBg2 = syncableBg(heroBg2);
        }
        latestSettingsRef.current = toFirestoreSafe(settings);
        // Кілька швидких змін поспіль — один запис (і одна позиція в добовому ліміті)
        clearTimeout(settingsSyncTimerRef.current);
        settingsSyncTimerRef.current = setTimeout(() => {
          if (userRef.current?.uid === uid) pushSettingsToCloud();
        }, SETTINGS_SYNC_DEBOUNCE_MS);
      }
    }
  }, [
    isLocationEnabled,
    siteSections,
    hiddenSections,
    weatherCardLayout,
    isStickyBgMode,
    sectionThemes,
    isDarkMode,
    heroBg,
    heroBg2,
    heroBg3,
    heroBgMode,
    customHeroBgs,
    bgRatings,
    isHydrated,
  ]);
};
