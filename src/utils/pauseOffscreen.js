// Анімації всередині SVG змушують браузер щокадру перераховувати макет — навіть коли іконки
// не видно. Один спільний спостерігач ставить data-off тим, що за межами екрана,
// а стилі компонента спиняють їх (animation-play-state: paused).
let observer = null;

/** ref для <svg>: React 19 сам викличе повернуту функцію, коли елемент зникне. */
export const pauseOffscreen = (el) => {
  if (!el || typeof IntersectionObserver === "undefined") return undefined;
  observer ||= new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.toggleAttribute("data-off", !e.isIntersecting)),
    { rootMargin: "80px" },
  );
  observer.observe(el);
  return () => observer.unobserve(el);
};
