// Піксельні спрайти святкової сцени й прикрас біля лого. Кожен спрайт — рядки однакової довжини,
// кожен символ — один піксель кольору з PALETTE («.» — прозорий). Малюємо їх SVG-прямокутниками
// (див. PixelSprite.jsx), тож вони чіткі на будь-якому екрані й нічого не важать.
// Великі літери L/M/S/X/H/F/T — «змінні» кольори: їх підставляє той, хто малює (дерево восени
// й навесні, сніг на ялинці, голова Доміно чи Кейт).

export const PALETTE = {
  k: "#1b1b1f", // контур
  w: "#ffffff",
  W: "#d9dde6", // тінь білого
  g: "#8a8f98",
  r: "#d9433b",
  R: "#9e2a24",
  o: "#f08a24",
  O: "#c4621a",
  y: "#f7d046",
  Y: "#c99a1c",
  G: "#3f9b4a",
  D: "#23683a",
  l: "#8fd16a",
  b: "#3a7bd5",
  B: "#1f4a8a",
  c: "#9fd8f5",
  p: "#f29bc0",
  P: "#c2185b",
  v: "#8e5cc9",
  n: "#5c3d27", // темний дуб
  N: "#3f2a1b",
  s: "#f3d2b0",
  // змінні — значення за замовчуванням
  L: "#4caf50",
  M: "#2e7d32",
  S: "#3f9b4a",
  X: "#3f9b4a",
  H: "#3a7bd5",
  F: null,
  T: "#ffffff",
};

