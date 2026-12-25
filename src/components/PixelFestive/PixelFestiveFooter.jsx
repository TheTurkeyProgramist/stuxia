import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FiMusic, FiX } from "react-icons/fi";
import { festiveEventsInMonth, festiveLabel, isChristmasSeason } from "../../utils/festiveCalendar.js";
import { useHolidayPrefs } from "../../utils/holidayPrefs.js";
import { useTurkeyLook } from "../../utils/wallpaperPrefs.js";
import { GROUND, MONTH_FX, MONTH_SCENES, SCENE_H, SCENE_W, glacierPath, glacierShadowPath, hillPath, hillTop } from "./monthScenes.js";
import { PixelIcon, PixelSprite } from "./PixelSprite.jsx";
import { spriteSize } from "./pixelSprites.js";
import { formatDayMonth, useToday } from "./useToday.js";
import dominoBase from "../../media/characters/festive-domino-base-noshadow.webp";
import dominoBaseXmas from "../../media/characters/festive-domino-base-xmas.webp";
import dominoFan from "../../media/characters/festive-domino-fan.webp";
import dominoPaper from "../../media/characters/festive-domino-paper.webp";
import dominoLegAFree from "../../media/characters/festive-domino-leg-a-free.webp";
import dominoLegBFree from "../../media/characters/festive-domino-leg-b-free.webp";
import dominoShadowFree from "../../media/characters/festive-domino-shadow-free.webp";
import dominoBlink from "../../media/characters/festive-domino-blink.webp";
import dominoLook from "../../media/characters/festive-domino-look.webp";
import dominoBeard from "../../media/characters/festive-domino-beard.webp";
import kateBase from "../../media/characters/festive-kate-base.webp";
import kateBaseNoCan from "../../media/characters/festive-kate-base-nocan.webp";
import kateTail from "../../media/characters/festive-kate-tail.webp";
import kateBlink from "../../media/characters/festive-kate-blink.webp";
import kateShadow from "../../media/characters/festive-kate-shadow.webp";
import plantImg from "../../media/characters/festive-plant.webp";
import parchmentDomino from "../../media/characters/parchment-domino.webp";
import parchmentDominoBlink from "../../media/characters/parchment-domino-blink.webp";
import parchmentKate from "../../media/characters/parchment-kate.webp";
import parchmentKateBlink from "../../media/characters/parchment-kate-blink.webp";
import sakuraDomino from "../../media/characters/sakura-domino.webp";
import sakuraDominoBlink from "../../media/characters/sakura-domino-blink.webp";
import sakuraKate from "../../media/characters/sakura-kate.webp";
import sakuraKateBlink from "../../media/characters/sakura-kate-blink.webp";
import mysticImg from "../../media/festive/real-mystic-pixel.webp";
import "./PixelFestive.css";

// Псевдовипадкові, але сталі між рендерами числа (щоб сніг не «стрибав» після оновлення стану)
const rand = (i, salt = 1) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const PARTICLE_FOR_MONTH = ["pSnow", "pSnow", "pPetal", "pPetal", "pButterfly", "pButterfly", "pButterfly", "pSpark", "pLeaf", "pLeaf", "pLeaf", "pSpark"];

// Справжні піксельні Доміно й Кейт (вирізані з domino-reading.webp і kate-watering-plant.webp). Стоять, не ходять.
// Святковий період (6.12–19.01): біля ялинки з подарунками, Доміно тримає подарунок, Кейт — вертепну зірку.
// Решту року: Доміно читає газету, Кейт поливає вазон.
// Шари персонажів (згенеровані з тих самих картинок): кожна частина рухається окремо. Порядок — знизу вгору.
// Лапи — ті самі чисті, що й без газети (без коричневої палички крила); тулуб опущено (CSS), тінь — окремим шаром
const DOMINO_LAYERS = [
  ["shadow", dominoShadowFree],
  ["leg-a", dominoLegAFree],
  ["leg-b", dominoLegBFree],
  ["base", dominoBase],
  ["fan", dominoFan],
  ["paper", dominoPaper],
  ["look", dominoLook], // зіниці праворуч — дивиться на Кейт (половину часу)
  ["blink", dominoBlink],
];
// Святкові: без газети (тулуб домальовано під подарунок) і без лійки
// Борода дорослого індика — лише без газети (з газетою її не видно й не треба); гойдається
// без газети тінь — окремий шар: тулуб опущено (CSS), а тінь лишається під лапами
const DOMINO_XMAS_LAYERS = DOMINO_LAYERS.filter(([part]) => part !== "paper").flatMap(([part, src]) =>
  part === "fan"
    ? [[part, src], ["beard", dominoBeard]]
    : [[part, part === "base" ? dominoBaseXmas : src]],
);
const KATE_LAYERS = [
  ["shadow", kateShadow], // тінь на підлозі, як у Доміно
  ["tail", kateTail],
  ["base", kateBase],
  ["blink", kateBlink],
];

const KATE_XMAS_LAYERS = KATE_LAYERS.map(([part, src]) => [part, part === "base" ? kateBaseNoCan : src]);

// Інші вигляди (вибір у фонах, «Доміно й Кейт»): герой — один малюнок із полями під роги, хвіст і меч.
// Руки в нього вже зайняті, тож подарунка й лійки немає
const LOOK_LAYERS = Object.fromEntries(
  Object.entries({
    parchment: [parchmentDomino, parchmentDominoBlink, parchmentKate, parchmentKateBlink],
    sakura: [sakuraDomino, sakuraDominoBlink, sakuraKate, sakuraKateBlink],
  }).map(([look, [d, dBlink, k, kBlink]]) => [
    look,
    {
      d: [["shadow", dominoShadowFree], ["whole", d], ["blink pf-d-whole", dBlink]],
      k: [["shadow", kateShadow], ["whole", k], ["blink pf-k-whole", kBlink]],
    },
  ]),
);

/** Темніший відтінок кольору (#rrggbb) — тінь на подушці. */
const darken = (hex, k = 0.72) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");

// Шари героїв вантажимо наперед і показуємо героя, лише коли готові ВСІ його шари —
// інакше спершу з’являлися борода чи хвіст, а тулуб — пізніше
const loadedSrc = new Set();
const pending = new Map();
const preload = (src) => {
  if (loadedSrc.has(src)) return Promise.resolve();
  if (!pending.has(src)) {
    const img = new Image();
    img.src = src;
    const p = (img.decode ? img.decode() : new Promise((res) => (img.onload = res)))
      .catch(() => {})
      .then(() => loadedSrc.add(src));
    pending.set(src, p);
  }
  return pending.get(src);
};

/** Персонаж із шарів: who — "d" | "k" (префікс класів pf-d-*, pf-k-*); children — те, що він тримає. */
const Layered = ({ who, layers, w, h, children }) => {
  const key = layers.map(([, src]) => src).join("|");
  const [readyKey, setReadyKey] = useState(() => (layers.every(([, src]) => loadedSrc.has(src)) ? key : null));
  useEffect(() => {
    let alive = true;
    Promise.all(layers.map(([, src]) => preload(src))).then(() => alive && setReadyKey(key));
    return () => {
      alive = false;
    };
  }, [key, layers]);
  return (
    <div className={`pf-layers${readyKey === key ? "" : " pf-wait"}`} style={{ aspectRatio: w + " / " + h }}>
      {layers.map(([part, src]) => (
        <img key={part} className={"pf-l pf-" + who + "-" + part} src={src} alt="" width={w} height={h} draggable={false} />
      ))}
      {children}
    </div>
  );
};

// Фрази залежать від ситуації: газета чи подарунок, замок, сніговик, церква, місяць.
// click — що кажуть, коли їх клікнули; passive — що кажуть самі, час від часу (без кліку).
// Діалоги: після цієї репліки відповідає інший герой
const REPLIES = {
  janDomino1: ["kate", "janKate1"],
  janDomino2: ["kate", "janKate2"],
  febDomino1: ["kate", "febKate1"], // північне сяйво
  febDomino2: ["kate", "febKate2"], // білий ведмідь
  marDomino1: ["kate", "marKate1"], // березовий сік
  marKate2: ["domino", "marDomino2"], // танець
  junDomino1: ["kate", "junKate1"], // рибалка
  junKate2: ["domino", "junDomino2"], // затемнення
  julDomino1: ["kate", "julKate1"], // прохолода в замку й кавун
  augDomino1: ["kate", "augKate1"], // затемнення: не дивись на сонце
  sepDomino1: ["kate", "sepKate1"], // Колізей
  octDomino1: ["kate", "octKate1"], // яблучний пиріг
  novDomino1: ["kate", "novKate1"], // журавлі
  novKate2: ["domino", "novDomino2"], // туман
  octKate2: ["domino", "octDomino2"], // листя залітає у вікна
  sepKate2: ["domino", "sepDomino2"], // усі дороги ведуть до Риму
  augKate2: ["domino", "augDomino2"], // пташки затихли — «вже вечеря»
  julKate2: ["domino", "julDomino2"], // соняхи за вікном
};

