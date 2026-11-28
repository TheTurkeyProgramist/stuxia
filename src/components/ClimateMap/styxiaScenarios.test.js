import uk from "../../i18n/locales/uk.json";
import { SCENARIOS, scenarioDelta, shiftPlane } from "./styxiaScenarios.js";
import { LAYERS, decodeValue, encodeValue } from "./styxiaLayers.js";

describe("кліматичні сценарії", () => {
  test("середнє по площі планети дорівнює заявленому, полюси змінюються сильніше", () => {
    for (const scenario of SCENARIOS) {
      let sum = 0;
      let weight = 0;
      for (let lat = -89.5; lat < 90; lat += 1) {
        const area = Math.cos((lat * Math.PI) / 180);
        sum += scenarioDelta(scenario, lat) * area;
        weight += area;
      }
      expect(Math.abs(sum / weight - scenario.global) < 0.05).toBe(true);
      expect(Math.abs(scenarioDelta(scenario, 90))).toBeGreaterThan(Math.abs(scenarioDelta(scenario, 0)));
      expect(uk.climateMap.styxia.scn[scenario.id].length).toBeGreaterThan(0);
      expect(uk.climateMap.styxia.scn[`${scenario.id}About`].length).toBeGreaterThan(0);
    }
  });

  test("зсув байтів температури", () => {
    const layer = LAYERS.find((l) => l.id === "temperature");
    const plane = Uint8Array.from([encodeValue(10, layer), encodeValue(10, layer), encodeValue(10, layer)]);
    const shifted = shiftPlane(plane, { width: 1, height: 3 }, { global: -10 }, (b) => decodeValue(b, layer), (v) => encodeValue(v, layer));
    expect(Math.abs(decodeValue(shifted[1], layer) - 3) < 0.6).toBe(true);
    expect(Math.abs(decodeValue(shifted[0], layer) - -6) < 0.6).toBe(true);
  });
});
