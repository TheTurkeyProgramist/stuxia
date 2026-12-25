import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import { SKIN_PALETTES, mapColor, mapDeclaration, mapValue, parseColor } from "./skinColors.js";
import { pickTemplate } from "./skinStore.js";
import { penStep } from "./skinPen.js";

const palettes = Object.entries(SKIN_PALETTES).flatMap(([skin, modes]) =>
  Object.entries(modes).map(([mode, pal]) => [`${skin}-${mode}`, pal]),
);
const luminance = ([r, g, b]) => {
  const f = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("переклад кольорів у палітру теми", () => {
  const ink = SKIN_PALETTES.ink.light;

  test("розбирає всі формати кольорів", () => {
    expect(parseColor("#fff")).toEqual([255, 255, 255, 1]);
    expect(parseColor("rgba(0, 10, 20, .5)")).toEqual([0, 10, 20, 0.5]);
    expect(parseColor("rgb(0 10 20 / 50%)")).toEqual([0, 10, 20, 0.5]);
    expect(parseColor("hsl(120, 100%, 50%)")).toEqual([0, 255, 0, 1]);
    expect(parseColor("var(--x)")).toBeNull();
    expect(parseColor("currentColor")).toBeNull();
  });

  test.each(palettes)("%s: будь-який текст читається на будь-якому тлі", (_, pal) => {
    const samples = ["#fff", "#000", "#888", "#00ffe5", "#ffb36c", "#ff0000", "#8a2be2", "#ddff00", "#1c1c1f", "#2f81f7"];
    for (const text of samples)
      for (const bg of samples) {
        const t = parseColor(mapColor(parseColor(text), "text", pal));
        const b = parseColor(mapColor(parseColor(bg), "bg", pal));
        expect(contrast(t, b)).toBeGreaterThan(3);
      }
    expect(contrast(pal.ink, pal.paper)).toBeGreaterThan(10);
  });

  test("посилання, змінні й шкали лишаються як були", () => {
    expect(mapValue("url(#black) red", "bg", ink)).toStartWith("url(#black) ");
    expect(mapDeclaration("background", "var(--x)", ink)).toBeNull();
    expect(mapDeclaration("mask-image", "linear-gradient(#000, transparent)", ink)).toBeNull();
    expect(mapDeclaration("width", "10px", ink)).toBeNull();
    expect(mapDeclaration("background", "linear-gradient(90deg, #00f, #0f0, #ff0, #f00)", ink)).toBeNull();
  });

  test("роль власної змінної визначає її назва", () => {
    expect(mapDeclaration("--s-bg", "#202020", ink)).not.toBeNull();
    expect(mapDeclaration("--s-ink", "255,255,255", ink)).toBe(ink.ink.join(","));
    expect(mapDeclaration("--icon-color", "#f472b6", ink)).toBe(`rgb(${ink.paints.pink.join(",")})`);
    expect(mapDeclaration("--s-on-accent", "#1c1c1f", ink)).toBe(`rgb(${ink.paper.join(",")})`);
  });
});

test("усі файли з skins.css існують", () => {
  const css = fs.readFileSync(new URL("./skins.css", import.meta.url), "utf8");
  const urls = [...css.matchAll(/url\("(\.\.[^"]+)"\)/g)].map((m) => m[1]);
  expect(urls.length).toBeGreaterThan(20);
  for (const url of urls) expect(fs.existsSync(new URL(url, import.meta.url))).toBe(true);
});

test("олівець теми: спершу шаблон на ній, далі порожній, інакше поточний", () => {
  expect(pickTemplate("ink", { skins: { 2: "ink" }, counts: [0, 0, 4], active: 0 })).toBe(2);
  expect(pickTemplate("ink", { skins: { 0: "ink", 1: "ink" }, counts: [1, 1, 0], active: 1 })).toBe(1);
  expect(pickTemplate("ink", { skins: { 0: "sakura" }, counts: [0, 3, 0], active: 1 })).toBe(2);
  expect(pickTemplate("ink", { skins: {}, counts: [2, 3, 1], active: 1 })).toBe(1);
});

test("перо: доганяє друк і не перескакує кінець", () => {
  expect(penStep(0.4, 16)).toBeCloseTo(0.4);
  let left = 60;
  let ms = 0;
  while (left > 0.5) { left -= penStep(left, 16); ms += 16; }
  expect(ms).toBeLessThan(400);
});
