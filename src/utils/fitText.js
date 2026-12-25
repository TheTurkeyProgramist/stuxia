// Скільки тексту влазить в один рядок. measure(text) → ширина в пікселях.

/** Найдовший початок text, не ширший за max. Рахуємо цілими символами, тож емодзі не розрізає. */
export const fitText = (text, max, measure) => {
  if (measure(text) <= max) return text;
  const chars = [...text];
  let low = 0;
  let high = chars.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (measure(chars.slice(0, mid).join("")) <= max) low = mid;
    else high = mid - 1;
  }
  return chars.slice(0, low).join("");
};

let ctx = null;
/** Вимірювач ширини для шрифту в записі CSS («600 13px Arial»). */
export const textMeasurer = (font) => (text) => {
  ctx ||= document.createElement("canvas").getContext("2d");
  ctx.font = font;
  return ctx.measureText(text).width;
};
