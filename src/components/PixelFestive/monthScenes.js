// 12 піксельних сцен — по одній на місяць. Сцена в координатах 320×64 «пікселів»:
// небо, пагорби, земля з y = GROUND, дерева й предмети місяця, що падає з неба (сніг, дощ, листя…)
// і хто літає (метелики, світлячки). church — x церкви вдалині на пагорбі.

export const SCENE_W = 320;
export const SCENE_H = 64;
export const GROUND = 52;

const SNOW_PINE = { S: "#ffffff", X: "#3f9b4a" };
const LIGHTS_PINE = { S: "#ffffff", X: "#f7d046" };
const GREEN_PINE = { S: "#3f9b4a", X: "#3f9b4a" };
const SUMMER = { L: "#4caf50", M: "#2e7d32" };
const BLOSSOM = { L: "#f7c6d9", M: "#e89ab8" };
const WHITE_BLOSSOM = { L: "#fbf6f1", M: "#e3d9d0" };
const LILAC = { L: "#b68fe0", M: "#8e5cc9" };
const FRESH = { L: "#8fd16a", M: "#5aa83a" };
const YELLOWING = { L: "#c8b23a", M: "#6f9a3a" };
const AUTUMN = { L: "#f08a24", M: "#c4621a" };
const AUTUMN_RED = { L: "#d9433b", M: "#9e2a24" };
const GRAY_CLOUD = { T: "#aab2bd", W: "#8a93a0" };