// Свята, яких немає в предметах сцени внизу (у календарі й біля лого вони лишаються)
const SCENE_HIDDEN = new Set([
  "bohoiavlenniaVodokhreshcheNovyiStyl",
  "bohoiavlenniaVodokhreshcheStaryiStyl",
  "vasyliaObrizanniaHospodnieStaryi",
  "stritenniaHospodnieNovyiStyl",
  "stritenniaHospodnieStaryiStyl",
  "blahovishchenniaPresviatoiBohorodytsiNov",
  "blahovishchenniaPresviatoiBohorodytsiSta",
  "denSviatohoIuriiaHeorhiia",
  "denSviatohoIuriiaHeorhiia2",
  "westPentecost",
  "allSaints",
  "ramadanStart",
  "yomKippur",
]);

// Пісні (колядки): у репліці — ноти
const SONGS = new Set(["kate5", "mayKateSong1", "mayKateSong2", "mayKateSong3"]);

// Галочка «Розмовляють самі» і місце, до якого дійшли розмови, — у localStorage
const TALK_KEY = "stuxia.pixelFestive.talk";
const PASSIVE_KEY = "stuxia.pixelFestive.passive";
const readStore = (key, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "null");
    return v ?? fallback;
  } catch {
    return fallback;
  }
};
const writeStore = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // приватний режим — просто не запам’ятовуємо
  }
};

// Святкові фрази — лише в день свята (дата з календаря; коли гортаєш місяці — увесь місяць): свято → [хто, фраза]
const HOLIDAY_LINES = {
  denPratsiZhinkySpechit: ["kate", "mayKateLabour"],
  zVelykodnem2027Bazhaiu: ["kate", "kateEaster"],
  denMateriPodiakuiteIm: ["kate", "mayKateMother"],
  kurbanBairam: ["kate", "kateKurban"],
  vypuskDragonVillage3: ["kate", "mayKateDragon"],
  osobysteSviatoUTsei: ["kate", "mayKateSecret"], // секретне свято однієї людини
  voznesinniaHospodnie: ["kate", "junKateAscension"],
  triitsiaPiatdesiatnytsia: ["kate", "junKateTrinity"],
  prostoLitnieSontsestoianniaKupyv: ["domino", "junDominoSolstice"], // найкоротша ніч — і рибалка
  rizdvoIvanaKhrestyteliaKupala: ["kate", "junKateKupala"],
  denMaliatkoTvShche: ["domino", "augDominoMaliatko"],
  mizhnarodnyiCholovichyiDenNash: ["kate", "novKateMen"],
  vvedenniaVKhramPresviatoi: ["kate", "novKateVvedennia"],
  denSviatohoAndriiaPervozvannoho: ["domino", "novDominoAndrii"],
  pokrovaPresviatoiBohorodytsiTa: ["kate", "octKatePokrova"],
  pokrovaPresviatoiBohorodytsiTa2: ["kate", "octKatePokrova"],
  pochavsiaRetrohradnyiMerkuriiIakshcho: ["domino", "octDominoMercury"],
  denUkrainskoiPysemnostiTa: ["kate", "octKateWriting"],
  denZnanTseiDen: ["domino", "sepDominoSchool"],
  rizdvoPresviatoiBohorodytsiNovyi: ["kate", "sepKateNativity"],
  rizdvoPresviatoiBohorodytsiStaryi: ["kate", "sepKateNativity"],
  vypusk1ISerii: ["domino", "sepDominoDinofroz"],
  vozdvyzhenniaKhrestaHospodnohoNovyi: ["domino", "sepDominoCross"],
  vozdvyzhenniaKhrestaHospodnohoStaryi: ["domino", "sepDominoCross"],
  vsesvitniiDenPrybyrannia: ["kate", "sepKateCleanup"],
  osinnieRivnodenniaDrevniusDarknis: ["kate", "sepKateEquinox"],
  preobrazhenniaHospodnieSpasNovyi: ["kate", "augKateSpas"],
  preobrazhenniaHospodnieSpasStaryi: ["kate", "augKateSpas"],
  sviatykhApostolivPetraI: ["domino", "junDominoPeter"], // Петро — рибалка
};
const holidayLinesOf = (who, holidays) => holidays.map((key) => HOLIDAY_LINES[key]).filter((h) => h?.[0] === who).map((h) => h[1]);

const linesFor = (who, { xmas, month, scene, holidays = [] }) => {
  if (month === 0) {
    // Січень у замку: Новий рік, кутя, «Реальна містика»
    return who === "domino"
      ? { click: ["domino2", "janDomino1", "janDomino2"], passive: ["janDomino1", "janDomino2"] }
      : { click: ["kate2", "janKateMystic"], passive: ["janKateMystic", "kate2"] };
  }
  if (month === 1) {
    // Лютий в Арктиці: діалоги про північне сяйво й білого ведмедя
    return who === "domino"
      ? { click: ["domino2", "febDomino1", "febDomino2"], passive: ["febDomino1", "febDomino2"] }
      : { click: ["kate2"], passive: ["kate2"] };
  }
  if (month === 2) {
    // Березень: березовий сік, танець, 8 Березня, рівнодення
    return who === "domino"
      ? { click: ["domino2", "marDomino1", "marDomino8"], passive: ["marDomino1", "marDomino8"] }
      : { click: ["marKate2", "marKateEquinox", "kate2"], passive: ["marKate2", "marKateEquinox"] };
  }
  const props = scene.castle ? scene.castle.props : scene.props;
  const hasSnowman = props.some(([name]) => name === "snowman");
  if (who === "domino") {
    const december = [
      ...(xmas && month === 11 ? ["domino3"] : []), // Різдво за новим стилем цього місяця, за старим — наступного
      ...(month === 11 ? ["domino4"] : []), // Миколай — лише в грудні
      ...(month === 11 ? ["domino5"] : []), // найдовша ніч року / полярний день чи ніч
      ...(month === 3 ? ["aprDomino1"] : []), // 1 квітня — «Дизель Шоу»
      ...(month === 4 ? ["mayDominoFuji"] : []), // Фудзі й сакура
      ...(month === 5 ? ["junDomino1"] : []), // рибалка в човні
      ...(month === 6 ? ["julDomino1"] : []), // літній замок
      ...(month === 7 ? ["augDomino1", "augDominoHarvest"] : []), // затемнення, жнива
      ...(month === 8 ? ["sepDomino1"] : []), // Рим
      ...(month === 9 ? ["octDomino1"] : []), // осінній замок
      ...(month === 10 ? ["novDomino1"] : []), // журавлі
      ...holidayLinesOf("domino", holidays),
    ];
    return {
      click: ["domino2", "domino1", ...december], // «Не смикай мене за пір'я» — лише у відповідь на клік
      passive: ["domino1", ...december],
    };
  }
  const situational = [
    ...(xmas || scene.dance || scene.boat ? [] : ["kate1"]), // газета в Доміно лише поза святами, танцем і човном
    ...(hasSnowman ? ["kate3"] : []),
    ...(scene.church != null && !scene.castle ? ["kate4"] : []),
    ...(month === 11 ? ["kate5"] : []), // колядка — лише в грудні
    ...(month === 5 ? ["junKate2"] : []), // кривавий місяць
    ...(month === 6 ? ["julKate2", "julKateLemonade"] : []), // соняхи, лимонад
    ...(month === 9 ? ["octKate2", "octKatePumpkin"] : []),
    ...(month === 10 ? ["novKate2", "novKatePuddle"] : []), // туман, калюжі // листя, гарбуз
    ...(month === 8 ? ["sepKate2", "sepKateGelato"] : []), // Рим: дороги, джелато
    ...(month === 7 ? ["augKate2", "augKateCombine"] : []), // тиша при затемненні, комбайн
    ...(month === 4 ? ["mayKatePanda", "mayKateSong1", "mayKateSong2", "mayKateSong3"] : []), // панди; наспівує пісні (лише назви)
    ...holidayLinesOf("kate", holidays),
  ];
  return { click: ["kate2", ...situational], passive: [...situational, "kate2"] };
};

/** Позиція підказки біля елемента el усередині секції root: { left, width, arrow, bottom — над ним, top — під ним } у px. */
const anchorFor = (el, root) => {
  const r = el.getBoundingClientRect();
  const box = root.getBoundingClientRect();
  const cx = r.left + r.width / 2 - box.left;
  const width = Math.min(320, box.width - 16);
  const left = Math.max(8, Math.min(cx - width / 2, box.width - width - 8));
  return { left, width, bottom: box.bottom - r.top + 8, top: Math.min(r.bottom - box.top + 10, box.height + 8), arrow: Math.max(14, Math.min(cx - left, width - 14)) };
};

