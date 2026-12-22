import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  useId,
  startTransition,
  lazy,
  Suspense,
} from "react";
import { removeBootBg } from "../../utils/bootBg.js";
import { FaSun } from "react-icons/fa";
import { BsMoonStarsFill, BsLightningChargeFill } from "react-icons/bs";
import { createPortal } from "react-dom";
// Мапа вибору точки вантажиться лише коли її відкрили
const MapPicker = lazy(() => import("./MapPicker.jsx"));
import { FaTemperatureArrowUp } from "react-icons/fa6";
import { FaSnowflake, FaWind } from "react-icons/fa";
import { FaMapLocationDot } from "react-icons/fa6";
import planes from "../../media/third-party/services/planes.webp";
import castle from "../../media/backgrounds/scenes/turkey-in-dragon-museum.webp"
import {
  FiClock,
  FiDownload,
  FiDroplet,
  FiGrid,
  FiImage,
  FiRefreshCw,
  FiRotateCw,
  FiSearch,
  FiShuffle,
  FiSun,
  FiUploadCloud,
  FiVideo,
  FiX,
  FiZap,
  FiZoomIn,
} from "react-icons/fi";
import styled, { keyframes, css } from "styled-components";
import { AnimatePresence, motion } from "framer-motion";
import { useSelector, useDispatch } from "react-redux";
import {
  MdAccessTime,
  MdMore,
  MdSearch,
  MdWallpaper,
  MdAutoAwesome,
  MdTranslate,
  MdLocationCity,
  MdExplore,
  MdCheck,
  MdCheckCircle,
  MdErrorOutline,
  MdWarningAmber,
  MdSync,
  MdClose,
  MdExpandMore,
  MdSearchOff,
  MdMap,
  MdWifiOff,
} from "react-icons/md";
import { useTranslation, Trans } from "react-i18next";
import {
  addCustomDay,
  removeCustomDay,
} from "../../features/counter/Counter.js";
import localforage from "localforage";
import herotext from "../../media/brand/wordmark-stykhiia.webp";
import faded from "../../media/backgrounds/scenes/resort.webp";
import { DEFAULT_BGS, DEFAULT_HERO_BG, MOBILE_CONTAIN_BGS } from "./defaultBgs";
import { HeroVersionBadge } from "./HeroCredits";
import QuickWeather, { ADD_CITY_OPTION } from "./QuickWeather.jsx";
import { lazyWithRetry } from "../../utils/lazyWithRetry.js";
import { ModalSuspense } from "../Loader/ModalLoading.jsx";
import { modalLoaders, prefetchModal, prefetchProps } from "../../utils/modalChunks.js";
import { OPEN_BG_MODAL_EVENT, OPEN_TIMEZONE_EVENT, MAP_PICKED_EVENT, STYXIA_MAP_AVAILABLE, requestMapPick } from "./heroEvents.js";
import { getEagerChunk, loadNews } from "../../utils/eagerChunks.js";
import { findCityInDatabase, UKRAINE_CITIES_40, getCityRegion } from "../../utils/citiesDatabase";
import { findServerCity } from "../../utils/serverCities";
import { searchLocalCities, sortSuggestionsByQuery } from "../../utils/citySearch";
// Новини (~120 КБ) — окремим файлом. Телефон: після першого показу сторінки, щоб не затримувати
// фон Hero (LCP). ПК: уже завантажені до першого малювання (eagerChunks.js)
const LazyNews = React.lazy(loadNews);
const News = (props) => {
  const EagerNews = getEagerChunk("News");
  // Телефон: новини (~135 карток каруселі) рендеримо, лише коли блок підходить до екрана,
  // і через startTransition — React малює їх частинами, без довгих задач (TBT у PageSpeed).
  // ПК: новини вже в першому малюванні, як і було (eagerChunks.js)
  const [isNear, setIsNear] = useState(Boolean(EagerNews));
  const placeholderRef = useRef(null);
  useEffect(() => {
    if (isNear) return undefined;
    const reveal = () => startTransition(() => setIsNear(true));
    const el = placeholderRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      reveal();
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          reveal();
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isNear]);
  if (!isNear) return <NewsLazyPlaceholder ref={placeholderRef} aria-hidden="true" />;
  return EagerNews ? <EagerNews {...props} /> : <LazyNews {...props} />;
};
// ШІ-помічник (Gemini + markdown) вантажиться лише при відкритті модалки
const React_lazy_Aihelp = lazyWithRetry(() => import("../Aihelp/Aihelp.jsx"));
import AiAttachBadges from "../AiShared/AiAttachBadges.jsx";
import toast, { Toaster } from 'react-hot-toast';
import { useTutorial } from "../DominoTutorial/TutorialContext.jsx";
import { Tooltip } from "../Tooltip/Tooltip";
import WallpaperScene, { findWallpaper } from "./WallpaperScene.jsx";
import DayNightOverlay from "./DayNightOverlay.jsx";
import { isWallpaperSrc } from "../../utils/wallpaperPrefs.js";
// Модалки вантажаться при першому відкритті, а не на старті
const TimezoneModal = lazyWithRetry(modalLoaders.timezone);
const BgModal = lazyWithRetry(() => import("./BgModal.jsx"));
const LanguageModal = lazyWithRetry(() => import("../Modals/LanguageModal.jsx"));

// true з першого разу, коли flag став true, і далі назавжди: модалка після
// першого відкриття лишається змонтованою й зберігає свій стан, як і раніше
const useOpenedOnce = (flag) => {
  const [opened, setOpened] = useState(flag);
  if (flag && !opened) setOpened(true);
  return opened || flag;
};
import { usePageActive } from "../../utils/pageActivity.js";
import { usePrefValue } from "../../utils/betaFeatures";
import { setPref } from "../../utils/prefsStore.js";
import { OPEN_HERO_MODAL_EVENT } from "../Commands/commandHost.js";

import i18n from "../../i18n/i18n.js";
const SCROLL_TO_NEW_CARD_KEY = "hero_scroll_to_new_card";
const bgCardThumbnails = {
  [faded]: {
    src: faded,
  },
};

const showThemeAlert = (message, isDarkMode) => {
  toast(message, {
    duration: 4000,
    style: {
      backgroundColor: isDarkMode ? "#0c0c0cbf" : "#fdff98bb",
      color: isDarkMode ? "#ffffff" : "#1a1a1a",
      border: "2px solid #00afce",
      borderRadius: "6px",
      boxShadow: `0 4px 12px rgba(0, 0, 0, ${isDarkMode ? "0.5" : "0.15"})`,
      fontSize: "13px",
      fontWeight: "500",
      zIndex: "10000",
      padding: "10px 16px",
      backdropFilter: "blur(4px)", // Додає приємне розмиття фону під напівпрозорим кольором
    },
    icon: <MdWarningAmber style={{ color: "#ffb300", fontSize: "18px" }} />,
  });
};
const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;
const fadeOut = keyframes`
  from { opacity: 1; }
  to { opacity: 0; }
`;
const slideIn = keyframes`
  0% { transform: translateY(100%) scale(0.5); opacity: 0; }
  100% { transform: translateY(0%) scale(1); opacity: 1; }
`;
const slideOut = keyframes`
  0% { transform: translateY(0%) scale(1); opacity: 1; }
  100% { transform: translateY(100%) scale(0.5); opacity: 0; }
`;
const fadeInContent = keyframes`
  0% { opacity: 0; }
  100% { opacity: 1; }
`;
const modeSwapIn = keyframes`
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
`;
const modeSwapAnimation = css`
  animation: ${modeSwapIn} 260ms cubic-bezier(0.22, 1, 0.36, 1) backwards;
  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
  html[data-animations-off] & {
    animation: none;
  }
`;
const HeroDiv = styled.div`
  position: relative;
  width: 100%;
  /* висота — за вмістом: фіксовані 632px після переїзду логотипа в шапку лишали порожнечу внизу */
  display: flex;
  flex-direction: column;
  /* одразу під фіксованою шапкою (48px; 0, коли вона внизу чи збоку), логотип тепер у шапці */
  justify-content: flex-start;
  padding-top: calc(var(--header-top, 48px) + 10px);
  /* мінімальний відступ від кнопок новин до першої секції (погоди) під Hero */
  padding-bottom: 4px;
  box-sizing: border-box;
  align-items: center;
  overflow: hidden;
  z-index: 1;
`;
const DelayedContent = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  gap: 5px;
  opacity: 0;
  animation: ${(props) =>
    props.$start
      ? css`
          ${fadeInContent} 1s ease-out forwards
        `
      : "none"};
  animation-delay: ${(props) => (props.$start ? "0.15s" : "0s")};
`;
// Тривалість плавної зміни слайдів (налаштування прибрано)
const SLIDESHOW_TRANSITION = 1;

const isVideoSource = (src) => {
  if (!src) return false;
  if (src instanceof Blob) return src.type.startsWith("video/");
  if (typeof src !== "string") return false;
  return (
    src.includes(".mp4") ||
    src.includes(".webm") ||
    src.includes(".ogg") ||
    src.includes(".mov") ||
    src.startsWith("data:video/") ||
    src.startsWith("blob:")
  );
};

const shuffleArray = (array) => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};





// Зворотний геокодинг без ключа (OpenStreetMap Nominatim). Повертає [] якщо поруч немає населеного пункту
// lang — мова сайту: назви населених пунктів приходять нею (якщо в OSM є переклад)
const reverseGeocode = async (lat, lon, lang = "uk") => {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=12&accept-language=${lang}`,
  );
  const data = await res.json();
  const a = data?.address;
  const name = a && (a.city || a.town || a.village || a.hamlet || a.municipality || data.name);
  if (!name) return [];
  return [{
    name,
    state: a.state || a.region,
    country: (a.country_code || "").toUpperCase(),
    lat: parseFloat(data.lat),
    lon: parseFloat(data.lon),
  }];
};

export const mergeCitySuggestions = (
  existingSuggestions = [],
  newSuggestions = [],
) => {
  const seen = new Set();
  return [...(existingSuggestions || []), ...(newSuggestions || [])].filter(
    (city) => {
      const key = `${city?.lat ?? ""}-${city?.lon ?? ""}-${city?.name ?? ""}-${city?.country ?? ""}`;
      if (!city || seen.has(key)) return false;
      seen.add(key);
      return true;
    },
  );
};

const BgLayerStyled = styled.div`
  position: ${(props) => (props.$isStickyBgMode ? "fixed" : "absolute")} !important;
  width: ${(props) => (props.$isStickyBgMode ? "100vw" : "100%")} !important;
  height: ${(props) => (props.$isStickyBgMode ? "100vh" : "100%")} !important;
  top: 0;
  left: 0;
  opacity: ${(props) => (props.$active ? 1 : 0)};
  transition:
    opacity ${(props) => props.$transition}s ease-in-out,
    position 0.5s ease,
    width 0.5s ease,
    height 0.5s ease,
    z-index 0s;
  transform: translateZ(0);
  filter: ${(props) => {
    const filters = [];
    // Притемнення, щоб деталі фону не сперечалися з текстом
    filters.push("brightness(0.65)");
    if (props.$blur > 0) filters.push(`blur(${props.$blur}px)`);
    if (props.$pixelation > 0.5) filters.push("url(#pixelate-hero)");
    return filters.join(" ");
  }};
  z-index: ${(props) => (props.$isStickyBgMode ? "-10" : "-2")} !important;
  will-change: opacity;
  backface-visibility: hidden;

  /* Телефон: фото з MOBILE_CONTAIN_BGS видно цілим, а смуги над і під ним
     заповнює розмита копія (як було на заставці завантаження) */
  .hero-bg-blur {
    display: none;
  }
  @media (max-width: 480px) {
    overflow: hidden;

    .hero-bg-blur {
      display: block;
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      filter: blur(28px) saturate(1.3) brightness(0.8);
      transform: scale(1.2);
    }
    img[data-fit-mobile="contain"] {
      position: relative;
      object-fit: contain !important;
    }
  }
`;

const AiModalBackdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 200000;
  background: rgba(0, 0, 0, 0.82);
  backdrop-filter: blur(18px) saturate(0.65);
  -webkit-backdrop-filter: blur(18px) saturate(0.65);
  display: flex;
  align-items: center;
  justify-content: center;
  animation: ${fadeIn} 180ms ease-out;
