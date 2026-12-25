import { describe, expect, test } from "bun:test";
import { fitWidth, shouldCollapse } from "./panelWidth.js";

describe("ширина правої панелі", () => {
  test("у межах — така, як тягнуть", () => {
    expect(fitWidth(800, 1600)).toBe(50);
  });
  test("не вужча за мінімум і не затуляє поля", () => {
    expect(fitWidth(200, 1600)).toBe(17.5);
    expect(fitWidth(1590, 1600)).toBe(76.25);
  });
  test("тісна робоча зона — мінімум панелі важливіший", () => {
    expect(fitWidth(500, 560)).toBe(50);
  });
  test("згортається лише біля самого краю", () => {
    expect(shouldCollapse(139)).toBe(true);
    expect(shouldCollapse(200)).toBe(false);
  });
});