/** Північне сяйво: стовпчики по 2 пікселі з градієнтом (фіолетовий угорі → зелений унизу), два шари пливуть назустріч. */
const AURORA_LAYERS = [
  { id: "a", base: 7, amp: 5, h: 13, ph: 0, cls: "pf-aurora-a" },
  { id: "b", base: 13, amp: 4, h: 10, ph: 2.1, cls: "pf-aurora-b" },
];
const Aurora = () => (
  <g aria-hidden="true">
    <defs>
      <linearGradient id="pf-aur" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#b57cf0" stopOpacity="0" />
        <stop offset="0.35" stopColor="#9a7cf0" stopOpacity="0.35" />
        <stop offset="0.75" stopColor="#4ff0a8" stopOpacity="0.55" />
        <stop offset="1" stopColor="#9dffd0" stopOpacity="0.85" />
      </linearGradient>
    </defs>
    {AURORA_LAYERS.map((l) => (
      <g key={l.id} className={`pf-aurora ${l.cls}`}>
        {Array.from({ length: 182 }, (_, i) => {
          const x = i * 2 - 22;
          const y = Math.round(l.base + l.amp * Math.sin(x / 37 + l.ph) + 2 * Math.sin(x / 11 + l.ph * 2));
          const h = Math.round(l.h + 5 * Math.sin(x / 23 + l.ph * 3));
          return <rect key={i} x={x} y={y} width={2} height={Math.max(3, h)} fill="url(#pf-aur)" />;
        })}
      </g>
    ))}
  </g>
);

/** Білий ведмідь удалині: ходить туди-сюди по льоду (два кадри ходи, розвертається). */
const PolarBear = ({ from, to }) => (
  <g className="pf-bear" style={{ "--d": `${to - from}px` }} aria-hidden="true">
    <g className="pf-bear-a">
      <PixelSprite name="polarBear" x={from} y={37} />
    </g>
    <g className="pf-bear-b">
      <PixelSprite name="polarBearB" x={from} y={37} />
    </g>
  </g>
);

/** Тло місяця: небо, світило, хмари, зорі, пагорби, земля, дерева, предмети. Перемальовується лише раз на місяць. */
/** Чарівний предмет: обгортка, яка робить частину сцени кнопкою (клік або Enter — фільтр на 3 с). */
const FxTarget = ({ fx, children }) => (
  <g
    className="pf-fx"
    role="button"
    tabIndex={0}
    aria-label={fx.label}
    onClick={(ev) => {
      ev.stopPropagation();
      fx.run();
    }}
    onKeyDown={(ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        fx.run();
      }
    }}
  >
    {children}
  </g>
);
/** Обгорнути в FxTarget, якщо цей предмет — чарівний у цьому місяці. */
const fxWrap = (fx, on, node, index) =>
  fx && fx.on === on && (index == null || fx.index === index) ? <FxTarget fx={fx}>{node}</FxTarget> : node;

// Червень: кривавий місяць і його доріжка на воді
const MOON_X = 112;
const MOON_Y = 9;
/** Море до обрію (y 40): смуги глибини, хвилі, що біжать, червона місячна доріжка. */
const Sea = () => (
  <g aria-hidden="true">
    <rect x={0} y={40} width={SCENE_W} height={SCENE_H - 40} fill="#0c2442" />
    <rect x={0} y={40} width={SCENE_W} height={1} fill="#2b4f7c" />
    <rect x={0} y={46} width={SCENE_W} height={SCENE_H - 46} fill="#0a1f3a" />
    <rect x={0} y={54} width={SCENE_W} height={SCENE_H - 54} fill="#081a31" />
    {/* місячна доріжка — коротші смужки ближче до обрію */}
    {Array.from({ length: 11 }, (_, i) => {
      const y = 41 + i * 2;
      const w = 2 + Math.round(i * 0.9);
      return (
        <rect
          key={`m${i}`}
          className="pf-moonpath"
          x={MOON_X + 5 - Math.floor(w / 2) + (i % 2)}
          y={y}
          width={w}
          height={1}
          fill="#c0392b"
          opacity={0.55 - i * 0.03}
          style={{ animationDelay: `${-i * 0.27}s` }}
        />
      );
    })}
    {/* гребені хвиль */}
    {[43, 47, 51, 56, 61].map((y, r) => (
      <g key={y} className="pf-wave" style={{ animationDuration: `${5 + r}s`, animationDelay: `${-r * 1.3}s` }}>
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={((i * 29 + r * 13) % 340) - 10} y={y} width={3 + (r % 2)} height={1} fill="#3a6aa0" opacity={0.45 + r * 0.08} />
        ))}
      </g>
    ))}
  </g>
);
const STORM_CLOUD = { T: "#2c3245", W: "#1a1e2c" };
/** Далекий шторм праворуч на обрії: важкі хмари, косий дощ, блискавки. */
const Storm = () => (
  <g aria-hidden="true">
    {/* відсвіт блискавки: м’яка кругла пляма, що згасає до країв */}
    <defs>
      <radialGradient id="pf-storm-glow">
        <stop offset="0%" stopColor="#dfe7ff" stopOpacity={1} />
        <stop offset="55%" stopColor="#b9c8ff" stopOpacity={0.45} />
        <stop offset="100%" stopColor="#b9c8ff" stopOpacity={0} />
      </radialGradient>
    </defs>
    <ellipse className="pf-storm-flash" cx={268} cy={30} rx={52} ry={20} fill="url(#pf-storm-glow)" shapeRendering="auto" />
    {Array.from({ length: 14 }, (_, i) => (
      <rect key={`r${i}`} x={232 + i * 6} y={33 + (i % 3)} width={1} height={7 - (i % 3)} fill="#6b7896" opacity={0.5} transform={`skewX(-12)`} style={{ transformBox: "fill-box" }} />
    ))}
    <PixelSprite name="cloud" x={228} y={24} scale={1.6} colors={STORM_CLOUD} />
    <PixelSprite name="cloud" x={256} y={20} scale={2} colors={STORM_CLOUD} />
    <PixelSprite name="cloud" x={290} y={25} scale={1.6} colors={STORM_CLOUD} />
    <path className="pf-lightning" d="M272 33h2l-2 3h2l-3 4h1l-3 4 1-3h-1l2-4h-2z" fill="#fff6c8" />
    <path className="pf-lightning pf-lightning-b" d="M244 32h2l-1 3h2l-3 4 0-2h-1z" fill="#fff6c8" />
  </g>
);

/** Далека гора зі сніговою шапкою (травень — на кшталт Фудзі) за дальнім пагорбом. */
const Mountain = ({ x }) => (
  <g aria-hidden="true">
    <path d={`M${x - 46} 42L${x - 7} 15H${x + 7}L${x + 46} 42Z`} fill="#6f7aa0" />
    <path d={`M${x} 15H${x + 7}L${x + 46} 42H${x + 18}Z`} fill="#5d6890" />
    <path
      d={`M${x - 7} 15H${x + 7}L${x + 13} 19L${x + 9} 21L${x + 6} 19L${x + 3} 22L${x} 19L${x - 3} 22L${x - 6} 19L${x - 9} 21L${x - 13} 19Z`}
      fill="#f6e4ec"
    />
  </g>
);