`;

// На весь екран, без рамки — як «Параметри» й «Магазин»
const AiModalContainer = styled.div`
  width: 100%;
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: ${fadeIn} 220ms ease-out;
`;

const AiModalBody = styled.div`
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background: ${(p) => (p.$isDarkMode ? "#0e0e16" : "#f8f8fc")};
`;

// Кеш blob URL для відео-рядків — зберігає між монтуваннями, уникає повторних fetch
const videoBlobCache = new Map();

const BgLayer = React.memo((props) => {
  const {
    $image,
    $active,
    $focalX,
    $focalY,
    $videoStart,
    $videoEnd,
    $transition,
    $dayNight,
    $lat,
    $lon,
  } = props;
  // { key: $image, url }
  const [blobUrl, setBlobUrl] = useState(null);
  const videoRef = useRef(null);
  const layerRef = useRef(null);
  const isVideo = isVideoSource($image);
  const [inView, setInView] = useState(true);
  // Вкладка видима, вікно у фокусі й екран не перекриває модалка
  const pageActive = usePageActive();

  // Не декодуємо відео, коли Hero поза екраном
  useEffect(() => {
    if (!isVideo) return;
    const el = layerRef.current;
    let observer;
    if (el && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        ([entry]) => setInView(entry.isIntersecting),
        { threshold: 0 },
      );
      observer.observe(el);
    }
    return () => observer?.disconnect();
  }, [isVideo]);

  const shouldPlay = $active && inView && pageActive;

  useEffect(() => {
    // Завантажені файли (картинки й відео) зберігаються як Blob — показуємо через object URL
    if ($image instanceof Blob) {
      const objectUrl = URL.createObjectURL($image);
      setBlobUrl({ key: $image, url: objectUrl });
      return () => URL.revokeObjectURL(objectUrl);
    }
    if (!isVideo) return;
    // Кешований blob URL береться прямо під час рендеру, fetch не потрібен
    if (typeof $image !== "string" || !$image || videoBlobCache.has($image)) return;
    let active = true;
    fetch($image)
      .then((res) => res.blob())
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        // НЕ відкликаємо — URL залишається в кеші для повторного використання
        videoBlobCache.set($image, objectUrl);
        if (active) setBlobUrl({ key: $image, url: objectUrl });
      })
      .catch(() => {
        if (active) setBlobUrl({ key: $image, url: $image });
      });
    return () => {
      active = false;
    };
  }, [$image, isVideo]);

  // blobUrl зберігає, для якого $image він створений: після зміни фону
  // не підставляємо у <video> старе (або вже відкликане) посилання
  const url = !isVideo
    ? typeof $image === "string"
      ? $image
      : blobUrl?.key === $image
      ? blobUrl.url
      : ""
    : typeof $image === "string" && videoBlobCache.has($image)
    ? videoBlobCache.get($image)
    : blobUrl?.key === $image
    ? blobUrl.url
    : undefined;

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;

    if (shouldPlay) {
      if ($videoStart != null && vid.currentTime < $videoStart && vid.paused) {
        vid.currentTime = $videoStart;
      }
      if (vid.paused) {
        const p = vid.play();
        if (p !== undefined) p.catch(() => {});
      }
    } else if (!vid.paused) {
      // Шар, що згасає, грає до кінця переходу — інакше кадр «замерзає»
      const delay = inView && pageActive ? ($transition || 0) * 1000 : 0;
      const timer = setTimeout(() => {
        vid.pause();
        // У відео 1–2 ключові кадри, тож продовження з середини після паузи
        // змушує декодувати все від початку (підвисання при перемиканні).
        // Неактивний слайд перемотуємо на старт — там ключовий кадр.
        if (!$active) vid.currentTime = $videoStart ?? 0;
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [shouldPlay, $active, $transition, $videoStart, url]);

  // Якщо декодер завис (час не рухається), пробуємо play(), а потім
  // перезавантажуємо джерело з того ж місця — інакше відео лишається стояти
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !shouldPlay || !url) return;
    let lastTime = vid.currentTime;
    let stuckTicks = 0;
    const timer = setInterval(() => {
      if (vid.seeking || vid.readyState === 0) return;
      if (vid.currentTime !== lastTime) {
        lastTime = vid.currentTime;
        stuckTicks = 0;
        return;
      }
      stuckTicks += 1;
      if (stuckTicks === 1) {
        vid.play()?.catch(() => {});
      } else if (stuckTicks >= 3) {
        stuckTicks = 0;
        const resumeAt = vid.currentTime;
        vid.load();
        vid.currentTime = resumeAt;
        vid.play()?.catch(() => {});
      }
    }, 1500);
    return () => clearInterval(timer);
  }, [shouldPlay, url]);

  const videoStart = $videoStart ?? 0;
  const videoEnd = $videoEnd ?? null; // null = play to natural end

  // Заглушка: якщо фон не завантажився (файл перейменовано, старий шлях зі
  // збереження чи синхронізації), показуємо стандартний «Туманний ліс»
  const [failedSrc, setFailedSrc] = useState(null);
  const hasFailed = Boolean(url) && failedSrc === url;
  // Фон не обрано або він не завантажився — стандартний «Ліс TheTurkeyStudio»
  const shownSrc = hasFailed || !url ? DEFAULT_HERO_BG : url;
  const containOnMobile = MOBILE_CONTAIN_BGS.has(shownSrc);
  // Завантажене фото (Blob) ще готується — не показуємо на мить стандартний фон замість нього
  const isUploadPending = $image instanceof Blob && !url && !hasFailed;
  const markFailed = () => {
    if (url && failedSrc !== url) {
      console.warn("Фон не завантажився, показуємо заглушку:", url);
      setFailedSrc(url);
    }
  };

  // Жива шпалера (сцена міста). Невідоме місто — показуємо заглушку
  if (isWallpaperSrc($image)) {
    const known = Boolean(findWallpaper($image));
    return (
      <BgLayerStyled ref={layerRef} data-page-bg="" {...props}>
        {known ? (
          <WallpaperScene src={$image} />
        ) : (
          <img src={DEFAULT_HERO_BG} alt={i18n.t("ui.Hero.heroiskyiFon")} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        )}
      </BgLayerStyled>
    );
  }

  if (isUploadPending) {
    return <BgLayerStyled ref={layerRef} data-page-bg="" {...props} />;
  }

  return (
    <BgLayerStyled ref={layerRef} data-page-bg="" {...props}>
      {isVideo && !hasFailed ? (
        <video
          ref={videoRef}
          src={url}
          // Відео вже в пам'яті (blob), тож наступний слайд готуємо заздалегідь,
          // а не під час його появи
          preload="auto"
          muted
          loop
          playsInline
          disablePictureInPicture
          disableRemotePlayback
          onError={markFailed}
          onCanPlay={(e) => {
            if (shouldPlay) {
              const vid = e.target;
              if (vid.paused) {
                const p = vid.play();
                if (p !== undefined) p.catch(() => {});
              }
            }
          }}
          onTimeUpdate={(e) => {
            if (!videoEnd) return;
            const t = e.target.currentTime;
            const dur = e.target.duration;
            if (videoEnd > 0 && t >= videoEnd && dur && videoEnd < dur - 0.5) {
              e.target.currentTime = videoStart;
            }
          }}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: `${$focalX}% ${$focalY}%`,
          }}
        />
      ) : (
        <>
        {containOnMobile && (
          <img
            className="hero-bg-blur"
            src={shownSrc}
            alt=""
            aria-hidden="true"
            loading={$active ? "eager" : "lazy"}
            decoding="async"
          />
        )}
        <img
          src={shownSrc}
          alt={i18n.t("ui.Hero.heroiskyiFon")}
          data-fit-mobile={containOnMobile ? "contain" : undefined}
          fetchPriority={$active ? "high" : "low"}
          loading={$active ? "eager" : "lazy"}
          decoding="async"
          onError={() => {
            // Не зациклюємось, якщо раптом не вантажиться і сама заглушка
            if (!hasFailed && url && url !== DEFAULT_HERO_BG) markFailed();
          }}
          onLoad={(e) => {
            // Одразу декодуємо картинку, щоб текстура була готова для GPU
            // до першого показу (без підвисання при зміні фону).
            const decoded = e.currentTarget.decode?.().catch(() => {});
            // Фон Hero готовий — статичний фон з index.html більше не потрібен
            if ($active) Promise.resolve(decoded).then(removeBootBg);
          }}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: `${$focalX}% ${$focalY}%`,
            display: "block",
          }}
        />
        {/* Денне фото з позначкою dayNight: тонування за сонцем і місяць для міста з картки погоди */}
        {$dayNight && !hasFailed && <DayNightOverlay config={$dayNight} lat={$lat} lon={$lon} />}
        </>
      )}
    </BgLayerStyled>
  );
});

const HeroDecor = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  position: relative;
`;

const HeroFix = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  gap: 5px;

  @media (min-width: 768px) {
    flex-direction: row;
    justify-content: start;
    gap: 0;
  }
`;
const HeroFi = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
`;
const HeroDate = styled.div`
  color: ${(props) => (props.$isDarkMode ? "#f4f7fb" : "#20242b")};
  font-size: 13px;
  text-align: right;
  font-weight: 600;
  width: 100%;
  min-height: 34px;
  box-sizing: border-box;
  background: transparent;
  padding: 4px 8px;
  border-bottom: 1px solid
    ${(props) => (props.$isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)")};
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;

  @media (max-width: 480px) {
    font-size: 11px;
    gap: 8px;
    padding: 6px 9px;
  }
`;

const SearchWrapper = styled.div`
  position: relative;
  display: flex;
  width: 100%;
  box-sizing: border-box;
  padding: 3px 3px;
  flex-direction: column;
  align-items: center;
  z-index: 99;
`;

const BrowserSearchPanel = styled.div`
  /* Вище за новини (NewsDiv: z-index 100) — інакше випадні списки пошуку
     (особливо за координатами) провалюються під блок новин */
  position: relative;
  z-index: 101;
  width: min(860px, calc(100vw - 8px));
  /* ПК: така ж ширина, як у блока новин під пошуком */
  @media (min-width: 1100px) {
    width: min(1200px, calc(100vw - 8px));
  }
  box-sizing: border-box;
  border: 1px solid
    ${(props) => (props.$isDarkMode ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.18)")};
  border-radius: 12px;
  background: ${(props) =>
    props.$isDarkMode ? "rgba(18, 22, 29, 0.96)" : "rgba(248, 250, 252, 0.97)"};
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.32);
  backdrop-filter: blur(12px);
`;

const modeIconEnter = keyframes`
  from { opacity: 0; transform: scale(0.75); }
  to { opacity: 1; transform: scale(1); }
`;

const ModePreviewIcon = styled.span`
  display: grid;
  width: 18px;
  height: 18px;
  font-size: 16px;
  flex: 0 0 18px;
  place-items: center;
  animation: ${modeIconEnter} 300ms ease both;
`;

const ModeIconBtn = styled.button`
  width: 100%;
  box-sizing: border-box;
  height: 32px;
  border-radius: 6px;
  border: none;
  background: ${(props) =>
    props.$isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)"};
  color: ${(props) => (props.$isDarkMode ? "#f2f5f8" : "#30343b")};
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-size: 13px;
  font-family: var(--font-family);
  padding: 0 8px;
  flex-shrink: 0;
  transition: background 0.2s ease;
  &:hover {
    background: ${(props) => (props.$isDarkMode ? "#353988" : "#ffcc00")};
  }
`;

// Кнопки режиму пошуку й мови — праворуч від поля вводу, однакові в обох режимах
// Іконка з підписом під нею, як у шапці сайту
const captionedButton = css`
  flex-direction: column;
  gap: 2px;
  width: 52px;
  padding: 0 1px;

  small {
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 10px;
    font-weight: 600;
    line-height: 1.2;
  }

  @media (max-width: 759px) {
    width: 40px;
  }
`;

const ModeRow = styled.div`
  display: flex;
  flex: 0 0 auto;
  gap: 4px;

  button {
    height: 46px;
    border-radius: 4px;
    font-size: 18px;
    ${captionedButton}
  }
`;

// Поле пошуку з кнопками в один ряд; список підказок розтягується на всю ширину ряду
const CitySearchRow = styled.div`
  position: relative;
  z-index: 3;
  display: flex;
  gap: 4px;
  width: 100%;
`;

const CoordinatesContainer = styled.div`
  ${modeSwapAnimation}
  display: grid;
  width: 100%;
  box-sizing: border-box;
  align-items: stretch;
  gap: 4px;
  /* завжди один ряд: поля, лінза, мапа, режим і мова */
  grid-template-columns: minmax(0, 1fr) auto auto auto;
`;

const CoordinateFields = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
`;

// Поля координат + випадний список під ними (список позиціонується відносно цього блоку)
const CoordSearchArea = styled.div`
  position: relative;
  z-index: 3;
  width: 100%;
`;

// Поле координати: той самий вигляд, що й у поля пошуку за назвою
const CoordinateInput = styled.div`
  display: flex;
  min-width: 0;

  input {
    width: 100%;
    height: 46px;
    box-sizing: border-box;
    padding: 0 10px;
    text-align: left !important;
    text-overflow: ellipsis;
    font-family: var(--font-family);
    font-size: 14px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    border-radius: 4px;
    border: 1px solid ${(p) => (p.$isDarkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.12)")};
    border-bottom: 2px solid ${(p) => (p.$isDarkMode ? "#7dd3fc" : "#0369a1")};
    background: ${(p) => (p.$isDarkMode ? "#05080c" : "#ffffff")};
    box-shadow: inset 0 2px 6px ${(p) => (p.$isDarkMode ? "rgba(0, 0, 0, 0.7)" : "rgba(0, 0, 0, 0.12)")};
    cursor: text;
    color: ${(p) => (p.$isDarkMode ? "#ffffff" : "#040404")};
    outline: none;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
    -moz-appearance: textfield;
    appearance: textfield;

    &::-webkit-outer-spin-button,
    &::-webkit-inner-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }

    &::placeholder {
      font-size: 13px;
      text-align: left;
      color: ${(p) => (p.$isDarkMode ? "#9aa6b4" : "#68717d")};
    }

    &:hover,
    &:focus {
      border-color: #a855f7;
    }

    &:focus {
      box-shadow: 0 0 8px rgba(168, 85, 247, 0.45);
    }

    &:disabled {
      opacity: 0.6;
    }

    @media (max-width: 759px) {
      padding: 0 3px;
      font-size: 11px;
      &::placeholder {
        font-size: 11px;
      }
    }
  }