export const MONTH_SCENES = [
  // Січень — сніг, ялинки, сніговик
  {
    sky: ["#9fc3e6", "#bcd7ee", "#dbe9f5"],
    hillFar: "#e3ecf5",
    hill: "#f1f6fb",
    ground: "#f7fafd",
    groundTop: "#ffffff",
    body: "sun",
    bodyColors: { y: "#fff3b0" },
    clouds: [[40, 8], [210, 5]],
    trees: [["treeBare", 150], ["pine", 268, SNOW_PINE], ["pine", 296, SNOW_PINE]],
    church: 196,
    props: [["snowman", 96], ["sledGifts", 228]],
    fall: "snow",
  },
  // Лютий — глибокий сніг, голі дерева, морозне небо
  {
    sky: ["#7fa6d1", "#a9c6e5", "#d0e2f2"],
    hillFar: "#dfe8f2",
    hill: "#eef3f9",
    ground: "#f5f8fc",
    groundTop: "#ffffff",
    body: "sun",
    bodyColors: { y: "#fff6c8" },
    clouds: [[120, 6]],
    trees: [["treeBare", 10], ["pine", 60, SNOW_PINE], ["treeBare", 200], ["pine", 250, SNOW_PINE], ["treeBare", 292]],
    props: [["snowman", 100]],
    fall: "snow",
  },
  // Березень — сніг тане, проліски, перший дощик
  {
    sky: ["#8ec5ea", "#b5daf2", "#dceffa"],
    hillFar: "#a9c98a",
    hill: "#c6d9b0",
    ground: "#8fae6a",
    groundTop: "#e8f0f6",
    body: "sun",
    clouds: [[60, 7], [230, 4]],
    trees: [["treeBare", 12], ["treeBare", 120], ["pine", 210, GREEN_PINE], ["treeBare", 280]],
    props: [["snowdrop", 50], ["snowdrop", 56], ["snowdrop", 170], ["snowdrop", 176], ["snowdrop", 250]],
    fall: "rain",
  },
  // Квітень — цвітуть сади
  {
    sky: ["#7cc3f0", "#a8d8f5", "#d8effb"],
    hillFar: "#9fd07a",
    hill: "#8fd16a",
    ground: "#6dbb4f",
    groundTop: "#8fd16a",
    body: "sun",
    clouds: [[90, 6], [250, 9]],
    trees: [["treeLeafy", 8, BLOSSOM], ["treeLeafy", 70, WHITE_BLOSSOM], ["treeLeafy", 190, BLOSSOM], ["treeLeafy", 285, WHITE_BLOSSOM]],
    props: [["flower", 40, { F: "#f7d046" }], ["flower", 130, { F: "#ffffff" }], ["flower", 240, { F: "#f7d046" }]],
    fall: "petal",
    fly: "butterfly",
  },
  // Травень — бузок, тюльпани, метелики
  {
    sky: ["#5fb4ee", "#93cdf3", "#cbe8fa"],
    hillFar: "#7cc35c",
    hill: "#6dbb4f",
    ground: "#4fa63a",
    groundTop: "#6dbb4f",
    body: "sun",
    clouds: [[160, 5]],
    trees: [["treeLeafy", 6, LILAC], ["treeLeafy", 46, FRESH], ["treeLeafy", 200, FRESH], ["treeLeafy", 280, LILAC]],
    props: [["tulip", 90], ["tulip", 98], ["flower", 140, { F: "#f29bc0" }], ["tulip", 250], ["flower", 262, { F: "#ffffff" }]],
    fly: "butterfly",
  },
  // Червень — літо, сонце
  {
    sky: ["#3fa2ea", "#7cc3f0", "#bfe3f8"],
    hillFar: "#5fb247",
    hill: "#4fa63a",
    ground: "#3f9b4a",
    groundTop: "#5fb247",
    body: "sun",
    clouds: [[60, 8], [220, 6]],
    trees: [["treeLeafy", 10, SUMMER], ["pine", 70, GREEN_PINE], ["treeLeafy", 180, SUMMER], ["treeLeafy", 290, SUMMER]],
    props: [["flower", 120, { F: "#f7d046" }], ["flower", 128, { F: "#ffffff" }], ["flower", 250, { F: "#8e5cc9" }]],
    fly: "butterfly",
  },
  // Липень — поле пшениці й соняхи
  {
    sky: ["#3399e6", "#6fbbee", "#b6ddf6"],
    hillFar: "#e2c25a",
    hill: "#d8b443",
    ground: "#c9a233",
    groundTop: "#e6c65a",
    body: "sun",
    clouds: [[180, 7]],
    trees: [["treeLeafy", 4, SUMMER], ["treeLeafy", 296, SUMMER]],
    props: [
      ["sunflower", 40], ["sunflower", 50], ["sunflower", 60],
      ["stalk", 110], ["stalk", 115], ["stalk", 120], ["stalk", 125], ["stalk", 130],
      ["sunflower", 230], ["sunflower", 240], ["stalk", 270], ["stalk", 275],
    ],
    fly: "butterfly",
  },
  // Серпень — яблука, теплий вечір, світлячки
  {
    sky: ["#f2a65a", "#f7c98a", "#fbe3bd"],
    hillFar: "#8cbf5a",
    hill: "#6fae45",
    ground: "#5a9a3a",
    groundTop: "#7cbf4f",
    body: "sun",
    bodyColors: { y: "#ffcf5a" },
    bodyLow: true,
    clouds: [[70, 6]],
    trees: [["treeApple", 10, SUMMER], ["treeApple", 90, SUMMER], ["treeLeafy", 200, SUMMER], ["treeApple", 280, SUMMER]],
    props: [["apple", 30], ["apple", 112], ["sunflower", 160], ["apple", 300]],
    fly: "firefly",
  },
  // Вересень — жовтіє листя, гриби
  {
    sky: ["#6fb2e0", "#9ccbea", "#d3e7f4"],
    hillFar: "#a7b955",
    hill: "#93a845",
    ground: "#7a8f3a",
    groundTop: "#a3b54f",
    body: "sun",
    clouds: [[40, 5], [200, 8]],
    trees: [["treeLeafy", 8, YELLOWING], ["treeLeafy", 64, SUMMER], ["treeLeafy", 196, YELLOWING], ["treeLeafy", 286, AUTUMN]],
    props: [["mushroom", 120], ["mushroom", 250]],
    fall: "leaf",
  },
  // Жовтень — золота осінь, гарбузи
  {
    sky: ["#7ba7cf", "#a6c4df", "#d6e3ee"],
    hillFar: "#c78a3a",
    hill: "#b0782f",
    ground: "#8a5e2b",
    groundTop: "#c98d3a",
    body: "sun",
    bodyColors: { y: "#ffd27a" },
    clouds: [[110, 6], [260, 4]],
    trees: [["treeLeafy", 6, AUTUMN], ["treeLeafy", 60, AUTUMN_RED], ["treeLeafy", 190, AUTUMN], ["treeLeafy", 290, YELLOWING]],
    props: [["pumpkin", 110], ["pumpkin", 122], ["mushroom", 170], ["pumpkin", 250]],
    fall: "leaf",
  },
  // Листопад — дощ, голі дерева, сіре небо
  {
    sky: ["#8793a3", "#a3adba", "#c7cdd6"],
    hillFar: "#7f8a63",
    hill: "#6f7a52",
    ground: "#5e6644",
    groundTop: "#7c8659",
    body: null,
    clouds: [[20, 4, GRAY_CLOUD], [110, 2, GRAY_CLOUD], [200, 5, GRAY_CLOUD], [270, 3, GRAY_CLOUD]],
    trees: [["treeBare", 10], ["treeLeafy", 80, AUTUMN], ["treeBare", 180], ["pine", 240, GREEN_PINE], ["treeBare", 292]],
    props: [["pumpkin", 140]],
    fall: "rain",
  },
  // Грудень — вечір, ялинки з вогниками, сніг і зорі
  {
    sky: ["#14244a", "#22396b", "#3c5a8f"],
    hillFar: "#c9d6e8",
    hill: "#e1e9f3",
    ground: "#eef3f9",
    groundTop: "#ffffff",
    body: "moon",
    stars: true,
    clouds: [],
    trees: [["pine", 150, LIGHTS_PINE], ["pine", 262, SNOW_PINE], ["pine", 294, LIGHTS_PINE]],
    church: 196,
    props: [["snowman", 100], ["sledGifts", 160]],
    fall: "snow",
    lights: true,
  },
];

