import { useState, useEffect, Suspense, useRef } from "react";
import MapPlaceholder from "./MapPlaceholder.jsx";
import { lazyWithRetry } from "../../utils/lazyWithRetry.js";

const loadClimateMap = () => import("./ClimateMap.jsx");
const ClimateMap = lazyWithRetry(loadClimateMap);

// Монтуємо ClimateMap (відео + iframe) лише коли секція наближається до viewport.
export const LazyClimateMap = (props) => {
  const placeholderRef = useRef(null);
  const [isNearViewport, setIsNearViewport] = useState(false);

  useEffect(() => {
    if (isNearViewport) return;
    const el = placeholderRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          setIsNearViewport(true);
        }
      },
      { rootMargin: "300px", threshold: 0 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isNearViewport]);

  // Код карти — з першою ж прокруткою: поки людина догортає до неї, він уже завантажений
  useEffect(() => {
    const stop = () => window.removeEventListener("scroll", load, { capture: true });
    const load = (e) => {
      // Каруселі всередині сторінки теж шлють scroll — чекаємо саме на прокрутку сторінки
      // (у дзеркальному режимі скролиться body)
      if (e.target !== document && e.target !== document.body) return;
      stop();
      loadClimateMap().catch(() => {}); // не вийшло — lazyWithRetry спробує ще
    };
    window.addEventListener("scroll", load, { capture: true, passive: true });
    return stop;
  }, []);

  const placeholder = <MapPlaceholder ref={placeholderRef} isDarkMode={props.isDarkMode} />;

  if (!isNearViewport) return placeholder;

  return (
    <Suspense fallback={placeholder}>
      <ClimateMap {...props} />
    </Suspense>
  );
};