`;

// «Знайти» — головна дія (градієнт); друга кнопка в тому ж ряду («Вибрати на мапі») — контурна
const CoordinateSearchButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 0;
  height: 46px;
  padding: 0 18px;
  border: 1px solid transparent;
  border-radius: 4px;
  background: linear-gradient(135deg, #00d1c1, #2f81f7);
  color: #fff;
  font-family: var(--font-family);
  font-size: 15px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(47, 129, 247, 0.18);
  transition: transform 0.15s ease, box-shadow 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;

  svg {
    font-size: 19px;
  }

  &:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 4px 10px rgba(47, 129, 247, 0.28);
  }
  &:active:not(:disabled) {
    transform: scale(0.97);
  }
  &:focus-visible {
    outline: 2px solid #00ffe5;
    outline-offset: 2px;
  }
  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
    box-shadow: none;
  }

  &[data-find],
  &[data-secondary] {
    ${captionedButton}
  }

  &[data-secondary] {
    background: ${(p) => (p.$isDarkMode === false ? "rgba(255, 255, 255, 0.92)" : "rgba(16, 21, 28, 0.82)")};
    color: ${(p) => (p.$isDarkMode === false ? "#075985" : "#7dd3fc")};
    border-color: ${(p) => (p.$isDarkMode === false ? "rgba(3, 105, 161, 0.4)" : "rgba(125, 211, 252, 0.45)")};
    box-shadow: none;
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);

    &:hover:not(:disabled) {
      border-color: #00ffe5;
      box-shadow: 0 0 0 4px rgba(0, 255, 229, 0.12);
    }
  }

`;
const SLOGAN_SEEN_KEY = "stykhiia:slogan-seen";

// Слоган під пошуком: завжди один рядок; довга версія — з 760px, коротка — на вужчих екранах
const HeroSlogan = styled.p`
  width: 100%;
  margin: 0;
  color: ${(props) => (props.$isDarkMode ? "#f4f7fb" : "#30343b")};
  font-size: 12px;
  line-height: 1.4;
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  .full {
    display: none;
  }
  @media (min-width: 760px) {
    .full {
      display: inline;
    }
    .short {
      display: none;
    }
  }
`;

const HeroFormater = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  width: 100%;
  gap: 6px;

`;

const SearchBorder = styled.svg`
  position: absolute;
  z-index: 2;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;

  g {
    opacity: 0;
  }

  rect {
    fill: none;
    stroke: url(#search-border-gradient);
    stroke-width: 1.4px;
    stroke-linecap: round;
    stroke-dasharray: 1000 0;
    filter: url(#search-border-glow);
  }
`;

const SearchContainer = styled.div`
  ${modeSwapAnimation}
  position: relative;
  display: flex;
  flex: 1 1 0;
  min-width: 0;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  background: ${(props) =>
    props.$isDarkMode ? "#10151c" : "#ffffff"};

  &:has(> input:hover) ${SearchBorder} rect,
  &:has(> input:focus) ${SearchBorder} rect {
    opacity: 1;
  }
`;

const HeroInput = styled.input`
  width: 100%;
  height: 46px;
  font-family: var(--font-family);
  font-weight: 500;
  font-size: 14px;
  color: ${(p) => (p.$isDarkMode ? "#ffffff" : "#040404")};
  padding: 0px 12px;
  background: ${(p) => (p.$isDarkMode ? "#10151c" : "#ffffff")};
  border-radius: 4px;
  border: 1px solid transparent;
  outline: none;
  box-sizing: border-box;

  &:focus {
    box-shadow: none;
  }
  &::placeholder {
    color: ${(p) => (p.$isDarkMode ? "#f3efef" : "#000000")};
  }
`;
// Кольори випадних списків пошуку за темою сайту: (темна, світла)
const listTheme = (dark, light) => (props) => (props.$isDarkMode === false ? light : dark);

// Палітра списків пошуку — системні кольори Apple (macOS / iOS), темна і світла
const UI = {
  text: listTheme("#f5f5f7", "#1d1d1f"),
  secondary: listTheme("rgba(235, 235, 245, 0.6)", "rgba(60, 60, 67, 0.6)"),
  separator: listTheme("rgba(84, 84, 88, 0.55)", "rgba(60, 60, 67, 0.16)"),
  hover: listTheme("rgba(255, 255, 255, 0.075)", "rgba(0, 0, 0, 0.045)"),
  pressed: listTheme("rgba(255, 255, 255, 0.12)", "rgba(0, 0, 0, 0.08)"),
  accent: listTheme("#0a84ff", "#007aff"),
  accentText: listTheme("#4da3ff", "#0066cc"),
  accentTint: listTheme("rgba(10, 132, 255, 0.16)", "rgba(0, 122, 255, 0.1)"),
  green: listTheme("#30d158", "#248a3d"),
  greenTint: listTheme("rgba(48, 209, 88, 0.16)", "rgba(52, 199, 89, 0.14)"),
  // Щільніше за раніше (0,8): крізь список не мають проступати новини й кнопки під ним
  glass: listTheme("rgba(14, 14, 16, 0.95)", "rgba(255, 255, 255, 0.96)"),
  bar: listTheme("rgba(28, 28, 30, 0.92)", "rgba(250, 250, 252, 0.92)"),
};

const SuggestionsList = styled.div`
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  max-height: 360px;
  overflow-y: auto;
  padding-bottom: 4px;
  border-radius: 14px;
  background: ${UI.glass};
  -webkit-backdrop-filter: saturate(160%) blur(36px);
  backdrop-filter: saturate(160%) blur(36px);
  color: ${UI.text};
  border: 0.5px solid ${listTheme("rgba(255, 255, 255, 0.14)", "rgba(0, 0, 0, 0.1)")};
  box-shadow:
    0 18px 50px ${listTheme("rgba(0, 0, 0, 0.5)", "rgba(0, 0, 0, 0.16)")},
    0 2px 8px ${listTheme("rgba(0, 0, 0, 0.3)", "rgba(0, 0, 0, 0.06)")};
  scrollbar-width: thin;
  scrollbar-color: ${listTheme("rgba(255, 255, 255, 0.28)", "rgba(0, 0, 0, 0.25)")} transparent;

  &::-webkit-scrollbar {
    width: 8px;
  }
  &::-webkit-scrollbar-track {
    background: transparent;
  }
  &::-webkit-scrollbar-thumb {
    background: ${listTheme("rgba(255, 255, 255, 0.28)", "rgba(0, 0, 0, 0.22)")};
    border: 2px solid transparent;
    background-clip: padding-box;
    border-radius: 999px;
  }

  @media (min-width: 768px) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: stretch;
    align-content: start;
    gap: 3px 4px;
    padding: 0 6px 6px;

    && > * {
      grid-column: 1 / -1;
    }
    && > [data-suggestion] {
      grid-column: auto;
      width: auto;
      margin: 0;
    }
  }
`;

// Рядок як у меню macOS: заокруглений, ледь помітна підсвітка; тонкі розділювачі з відступом
// ховаються біля рядка під курсором
const SuggestionItem = styled.button.attrs({ "data-suggestion": "" })`
  position: relative;
  flex-shrink: 0;
  width: calc(100% - 12px);
  margin: 0 6px;
  padding: 9px 12px;
  border: none;
  border-radius: 10px;
  text-align: left;
  font-family: inherit;
  font-size: 15px;
  letter-spacing: -0.01em;
  line-height: 1.3;
  color: ${UI.text};
  background: ${(p) => (p.$added ? UI.greenTint(p) : p.$exists ? UI.accentTint(p) : "transparent")};
  cursor: ${(p) => (p.$added ? "default" : "pointer")};
  transition: background-color 0.15s ease;
  -webkit-tap-highlight-color: transparent;

  & + &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 12px;
    right: 12px;
    height: 0.5px;
    background: ${UI.separator};
    transition: opacity 0.15s ease;
  }
  &:hover::before,
  &:hover + &::before,
  &:focus-visible::before,
  &:focus-visible + &::before {
    opacity: 0;
  }

  /* По два в ряд: горизонтальні розділювачі між «сусідами» не мають сенсу — кожне місто окремою плиткою */
  @media (min-width: 768px) {
    & + &::before {
      display: none;
    }
    box-shadow: inset 0 0 0 1px ${UI.separator};
  }

  @media (hover: hover) {
    &:hover {
      background: ${(p) =>
        p.$added ? UI.greenTint(p) : p.$exists ? UI.accentTint(p) : UI.hover(p)};
      ${(p) => (p.$added || p.$exists) && css`filter: brightness(1.08);`}
    }
  }
  &:active {
    background: ${(p) => (p.$added ? UI.greenTint(p) : UI.pressed(p))};
  }
  &:focus-visible {
    outline: 2px solid ${UI.accent};
    outline-offset: -2px;
  }
`;

// Мітка «Є картка» / «Додано» в підказці
const CardStatusBadge = styled.span`
  flex-shrink: 0;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.25;
  white-space: nowrap;
  letter-spacing: 0;
  color: ${(p) => (p.$added ? UI.green(p) : UI.accentText(p))};
  background: ${(p) => (p.$added ? UI.greenTint(p) : UI.accentTint(p))};
`;

const ScrollToCardLabel = styled.label`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: inherit;
  cursor: pointer;
  user-select: none;

  input {
    margin: 0;
    width: 15px;
    height: 15px;
    accent-color: #0a84ff;
    cursor: pointer;
  }
`;

// «Вибрали кілька — перегорне до останнього» під панеллю лімітів
const AddedBarHint = styled.span`
  flex-basis: 100%;
  font-size: 11px;
  font-weight: 600;
  color: ${listTheme("#ffca91", "#b45309")};
`;

// Поруч немає населених пунктів — людина сама називає свою точку
const CustomPointBox = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: calc(100% - 16px);
  box-sizing: border-box;
  margin: 0 8px 8px;
  padding: 10px;
  border-radius: 12px;
  background: rgba(255, 157, 72, 0.12);
  border: 1px solid rgba(255, 179, 108, 0.45);
  color: inherit;
  font-size: 12px;
  font-weight: 600;
  text-align: left;

  > span svg {
    vertical-align: -3px;
    margin-right: 4px;
    font-size: 16px;
    color: #ff9d48;
  }
`;

const CustomPointRow = styled.div`
  display: flex;
  gap: 6px;

  input {
    flex: 1;
    min-width: 0;
    padding: 8px 10px;
    border: 1px solid rgba(255, 179, 108, 0.5);
    border-radius: 10px;
    background: ${listTheme("#0b0f14", "#ffffff")};
    color: ${listTheme("#f4f2f2", "#0b1220")};
    font-size: 13px;
    font-family: inherit;
  }

  input::placeholder {
    color: ${listTheme("rgba(244, 242, 242, 0.5)", "rgba(11, 18, 32, 0.45)")};
  }
`;

const AddedBarActions = styled.span`
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
`;

const SuggestionRow = styled.span`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-width: 0;
`;

const SuggestionText = styled.span`
  min-width: 0;
  flex: 1;
  font-weight: 500;

  /* галочка «вже є картка / додано» перед назвою */
  > svg {
    vertical-align: -2px;
    margin-right: 4px;
    color: #30d158;
  }
`;

const CoordsLine = styled.span`
  display: inline-block;
  margin-top: 2px;
  font-size: 12px;
  font-weight: 400;
  letter-spacing: 0;
  font-variant-numeric: tabular-nums;
  color: ${UI.secondary};
`;

// Блискавка біля серверного міста: погоду готує сервер Стихії, ліміт Open-Meteo не витрачається
const ServerCityMark = styled.span`
  display: inline-flex;
  align-items: center;
  margin-left: 5px;
  vertical-align: -1px;
  color: #facc15;
  filter: drop-shadow(0 0 2px rgba(250, 204, 21, 0.45));
  svg {
    width: 0.95em;
    height: 0.95em;
  }
`;

// Пояснення нагорі списку підказок (під лімітами карток) — лише коли серед них є місто з блискавкою.
// Не <details>: його згортання браузер не анімує. Висота — через grid-template-rows 0fr ↔ 1fr,
// плавно в обидва боки без вимірювання висоти тексту.
const ServerCityNote = styled.div`
  flex-shrink: 0;
  width: calc(100% - 16px);
  box-sizing: border-box;
  margin: 6px 8px 4px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 1.45;
  background: ${listTheme("rgba(250, 204, 21, 0.1)", "rgba(250, 204, 21, 0.16)")};
  border: 1px solid ${listTheme("rgba(250, 204, 21, 0.35)", "rgba(161, 98, 7, 0.35)")};
  color: ${listTheme("#f4f2f2", "#0b1220")};

  b {
    color: ${listTheme("#fde68a", "#854d0e")};
  }
`;

const ServerCityNoteToggle = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  padding: 6px 10px;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
  border-radius: 10px;

  > svg:first-child {
    flex-shrink: 0;
    color: ${listTheme("#facc15", "#a16207")};
  }
  &:focus-visible {
    outline: 2px solid ${listTheme("#facc15", "#a16207")};
    outline-offset: -2px;
  }
`;

const ServerCityNoteMore = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 2px;
  margin-left: auto;
  font-size: 11px;
  font-weight: 600;
  opacity: 0.75;
  white-space: nowrap;

  svg {
    width: 16px;
    height: 16px;
    transition: transform 0.28s ease;
    transform: rotate(${(p) => (p.$open ? "180deg" : "0deg")});
  }
  @media (prefers-reduced-motion: reduce) {
    svg {
      transition: none;
    }
  }
`;

