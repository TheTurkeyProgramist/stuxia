import { useEffect, useRef } from "react";

export const useCarouselArrowY = ({ childCount, scrollRef }) => {
  // Стрілки ◀ ▶ — посередині ВИДИМОЇ частини карток: картка на телефоні вища за екран,
  // і стрілка посередині всієї картки то зникала за краєм, то сиділа на тексті.
  // Пишемо CSS-змінну напряму (без setState) — прокрутка не перемальовує карусель
  const carouselMainRef = useRef(null);
  useEffect(() => {
    if (childCount < 2) return undefined;
    let raf = 0;
    const EDGE = 30; // стрілка не підходить до краю картки ближче
    const update = () => {
      raf = 0;
      const main = carouselMainRef.current;
      const cards = scrollRef.current;
      if (!main || !cards) return;
      const m = main.getBoundingClientRect();
      const c = cards.getBoundingClientRect();
      const visTop = Math.max(c.top, 0);
      const visBottom = Math.min(c.bottom, window.innerHeight);
      const center = visBottom - visTop > 2 * EDGE ? (visTop + visBottom) / 2 : (c.top + c.bottom) / 2;
      const y = Math.min(Math.max(center, c.top + EDGE), c.bottom - EDGE) - m.top;
      main.style.setProperty("--carousel-arrow-y", `${Math.round(y)}px`);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    // capture: ловимо прокрутку і сторінки, і будь-якого контейнера-прокрутника
    window.addEventListener("scroll", schedule, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
    };
  }, [childCount]);

  return { carouselMainRef };
};
