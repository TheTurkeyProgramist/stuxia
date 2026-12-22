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

// Білий ведмідь удалині (дивиться праворуч): високий зад, низька витягнута голова з вушками й чорним носом,
// товсті лапи; два кадри ходи
SPRITES.polarBear = [
  "...wwwwwwwwwww..............",
  ".wwwwwwwwwwwwwwww...........",
  "wwwwwwwwwwwwwwwwwww..ww.....",
  "wwwwwwwwwwwwwwwwwwwwwWww....",
  "wwwwwwwwwwwwwwwwwwwwwwkwwww.",
  "WwwwwwwwwwwwwwwwwwwwWwwwwwwk",
  "WWwwwwwwwwwwwwwwwWWwWWWWWWW.",
  ".WWWwwwwwwwwwwWWWW.WWWW.....",
  ".WWwW..gWg.....WwW..gWg.....",
  ".WWw...gWg.....Ww...gWg.....",
  ".WW.....gg.....Ww....gg.....",
  ".gg.....gg.....gg....gg.....",
];
SPRITES.polarBearB = [
  "...wwwwwwwwwww..............",
  ".wwwwwwwwwwwwwwww...........",
  "wwwwwwwwwwwwwwwwwww..ww.....",
  "wwwwwwwwwwwwwwwwwwwwwWww....",
  "wwwwwwwwwwwwwwwwwwwwwwkwwww.",
  "WwwwwwwwwwwwwwwwwwwwWwwwwwwk",
  "WWwwwwwwwwwwwwwwwWWwWWWWWWW.",
  ".WWWwwwwwwwwwwWWWW.WWWW.....",
  "..WWwgWg........WwWgWg......",
  "..WWwgg..........WWgg.......",
  "...WWg...........WWg........",
  "...ggg...........ggg........",
];
// Крижані брили на березі
// Брили льоду — пласкі, з рівним верхом і тінню з боку
SPRITES.iceChunk = [
  "...cwwwwwww...",
  ".ccwwwwwWWWww.",
  "cccbwwwwwWWWww",
  "ccbbccwwwwWWWw",
];
SPRITES.iceChunkSmall = [
  ".ccwwww.",
  "cbcwwWWw",
  "cbbcwWWw",
];
// Торос — нагромадження крижин, що налізли одна на одну
SPRITES.iceRidge = [
  ".......cw.............",
  "......ccww.....cw.....",
  "....cccwwWw...ccww....",
  "...ccbcwwWWwcccwwWw...",
  "..ccbbccwwWWccbcwwWWw.",
  ".cccbccwwwWWWcbbccwWWw",
  "cccbbbccwwwWWWccbcwwWW",
];

// Береза навесні: біла кора з чорними рисками, тонкі звислі гілки з першими бруньками
SPRITES.birch = [
  "....g..g...g...",
  "...g..g.g...g..",
  "..g..g..g.g..g.",
  ".g..g...gg...g.",
  ".l..g..g.g..g..",
  "...l.g.gg.g.l..",
  "......gww.g....",
  "......wWg......",
  "......wW.......",
  "......kW.......",
  "......wW.......",
  "......wk.......",
  "......wW.......",
  "......kk.......",
  "......wW.......",
  "......wW.......",
  "......kW.......",
  "......wW.......",
  "......wk.......",
  "......wW.......",
  "......kW.......",
  "......wW.......",
  ".....wwWW......",
  "....kw..Wk.....",
];
// Березовий сік: жолобок зі стовбура, крапля, скляна банка з соком (ставимо впритул праворуч від стовбура)
SPRITES.sapJar = [
  "gg.....",
  ".gg....",
  "..g....",
  "..c....",
  ".WWWWW.",
  ".wcccW.",
  ".wcccW.",
  ".WWWWW.",
];

