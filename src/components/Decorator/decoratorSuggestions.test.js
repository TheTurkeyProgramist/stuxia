import { describe, expect, test } from "bun:test";
import { CUSTOM_VALUE_SUGGESTIONS, VALUE_SUGGESTIONS, suggestionsFor } from "./decoratorSuggestions";

describe("підказки Декоратора", () => {
  // Помилка під час завантаження модуля не дає відкрити модалку Декоратора
  test("кожна властивість має непорожній список значень", () => {
    [VALUE_SUGGESTIONS, CUSTOM_VALUE_SUGGESTIONS].forEach((map) =>
      Object.keys(map).forEach((key) => expect(map[key].length).toBeGreaterThan(0)),
    );
  });

  test("camelCase і kebab-case дають той самий список", () => {
    const values = (prop) => suggestionsFor(prop).map((item) => item.value);
    expect(values("letterSpacing")).toContain("0.5px");
    expect(values("letterSpacing")).toEqual(values("letter-spacing"));
  });

  test("розмиття позначене як повільне", () => {
    const blur = suggestionsFor("backdropFilter").filter((item) => /blur\(/.test(item.value));
    expect(blur.length).toBeGreaterThan(0);
    expect(blur.every((item) => item.slow)).toBe(true);
  });
});
