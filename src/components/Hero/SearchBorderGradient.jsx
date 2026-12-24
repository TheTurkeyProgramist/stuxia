import React, { useEffect, useRef } from "react";
import { useAnimationsDisabled } from "../../utils/animationsPref";

const TURN_MS = 28_000; // повне коло переливу
const STEP_MS = 200;

/**
 * Різнобарвний перелив рамки пошуку. Раніше його крутив SMIL (<animateTransform>) 60 разів на секунду,
 * і щоразу заново рахувалися три розмиття світіння — половина головного потоку на телефоні.
 * Коло триває 28 с, тож 5 кроків на секунду (по 2,6°) на око такі ж плавні.
 */
export default function SearchBorderGradient({ id }) {
  const ref = useRef(null);
  const disabled = useAnimationsDisabled();

  useEffect(() => {
    const el = ref.current;
    if (disabled || !el || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    let timer = 0;
    const turn = () => {
      if (document.hidden) return;
      const angle = ((performance.now() % TURN_MS) / TURN_MS) * 360;
      el.setAttribute("gradientTransform", `rotate(${angle.toFixed(1)} 0.5 0.5)`);
    };
    const start = () => {
      timer ||= setInterval(turn, STEP_MS);
    };
    const stop = () => {
      clearInterval(timer);
      timer = 0;
    };
    // Рамки не видно — не крутимо
    const observer = new IntersectionObserver((entries) => (entries.at(-1).isIntersecting ? start() : stop()));
    observer.observe(el.ownerSVGElement);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [disabled]);

  return (
    <linearGradient ref={ref} id={id} x1="0%" y1="0%" x2="100%" y2="0%" gradientTransform="rotate(0 0.5 0.5)">
      <stop offset="0%" stopColor="#00bfff" />
      <stop offset="50%" stopColor="#a855f7" />
      <stop offset="100%" stopColor="#ffd400" />
    </linearGradient>
  );
}
