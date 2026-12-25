import { describe, expect, test } from "bun:test";
import { collectVocabulary, correctWords, layoutVariants, typoDistance } from "./searchCorrect.js";

const vocabulary = collectVocabulary([
  "режим декоратора css редактор",
  "фільтр новин",
  "фонова музика та об'єм звуку",
  "колір фону ґрунт її",
  "тема сайту telegram",
]);
const first = (query) => correctWords(query.split(" "), vocabulary)[0]?.join(" ");

describe("не та розкладка", () => {
  test("випадок зі скриншота", () => expect(first("ht;bv ltrjhfnjhf")).toBe("режим декоратора"));
  test("усі українські літери, зокрема ті, що на розділових знаках", () => {
    expect(layoutVariants("a]")).toContain("фї");
    expect(layoutVariants("[',.\\")).toContain("хєбюґ");
    expect(layoutVariants("{\"<>")).toContain("хєбю");
  });
  test("латиниця, набрана кирилицею", () => expect(first("еудупкфь")).toBe("telegram"));
  test("половина запиту вже правильна", () => expect(first("css htlfrnjh")).toBe("css редактор"));
  test("недописане слово", () => expect(first("ltrjh")).toBe("декор"));
});

describe("описки", () => {
  test("заміна, пропуск, зайва й переставлені літери", () => {
    expect(first("декоротора")).toBe("декоратора");
    expect(first("музка")).toBe("музика");
    expect(first("новиин")).toBe("новин");
    expect(first("рижем декортаора")).toBeUndefined(); // «рижем» — дві помилки в короткому слові
    expect(first("режмм декортаора")).toBe("режим декоратора");
  });
  test("описка в чужій розкладці", () => expect(first("ltrjhjnjhf")).toBe("декоратора"));
  test("короткі слова не вгадуємо", () => expect(first("тон")).toBeUndefined());
  test("безглуздий запит нічого не дає", () => expect(correctWords(["йййййй"], vocabulary)).toEqual([]));
  test("одне нерозпізнане слово — без здогадок", () => expect(correctWords(["режим", "ъъъъъ"], vocabulary)).toEqual([]));
  test("правильний запит не змінюємо", () => expect(correctWords(["режим"], vocabulary)).toEqual([]));
  test("відстань до початку слова", () => {
    expect(typoDistance("декар", "декоратора")).toEqual({ distance: 1, end: 5 });
    expect(typoDistance("тмеа", "тема").distance).toBe(1);
  });
});