export const SceneBackdrop = memo(function SceneBackdrop({ scene, month, fx }) {
  const bands = scene.sky;
  const bandH = Math.ceil(GROUND / bands.length);
  return (
    <g>
      {bands.map((c, i) => (
        <rect key={c + i} x={0} y={i * bandH} width={SCENE_W} height={bandH + 1} fill={c} />
      ))}
      {scene.stars &&
        Array.from({ length: 34 }, (_, i) => (
          <rect
            key={`s${i}`}
            className="pf-star"
            x={Math.floor(rand(i, 3) * SCENE_W)}
            y={Math.floor(rand(i, 4) * 30)}
            width={1}
            height={1}
            fill="#fff8d0"
            style={{ animationDelay: `${(rand(i, 5) * 3).toFixed(2)}s` }}
          />
        ))}
      {scene.aurora && fxWrap(fx, "aurora", <Aurora />)}
      {scene.body === "sun" &&
        fxWrap(
          fx,
          "sun",
          <g className="pf-sun">
            <PixelSprite name="bigSun" x={250} y={scene.bodyLow ? 22 : 11} colors={scene.bodyColors} />
          </g>,
        )}
      {scene.body === "eclipse" &&
        fxWrap(
          fx,
          "sun",
          <g>
            {/* повне сонячне затемнення: сонячна корона довкола чорного диска Місяця */}
            <circle className="pf-corona" cx={256.5} cy={17.5} r={11} fill="url(#pf-corona)" shapeRendering="auto" />
            <defs>
              <radialGradient id="pf-corona">
                <stop offset="40%" stopColor="#fffbe6" stopOpacity={0.95} />
                <stop offset="60%" stopColor="#fff3b0" stopOpacity={0.35} />
                <stop offset="100%" stopColor="#fff3b0" stopOpacity={0} />
              </radialGradient>
            </defs>
            <PixelSprite name="bloodMoon" x={251} y={12} colors={{ R: "#05060a", r: "#05060a", O: "#05060a", o: "#05060a" }} />
          </g>,
        )}
      {scene.body === "bloodMoon" &&
        fxWrap(
          fx,
          "moon",
          <g>
            <circle className="pf-blood-glow" cx={MOON_X + 5.5} cy={MOON_Y + 5.5} r={10} fill="#ff5a3c" opacity={0.18} />
            <PixelSprite name="bloodMoon" x={MOON_X} y={MOON_Y} />
          </g>,
        )}
      {scene.body === "moon" && fxWrap(
          fx,
          "moon",
          <g>
            {/* серп порожній усередині — невидима зона, щоб клік влучав у весь місяць */}
            {fx?.on === "moon" && <rect x={250} y={11} width={spriteSize("bigMoon").w + 4} height={spriteSize("bigMoon").h + 4} fill="transparent" />}
            <PixelSprite name="bigMoon" x={252} y={13} colors={{ y: "#fff3b0" }} />
          </g>,
        )}
      {scene.clouds.map(([x, y, colors], i) => (
        <g key={`c${i}`} className="pf-cloud" style={{ animationDuration: `${60 + i * 17}s`, animationDelay: `${-i * 13}s` }}>
          <PixelSprite name="cloud" x={x} y={y} colors={colors} />
        </g>
      ))}
      {scene.sea ? (
        <>
          {scene.storm && <Storm />}
          <Sea />
        </>
      ) : scene.glacier ? (
        <>
          <path d={glacierPath(SCENE_H)} fill={scene.hillFar} />
          <path d={glacierShadowPath(46)} fill="#56789c" />
        </>
      ) : (
        <>
          {scene.mountain != null && fxWrap(fx, "mountain", <Mountain x={scene.mountain} />)}
          <path d={hillPath(40, 4, month * 37)} fill={scene.hillFar} />
        </>
      )}
      {scene.landmarks?.map(([name, x]) => {
        const { w, h } = spriteSize(name);
        return (
          <g key={name + x} opacity={0.92}>
            <PixelSprite name={name} x={x} y={hillTop(x + Math.round(w / 2), 40, 4, month * 37) - h + 2} />
          </g>
        );
      })}
      {scene.church != null && (
        <g opacity={0.9}>
          <PixelSprite name="church" x={scene.church} y={hillTop(scene.church + 12, 40, 4, month * 37) - 12 + 1} scale={0.6} />
        </g>
      )}
      {!scene.sea && (
        <>
          <path d={hillPath(47, 3, month * 11 + 90)} fill={scene.hill} />
          {scene.bear && <PolarBear {...scene.bear} />}
          <rect x={0} y={GROUND} width={SCENE_W} height={SCENE_H - GROUND} fill={scene.ground} />
          <rect x={0} y={GROUND} width={SCENE_W} height={1} fill={scene.groundTop} />
        </>
      )}
      {/* листопад: пасма туману, калюжі з кругами від крапель, журавлиний ключ */}
      {scene.fog &&
        [[30, 0.16, 46], [41, 0.12, 64]].map(([y, op, dur], i) => (
          <g key={`fog${i}`} className="pf-fog" style={{ animationDuration: `${dur}s` }}>
            <rect x={-SCENE_W} y={y} width={SCENE_W * 3} height={i ? 6 : 8} rx={3} fill="#e8edf2" opacity={op} />
          </g>
        ))}
      {scene.puddles?.map(([x, w], i) => (
        <g key={`pd${x}`}>
          <ellipse cx={x} cy={GROUND + 4} rx={w} ry={1.4} fill="#8ea3b8" opacity={0.75} />
          <ellipse cx={x - w / 3} cy={GROUND + 3.8} rx={w / 3} ry={0.4} fill="#c7d6e3" opacity={0.7} />
          <ellipse
            className="pf-ripple"
            cx={x + (i % 2 ? -2 : 2)}
            cy={GROUND + 4}
            rx={2}
            ry={0.6}
            fill="none"
            stroke="#dfe9f2"
            strokeWidth={0.3}
            style={{ animationDelay: `${-i * 0.7}s` }}
          />
        </g>
      ))}
      {scene.cranes && (
        <g className="pf-cranes" aria-hidden="true">
          {[[0, 0], [-4, -2], [-8, -4], [-4, 2], [-8, 4], [-12, 6], [-12, -6]].map(([dx, dy], i) => (
            <path key={i} d={`M${200 - dx} ${14 + dy}l1.5 -1l1.5 1l1.5 -1l1.5 1`} fill="none" stroke="#3b414b" strokeWidth={0.5} />
          ))}
        </g>
      )}
      {scene.trees.map(([name, x, colors], i) => {
        const { h } = spriteSize(name);
        return (
          <g key={`t${i}`}>
            {fxWrap(fx, "tree", <PixelSprite name={name} x={x} y={GROUND + 1 - h} colors={colors} />, i)}
            {scene.lights && name === "pine" && colors?.X === "#f7d046" && (
              <PixelSprite
                name="pine"
                x={x}
                y={GROUND + 1 - h}
                className="pf-lights"
                style={{ animationDelay: `${-i * 0.4}s` }}
                colors={{ S: null, G: null, D: null, n: null, X: "#ff6b6b" }}
              />
            )}
          </g>
        );
      })}
      {scene.props.map(([name, x, colors], i) => {
        const { h } = spriteSize(name);
        return <PixelSprite key={`p${i}`} name={name} x={x} y={GROUND + 3 - h} colors={colors} />;
      })}
      {scene.farm && (
        <g aria-hidden="true">
          <PixelSprite name="barn" x={146} y={GROUND + 3 - 14} />
          <PixelSprite name="silo" x={166} y={GROUND + 3 - 16} />
        </g>
      )}
      {scene.combine && (
        <g className="pf-combine" style={{ "--d": `${scene.combine.to - scene.combine.from}px` }} aria-hidden="true">
          <PixelSprite name="combine" x={scene.combine.from} y={GROUND + 3 - 11} />
        </g>
      )}
      {scene.pandas?.map(([name, x]) => {
        const { h } = spriteSize(name);
        return (
          <g key={name + x} className={name === "panda" ? "pf-panda" : "pf-panda-cub"} aria-hidden="true">
            <PixelSprite name={name} x={x} y={GROUND + 3 - h} />
          </g>
        );
      })}
    </g>
  );
});

/** Що падає й літає: сніг, дощ, листя, пелюстки, метелики, світлячки. */
export const SceneWeather = memo(function SceneWeather({ scene }) {
  const fall = scene.fall;
  return (
    <g aria-hidden="true">
      {fall &&
        Array.from({ length: fall === "rain" ? 40 : 28 }, (_, i) => {
          const x = Math.floor(rand(i, 7) * (SCENE_W + 20)) - 10;
          const style = {
            animationDuration: `${(fall === "rain" ? 0.9 : fall === "snow" ? 7 : 9) + rand(i, 8) * 3}s`,
            animationDelay: `${-rand(i, 9) * 10}s`,
          };
          const cls = `pf-fall pf-fall-${fall}`;
          if (fall === "snow") return <rect key={i} className={cls} style={style} x={x} y={-3} width={1} height={1} fill="#ffffff" />;
          if (fall === "rain") return <rect key={i} className={cls} style={style} x={x} y={-4} width={0.6} height={2} fill="#cfe6f7" opacity={0.8} />;
          return (
            <g key={i} className={cls} style={style}>
              <PixelSprite name={fall === "leaf" ? "pLeaf" : "pPetal"} x={x} y={-4} colors={rand(i, 10) > 0.5 && fall === "leaf" ? { o: "#d9433b", O: "#9e2a24" } : undefined} />
            </g>
          );
        })}
      {scene.fly === "butterfly" &&
        [40, 150, 230].map((x, i) => (
          <g key={`b${i}`} className="pf-butterfly" style={{ animationDelay: `${-i * 2.3}s`, animationDuration: `${7 + i}s` }}>
            <PixelSprite
              name="pButterfly"
              x={x}
              y={34 + i * 3}
              colors={i === 1 ? { p: "#f7d046", P: "#c99a1c" } : i === 2 ? { p: "#9fd8f5", P: "#3a7bd5" } : undefined}
            />
          </g>
        ))}
      {scene.fly === "firefly" &&
        Array.from({ length: 14 }, (_, i) => (
          <rect
            key={`f${i}`}
            className="pf-firefly"
            x={Math.floor(rand(i, 11) * SCENE_W)}
            y={30 + Math.floor(rand(i, 12) * 18)}
            width={1}
            height={1}
            fill="#fff47a"
            style={{ animationDelay: `${-rand(i, 13) * 4}s` }}
          />
        ))}
    </g>
  );
});

// ——— Замок ———
const WIN_XS = [104, 152, 200, 248, 296]; // лівий край кожного вікна
const WIN_W = 14;
const WIN_TOP = 15;
const WIN_H = 29;
const BANNERS = [22, 70]; // ліворуч, над героями (у січні там «Реальна містика»)
const PAINTING_XS = [128, 224]; // картини між вікнами
const TORCHES = [182, 278];

