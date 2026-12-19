import { describe, it, expect } from "bun:test";
import { CONTACTS, resolveContacts, orderedContacts } from "./meteoContacts";

describe("контакти метеорологів", () => {
  it("кожне посилання — https або mailto, без особистих телефонів", () => {
    for (const c of CONTACTS) for (const l of c.links) expect(/^(https:\/\/|mailto:)/.test(l.url)).toBe(true);
  });
  it("кожне фото має автора", () => {
    for (const c of CONTACTS.filter((x) => x.photo)) {
      expect(c.photo.credit).toBeTruthy();
      expect(c.photo.creditUrl).toMatch(/^https:\/\//);
    }
  });
  it("дублер: неактивна людина замінюється установою", () => {
    const list = CONTACTS.map((c) => (c.id === "ptukha" ? { ...c, active: false } : c));
    const ids = resolveContacts(list).map((c) => c.id);
    expect(ids).not.toContain("ptukha");
    expect(ids.filter((i) => i === "ukrhmc")).toHaveLength(1);
  });
  it("без дублера неактивний запис зникає, цикли не зависають", () => {
    const a = { id: "a", active: false, deputy: "b", links: [] };
    const b = { id: "b", active: false, deputy: "a", links: [] };
    expect(resolveContacts([a, b])).toEqual([]);
    expect(resolveContacts([{ id: "x", active: false, links: [] }])).toEqual([]);
  });
  it("порядок залежить від мови: власна країна першою, потім Птуха", () => {
    expect(orderedContacts("uk").rest[0].id).toBe("ptukha");
    expect(orderedContacts("pl").rest.slice(0, 2).map((c) => c.id)).toEqual(["c-pl", "ptukha"]);
    expect(orderedContacts("de").rest.slice(0, 2).map((c) => c.id)).toEqual(["ploeger", "c-de"]);
    expect(orderedContacts("be").rest[0].id).toBe("by-pogoda");
    expect(orderedContacts("so").rest[0].id).toBe("ptukha");
    expect(orderedContacts("uk").author.id).toBe("author");
  });
  it("для кожної мови сайту, крім сомалійської, є служба її країни", () => {
    const langs = ["ar", "be", "bg", "cs", "de", "el", "en", "es", "fa", "fi", "fr", "hu", "it", "ja", "ko", "lt", "nl", "pl", "pt", "qu", "ro", "sv", "tr", "uk", "zh"];
    for (const l of langs) expect(CONTACTS.some((c) => c.langs?.includes(l))).toBe(true);
  });
  it("на кожній картці (крім автора з власним логотипом) є фото або прапор", () => {
    for (const c of CONTACTS.filter((x) => x.id !== "author")) expect(Boolean(c.photo?.src || c.flag)).toBe(true);
  });
  it("логотипи — лише з Commons і з посиланням на сторінку файлу", () => {
    for (const c of CONTACTS.filter((x) => x.logo)) {
      expect(c.logo.src).toMatch(/^https:\/\/upload\.wikimedia\.org\//);
      expect(c.logo.page).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    }
  });
  it("кожен запис має країну, код і регіон", () => {
    for (const c of CONTACTS) {
      expect(c.country && c.code && c.region).toBeTruthy();
    }
  });
});
