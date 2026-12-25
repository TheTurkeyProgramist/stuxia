import { useEffect, useCallback, useRef } from "react";
import {
  CARD_ADD_EVENT, CARD_FIND_EVENT, CARD_OPEN_EVENT,
} from "../../components/ClimateMap/styxiaCardEvents.js";
import { notifySupportMoment } from "../../components/Support/supportNudge.js";
import i18n from "../../i18n/i18n.js";
import toast from "react-hot-toast";
import { MAX_CUSTOM_WEATHER_CARDS } from "../../utils/ownLimits";
import { setBetaOn } from "../../utils/betaFeatures";
import {
  WEATHER_CAROUSEL_JUMP_EVENT,
} from "../../components/WeatherCarousel/weatherCarouselEvents.js";
import { findDuplicateCityCard } from "./savedCards.js";
import { maxCustomCardsFor, cardLimitMessage } from "./cardLimits.js";

// Дії з картками: додати місто, видалити, перейменувати, переставити, повернути GPS-картку
export const useWeatherCardActions = ({
  weatherCards, fetchWeather, requestViewOffer, setWeatherCards, weatherCardsRef, hideGpsCardRef,
  setGpsReturnRequest,
}) => {
  const handleDeleteCard = useCallback((id) => {
    setWeatherCards((prev) => prev.filter((card) => card.id !== id));
  }, []);
  // Міста з Hero додаються строго по черзі: перевірка ліміту й лічильник у Firestore
  // мають бачити результат попереднього додавання (швидкі кліки по кількох підказках)
  const addCityQueueRef = useRef(Promise.resolve());
  // Прогорнути сторінку до погоди й гортнути карусель на потрібну картку
  const scrollToWeatherCard = useCallback((id) => {
    document.getElementById("weather")?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.dispatchEvent(new CustomEvent(WEATHER_CAROUSEL_JUMP_EVENT, { detail: { id } }));
  }, []);
  // Картка, яка вже є для цього міста (для позначки в підказках пошуку)
  const findCardForCity = useCallback(
    (lat, lon) => findDuplicateCityCard(weatherCards, lat, lon),
    [weatherCards],
  );
  const handleAddCityFromHero = useCallback(
    (cityObj, notify = null) => {
      const task = addCityQueueRef.current.then(async () => {
        const customCardsCount = weatherCardsRef.current.filter(
          (card) => !card.isMain,
        ).length;
        if (customCardsCount >= maxCustomCardsFor(hideGpsCardRef.current)) {
          (notify || alert)(cardLimitMessage(hideGpsCardRef.current));
          return false;
        }
        const added = (await fetchWeather(cityObj, false, null, null, false, notify)) !== false;
        // Приємний момент: людина вже стежить за 3+ містами
        if (added && customCardsCount + 1 >= 3) notifySupportMoment("cards");
        // Людина сама додала картку — слушний момент запропонувати простий вигляд
        if (added) requestViewOffer();
        return added;
      });
      addCityQueueRef.current = task.catch(() => {});
      return task;
    },
    [fetchWeather, requestViewOffer],
  );

  // Панель прогнозу на карті: «є картка?», «створити», «відкрити». Карта не отримує самі картки,
  // тому спілкується подіями
  useEffect(() => {
    const find = (event) => {
      const { lat, lon } = event.detail;
      event.detail.id = findDuplicateCityCard(weatherCardsRef.current, lat, lon)?.id ?? null;
    };
    const open = (event) => scrollToWeatherCard(event.detail.id);
    const add = async (event) => {
      const { name, lat, lon, done } = event.detail;
      const added = await handleAddCityFromHero({ name, fullName: name, lat, lon }, (text) => toast.error(text)).catch(() => false);
      if (added === false) return done(null);
      // Стан карток оновлюється не миттєво — трохи чекаємо на нову
      let tries = 0;
      const timer = setInterval(() => {
        const created = findDuplicateCityCard(weatherCardsRef.current, lat, lon);
        tries += 1;
        if (!created && tries < 40) return;
        clearInterval(timer);
        done(created?.id ?? null);
      }, 150);
      return undefined;
    };
    window.addEventListener(CARD_FIND_EVENT, find);
    window.addEventListener(CARD_OPEN_EVENT, open);
    window.addEventListener(CARD_ADD_EVENT, add);
    return () => {
      window.removeEventListener(CARD_FIND_EVENT, find);
      window.removeEventListener(CARD_OPEN_EVENT, open);
      window.removeEventListener(CARD_ADD_EVENT, add);
    };
  }, [handleAddCityFromHero, scrollToWeatherCard]);

  const handleRenameCard = useCallback((id, newName) => {
    setWeatherCards((prev) =>
      prev.map((card) =>
        card.id === id ? { ...card, locationName: newName } : card,
      ),
    );
  }, []);

  // Бета «Перетягування карток»: новий порядок id зі списку над картками
  const reorderWeatherCards = useCallback((orderedIds) => {
    setWeatherCards((prev) => {
      const byId = new Map(prev.map((card) => [card.id, card]));
      const ordered = orderedIds.map((id) => byId.get(id)).filter(Boolean);
      // Картки, що з'явились під час перетягування, не губимо — ставимо в кінець
      const rest = prev.filter((card) => !orderedIds.includes(card.id));
      return [...ordered, ...rest];
    });
  }, []);

  // Бета «Вимкнути GPS-картку». Повертаючи її, перевіряємо ліміт власних карток
  const handleToggleHideGpsCard = useCallback((nextHidden) => {
    if (nextHidden) {
      setBetaOn("hideGpsCard", true);
      return;
    }
    const customCards = weatherCardsRef.current.filter((card) => !card.isMain);
    const removeCount = customCards.length - MAX_CUSTOM_WEATHER_CARDS;
    if (removeCount > 0) {
      setGpsReturnRequest({ cards: customCards, removeCount });
      return;
    }
    setBetaOn("hideGpsCard", false);
  }, []);

  const confirmGpsCardReturn = useCallback((idsToRemove) => {
    setWeatherCards((prev) => prev.filter((card) => !idsToRemove.includes(card.id)));
    setBetaOn("hideGpsCard", false);
    setGpsReturnRequest(null);
    toast.success(i18n.t("ui.App.gpsKartkuPovernuto"), { id: "gps-card-return" });
  }, []);

  const cancelGpsCardReturn = useCallback(() => setGpsReturnRequest(null), []);

  return {
    handleDeleteCard, scrollToWeatherCard, findCardForCity, handleAddCityFromHero, handleRenameCard,
    reorderWeatherCards, handleToggleHideGpsCard, confirmGpsCardReturn, cancelGpsCardReturn,
  };
};