/** Контур вікна з півкруглим (сходинками) верхом; grow — на скільки пікселів ширше з кожного боку. */
const archPath = (x0, grow = 0) => {
  const x = x0 - grow;
  const y = WIN_TOP - grow;
  const w = WIN_W + grow * 2;
  const h = WIN_H + grow;
  const r = x + w;
  return `M${x + 4} ${y}H${r - 4}V${y + 1}H${r - 2}V${y + 2}H${r - 1}V${y + 4}H${r}V${y + h}H${x}V${y + 4}H${x + 1}V${y + 2}H${x + 2}V${y + 1}H${x + 4}Z`;
};
const WINDOWS_PATH = WIN_XS.map((x) => archPath(x)).join("");

/** Стіна замку з вікнами, прапори, смолоскипи, підлога, речі місяця. Краєвид за вікнами малює SceneBackdrop. */
// Святкове вбрання замку (січень): мішура фестонами під балкою і гірлянда з лампочками, що блимають
const SWAG = 32; // ширина одного фестона
const swagY = (x, top, sag, shift = 0) => {
  const t = (((x + shift) % SWAG) + SWAG) % SWAG / SWAG; // 0…1 у межах фестона
  return Math.round(top + sag * 4 * t * (1 - t));
};
const BULB_COLORS = ["#d9433b", "#f7d046", "#3f9b4a", "#3a7bd5", "#f29bc0"];
const CastleGarlands = memo(function CastleGarlands() {
  const xs = Array.from({ length: SCENE_W }, (_, x) => x);
  return (
    <g aria-hidden="true">
      {/* золота мішура з бахромою */}
      {xs.map((x) => {
        const y = swagY(x, 9, 4);
        return (
          <g key={`g${x}`}>
            <rect x={x} y={y} width={1} height={1} fill={x % 3 === 0 ? "#fff3b0" : "#f7d046"} />
            {x % 2 === 0 && <rect x={x} y={y + 1} width={1} height={x % 4 === 0 ? 2 : 1} fill="#c99a1c" />}
          </g>
        );
      })}
      {/* червона мішура — зі зсувом на пів фестона */}
      {xs.map((x) => {
        const y = swagY(x, 9, 3, SWAG / 2);
        return (
          <g key={`r${x}`}>
            <rect x={x} y={y} width={1} height={1} fill={x % 3 === 0 ? "#f29bc0" : "#d9433b"} />
            {x % 2 === 1 && <rect x={x} y={y + 1} width={1} height={1} fill="#9e2a24" />}
          </g>
        );
      })}
      {/* гірлянда: дріт і кольорові лампочки */}
      {xs.map((x) => (
        <rect key={`w${x}`} x={x} y={swagY(x, 13, 6, SWAG / 4)} width={1} height={1} fill="#23262d" />
      ))}
      {xs
        .filter((x) => x % 6 === 2)
        .map((x, i) => (
          <rect
            key={`b${x}`}
            className="pf-bulb"
            x={x}
            y={swagY(x, 13, 6, SWAG / 4) + 1}
            width={1.5}
            height={2}
            fill={BULB_COLORS[i % BULB_COLORS.length]}
            style={{ animationDelay: `${(i % 3) * -0.6}s` }}
          />
        ))}
    </g>
  );
});

// Літо в замку (липень): сонячні промені з вікон на підлогу, плющ із квітами під стелею, вазони на підвіконнях
const IVY_FLOWERS = ["#f29bc0", "#f7d046", "#ffffff", "#8e5cc9"];
const CastleSummer = memo(function CastleSummer() {
  const xs = Array.from({ length: SCENE_W }, (_, x) => x);
  return (
    <g aria-hidden="true">
      {WIN_XS.map((x, i) => (
        <path
          key={`beam${x}`}
          className="pf-sunbeam"
          d={`M${x} ${WIN_TOP + 6}H${x + WIN_W}L${x + WIN_W + 16} ${SCENE_H}H${x + 10}Z`}
          fill="#fff3b0"
          opacity={0.13}
          style={{ animationDelay: `${-i * 0.9}s` }}
        />
      ))}
      {xs.map((x) => {
        const y = swagY(x, 9, 4);
        return (
          <g key={`i${x}`}>
            <rect x={x} y={y} width={1} height={1} fill={x % 3 === 0 ? "#2e7d32" : "#3f9b4a"} />
            {x % 2 === 0 && <rect x={x} y={y + 1} width={1} height={x % 4 === 0 ? 2 : 1} fill={x % 4 === 0 ? "#8fd16a" : "#23683a"} />}
            {x % 7 === 3 && <rect x={x} y={y - 1} width={1.5} height={1.5} fill={IVY_FLOWERS[Math.floor(x / 7) % IVY_FLOWERS.length]} />}
          </g>
        );
      })}
      {WIN_XS.map((x) => (
        <PixelSprite key={`pot${x}`} name="flowerPot" x={x + WIN_W / 2 - 2.5} y={WIN_TOP + WIN_H - 5} />
      ))}
    </g>
  );
});

// Осінь у замку (жовтень): гірлянда з кленового листя, гарбузики на підвіконнях, опале листя на підлозі
const LEAF_COLORS = ["#f08a24", "#d9433b", "#f7d046", "#c4621a"];
const FLOOR_LEAVES = [[18, 61], [44, 57], [96, 62], [140, 56], [157, 60], [205, 62], [238, 57], [262, 61], [316, 58]];
const CastleAutumn = memo(function CastleAutumn() {
  const xs = Array.from({ length: SCENE_W }, (_, x) => x);
  return (
    <g aria-hidden="true">
      {xs.map((x) => (
        <rect key={`s${x}`} x={x} y={swagY(x, 9, 4)} width={1} height={1} fill="#5c3d27" />
      ))}
      {xs
        .filter((x) => x % 4 === 1)
        .map((x, i) => {
          const y = swagY(x, 9, 4);
          const c = LEAF_COLORS[i % LEAF_COLORS.length];
          return (
            <g key={`l${x}`}>
              <rect x={x - 1} y={y + 1} width={3} height={1} fill={c} />
              <rect x={x} y={y} width={1} height={3} fill={c} />
            </g>
          );
        })}
      {WIN_XS.map((x) => (
        <g key={`pk${x}`} transform={`translate(${x + WIN_W / 2 - 3} ${WIN_TOP + WIN_H - 5}) scale(0.7)`}>
          <PixelSprite name="pumpkin" x={0} y={0} />
        </g>
      ))}
      {FLOOR_LEAVES.map(([x, y], i) => (
        <g key={`f${x}`}>
          <rect x={x} y={y} width={2} height={1} fill={LEAF_COLORS[i % LEAF_COLORS.length]} />
          <rect x={x + (i % 2)} y={y - 1} width={1} height={1} fill={LEAF_COLORS[(i + 1) % LEAF_COLORS.length]} />
        </g>
      ))}
    </g>
  );
});

