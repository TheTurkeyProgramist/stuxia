import { describe, test, expect, beforeEach } from "bun:test";
import {
  LIMITS, PACK_FORMAT, applyStrings, checkString, flatten, listPacks, savePack, deletePack, getPack,
  overridesFor, packToFile, parsePackFile,
} from "./customPacks.js";
import { setPref, removePref } from "../utils/prefsStore.js";

const base = { common: { close: "Close", hi: "Hello, {{name}}!" }, ui: { rich: "Press <1>here</1>" } };

beforeEach(() => {
  for (const p of listPacks()) deletePack(p.id);
});

describe("накладання перекладів", () => {
  test("перекладене замінює, решта лишається з основи, оригінал не змінюється", () => {
    const out = applyStrings(base, { "common.close": "Fermi", "nope.key": "x" });
    expect(out.common.close).toBe("Fermi");
    expect(out.common.hi).toBe("Hello, {{name}}!");
    expect(out.nope).toBeUndefined();
    expect(base.common.close).toBe("Close");
  });
  test("рядок із зіпсованими {{…}} чи тегами не застосовується", () => {
    expect(checkString("Hello, {{name}}!", "Saluton!")).toBe("tokens");
    expect(checkString("Hello, {{name}}!", "Saluton, {{ name }}!")).toBeNull();
    expect(checkString("Press <1>here</1>", "Premu <1>ĉi tie</1>")).toBeNull();
    expect(checkString("Press <1>here</1>", "Premu <script>x</script>")).toBe("tokens");
    const out = applyStrings(base, { "common.hi": "Saluton!", "ui.rich": "<img src=x onerror=alert(1)>" });
    expect(out.common.hi).toBe("Hello, {{name}}!");
    expect(out.ui.rich).toBe("Press <1>here</1>");
  });
  test("задовгий рядок відкидається", () => {
    expect(checkString("Close", "x".repeat(LIMITS.textLength + 1))).toBe("long");
  });
  test("flatten", () => {
    expect(flatten(base)).toEqual({ "common.close": "Close", "common.hi": "Hello, {{name}}!", "ui.rich": "Press <1>here</1>" });
  });
});

describe("пакети в браузері", () => {
  test(`не більше ${LIMITS.packs} пакетів`, () => {
    for (let i = 0; i < LIMITS.packs; i++) savePack({ name: `P${i}`, base: "en", strings: {} });
    expect(listPacks().length).toBe(LIMITS.packs);
    expect(() => savePack({ name: "зайвий", base: "en", strings: {} })).toThrow("limit");
    // Оновлення наявного не впирається в ліміт
    const first = listPacks()[0];
    expect(savePack({ ...first, name: "Нова назва" }).name).toBe("Нова назва");
  });
  test("назва обрізається, порожні рядки не зберігаються", () => {
    const p = savePack({ name: "  " + "я".repeat(80), base: "uk", strings: { "a.b": "так", "a.c": "  " } });
    expect(p.name.length).toBe(LIMITS.nameLength);
    expect(p.strings).toEqual({ "a.b": "так" });
  });
  test("активний пакет накладається лише на свою основу", () => {
    const p = savePack({ name: "Eo", base: "en", strings: { "common.close": "Fermi" } });
    setPref("customLangActive", p.id);
    expect(overridesFor("en")).toEqual({ "common.close": "Fermi" });
    expect(overridesFor("uk")).toBeNull();
    deletePack(p.id);
    expect(overridesFor("en")).toBeNull();
    removePref("customLangActive");
  });
});

describe("файли", () => {
  test("скачаний файл завантажується назад, і один, і кілька", () => {
    const p = savePack({ name: "Esperanto", base: "en", strings: { "common.close": "Fermi" } });
    const one = JSON.stringify(packToFile(getPack(p.id)));
    expect(parsePackFile(one, ["en", "uk"])).toEqual([{ name: "Esperanto", base: "en", strings: { "common.close": "Fermi" } }]);
    const all = JSON.stringify({ format: PACK_FORMAT, version: 1, packs: [packToFile(p), packToFile({ ...p, name: "Two", base: "uk" })] });
    expect(parsePackFile(all, ["en", "uk"]).map((d) => d.name)).toEqual(["Esperanto", "Two"]);
  });
  test("чужі й зіпсовані файли відхиляються", () => {
    expect(() => parsePackFile("{не json", ["en"])).toThrow("json");
    expect(() => parsePackFile(JSON.stringify({ hello: 1 }), ["en"])).toThrow("format");
    expect(() => parsePackFile(JSON.stringify({ format: PACK_FORMAT, base: "xx", strings: {} }), ["en"])).toThrow("format");
    expect(() => parsePackFile("x".repeat(LIMITS.fileBytes + 1), ["en"])).toThrow("big");
  });
});
