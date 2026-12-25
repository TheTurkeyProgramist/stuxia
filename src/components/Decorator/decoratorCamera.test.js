import { describe, expect, test } from "bun:test";
import { closeUpScale, fixedTop, placeView, stepScale, topFor } from "./decoratorCamera.js";

// Вікно 1900×1300 у панелі 680×465
const size = { width: 1900, height: 1300, scale: 680 / 1900, stageWidth: 680, stageHeight: 465 };

describe("камера «Наживо»", () => {
  test("малий елемент видно зблизька, великий — цілим", () => {
    expect(closeUpScale({ width: 220, height: 60 }, size)).toBe(2);
    const card = closeUpScale({ width: 600, height: 300 }, size);
    expect(card).toBeGreaterThan(size.scale * 2);
    expect(300 * card).toBeLessThanOrEqual(465);
    expect(closeUpScale({ width: 1900, height: 9000 }, size)).toBe(size.scale);
    expect(closeUpScale({ width: 0, height: 0 }, size)).toBe(2);
  });

  test("рядок на всю сторінку — у справжньому розмірі, а не дрібно", () => {
    expect(closeUpScale({ width: 1700, height: 40 }, size)).toBe(1);
    expect(closeUpScale({ width: 1700, height: 600 }, size)).toBeCloseTo(0.465);
  });

  test("«−» не віддаляє далі за всю сторінку, «+» має межу", () => {
    expect(stepScale(1, -6, size.scale)).toBe(size.scale);
    expect(stepScale(2, 6, size.scale)).toBe(4);
    expect(stepScale(1, 1, size.scale)).toBeCloseTo(1.3);
  });

  test("видима частина збігається із заданою біля верху, посередині й унизу", () => {
    const maxScroll = 5000;
    for (const top of [0, 40, 700, 2500, 5000, 6000]) {
      const view = placeView({ scale: 2, left: 300, top }, size, maxScroll);
      expect(view.scroll + view.shift).toBeCloseTo(top);
      expect(view.scroll).toBeGreaterThanOrEqual(0);
      expect(view.scroll).toBeLessThanOrEqual(maxScroll);
      expect(view.shift).toBeGreaterThanOrEqual(0);
      expect(view.shift + size.stageHeight / 2).toBeLessThanOrEqual(size.height);
    }
  });

  test("камера не виходить за краї сторінки", () => {
    const a = placeView({ scale: 2, left: -50, top: -50 }, size, 5000);
    expect([a.left, a.top, a.scroll]).toEqual([0, 0, 0]);
    const b = placeView({ scale: 2, left: 9999, top: 99999 }, size, 5000);
    expect(b.left).toBe(1900 - 340);
    expect(b.scroll + b.shift).toBeCloseTo(5000 + 1300 - 232.5);
  });

  test("уся сторінка: без зсуву, лише прокрутка", () => {
    const view = placeView({ scale: size.scale, left: 0, top: 800 }, size, 5000);
    expect(view.left).toBeCloseTo(0);
    expect(view.shift).toBeLessThan(1.5);
    expect(Math.abs(view.scroll - 800)).toBeLessThan(2);
  });

  test("зависокий елемент показуємо від верху, решту — по центру", () => {
    expect(topFor({ top: 100, height: 900 }, 1000, 232, 8)).toBe(1092);
    expect(topFor({ top: 100, height: 32 }, 1000, 232, 8)).toBe(1000);
  });

  test("закріплений елемент: зсув картинки саме такий, як треба", () => {
    const spare = size.height - size.stageHeight / 2;
    for (const want of [0, 20, 400, 700, 1060]) {
      const view = placeView({ scale: 2, left: 0, top: fixedTop(want, spare, 5000) }, size, 5000);
      expect(view.shift).toBeCloseTo(want);
    }
  });
});
