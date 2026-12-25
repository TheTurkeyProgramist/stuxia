import { useEffect, useCallback, useRef } from "react";
import {
  notifyWeatherHazardsLocal, isWeatherAlertsEnabled, isCardWeatherAlertsOn,
} from "../../utils/emergencyAlerts.js";
import {
  REFRESH_RETRY_MS, applyLightCurrent, buildLightCurrentUrl, pickRefreshKind,
} from "../../utils/weatherRefresh.js";
import { findServerCity } from "../../utils/serverCities.js";
import { fetchServerNow } from "../../utils/serverWeather.js";
import { isPushSubscribed } from "../../utils/pushNotifications.js";
import axios from "axios";
import { analyzeSearchQuery } from "../../utils/searchAnalyzer.js";
import {
  findCityInDatabase, getCitySeoLocalized, getCityPagePath,
} from "../../utils/citiesDatabase.js";
import i18n from "../../i18n/i18n.js";
import { getWeatherIcon } from "../../utils/weatherText.js";
import { blendCurrentWithConsensus } from "../../utils/weatherConsensus";
import { readCachedConsensus } from "./weatherSources.js";
import { notifyWeatherSummary, getWeatherIconSymbol } from "./weatherSummary.jsx";
import {
  WEATHER_CAROUSEL_JUMP_EVENT, getLastActiveWeatherCardId, WEATHER_ACTIVE_CARD_EVENT,
} from "../../components/WeatherCarousel/weatherCarouselEvents.js";

