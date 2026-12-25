// Дати подій Місяця для лого «Стихії» → src/utils/logoMoonData.js
// Рахує той самий модуль, що й астропрогноз (astroCalendar.js), але наперед: сам він заважкий для шапки.
// Запуск: bun scripts/build-logo-moon.mjs [перший рік] [скільки років]
import fs from "node:fs";
import { moonEvents, packMoonEvents } from "../src/utils/logoMoonPack.js";
import { buildAstroCalendar } from "../src/utils/astroCalendar.js";

const first = Number(process.argv[2]) || 2026;
const years = Number(process.argv[3]) || 15;
const from = new Date(Date.UTC(first, 11, 1));
const days = Math.round((Date.UTC(first + years, 0, 1) - from) / 86400000);
const events = moonEvents(buildAstroCalendar({ lat: 50.45, lon: 30.52, timeZone: "Europe/Kyiv", from, days }));

fs.writeFileSync(
  new URL("../src/utils/logoMoonData.js", import.meta.url),
  `// Згенеровано: bun scripts/build-logo-moon.mjs. Події до кінця ${first + years - 1} року; формат — logoMoonPack.js\n` +
    `export const MOON_DATA =\n  "${packMoonEvents(events)}";\n`,
);
console.log(`${events.length} подій`);
