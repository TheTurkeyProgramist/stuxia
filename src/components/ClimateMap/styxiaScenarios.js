// Кліматичні сценарії «Карти Стихії»: що було б із сьогоднішньою погодою, якби середня температура Землі
// змінилась. Це навчальна ілюстрація, а не прогноз і не кліматична модель: до температури кадру додається
// відхилення, яке залежить лише від широти (полюси змінюються сильніше за екватор).
// Назви й описи — у перекладах: climateMap.styxia.scn.<id> та <id>About.

/** global — середня зміна температури планети, °C (орієнтовні оцінки з наукових праць, розкид великий) */
export const SCENARIOS = [
  { id: "cool1", global: -1 },
  { id: "cool2", global: -2 },
  { id: "warming", global: 2.7 },
  { id: "methane", global: 5 },
  { id: "iceAge", global: -6 },
  { id: "noSummer", global: -0.7 },
  { id: "asteroid", global: -20 },
  { id: "nuclear", global: -8 },
  { id: "volcanic", global: -5 },
];

export const findScenario = (id) => SCENARIOS.find((s) => s.id === id) || null;

/** Зміна температури на широті lat, °C. Середнє по площі планети дорівнює scenario.global. */
export const scenarioDelta = (scenario, lat) => scenario.global * (0.7 + 0.9 * Math.sin((lat * Math.PI) / 180) ** 2);

/** Байти шару температури з доданим відхиленням (рядки сітки — з півночі на південь). */
export const shiftPlane = (plane, { width, height }, scenario, decode, encode) => {
  const out = new Uint8Array(plane.length);
  for (let y = 0; y < height; y += 1) {
    const delta = scenarioDelta(scenario, 90 - (y * 180) / (height - 1));
    const table = Array.from({ length: 256 }, (_, byte) => encode(decode(byte) + delta));
    for (let x = 0; x < width; x += 1) out[y * width + x] = table[plane[y * width + x]];
  }
  return out;
};