// Оновлення карток за розкладом: повне, легке «зараз» і перевірка небезпек; вхід із пошуковика
export const useWeatherRefresh = ({
  getInitialLocation, fetchWeather, isHydrated, calculateSecondsUntilNextHour, setWeatherCards,
  weatherCardsRef, appHiddenAtRef,
}) => {
  const handleRefreshCard = useCallback(
    (card) => {
      card.isMain ? getInitialLocation() : fetchWeather(card, false);
    },
    [getInitialLocation, fetchWeather],
  );

  // ── Економне автооновлення (utils/weatherRefresh.js) ──
  // Легке оновлення: лише «зараз» — 1 «виклик» Open-Meteo замість 6,84 за повний прогноз.
  // Змішуємо з консенсусом моделей із кешу (без мережі), прогноз на години й дні не чіпаємо.
  const refreshCurrentLight = useCallback(
    async (card) => {
      const lat = Number(card?.lat);
      const lon = Number(card?.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
        handleRefreshCard(card);
        return;
      }
      try {
        const serverSlug = findServerCity(lat, lon)?.slug;
        const [serverNow, consensus] = await Promise.all([
          serverSlug ? fetchServerNow(serverSlug) : null,
          readCachedConsensus(lat, lon),
        ]);
        // Серверне місто — «зараз» з нашого сервера; не вдалося — напряму (1 «виклик» відвідувача)
        const own =
          serverNow ||
          (await axios.get(buildLightCurrentUrl(lat, lon), { timeout: 10000 })).data?.current;
        if (!own) return;
        const { current, tempSpread } = blendCurrentWithConsensus(own, consensus);
        const now = Date.now();
        const decorate = (code, isDay) => ({
          iconPlaceholder: getWeatherIcon(code, isDay),
          iconSymbol: getWeatherIconSymbol(code, isDay),
        });
        setWeatherCards((prev) =>
          prev.map((c) =>
            c.id === card.id
              ? applyLightCurrent(c, current, {
                  now,
                  tempSpread: consensus ? tempSpread : undefined,
                  decorate,
                })
              : c,
          ),
        );
        notifyWeatherSummary(card.locationName || i18n.t("ui.App.vashaLokatsiia"), current);
      } catch (error) {
        console.warn("Легке оновлення погоди не вдалося:", error?.message);
      }
    },
    [handleRefreshCard],
  );

  // Картка, яку зараз видно в каруселі, і картка короткої погоди під пошуком
  const activeCardIdRef = useRef(null);
  const quickWeatherCardIdRef = useRef(null);
  // Коли востаннє смикали картку (id → мс): не частіше REFRESH_RETRY_MS, навіть після помилки
  const refreshAttemptRef = useRef(new Map());

  // Оновлює картку, лише якщо дані застаріли: повністю (раз на ~3 год, нова доба) або «зараз»
  const refreshIfStale = useCallback(
    (card) => {
      if (!card) return null;
      const now = Date.now();
      const kind = pickRefreshKind(card, now);
      if (!kind) return null;
      const key = String(card.id);
      if (now - (refreshAttemptRef.current.get(key) || 0) < REFRESH_RETRY_MS) return null;
      refreshAttemptRef.current.set(key, now);
      if (kind === "full") handleRefreshCard(card);
      else refreshCurrentLight(card);
      return kind;
    },
    [handleRefreshCard, refreshCurrentLight],
  );

  // Решта карток оновиться, коли до неї догортають (подія з каруселі)
  const getVisibleCards = useCallback(() => {
    const cards = weatherCardsRef.current;
    const ids = new Set(
      [activeCardIdRef.current, quickWeatherCardIdRef.current].filter((v) => v != null).map(String),
    );
    const visible = cards.filter((c) => ids.has(String(c.id)));
    return visible.length ? visible : cards.slice(0, 1);
  }, []);

  // Картки, які зараз не оновлювались повністю, все одно стережемо від небезпечної погоди —
  // одним запитом на всі: 2 змінні на 7 годин = 1 «виклик» на місто (як серверний sendAlerts).
  // Пристрій із push стереже сервер — тоді нічого не робимо.
  const checkHazardsCheaply = useCallback(async (cards) => {
    if (!isWeatherAlertsEnabled() || isPushSubscribed()) return;
    const list = cards.filter(
      (c) =>
        isCardWeatherAlertsOn(c.id) && Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lon)),
    );
    if (list.length === 0) return;
    try {
      const lats = list.map((c) => Number(c.lat).toFixed(2)).join(",");
      const lons = list.map((c) => Number(c.lon).toFixed(2)).join(",");
      const res = await axios.get(
        `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}` +
          "&hourly=weather_code,wind_gusts_10m&wind_speed_unit=ms&timezone=GMT&forecast_hours=7",
        { timeout: 10000 },
      );
      const data = Array.isArray(res.data) ? res.data : [res.data];
      list.forEach((c, i) => {
        if (!data[i]?.hourly) return;
        notifyWeatherHazardsLocal({
          cardId: c.id,
          placeName: c.locationName || i18n.t("ui.App.vashaLokatsiia"),
          hourly: data[i].hourly,
          utcOffsetSeconds: 0,
        }).catch(() => {});
      });
    } catch (error) {
      console.warn("Перевірка небезпечної погоди не вдалася:", error?.message);
    }
  }, []);

  // Щогодини й після повернення на вкладку: видимі картки — за потреби; решта — лише небезпека
  const runScheduledRefresh = useCallback(() => {
    const fullIds = new Set();
    getVisibleCards().forEach((card) => {
      if (refreshIfStale(card) === "full") fullIds.add(String(card.id));
    });
    checkHazardsCheaply(weatherCardsRef.current.filter((c) => !fullIds.has(String(c.id))));
  }, [getVisibleCards, refreshIfStale, checkHazardsCheaply]);

  // 1. Початкове завантаження локації
  useEffect(() => {
    // GPS-картку і так зараз запитуємо — перевірка «чи застаріло» не має дублювати запит
    refreshAttemptRef.current.set("main-card", Date.now());
    getInitialLocation();
  }, [getInitialLocation]);

  // 1.5. Аналіз пошукового запиту під капотом ("погода конотоп" -> індекс 0 + автоскрол)
  useEffect(() => {
    if (!isHydrated) return;
    const analysis = analyzeSearchQuery(
      window.location.search,
      window.location.hash,
      window.location.pathname,
    );
    if (analysis.isSearchEntry && analysis.cityName) {
      const city = analysis.cityData;

      // Динамічне оновлення заголовка та мета-опису. Для міст із бази — ті самі тексти,
      // що й у статичній сторінці /pohoda/<slug>/ чи /en/<slug>/ (getCitySeoLocalized),
      // щоб Google бачив один заголовок. Мова — з адреси (для ?q=… — українська, як було)
      const dbCity = findCityInDatabase(analysis.cityName);
      const pageLang = analysis.pageLang || "uk";
      const seo = dbCity
        ? getCitySeoLocalized(dbCity, pageLang, (key, vars) => i18n.t(`seo.cityPage.${key}`, vars))
        : null;
      document.title =
        seo?.title || i18n.t("ui.App.pohodaVMistiTochnyi", { cityName: analysis.cityName });
      const metaDesc = document.querySelector('meta[name="description"]');
      if (metaDesc) {
        metaDesc.setAttribute(
          "content",
          seo?.description ||
            i18n.t("ui.App.tochnyiProhnozPohodyV", { cityName: analysis.cityName })
        );
      }

      // Канонічне посилання та розширена мікророзмітка Schema.org для Google
      let canonical = document.querySelector('link[rel="canonical"]');
      if (canonical) {
        // Для міст із бази — статична сторінка /pohoda/<slug>/ (її і індексує Google)
        // Адреса пошуку однакова для всіх мов — не перекладається
        const seoSearchUrl = `https://stuxia.com/?q=погода+${encodeURIComponent(analysis.cityName.toLowerCase())}`;
        canonical.setAttribute(
          "href",
          dbCity ? `https://stuxia.com${getCityPagePath(dbCity, pageLang)}` : seoSearchUrl
        );
      }

      let jsonLd = document.getElementById("city-jsonld");
      if (!jsonLd) {
        jsonLd = document.createElement("script");
        jsonLd.id = "city-jsonld";
        jsonLd.type = "application/ld+json";
        document.head.appendChild(jsonLd);
      }
      jsonLd.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Place",
        "name": analysis.cityName,
        "description": seo?.heading || i18n.t("ui.App.tochnyiProhnozPohodyV2", { cityName: analysis.cityName }),
        "address": {
          "@type": "PostalAddress",
          "addressCountry": "UA",
          "addressLocality": analysis.cityName
        }
      });

      fetchWeather(
        city.lat !== null
          ? { id: city.id, fullName: city.fullName, lat: city.lat, lon: city.lon }
          : city.name,
        false,
        city.lat,
        city.lon,
        true // insertAtFirst = true (індекс 0, для першості)
      );

      // Карусель лишає активною стару (GPS) картку, тож після появи картки міста
      // переходимо на неї явно; чекаємо, поки вона з'явиться в стані
      let jumpTries = 0;
      const jumpTimer = setInterval(() => {
        jumpTries += 1;
        if (weatherCardsRef.current.some((c) => c.id === city.id)) {
          clearInterval(jumpTimer);
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent(WEATHER_CAROUSEL_JUMP_EVENT, { detail: { id: city.id } }));
          }, 150);
        } else if (jumpTries > 50) {
          clearInterval(jumpTimer);
        }
      }, 200);

      // Автоскрол до картки погоди
      setTimeout(() => {
        const weatherEl = document.getElementById("weather");
        if (weatherEl) {
          weatherEl.scrollIntoView({ behavior: "smooth" });
        }
      }, 700);
    }
  }, [isHydrated, fetchWeather]);

  // 2. Видима картка: під час запуску і щоразу, коли в каруселі гортнули на іншу.
  // Застарілі дані (нова доба, понад ~3 год, старий формат) — повне оновлення, понад годину —
  // лише «зараз». Невидимі картки не чіпаємо, доки до них не догортають.
  useEffect(() => {
    if (!isHydrated) return undefined;
    activeCardIdRef.current = getLastActiveWeatherCardId();
    getVisibleCards().forEach((card) => refreshIfStale(card));
    const handleActive = (e) => {
      activeCardIdRef.current = e.detail?.id ?? null;
      const card = weatherCardsRef.current.find(
        (c) => String(c.id) === String(activeCardIdRef.current),
      );
      if (card) refreshIfStale(card);
    };
    window.addEventListener(WEATHER_ACTIVE_CARD_EVENT, handleActive);
    return () => window.removeEventListener(WEATHER_ACTIVE_CARD_EVENT, handleActive);
  }, [isHydrated, getVisibleCards, refreshIfStale]);

  // 3. Автоматичне оновлення кожну годину (тільки якщо вкладка активна)
  useEffect(() => {
    if (!isHydrated) return;

    let prevRemaining = calculateSecondsUntilNextHour();
    const timerId = setInterval(() => {
      if (document.visibilityState === "visible") {
        const remaining = calculateSecondsUntilNextHour();
        // Якщо ми перетнули межу години (було мало секунд, а стало знову близько 3600)
        if (prevRemaining <= 5 && remaining > 3590) runScheduledRefresh();
        prevRemaining = remaining;
      }
    }, 1000);

    return () => clearInterval(timerId);
  }, [isHydrated, runScheduledRefresh, calculateSecondsUntilNextHour]);

  useEffect(() => {
    if (!isHydrated) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        appHiddenAtRef.current = Date.now();
        return;
      }

      const hiddenDuration = appHiddenAtRef.current
        ? Date.now() - appHiddenAtRef.current
        : 0;
      appHiddenAtRef.current = null;

      if (hiddenDuration < 5 * 60 * 1000) return;

      // Раніше тут повністю оновлювались УСІ картки (до 10 × 9,94 «виклику» за кожне повернення)
      runScheduledRefresh();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [isHydrated, runScheduledRefresh]);

  return { handleRefreshCard, quickWeatherCardIdRef, refreshIfStale };
};
