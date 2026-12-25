import { describe, expect, test } from "bun:test";
import { fitText } from "./fitText.js";

const measure = (text) => [...text].reduce((sum, c) => sum + (c === "Ш" ? 12 : 6), 0);

describe("fitText", () => {
  test("те, що влазить, не змінюємо", () => expect(fitText("шаблон", 60, measure)).toBe("шаблон"));
  test("обрізає за шириною, а не за кількістю літер", () => {
    expect(fitText("а".repeat(50), 60, measure)).toBe("а".repeat(10));
    expect(fitText("Ш".repeat(50), 60, measure)).toBe("Ш".repeat(5));
  });
  test("порожній рядок і замале місце", () => {
    expect(fitText("", 60, measure)).toBe("");
    expect(fitText("Ш", 5, measure)).toBe("");
  });
});
