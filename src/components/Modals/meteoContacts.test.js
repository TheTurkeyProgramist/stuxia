import { describe, it, expect } from "bun:test";
import { CONTACTS, resolveContacts, orderedContacts } from "./meteoContacts";
import { ageOf, birthdaysFirst, formatBorn, formatYears, isBirthday } from "../../utils/birthdays.js";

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
  it("дні народження: лише в людей, справжні дати, вітання в той самий день", () => {
    for (const c of CONTACTS.filter((x) => x.born)) {
      expect(c.kind === "person" || c.id === "author").toBe(true);
      if (c.born.length === 10) expect(new Date(c.born).toISOString().slice(0, 10)).toBe(c.born);
    }
    for (const c of CONTACTS.filter((x) => x.founded)) {
      expect(c.kind).toBe("org");
      if (c.founded.length !== 4) expect(new Date(c.founded).toISOString().slice(0, 10)).toBe(c.founded);
    }
    expect(isBirthday("1961-04-15", new Date(2027, 3, 15, 0, 5))).toBe(true);
    expect(isBirthday("1887", new Date(2027, 0, 1))).toBe(false);
    expect(isBirthday("1961-04-15", new Date(2027, 3, 16))).toBe(false);
    expect(isBirthday(undefined, new Date())).toBe(false);
    expect([isBirthday("2000-02-29", new Date(2027, 1, 28)), isBirthday("2000-02-29", new Date(2028, 1, 28))]).toEqual([true, false]);
    // вік росте саме в день народження, не раніше
    expect([14, 15, 16].map((d) => ageOf("1961-04-15", new Date(2027, 3, d)))).toEqual([65, 66, 66]);
    // день без року: вітаємо, але віку немає
    expect([isBirthday("05-29", new Date(2027, 4, 29)), isBirthday("05-29", new Date(2027, 4, 30))]).toEqual([true, false]);
    expect([ageOf("05-29", new Date(2027, 4, 29)), formatYears(null, "uk")]).toEqual([null, ""]);
    expect(formatBorn("05-29", "uk")).toBe("29 травня");
    expect(formatBorn("05-29", "be", { format: () => "29 мая 2000 г." })).toBe("29 мая");
    expect(ageOf("1887", new Date(2026, 11, 23))).toBe(139);
    expect(ageOf("2000-02-29", new Date(2027, 1, 28))).toBe(27);
    expect([1, 3, 12, 66].map((n) => formatYears(n, "be"))).toEqual(["1 год", "3 гады", "12 гадоў", "66 гадоў"]);
    expect(formatYears(66, "uk")).toBe("66 років");
    expect(birthdaysFirst(orderedContacts("uk").rest, new Date(2027, 4, 2))[0].id).toBe("ploeger");
  });
});