// Великдень на столі: червоні крашанки в тарілці, писанки в іншій, паска
SPRITES.plateKrashanky = [
  ".....rr......",
  "....rwrR.....",
  "..rr.rrR.rr..",
  ".rwrRrRRrwrR.",
  ".rrrR...rrrR.",
  "WwwwwwwwwwwwW",
  ".WWWWWWWWWWW.",
];
SPRITES.platePysanky = [
  ".....yy......",
  "....bbbb.....",
  "..rr.yyy.GG..",
  ".ywyrbbbywyG.",
  ".rrrr...GGGG.",
  "WwwwwwwwwwwwW",
  ".WWWWWWWWWWW.",
];
SPRITES.paska = [
  "....y....",
  "...yyy...",
  "..wwyww..",
  ".wpwwwbw.",
  ".wwwywwW.",
  "wWwwwWwWW",
  ".OoOOOoO.",
  ".OOoOOOO.",
  ".OOOOoOO.",
  ".nnnnnnn.",
];

// Травень — Китай, Токіо, Сеул: пагода, палацова брама (ханок), торії, бамбук, червоні ліхтарики
SPRITES.pagoda = [
  "......y......",
  "......y......",
  ".....DDD.....",
  "D..DDDDDDD..D",
  ".DDDDDDDDDDD.",
  "...rrkrkrr...",
  "...rrrrrrr...",
  "D.DDDDDDDDD.D",
  ".DDDDDDDDDDD.",
  "..rrrkrkrrr..",
  "..rrrrrrrrr..",
  "DDDDDDDDDDDDD",
  ".DDDDDDDDDDD.",
  "..rrkrrrkrr..",
  "..rrkrrrkrr..",
  "..rrrrrrrrr..",
  ".WWWWWWWWWWW.",
];
SPRITES.hanok = [
  ".....kkkkkkkkkkk.....",
  "k..kkkkkkkkkkkkkkk..k",
  ".kkkgkgkgkgkgkgkgkkk.",
  "...GbGbGbGbGbGbGbG...",
  "...r......r......r...",
  "...rssssssrssssssr...",
  "...rssssssrssssssr...",
  "...r......r......r...",
  ".WWWWWWWWWWWWWWWWWWW.",
];
SPRITES.torii = [
  "kkkkkkkkkkkkkkkkk",
  ".rrrrrrrrrrrrrrr.",
  "...rr.......rr...",
  ".rrrrrrrrrrrrrrr.",
  "...rr.......rr...",
  "...rr.......rr...",
  "...rr.......rr...",
  "...rr.......rr...",
  "...rr.......rr...",
  "...rr.......rr...",
  "...rr.......rr...",
  "...rr.......rr...",
  "..kkkk.....kkkk..",
];
SPRITES.bamboo = [
  "..l...l..",
  ".lGl.lGl.",
  "..G.l.G..",
  "lGG..GGl.",
  "..G...Gl.",
  "..D...D..",
  "..G..lG..",
  ".lG...G..",
  "..G...D..",
  "..D..lG..",
  "..G...G..",
  "..Gl..G..",
  "..G...Gl.",
  "..D...D..",
  "..G...G..",
  "..G..lG..",
  ".lG...G..",
  "..D...D..",
  "..G...G..",
  "..G...G..",
  "..G...G..",
  "..D...D..",
  "..G...G..",
  "..G...G..",
];
// Панда сидить і жує бамбук; поруч пандочка
SPRITES.panda = [
  ".kk....kk..l.",
  "kwwwwwwwwk.Gl",
  "wwkkwwkkww.G.",
  "wwkwwwwkww.G.",
  "wwwwkkwwwwkG.",
  ".wwwwwwww.kG.",
  "kkwwwwwwkkkG.",
  "kkwwwwwwwkkG.",
  "kwwwwwwwWwk..",
  "kwwwwwwWWwk..",
  "kkk.....kkk..",
  ".kk.....kk...",
];
SPRITES.pandaCub = [
  ".k....k.",
  "kwwwwwwk",
  "wkkwwkkw",
  "wwwkkwww",
  "kkwwwwkk",
  "kwwwwWwk",
  ".kk..kk.",
];
SPRITES.lanternRed = [
  "..nnnnn",
  "..n..k.",
  "..n.yy.",
  "..nrrrr",
  "..nrRrr",
  "..nrrrr",
  "..n.yy.",
  "..n..y.",
  "..n....",
  "..n....",
  "..n....",
  "..n....",
  ".nnn...",
];

