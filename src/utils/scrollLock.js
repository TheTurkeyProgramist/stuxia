// Спільне блокування прокрутки сторінки під модалками. Лічильник потрібен, щоб модалки, які
// перекриваються в часі, не «запам'ятовували» чужий overflow:hidden і не лишали сторінку без скролбара.
let count = 0;
let saved = null;

/** Блокує прокрутку html/body. Повертає функцію зняття (безпечно викликати раз). */
export function lockScroll() {
  if (typeof document === "undefined") return () => {};
  const { documentElement: html, body } = document;
  if (count === 0) {
    saved = [html.style.overflow, body.style.overflow];
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
  }
  count += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    count -= 1;
    if (count === 0 && saved) {
      html.style.overflow = saved[0];
      body.style.overflow = saved[1];
      saved = null;
    }
  };
}
