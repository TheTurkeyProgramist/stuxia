import { useState, useEffect, useCallback, useRef } from "react";
import {
  usePrefValue, TAB_AUTOPLAY_KEY, TAB_AUTOPLAY_DEFAULT, tabAutoplayCardKey, parseTabAutoplay,
  serializeTabAutoplay,
} from "../../../../utils/betaFeatures";
import { setPref, removePref } from "../../../../utils/prefsStore";

// Автоперемикання вкладок картки
export const useTabAutoplay = ({ card, setActiveTab }) => {
  const [isBannerHovered, setIsBannerHovered] = useState(false);

  // Автоперемикання вкладок: своє для картки або загальне ({ on, seconds })
  const tabAutoplayGlobal =
    parseTabAutoplay(usePrefValue(TAB_AUTOPLAY_KEY, null)) || TAB_AUTOPLAY_DEFAULT;
  const tabAutoplayCard = parseTabAutoplay(usePrefValue(tabAutoplayCardKey(card.id), null));
  const tabAutoplay = tabAutoplayCard || tabAutoplayGlobal;
  const tabAutoplaySeconds = tabAutoplay.on ? tabAutoplay.seconds : 0;
  const setCardTabAutoplay = (value) =>
    setPref(tabAutoplayCardKey(card.id), serializeTabAutoplay(value));
  const resetCardTabAutoplay = () => removePref(tabAutoplayCardKey(card.id));

  // Сенсорні екрани не мають наведення: дотик чи прокрутка картки ставлять
  // автоперемикання на паузу (щонайменше хвилина) і заново відлічують інтервал.
  const [touchPauseTick, setTouchPauseTick] = useState(0);
  const touchPausedUntilRef = useRef(0);
  const pauseAutoplayOnTouch = useCallback((event) => {
    if (event.type === "pointerdown" && event.pointerType === "mouse") return;
    const now = Date.now();
    // Прокрутка шле десятки подій — оновлюємо паузу не частіше ніж раз на 2 с
    if (touchPausedUntilRef.current - now > 58_000) return;
    touchPausedUntilRef.current = now + 60_000;
    setTouchPauseTick((tick) => tick + 1);
  }, []);

  useEffect(() => {
    if (isBannerHovered || !(tabAutoplaySeconds > 0)) return;
    const interval = setInterval(() => {
      if (Date.now() < touchPausedUntilRef.current) return;
      if (window.innerWidth >= 768) {
        setActiveTab((prev) => {
          const order = ["current", "hourly", "daily", "ai", "astro", "archive"];
          const nextIndex = (order.indexOf(prev) + 1) % order.length;
          return order[nextIndex];
        });
      }
    }, tabAutoplaySeconds * 1000);
    return () => clearInterval(interval);
  }, [isBannerHovered, tabAutoplaySeconds, touchPauseTick]);

  return {
    setIsBannerHovered, tabAutoplayCard, tabAutoplay, tabAutoplaySeconds, setCardTabAutoplay,
    resetCardTabAutoplay, pauseAutoplayOnTouch,
  };
};