// Червень — човен: корпус (попереду героїв) і вудки з волосінню (позаду героїв, кінчики стирчать над ними), полотно 100×50
const boatCanvas = (draw) => {
  const W = 100, H = 50;
  const g = Array.from({ length: H }, () => Array(W).fill("."));
  draw((x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; });
  return g.map((r) => r.join(""));
};
const BOAT_TOP = 36;
SPRITES.boatHull = boatCanvas((put) => {
  // справжній човен: борт вигнутий — ніс (праворуч) задертий, корма нижча; дно — дуга; дошки й синя смуга йдуть уздовж борту
  const top = (x) => Math.round(BOAT_TOP - Math.max(0, (x - 76) / 17) ** 2 * 6 - Math.max(0, (22 - x) / 14) ** 2 * 2);
  const bottom = (x) => Math.round(48 - ((x - 50) / 44) ** 2 * 4);
  for (let x = 6; x <= 94; x++) {
    const t = top(x), btm = bottom(x);
    for (let y = t; y <= btm; y++) {
      const d = y - t;
      let c = "n";
      if (d === 0 || y === btm) c = "N";
      else if (d === 2 || d === 3) c = "b";
      else if (d > 3 && (d - 4) % 4 === 3) c = "N";
      if (x === 6 || x === 94) c = "N";
      put(x, y, c);
    }
  }
});
// Вода поверх дна човна: гребінь хвилі й темна вода (ховає дно й лапи героїв)
SPRITES.boatWater = boatCanvas((put) => {
  for (let x = 0; x < 100; x++) {
    const crest = 45 + (Math.floor(x / 5) % 2);
    put(x, crest, x % 3 === 0 ? "M" : "L");
    for (let y = crest + 1; y < 50; y++) put(x, y, "L");
  }
});
SPRITES.boatRods = boatCanvas((put) => {
  // вудки від борту круто вгору назовні; з кінчика — волосінь у воду, на ній поплавець
  for (let y = BOAT_TOP + 2; y >= 3; y--) {
    const k = Math.round(((BOAT_TOP + 2 - y) / (BOAT_TOP - 1)) * 15);
    put(16 - k, y, "Y");
    put(83 + k, y, "Y");
  }
  for (let y = 4; y < 50; y++) { put(1, y, "W"); put(98, y, "W"); }
  for (const x of [1, 98]) { put(x, 44, "r"); put(x, 45, "w"); }
});
// Кривавий місяць (повне місячне затемнення): темно-червоний диск із темнішим краєм
SPRITES.bloodMoon = [
  "...RRRRR...",
  "..RrrrrrR..",
  ".RroOrrrrR.",
  "RrrOrrrrrRR",
  "RrrrrrrOrRR",
  "RrrrrrrrrRR",
  "RrOrrrrrRRR",
  "RrrrrrrRRRR",
  ".RrrrRRRRR.",
  "..RRRRRRR..",
  "...RRRRR...",
];

// Липень у замку: літній стіл — скибка кавуна, черешні в мисці, глечик лимонаду; вазони з квітами на підвіконнях
SPRITES.watermelon = [
  ".rrrrrrrrr.",
  "rrkrrrrkrrr",
  "rrrrrkrrrrr",
  ".wwwwwwwww.",
  "..GGGGGGG..",
];
SPRITES.cherries = [
  "...G.G...",
  "..rR.rR..",
  ".rrRrrRr.",
  "WwwwwwwwW",
  ".WwwwwwW.",
  "..WWWWW..",
];
SPRITES.lemonade = [
  ".WWWWW.",
  ".wcccw.",
  ".wyyywW",
  ".wyoyw.W",
  ".wyyywW",
  ".wyyyw.",
  ".WWWWW.",
].map((r) => r.padEnd(8, ".").slice(0, 8));
SPRITES.flowerPot = [
  "p.y.p",
  "GpGyG",
  ".GGG.",
  "OOOOO",
  ".OOO.",
];

