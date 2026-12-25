import { useState, useEffect, useCallback, useRef } from "react";
import { ensureUniqueCardBgs } from "../../components/Weather/cardBgUnique";
import { setPref } from "../../utils/prefsStore.js";
import { canOfferWeatherView } from "../../components/DominoTutorial/WeatherViewOffer.jsx";
import { analyzeSearchQuery } from "../../utils/searchAnalyzer.js";
import i18n from "../../i18n/i18n.js";
import { relocalizeCard } from "../../utils/weatherText.js";
import {
  WEATHER_CARDS_COUNT_HINT_KEY,
} from "../../components/WeatherCarousel/WeatherTitle.jsx";

// Дрібний догляд за картками: пропозиція простого вигляду, унікальні фони, підписи після зміни мови
export const useWeatherCardsUpkeep = ({
  weatherCards, isHydrated, hadCardsBeforeRef, setWeatherCards,
}) => {
  // Пропозиція Доміно «Хочете менше інформації в картці?» (простий вигляд) — один раз.
  // Новий відвідувач — після першої своєї картки (GPS чи доданої). Хто прийшов з пошуковика
  // (картка з адреси) або вже мав картки раніше — коли сам додасть наступну картку.
  const [isViewOfferOpen, setIsViewOfferOpen] = useState(false);
  const viewOfferTimerRef = useRef(null);
  const isSearchEntryRef = useRef(
    typeof window !== "undefined" &&
      analyzeSearchQuery(window.location.search, window.location.hash, window.location.pathname).isSearchEntry,
  );
  // firstCard — показ «новому відвідувачу»: перевіряємо ще раз у момент показу, бо збережені
  // картки з пам'яті пристрою могли підвантажитись уже після появи GPS-картки
  const requestViewOffer = useCallback((firstCard = false) => {
    if (viewOfferTimerRef.current || !canOfferWeatherView()) return;
    // Невелика пауза: спершу людина бачить саму картку
    viewOfferTimerRef.current = setTimeout(() => {
      viewOfferTimerRef.current = null;
      if (firstCard && hadCardsBeforeRef.current) return;
      if (canOfferWeatherView()) setIsViewOfferOpen(true);
    }, 2500);
  }, []);
  useEffect(() => () => clearTimeout(viewOfferTimerRef.current), []);
  // Ексклюзивні фони карток: у кожної свій, без повторів (див. cardBgUnique.js)
  // id беремо з самих карток (не з рядка-ключа): число лишається числом, і картка впізнає подію
  const cardIdsKey = weatherCards.map((card) => card.id).join("|");
  const cardIdsRef = useRef([]);
  cardIdsRef.current = weatherCards.map((card) => card.id);
  useEffect(() => {
    if (!isHydrated || !cardIdsKey) return;
    ensureUniqueCardBgs(cardIdsRef.current);
  }, [isHydrated, cardIdsKey]);

  // Запам'ятовуємо кількість карток — щоб наступного разу заголовок «Погода» одразу стояв де треба
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(WEATHER_CARDS_COUNT_HINT_KEY, String(weatherCards.length));
    } catch {
      /* приватний режим — без підказки */
    }
  }, [isHydrated, weatherCards.length]);
  useEffect(() => {
    if (!weatherCards.some((c) => c.current)) return;
    setPref("weather_cards_seen", "true");
    if (!hadCardsBeforeRef.current && !isSearchEntryRef.current && weatherCards.some((c) => c.current && !c.fromUrl)) {
      requestViewOffer(true);
    }
  }, [weatherCards, requestViewOffer]);

  // Зміна мови — перебудовуємо підписи погоди (опис, дні тижня, дати) у вже завантажених картках
  useEffect(() => {
    const onLang = () => setWeatherCards((prev) => prev.map(relocalizeCard));
    i18n.on("languageChanged", onLang);
    return () => i18n.off("languageChanged", onLang);
  }, []);

  return { isViewOfferOpen, setIsViewOfferOpen, requestViewOffer };
};