export const SPRITES = {
  // ——— Святкові предмети ———
  tree: [
    ".....y.....",
    "....yyy....",
    ".....G.....",
    "....GGG....",
    "...GGrGG...",
    "....GGG....",
    "...GGGGG...",
    "..GGbGGyG..",
    "...GGGGG...",
    "..GGGGGGG..",
    ".GGyGGGrGG.",
    "GGGGGGGGGGG",
    "....nnn....",
    "....nnn....",
  ],
  gift: [
    "..y...y..",
    "...y.y...",
    "bbbbybbbb",
    "bbbbybbbb",
    "yyyyyyyyy",
    "bbbbybbbb",
    "bbbbybbbb",
    "BBBBybbbb",
    "BBBByBBBB",
  ],
  giftGreen: [
    "..r...r..",
    "...r.r...",
    "GGGGrGGGG",
    "GGGGrGGGG",
    "rrrrrrrrr",
    "GGGGrGGGG",
    "GGGGrGGGG",
    "DDDDrDDDD",
  ],
  sledGifts: [
    "......y.y.......",
    ".......y....r.r.",
    ".....bbybb...r..",
    ".....bbybb.GGrGG",
    ".....yyyyy.rrrrr",
    ".....bbybb.GGrGG",
    "..nnnnnnnnnnnnnn",
    "..nsnnsnnsnnsnnn",
    "..NNNNNNNNNNNNNN",
    "...N.......N....",
    "k..N.......N...k",
    ".kkkkkkkkkkkkkk.",
  ],
  snowflake: [
    "c..c..c",
    ".c.c.c.",
    "..ccc..",
    "ccc.ccc",
    "..ccc..",
    ".c.c.c.",
    "c..c..c",
  ],
  heart: [
    ".rr.rr.",
    "rrwrrrr",
    "rrrrrrr",
    ".rrrrr.",
    "..rrr..",
    "...r...",
  ],
  egg: [
    "..yy..",
    ".yyyy.",
    ".rrrr.",
    "yyyyyy",
    "bbbbbb",
    "yyyyyy",
    ".yyyy.",
    "..yy..",
  ],
  eggPink: [
    "..pp..",
    ".pppp.",
    ".GGGG.",
    "pppppp",
    "ywywyw",
    "pppppp",
    ".pppp.",
    "..pp..",
  ],
  candle: [
    "..y..",
    ".yoy.",
    "..o..",
    "..k..",
    ".www.",
    ".wWw.",
    ".www.",
    ".wWw.",
    ".www.",
    "WWWWW",
  ],
  star: [
    "...y...",
    "...y...",
    "yyyyyyy",
    ".yyyyy.",
    "..yyy..",
    ".yy.yy.",
    "y.....y",
  ],
  tulip: [
    "p.p.p",
    "ppppp",
    "pPppp",
    ".ppp.",
    "..G..",
    "G.G..",
    "GGG.G",
    "..GGG",
    "..G..",
  ],
  flower: [
    ".F.F.",
    "FFyFF",
    ".FFF.",
    "..G..",
    ".GG..",
    "..G..",
  ],
  sun: [
    "y...y...y",
    ".y..y..y.",
    "..yyyyy..",
    "..yyyyy..",
    "yyyyyyyyy",
    "..yyyyy..",
    "..yyyyy..",
    ".y..y..y.",
    "y...y...y",
  ],
  moon: [
    "..yyy.",
    ".yy...",
    "yy....",
    "yy....",
    "yy....",
    ".yy...",
    "..yyy.",
  ],
  leaf: [
    "....oo",
    "..oooo",
    ".ooooo",
    "oooYo.",
    "ooYo..",
    "Y.....",
  ],
  sprig: [
    "..G.G",
    ".GlG.",
    "G.GlG",
    ".G.G.",
    "..G..",
    ".G...",
    "G....",
  ],
  drop: [
    "..b..",
    "..b..",
    ".bcb.",
    ".bcb.",
    "bbcbb",
    "bbbbb",
    ".bbb.",
  ],
  apple: [
    "...G..",
    "..nGG.",
    ".rrrr.",
    "rrwrrr",
    "rrrrrr",
    "rrrrrr",
    ".rrrr.",
  ],
  wreath: [
    "..yGrGp..",
    ".G.....G.",
    "r.......y",
    ".G.....G.",
    "..pGbGy..",
  ],
  fire: [
    "...r...",
    "..rro..",
    ".roor..",
    ".royor.",
    "..oyo..",
    "nNnNnNn",
    ".N.N.N.",
  ],
  book: [
    ".bbb.bbb.",
    "bwwwbwwwb",
    "bwkwbwkwb",
    "bwwwbwwwb",
    "bwkwbwkwb",
    "bwwwbwwwb",
    ".bbbbbbb.",
  ],
  quill: [
    "......w",
    ".....wW",
    "....wW.",
    "...wW..",
    "..wW...",
    ".wW....",
    ".k.....",
    "k......",
  ],
  broom: [
    "......n",
    ".....n.",
    "....n..",
    "...n...",
    "..y....",
    ".yyy...",
    "yyyyy..",
    "yYyYy..",
    "y.y.y..",
  ],
  film: [
    "kkkkkkkkk",
    "kwkwkwkwk",
    "kbbbbbbbk",
    "kbcbbbcbk",
    "kbbbbbbbk",
    "kwkwkwkwk",
    "kkkkkkkkk",
  ],
  dragon: [
    ".......GG.",
    "......GGkG",
    ".G...GGGGo",
    "GlG.GGGG..",
    ".GGGGGGG..",
    "..GGGGlG..",
    "..G.G.G...",
    ".GG.GG....",
  ],
  tv: [
    "..k..k..",
    "...kk...",
    "kkkkkkkk",
    "kcccbbkk",
    "kcbccbkr",
    "kccccbkk",
    "kkkkkkkk",
  ],
  mustache: [
    "n.......n",
    "nn.nnn.nn",
    ".nnnnnnn.",
    "..nn.nn..",
  ],
  planet: [
    "..ggg..",
    ".gWgWg.",
    "ggggWgg",
    "gWggggg",
    "ggggWgg",
    ".gWggg.",
    "..ggg..",
  ],
  cake: [
    "..y.y.y..",
    "..w.w.w..",
    ".ppppppp.",
    ".pwpwpwp.",
    "nnnnnnnnn",
    "nwwwwwwwn",
    "nnnnnnnnn",
  ],
  wheat: [
    ".y.y.",
    "yYyYy",
    ".yyy.",
    "yYyYy",
    ".yyy.",
    "..y..",
    "..G..",
    "..G..",
    "..G..",
  ],
  sunflower: [
    ".y.y.y.",
    "yynnnyy",
    ".ynNny.",
    "yynnnyy",
    ".y.y.y.",
    "...G...",
    "..GG...",
    "...G...",
    "...GG..",
    "...G.GG",
    "...G...",
    "...G...",
  ],
  lantern: [
    ".kkk.",
    "k...k",
    "kkkkk",
    "kyoyk",
    "kyyyk",
    "kyoyk",
    "kkkkk",
    ".k.k.",
  ],
  balloon: [
    ".ppp.",
    "pwppp",
    "ppppp",
    "ppppp",
    ".ppp.",
    "..P..",
    "..k..",
    ".k...",
    "..k..",
  ],

  // ——— Сцена місяця ———
  treeLeafy: [
    ".....LLLLL.....",
    "...LLLLLLLLL...",
    "..LLLLMLLLLLL..",
    ".LLLMLLLLLMLLL.",
    ".LLLLLLLLLLLLL.",
    "LLMLLLLLLMLLLLL",
    "LLLLLLLMLLLLLML",
    "LLLLMLLLLLLLLLL",
    "LMLLLLLLLLMLLLL",
    ".LLLLLMLLLLLLL.",
    ".LLMLLLLLLLMLL.",
    "..LLLLnLLLLLL..",
    "...LLLnLnLLL...",
    ".....nnn.......",
    "......nn.......",
    "......nn.......",
    "......nN.......",
    "......nN.......",
    ".....nnNn......",
    "....nn.NNn.....",
  ],
  treeApple: [
    ".....LLLLL.....",
    "...LLLrLLLLL...",
    "..LLLLMLLLLrL..",
    ".LrLMLLLLLMLLL.",
    ".LLLLLLLrLLLLL.",
    "LLMLLLLLLMLLLrL",
    "LLLrLLLMLLLLLML",
    "LLLLMLLLLLrLLLL",
    "LMLLLLLLLLMLLLL",
    ".LLLrLMLLLLLrL.",
    ".LLMLLLLLLLMLL.",
    "..LLLLnLLLLLL..",
    "...LLLnLnLLL...",
    ".....nnn.......",
    "......nn.......",
    "......nn.......",
    "......nN.......",
    "......nN.......",
    ".....nnNn......",
    "....nn.NNn.....",
  ],
  treeBare: [
    "..n.....n...n..",
    "...n..n.n..n...",
    ".n..n.n..nn..n.",
    "..n..nn..n..n..",
    "...n..n.nn.n...",
    "....nn.nn.n....",
    "......nnn......",
    "......nn.......",
    "......nn.......",
    "......nN.......",
    "......nN.......",
    "......nN.......",
    "......nN.......",
    "......nN.......",
    "......nN.......",
    "......nN.......",
    "......nN.......",
    "......nN.......",
    ".....nnNN......",
    "....nn..NN.....",
  ],
  pine: [
    "......S......",
    ".....SGS.....",
    "....SGGGS....",
    ".....GDG.....",
    "....SGGXS....",
    "...SGGDGGS...",
    "....GXGGG....",
    "...GGGDGXG...",
    "..SGGGGGGGS..",
    "...GXGDGGG...",
    "..GGGGGXGDG..",
    ".SGGDGGGGGGS.",
    "..GGGXGGDGG..",
    ".GXGGGGGGGXG.",
    "SGGGGDGGXGGGS",
    "GGDGGGGGGGDGG",
    "......n......",
    "......n......",
    ".....nnn.....",
  ],
  snowman: [
    "...kkk...",
    "...kkk...",
    "..kkkkk..",
    "...www...",
    "..wkwkw..",
    "..wwoww..",
    "...www...",
    ".n.rrr.n.",
    "..nwrwn..",
    ".wwwkwww.",
    ".wwwwwww.",
    ".wwwkwww.",
    "..wWwWw..",
  ],
  pumpkin: [
    "....n....",
    "...nG....",
    ".ooOoOoo.",
    "oooOoOooo",
    "oooOoOooo",
    "oooOoOooo",
    ".ooOoOoo.",
  ],
  mushroom: [
    ".rrrr.",
    "rwrrwr",
    "rrrrrr",
    "..ss..",
    "..ss..",
    ".ssss.",
  ],
  snowdrop: [
    ".w.",
    "www",
    ".w.",
    ".G.",
    "GG.",
    ".G.",
  ],
  stalk: [
    "y.y",
    ".y.",
    "yYy",
    ".y.",
    "y.y",
    ".G.",
    ".G.",
    ".G.",
  ],
  cloud: [
    "....TTTT......",
    "..TTTTTTTT....",
    ".TTTTTTTTTTT..",
    "TTTTTTTTTTTTTT",
    ".WWWWWWWWWWWW.",
  ],
  bigSun: [
    "......y......",
    ".y....y....y.",
    "..y.......y..",
    "....yyyyy....",
    "...yyyyyyy...",
    "...yyyyyyy...",
    "yy.yyyyyyy.yy",
    "...yyyyyyy...",
    "...yyyyyyy...",
    "....yyyyy....",
    "..y.......y..",
    ".y....y....y.",
    "......y......",
  ],
  bigMoon: [
    "...yyyy..",
    ".yyyy....",
    "yyyy.....",
    "yyy......",
    "yyy......",
    "yyyy.....",
    ".yyyy....",
    "...yyyy..",
  ],

  // ——— Частинки (клік по сцені) ———
  pSnow: [".w.", "www", ".w."],
  pLeaf: ["oo.", "ooO", ".O."],
  pPetal: ["pp", ".p"],
  pButterfly: ["P.k.P", "ppkpp", ".pkp.", "p...p"],
  pSpark: [".y.", "yWy", ".y."],

  // ——— Шапка Санти на справжніх Доміно й Кейт (взимку) ———
  santaHatBig: [
    "...........ww.",
    ".........rrww.",
    ".......rrrr...",
    ".....rrrrrr...",
    "....rrrrRrr...",
    "...rrrrrRrrr..",
    "..rrrrrrrRrr..",
    ".wwwwwwwwwwww.",
    "wWwWwWwWwWwWww",
    ".wwwwwwwwwwww.",
  ],
};