/** Висота пагорба в точці x (та сама формула, що й у hillPath). */
export const hillTop = (x, base, amp, seed) =>
  Math.round(base - amp * (0.6 * Math.sin((x + seed) / 23) + 0.4 * Math.sin((x + seed * 3) / 9)));

/** Ламана лінія пагорба (сходинками по 2 пікселі): path для SVG. */
export const hillPath = (base, amp, seed) => {
  let d = `M0 ${SCENE_H} `;
  for (let x = 0; x <= SCENE_W; x += 2) {
    const y = hillTop(x, base, amp, seed);
    d += `L${x} ${y} L${x + 2} ${y} `;
  }
  return `${d}L${SCENE_W} ${SCENE_H} Z`;
};

// Січень, квітень, липень і жовтень — Доміно й Кейт у замку, сидять за столом одне навпроти одного.
// Краєвид місяця видно у вікнах. banner — прапори й оббивка крісла, cloth/hem — скатертина,
// table — що стоїть на столі (зліва направо), props — що стоїть на підлозі [спрайт, x],
// cushion — подушка, на якій сидить Кейт, paintings — картини на стінах між вікнами, mystic — картина «Реальна містика» над героями,
// noItems — без предметів свят у сцені.
const CASTLES = {
  0: { banner: "#2f6fc4", cushion: "#8e5cc9", cloth: "#ffffff", hem: "#2f6fc4", table: ["candle", "kutia", "candle"], props: [["tree", 300]], paintings: ["artLandscape", "artNight"], mystic: true, noItems: true },
  3: { banner: "#3f9b4a", cushion: "#f29bc0", cloth: "#fffaf0", hem: "#3f9b4a", table: ["eggPink", "cake", "egg"], props: [["tulip", 298], ["tulip", 305]], paintings: ["artFlowers", "artLandscape"] },
  6: { banner: "#c99a1c", cushion: "#3a7bd5", cloth: "#fffdf2", hem: "#f08a24", table: ["apple", "cake", "apple"], props: [["sunflower", 300]], paintings: ["artSea", "artLandscape"] },
  9: { banner: "#c4621a", cushion: "#3f9b4a", cloth: "#fff6e8", hem: "#c4621a", table: ["pumpkin", "apple"], props: [["pumpkin", 296]], paintings: ["artNight", "artFlowers"] },
};
for (const [m, castle] of Object.entries(CASTLES)) MONTH_SCENES[m].castle = castle;