export const CastleBackdrop = memo(function CastleBackdrop({ castle, fx }) {
  return (
    <g>
      <defs>
        <pattern id="pf-stone" width={12} height={8} patternUnits="userSpaceOnUse">
          <rect width={12} height={8} fill="#7b726b" />
          <rect width={12} height={1} fill="#5f5751" />
          <rect y={4} width={12} height={1} fill="#5f5751" />
          <rect width={1} height={4} fill="#5f5751" />
          <rect x={6} y={4} width={1} height={4} fill="#5f5751" />
          <rect x={1} y={1} width={4} height={1} fill="#8a817a" />
          <rect x={7} y={5} width={4} height={1} fill="#8a817a" />
        </pattern>
      </defs>
      {/* Стіна з отворами вікон */}
      <path d={`M0 0H${SCENE_W}V${GROUND}H0Z${WINDOWS_PATH}`} fill="url(#pf-stone)" fillRule="evenodd" />
      {/* Балка під стелею */}
      <rect width={SCENE_W} height={3} fill="#3f2a1b" />
      <rect y={3} width={SCENE_W} height={1} fill="#5c3d27" />
      {WIN_XS.map((x) => (
        <g key={x}>
          <path d={archPath(x, 1) + archPath(x)} fill="#a39a92" fillRule="evenodd" />
          <rect x={x + WIN_W / 2 - 0.5} y={WIN_TOP} width={1} height={WIN_H} fill="#3b3f48" />
          <rect x={x} y={WIN_TOP + 13} width={WIN_W} height={1} fill="#3b3f48" />
          <rect x={x - 2} y={WIN_TOP + WIN_H} width={WIN_W + 4} height={2} fill="#b5ada5" />
          <rect x={x - 2} y={WIN_TOP + WIN_H + 2} width={WIN_W + 4} height={1} fill="#5f5751" />
        </g>
      ))}
      {castle.paintings.map((name, i) => (
        <g key={name + i}>
          <rect x={PAINTING_XS[i] + 7} y={14} width={1} height={5} fill="#3f2a1b" />
          <rect x={PAINTING_XS[i] + 1} y={20} width={15} height={12} fill="#3f2a1b" opacity={0.35} />
          {fxWrap(fx, "painting", <PixelSprite name={name} x={PAINTING_XS[i]} y={19} />, i === 0 ? undefined : -1)}
        </g>
      ))}
      {!castle.mystic &&
        BANNERS.map((x) => (
        <g key={x} className="pf-banner">
          <rect x={x - 1} y={4} width={10} height={1} fill="#c99a1c" />
          <path d={`M${x} 5H${x + 8}V19L${x + 4} 16L${x} 19Z`} fill={castle.banner} />
          <rect x={x + 3} y={8} width={2} height={5} fill="#f7d046" />
          <rect x={x + 2} y={9} width={4} height={2} fill="#f7d046" />
        </g>
      ))}
      {TORCHES.map((x, i) => (
        <g key={x}>
          {!castle.summer && (
            <circle className="pf-torch-glow" cx={x + 2} cy={22} r={9} fill="#ffcf6b" opacity={0.12} style={{ animationDelay: `${-i * 0.6}s` }} />
          )}
          <rect x={x + 1} y={25} width={2} height={5} fill="#3f2a1b" />
          <rect x={x} y={24} width={4} height={1} fill="#5c3d27" />
          {castle.summer ? (
            // удень смолоскип не горить — лише обгорілий кінчик
            <rect x={x + 0.5} y={22} width={3} height={2} fill="#2b2420" />
          ) : (
            <g className="pf-flame" style={{ animationDelay: `${-i * 0.37}s` }}>
              <rect x={x} y={21} width={4} height={3} fill="#f08a24" />
              <rect x={x + 1} y={19} width={2} height={3} fill="#f7d046" />
              <rect x={x + 1.5} y={18} width={1} height={1} fill="#fff3b0" />
            </g>
          )}
        </g>
      ))}
      {/* Дубова підлога */}
      <rect y={GROUND} width={SCENE_W} height={SCENE_H - GROUND} fill="#5c3d27" />
      <rect y={GROUND} width={SCENE_W} height={1} fill="#3f2a1b" />
      {[55, 58, 61].map((y, r) => (
        <g key={y}>
          <rect y={y} width={SCENE_W} height={1} fill="#4b3220" />
          {Array.from({ length: 11 }, (_, i) => (
            <rect key={i} x={i * 32 + (r % 2) * 16} y={y - 2} width={1} height={2} fill="#4b3220" />
          ))}
        </g>
      ))}
      {castle.festive && <CastleGarlands />}
      {castle.summer && <CastleSummer />}
      {castle.autumn && <CastleAutumn />}
      {castle.props.map(([name, x], i) => {
        const { h } = spriteSize(name);
        return <PixelSprite key={`cp${i}`} name={name} x={x} y={59 - h} />;
      })}
    </g>
  );
});

const reduceMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

const HEADER_ROOM = 54; // липка шапка сайту (48px) і трохи повітря