// ——— Різдвяні речі для Доміно й Кейт (святковий період) ———

// Великий подарунок у крилі Доміно (замість газети)
SPRITES.bigGift = [
  ".....yyy.....yyy.....",
  "....y...y...y...y....",
  ".....yy..y.y..yy.....",
  ".......yyyyyyy.......",
  "rrrrrrrrryyyrrrrrrrrr",
  "rwrrrrrrryyyrrrrrrrrR",
  "rrrrrrrrryyyrrrrrrrrR",
  "RRRRRRRRRYYYRRRRRRRRR",
  ".rrrwrrrryyyrrrwrrRR.",
  ".rrrrrrrryyyrrrrrrRR.",
  ".rwrrrrrryyyrrrrrwRR.",
  ".rrrrrrrryyyrrrrrrRR.",
  ".rrrwrrrryyyrrrwrrRR.",
  ".rrrrrrrryyyrrrrrrRR.",
  ".yyyyyyyyyyyyyyyyyyY.",
  ".YYYYYYYYYYYYYYYYYYY.",
  ".rwrrrrrryyyrrrrrwRR.",
  ".rrrrrrrryyyrrrrrrRR.",
  ".rrrwrrrryyyrrrwrrRR.",
  ".rrrrrrrryyyrrrrrrRR.",
  ".rwrrrrrryyyrrrrrwRR.",
  ".rrrrrrrryyyrrrrrrRR.",
  ".RRRRRRRRYYYRRRRRRRR.",
];

