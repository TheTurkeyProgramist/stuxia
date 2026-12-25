import { getWindDirectionText } from "../../../../utils/windUtils";
import {
  createChartWeatherIcon, getChartIconKey, createChartWindArrow,
} from "../../../../utils/chartWeatherIcon";

// Кеш canvas-іконок для точок графіків: картка рендериться щосекунди, і без кешу
// десятки іконок (з емодзі) малювались заново, а графік бачив «нові» дані
const chartCanvasCache = new Map();
const rememberChartCanvas = (key, canvas) => {
  if (chartCanvasCache.size > 400) chartCanvasCache.clear();
  chartCanvasCache.set(key, canvas);
};

// item — погодинний/денний запис (потрібні weather_code та is_day)
export const createIconCanvas = (item, size = 28, dangerColor = null, opacity = 1) => {
  // Однакові іконки не малюємо заново: той самий canvas — і графік не бачить змін
  const cacheKey = `wicon|${getChartIconKey(item)}|${size}|${dangerColor}|${opacity}`;
  const cached = chartCanvasCache.get(cacheKey);
  if (cached) return cached;
  const canvas = createChartWeatherIcon(item, size, dangerColor, opacity);
  rememberChartCanvas(cacheKey, canvas);
  return canvas;
};
// Стрілка вітру (react-icons, векторно): показує, КУДИ дме вітер — як ⬇ у блоках прогнозу
export const createDirectionArrowCanvas = (degrees, size = 22, opacity = 1, strong = false) => {
// Кут з кроком 5° — точно, але варіантів небагато, тож кешуємо
const snapped = (Math.round(((((Number(degrees) || 0) % 360) + 360) % 360) / 5) * 5) % 360;
const cacheKey = `arrow2|${snapped}|${size}|${opacity}|${strong ? 1 : 0}`;
const cached = chartCanvasCache.get(cacheKey);
if (cached) return cached;
const canvas = createChartWindArrow(snapped, size, opacity, strong);
rememberChartCanvas(cacheKey, canvas);
return canvas;
};

// Короткий підпис значення біля точки графіка
export const formatChartTempLabel = (value, suffix) => {
if (value === null || value === undefined || !Number.isFinite(Number(value))) return "";
return suffix === "K" ? `${value}K` : suffix === "°F" ? `${value}°F` : `${value}°`;
};
export const getWindDirectionLabel = (degrees) => {
  const normalizedDegrees = ((Number(degrees) || 0) % 360 + 360) % 360;
  const snappedDegrees = Math.round(normalizedDegrees / 45) * 45;
  return getWindDirectionText(snappedDegrees % 360);
};