// Серпень — ферма й жнива: комбайн (їде праворуч, жатка спереду), стодола, силосна вежа, круглі тюки сіна
SPRITES.combine = [
  "DDDD........cccc........",
  "...DD......GccccG.......",
  "....DGGGGGGGGGGGG.......",
  ".....GGGGGGGGGGGGG.yyyy.",
  ".....GGwwGGGGGGGGGyYyYyy",
  ".....GGGGGGGGGGGGGyyyyyy",
  ".....GGGGGGGGGGGGGYyYyYy",
  ".....DDDDDDDDDDDDD.yyyy.",
  "......kkk......kkkk.....",
  ".....kkgkk....kkggkk....",
  "......kkk......kkkk.....",
];
SPRITES.barn = [
  "........NN........",
  "......NNNNNN......",
  "....NNNNNNNNNN....",
  "..NNNNNNNNNNNNNN..",
  "NNNNNNNNNNNNNNNNNN",
  ".rrrrrrrwwrrrrrrr.",
  ".rrrrrrrwwrrrrrrr.",
  ".rrrrrrrrrrrrrrrR.",
  ".rrrwwwwwwwwwrrrR.",
  ".rrrwwrrrrrwwrrrR.",
  ".rrrwrwrrrwrwrrrR.",
  ".rrrwrrwrwrrwrrrR.",
  ".rrrwrrrwrrrwrrrR.",
  ".RRRwRRRRRRRwRRRR.",
];
SPRITES.silo = [
  "..WW..",
  ".WWWW.",
  "WWWWWW",
  "gWWWWg",
  "gWWWWg",
  "gggggg",
  "gWWWWg",
  "gWWWWg",
  "gggggg",
  "gWWWWg",
  "gWWWWg",
  "gggggg",
  "gWWWWg",
  "gWWWWg",
  "gWWWWg",
  "gggggg",
];
SPRITES.hayBale = [
  ".yyyy.",
  "yYyyYy",
  "yyYYyy",
  "yYyyYy",
  ".yyyy.",
];

// Валентинка: листівка з серцем
SPRITES.valentine = [
  ".wwwwwwwww.",
  "wwwrrwrrwww",
  "wwrrrrrrrww",
  "wwrrrrrrrww",
  "wwwrrrrrwww",
  "wwwwrrrwwww",
  "wwwwwrwwwww",
  "Wwwwwwwwwww",
  ".WWWWWWWWW.",
];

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


// ——— Вересень, Рим ———
const grid = (W, H, fn) =>
  Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => fn(x, y) || ".").join(""));
