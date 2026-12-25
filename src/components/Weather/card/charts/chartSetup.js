import { fastsPlugin } from "../../../../utils/chartFasts.js";
import { fadePlugin } from "../../../../utils/chartFade";
import { axisStripPlugin } from "../../../../utils/chartAxisStrip.js";
import { hotOutlinePlugin } from "../../../../utils/tempColors";
import { valueLabelsPlugin } from "../../../../utils/chartWeatherIcon";

// Плагіни Chart.js для основних графіків (стабільний масив — щоб графік не перестворювався)
export const CHART_PLUGINS = [axisStripPlugin, fastsPlugin, valueLabelsPlugin, hotOutlinePlugin, fadePlugin];

// Спливні підказки на точках графіків: "true" — вимкнені
export const CHART_TIPS_OFF_KEY = "chart_tooltips_off";
// Сховані кольорові шкали під графіком (спільно для всіх графіків і карток)
// Осі графіків: рівно 6 позначок на обох, щоб праві числа стояли напроти ліній сітки
const AXIS_LINES = 6;
export const TEMP_STEPS = [1, 2, 3, 4, 5, 8, 10]; // температура — лише цілими градусами
export const VALUE_STEPS = [1, 1.5, 2, 3, 4, 5, 8, 10];
export const sixAxisLines = (steps) => (axis) => {
  const { min, max } = axis;
  if (!Number.isFinite(min) || !Number.isFinite(max)) return;
  const spaces = AXIS_LINES - 1;
  const raw = Math.max((max - min) / spaces, steps === TEMP_STEPS ? 1 : 0.1);
  let pow = 10 ** Math.floor(Math.log10(raw));
  let step;
  let low;
  for (let i = 0; ; i += 1) {
    if (i === steps.length) {
      i = 0;
      pow *= 10;
    }
    step = steps[i] * pow;
    low = Math.floor(min / step) * step;
    if (step >= raw - 1e-9 && low + step * spaces >= max - 1e-9) break;
  }
  // Вільне місце ділимо порівну зверху й знизу, але вітер чи опади не пускаємо нижче нуля
  const spare = Math.floor((low + step * spaces - max) / step + 1e-9);
  low -= Math.floor(spare / 2) * step;
  if (steps !== TEMP_STEPS && min >= 0) low = Math.max(0, low);
  const round = (v) => Number(v.toFixed(4));
  axis.ticks = Array.from({ length: AXIS_LINES }, (_, i) => ({ value: round(low + step * i) }));
  axis.min = axis.ticks[0].value;
  axis.max = axis.ticks[spaces].value;
};
export const TEMP_SCALE_OFF_KEY = "chart_scale_temp_off";
export const RIGHT_SCALE_OFF_KEY = "chart_scale_right_off";

/* Заливка під лінією правої осі: насичена біля лінії, донизу тане */
export const areaGradient = (rgb, opacity) => (context) => {
  const { ctx, chartArea } = context.chart;
  if (!chartArea) return `rgba(${rgb}, ${opacity * 0.2})`;
  const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
  gradient.addColorStop(0, `rgba(${rgb}, ${opacity * 0.45})`);
  gradient.addColorStop(1, `rgba(${rgb}, 0)`);
  return gradient;
};