const ServerCityNoteBody = styled.div`
  display: grid;
  grid-template-rows: ${(p) => (p.$open ? "1fr" : "0fr")};
  opacity: ${(p) => (p.$open ? 1 : 0)};
  transition: grid-template-rows 0.28s ease, opacity 0.22s ease;

  > div {
    min-height: 0;
    overflow: hidden;
    padding: 0 10px;
  }
  p {
    margin: 0;
  }
  ul {
    margin: 4px 0 0;
    padding-left: 18px;
  }
  > div > :last-child {
    margin-bottom: 7px;
  }
  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const ServerCityNoteBox = ({ isDarkMode }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  return (
    <ServerCityNote $isDarkMode={isDarkMode}>
      <ServerCityNoteToggle
        type="button"
        $isDarkMode={isDarkMode}
        aria-expanded={open}
        aria-controls={bodyId}
        // Як і підказки: не забираємо фокус із поля пошуку
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setOpen((v) => !v)}
      >
        <BsLightningChargeFill aria-hidden="true" />
        {t("hero.server.title")}
        <ServerCityNoteMore $open={open}>
          {open ? t("hero.server.hide") : t("hero.server.more")}
          <MdExpandMore aria-hidden="true" />
        </ServerCityNoteMore>
      </ServerCityNoteToggle>
      <ServerCityNoteBody id={bodyId} $open={open} aria-hidden={!open}>
        <div>
          <p>
            <Trans i18nKey="hero.server.p1" components={{ b: <b /> }} />
          </p>
          <ul>
            <li>
              <Trans i18nKey="hero.server.li1" components={{ b: <b /> }} />
            </li>
            <li>
              <Trans i18nKey="hero.server.li2" components={{ b: <b /> }} />
            </li>
            <li>{t("hero.server.li3")}</li>
            <li>{t("hero.server.li4")}</li>
          </ul>
        </div>
      </ServerCityNoteBody>
    </ServerCityNote>
  );
};

// Той самий випадаючий список, але з анімацією появи/зникнення (framer-motion;
// вимкнені анімації сайту — MotionConfig в App.jsx — вимикають і її)
const MotionSuggestionsList = motion.create(SuggestionsList);
const LIST_MOTION = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6, pointerEvents: "none" },
  transition: { duration: 0.22, ease: "easeOut" },
};

// Пошук завершився, а міст немає: «Здається, місто «коо» не існує…»
// «Немає вашого міста чи села?» — внизу списку й у порожньому результаті пошуку
const MissingPlaceHint = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  width: calc(100% - 12px);
  box-sizing: border-box;
  margin: 4px 6px 6px;
  padding: 8px 10px;
  border: 1px dashed ${listTheme("rgba(0, 255, 229, 0.45)", "rgba(3, 105, 161, 0.5)")};
  border-radius: 10px;
  font-size: 12px;
  line-height: 1.4;
  color: ${listTheme("rgba(255, 255, 255, 0.85)", "rgba(15, 23, 42, 0.85)")};

  span {
    flex: 1 1 200px;
  }
  button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border: none;
    border-radius: 8px;
    background: #00b8a9;
    color: #001a18;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }
`;

const SearchEmptyNote = styled.div`
  display: flex;
  gap: 10px;
  align-items: flex-start;
  width: 100%;
  box-sizing: border-box;
  padding: 12px 14px;
  font-size: 13px;
  line-height: 1.45;
  color: ${listTheme("#f4f2f2", "#0b1220")};

  > svg {
    flex-shrink: 0;
    width: 22px;
    height: 22px;
    margin-top: 1px;
    color: ${(p) => (p.$error ? "#f87171" : listTheme("#ffb36c", "#c2410c")(p))};
  }
  b {
    display: block;
    margin-bottom: 2px;
    font-size: 14px;
  }
  span {
    opacity: 0.85;
  }
`;

// Скільки нових карток за добу має лишитись, щоб показати лічильник у смужці лімітів
const DAILY_LEFT_WARN = 5;

// «Погода в Конотопі» → «конотопі»: що саме шукати
const cleanCityQuery = (value) =>
  String(value || "").trim().toLowerCase().replace(/^(погода\s+(в|у)?\s*)/i, "").trim();
const renderServerCityNote = (cities, isDarkMode) =>
  cities.some((c) => findServerCity(c?.lat, c?.lon)) ? (
    <ServerCityNoteBox isDarkMode={isDarkMode} />
  ) : null;

const renderServerMark = (city, t) =>
  findServerCity(city?.lat, city?.lon) ? (
    <ServerCityMark title={t("hero.server.hint")} aria-label={t("hero.server.hint")} role="img">
      <BsLightningChargeFill aria-hidden="true" />
    </ServerCityMark>
  ) : null;

const coordSpin = keyframes`
  to { transform: rotate(360deg); }
`;

// Статус пошуку за координатами — у заголовку списку, фіксованої висоти (нічого не стрибає)
const CoordStatus = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  box-sizing: border-box;
  min-height: calc(2 * 1.4em + 12px);
  width: calc(100% - 16px);
  margin: 8px 8px 4px;
  padding: 6px 12px;
  border-radius: 12px;
  border: 1px solid transparent;
  background: ${(p) => (p.$isDarkMode === false ? "rgba(0, 0, 0, 0.04)" : "rgba(255, 255, 255, 0.05)")};
  font-size: 13px;
  font-weight: 700;
  line-height: 1.4;
  text-align: center;
  transition: background-color 0.25s ease, color 0.25s ease;
  color: ${(p) =>
    ({
      searching: p.$isDarkMode === false ? "#0369a1" : "#38bdf8",
      found: p.$isDarkMode === false ? "#15803d" : "#4ade80",
      none: p.$isDarkMode === false ? "#b45309" : "#ffb36c",
      error: p.$isDarkMode === false ? "#b91c1c" : "#ff6b6b",
    })[p.$type] || "inherit"};

  ${(p) =>
    ({
      found: "background: rgba(74, 222, 128, 0.12); border-color: rgba(74, 222, 128, 0.35);",
      searching: "background: rgba(56, 189, 248, 0.1); border-color: rgba(56, 189, 248, 0.3);",
      none: "background: rgba(255, 179, 108, 0.12); border-color: rgba(255, 179, 108, 0.35);",
      error: "background: rgba(255, 107, 107, 0.12); border-color: rgba(255, 107, 107, 0.35);",
    })[p.$type] || ""}

  svg {
    flex-shrink: 0;
    font-size: 18px;
  }

  .spin {
    animation: ${coordSpin} 1s linear infinite;
  }
`;

const CloseListButton = styled.button`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  align-self: center;
  justify-self: center;
  margin: 8px auto 6px;
  padding: 9px 22px;
  border: 1px solid ${listTheme("rgba(255, 255, 255, 0.2)", "rgba(0, 0, 0, 0.16)")};
  border-radius: 999px;
  background: ${listTheme("rgba(255, 255, 255, 0.07)", "rgba(0, 0, 0, 0.04)")};
  color: ${UI.text};
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.18s ease, border-color 0.18s ease, transform 0.15s ease, color 0.18s ease;

  svg {
    font-size: 18px;
    transition: transform 0.25s ease;
  }

  @media (hover: hover) {
    &:hover {
      border-color: #ff6b6b;
      background: rgba(255, 107, 107, 0.14);
      color: ${listTheme("#ffb3b3", "#b91c1c")};
      svg {
        transform: rotate(90deg);
      }
    }
  }
  &:active {
    transform: scale(0.95);
  }
  &:focus-visible {
    outline: 2px solid ${UI.accent};
    outline-offset: 2px;
  }
`;

// Мітка небезпечної погоди в підказці: червона — сьогодні, помаранчева — найближчі 2 дні
const DangerBadge = styled.span`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 52%;
  margin-right: 4px;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: ${(p) => (p.$level === "now" ? "#fff" : "#1a0800")};
  background: ${(p) =>
    p.$level === "now"
      ? "linear-gradient(135deg, #e5484d, #a8202a)"
      : "linear-gradient(135deg, #ffca91, #ff9d48)"};
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.18);

  svg {
    flex-shrink: 0;
    font-size: 12px;
  }

  @media (max-width: 480px) {
    padding: 3px 7px;
    font-size: 10px;
  }
`;

const DANGER_DAY_KEYS = ["today", "tomorrow", "dayAfter"];
const DANGER_REASON_ICONS = {
  heat: FaTemperatureArrowUp,
  frost: FaSnowflake,
  wind: FaWind,
  uv: FaSun,
};
const formatDangerReason = ({ type, value }, t) => {
  if (type === "heat") return t("hero.danger.heat", { value });
  if (type === "frost") return t("hero.danger.frost", { value: String(value).replace("-", "−") });
  if (type === "wind") return t("hero.danger.wind", { value });
  return t("hero.danger.uv", { value });
};

// Панель над підказками: ліміти карток, скільки міст уже додано й кнопка «Готово»
const AddedBar = styled.div`
  position: sticky;
  top: 0;
  z-index: 1;
  width: 100%;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px;
  box-sizing: border-box;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: -0.005em;
  color: ${UI.text};
  background: ${UI.bar};
  -webkit-backdrop-filter: saturate(180%) blur(20px);
  backdrop-filter: saturate(180%) blur(20px);
  border-bottom: 0.5px solid ${UI.separator};
  margin-bottom: 4px;
  padding: 8px 14px;
`;

// Кнопка-«пігулка» системного синього, як «Готово» в iOS
const DoneButton = styled.button`
  padding: 5px 14px;
  border: none;
  border-radius: 999px;
  background: ${UI.accent};
  color: #fff;
  font-family: inherit;
  font-weight: 600;
  font-size: 13px;
  cursor: pointer;
  transition: filter 0.15s ease, transform 0.1s ease;

  &:hover {
    filter: brightness(1.1);
  }
  &:active {
    transform: scale(0.97);
  }
  &:focus-visible {
    outline: 2px solid ${UI.accent};
    outline-offset: 2px;
  }
`;


// Дата й час над пошуком — натиснув і вибрав часовий пояс
const DateButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  /* «ШІ-асистент» і дата — завжди в один рядок */
  white-space: nowrap;
  padding: 3px 8px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: ${(props) => (props.$isDarkMode ? "#fbfbfb" : "#060606")};
  font-family: var(--font-family);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;

  svg {
    flex: 0 0 auto;
    font-size: 18px;
    opacity: 0.7;
  }

  &:hover,
  &[aria-expanded="true"] {
    background: ${(props) => (props.$isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)")};
  }

  &:focus-visible {
    outline: 2px solid #00afce;
    outline-offset: 2px;
  }
`;
// ШІ-асистент ліворуч від дати
const AiButton = styled(DateButton)`
  /* притиснута до лівого краю панелі, щоб дата праворуч вміщалась і не вилазила */
  margin-left: -4px;
  padding: 3px 7px 3px 5px;
  color: ${(props) => (props.$isDarkMode ? "#c4b5fd" : "#6d28d9")};
  /* рамка й тло — щоб читалось як кнопка, а не як заголовок поля пошуку */
  border: 1px solid ${(props) => (props.$isDarkMode ? "rgba(196,181,253,0.55)" : "rgba(109,40,217,0.4)")};
  background: ${(props) => (props.$isDarkMode ? "rgba(139,92,246,0.18)" : "rgba(109,40,217,0.08)")};

  svg {
    opacity: 1;
  }
`;
const LoadMoreButton = styled.button`
  flex-shrink: 0;
  width: calc(100% - 12px);
  margin: 4px 6px 2px;
  padding: 9px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: ${(p) => (p.disabled ? UI.secondary(p) : UI.accentText(p))};
  font-family: inherit;
  font-size: 14px;
  font-weight: ${(p) => (p.disabled ? 500 : 600)};
  cursor: ${(p) => (p.disabled ? "default" : "pointer")};
  transition: background-color 0.15s ease;

  @media (hover: hover) {
    &:hover:not(:disabled) {
      background: ${UI.hover};
    }
  }
  &:active:not(:disabled) {
    background: ${UI.pressed};
  }
  &:focus-visible {
    outline: 2px solid ${UI.accent};
    outline-offset: -2px;
  }
`;

// Місце під новини, поки вантажиться їхній файл: висота як у News із заголовком і
// блоком «Шукаємо цікаві новини…» (заміряно: 287px на телефоні, 291px з 768px) — без зсуву макета.
// Мінус ~32px: рядок «За сьогодні відфільтровано…» переїхав у заголовок новин
const NewsLazyPlaceholder = styled.div`
  min-height: 218px;
`;

const imageMap = {
  planes: planes,
  herotext: herotext,
  castle: castle,
  hills: DEFAULT_HERO_BG, // фото «Туманний ліс» прибрано (лишилося відео)
};