// Колізей: три яруси арок і аттик, лівий край обвалений (як у справжнього)
SPRITES.colosseum = grid(48, 19, (x, y) => {
  const ruin = x < 14 ? Math.max(0, 6 - Math.floor(x / 2)) + Math.max(0, 9 - x) : 0; // скільки рядків згори зруйновано
  if (y < ruin) return null;
  if (y <= 3) return y === 3 ? "Y" : x % 6 === 3 && y === 1 ? "n" : "s"; // аттик із вікнами
  const tier = Math.floor((y - 4) / 5), ty = (y - 4) % 5;
  if (ty === 0) return "Y"; // карниз ярусу
  if (x % 4 === 0) return "s"; // пілястри
  if (ty === 1) return x % 4 === 2 ? "n" : "s"; // заокруглений верх арки
  return tier === 2 && ty === 4 ? "Y" : x < ruin * 2 && tier === 0 ? "s" : "n";
});
// Купол собору: ліхтар із хрестиком, сірий купол із ребрами, барабан із колонами, фасад
SPRITES.basilica = grid(26, 24, (x, y) => {
  const c = 12.5, dx = Math.abs(x - c);
  if (y === 0) return dx < 1 ? "y" : null;
  if (y <= 3) return dx < 1.6 ? (y === 3 ? "s" : "W") : null; // ліхтар
  if (y <= 10) {
    const r = Math.sqrt(Math.max(0, 49 - (y - 10) ** 2 * 0.9)) + 0.5;
    if (dx > r) return null;
    return Math.round(x - c + 0.5) % 3 === 0 ? "g" : "W"; // ребра купола
  }
  if (y <= 14) return dx <= 8 ? (y === 11 || y === 14 ? "s" : x % 2 ? "s" : "Y") : null; // барабан
  if (y === 15) return "Y";
  if (y >= 16) return y === 16 ? "s" : x % 3 === 1 && y < 23 ? "Y" : "s"; // фасад із колонадою
});
// Кипарис — вузький і високий
SPRITES.cypress = grid(7, 26, (x, y) => {
  if (y >= 23) return x === 3 ? (y === 25 ? "N" : "n") : null;
  const half = y < 2 ? 0.6 : Math.min(3.2, 1 + y * 0.18) - (y > 19 ? (y - 19) * 0.35 : 0);
  if (Math.abs(x - 3) > half) return null;
  return (x + y) % 4 === 0 ? "M" : "L";
});
// Італійська сосна-«парасолька»: пласка крона на голому стовбурі
SPRITES.stonePine = grid(28, 22, (x, y) => {
  const c = 14;
  if (y <= 6) {
    const half = [8, 11, 13, 14, 14, 13, 10][y];
    if (Math.abs(x - c) > half) return null;
    return y === 6 || (x * 3 + y * 5) % 7 === 0 ? "M" : "L";
  }
  if (y === 7 && (x === 10 || x === 18)) return "n"; // гілки
  if (y === 8 && (x === 11 || x === 17)) return "n";
  if (y === 9 && (x === 12 || x === 16)) return "n";
  if (y >= 9 && (x === 13 || x === 14)) return y === 21 || x === 14 ? "N" : "n";
  if (y === 21 && (x === 12 || x === 15)) return "n";
  return null;
});
// Руїни римської колони: капітель, жолобки, зламаний верх
SPRITES.column = grid(5, 13, (x, y) => (y === 12 ? "Y" : y === 0 ? (x === 0 ? null : "s") : y === 1 ? "Y" : x === 2 ? "W" : "s"));
SPRITES.columnBroken = grid(5, 8, (x, y) => (y === 7 ? "Y" : y === 0 ? (x < 2 ? "s" : null) : y === 1 ? (x < 4 ? "s" : null) : x === 2 ? "W" : "s"));

// ——— Жовтень, осінній замок ———
SPRITES.applePie = [
  "....YYYYY....",
  "..YyYnYyYnY..",
  ".YyyyyyyyyyY.",
  "YnYyYnYyYnYyY",
  ".wwwwwwwwwww.",
  "..WWWWWWWWW..",
];
SPRITES.corn = [
  "..yY..",
  ".yyyY.",
  "GyYyyG",
  "GyyYyG",
  "GYyyyG",
  "GyyYyG",
  ".GyyG.",
  ".GGGG.",
  "..GG..",
];
SPRITES.appleBasket = [
  "...rr..rr....",
  "..rrrrRrrrr..",
  ".rRrrrrrRrrr.",
  "nNnNnNnNnNnNn",
  ".nNnNnNnNnNn.",
  ".NnNnNnNnNnN.",
  "..nnnnnnnnn..",
];

// ——— Листопад, сільце ———
// Біла хата під солом’яною стріхою, у вікні тепле світло, з димаря дим
SPRITES.khata = [
  "............g.....",
  "...........g......",
  "......YYYYYnn.....",
  ".....YYyYYYnnY....",
  "....YyYYYyYYYyY...",
  "...YYYYyYYYYyYYY..",
  "..YYyYYYYYyYYYYyY.",
  "...wwwwwwwwwwwww..",
  "...wnnnwwwwwnnnw..",
  "...wnywwnnnwnyyw..",
  "...wnyywnNnwnyyw..",
  "...wwwwwnNnwwwww..",
  "...wwwwwnNnwwwww..",
  "..gggggggggggggg..",
];
// Тин — плетений паркан
SPRITES.fence = [
  "n...n...n...",
  "n...n...n...",
  "NnNnNnNnNnNn",
  "nNnNnNnNnNnN",
  "NnNnNnNnNnNn",
  "n...n...n...",
  "n...n...n...",
];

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
