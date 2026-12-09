import * as SunCalc from "suncalc";
import { computeTurkeyContext, DAYPARTS, SEASONS, MOON_PHASES } from "./turkeyContext.js";
import { resolveParams, NEUTRAL } from "./turkeyMix.js";
import fs from "node:fs";
import path from "node:path";
import { PRESETS, normalizeTurkey, parseTurkey, parseTurkeyFile, readOpusComments, serializeTurkey, turkeyFileName, MAX_RULES_BYTES } from "./turkeyFormat.js";

const KYIV = { lat: 50.45, lon: 30.52 };
const sum = (obj) => Object.values(obj).reduce((s, v) => s + v, 0);
const at = (iso, place = KYIV) => computeTurkeyContext({ date: new Date(iso), ...place });

describe("turkeyContext: пора доби", () => {
  it("опівдні влітку — день, опівночі взимку — ніч", () => {
    expect(at("2026-06-21T09:00:00Z").daypart).toBe("day");
    expect(at("2026-12-21T22:00:00Z").daypart).toBe("night");
  });

  it("на сході Сонця — світанок, на заході — присмерк", () => {
    const t = SunCalc.getTimes(new Date("2026-06-21T12:00:00Z"), KYIV.lat, KYIV.lon);
    const dawn = computeTurkeyContext({ date: t.sunrise, ...KYIV });
    const dusk = computeTurkeyContext({ date: t.sunset, ...KYIV });
    expect(dawn.daypart).toBe("dawn");
    expect(dusk.daypart).toBe("dusk");
  });

  it("ваги пори доби завжди дають одиницю", () => {
    for (let h = 0; h < 24; h += 0.5) {
      const c = at(new Date(Date.UTC(2026, 2, 20, 0, h * 60)).toISOString());
      expect(sum(c.dayWeights)).toBeCloseTo(1, 6);
      expect(Object.keys(c.dayWeights).sort()).toEqual([...DAYPARTS].sort());
    }
  });
});

describe("turkeyContext: пора року", () => {
  it("північна півкуля: у січні зима, у липні літо", () => {
    expect(at("2026-01-15T12:00:00Z").season).toBe("winter");
    expect(at("2026-07-16T12:00:00Z").season).toBe("summer");
  });

  it("південна півкуля зсунута на пів року", () => {
    const sydney = { lat: -33.87, lon: 151.21 };
    expect(at("2026-01-15T12:00:00Z", sydney).season).toBe("summer");
    expect(at("2026-07-16T12:00:00Z", sydney).season).toBe("winter");
  });

  it("ваги сезонів плавні й дають одиницю", () => {
    for (let d = 0; d < 365; d += 7) {
      const c = at(new Date(Date.UTC(2026, 0, 1 + d, 12)).toISOString());
      expect(sum(c.seasonWeights)).toBeCloseTo(1, 6);
      expect(Object.keys(c.seasonWeights).sort()).toEqual([...SEASONS].sort());
    }
  });
});

describe("turkeyContext: фази Місяця", () => {
  it("повний місяць 3 січня 2026 і новий 18 січня 2026", () => {
    expect(at("2026-01-03T10:03:00Z").moonPhase).toBe("full");
    expect(at("2026-01-18T19:52:00Z").moonPhase).toBe("new");
  });

  it("ваги фаз дають одиницю", () => {
    for (let d = 0; d < 30; d++) {
      const c = at(new Date(Date.UTC(2026, 0, 1 + d, 12)).toISOString());
      expect(sum(c.moonWeights)).toBeCloseTo(1, 6);
      expect(Object.keys(c.moonWeights).sort()).toEqual([...MOON_PHASES].sort());
    }
  });
});

