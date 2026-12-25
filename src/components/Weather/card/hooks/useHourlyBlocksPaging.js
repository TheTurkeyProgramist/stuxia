import { useState, useEffect, useRef } from "react";
import { HOURLY_PER_PAGE_PHONE, HOURLY_PER_PAGE_WIDE } from "../cardConstants.js";

// Гортання погодинних блоків
export const useHourlyBlocksPaging = ({
  isNarrowScreen, visibleHourly, selectedHourlyDay, blocksGap,
}) => {
  // Блоки годин — «по 2», як у 16 днях: усі години в ряду (скрол), стрілки ‹ › і список пар
  const [hourlyBlocksPage, setHourlyBlocksPage] = useState(0);
  const hourlyPerPage = isNarrowScreen ? HOURLY_PER_PAGE_PHONE : HOURLY_PER_PAGE_WIDE;
  const hourlyBlocksPages = Math.max(1, Math.ceil(visibleHourly.length / hourlyPerPage));
  const safeHourlyBlocksPage = Math.min(hourlyBlocksPage, hourlyBlocksPages - 1);
  const hourlyBlocksScrollRef = useRef(null);
  const hourlyBlocksScrollRaf = useRef(0);

  const getHourlyBlocksStep = () => {
    const firstCard = hourlyBlocksScrollRef.current?.firstElementChild?.firstElementChild;
    // ПК: перший елемент ряду — уже ціла сторінка 2×2; телефон — одна картка з двох
    return firstCard ? (firstCard.offsetWidth + blocksGap) * (isNarrowScreen ? hourlyPerPage : 1) : 0;
  };

  const goToHourlyBlocksPage = (page) => {
    const target = Math.max(0, Math.min(page, hourlyBlocksPages - 1));
    setHourlyBlocksPage(target);
    const el = hourlyBlocksScrollRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: target * getHourlyBlocksStep(), behavior: reduce ? "auto" : "smooth" });
  };

  // Прокрутка мишею/пальцем — підпис годин встигає за нею
  const handleHourlyBlocksScroll = () => {
    cancelAnimationFrame(hourlyBlocksScrollRaf.current);
    hourlyBlocksScrollRaf.current = requestAnimationFrame(() => {
      const el = hourlyBlocksScrollRef.current;
      const step = getHourlyBlocksStep();
      if (!el || !step) return;
      const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2;
      setHourlyBlocksPage(atEnd ? hourlyBlocksPages - 1 : Math.round(el.scrollLeft / step));
    });
  };

  // Інший день — починаємо з перших годин
  useEffect(() => {
    setHourlyBlocksPage(0);
    hourlyBlocksScrollRef.current?.scrollTo({ left: 0 });
  }, [selectedHourlyDay]);
  useEffect(() => () => cancelAnimationFrame(hourlyBlocksScrollRaf.current), []);

  return {
    hourlyPerPage, hourlyBlocksPages, safeHourlyBlocksPage, hourlyBlocksScrollRef,
    goToHourlyBlocksPage, handleHourlyBlocksScroll,
  };
};
