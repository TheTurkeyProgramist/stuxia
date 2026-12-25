// «Камера» панелі «Наживо»: який шматок сторінки видно і в якому масштабі.
// Сторінка в iframe завжди завширшки з вікно (size.width × size.height), size.scale вміщає її цілком,
// size.stageWidth × size.stageHeight — сама панель на екрані.

const MAX_AUTO_SCALE = 2; // дрібну іконку не роздуваємо на всю панель — видно й сусідів
const MAX_SCALE = 4;
const ZOOM_STEP = 1.3;
const FILL_WIDTH = 0.72; // яку частину панелі займає елемент
const FILL_HEIGHT = 0.6;

export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/**
 * Масштаб, у якому елемент видно зблизька: цілим, а широкий і низький (рядок на всю сторінку) — у
 * справжньому розмірі, бо цілим він був би дрібним. Ніколи не дрібніше за всю сторінку.
 */
export const closeUpScale = (rect, size) => {
  const byWidth = (size.stageWidth * FILL_WIDTH) / (rect.width || 1);
  const byHeight = (size.stageHeight * FILL_HEIGHT) / (rect.height || 1);
  const scale = Math.min(byHeight, Math.max(byWidth, 1));
  return clamp(scale, size.scale, Math.max(size.scale, MAX_AUTO_SCALE));
};

/** steps натискань «+» (або «−», якщо від'ємне) від масштабу scale. */
export const stepScale = (scale, steps, min) => clamp(scale * ZOOM_STEP ** steps, min, Math.max(min, MAX_SCALE));

/** Верх видимої частини в координатах сторінки: елемент по центру, а зависокий — від свого верху. */
export const topFor = (rect, scrollY, seenHeight, margin) =>
  scrollY + (rect.height > seenHeight ? rect.top - margin : rect.top + (rect.height - seenHeight) / 2);

/**
 * Те саме для закріпленого елемента: він стоїть на місці у вікні, тож верхній (шапку) показуємо з
 * верху сторінки, нижній — з її кінця. want — потрібний зсув усередині вікна, spare — його межа.
 */
export const fixedTop = (want, spare, maxScroll) => (want <= spare / 2 ? want : maxScroll + want);

/**
 * Ділить верх камери на прокрутку сторінки (scroll) і зсув картинки (shift): видима частина нижча за
 * вікно iframe, тож тримаємо її посередині, а біля країв сторінки доводимо зсувом.
 */
export const placeView = (cam, size, maxScroll) => {
  const spareX = Math.max(0, size.width - size.stageWidth / cam.scale);
  const spareY = Math.max(0, size.height - size.stageHeight / cam.scale);
  const top = clamp(cam.top, 0, maxScroll + spareY);
  const scroll = clamp(Math.round(top - spareY / 2), 0, maxScroll);
  return { left: clamp(cam.left, 0, spareX), top, scroll, shift: clamp(top - scroll, 0, spareY) };
};