/** Чи показувати репліку під героєм: над ним її накрила б шапка сайту, а знизу місце є. */
const useBelow = (ref, anchor) => {
  const [below, setBelow] = useState(false);
  useLayoutEffect(() => {
    const update = () => {
      const el = ref.current;
      const box = el?.offsetParent?.getBoundingClientRect();
      if (!box) return;
      const fitsAbove = box.bottom - anchor.bottom - el.offsetHeight >= HEADER_ROOM;
      const fitsBelow = box.top + anchor.top + el.offsetHeight <= window.innerHeight - 8;
      setBelow(!fitsAbove && fitsBelow);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [ref, anchor]);
  return below;
};

/** Репліка: виростає, текст друкується по букві, після кінця — зменшується й зникає (onDone). */
const SpeechBubble = ({ bubble, onDone, closeLabel }) => {
  const chars = useMemo(() => Array.from(bubble.text), [bubble.text]);
  const [shown, setShown] = useState(() => (reduceMotion() ? chars.length : 0));
  const [closing, setClosing] = useState(false);
  const doneRef = useRef(onDone);
  const startRef = useRef(null);
  const boxRef = useRef(null);
  const below = useBelow(boxRef, bubble.anchor);
  useEffect(() => {
    doneRef.current = onDone;
  });
  useEffect(() => {
    let id;
    if (closing) id = setTimeout(() => doneRef.current(bubble), 240);
    // друк: на клік — швидко (до ~1,8 с, по 28 мс на букву); сам по собі — до ~3,5 с (по 45 мс на букву), коротка фраза — швидше
    else if (shown < chars.length) {
      // букви рахуємо від часу початку, а не від кожного таймера: якщо сторінка зайнята, друк не відстає
      const step = bubble.passive ? Math.min(45, 3500 / chars.length) : Math.min(28, 1800 / chars.length);
      if (startRef.current == null) startRef.current = performance.now() + 200;
      id = setTimeout(() => {
        const n = Math.floor((performance.now() - startRef.current) / step) + 1;
        setShown(Math.min(chars.length, Math.max(shown, n)));
      }, shown === 0 ? 200 : Math.max(16, step));
    }
    // висить довго: щонайменше 6 с, довга фраза — ~90 мс на букву
    else id = setTimeout(() => setClosing(true), Math.max(6000, chars.length * 90));
    return () => clearTimeout(id);
  }, [shown, closing, chars.length, bubble]);
  return (
    <div
      ref={boxRef}
      className={`pf-pop pf-bubble${below ? " pf-bubble-below" : ""}${bubble.song ? " pf-song" : ""}${closing ? " pf-bubble-out" : " pf-bubble-in"}`}
      role={bubble.passive ? undefined : "status"}
      onClick={() => setClosing(true)}
      style={{
        left: bubble.anchor.left,
        ...(below ? { top: bubble.anchor.top } : { bottom: bubble.anchor.bottom }),
        width: bubble.anchor.width,
        "--arrow": `${bubble.anchor.arrow}px`,
      }}
    >
      <button
        type="button"
        className="pf-bubble-close"
        aria-label={closeLabel}
        onClick={(ev) => {
          ev.stopPropagation();
          setClosing(true);
        }}
      >
        <FiX aria-hidden="true" />
      </button>
      <b>
        {bubble.title}
        {bubble.song && <FiMusic className="pf-note" aria-hidden="true" />}
      </b>
      {bubble.song && (
        <span className="pf-notes" aria-hidden="true">
          <FiMusic />
          <FiMusic />
          <FiMusic />
        </span>
      )}
      <span aria-hidden="true">
        {chars.slice(0, shown).join("")}
        <span className="pf-type-rest">{chars.slice(shown).join("")}</span>
      </span>
      <span className="pf-sr">{bubble.text}</span>
    </div>
  );
};

/** Гірлянда з прапорців угорі — у день свята. */
const Bunting = () => {
  const colors = ["#f7d046", "#3a7bd5", "#3f9b4a", "#f08a24", "#8e5cc9", "#f29bc0"];
  const flags = [];
  for (let x = 2, i = 0; x < SCENE_W; x += 7, i += 1) {
    const y = 1 + Math.round(4 * Math.sin((Math.PI * (x % 80)) / 80));
    const c = colors[i % colors.length];
    flags.push(
      <g key={x} className="pf-flag" style={{ animationDelay: `${-(i % 5) * 0.3}s` }}>
        <rect x={x} y={y} width={4} height={1} fill={c} />
        <rect x={x + 0.5} y={y + 1} width={3} height={1} fill={c} />
        <rect x={x + 1.5} y={y + 2} width={1} height={1} fill={c} />
      </g>,
    );
  }
  return <g aria-hidden="true">{flags}</g>;
};

const PixelFestiveFooter = () => {
  const { t, i18n } = useTranslation();
  const realToday = useToday();
  const { isShown } = useHolidayPrefs(); // лише свята, які людина хоче бачити
  const lookLayers = LOOK_LAYERS[useTurkeyLook()]; // undefined — класичні Доміно й Кейт
  // Місяць — завжди поточний (задля інтриги перемикача немає). Лише в режимі розробки можна підглянути інший: ?pfMonth=0…11
  const [monthView] = useState(() => {
    if (!import.meta.env.DEV || typeof location === "undefined") return null;
    const raw = new URLSearchParams(location.search).get("pfMonth");
    const n = raw == null ? NaN : Number(raw);
    return Number.isInteger(n) && n >= 0 && n <= 11 ? n : null;
  });
  const today = monthView == null ? realToday : new Date(realToday.getFullYear(), monthView, 15);
  const month = today.getMonth();
  const year = today.getFullYear();
  const dom = monthView == null ? today.getDate() : 0; // в іншому місяці «сьогодні» не підсвічуємо
  // свята сьогодні (для фраз Кейт); у місяці з перемикача — усі свята місяця
  const holidays = useMemo(
    () => festiveEventsInMonth(year, month, isShown).filter((e) => dom === 0 || e.dom === dom).map((e) => e.key),
    [year, month, dom, isShown],
  );
  const xmas = isChristmasSeason(today);
  // поки браузер вільний — довантажуємо шари всіх варіантів героїв (подарунок, танець, човен…), щоб при зміні не блимали
  useEffect(() => {
    const all = (lookLayers ? [...lookLayers.d, ...lookLayers.k] : [...DOMINO_LAYERS, ...DOMINO_XMAS_LAYERS, ...KATE_LAYERS, ...KATE_XMAS_LAYERS]).map(([, src]) => src);
    const run = () => all.forEach(preload);
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(run, { timeout: 4000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(run, 1500);
    return () => clearTimeout(id);
  }, [lookLayers]);
  // Чарівний предмет місяця: фільтр на всю сцену на 3 с
  const [fxFilter, setFxFilter] = useState(null);
  const fxTimer = useRef(null);
  useEffect(() => () => clearTimeout(fxTimer.current), []);
  const fxConf = MONTH_FX[month];
  const fx = useMemo(
    () =>
      fxConf && {
        ...fxConf,
        label: t("ui.PixelFestive.fx"),
        run: () => {
          clearTimeout(fxTimer.current);
          setFxFilter(fxConf.filter);
          fxTimer.current = setTimeout(() => setFxFilter(null), 3000);
        },
      },
    [fxConf, t],
  );
  const scene = MONTH_SCENES[month];
  const castle = scene.castle;
  const valentine = !!scene.valentine; // Кейт тримає валентинку (лютий)
  const dance = !!scene.dance; // шлюбний танець Доміно, Кейт присідає (лютий, березень)
  const sceneFilter = fxFilter || scene.dim || null; // серпень: затемнення приглушує всю сцену
  const boat = !!scene.boat; // червень: обоє в човні з вудками
  const noPaper = xmas || dance || boat; // без газети: свята, танець, човен (тоді видно бороду)
  const noItems = !!(castle?.noItems || scene.noItems);
  const events = useMemo(
    () => (noItems ? [] : festiveEventsInMonth(year, month, isShown).filter((e) => !SCENE_HIDDEN.has(e.key) && !scene.hideEvents?.includes(e.key))),
    [year, month, noItems, scene, isShown],
  );
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const hasTodayEvent = events.some((e) => e.dom === dom);

  const [bubble, setBubble] = useState(null); // { who, title, text }
  const [particles, setParticles] = useState([]);
  const [paused, setPaused] = useState(true);
  // Видима частина «стрічки свят» у координатах сцени: від правого краю Доміно й Кейт до правого краю екрана
  const [lane, setLane] = useState({ from: 14, to: SCENE_W - 14 });
  const lineIndex = useRef({ domino: 0, kate: 0 });
  const passiveIndex = useRef(readStore(PASSIVE_KEY, { domino: 0, kate: 0, turn: 0 }));
  const [talkSelf, setTalkSelf] = useState(() => readStore(TALK_KEY, true) !== false);
  const dominoRef = useRef(null);
  const kateRef = useRef(null);
  const rootRef = useRef(null);
  const svgRef = useRef(null);
  const particleId = useRef(0);
  const bubbleId = useRef(0);

  // Стрічка свят не ховається за героями й за краями екрана (на вузькому екрані сцена обрізається з боків)
  useEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    if (!root || !svg || typeof ResizeObserver === "undefined") return undefined;
    const update = () => {
      const ctm = svg.getScreenCTM?.();
      if (!ctm) return;
      const inv = ctm.inverse();
      const box = root.getBoundingClientRect();
      const row = root.querySelector(".pf-cast-row")?.getBoundingClientRect();
      const toX = (px) => new DOMPoint(px, box.bottom).matrixTransform(inv).x;
      const to = Math.min(SCENE_W - 14, Math.floor(toX(box.right)) - 10);
      const from = Math.max(14, row ? Math.ceil(toX(row.right)) + 8 : 14);
      setLane((prev) => {
        const next = from < to - 40 ? { from, to } : { from: Math.max(14, to - 120), to };
        return prev.from === next.from && prev.to === next.to ? prev : next;
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(root);
    return () => ro.disconnect();
  }, [xmas, castle]);

  // Поза екраном анімації стоять — не витрачаємо батарею
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setPaused(false);
      return undefined;
    }
    const io = new IntersectionObserver(([entry]) => setPaused(!entry.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /** Репліка героя who над ним самим; якщо на неї є відповідь — next. */
  const speech = (who, key, { el, passive = false } = {}) => {
    const node = el || (who === "domino" ? dominoRef : kateRef).current;
    if (!node || !rootRef.current) return null;
    bubbleId.current += 1;
    return {
      id: bubbleId.current,
      who,
      title: t(`climateMap.story.${who}Name`),
      text: t(`ui.PixelFestive.${key}`),
      anchor: anchorFor(node, rootRef.current),
      passive,
      song: SONGS.has(key),
      next: REPLIES[key],
    };
  };

  // Репліка зникла — якщо це діалог, відповідає інший герой
  const onBubbleDone = (done) => {
    setBubble((cur) => {
      if (cur?.id !== done.id) return cur;
      return done.next ? speech(done.next[0], done.next[1], { passive: done.passive }) : null;
    });
  };


  const onCharacter = (who, el) => {
    const lines = linesFor(who, { xmas, month, scene, holidays }).click;
    const i = lineIndex.current[who] % lines.length;
    lineIndex.current[who] += 1;
    setBubble(speech(who, lines[i], { el }));
  };

  // Час від часу Доміно або Кейт самі кажуть щось до ситуації (коли сцена на екрані й ніхто не говорить)
  useEffect(() => {
    if (paused || bubble || !talkSelf) return undefined;
    const id = setTimeout(() => {
      const state = passiveIndex.current;
      const who = state.turn % 2 === 0 ? "domino" : "kate";
      state.turn += 1;
      const lines = linesFor(who, { xmas, month, scene, holidays }).passive;
      if (!lines.length) return;
      const key = lines[state[who] % lines.length];
      state[who] += 1;
      writeStore(PASSIVE_KEY, state);
      setBubble(speech(who, key, { passive: true }));
    }, 25000);
    return () => clearTimeout(id);
  }, [paused, bubble, talkSelf, xmas, month, scene, holidays, t]);

  const onEvent = (e, el) => {
    bubbleId.current += 1;
    setBubble({
      id: bubbleId.current,
      who: e.key,
      title: e.dom === dom ? t("ui.PixelFestive.today") : formatDayMonth(e.day, i18n.language),
      text: festiveLabel(t, e, realToday),
      anchor: anchorFor(el, rootRef.current),
    });
  };

  const characterProps = (who) => ({
    role: "button",
    tabIndex: 0,
    "aria-label": t(`climateMap.story.${who}Name`),
    onClick: (ev) => {
      ev.stopPropagation();
      onCharacter(who, ev.currentTarget);
    },
    onKeyDown: (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        onCharacter(who, ev.currentTarget);
      }
    },
  });

  // Клік по порожньому місцю — у сцені з'являється частинка місяця (сніжинка, листочок, метелик…)
  const onSceneClick = useCallback(
    (ev) => {
      const svg = svgRef.current;
      const ctm = svg?.getScreenCTM?.();
      if (!ctm) return;
      const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
      particleId.current += 1;
      const id = particleId.current;
      setParticles((list) => [...list.slice(-11), { id, x: pt.x - 1.5, y: pt.y - 1.5, name: PARTICLE_FOR_MONTH[month] }]);
      setTimeout(() => setParticles((list) => list.filter((p) => p.id !== id)), 1600);
    },
    [month],
  );

  const keyActivate = (fn) => (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      fn(e.currentTarget);
    }
  };
  const kateTalking = bubble?.who === "kate";

  return (
    <section
      ref={rootRef}
      className={`pf-footer${paused ? " pf-paused" : ""}`}
      aria-label={t("ui.PixelFestive.title")}
    >
      {fxFilter && fx?.chat && (
        // жовтень: негатив і повідомлення в стилі ігрового чату
        <p className="pf-mc-chat" role="status">
          {fx.chat}
        </p>
      )}
      <div className="pf-bar">
      <p className="pf-hint">{t("ui.PixelFestive.hint")}</p>
      <label className="pf-talk" onClick={(ev) => ev.stopPropagation()}>
        <input
          type="checkbox"
          checked={talkSelf}
          onChange={(ev) => {
            setTalkSelf(ev.target.checked);
            writeStore(TALK_KEY, ev.target.checked);
            // зняли галочку посеред розмови — недоказана сама репліка зникає
            if (!ev.target.checked) setBubble((cur) => (cur?.passive ? null : cur));
          }}
        />
        {t("ui.PixelFestive.talkSelf")}
      </label>
      </div>
      <svg
        ref={svgRef}
        className="pf-svg"
        style={sceneFilter ? { filter: sceneFilter } : undefined}
        viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
        preserveAspectRatio="xMidYMax slice"
        shapeRendering="crispEdges"
        onClick={onSceneClick}
      >
        <SceneBackdrop scene={scene} month={month} fx={fx} />
        {castle ? (
          <>
            {/* У замку сніг і дощ ідуть лише за вікнами */}
            <clipPath id="pf-win">
              <path d={WINDOWS_PATH} />
            </clipPath>
            <g clipPath="url(#pf-win)">
              <SceneWeather scene={scene} />
            </g>
            <CastleBackdrop castle={castle} fx={fx} />
          </>
        ) : (
          <SceneWeather scene={scene} />
        )}
        {hasTodayEvent && <Bunting />}

        {/* Свята місяця — на «стрічці часу» праворуч від героїв: зліва 1-ше число, справа останнє */}
        {events.map((e, i) => {
          const isToday = e.dom === dom;
          const isPast = e.dom < dom;
          const name = e.items[0];
          const { w, h } = spriteSize(name);
          const scale = isToday ? 1.5 : 1;
          const cx = lane.from + ((e.dom - 1) / Math.max(1, daysInMonth - 1)) * (lane.to - lane.from);
          const x = Math.round(cx - (w * scale) / 2);
          const y = 58 - h * scale;
          // silentItems: предмети лише прикрашають сцену — без тексту свята на клік
          if (scene.silentItems)
            return (
              <g key={`${e.key}-${i}`} className={`pf-item pf-item-silent${isToday ? " pf-item-today" : ""}${isPast ? " pf-item-past" : ""}`} aria-hidden="true">
                <PixelSprite name={name} x={x} y={y} scale={scale} />
                {isToday &&
                  e.items.slice(1).map((extra, j) => {
                    const s = spriteSize(extra);
                    return <PixelSprite key={extra + j} name={extra} x={x + w * scale + 1 + j * 9} y={58 - s.h} />;
                  })}
              </g>
            );
          return (
            <g
              key={`${e.key}-${i}`}
              role="button"
              tabIndex={0}
              aria-label={`${formatDayMonth(e.day, i18n.language)}: ${festiveLabel(t, e, realToday)}`}
              className={`pf-item${isToday ? " pf-item-today" : ""}${isPast ? " pf-item-past" : ""}`}
              onClick={(ev) => {
                ev.stopPropagation();
                onEvent(e, ev.currentTarget);
              }}
              onKeyDown={keyActivate((el) => onEvent(e, el))}
            >
              <g>
                <rect className="pf-hit" x={x - 2} y={y - 2} width={w * scale + 4} height={h * scale + 4} fill="transparent" />
                <PixelSprite name={name} x={x} y={y} scale={scale} />
                {isToday &&
                  e.items.slice(1).map((extra, j) => {
                    const s = spriteSize(extra);
                    return <PixelSprite key={extra + j} name={extra} x={x + w * scale + 1 + j * 9} y={58 - s.h} />;
                  })}
              </g>
            </g>
          );
        })}

        {particles.map((p) => (
          <g key={p.id} className="pf-particle" aria-hidden="true">
            <PixelSprite name={p.name} x={p.x} y={p.y} />
          </g>
        ))}
      </svg>

      {/* Доміно й Кейт стоять поруч: біля ялинки (святковий період) або біля вазона */}
      <div
        className={`pf-cast${xmas ? " pf-cast-xmas" : ""}${castle ? " pf-cast-castle" : ""}${dance ? " pf-cast-valentine" : ""}${boat ? " pf-cast-boat" : ""}${scene.noShadow ? " pf-cast-noshadow" : ""}`}
        style={sceneFilter ? { filter: sceneFilter } : undefined}
      >
        <div className="pf-cast-row">
          <div className={`pf-domino${bubble?.who === "domino" || bubble?.who === "kate" ? " pf-look-kate" : ""}`} ref={dominoRef} {...characterProps("domino")}>
            <div className="pf-char-body">
              <Layered who="d" layers={lookLayers?.d ?? (noPaper ? DOMINO_XMAS_LAYERS : DOMINO_LAYERS)} w={317} h={276}>
                {xmas && (
                  <>
                    {!castle && (
                      <>
                        <PixelIcon name="ski" height={1} className="pf-held pf-ski pf-ski-back" colors={{ b: "#2f6fc4", B: "#1f4a8a" }} />
                        <PixelIcon name="ski" height={1} className="pf-held pf-ski pf-ski-front" />
                      </>
                    )}
                    {!castle && !lookLayers && <PixelIcon name="bigGift" height={1} className="pf-held pf-gift" />}
                  </>
                )}
              </Layered>
            </div>
          </div>
          {castle ? (
            <div className="pf-table" aria-hidden="true">
              {castle.mystic && (
                <div
                  className={`pf-mystic${fx?.on === "mystic" ? " pf-fx-html" : ""}`}
                  {...(fx?.on === "mystic" && {
                    role: "button",
                    tabIndex: 0,
                    "aria-label": fx.label,
                    onClick: (ev) => {
                      ev.stopPropagation();
                      fx.run();
                    },
                    onKeyDown: (ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        fx.run();
                      }
                    },
                  })}
                >
                  <img src={mysticImg} alt="" width={72} height={48} draggable={false} />
                </div>
              )}
              <PixelIcon name="table" height={1} className="pf-table-svg" colors={{ T: castle.cloth, H: castle.hem }} />
              <div className="pf-table-food">
                {castle.table.map((name, i) => {
                  const { w, h } = spriteSize(name);
                  return (
                    <span key={name + i} className="pf-food" style={{ width: w + "cqh", height: h + "cqh" }}>
                      {/* світло свічки мерехтить, над кутею піднімається пара */}
                      {name === "candle" && <i className="pf-candle-glow" style={{ animationDelay: `${-i * 0.45}s` }} />}
                      <PixelIcon name={name} height={1} />
                      {name === "kutia" && (
                        <span className="pf-steam">
                          <i />
                          <i />
                          <i />
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : boat ? (
            <div className="pf-boat" aria-hidden="true">
              {/* вудки позаду героїв, корпус — попереду (лапи за бортом) */}
              <PixelIcon name="boatRods" height={1} className="pf-boat-svg pf-boat-rods" />
              <PixelIcon name="boatHull" height={1} className="pf-boat-svg pf-boat-hull" />
              <PixelIcon name="boatWater" height={1} className="pf-boat-water" preserveAspectRatio="none" colors={{ L: "#081a31", M: "#3a6aa0" }} />
            </div>
          ) : dance ? (
            <div className="pf-gap" aria-hidden="true" />
          ) : xmas ? (
            <div className="pf-xmas-tree" aria-hidden="true">
              <PixelIcon name="bigTree" height={1} className="pf-tree-svg" />
              <PixelIcon name="gift" height={1} className="pf-under pf-under-1" />
              <PixelIcon name="giftGreen" height={1} className="pf-under pf-under-2" />
              <PixelIcon name="gift" height={1} className="pf-under pf-under-3" colors={{ b: "#8e5cc9", B: "#5e3a8f" }} />
            </div>
          ) : (
            <div className={`pf-plant${kateTalking ? " pf-stopped" : ""}`} aria-hidden="true">
              <img src={plantImg} alt="" width={71} height={75} draggable={false} />
            </div>
          )}
          <div className={`pf-kate${kateTalking ? " pf-stopped" : ""}`} ref={kateRef} {...characterProps("kate")}>
            <div className="pf-char-body">
              <div className={xmas || castle || boat || lookLayers ? "pf-kate-still" : dance ? "pf-kate-still pf-kate-crouch" : "pf-kate-tilt"}>
                <Layered who="k" layers={lookLayers?.k ?? (xmas || castle || dance || boat ? KATE_XMAS_LAYERS : KATE_LAYERS)} w={253} h={223}>
                  {valentine ? (
                    <PixelIcon name="valentine" height={1} className="pf-held pf-valentine" />
                  ) : xmas ? (
                    <span className="pf-vertep" aria-hidden="true">
                      <span className="pf-pole" />
                      <PixelIcon name="starRibbons" height={1} className="pf-held pf-ribbons" />
                      <span className="pf-star-spin">
                        <PixelIcon name="vertepStar" height={1} className="pf-star-svg" />
                      </span>
                    </span>
                  ) : castle || dance || boat || lookLayers ? null : (
                    // краплі з лійки — лише коли лійка в руках (у танці лійки немає)
                    <span className="pf-water" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                  )}
                </Layered>
              </div>
              {castle && <PixelIcon name="cushion" height={1} className="pf-cushion" colors={{ H: castle.cushion, F: darken(castle.cushion) }} />}
            </div>
          </div>
        </div>
      </div>

      {bubble && <SpeechBubble key={bubble.id} bubble={bubble} onDone={onBubbleDone} closeLabel={t("common.close")} />}
    </section>
  );
};

export default PixelFestiveFooter;
