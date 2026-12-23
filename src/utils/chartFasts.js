// Плагін Chart.js: смужки постів унизу графіка під їхніми днями, у кожного посту свій колір.
// options.plugins.fasts = { lanes: [{ color, short, labels: ["Різдвяний піст (новий стиль)", "", …] }] }:
// підпис на день, "" — посту немає; short — коротший підпис («новий стиль»), коли повний не вміщається.

/** Кольори постів: dark — на темному тлі, light — на світлому. */
export const FAST_COLORS = {
  greatLent: { dark: "#ee9be3", light: "#96288a" },
  westLent: { dark: "#a9b2ff", light: "#4450c4" },
  ramadanFast: { dark: "#4fd8c0", light: "#0a7564" },
  apostlesFast: { dark: "#f0c04a", light: "#805a00" },
  dormitionFast: { dark: "#74c7ff", light: "#13609c" },
  nativityFast: { dark: "#9bd77a", light: "#3a7019" },
};
export const fastColor = (fast, isDark = true) => FAST_COLORS[fast.name][isDark ? "dark" : "light"];

const HEIGHT = 15;
const REPEAT = 6; // графік гортається вбік — підпис повторюється, щоб його було видно всюди

/** Дні поспіль з однаковим підписом: [{ from, to, label }] */
export const fastRuns = (labels = []) =>
  labels.reduce((runs, label, i) => {
    if (!label) return runs;
    const last = runs[runs.length - 1];
    if (last && last.to === i - 1 && last.label === label) last.to = i;
    else runs.push({ from: i, to: i, label });
    return runs;
  }, []);

/** Смужки з рядами: кожна лягає на найнижчий вільний ряд (0 — унизу), тож під нею не буває порожнього місця. */
export const packRuns = (lanes = []) => {
  const rows = []; // rows[i] — останній зайнятий день ряду
  return lanes
    .flatMap((lane) => fastRuns(lane.labels).map((run) => ({ ...run, color: lane.color, short: lane.short })))
    .sort((a, b) => a.from - b.from || b.to - a.to)
    .map((run) => {
      const free = rows.findIndex((last) => last < run.from);
      const row = free < 0 ? rows.length : free;
      rows[row] = run.to;
      return { ...run, row };
    });
};

const fit = (ctx, text, width, short) => {
  if (ctx.measureText(text).width <= width) return text;
  if (short && ctx.measureText(short).width <= width) return short;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > width) cut = cut.slice(0, -1);
  return cut.length > 2 ? `${cut}…` : "";
};

export const fastsPlugin = {
  id: "fasts",
  beforeDatasetsDraw(chart, _args, options) {
    const lanes = options?.lanes || [];
    const { chartArea, scales, ctx } = chart;
    if (!lanes.length || !chartArea || !scales.x) return;
    const count = chart.data.labels.length;
    const step = chartArea.width / Math.max(1, count);
    ctx.save();
    ctx.font = "700 10px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    // Темний контур, як у цифр на графіку: у світлій темі тло сіре
    ctx.strokeStyle = "rgba(0, 0, 0, 0.7)";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    packRuns(lanes).forEach(({ from, to, label, short, color, row }) => {
      const top = chartArea.bottom - HEIGHT * (row + 1);
      const left = Math.max(chartArea.left, scales.x.getPixelForValue(from) - step / 2 + 1);
      const right = Math.min(chartArea.right, scales.x.getPixelForValue(to) + step / 2 - 1);
      ctx.fillStyle = `${color}40`;
      ctx.fillRect(left, top, right - left, HEIGHT);
      ctx.fillStyle = color;
      ctx.fillRect(left, top + HEIGHT - 2, right - left, 2);
      for (let i = from; i <= to; i += REPEAT) {
        const x = Math.max(left, scales.x.getPixelForValue(i) - step / 2) + 5;
        const room = Math.min(right, x + step * REPEAT) - x - 6;
        const text = fit(ctx, label, room, short);
        if (i > from && text !== label && text !== short) continue; // повтор — лише цілим підписом
        ctx.strokeText(text, x, top + HEIGHT / 2 - 0.5);
        ctx.fillText(text, x, top + HEIGHT / 2 - 0.5);
      }
    });
    ctx.restore();
  },
};
