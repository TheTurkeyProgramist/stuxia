// Кліматичні сценарії «Карти Стихії»: що було б із сьогоднішньою погодою, якби середня температура Землі
// змінилась. Це навчальна ілюстрація, а не прогноз і не кліматична модель: до температури кадру додається
// відхилення, яке залежить лише від широти (полюси змінюються сильніше за екватор).
// Тексти — тут (українська й англійська; іншими мовами показуємо англійську).

/** global — середня зміна температури планети, °C (орієнтовні оцінки з наукових праць, розкид великий) */
export const SCENARIOS = [
  {
    id: "cool1",
    global: -1,
    uk: ["Холодніше на 1°", "Приблизно як клімат кінця XIX століття й трохи холодніше. Довші зими, коротший сезон росту."],
    en: ["1° colder", "Roughly late-19th-century climate and a bit cooler. Longer winters, shorter growing season."],
  },
  {
    id: "cool2",
    global: -2,
    uk: ["Холодніше на 2°", "Льодовики наступають, межа вирощування зернових зсувається на південь."],
    en: ["2° colder", "Glaciers advance and the limit for growing grain shifts south."],
  },
  {
    id: "warming",
    global: 2.7,
    uk: ["Глобальне потепління", "Близько +2,7° до 2100 року порівняно з доіндустріальним часом за середнього сценарію викидів (оцінка МГЕЗК). Тут додано до сьогоднішньої погоди, тож це радше з запасом."],
    en: ["Global warming", "About +2.7° by 2100 versus pre-industrial under a middle emissions path (IPCC estimate). Added here on top of today's weather, so it overshoots."],
  },
  {
    id: "methane",
    global: 5,
    uk: ["Метангідратний викид", "Гіпотетичне швидке вивільнення метану з гідратів. Учені вважають такий раптовий «вибух» у цьому столітті дуже малоймовірним."],
    en: ["Methane clathrate burst", "A hypothetical rapid release of methane from hydrates. Scientists consider such a sudden burst very unlikely this century."],
  },
  {
    id: "iceAge",
    global: -6,
    uk: ["Льодовиковий період", "Як останній льодовиковий максимум близько 20 тисяч років тому: крижані щити на півночі Європи й Америки."],
    en: ["Ice age", "Like the Last Glacial Maximum about 20,000 years ago: ice sheets over northern Europe and America."],
  },
  {
    id: "noSummer",
    global: -0.7,
    uk: ["Рік без літа", "1816 рік після виверження Тамбори: у середньому прохолодніше менш ніж на градус, але в Європі та Північній Америці влітку падав сніг і гинув урожай."],
    en: ["Year without a summer", "1816, after Tambora erupted: under a degree cooler on average, yet summer snow and failed harvests hit Europe and North America."],
  },
  {
    id: "asteroid",
    global: -20,
    uk: ["Удар астероїда", "Як після Чиксулубського удару 66 мільйонів років тому: пил і сірка на роки закривають Сонце."],
    en: ["Asteroid impact", "Like after the Chicxulub impact 66 million years ago: dust and sulphur block the Sun for years."],
  },
  {
    id: "nuclear",
    global: -8,
    uk: ["Ядерна зима", "Модельні оцінки для великої ядерної війни: сажа в стратосфері охолоджує планету на кілька років, урожаї гинуть."],
    en: ["Nuclear winter", "Model estimates for a large nuclear war: soot in the stratosphere cools the planet for years and harvests fail."],
  },
  {
    id: "volcanic",
    global: -5,
    uk: ["Вулканічна зима", "Виверження супервулкана: сірчаний серпанок відбиває сонячне світло. Оцінки охолодження дуже різняться."],
    en: ["Volcanic winter", "A supervolcano eruption: a sulphur haze reflects sunlight. Estimates of the cooling vary widely."],
  },
];

const UI = {
  uk: { title: "Сценарії клімату", off: "Вимкнено", note: "Ілюстрація, не прогноз: сьогоднішня погода плюс відхилення за широтою.", global: "у середньому по Землі", poles: "біля полюсів", equator: "на екваторі", close: "Закрити сценарій" },
  en: { title: "Climate scenarios", off: "Off", note: "An illustration, not a forecast: today's weather plus a latitude-based offset.", global: "global average", poles: "near the poles", equator: "at the equator", close: "Close scenario" },
};

export const scenarioUi = (lang) => UI[lang] || UI.en;

export const scenarioText = (scenario, lang) => {
  const [name, about] = scenario[lang] || scenario.en;
  return { name, about };
};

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