// Вертепна зірка: 8 гострих променів по черзі червоні й жовті, синій центр із золотим обідком
SPRITES.vertepStar = (() => {
  const N = 25, c = 12, rows = [];
  for (let y = 0; y < N; y++) {
    let row = "";
    for (let x = 0; x < N; x++) {
      const dx = x - c, dy = y - c;
      const r = Math.hypot(dx, dy);
      const t = Math.atan2(dy, dx);
      // Гострі промені: радіус спадає прямо від кінчика (12) до западини (4.8) між променями
      const step = Math.PI / 4;
      const off = Math.abs(t - Math.round(t / step) * step);
      const R = 12 - (12 - 4.8) * (off / (step / 2));
      if (r <= 3.2) row += r <= 1.4 ? "w" : "b";
      else if (r <= 4.6) row += "y";
      else if (r <= R) {
        const ray = ((Math.round(t / (Math.PI / 4)) % 2) + 2) % 2;
        const edge = r > R - 1.3;
        row += ray ? (edge ? "Y" : "y") : edge ? "R" : "r";
      } else row += ".";
    }
    rows.push(row);
  }
  return rows;
})();

// Лижа Доміно (носок загнутий праворуч, куди він дивиться)
SPRITES.ski = [
  "...................................b",
  "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.",
  "BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB..",
];

