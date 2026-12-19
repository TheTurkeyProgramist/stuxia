import { describe, it, expect, beforeEach } from "bun:test";
import { pickEcoQuest, toggleEcoDone, isEcoDone, ecoTotal } from "./ecoQuests";

const make = (fn) =>
  Array.from({ length: 48 }, (_, i) => {
    const d = new Date(Date.UTC(2026, 4, 10, i));
    return { fullTime: d.toISOString().slice(0, 16), tempNum: 12, precipitation: 0, ...fn(i) };
  });
const NOW = "2026-05-10T00";

describe("pickEcoQuest", () => {
  it("заморозок: вдень тепло, вночі ≤0", () => {
    const h = make((i) => ({ tempNum: i % 24 < 6 ? -1 : 10 }));
    expect(pickEcoQuest(h, NOW)).toEqual({ id: "frost", value: -1 });
  });
  it("узимку відлига з нічним морозом — без квесту про заморозок", () => {
    const h = Array.from({ length: 48 }, (_, i) => ({ fullTime: new Date(Date.UTC(2026, 11, 19, i)).toISOString().slice(0, 16), tempNum: i % 24 < 6 ? -1 : 8, precipitation: 0 }));
    expect(pickEcoQuest(h, "2026-12-19T00")).toBeNull();
    expect(pickEcoQuest(h, "2026-12-19T00", -33)?.id).toBe("frost"); // на півдні грудень — літо
  });
  it("спека",() => expect(pickEcoQuest(make(() => ({ tempNum: 32 })), NOW).id).toBe("heat"));
  it("злива", () => expect(pickEcoQuest(make((i) => ({ precipitation: i < 6 ? 2 : 0 })), NOW).id).toBe("rain"));
  it("посуха", () => expect(pickEcoQuest(make(() => ({ tempNum: 26 })), NOW).id).toBe("dry"));
  it("звичайна погода — без квесту", () => expect(pickEcoQuest(make(() => ({})), NOW)).toBeNull());
  it("глибока зима (весь час мороз) — без квесту про заморозок", () => expect(pickEcoQuest(make(() => ({ tempNum: -8 })), NOW)).toBeNull());
  it("порожні дані", () => expect(pickEcoQuest(null, NOW)).toBeNull());
});

describe("журнал дій", () => {
  beforeEach(() => {
    const store = {};
    globalThis.localStorage = {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => {
        store[k] = String(v);
      },
    };
  });
  it("позначає й знімає дію, рахує total", () => {
    expect(toggleEcoDone("frost", NOW)).toBe(1);
    expect(isEcoDone("frost", NOW)).toBe(true);
    expect(ecoTotal()).toBe(1);
    expect(toggleEcoDone("frost", NOW)).toBe(0);
    expect(isEcoDone("frost", NOW)).toBe(false);
  });
});
