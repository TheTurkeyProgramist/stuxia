// Нерухомі осі над графіком, який прокручується. Раніше кожна смужка на 50px була ще одним повним
// графіком (отже, три графіки на вкладку); тепер це копія краю основного — за кадр, без розрахунків.
// Смужки шукаємо в рамці [data-chart-frame]: <canvas data-axis-strip="left|right">.
export const AXIS_STRIP_WIDTH = 50;

export const axisStripPlugin = {
  id: "axisStrip",
  // Стоїть першим у списку плагінів: цифр біля точок у смужці ще немає
  afterDatasetsDraw(chart) {
    const source = chart.canvas;
    const strips = source?.closest?.("[data-chart-frame]")?.querySelectorAll("canvas[data-axis-strip]");
    if (!strips?.length || !source.width || !source.height) return;
    const ratio = chart.currentDevicePixelRatio || 1;
    const width = Math.min(source.width, Math.round(AXIS_STRIP_WIDTH * ratio));
    strips.forEach((strip) => {
      if (strip.width !== width || strip.height !== source.height) {
        strip.width = width;
        strip.height = source.height;
        strip.style.height = `${chart.height}px`;
      }
      const ctx = strip.getContext("2d");
      ctx.clearRect(0, 0, width, source.height);
      const x = strip.dataset.axisStrip === "right" ? source.width - width : 0;
      ctx.drawImage(source, x, 0, width, source.height, 0, 0, width, source.height);
    });
  },
};