// Стрічки під вертепною зіркою
SPRITES.starRibbons = [".r.y.b.", ".r.y.b.", "r..y..b", "r..y..b", ".r.y.b.", ".r.y.b.", "r..y..b", "...y..."];

// Велика ялинка з іграшками
SPRITES.bigTree = (() => {
  const W = 25, c = 12, rows = [];
  const line = (fill) => Array.from({ length: W }, (_, x) => fill(x)).join("");
  rows.push(line((x) => (x === c ? "y" : ".")));
  rows.push(line((x) => (Math.abs(x - c) <= 1 ? "y" : ".")));
  rows.push(line((x) => (x === c ? "y" : ".")));
  const toys = "rbyp";
  for (let t = 0; t < 4; t++)
    for (let k = 0; k < 7; k++) {
      const y = rows.length;
      const hw = Math.min(c, 1 + t * 2 + k);
      rows.push(line((x) => {
        const d = Math.abs(x - c);
        if (d > hw) return ".";
        if (d === hw) return "D";
        if ((x * 7 + y * 13) % 11 === 0 && d < hw - 1) return toys[(x + y) % 4];
        return (x + y) % 5 === 0 ? "D" : "G";
      }));
    }
  for (let i = 0; i < 3; i++) rows.push(line((x) => (Math.abs(x - c) <= 1 ? "n" : ".")));
  return rows;
})();

// Церква вдалині (три бані з хрестами, освітлені вікна)
SPRITES.church = [
  "............y............",
  "...........yyy...........",
  "............y............",
  "...........bbb...........",
  "..........bbbbb..........",
  "..........bbbbB..........",
  "...y.......bbB.......y...",
  "..yyy......www......yyy..",
  "...y.......wyw.......y...",
  "..bbb......www......bbb..",
  ".bbbbB....wwwww....bbbbB.",
  "..bbB.....wwwww.....bbB..",
  "..www....wwwwwww....www..",
  "..wyw...wwwwwwwww...wyw..",
  "..www..wwwwwwwwwww..www..",
  "..wwwwwwwwwwwwwwwwwwwww..",
  "..wywwwwywwwwwwywwwwwyw..",
  "..wywwwwywwnnnwwywwwwyw..",
  "..wwwwwwwwwnnnwwwwwwwww..",
  "..WWWWWWWWWnnnWWWWWWWWW..",
];

// Довгий стіл у замку: дубова стільниця, скатертина до підлоги (T — колір скатертини, H — облямівка)
SPRITES.table = (() => {
  const W = 68, H = 14, rows = [];
  for (let y = 0; y < H; y += 1) {
    let s = "";
    for (let x = 0; x < W; x += 1) {
      const edge = x === 0 || x === W - 1;
      if (y === 0) s += edge ? "." : "N";
      else if (y === 1) s += "n";
      else if (y === 2) s += "W";
      else if (y >= H - 3) s += y === H - 1 && edge ? "W" : "H";
      else if (edge || (y >= 5 && x % 9 === 4)) s += "W"; // складки
      else s += "T";
    }
    rows.push(s);
  }
  return rows;
})();

// Кутя в мисці: пшениця, мак, мед
SPRITES.kutia = [
  "..sYsks..",
  ".sksYsksY",
  "sYsksYsks",
  "nnnnnnnnn",
  ".nNNNNNn.",
  "..nnnnn..",
];