const Hero = ({
  isStickyBgMode,
  // false, поки App не прочитав збережений фон — тоді фон не малюємо зовсім
  bgReady = true,
  heroDateString,
  onAddCity,
  // (lat, lon) → картка, що вже є для цього міста, або null
  findCardForCity,
  // id картки → прогорнути до неї
  onOpenCard,
  cardLimits,
  startAnimation,
  user,
  isDarkMode,
  checkWeatherDanger,
  heroBg,
  setHeroBg,
  heroBg2,
  setHeroBg2,
  heroBg3,
  setHeroBg3,
  customHeroBgs = [],
  setCustomHeroBgs,
  heroBgMode,
  setHeroBgMode,
  bgRatings,
  setBgRatings,
  slideshowInterval,
  setSlideshowInterval,
  filterCategory,
  setFilterCategory,
  heroBgBlur,
  setHeroBgBlur,
  heroBgPixelation,
  setHeroBgPixelation,
  heroBgFocal1,
  setHeroBgFocal1,
  heroBgFocal2,
  setHeroBgFocal2,
  heroBgFocal3,
  setHeroBgFocal3,
  selectedTimezone,
  setSelectedTimezone,
  customHolidayName,
  setCustomHolidayName,
  // Картка, з якої показуємо коротку погоду під пошуком (null — ще вантажиться)
  quickWeatherCard,
  // GPS-картку вимкнено і власних карток немає — коротку погоду не показуємо
  hideQuickWeather = false,
  onOpenQuickWeather,
  quickWeatherCities,
  onSelectQuickWeatherCity,
  onRetryQuickWeather,
}) => {
  const dispatch = useDispatch();
  const { t, i18n } = useTranslation();
  // Мова назв міст у пошуку (Open-Meteo, Nominatim) — мова сайту
  const geoLang = String(i18n.language || "uk").split("-")[0];
  // «Додати інше місто…» — до пошуку; нове місто саме стане на головний екран (автовибір — останнє додане)
  const handleQuickWeatherCity = (value) => {
    if (value === ADD_CITY_OPTION) {
      onSelectQuickWeatherCity?.(null);
      setSearchMode("city");
      setTimeout(() => document.querySelector('input[name="hero-city-search"]')?.focus(), 0);
      return;
    }
    onSelectQuickWeatherCity?.(value);
  };
  const quickWeather = hideQuickWeather ? null : (
    <QuickWeather
      card={quickWeatherCard}
      cities={quickWeatherCities}
      isDarkMode={isDarkMode}
      onOpen={onOpenQuickWeather}
      onSelectCity={handleQuickWeatherCity}
      onRetry={onRetryQuickWeather}
    />
  );
  // Слоган — лише під час першого відвідування
  const [showSlogan] = useState(() => {
    try {
      return !localStorage.getItem(SLOGAN_SEEN_KEY);
    } catch {
      return true;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(SLOGAN_SEEN_KEY, "1");
    } catch {}
  }, []);
  // Слоган одним рядком під пошуком (на телефоні — коротша версія, щоб влізла в рядок)
  const slogan = showSlogan && (
    <HeroSlogan $isDarkMode={isDarkMode}>
      <span className="full">{t("hero.slogan.full")}</span>
      <span className="short">{t("hero.slogan.short")}</span>
    </HeroSlogan>
  );
  const { registerRef, isActive } = useTutorial?.() || { registerRef: () => {} };
  const customDays = useSelector((state) => state.calendar?.customDays || []);
  const [newDayInput, setNewDayInput] = useState({ date: "", reason: "" });
  const [inputValue, setInputValue] = useState("");

  useEffect(() => {
    const handleAutoKonotop = () => {
      setInputValue(i18n.t("ui.Hero.konotop"));
      setTimeout(() => {
        onAddCity({ name: i18n.t("ui.Hero.konotop"), fullName: "Конотоп, Сумська область (UA)", lat: 51.24, lon: 33.20 });
      }, 2000);
    };
    window.addEventListener("domino-auto-input-konotop", handleAutoKonotop);
    return () => window.removeEventListener("domino-auto-input-konotop", handleAutoKonotop);
  }, [onAddCity]);
  const [suggestions, setSuggestions] = useState([]);
  // Пошук завершився без жодного міста: { query, reason: "none" | "error" } або null
  const [searchEmpty, setSearchEmpty] = useState(null);
  const [limit, setLimit] = useState(3);
  const [showList, setShowList] = useState(false);
  // Навчання йде далі — список підказок пошуку закриваємо, інакше він накриває новини
  useEffect(() => {
    const close = () => setShowList(false);
    window.addEventListener("domino-close-search", close);
    return () => window.removeEventListener("domino-close-search", close);
  }, []);
  // Міста, додані з поточного списку підказок (ключ — координати); ref захищає від подвійного кліку
  const [addedCityKeys, setAddedCityKeys] = useState([]);
  const addedCityKeysRef = useRef(new Set());
  const resetAddedCities = () => {
    addedCityKeysRef.current = new Set();
    setAddedCityKeys([]);
    lastAddRef.current = null;
  };
  // Чекбокс «Прогорнути до картки» в списку підказок (запам'ятовується, типово увімкнено).
  // Гортаємо не після кожного міста, а на «Готово» — до останнього доданого
  const scrollToNewCard = usePrefValue(SCROLL_TO_NEW_CARD_KEY, "true") === "true";
  const lastAddRef = useRef(null); // { city, promise } — останнє додане з підказок місто
  const findCardForCityRef = useRef(findCardForCity);
  findCardForCityRef.current = findCardForCity;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const bgModalMounted = useOpenedOnce(isModalOpen);
  const [showTimezoneMenu, setShowTimezoneMenu] = useState(false);
  const timezoneModalMounted = useOpenedOnce(showTimezoneMenu);

  // Модалку поясів довантажуємо тихо у фоні, коли сайт уже відкрився й браузер вільний:
  // на телефоні наведення немає, а без цього перше відкриття чекало на файл кілька секунд
  useEffect(() => {
    const run = () => prefetchModal("timezone");
    const timer = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(run, { timeout: 3000 });
      else run();
    }, 4000);
    return () => window.clearTimeout(timer);
  }, []);

  // «Фон» і «Часовий пояс» тепер відкриваються з налаштувань (шестерня), а не кнопками на першому екрані
  useEffect(() => {
    const openBg = () => setIsModalOpen(true);
    const openTimezone = () => setShowTimezoneMenu(true);
    window.addEventListener(OPEN_BG_MODAL_EVENT, openBg);
    window.addEventListener(OPEN_TIMEZONE_EVENT, openTimezone);
    return () => {
      window.removeEventListener(OPEN_BG_MODAL_EVENT, openBg);
      window.removeEventListener(OPEN_TIMEZONE_EVENT, openTimezone);
    };
  }, []);
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(false);
  const languageModalMounted = useOpenedOnce(isLanguageModalOpen);
  // «Language (Мова)»: англійське слово для всіх + назва мовою сайту в дужках
  const languageButtonText =
    i18n.resolvedLanguage === "en" ? "Language" : `Language (${t("hero.language")})`;
  const [hasMore, setHasMore] = useState(true);
  const [searchMode, setSearchMode] = useState("city");
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);

  // Консоль команд: /open ai, /open language
  useEffect(() => {
    const open = (e) => {
      if (e.detail?.name === "ai") setIsAiModalOpen(true);
      if (e.detail?.name === "language") setIsLanguageModalOpen(true);
    };
    window.addEventListener(OPEN_HERO_MODAL_EVENT, open);
    return () => window.removeEventListener(OPEN_HERO_MODAL_EVENT, open);
  }, []);

  // Режим пошуку: кнопка одразу перемикає «за назвою міста» ↔ «за координатами»
  // (ШІ-асистент тепер окремою кнопкою ліворуч від часу)
  const nextModeIsCoordinates = searchMode === "city";
  const switchSearchMode = () => {
    const mode = nextModeIsCoordinates ? "coordinates" : "city";
    setSearchMode(mode);
    if (mode === "city") {
      setLatitude("");
      setLongitude("");
    } else {
      setInputValue("");
      setShowCoordinateSuggestions(false);
    }
    setSuggestions([]);
    setShowList(false);
  };

  const searchModePicker = (
    <ModeRow>
      <Tooltip
        content={nextModeIsCoordinates ? t("hero.mode.coordsTooltip") : t("hero.mode.cityTooltip")}
        isDarkMode={isDarkMode}
      >
        <ModeIconBtn
          type="button"
          onClick={switchSearchMode}
          aria-label={nextModeIsCoordinates ? t("hero.mode.toCoordsAria") : t("hero.mode.toCityAria")}
          $isDarkMode={isDarkMode}
        >
          <ModePreviewIcon key={`icon-${searchMode}`}>
            {nextModeIsCoordinates ? <FaMapLocationDot /> : <MdLocationCity />}
          </ModePreviewIcon>
          <small>{nextModeIsCoordinates ? t("hero.mode.coordsShort") : t("hero.mode.cityShort")}</small>
        </ModeIconBtn>
      </Tooltip>
    <ModeIconBtn
      type="button"
      onClick={() => setIsLanguageModalOpen(true)}
      aria-label={languageButtonText}
      title={languageButtonText}
      $isDarkMode={isDarkMode}
    >
      <ModePreviewIcon>
        <MdTranslate />
      </ModePreviewIcon>
      <small>{t("hero.language")}</small>
    </ModeIconBtn>
    </ModeRow>
  );

  // Блокування прокрутки при відкритій модалці
  useEffect(() => {
    if (isModalOpen || showTimezoneMenu || isAiModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isModalOpen, showTimezoneMenu, isAiModalOpen]);

  // Закриття по Escape
  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape" && isAiModalOpen) setIsAiModalOpen(false);
    };
    document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [isAiModalOpen]);

  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [activeLayer, setActiveLayer] = useState(1);
  const [randomBgsList, setRandomBgsList] = useState([]);
  const [randomCurrentIndex, setRandomCurrentIndex] = useState(0);
  const allBgs = useMemo(
    () => [...DEFAULT_BGS, ...(customHeroBgs || [])],
    [customHeroBgs],
  );

  const handleSelectBg = useCallback(
    (src, targetLayer = 1) => {
      const indexInQueue = randomBgsList.findIndex((item) => item.src === src);

      if (heroBgMode === "random") {
        const layerToUpdate = activeLayer === 2 ? 2 : 1;
        if (layerToUpdate === 2) {
          setHeroBg2(src);
        } else {
          setHeroBg(src);
        }
        if (indexInQueue !== -1) {
          setRandomCurrentIndex(indexInQueue);
        }
        return;
      }

      if (targetLayer === 2) {
        setHeroBg2(src);
      } else if (targetLayer === 3) {
        setHeroBg3(src);
      } else {
        setHeroBg(src);
      }
    },
    [
      activeLayer,
      heroBgMode,
      randomBgsList,
      setHeroBg,
      setHeroBg2,
      setHeroBg3,
    ],
  );
 useEffect(() => {
    if (heroBgMode === "slideshow-2" && heroBg && heroBg2) {
      setActiveLayer(1);
      const timer = setInterval(() => {
        setActiveLayer((prev) => (prev === 1 ? 2 : 1));
      }, slideshowInterval * 1000);
      return () => clearInterval(timer);
    } else if (heroBgMode === "slideshow-3" && heroBg && heroBg2 && heroBg3) {
      setActiveLayer(1);
      const timer = setInterval(() => {
        setActiveLayer((prev) => (prev === 3 ? 1 : prev + 1));
      }, slideshowInterval * 1000);
      return () => clearInterval(timer);
    } else if (heroBgMode === "random") {
      if (randomBgsList.length === 0 && allBgs.length > 0) {
        const shuffled = shuffleArray(allBgs);
        setRandomBgsList(shuffled);
        setRandomCurrentIndex(0);
        if (shuffled[0]) {
          // ЗМІНА 1: Використовуємо setHeroBg замість handleSelectBg
          setHeroBg(shuffled[0].src);
        }
        return;
      }
      if (randomBgsList.length > 0) {
        const timer = setInterval(() => {
          setRandomCurrentIndex((prevIndex) => {
            const nextIndex = (prevIndex + 1) % randomBgsList.length;
            setActiveLayer((prevLayer) => {
              const nextLayer = prevLayer === 1 ? 2 : 1;
              if (nextLayer === 1) {
                setHeroBg(randomBgsList[nextIndex].src);
              } else {
                setHeroBg2(randomBgsList[nextIndex].src);
              }
              return nextLayer;
            });
            return nextIndex;
          });
        }, slideshowInterval * 1000);
        return () => clearInterval(timer);
      }
    }
  }, [
    heroBgMode,
    allBgs,
    slideshowInterval,
    randomBgsList,
    setHeroBg,
    setHeroBg2
  ]);
  useEffect(() => {
    if (heroBgMode === "random" && allBgs.length > 0) {
      if (randomBgsList.length !== allBgs.length) {
        const shuffled = shuffleArray(allBgs);
        setRandomBgsList(shuffled);
        setRandomCurrentIndex(0);
        if (shuffled[0]) {
          handleSelectBg(shuffled[0].src);
          setActiveLayer(1);
        }
      }
    }
  }, [allBgs.length, heroBgMode]);

  const handleCloseModal = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsModalOpen(false);
      setIsClosing(false);
    }, 350);
  };
  const timezoneMenuRef = useRef(null);

  const resetBgSettings = () => {
    setHeroBgBlur(0);
    setHeroBgPixelation(0);
    setHeroBgFocal1({ x: 50, y: 50 });
    setHeroBgFocal2({ x: 50, y: 50 });
  };

  // Вибір точки на мапі: після вибору перемикаємось у режим координат і одразу шукаємо
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [autoCoordSearch, setAutoCoordSearch] = useState(false);
  const openMapPicker = (e) => {
    e?.preventDefault?.();
    e?.stopPropagation?.();
    setShowList(false);
    // Карта Стихії на сторінці: точку показують на ній, а не в модалці. Модалка — лише запасний варіант
    const mapSection = STYXIA_MAP_AVAILABLE ? document.getElementById("map") : null;
    if (mapSection) {
      requestMapPick();
      mapSection.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setIsMapOpen(true);
  };
  const handleMapPick = (lat, lon) => {
    setIsMapOpen(false);
    if (searchMode !== "coordinates") {
      setSearchMode("coordinates");
      setInputValue("");
      setSuggestions([]);
      setShowList(false);
    }
    setShowCoordinateSuggestions(false);
    setLatitude(lat.toFixed(4));
    setLongitude(lon.toFixed(4));
    setAutoCoordSearch(true);
  };

  // Точка з Карти Стихії: далі так само, як після модалки, а сторінка повертає людину до результатів пошуку
  const handleMapPickRef = useRef(handleMapPick);
  handleMapPickRef.current = handleMapPick;
  useEffect(() => {
    const onPicked = (event) => {
      handleMapPickRef.current(event.detail.lat, event.detail.lon);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener(MAP_PICKED_EVENT, onPicked);
    return () => window.removeEventListener(MAP_PICKED_EVENT, onPicked);
  }, []);

  const [coordinateSuggestions, setCoordinateSuggestions] = useState([]);
  const [showCoordinateSuggestions, setShowCoordinateSuggestions] =
    useState(false);
  const [isSearchingNearby, setIsSearchingNearby] = useState(false);
  // { type: "searching" | "found" | "none" | "error", text } або null
  const [nearbySearchStatus, setNearbySearchStatus] = useState(null);
  // Назва власної точки, коли поруч немає населених пунктів
  const [customPointName, setCustomPointName] = useState("");
  const searchRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (event.type === "mousedown" && event.button !== 0) return;
      if (
        event.target === document.body ||
        event.target === document.documentElement
      )
        return;
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowList(false);
        resetAddedCities();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Номер останнього пошуку: відповідь геокодера, що прийшла після нового введення
  // (або після очищення поля), вже не потрібна — інакше старий список вилазить знову
  const suggestionsSeqRef = useRef(0);

  const fetchSuggestions = async (currentLimit, value, append = false) => {
    const seq = ++suggestionsSeqRef.current;
    const cleanValue = cleanCityQuery(value);
    if (cleanValue.length < 2) {
      setSuggestions([]);
      setShowList(false);
      return;
    }

    // Миттєвий пошук у базі міст: спершу ті, що починаються з введеного (utils/citySearch.js).
    // Назви в базі лише українські — іншими мовами беремо тільки геокодер
    const localMatches = (geoLang === "uk" ? searchLocalCities(UKRAINE_CITIES_40, cleanValue) : []).map((c) => ({
      name: c.name,
      // Область з бази («Сумська область»), а не просто «Україна» — так видно, яке це місто
      state: getCityRegion(c) || i18n.t("ui.Hero.ukraina"),
      country: "UA",
      lat: c.lat,
      lon: c.lon,
      isLocal: true,
    }));

    if (localMatches.length > 0 && !append) {
      setSuggestions(localMatches);
      setShowList(true);
    }

    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanValue)}&count=${currentLimit}&language=${geoLang}&format=json`,
      );
      const data = await response.json();
      if (seq !== suggestionsSeqRef.current) return;
      const apiResults = (Array.isArray(data?.results) ? data.results : []).map(
        (r) => ({
          name: r.name,
          // Район + область: сіл із однаковою назвою (Попівка) десятки, тож без району їх не розрізнити
          state: [...new Set([r.admin2, r.admin1].filter(Boolean))].join(", "),
          country: r.country_code,
          lat: r.latitude,
          lon: r.longitude,
        }),
      );
      setHasMore(apiResults.length >= currentLimit);
      // «Ще варіанти» дописуємо в кінець (видимі не перескакують); новий пошук — спершу
      // все, що починається з введеного: і з бази, і з геокодера
      setSuggestions((prev) =>
        append
          ? mergeCitySuggestions(prev, apiResults)
          : sortSuggestionsByQuery(mergeCitySuggestions(localMatches, apiResults), cleanValue),
      );
      // Ні в базі, ні в геокодері — кажемо про це, а не мовчимо
      if (!append && localMatches.length === 0 && apiResults.length === 0) {
        setSearchEmpty({ query: value.trim(), reason: "none" });
      }
      setShowList(true);
    } catch (error) {
      if (seq !== suggestionsSeqRef.current) return;
      console.error("Помилка API:", error);
      if (localMatches.length > 0) {
        setSuggestions(localMatches);
        setShowList(true);
      } else if (!append) {
        setSearchEmpty({ query: value.trim(), reason: "error" });
        setShowList(true);
      }
    }
  };


  useEffect(() => {
    setLimit(3);
    setHasMore(true);
    setSearchEmpty(null);
    // Поле очистили (чи лишилась одна літера) — старі підказки ховаємо одразу, а не через 500 мс,
    // і відповідь пошуку, що ще йде, відкидаємо
    if (cleanCityQuery(inputValue).length < 2) {
      suggestionsSeqRef.current += 1;
      setSuggestions([]);
      setShowList(false);
      return undefined;
    }
    const timeoutId = setTimeout(() => fetchSuggestions(3, inputValue, false), 500);
    return () => clearTimeout(timeoutId);
  }, [inputValue]);

  const handleLoadMore = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const newLimit = limit + 3;
    setLimit(newLimit);
    fetchSuggestions(newLimit, inputValue, true);
  };



  // Не даємо запустити два пошуки одночасно (подвійний клік/Enter) — інакше до Nominatim
  // пішли б два запити разом. ref, а не state: змінюється миттєво, без чекання рендеру.
  const coordSearchLockRef = useRef(false);

  const handleSelectByCoordinates = async () => {
    if (coordSearchLockRef.current) return;
    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);

    if (isNaN(lat) || isNaN(lon)) {
      alert(t("hero.coords.invalid"));
      return;
    }

    if (lat < -90 || lat > 90) {
      alert(t("hero.coords.latRange"));
      return;
    }

    if (lon < -180 || lon > 180) {
      alert(t("hero.coords.lonRange"));
      return;
    }

    const currentPoint = {
      name: t("hero.coords.selectedPoint"),
      lat: lat,
      lon: lon,
      isManual: true,
    };

    coordSearchLockRef.current = true;
    setCustomPointName("");
    // Список відкриваємо одразу: статус пошуку живе в його заголовку, тож нічого не стрибає
    setCoordinateSuggestions([currentPoint]);
    setShowCoordinateSuggestions(true);
    setIsSearchingNearby(true);
    try {
      setNearbySearchStatus({ type: "searching", key: "searching" });
      const data = await reverseGeocode(lat, lon, geoLang);

      if (data.length > 0) {
        setCoordinateSuggestions([currentPoint, ...data]);
        setNearbySearchStatus({ type: "found", key: "found" });
        return;
      }
      setNearbySearchStatus({ type: "searching", key: "nothingExact" });

      const TIMEOUT_MS = 10000;
      const startTime = Date.now();
      let found = false;

      // Спіраль: спочатку по довготі (±1,±2,...), потім по широті
      outer: for (let delta = 1; delta <= 15 && !found; delta++) {
        // Кандидати: ±delta по lon, потім ±delta по lat
        const candidates = [
          [lat, Math.max(-180, Math.min(180, lon + delta))],
          [lat, Math.max(-180, Math.min(180, lon - delta))],
          [Math.max(-90, Math.min(90, lat + delta)), lon],
          [Math.max(-90, Math.min(90, lat - delta)), lon],
        ];

        for (const [tryLat, tryLon] of candidates) {
          if (Date.now() - startTime >= TIMEOUT_MS) break outer;

          setNearbySearchStatus({
            type: "searching",
            key: "nearby",
            params: { delta, lat: tryLat.toFixed(1), lon: tryLon.toFixed(1) },
          });

          try {
            // Nominatim дозволяє не більше 1 запиту на секунду
            await new Promise((r) => setTimeout(r, 1100));
            const tryData = await reverseGeocode(tryLat, tryLon, geoLang);

            if (tryData.length > 0) {
              setCoordinateSuggestions([currentPoint, ...tryData]);
              setNearbySearchStatus({ type: "found", key: "foundNearby", params: { delta } });
              found = true;
              break outer;
            }
          } catch (e) {
            // ігноруємо помилки окремих запитів
          }
        }
      }

      if (!found) {
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
        setNearbySearchStatus({
          type: "none",
          key: "none",
          params: { seconds: elapsed },
        });
      }
    } catch (error) {
      console.error("Помилка при пошуку за координатами:", error);
      setNearbySearchStatus({ type: "error", key: "error" });
    } finally {
      coordSearchLockRef.current = false;
      setIsSearchingNearby(false);
    }
  };

  const closeCoordinateSuggestions = () => {
    setShowCoordinateSuggestions(false);
    setCoordinateSuggestions([]);
    setCustomPointName("");
    setNearbySearchStatus(null);
  };

  // Додає точку з пошуку за координатами. Список після цього закривається,
  // тож (якщо ввімкнено «Прогорнути до картки») гортаємо одразу, без «Готово»
  const addCoordinatePoint = (cityObj) => {
    const existingCard = findCardForCity?.(cityObj.lat, cityObj.lon);
    if (existingCard) {
      onOpenCard?.(existingCard.id);
      closeCoordinateSuggestions();
      return;
    }
    const addPromise = Promise.resolve(onAddCity(cityObj));
    if (scrollToNewCard) scrollToCardAfterAdd(cityObj, addPromise);
    window.dispatchEvent(new CustomEvent("domino-next-step-auto"));
    setLatitude("");
    setLongitude("");
    closeCoordinateSuggestions();
  };

  const handleSelectCoordinateResult = (city) => {
    const coords = `${city.lat.toFixed(2)}°, ${city.lon.toFixed(2)}°`;
    addCoordinatePoint({
      name: city.name,
      fullName: city.isManual
        ? `${city.name} (${coords})`
        : `${city.name}${city.state ? `, ${city.state}` : ""} (${city.country})`,
      lat: city.lat,
      lon: city.lon,
    });
  };

  // «Першовідкривач»: своя назва для точки, біля якої немає жодного населеного пункту
  const handleAddCustomPoint = () => {
    const point = coordinateSuggestions[0];
    if (!point) return;
    const name = customPointName.trim().replace(/\s+/g, " ") || t("hero.coords.selectedPoint");
    addCoordinatePoint({
      name,
      fullName: `${name} (${point.lat.toFixed(2)}°, ${point.lon.toFixed(2)}°)`,
      lat: point.lat,
      lon: point.lon,
    });
  };

  // Координати з мапи вже в полях — запускаємо пошук поруч
  useEffect(() => {
    if (!autoCoordSearch) return;
    setAutoCoordSearch(false);
    handleSelectByCoordinates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoCoordSearch]);

  const missingPlaceHint = (
    <MissingPlaceHint $isDarkMode={isDarkMode}>
      <span>{t("hero.mapPicker.missingHint")}</span>
      <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={openMapPicker}>
        <MdMap aria-hidden="true" /> {t("hero.mapPicker.pickOnMap")}
      </button>
    </MissingPlaceHint>
  );

  const getCityKey = (city) => `${city.lat.toFixed(3)},${city.lon.toFixed(3)}`;

  // Мітки небезпеки для підказок: перевіряємо лише нові міста одним запитом, кеш 10 хв
  const [dangerByKey, setDangerByKey] = useState({});
  const dangerCacheRef = useRef(new Map());
  useEffect(() => {
    if (!showList || typeof checkWeatherDanger !== "function" || suggestions.length === 0) return;
    const now = Date.now();
    const DANGER_TTL = 10 * 60 * 1000;
    const missing = suggestions.filter((city) => {
      const cached = dangerCacheRef.current.get(getCityKey(city));
      return !cached || now - cached.at > DANGER_TTL;
    });
    if (missing.length === 0) return;

    // Позначаємо як «у роботі», щоб паралельні ефекти не дублювали запит
    missing.forEach((city) =>
      dangerCacheRef.current.set(getCityKey(city), { at: now, value: null }),
    );
    checkWeatherDanger(missing.map(({ lat, lon }) => ({ lat, lon })))
      .then((results) => {
        const updates = {};
        missing.forEach((city, idx) => {
          const key = getCityKey(city);
          const value = results?.[idx] ?? null;
          dangerCacheRef.current.set(key, { at: Date.now(), value });
          updates[key] = value;
        });
        setDangerByKey((prev) => ({ ...prev, ...updates }));
      })
      .catch(() => {});
  }, [suggestions, showList, checkWeatherDanger]);

  const renderDangerBadge = (city) => {
    const danger = dangerByKey[getCityKey(city)];
    if (!danger?.reasons?.length) return null;
    const [mainReason, ...rest] = danger.reasons;
    const Icon = DANGER_REASON_ICONS[mainReason.type] || FaWind;
    const day = t(`hero.danger.${DANGER_DAY_KEYS[danger.dayIndex] || "nextDays"}`);
    const fullText = `${day}: ${danger.reasons.map((r) => formatDangerReason(r, t)).join(", ")}`;
    return (
      <DangerBadge $level={danger.level} title={fullText} aria-label={t("hero.danger.aria", { text: fullText })}>
        <Icon aria-hidden="true" />
        {day}: {formatDangerReason(mainReason, t)}
        {rest.length > 0 && ` +${rest.length}`}
      </DangerBadge>
    );
  };

  // Список не закривається: можна додати кілька міст поспіль, потім натиснути «Готово»
  const handleSelect = async (city) => {
    const key = getCityKey(city);
    // Картка для цього міста вже є — не дублюємо, а показуємо її
    const existingCard = findCardForCity?.(city.lat, city.lon);
    if (existingCard) {
      if (onOpenCard) onOpenCard(existingCard.id);
      return;
    }
    if (addedCityKeysRef.current.has(key)) return;
    addedCityKeysRef.current.add(key);
    setAddedCityKeys((prev) => [...prev, key]);

    const cityObj = {
      name: city.name,
      fullName: `${city.name}${city.state ? `, ${city.state}` : ""} (${city.country})`,
      lat: city.lat,
      lon: city.lon,
    };
    window.dispatchEvent(new CustomEvent('domino-next-step-auto'));

    let added = false;
    const addPromise = Promise.resolve(onAddCity(cityObj));
    const addEntry = { city: cityObj, promise: addPromise };
    lastAddRef.current = addEntry;
    try {
      added = await addPromise;
    } catch (err) {
      console.error("Не вдалося додати місто:", err);
    }
    if (added === false) {
      // Не вдалося — на «Готово» до цього міста не гортаємо
      if (lastAddRef.current === addEntry) lastAddRef.current = null;
      addedCityKeysRef.current.delete(key);
      setAddedCityKeys((prev) => prev.filter((k) => k !== key));
    }
  };

  // Чекаємо, поки картка додасться (запит погоди), даємо їй відрендеритись і гортаємо до неї
  const scrollToCardAfterAdd = (city, addPromise) => {
    if (!onOpenCard) return;
    addPromise
      .then((added) => {
        if (added === false) return;
        setTimeout(() => {
          const card = findCardForCityRef.current?.(city.lat, city.lon);
          if (card) onOpenCard(card.id);
        }, 400);
      })
      .catch(() => {});
  };

  // Панель над підказками (обидва режими пошуку): ліміти карток і «Прогорнути до картки».
  // У пошуку за координатами точка одна і список закривається одразу — без «Готово»
  const renderCardLimitsBar = ({ forCoordinates = false } = {}) => {
    if (!cardLimits) return null;
    const addedCount = forCoordinates ? 0 : addedCityKeys.length;
    // Денний ліміт нових карток (лише для акаунта) показуємо, коли до нього лишилось мало —
    // інакше «Сьогодні: 0/20» новачкові нічого не каже
    const dailyLeft =
      cardLimits.daily !== null ? Math.max(0, cardLimits.maxDaily - cardLimits.daily) : null;
    const showDaily = dailyLeft !== null && dailyLeft <= DAILY_LEFT_WARN;
    const limitsHint =
      t("hero.limits.hintCards", { count: cardLimits.custom, max: cardLimits.maxCustom }) +
      (dailyLeft !== null
        ? " " + t("hero.limits.hintDaily", { count: cardLimits.daily, max: cardLimits.maxDaily })
        : "");
    return (
      <AddedBar $isDarkMode={isDarkMode}>
        <span title={limitsHint}>
          {addedCount > 0 && `${t("hero.limits.added", { count: addedCount })} · `}
          {t("hero.limits.cards", { count: cardLimits.custom, max: cardLimits.maxCustom })}
          {showDaily &&
            ` · ${
              dailyLeft === 0
                ? t("hero.limits.noMoreToday")
                : t("hero.limits.moreToday", { count: dailyLeft })
            }`}
        </span>
        <AddedBarActions>
          <ScrollToCardLabel
            onMouseDown={(e) => e.preventDefault()}
            title={
              forCoordinates ? t("hero.limits.scrollHintPoint") : t("hero.limits.scrollHintCity")
            }
          >
            <input
              type="checkbox"
              checked={scrollToNewCard}
              onChange={(e) => setPref(SCROLL_TO_NEW_CARD_KEY, e.target.checked ? "true" : "false")}
            />
            {t("hero.limits.scrollLabel")}
          </ScrollToCardLabel>
          {addedCount > 0 && (
            <DoneButton
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleFinishAdding}
            >
              {t("hero.limits.done")}
            </DoneButton>
          )}
        </AddedBarActions>
        {scrollToNewCard && addedCount > 1 && (
          <AddedBarHint $isDarkMode={isDarkMode}>{t("hero.limits.multiHint")}</AddedBarHint>
        )}
      </AddedBar>
    );
  };

  const COORD_STATUS_ICONS = {
    found: MdCheckCircle,
    none: MdWarningAmber,
    error: MdErrorOutline,
  };

  const handleFinishAdding = () => {
    const lastAdd = lastAddRef.current;
    lastAddRef.current = null;
    if (scrollToNewCard && lastAdd) scrollToCardAfterAdd(lastAdd.city, lastAdd.promise);
    setInputValue("");
    setSuggestions([]);
    setShowList(false);
    resetAddedCities();
  };

  const handleAddDay = () => {
    if (newDayInput.date && customHolidayName) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const selectedDate = new Date(newDayInput.date);

      if (selectedDate < today) {
        alert(t("hero.calendar.pastEvent"));
        return;
      }

      if (customHolidayName.length > 12) {
        alert(t("hero.calendar.nameTooLong", { max: 12 }));
        return;
      }

      dispatch(
        addCustomDay({ date: newDayInput.date, reason: customHolidayName }),
      );
      setNewDayInput({ ...newDayInput, date: "" });
      setCustomHolidayName("");
    }
  };

  // Перевірка типу свята та кольору для ефектів
  const todayHolidayInfo = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split("T")[0];

    // 1. Пріоритет: День народження (Червоний)
    if (user?.birthDate) {
      const [, uMonth, uDay] = user.birthDate.split("-");
      if (
        now.getDate() === parseInt(uDay) &&
        now.getMonth() + 1 === parseInt(uMonth)
      ) {
        return {
          active: true,
          color: "#ff5252",
          label: t("hero.birthday"),
        };
      }
    }
    const customDay = customDays.find((day) => day.date === todayStr);
    if (customDay) {
      return {
        active: true,
        color: "#fff59d",
        label: customDay.reason.toUpperCase() + "!",
      };
    }

    const dayOfWeek = now.getDay(); // 0 - Sun, 6 - Sat
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return { active: true, color: "#ffff00" };
    }

    return { active: false, color: "#fff59d", label: "" };
  }, [customDays, user, t]);

  const isTodayHoliday = todayHolidayInfo.active;

  // Генерація позицій для світлячків
  const fireflies = useMemo(() => {
    if (!isTodayHoliday) return [];
    return Array.from({ length: 25 }).map((_, i) => ({
      id: i,
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      x: `${(Math.random() - 0.5) * 100}px`,
      y: `${(Math.random() - 0.5) * 100}px`,
      duration: `${3 + Math.random() * 4}s`,
      delay: `${Math.random() * 5}s`,
    }));
  }, [isTodayHoliday]);

  return (
    <HeroDiv>
      <svg
        width="0"
        height="0"
        style={{
          position: "absolute",
          pointerEvents: "none",
          visibility: "hidden",
        }}
      >
        <filter id="pixelate-hero" x="0" y="0" width="100%" height="100%">
          <feFlood x="0" y="0" height="1" width="1" />
          <feComposite
            width={Math.max(1, heroBgPixelation * 2)}
            height={Math.max(1, heroBgPixelation * 2)}
          />
          <feTile result="tiles" />
          <feComposite in="SourceGraphic" in2="tiles" operator="in" />
          <feMorphology operator="dilate" radius={heroBgPixelation} />
        </filter>
      </svg>
      {bgReady && (<>
      <BgLayer
        $isStickyBgMode={isStickyBgMode}
        $image={heroBg}
        $active={heroBgMode === "static" || activeLayer === 1}
        $transition={SLIDESHOW_TRANSITION}
        $blur={heroBgBlur}
        $pixelation={heroBgPixelation}
        $focalX={heroBgFocal1?.x || 50}
        $focalY={heroBgFocal1?.y || 50}
        $videoStart={allBgs.find((b) => b.src === heroBg)?.start}
        $videoEnd={allBgs.find((b) => b.src === heroBg)?.end}
        $dayNight={allBgs.find((b) => b.src === heroBg)?.dayNight}
        $lat={quickWeatherCard?.lat}
        $lon={quickWeatherCard?.lon}
      />
      <BgLayer
        $isStickyBgMode={isStickyBgMode}
        $image={heroBg2}
        $active={
          (heroBgMode === "slideshow-2" ||
            heroBgMode === "slideshow-3" ||
            heroBgMode === "random") &&
          activeLayer === 2
        }
        $transition={SLIDESHOW_TRANSITION}
        $blur={heroBgBlur}
        $pixelation={heroBgPixelation}
        $focalX={heroBgFocal2?.x || 50}
        $focalY={heroBgFocal2?.y || 50}
        $videoStart={allBgs.find((b) => b.src === heroBg2)?.start}
        $videoEnd={allBgs.find((b) => b.src === heroBg2)?.end}
        $dayNight={allBgs.find((b) => b.src === heroBg2)?.dayNight}
        $lat={quickWeatherCard?.lat}
        $lon={quickWeatherCard?.lon}
      />
      <BgLayer
        $isStickyBgMode={isStickyBgMode}
        $image={heroBg3}
        $active={
          heroBgMode === "slideshow-3" && activeLayer === 3
        }
        $transition={SLIDESHOW_TRANSITION}
        $blur={heroBgBlur}
        $pixelation={heroBgPixelation}
        $focalX={heroBgFocal3?.x || 50}
        $focalY={heroBgFocal3?.y || 50}
        $videoStart={allBgs.find((b) => b.src === heroBg3)?.start}
        $videoEnd={allBgs.find((b) => b.src === heroBg3)?.end}
        $dayNight={allBgs.find((b) => b.src === heroBg3)?.dayNight}
        $lat={quickWeatherCard?.lat}
        $lon={quickWeatherCard?.lon}
      />
      </>)}
      <HeroVersionBadge />
      <DelayedContent $start={startAnimation}>
        <BrowserSearchPanel $isDarkMode={isDarkMode}>
          <HeroDecor>
            <HeroFix>
              <HeroFi>
                <HeroDate ref={timezoneMenuRef} $isDarkMode={isDarkMode}>
                <Tooltip content={t("hero.ai.tooltip")} isDarkMode={isDarkMode}>
                  <AiButton
                    type="button"
                    $isDarkMode={isDarkMode}
                    onClick={() => setIsAiModalOpen(true)}
                    aria-label={t("hero.ai.aria")}
                  >
                    <MdAutoAwesome aria-hidden="true" />
                    {t("hero.ai.label")}
                    <AiAttachBadges isDarkMode={isDarkMode} />
                  </AiButton>
                </Tooltip>
                <Tooltip content={t("hero.timezone")} isDarkMode={isDarkMode} wrapperStyle={{ marginLeft: "auto" }}>
                  <DateButton
                    type="button"
                    $isDarkMode={isDarkMode}
                    onClick={() => setShowTimezoneMenu(!showTimezoneMenu)}
                    {...prefetchProps("timezone")}
                    aria-expanded={showTimezoneMenu}
                    aria-label={t("hero.timezone")}
                  >
                    <MdAccessTime aria-hidden="true" />
                    {heroDateString}
                  </DateButton>
                </Tooltip>
                {timezoneModalMounted && (
                  <ModalSuspense active={showTimezoneMenu} onCancel={() => setShowTimezoneMenu(false)}>
                    <TimezoneModal
                      isOpen={showTimezoneMenu}
                      onClose={() => setShowTimezoneMenu(false)}
                      selectedTimezone={selectedTimezone}
                      setSelectedTimezone={setSelectedTimezone}
                      isDarkMode={isDarkMode}
                    />
                  </ModalSuspense>
                )}
                </HeroDate>
              </HeroFi>
            </HeroFix>
          </HeroDecor>
          <SearchWrapper ref={searchRef}>
          {searchMode === "city" ? (
            <HeroFormater>
              <CitySearchRow>
              <SearchContainer $isDarkMode={isDarkMode}>
                <HeroInput
                  ref={(el) => registerRef('heroInput', el)}
                  value={inputValue}
                  $isDarkMode={isDarkMode}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    window.dispatchEvent(new CustomEvent('domino-hero-input-change', { detail: { value: e.target.value } }));
                  }}
                  onFocus={() => (suggestions.length > 0 || searchEmpty) && setShowList(true)}
                  placeholder={t("hero.search.placeholder")}
                  type="text"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  name="hero-city-search"
                  inputMode="search"
                  enterKeyHint="search"
                  aria-label={t("hero.search.aria")}
                  data-form-type="other"
                  data-lpignore="true"
                />
                <SearchBorder aria-hidden="true" focusable="false">
                  <defs>
                    <linearGradient
                      id="search-border-gradient"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="0%"
                      gradientTransform="rotate(0 0.5 0.5)"
                    >
                      <animateTransform
                        attributeName="gradientTransform"
                        type="rotate"
                        from="0 0.5 0.5"
                        to="360 0.5 0.5"
                        dur="28s"
                        repeatCount="indefinite"
                      />
                      <stop offset="0%" stopColor="#00bfff" />
                      <stop offset="50%" stopColor="#a855f7" />
                      <stop offset="100%" stopColor="#ffd400" />
                    </linearGradient>
                    <filter
                      id="search-border-glow"
                      x="-50%"
                      y="-100%"
                      width="200%"
                      height="300%"
                    >
                      <feGaussianBlur
                        in="SourceGraphic"
                        stdDeviation="3.4"
                        result="wideGlow"
                      />
                      <feComponentTransfer in="wideGlow" result="softGlow">
                        <feFuncA type="linear" slope="0.35" />
                      </feComponentTransfer>
                      <feGaussianBlur
                        in="SourceGraphic"
                        stdDeviation="1.4"
                        result="coreGlow"
                      />
                      <feMerge>
                        <feMergeNode in="softGlow" />
                        <feMergeNode in="coreGlow" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <rect
                    x="2"
                    y="2"
                    width="calc(100% - 4px)"
                    height="calc(100% - 4px)"
                    rx="4"
                    pathLength="1000"
                  />
                </SearchBorder>
              </SearchContainer>
              {searchModePicker}
                <AnimatePresence>
                {showList && suggestions.length > 0 && (
                  <MotionSuggestionsList key="suggestions" $isDarkMode={isDarkMode} {...LIST_MOTION}>
                    {renderCardLimitsBar()}
                    {renderServerCityNote(suggestions, isDarkMode)}
                    {suggestions.map((city, index) => {
                      const isAdded = addedCityKeys.includes(getCityKey(city));
                      const existingCard = findCardForCity?.(city.lat, city.lon);
                      return (
                      <SuggestionItem
                        key={`${city.lat}-${city.lon}-${index}`}
                        $isDarkMode={isDarkMode}
                        $added={isAdded}
                        $exists={Boolean(existingCard)}
                        title={
                          existingCard
                            ? t("hero.search.cardExists", { name: existingCard.locationName || city.name })
                            : undefined
                        }
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelect(city);
                        }}
                        onTouchEnd={(e) => {
                          e.preventDefault();
                          handleSelect(city);
                        }}
                        onClick={() => handleSelect(city)}
                      >
                        <SuggestionRow>
                          <SuggestionText>
                            {(isAdded || existingCard) && <MdCheck aria-hidden="true" />}
                            {city.name}
                            {city.state ? `, ${city.state}` : ""} ({city.country})
                            {renderServerMark(city, t)}
                            <br />
                            <CoordsLine $isDarkMode={isDarkMode}>
                              {t("hero.coords.line", { lat: city.lat.toFixed(2), lon: city.lon.toFixed(2) })}
                            </CoordsLine>
                          </SuggestionText>
                          {renderDangerBadge(city)}
                          {(isAdded || existingCard) && (
                            <CardStatusBadge $isDarkMode={isDarkMode} $added={isAdded}>
                              {isAdded ? t("hero.badge.added") : t("hero.badge.exists")}
                            </CardStatusBadge>
                          )}
                        </SuggestionRow>
                      </SuggestionItem>
                      );
                    })}

                    {hasMore ? (
                      <LoadMoreButton $isDarkMode={isDarkMode} onClick={handleLoadMore}>
                        {t("hero.search.loadMore")}
                      </LoadMoreButton>
                    ) : (
                      <LoadMoreButton $isDarkMode={isDarkMode} disabled>
                        {t("hero.search.endOfList")}
                      </LoadMoreButton>
                    )}
                    {missingPlaceHint}
                  </MotionSuggestionsList>
                )}
                {showList && suggestions.length === 0 && searchEmpty && (
                  <MotionSuggestionsList
                    key="search-empty"
                    $isDarkMode={isDarkMode}
                    role="status"
                    {...LIST_MOTION}
                  >
                    {searchEmpty.reason === "error" ? (
                      <SearchEmptyNote $isDarkMode={isDarkMode} $error>
                        <MdWifiOff aria-hidden="true" />
                        <div>
                          <b>{t("hero.search.errorTitle", { query: searchEmpty.query })}</b>
                          <span>{t("hero.search.errorText")}</span>
                        </div>
                      </SearchEmptyNote>
                    ) : (
                      <SearchEmptyNote $isDarkMode={isDarkMode}>
                        <MdSearchOff aria-hidden="true" />
                        <div>
                          <b>{t("hero.search.notFoundTitle", { query: searchEmpty.query })}</b>
                          <span>{t("hero.search.notFoundText")}</span>
                        </div>
                      </SearchEmptyNote>
                    )}
                    {searchEmpty.reason !== "error" && missingPlaceHint}
                  </MotionSuggestionsList>
                )}
                </AnimatePresence>
              </CitySearchRow>
              {slogan}
              {quickWeather}
            </HeroFormater>
          ) : (
            <HeroFormater>
              {/* Список результатів — одразу під полями, поверх короткої погоди (як у пошуку за назвою) */}
              <CoordSearchArea>
              <CoordinatesContainer>
                <CoordinateFields>
                <CoordinateInput $isDarkMode={isDarkMode}>
                  <input
                    type="number"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSelectByCoordinates();
                    }}
                    placeholder={t("hero.coords.latPlaceholder")}
                    disabled={isSearchingNearby}
                    min="-90"
                    max="90"
                    step="0.01"
                  />
                </CoordinateInput>
                <CoordinateInput $isDarkMode={isDarkMode}>
                  <input
                    type="number"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSelectByCoordinates();
                    }}
                    placeholder={t("hero.coords.lonPlaceholder")}
                    disabled={isSearchingNearby}
                    min="-180"
                    max="180"
                    step="0.01"
                  />
                </CoordinateInput>
                </CoordinateFields>
                <CoordinateSearchButton
                  type="button"
                  data-find
                  title={t("hero.coords.find")}
                  aria-label={t("hero.coords.find")}
                  onClick={handleSelectByCoordinates}
                  disabled={isSearchingNearby}
                >
                  <MdSearch />
                  <small>{t("hero.coords.find")}</small>
                </CoordinateSearchButton>
                <CoordinateSearchButton type="button" data-secondary $isDarkMode={isDarkMode} onClick={openMapPicker} disabled={isSearchingNearby} title={t("hero.mapPicker.pickOnMap")} aria-label={t("hero.mapPicker.pickOnMap")}>
                  <MdMap />
                  <small>{t("hero.mapPicker.short")}</small>
                </CoordinateSearchButton>
                {searchModePicker}
              </CoordinatesContainer>
              <AnimatePresence>
              {showCoordinateSuggestions && (
                <MotionSuggestionsList key="coordinate-suggestions" $isDarkMode={isDarkMode} {...LIST_MOTION}>
                  {renderCardLimitsBar({ forCoordinates: true })}
                  {renderServerCityNote(coordinateSuggestions, isDarkMode)}
                  {nearbySearchStatus && (() => {
                    const StatusIcon = isSearchingNearby
                      ? MdSync
                      : COORD_STATUS_ICONS[nearbySearchStatus.type] || MdSearch;
                    return (
                      <CoordStatus
                        $isDarkMode={isDarkMode}
                        $type={nearbySearchStatus.type}
                        role="status"
                        aria-live="polite"
                      >
                        <StatusIcon className={isSearchingNearby ? "spin" : undefined} aria-hidden="true" />
                        <span>{t(`hero.coords.status.${nearbySearchStatus.key}`, nearbySearchStatus.params)}</span>
                      </CoordStatus>
                    );
                  })()}
                  {!isSearchingNearby &&
                    coordinateSuggestions.length === 1 &&
                    nearbySearchStatus?.type === "none" && (
                    <CustomPointBox $isDarkMode={isDarkMode}>
                      <span>
                        <MdExplore aria-hidden="true" />
                        {t("hero.coords.pioneer")}
                      </span>
                      <CustomPointRow $isDarkMode={isDarkMode}>
                        <input
                          type="text"
                          value={customPointName}
                          onChange={(e) => setCustomPointName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleAddCustomPoint();
                          }}
                          placeholder={t("hero.coords.customPlaceholder")}
                          maxLength={40}
                          aria-label={t("hero.coords.customAria")}
                        />
                        <DoneButton type="button" onClick={handleAddCustomPoint}>
                          {t("hero.coords.add")}
                        </DoneButton>
                      </CustomPointRow>
                    </CustomPointBox>
                  )}
                  {coordinateSuggestions.map((city, index) => {
                    const existingCard = findCardForCity?.(city.lat, city.lon);
                    return (
                      <SuggestionItem
                        key={`${city.lat}-${city.lon}-${index}`}
                        type="button"
                        $isDarkMode={isDarkMode}
                        $exists={Boolean(existingCard)}
                        title={
                          existingCard
                            ? t("hero.search.cardExists", { name: existingCard.locationName || city.name })
                            : undefined
                        }
                        onClick={() => handleSelectCoordinateResult(city)}
                      >
                        <SuggestionRow>
                          <SuggestionText>
                            {existingCard && <MdCheck aria-hidden="true" />}
                            {city.isManual
                              ? city.name
                              : `${city.name}${city.state ? `, ${city.state}` : ""} (${city.country})`}
                            {renderServerMark(city, t)}
                            <br />
                            <CoordsLine $isDarkMode={isDarkMode}>
                              {t("hero.coords.line", { lat: city.lat.toFixed(2), lon: city.lon.toFixed(2) })}
                            </CoordsLine>
                          </SuggestionText>
                          {existingCard && <CardStatusBadge $isDarkMode={isDarkMode}>{t("hero.badge.exists")}</CardStatusBadge>}
                        </SuggestionRow>
                      </SuggestionItem>
                    );
                  })}
                  <CloseListButton
                    type="button"
                    $isDarkMode={isDarkMode}
                    onClick={closeCoordinateSuggestions}
                  >
                    <MdClose aria-hidden="true" />
                    {t("common.close")}
                  </CloseListButton>
                </MotionSuggestionsList>
              )}
              </AnimatePresence>
              </CoordSearchArea>
              {slogan}
              {quickWeather}
            </HeroFormater>
          )}
          </SearchWrapper>
        </BrowserSearchPanel>
        {/* width: 100% — інакше обгортка стискалась до ширини напису «Шукаємо новини…»,
            а після завантаження розширювалась під карусель (зсув макета) */}
        <div style={{ marginTop: "0px", zIndex: 90, width: "100%" }}>
          <React.Suspense fallback={<NewsLazyPlaceholder aria-hidden="true" />}>
            <News user={user} isDarkMode={isDarkMode} isStickyBgMode={isStickyBgMode} />
          </React.Suspense>
        </div>
      </DelayedContent>
      {bgModalMounted && (
      <ModalSuspense active={isModalOpen} onCancel={() => setIsModalOpen(false)}>
      <BgModal
        isOpen={isModalOpen}
        isClosing={isClosing}
        onClose={handleCloseModal}
        onReset={resetBgSettings}
        isDarkMode={isDarkMode}
        user={user}
        heroBg={heroBg}
        heroBg2={heroBg2}
        heroBg3={heroBg3}
        setHeroBg={setHeroBg}
        setHeroBg2={setHeroBg2}
        setHeroBg3={setHeroBg3}
        customHeroBgs={customHeroBgs}
        setCustomHeroBgs={setCustomHeroBgs}
        heroBgMode={heroBgMode}
        setHeroBgMode={setHeroBgMode}
        bgRatings={bgRatings}
        setBgRatings={setBgRatings}
        slideshowInterval={slideshowInterval}
        setSlideshowInterval={setSlideshowInterval}
        filterCategory={filterCategory}
        setFilterCategory={setFilterCategory}
        heroBgBlur={heroBgBlur}
        setHeroBgBlur={setHeroBgBlur}
        heroBgPixelation={heroBgPixelation}
        setHeroBgPixelation={setHeroBgPixelation}
        activeLayer={activeLayer}
        setActiveLayer={setActiveLayer}
        randomBgsList={randomBgsList}
        setRandomBgsList={setRandomBgsList}
        randomCurrentIndex={randomCurrentIndex}
        setRandomCurrentIndex={setRandomCurrentIndex}
        hills={DEFAULT_HERO_BG}
      />
      </ModalSuspense>
      )}
      {languageModalMounted && (
        <ModalSuspense active={isLanguageModalOpen} onCancel={() => setIsLanguageModalOpen(false)}>
          <LanguageModal
            isOpen={isLanguageModalOpen}
            onClose={() => setIsLanguageModalOpen(false)}
            isDarkMode={isDarkMode}
          />
        </ModalSuspense>
      )}




      {isMapOpen && (
        <Suspense fallback={null}>
          <MapPicker
            initial={{ lat: parseFloat(latitude), lon: parseFloat(longitude) }}
            isDarkMode={isDarkMode}
            onPick={handleMapPick}
            onClose={() => setIsMapOpen(false)}
          />
        </Suspense>
      )}
      {isAiModalOpen && createPortal(
        <AiModalBackdrop onClick={() => setIsAiModalOpen(false)}>
          <AiModalContainer onClick={(e) => e.stopPropagation()}>
            <AiModalBody $isDarkMode={isDarkMode}>
              <ModalSuspense onCancel={() => setIsAiModalOpen(false)}>
                <React_lazy_Aihelp
                  isDarkMode={isDarkMode}
                  isStickyBgMode={false}
                  onClose={() => setIsAiModalOpen(false)}
                />
              </ModalSuspense>
            </AiModalBody>
          </AiModalContainer>
        </AiModalBackdrop>,
        document.body
      )}
    </HeroDiv>
  );
};
export default Hero;