describe("turkeyMix", () => {
  const night = at("2026-12-21T22:00:00Z");

  it("порожній набір правил не змінює звук", () => {
    expect(resolveParams({ turkey: 1 }, night)).toEqual(NEUTRAL);
  });

  it("глибокої ночі діє блок night", () => {
    const p = resolveParams({ turkey: 1, daypart: { night: { gain: -6 } } }, night);
    expect(p.gain).toBeCloseTo(-6, 1);
  });

  it("між блоками значення змішуються за вагами", () => {
    const ctx = { ...night, dayWeights: { night: 0.5, dawn: 0, day: 0.5, dusk: 0 } };
    const p = resolveParams({ turkey: 1, daypart: { night: { gain: -6 }, day: { gain: 0 } } }, ctx);
    expect(p.gain).toBeCloseTo(-3, 5);
  });

  it("виміри складаються: дБ додаються, швидкість множиться, lowpass бере нижчий", () => {
    const ctx = {
      dayWeights: { night: 1, dawn: 0, day: 0, dusk: 0 },
      seasonWeights: { winter: 1, spring: 0, summer: 0, autumn: 0 },
      moonWeights: { new: 1 },
    };
    const p = resolveParams(
      {
        turkey: 1,
        daypart: { night: { gain: -2, rate: 0.9, lowpass: 5000 } },
        season: { winter: { gain: -1, rate: 0.9, lowpass: 3000 } },
        moon: { new: { gain: -1 } },
      },
      ctx,
    );
    expect(p.gain).toBeCloseTo(-4, 5);
    expect(p.rate).toBeCloseTo(0.81, 5);
    expect(p.lowpass).toBeCloseTo(3000, 3);
  });

  it("intensity 0 — звук без змін, 0.5 — половина ефекту", () => {
    const rules = { turkey: 1, daypart: { night: { gain: -6, rate: 0.8 } } };
    expect(resolveParams({ ...rules, intensity: 0 }, night)).toEqual(NEUTRAL);
    const half = resolveParams({ ...rules, intensity: 0.5 }, night);
    expect(half.gain).toBeCloseTo(-3, 1);
    expect(half.rate).toBeCloseTo(Math.sqrt(0.8), 2);
  });

  it("Місяць удень не видно: його правила слабшають разом зі світлом", () => {
    const rules = { turkey: 1, moon: { new: { gain: -6 } } };
    const base = { seasonWeights: { winter: 1 }, moonWeights: { new: 1 } };
    const midnight = resolveParams(rules, { ...base, dayWeights: { night: 1, dawn: 0, day: 0, dusk: 0 } });
    const noon = resolveParams(rules, { ...base, dayWeights: { night: 0, dawn: 0, day: 1, dusk: 0 } });
    const dusk = resolveParams(rules, { ...base, dayWeights: { night: 0, dawn: 0, day: 0.5, dusk: 0.5 } });
    expect(midnight.gain).toBeCloseTo(-6, 5);
    expect(noon.gain).toBe(0);
    expect(dusk.gain).toBeCloseTo(-3, 5);
  });

  it("результат завжди в допустимих межах", () => {
    const p = resolveParams({ turkey: 1, daypart: { night: { gain: -999, rate: 99, lowpass: 1, highpass: 99999 } } }, night);
    expect(p.gain).toBeGreaterThanOrEqual(-36);
    expect(p.rate).toBeLessThanOrEqual(1.5);
    expect(p.lowpass).toBeGreaterThanOrEqual(200);
    expect(p.highpass).toBeLessThanOrEqual(2000);
  });
});

describe("turkeyFormat", () => {
  it("вбудовані набори проходять перевірку без помилок і попереджень", () => {
    for (const preset of Object.values(PRESETS)) {
      const r = normalizeTurkey(preset);
      expect(r.errors).toEqual([]);
      expect(r.warnings).toEqual([]);
    }
  });

  it("серіалізація й розбір повертають той самий набір", () => {
    const preset = PRESETS["zhyvyi-zvuk"];
    const parsed = parseTurkey(serializeTurkey(preset));
    expect(parsed.ok).toBe(true);
    expect(parsed.value).toEqual(normalizeTurkey(preset).value);
  });

  it("ігнорує BOM і відхиляє не-JSON та чужу версію", () => {
    expect(parseTurkey("﻿" + JSON.stringify({ turkey: 1, name: "x" })).ok).toBe(true);
    expect(parseTurkey("це не json").ok).toBe(false);
    expect(parseTurkey(JSON.stringify({ turkey: 2 })).ok).toBe(false);
    expect(parseTurkey(JSON.stringify([1, 2])).ok).toBe(false);
    expect(parseTurkey(undefined).ok).toBe(false);
  });

  it("обрізає числа поза межами й попереджає про невідоме", () => {
    const r = normalizeTurkey({ turkey: 1, daypart: { night: { gain: -100, foo: 1, rate: "x" }, noon: {} } });
    expect(r.ok).toBe(true);
    expect(r.value.daypart.night.gain).toBe(-36);
    expect(r.value.daypart.night.foo).toBeUndefined();
    expect(r.value.daypart.noon).toBeUndefined();
    expect(r.warnings.length).toBe(4);
  });

  it("звук: дозволено track і https-url; решта — помилка", () => {
    expect(normalizeTurkey({ turkey: 1, sound: { track: "viter" } }).value.sound).toEqual({ track: "viter" });
    expect(normalizeTurkey({ turkey: 1, sound: { url: "https://example.com/a.opus" } }).ok).toBe(true);
    expect(normalizeTurkey({ turkey: 1, sound: { data: "data:audio/ogg;base64,AAAA" } }).ok).toBe(false); // звук — це сам файл .turkey
    expect(normalizeTurkey({ turkey: 1, sound: { url: "http://example.com/a.opus" } }).ok).toBe(false);
    expect(normalizeTurkey({ turkey: 1, sound: { url: "javascript:alert(1)" } }).ok).toBe(false);
    expect(normalizeTurkey({ turkey: 1, sound: { data: "data:text/html;base64,AAAA" } }).ok).toBe(false);
    expect(normalizeTurkey({ turkey: 1, sound: { track: "../etc/passwd" } }).ok).toBe(false);
    expect(normalizeTurkey({ turkey: 1, sound: {} }).ok).toBe(false);
  });

  it("правила більші за 64 КБ відхиляються", () => {
    const big = JSON.stringify({ turkey: 1, description: "x", pad: "a".repeat(MAX_RULES_BYTES) });
    expect(parseTurkey(big).ok).toBe(false);
  });

  it("serializeTurkey не пропускає хибні дані", () => {
    expect(() => serializeTurkey({ name: "x", sound: { url: "http://x" } })).toThrow();
  });

  it("ім'я файлу: транслітерація не потрібна, але лише безпечні символи й .turkey", () => {
    expect(turkeyFileName("Живий звук")).toBe("живий-звук.turkey");
    expect(turkeyFileName("../../etc/passwd")).toBe("etc-passwd.turkey");
    expect(turkeyFileName("")).toBe("turkey.turkey");
  });
});