// Картини на стінах замку: 15×12, золота рама (Y/y), усередині — малюнок 13×10
const painting = (pixel) => {
  const rows = [];
  for (let y = 0; y < 12; y += 1) {
    let s = "";
    for (let x = 0; x < 15; x += 1) {
      if (y === 0 || y === 11 || x === 0 || x === 14) s += "Y";
      else if (y === 1 || y === 10 || x === 1 || x === 13) s += "y";
      else s += pixel(x - 2, y - 2);
    }
    rows.push(s);
  }
  return rows;
};
// пейзаж: небо, сонце, пагорби, деревце
SPRITES.artLandscape = painting((x, y) => {
  if (x >= 8 && x <= 9 && y >= 1 && y <= 2) return "y";
  if (x === 2 && y >= 3 && y <= 4) return "D";
  if (x === 2 && y === 5) return "n";
  if (y >= 5 + (x % 7 < 4 ? 0 : 1)) return y >= 7 ? "G" : "l";
  return "c";
});
// море з вітрильником
SPRITES.artSea = painting((x, y) => {
  if (y === 1 && x >= 1 && x <= 3) return "w";
  if (x === 6 && y >= 1 && y <= 4) return "N";
  if (x === 5 && y >= 2 && y <= 4 && 4 - y <= 1) return "w";
  if (x === 7 && y >= 2 && y <= 4) return "w";
  if (y === 5 && x >= 4 && x <= 8) return "n";
  if (y >= 5) return y % 2 ? "b" : "B";
  return "c";
});
// натюрморт: квіти у вазі
SPRITES.artFlowers = painting((x, y) => {
  const flowers = { "3,1": "r", "6,0": "y", "9,1": "p", "4,2": "r", "8,2": "p" };
  if (flowers[`${x},${y}`]) return flowers[`${x},${y}`];
  if (y >= 2 && y <= 4 && (x === 5 || x === 7 || (y === 3 && x === 6))) return "G";
  if (y >= 5 && y <= 8 && x >= 4 && x <= 8) return y === 5 && (x === 4 || x === 8) ? "v" : "b";
  if (y === 9) return "n";
  return "v";
});
// нічне небо з місяцем
SPRITES.artNight = painting((x, y) => {
  if ((x === 9 && y >= 1 && y <= 3) || (x === 10 && (y === 1 || y === 3)) || (x === 8 && y === 2)) return "y";
  if (["1,1", "4,3", "6,0", "11,5", "2,5"].includes(`${x},${y}`)) return "w";
  if (y >= 7 - (x % 5 < 2 ? 1 : 0)) return "N";
  return "B";
});

// Подушка, на якій сидить Кейт (H — колір), із золотими китицями й ґудзиком
SPRITES.cushion = (() => {
  const W = 26, H = 8, rows = [];
  for (let y = 0; y < H; y += 1) {
    let s = "";
    for (let x = 0; x < W; x += 1) {
      const corner = (y === 0 || y === H - 1) && (x === 0 || x === W - 1);
      const cut = (y === 0 || y === H - 1) && (x === 1 || x === W - 2);
      if (corner) s += "y";
      else if (cut) s += ".";
      else if ((y === 0 || y === H - 1) && (x === 2 || x === W - 3)) s += "k";
      else if (x === 0 || x === W - 1 || y === 0 || y === H - 1) s += "k";
      else if (y === 3 && x === 13) s += "Y";
      else if (y === 1 && x > 2 && x < W - 3) s += "W";
      else if (y === H - 2) s += "F";
      else s += "H";
    }
    rows.push(s);
  }
  return rows;
})();

/** Ширина й висота спрайта (рядки вирівнюються до найдовшого). */
export const spriteSize = (name) => {
  const rows = SPRITES[name] || [];
  return { w: Math.max(0, ...rows.map((r) => r.length)), h: rows.length };
};

const runsCache = new Map();

/** Спрайт → прямокутники-відрізки [x, y, довжина, символ]: сусідні пікселі одного кольору злито. */
export const spriteRuns = (name) => {
  if (runsCache.has(name)) return runsCache.get(name);
  const rows = SPRITES[name] || [];
  const runs = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let len = 1;
      while (row[x + len] === ch) len += 1;
      if (ch !== ".") runs.push([x, y, len, ch]);
      x += len;
    }
  });
  runsCache.set(name, runs);
  return runs;
};
