import { CACHE_MS, fetchForecastJson } from "./styxiaForecastCache.js";

describe("кеш прогнозу точки", () => {
  const realFetch = globalThis.fetch;
  let calls = 0;
  beforeEach(() => {
    calls = 0;
    globalThis.fetch = async () => {
      calls += 1;
      return { ok: true, json: async () => ({ calls }) };
    };
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  test("свіжа відповідь береться з пам'яті, застаріла — запитується знову", async () => {
    expect((await fetchForecastJson("a", undefined, 0)).calls).toBe(1);
    expect((await fetchForecastJson("a", undefined, CACHE_MS - 1)).calls).toBe(1);
    expect((await fetchForecastJson("a", undefined, CACHE_MS + 1)).calls).toBe(2);
  });

  test("невдалу відповідь не запам'ятовуємо", async () => {
    globalThis.fetch = async () => ({ ok: false, status: 429 });
    await expect(fetchForecastJson("b", undefined, 0)).rejects.toThrow("429");
    globalThis.fetch = async () => ({ ok: true, json: async () => ({ ok: 1 }) });
    expect((await fetchForecastJson("b", undefined, 1)).ok).toBe(1);
  });
});
