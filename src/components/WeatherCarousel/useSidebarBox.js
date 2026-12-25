import { useState, useEffect } from "react";
import { CARD_MAIN_HEIGHT } from "./carouselStyles.js";

// Висота бокової панелі за активною карткою і місце номерів у картці
export const useSidebarBox = ({ isWideRow, activeIndex, childCount, scrollRef }) => {
  // Планшет/ПК: міряємо рамку поточної картки — по ній панель міст бере верх і висоту,
  // а номери 1, 2, 3… стають у низ основної частини картки (не під карткою).
  // ResizeObserver — бо висота картки міняється (вкладки, графік, завантаження)
  const [sidebarBox, setSidebarBox] = useState(null);
  useEffect(() => {
    // Панель є і з однією карткою (рівняється по ній), і без карток — тоді має власну висоту
    if (!isWideRow || childCount < 1) {
      setSidebarBox(null);
      return undefined;
    }
    const container = scrollRef.current;
    const slide = container?.children[activeIndex];
    const card = slide?.querySelector("[data-weather-card]") || slide;
    if (!container || !card) return undefined;
    const measure = () => {
      const containerRect = container.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      if (cardRect.height <= 0) return;
      const main = card.querySelector("[data-weather-card-main]");
      const mainRect = main?.getBoundingClientRect();
      // Ліво рахуємо від картки, а не від екрана: під час гортання картка ще їде,
      // а на місці вона завжди стоїть біля лівого відступу контейнера
      const paddingLeft = parseFloat(getComputedStyle(container).paddingLeft) || 0;
      const next = {
        top: Math.max(0, Math.round(cardRect.top - containerRect.top)),
        height: Math.round(cardRect.height),
        mainLeft: Math.round(paddingLeft + (mainRect ? mainRect.left - cardRect.left : 0)),
        mainWidth: Math.round(mainRect ? mainRect.width : cardRect.width),
        // Без номерів основна частина вища (MainBannerArea) — рахуємо від звичайної висоти,
        // щоб номери зникали й з'являлися на своєму місці, а не стрибали
        mainBottom: Math.round(
          (mainRect ? mainRect.top + Math.min(mainRect.height, CARD_MAIN_HEIGHT) : cardRect.bottom) - containerRect.top,
        ),
        cardBottom: Math.round(cardRect.bottom - containerRect.top),
      };
      setSidebarBox((prev) =>
        prev && Object.keys(next).every((key) => prev[key] === next[key]) ? prev : next,
      );
    };
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    observer.observe(container);
    return () => observer.disconnect();
  }, [isWideRow, activeIndex, childCount]);

  // Окремо вимикаються в «Налаштування» картки та в панелі міст
  const numbersInCard = isWideRow && !!sidebarBox;
  // Номери — по центру смуги між основною частиною картки й її нижньою рамкою.
  // Якщо смуга вужча за кнопки (30px + запас) — ставимо по центру смуги 40px,
  // яку основна частина лишає під номери (padding-bottom у MainBannerArea, card/styles/cardLayoutStyles.js)
  const NUMBER_BUTTON_ROOM = 40;
  const numbersCenterY = numbersInCard
    ? sidebarBox.cardBottom - sidebarBox.mainBottom >= NUMBER_BUTTON_ROOM
      ? (sidebarBox.mainBottom + sidebarBox.cardBottom) / 2
      : sidebarBox.mainBottom - NUMBER_BUTTON_ROOM / 2
    : 0;

  return { sidebarBox, numbersInCard, numbersCenterY };
};