// Збираємо мінімальний Ogg-подібний буфер: заголовок "OggS", далі блок "OpusTags" із тегами
const buildFakeOpus = (comments) => {
  const enc = new TextEncoder();
  const vendor = enc.encode("test");
  const parts = [enc.encode("OggS"), new Uint8Array(24), enc.encode("OpusTags")];
  const u32 = (n) => new Uint8Array(new Uint32Array([n]).buffer);
  parts.push(u32(vendor.length), vendor, u32(comments.length));
  for (const c of comments) {
    const b = enc.encode(c);
    parts.push(u32(b.length), b);
  }
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};

describe("файл .turkey — це аудіо з тегом TURKEY", () => {
  const rules = serializeTurkey(PRESETS["zhyvyi-zvuk"]);

  it("читає правила з тегу й повертає аудіо як Blob", () => {
    const bytes = buildFakeOpus(["TITLE=Вітер", "TURKEY=" + rules]);
    const r = parseTurkeyFile(bytes);
    expect(r.ok).toBe(true);
    expect(r.value.name).toBe("Живий звук");
    expect(r.audio.size).toBe(bytes.length);
    expect(r.audio.type).toBe("audio/ogg");
  });

  it("ключ тегу не залежить від регістру, а інші теги не заважають", () => {
    expect(readOpusComments(buildFakeOpus(["ARTIST=x", "turkey=" + rules])).length).toBe(2);
    expect(parseTurkeyFile(buildFakeOpus(["ARTIST=x", "turkey=" + rules])).ok).toBe(true);
  });

  it("не-ogg, звичайне аудіо без тегу й зіпсовані правила — зрозумілі помилки", () => {
    expect(parseTurkeyFile(new TextEncoder().encode("{}")).ok).toBe(false);
    expect(parseTurkeyFile(buildFakeOpus(["TITLE=x"])).ok).toBe(false);
    expect(parseTurkeyFile(buildFakeOpus(["TURKEY=не json"])).ok).toBe(false);
    expect(parseTurkeyFile(buildFakeOpus(["TURKEY=" + JSON.stringify({ turkey: 2 })])).ok).toBe(false);
    expect(parseTurkeyFile(new Uint8Array(0)).ok).toBe(false);
  });

  it("не падає на обрізаному файлі з хибною довжиною тегу", () => {
    const bytes = buildFakeOpus(["TURKEY=" + rules]);
    expect(() => parseTurkeyFile(bytes.subarray(0, bytes.length - 20))).not.toThrow();
  });

  const real = ["viter", "voda", "vohon", "zemlia", "porozhnecha"];
  const dir = path.resolve(import.meta.dir, "../../mp3");
  for (const id of real) {
    const file = path.join(dir, id + ".turkey");
    (fs.existsSync(file) ? it : it.skip)("справжній файл " + id + ".turkey читається", () => {
      const buf = fs.readFileSync(file);
      expect(buf.subarray(0, 4).toString("latin1")).toBe("OggS");
      const r = parseTurkeyFile(new Uint8Array(buf));
      expect(r.errors).toEqual([]);
      expect(r.warnings).toEqual([]);
      expect(r.value.name.length).toBeGreaterThan(3);
      expect(r.value.daypart.night).toBeDefined();
    });
  }
});
