import { accumulate } from "../../../scripts/weather-map/accumulate.mjs";

const frame = (hour, rate, temp) => ({ hour, rate: Float32Array.from([rate]), temp: Float32Array.from([temp]) });

describe("накопичені опади Карти Стихії", () => {
  test("сума рахується з запуску моделі, минулі кадри нульові", () => {
    const totals = accumulate([frame(0, 5, 10), frame(1, 5, 10), frame(2, 2, 10), frame(5, 2, 10)], 1);
    expect(totals.map((t) => t.rain[0])).toEqual([0, 0, 3.5, 9.5]);
    expect(totals.at(-1).snow[0]).toBe(0);
  });

  test("на морозі опади йдуть у сніг", () => {
    const totals = accumulate([frame(0, 1, -5), frame(3, 1, -5), frame(6, 1, 8)], 0);
    expect(totals.at(-1).rain[0]).toBe(6);
    expect(totals.at(-1).snow[0]).toBe(3);
  });
});
