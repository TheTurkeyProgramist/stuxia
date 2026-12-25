import { useState, useEffect, useRef } from "react";
import { DAILY_BLOCKS_GAP } from "../cardConstants.js";

// Гортання блоків «16 днів»
export const useDailyBlocksPaging = ({ isNarrowScreen, dailyList, showPastDay }) => {
  // Блоки 16 днів: «all» — усі в ряд із прокруткою, «2» — по 2 дні на сторінку з гортанням.
  // Вибір спільний для всіх карток і запам'ятовується
  // Блоки 16 днів — завжди «по 2 дні»: усі дні в ряду (можна гортати скролом),
  // а стрілки ‹ › швидко перескакують на наступну пару
  // Телефон — по ОДНОМУ дню на всю ширину: у пів ширини (~190px) 12 плиток, день/ніч і опис
  // погоди переносились і обрізались. На всю ширину плитки стають по 3 в ряд
  const dailyBlocksPaging = isNarrowScreen ? 1 : 2;
  // Проміжок між картками блоків (години й дні): на телефоні вужчий — більше місця самим карткам
  const blocksGap = isNarrowScreen ? 0 : DAILY_BLOCKS_GAP;
  const [dailyBlocksPage, setDailyBlocksPage] = useState(0);
  const dailyBlocksPages = dailyBlocksPaging ? Math.max(1, Math.ceil(dailyList.length / dailyBlocksPaging)) : 1;
  const safeDailyBlocksPage = Math.min(dailyBlocksPage, dailyBlocksPages - 1);
  const dailyBlocksScrollRef = useRef(null);
  const dailyBlocksScrollRaf = useRef(0);

  // Ширина однієї «сторінки» (пари карток із проміжками) у пікселях прокрутки
  const getDailyBlocksStep = () => {
    const firstCard = dailyBlocksScrollRef.current?.firstElementChild?.firstElementChild;
    return firstCard ? (firstCard.offsetWidth + blocksGap) * dailyBlocksPaging : 0;
  };

  // Стрілки: плавно прокручуємо до потрібної пари днів
  const goToDailyBlocksPage = (page) => {
    const target = Math.max(0, Math.min(page, dailyBlocksPages - 1));
    setDailyBlocksPage(target);
    const el = dailyBlocksScrollRef.current;
    if (!el) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: target * getDailyBlocksStep(), behavior: reduce ? "auto" : "smooth" });
  };

  // Прокрутка мишею/пальцем — номер сторінки й дати в підписі встигають за нею
  const handleDailyBlocksScroll = () => {
    cancelAnimationFrame(dailyBlocksScrollRaf.current);
    dailyBlocksScrollRaf.current = requestAnimationFrame(() => {
      const el = dailyBlocksScrollRef.current;
      const step = getDailyBlocksStep();
      if (!el || !step) return;
      const atEnd = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2;
      setDailyBlocksPage(atEnd ? dailyBlocksPages - 1 : Math.round(el.scrollLeft / step));
    });
  };

  // Перемкнули режим або вчорашній день — починаємо з першої пари
  useEffect(() => {
    setDailyBlocksPage(0);
    dailyBlocksScrollRef.current?.scrollTo({ left: 0 });
  }, [dailyBlocksPaging, showPastDay]);
  useEffect(() => () => cancelAnimationFrame(dailyBlocksScrollRaf.current), []);

  return {
    dailyBlocksPaging, blocksGap, dailyBlocksPages, safeDailyBlocksPage, dailyBlocksScrollRef,
    goToDailyBlocksPage, handleDailyBlocksScroll,
  };
};
