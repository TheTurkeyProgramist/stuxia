// Ширина правої панелі Декоратора — у відсотках робочої зони, щоб після зміни вікна пропорція лишалася.
export const DEFAULT_WIDTH = 46;
const MIN_PANEL_PX = 280;
const MIN_CONTENT_PX = 380; // поля зліва мають лишатися зручними
const COLLAPSE_PX = 140; // затягнули майже до краю — згортаємо, як у VS Code

const round = (value) => Math.round(value * 100) / 100;

/** Найближча дозволена ширина (%) для бажаної в пікселях. */
export const fitWidth = (px, total) => {
  const max = Math.max(MIN_PANEL_PX, total - MIN_CONTENT_PX);
  return round((Math.min(Math.max(px, MIN_PANEL_PX), max) / total) * 100);
};

export const shouldCollapse = (px) => px < COLLAPSE_PX;
