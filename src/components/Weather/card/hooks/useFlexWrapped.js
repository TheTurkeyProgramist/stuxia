import { useState, useCallback, useRef } from "react";

// Підказка над графіком: як читати стрілки вітру й підписи біля точок
// Підказка-компас стоїть у рядку легенди між кнопками, тож висоту графіка не забирає
/** Чи перенісся flex-рядок на 2+ ряди: останній дочірній елемент нижче за перший.
    Повертає [callback-ref для контейнера, wrapped] */
export const useFlexWrapped = () => {
  const [wrapped, setWrapped] = useState(false);
  const observerRef = useRef(null);
  const ref = useCallback((el) => {
    observerRef.current?.disconnect();
    observerRef.current = null;
    if (!el || typeof ResizeObserver === "undefined") return;
    const check = () => {
      const kids = el.children;
      if (kids.length < 2) return;
      setWrapped(kids[kids.length - 1].offsetTop > kids[0].offsetTop + 4);
    };
    const observer = new ResizeObserver(check);
    observer.observe(el);
    // Діти теж: перенос міг статися через зміну вмісту (бейдж тренду, шрифти)
    Array.from(el.children).forEach((child) => observer.observe(child));
    observerRef.current = observer;
    check();
  }, []);
  // Окремого useEffect-очищення не треба: при розмонтуванні React сам
  // викликає ref(null) — там і disconnect.
  return [ref, wrapped];
};
