import { describe as d, test, expect, beforeEach } from "bun:test";

// Простий localStorage для тестів
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
};

const { getTexts, getLocale } = await import("./core.js");
const V = await import("./visitorLang.js");

beforeEach(() => mem.clear());

d("мова відвідувача", () => {
  test("зберігається лише відома мова або власний пакет", () => {
    V.setVisitorLang("de");
    expect(V.visitorLang()).toBe("de");
    mem.set("stykhiia-widget:vlang", "zz");
    expect(V.visitorLang()).toBeNull();
    V.setVisitorLang(null);
    expect(V.visitorLang()).toBeNull();
  });
});

d("власні пакети", () => {
  test("переклад накладається на основу, дати — мовою-основою", async () => {
    const p = V.saveOwnPack({ name: "Esperanto", base: "en", strings: { "ui.clear": "Klara", "ui.dir.0": "N-o", "report.windCalm": "Venteto (ĝis {w})" } });
    expect(V.isOwnCode(p.code)).toBe(true);
    expect(await V.ensureOwnPack(p.code)).toBe(true);
    expect(getTexts(p.code).clear).toBe("Klara");
    expect(getTexts(p.code).dir[0]).toBe("N-o");
    expect(getTexts(p.code).rain).toBe("Rain"); // не перекладене — з основи
    expect(getLocale(p.code).report.windCalm).toBe("Venteto (ĝis {w})");
    expect(V.intlLang(p.code)).toBe("en");
    expect(V.intlLang("de")).toBe("de");
  });
  test("рядок із загубленим {плейсхолдером} не застосовується", async () => {
    const p = V.saveOwnPack({ name: "Bad", base: "uk", strings: { "report.windCalm": "Тихо", "ui.clear": "Сонячно" } });
    await V.ensureOwnPack(p.code);
    expect(getLocale(p.code).report.windCalm).toBe(getLocale("uk").report.windCalm);
    expect(getTexts(p.code).clear).toBe("Сонячно");
    expect(V.checkText("до {w}", "up to")).toBe("tokens");
    expect(V.checkText("до {w}", "x".repeat(V.VLIMITS.textLength + 1))).toBe("long");
  });
  test(`не більше ${V.VLIMITS.packs} пакетів; видалення вимикає вибраний`, () => {
    const codes = [];
    for (let i = 0; i < V.VLIMITS.packs; i++) codes.push(V.saveOwnPack({ name: `P${i}`, base: "en", strings: {} }).code);
    expect(() => V.saveOwnPack({ name: "зайвий", base: "en" })).toThrow("limit");
    V.setVisitorLang(codes[0]);
    V.deleteOwnPack(codes[0]);
    expect(V.listOwnPacks().length).toBe(V.VLIMITS.packs - 1);
    expect(V.visitorLang()).toBeNull();
  });
});

d("файли", () => {
  test("скачаний файл — звичайний мовний пакет, і він завантажується назад", async () => {
    const p = V.saveOwnPack({ name: "Esperanto", base: "en", strings: { "ui.clear": "Klara" } });
    const file = V.packFile(p);
    expect(file.format).toBe(V.FILE_FORMAT);
    expect(file.ui.clear).toBe("Klara");
    expect(file.ui.rain).toBe("Rain");
    expect(file.report && file.folk).toBeTruthy();
    const back = await V.parsePackFile(JSON.stringify(file));
    expect(back).toEqual({ name: "Esperanto", base: "en", strings: { "ui.clear": "Klara" } });
  });
  test("пакет з LOCALES.md без нашого формату теж приймається", async () => {
    const back = await V.parsePackFile(JSON.stringify({ code: "uk", name: "Мій", ui: { clear: "Ясненько" } }));
    expect(back.base).toBe("uk");
    expect(back.strings).toEqual({ "ui.clear": "Ясненько" });
  });
  test("зіпсовані файли відхиляються", async () => {
    await expect(V.parsePackFile("{")).rejects.toThrow("json");
    await expect(V.parsePackFile(JSON.stringify({ hello: 1 }))).rejects.toThrow("format");
    await expect(V.parsePackFile("x".repeat(V.VLIMITS.fileBytes + 1))).rejects.toThrow("big");
  });
});
