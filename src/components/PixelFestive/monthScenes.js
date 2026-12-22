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
const YELLOWING = { L: "#c8b23a", M: "#6f9a3a" };
const ROMAN = { L: "#5b8a3c", M: "#3c6a2c" }; // сосна-«парасолька»
const CYPRESS = { L: "#2f6a3a", M: "#1f4d2a" };
const AUTUMN = { L: "#f08a24", M: "#c4621a" };
const AUTUMN_RED = { L: "#d9433b", M: "#9e2a24" };
const GRAY_CLOUD = { T: "#aab2bd", W: "#8a93a0" };
const DAWN_CLOUD = { T: "#f6c6c0", W: "#d99aa6" };

export const MONTH_SCENES = [
  // Січень — світанок за вікнами замку: небо від нічного синього до персикового, низьке сонце, рожевий сніг
  {
    sky: ["#2b3a6b", "#5d5b94", "#b9779c", "#f0a58f"],
    hillFar: "#d9b8cc",
    hill: "#eed3dc",
    ground: "#f5e4ea",
    groundTop: "#fff3f5",
    body: "sun",
    bodyLow: true,
    bodyColors: { y: "#ffcf7a" },
    clouds: [[40, 8, DAWN_CLOUD], [210, 5, DAWN_CLOUD]],
    trees: [["treeBare", 150], ["pine", 268, SNOW_PINE], ["pine", 296, SNOW_PINE]],
    church: 196,
    props: [["snowman", 96], ["sledGifts", 228]],
    fall: "snow",
  },
  // Лютий — Арктика: полярна ніч, льодовик, північне сяйво, вдалині ходить білий ведмідь
  {
    sky: ["#04081a", "#081230", "#0e1d45", "#16295a"],
    hillFar: "#7f9fbe",
    hill: "#a3bad2",
    ground: "#b4c7da",
    groundTop: "#cbdbeb",
    stars: true,
    aurora: true,
    glacier: true,
    clouds: [],
    trees: [],
    props: [["iceChunk", 58], ["iceRidge", 112], ["iceChunkSmall", 150], ["iceChunk", 188], ["iceChunkSmall", 205], ["iceRidge", 250], ["iceChunk", 292]],
    bear: { from: 120, to: 270 },
    // Доміно без газети показує шлюбний танець, Кейт тримає валентинку й присідає під час танцю
    valentine: true,
    dance: true,
    noItems: true, // свят на підлозі немає: валентинку тримає Кейт
  },
  // Березень — світанок, сніг тане, березовий гай: з беріз у банки збирають сік, проліски
  {
    sky: ["#3b4a7a", "#8a7aa8", "#e7a6a0", "#fbd3a6"],
    hillFar: "#a6ad8c",
    hill: "#b9c2a0",
    ground: "#8fa56a",
    groundTop: "#efe6e4",
    body: "sun",
    bodyLow: true,
    bodyColors: { y: "#ffcf7a" },
    clouds: [[60, 7, DAWN_CLOUD], [230, 4, DAWN_CLOUD]],
    trees: [["birch", 12], ["birch", 120], ["birch", 160], ["pine", 210, GREEN_PINE], ["birch", 280]],
    props: [
      ["snowdrop", 50], ["snowdrop", 56], ["sapJar", 128], ["sapJar", 168],
      ["snowdrop", 190], ["snowdrop", 250], ["sapJar", 288],
    ],
    noItems: true, // у березні предметів свят немає
    dance: true, // Доміно знову танцює шлюбний танець, Кейт присідає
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
  // Травень — Китай, Токіо, Сеул на світанку: гора на кшталт Фудзі, пагода, палацова брама, торії, бамбук, ліхтарики
  {
    sky: ["#34406e", "#7d6aa0", "#e09aa0", "#fbcf9f"],
    hillFar: "#8a9a7a",
    hill: "#7fa36a",
    ground: "#5f9446",
    groundTop: "#7fb05e",
    body: "sun",
    bodyLow: true,
    bodyColors: { y: "#ff9f6b" },
    clouds: [[160, 5, DAWN_CLOUD]],
    mountain: 150,
    landmarks: [["pagoda", 66], ["hanok", 188]],
    trees: [["bamboo", 6], ["bamboo", 26], ["treeLeafy", 122, BLOSSOM], ["bamboo", 288], ["bamboo", 304]],
    props: [
      ["lanternRed", 96], ["flower", 140, { F: "#f29bc0" }], ["lanternRed", 172],
      ["torii", 222], ["flower", 250, { F: "#ffffff" }], ["lanternRed", 270],
    ],
    pandas: [["panda", 284], ["pandaCub", 256]], // панда жує бамбук, пандочка гойдається
    noItems: true, // предметів свят немає — свята згадує Кейт
    fly: "butterfly",
  },
  // Червень — ніч у морі: Доміно й Кейт рибалять у човні, кривавий місяць (затемнення), світлячки, вдалині шторм
  {
    sky: ["#05060f", "#0b0f24", "#141a38", "#1e2547"],
    hillFar: "#0f2a4a",
    hill: "#123358",
    ground: "#0e2a4c",
    groundTop: "#1d4a78",
    stars: true,
    body: "bloodMoon",
    sea: true,
    storm: true,
    boat: true,
    clouds: [],
    trees: [],
    props: [],
    fly: "firefly",
    noItems: true, // предмети свят на воді не плавають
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
  // Серпень — жнива під час повного сонячного затемнення: поле пшениці, комбайн, парк, ферма (стодола й силос)
  {
    sky: ["#141b33", "#263252", "#4c5873", "#b9805a"],
    hillFar: "#6d7a55",
    hill: "#8a8040",
    ground: "#a88f3a",
    groundTop: "#c4a84a",
    stars: true,
    body: "eclipse",
    noShadow: true, // під час повного затемнення тіней немає
    dim: "brightness(0.62) saturate(0.85)", // сутінки серед дня
    clouds: [],
    trees: [["treeLeafy", 4, SUMMER], ["treeLeafy", 100, SUMMER], ["treeLeafy", 114, SUMMER], ["treeLeafy", 300, SUMMER]],
    farm: true,
    combine: { from: 186, to: 300 },
    props: [
      ["hayBale", 132], ["stalk", 186], ["stalk", 191], ["stalk", 196], ["stalk", 201], ["stalk", 206],
      ["hayBale", 214], ["stalk", 226], ["stalk", 231], ["stalk", 236], ["stalk", 241], ["stalk", 246],
      ["hayBale", 256], ["stalk", 266], ["stalk", 271], ["stalk", 276], ["stalk", 281], ["stalk", 286],
    ],
  },
  // Вересень — Рим: Колізей, купол собору, кипариси й сосни-«парасольки», теплий вечір
  {
    sky: ["#4f9bd6", "#8cc0e6", "#f2d6a8"],
    hillFar: "#a9a76a",
    hill: "#8d9a52",
    ground: "#9a8a58",
    groundTop: "#b8a46a",
    body: "sun",
    noItems: true, // предмети свят лишаються лише в серпні (з підписами) і грудні (без)
    clouds: [[40, 5], [212, 8]],
    landmarks: [["colosseum", 118], ["basilica", 226]],
    trees: [
      ["stonePine", 2, ROMAN], ["cypress", 66, CYPRESS], ["cypress", 76, CYPRESS],
      ["cypress", 184, CYPRESS], ["stonePine", 262, ROMAN], ["cypress", 304, CYPRESS],
    ],
    props: [["column", 96], ["columnBroken", 103], ["column", 200], ["columnBroken", 292]],
  },
  // Жовтень — золота осінь, гарбузи
  {
    sky: ["#7ba7cf", "#a6c4df", "#d6e3ee"],
    hillFar: "#c78a3a",
    hill: "#b0782f",
    ground: "#8a5e2b",
    groundTop: "#c98d3a",
    body: "sun",
    noItems: true, // предмети свят лишаються лише в серпні (з підписами) і грудні (без)
    bodyColors: { y: "#ffd27a" },
    clouds: [[110, 6], [260, 4]],
    trees: [["treeLeafy", 6, AUTUMN], ["treeLeafy", 60, AUTUMN_RED], ["treeLeafy", 190, AUTUMN], ["treeLeafy", 290, YELLOWING]],
    props: [["pumpkin", 110], ["pumpkin", 122], ["mushroom", 170], ["pumpkin", 250]],
    fall: "leaf",
  },
  // Листопад — туманне сільце під дощем: хата з теплим вікном і димком, тин, калюжі, журавлиний ключ
  {
    sky: ["#7b8696", "#98a2b0", "#bcc3cd"],
    hillFar: "#6f7a5c",
    hill: "#646d4c",
    ground: "#575d40",
    groundTop: "#6f7752",
    body: null,
    noItems: true, // предмети свят лишаються лише в серпні (з підписами) і грудні (без)
    clouds: [[20, 4, GRAY_CLOUD], [110, 2, GRAY_CLOUD], [200, 5, GRAY_CLOUD], [270, 3, GRAY_CLOUD]],
    landmarks: [["khata", 150]],
    fog: true,
    cranes: true,
    puddles: [[100, 7], [214, 9], [282, 6]],
    trees: [["treeBare", 10], ["treeLeafy", 72, AUTUMN], ["treeBare", 186], ["pine", 240, GREEN_PINE], ["treeBare", 298]],
    props: [["fence", 120], ["fence", 132], ["fence", 168], ["pumpkin", 146], ["mushroom", 262]],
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
    // предмети свят лишаються як прикраса, але без тексту свята; зірка Різдва не вписується — її немає
    silentItems: true,
    hideEvents: ["rizdvoKhrystoveNovyiStyl"],
    lights: true,
  },
];

/** Висота пагорба в точці x (та сама формула, що й у hillPath). */
export const hillTop = (x, base, amp, seed) =>
  Math.round(base - amp * (0.6 * Math.sin((x + seed) / 23) + 0.4 * Math.sin((x + seed * 3) / 9)));

// Гребінь льодовика: вершини [x, y] — гострі крижані піки
export const GLACIER_PEAKS = [
  [-4, 35], [14, 29], [28, 34], [44, 25], [58, 33], [76, 27], [90, 35], [108, 23], [122, 31], [138, 26], [156, 34],
  [174, 21], [190, 30], [208, 25], [224, 33], [242, 24], [260, 31], [278, 22], [296, 30], [312, 26], [326, 33],
];
const glacierY = (x) => {
  for (let i = 1; i < GLACIER_PEAKS.length; i++) {
    const [x0, y0] = GLACIER_PEAKS[i - 1];
    const [x1, y1] = GLACIER_PEAKS[i];
    if (x <= x1) return Math.round(y0 + ((y1 - y0) * (x - x0)) / (x1 - x0));
  }
  return 33;
};
/** Льодовик сходинками по 2 пікселі (як пагорби), до низу base. */
export const glacierPath = (base) => {
  let d = `M0 ${base} `;
  for (let x = 0; x <= SCENE_W; x += 2) d += `L${x} ${glacierY(x)} L${x + 2} ${glacierY(x)} `;
  return `${d}L${SCENE_W} ${base} Z`;
};
/** Тіньові грані льодовика: схил від піка вниз праворуч. */
export const glacierShadowPath = (base) =>
  GLACIER_PEAKS.slice(0, -1)
    .map(([x0, y0], i) => {
      const [x1, y1] = GLACIER_PEAKS[i + 1];
      if (y1 <= y0) return "";
      let d = `M${x0} ${y0} `;
      for (let x = x0; x <= x1; x += 2) d += `L${x} ${glacierY(x)} L${x + 2} ${glacierY(x)} `;
      return `${d}L${x1} ${base} L${Math.round(x0 + (x1 - x0) * 0.35)} ${base} Z`;
    })
    .join("");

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
  0: { banner: "#2f6fc4", cushion: "#8e5cc9", cloth: "#ffffff", hem: "#2f6fc4", table: ["candle", "kutia", "candle"], festive: true, props: [["gift", 104], ["tree", 116], ["giftGreen", 129], ["gift", 166], ["tree", 178], ["giftGreen", 191], ["gift", 214], ["giftGreen", 236], ["tree", 258], ["gift", 271], ["giftGreen", 286], ["tree", 300], ["gift", 311]], paintings: ["artLandscape", "artNight"], mystic: true, noItems: true },
  3: { banner: "#3f9b4a", cushion: "#f29bc0", cloth: "#fffaf0", hem: "#3f9b4a", table: ["plateKrashanky", "paska", "platePysanky"], props: [["tulip", 298], ["tulip", 305]], paintings: ["artFlowers", "artLandscape"], noItems: true },
  // липень: літній замок — сонячні промені з вікон, смолоскипи вдень не горять, плющ із квітами, вазони на підвіконнях
  6: { banner: "#c99a1c", cushion: "#3a7bd5", cloth: "#fffdf2", hem: "#f08a24", table: ["watermelon", "lemonade", "cherries"], summer: true, props: [["sunflower", 128], ["sunflower", 222], ["sunflower", 300]], paintings: ["artSea", "artLandscape"], noItems: true },
  // жовтень: осінній замок — гірлянда з кленового листя, гарбузики на підвіконнях, опале листя, урожай на столі й підлозі
  9: { banner: "#c4621a", cushion: "#3f9b4a", cloth: "#fff6e8", hem: "#c4621a", table: ["corn", "applePie", "apple"], autumn: true, props: [["pumpkin", 108], ["appleBasket", 200], ["pumpkin", 290], ["pumpkin", 300]], paintings: ["artNight", "artFlowers"], noItems: true },
};
for (const [m, castle] of Object.entries(CASTLES)) MONTH_SCENES[m].castle = castle;

// Чарівний предмет кожного місяця: клік — сцена на 3 с плавно змінює вигляд (CSS filter) і повертається.
// on — що натискати: sun | moon | mountain | aurora | painting (перша картина в замку) | mystic | tree (index — котре дерево)
export const MONTH_FX = [
  { on: "mystic", filter: "hue-rotate(100deg) saturate(1.6) contrast(1.1)" }, // січень — «Реальна містика»: моторошні барви
  { on: "aurora", filter: "hue-rotate(160deg) saturate(1.6)" }, // лютий — сяйво перефарбовує світ
  { on: "sun", filter: "brightness(1.2) saturate(1.6)" }, // березень — весняне світло
  { on: "painting", filter: "saturate(2.4) brightness(1.05)" }, // квітень — квіти на картині: яскраві фарби
  { on: "mountain", filter: "grayscale(1)" }, // травень — Фудзі: усе чорно-біле
  { on: "moon", filter: "sepia(1) hue-rotate(-40deg) saturate(3) brightness(0.9)" }, // червень — кривавий місяць: усе в червоному світлі
  { on: "painting", filter: "sepia(1) hue-rotate(165deg) saturate(2.2) brightness(0.9)" }, // липень — море: як під водою
  { on: "sun", filter: "brightness(0)" }, // серпень — затемнене сонце: абсолютна чорнота
  { on: "sun", filter: "sepia(1) contrast(1.1)" }, // вересень — старе фото
  { on: "painting", filter: "invert(1) hue-rotate(180deg)", chat: "Rins joined the weather" }, // жовтень — нічна картина: моторошний негатив
  { on: "tree", index: 1, filter: "blur(1.5px) saturate(0.6)" }, // листопад — руде дерево: туман
  { on: "moon", filter: "hue-rotate(250deg) saturate(1.6) brightness(1.1)" }, // грудень — місяць: чарівна ніч
];
