import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FiChevronLeft, FiChevronRight, FiRotateCcw } from "react-icons/fi";
import { festiveEventsInMonth, festiveTextKey, isChristmasSeason } from "../../utils/festiveCalendar.js";
import { GROUND, MONTH_SCENES, SCENE_H, SCENE_W, hillPath, hillTop } from "./monthScenes.js";
import { PixelIcon, PixelSprite } from "./PixelSprite.jsx";
import { spriteSize } from "./pixelSprites.js";
import { formatDayMonth, useToday } from "./useToday.js";
import dominoBase from "../../media/characters/festive-domino-base.webp";
import dominoBaseXmas from "../../media/characters/festive-domino-base-xmas.webp";
import dominoFan from "../../media/characters/festive-domino-fan.webp";
import dominoPaper from "../../media/characters/festive-domino-paper.webp";
import dominoLegA from "../../media/characters/festive-domino-leg-a.webp";
import dominoLegB from "../../media/characters/festive-domino-leg-b.webp";
import dominoBlink from "../../media/characters/festive-domino-blink.webp";
import dominoLook from "../../media/characters/festive-domino-look.webp";
import dominoBeard from "../../media/characters/festive-domino-beard.webp";
import kateBase from "../../media/characters/festive-kate-base.webp";
import kateBaseNoCan from "../../media/characters/festive-kate-base-nocan.webp";
import kateTail from "../../media/characters/festive-kate-tail.webp";
import kateBlink from "../../media/characters/festive-kate-blink.webp";
import kateShadow from "../../media/characters/festive-kate-shadow.webp";
import plantImg from "../../media/characters/festive-plant.webp";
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
const DOMINO_LAYERS = [
  ["leg-a", dominoLegA],
  ["leg-b", dominoLegB],
  ["base", dominoBase],
  ["fan", dominoFan],
  ["paper", dominoPaper],
  ["look", dominoLook], // зіниці праворуч — дивиться на Кейт (половину часу)
  ["blink", dominoBlink],
];
// Святкові: без газети (тулуб домальовано під подарунок) і без лійки
// Борода дорослого індика — лише без газети (з газетою її не видно й не треба); гойдається
const DOMINO_XMAS_LAYERS = DOMINO_LAYERS.filter(([part]) => part !== "paper").flatMap(([part, src]) =>
  part === "fan" ? [[part, src], ["beard", dominoBeard]] : [[part, part === "base" ? dominoBaseXmas : src]],
);
const KATE_LAYERS = [
  ["shadow", kateShadow], // тінь на підлозі, як у Доміно
  ["tail", kateTail],
  ["base", kateBase],
  ["blink", kateBlink],
];

const KATE_XMAS_LAYERS = KATE_LAYERS.map(([part, src]) => [part, part === "base" ? kateBaseNoCan : src]);

/** Темніший відтінок кольору (#rrggbb) — тінь на подушці. */
const darken = (hex, k = 0.72) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");

/** Персонаж із шарів: who — "d" | "k" (префікс класів pf-d-*, pf-k-*); children — те, що він тримає. */
const Layered = ({ who, layers, w, h, children }) => (
  <div className="pf-layers" style={{ aspectRatio: w + " / " + h }}>
    {layers.map(([part, src]) => (
      <img key={part} className={"pf-l pf-" + who + "-" + part} src={src} alt="" width={w} height={h} draggable={false} />
    ))}
    {children}
  </div>
);

// Фрази залежать від ситуації: газета чи подарунок, замок, сніговик, церква, місяць.
// click — що кажуть, коли їх клікнули; passive — що кажуть самі, час від часу (без кліку).
// Діалоги: після цієї репліки відповідає інший герой
const REPLIES = { janDomino1: ["kate", "janKate1"], janDomino2: ["kate", "janKate2"] };

const linesFor = (who, { xmas, month, scene }) => {
  if (month === 0) {
    // Січень у замку: Новий рік, кутя, «Реальна містика»
    return who === "domino"
      ? { click: ["domino2", "janDomino1", "janDomino2"], passive: ["janDomino1", "janDomino2"] }
      : { click: ["kate2", "janKateMystic"], passive: ["janKateMystic", "kate2"] };
  }
  const props = scene.castle ? scene.castle.props : scene.props;
  const hasSnowman = props.some(([name]) => name === "snowman");
  if (who === "domino") {
    const december = [
      ...(xmas && month === 11 ? ["domino3"] : []), // Різдво за новим стилем цього місяця, за старим — наступного
      ...(month === 11 ? ["domino4"] : []), // Миколай — лише в грудні
      ...(month === 11 ? ["domino5"] : []), // найдовша ніч року / полярний день чи ніч
    ];
    return {
      click: ["domino2", "domino1", ...december], // «Не смикай мене за пір'я» — лише у відповідь на клік
      passive: ["domino1", ...december],
    };
  }
  const situational = [
    ...(xmas ? [] : ["kate1"]), // газета в Доміно лише поза різдвяним сезоном
    ...(hasSnowman ? ["kate3"] : []),
    ...(scene.church != null && !scene.castle ? ["kate4"] : []),
  ];
  return { click: ["kate2", ...situational], passive: [...situational, "kate2"] };
};

/** Позиція підказки над елементом el усередині секції root: { left, bottom, arrow } у px. */
const anchorFor = (el, root) => {
  const r = el.getBoundingClientRect();
  const box = root.getBoundingClientRect();
  const cx = r.left + r.width / 2 - box.left;
  const width = Math.min(320, box.width - 16);
  const left = Math.max(8, Math.min(cx - width / 2, box.width - width - 8));
  return { left, width, bottom: box.bottom - r.top + 8, arrow: Math.max(14, Math.min(cx - left, width - 14)) };
};

/** Тло місяця: небо, світило, хмари, зорі, пагорби, земля, дерева, предмети. Перемальовується лише раз на місяць. */
export const SceneBackdrop = memo(function SceneBackdrop({ scene, month }) {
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
      {scene.body === "sun" && (
        <g className="pf-sun">
          <PixelSprite name="bigSun" x={250} y={scene.bodyLow ? 22 : 11} colors={scene.bodyColors} />
        </g>
      )}
      {scene.body === "moon" && <PixelSprite name="bigMoon" x={252} y={13} colors={{ y: "#fff3b0" }} />}
      {scene.clouds.map(([x, y, colors], i) => (
        <g key={`c${i}`} className="pf-cloud" style={{ animationDuration: `${60 + i * 17}s`, animationDelay: `${-i * 13}s` }}>
          <PixelSprite name="cloud" x={x} y={y} colors={colors} />
        </g>
      ))}
      <path d={hillPath(40, 4, month * 37)} fill={scene.hillFar} />
      {scene.church != null && (
        <g opacity={0.9}>
          <PixelSprite name="church" x={scene.church} y={hillTop(scene.church + 12, 40, 4, month * 37) - 12 + 1} scale={0.6} />
        </g>
      )}
      <path d={hillPath(47, 3, month * 11 + 90)} fill={scene.hill} />
      <rect x={0} y={GROUND} width={SCENE_W} height={SCENE_H - GROUND} fill={scene.ground} />
      <rect x={0} y={GROUND} width={SCENE_W} height={1} fill={scene.groundTop} />
      {scene.trees.map(([name, x, colors], i) => {
        const { h } = spriteSize(name);
        return (
          <g key={`t${i}`}>
            <PixelSprite name={name} x={x} y={GROUND + 1 - h} colors={colors} />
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
export const CastleBackdrop = memo(function CastleBackdrop({ castle }) {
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
          <PixelSprite name={name} x={PAINTING_XS[i]} y={19} />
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
          <circle className="pf-torch-glow" cx={x + 2} cy={22} r={9} fill="#ffcf6b" opacity={0.12} style={{ animationDelay: `${-i * 0.6}s` }} />
          <rect x={x + 1} y={25} width={2} height={5} fill="#3f2a1b" />
          <rect x={x} y={24} width={4} height={1} fill="#5c3d27" />
          <g className="pf-flame" style={{ animationDelay: `${-i * 0.37}s` }}>
            <rect x={x} y={21} width={4} height={3} fill="#f08a24" />
            <rect x={x + 1} y={19} width={2} height={3} fill="#f7d046" />
            <rect x={x + 1.5} y={18} width={1} height={1} fill="#fff3b0" />
          </g>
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
      {castle.props.map(([name, x], i) => {
        const { h } = spriteSize(name);
        return <PixelSprite key={`cp${i}`} name={name} x={x} y={59 - h} />;
      })}
    </g>
  );
});

const reduceMotion = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Репліка: виростає, текст друкується по букві, після кінця — зменшується й зникає (onDone). */
const SpeechBubble = ({ bubble, onDone }) => {
  const chars = useMemo(() => Array.from(bubble.text), [bubble.text]);
  const [shown, setShown] = useState(() => (reduceMotion() ? chars.length : 0));
  const [closing, setClosing] = useState(false);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });
  useEffect(() => {
    let id;
    if (closing) id = setTimeout(() => doneRef.current(bubble), 240);
    // друк: 260 мс на появу + не довше ~2,7 с на весь текст (коротка фраза — по 34 мс на букву)
    else if (shown < chars.length) id = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 260 : Math.min(34, 2700 / chars.length));
    // висить довго: щонайменше 6 с, довга фраза — ~90 мс на букву
    else id = setTimeout(() => setClosing(true), Math.max(6000, chars.length * 90));
    return () => clearTimeout(id);
  }, [shown, closing, chars.length, bubble]);
  return (
    <div
      className={`pf-pop pf-bubble${closing ? " pf-bubble-out" : " pf-bubble-in"}`}
      role={bubble.passive ? undefined : "status"}
      onClick={() => setClosing(true)}
      style={{
        left: bubble.anchor.left,
        bottom: bubble.anchor.bottom,
        width: bubble.anchor.width,
        "--arrow": `${bubble.anchor.arrow}px`,
      }}
    >
      <b>{bubble.title}</b>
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
  // Перемикач місяців (лише в режимі розробки): переглянути сцену будь-якого місяця
  const [monthView, setMonthView] = useState(null);
  const today = monthView == null ? realToday : new Date(realToday.getFullYear(), monthView, 15);
  const month = today.getMonth();
  const year = today.getFullYear();
  const dom = monthView == null ? today.getDate() : 0; // в іншому місяці «сьогодні» не підсвічуємо
  const xmas = isChristmasSeason(today);
  const scene = MONTH_SCENES[month];
  const castle = scene.castle;
  const noItems = !!castle?.noItems;
  const events = useMemo(() => (noItems ? [] : festiveEventsInMonth(year, month)), [year, month, noItems]);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const hasTodayEvent = events.some((e) => e.dom === dom);

  const [bubble, setBubble] = useState(null); // { who, title, text }
  const [particles, setParticles] = useState([]);
  const [paused, setPaused] = useState(true);
  // Видима частина «стрічки свят» у координатах сцени: від правого краю Доміно й Кейт до правого краю екрана
  const [lane, setLane] = useState({ from: 14, to: SCENE_W - 14 });
  const lineIndex = useRef({ domino: 0, kate: 0 });
  const passiveIndex = useRef({ domino: 0, kate: 0, turn: 0 });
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
    const lines = linesFor(who, { xmas, month, scene }).click;
    const i = lineIndex.current[who] % lines.length;
    lineIndex.current[who] += 1;
    setBubble(speech(who, lines[i], { el }));
  };

  // Час від часу Доміно або Кейт самі кажуть щось до ситуації (коли сцена на екрані й ніхто не говорить)
  useEffect(() => {
    if (paused || bubble) return undefined;
    const id = setTimeout(() => {
      const state = passiveIndex.current;
      const who = state.turn % 2 === 0 ? "domino" : "kate";
      state.turn += 1;
      const lines = linesFor(who, { xmas, month, scene }).passive;
      if (!lines.length) return;
      const key = lines[state[who] % lines.length];
      state[who] += 1;
      setBubble(speech(who, key, { passive: true }));
    }, 25000);
    return () => clearTimeout(id);
  }, [paused, bubble, xmas, month, scene, t]);

  const onEvent = (e, el) => {
    bubbleId.current += 1;
    setBubble({
      id: bubbleId.current,
      who: e.key,
      title: e.dom === dom ? t("ui.PixelFestive.today") : formatDayMonth(e.day, i18n.language),
      text: t(festiveTextKey(e)),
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
      <p className="pf-hint">{t("ui.PixelFestive.hint")}</p>
      {import.meta.env.DEV && (
        <div className="pf-month-switch" onClick={(ev) => ev.stopPropagation()}>
          <button type="button" aria-label="-1" onClick={() => setMonthView((month + 11) % 12)}>
            <FiChevronLeft />
          </button>
          <span>{new Intl.DateTimeFormat(i18n.language, { month: "long" }).format(today)}</span>
          <button type="button" aria-label="+1" onClick={() => setMonthView((month + 1) % 12)}>
            <FiChevronRight />
          </button>
          {monthView != null && (
            <button type="button" aria-label="reset" onClick={() => setMonthView(null)}>
              <FiRotateCcw />
            </button>
          )}
        </div>
      )}
      <svg
        ref={svgRef}
        className="pf-svg"
        viewBox={`0 0 ${SCENE_W} ${SCENE_H}`}
        preserveAspectRatio="xMidYMax slice"
        shapeRendering="crispEdges"
        onClick={onSceneClick}
      >
        <SceneBackdrop scene={scene} month={month} />
        {castle ? (
          <>
            {/* У замку сніг і дощ ідуть лише за вікнами */}
            <clipPath id="pf-win">
              <path d={WINDOWS_PATH} />
            </clipPath>
            <g clipPath="url(#pf-win)">
              <SceneWeather scene={scene} />
            </g>
            <CastleBackdrop castle={castle} />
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
          return (
            <g
              key={`${e.key}-${i}`}
              role="button"
              tabIndex={0}
              aria-label={`${formatDayMonth(e.day, i18n.language)}: ${t(festiveTextKey(e))}`}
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
      <div className={`pf-cast${xmas ? " pf-cast-xmas" : ""}${castle ? " pf-cast-castle" : ""}`}>
        <div className="pf-cast-row">
          <div className={`pf-domino${bubble?.who === "domino" || bubble?.who === "kate" ? " pf-look-kate" : ""}`} ref={dominoRef} {...characterProps("domino")}>
            <div className="pf-char-body">
              <Layered who="d" layers={xmas ? DOMINO_XMAS_LAYERS : DOMINO_LAYERS} w={317} h={276}>
                {xmas && (
                  <>
                    {!castle && (
                      <>
                        <PixelIcon name="ski" height={1} className="pf-held pf-ski pf-ski-back" colors={{ b: "#2f6fc4", B: "#1f4a8a" }} />
                        <PixelIcon name="ski" height={1} className="pf-held pf-ski pf-ski-front" />
                      </>
                    )}
                    {!castle && <PixelIcon name="bigGift" height={1} className="pf-held pf-gift" />}
                  </>
                )}
              </Layered>
            </div>
          </div>
          {castle ? (
            <div className="pf-table" aria-hidden="true">
              {castle.mystic && (
                <div className="pf-mystic">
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
              <div className={xmas || castle ? "pf-kate-still" : "pf-kate-tilt"}>
                <Layered who="k" layers={xmas || castle ? KATE_XMAS_LAYERS : KATE_LAYERS} w={253} h={223}>
                  {xmas ? (
                    <span className="pf-vertep" aria-hidden="true">
                      <span className="pf-pole" />
                      <PixelIcon name="starRibbons" height={1} className="pf-held pf-ribbons" />
                      <span className="pf-star-spin">
                        <PixelIcon name="vertepStar" height={1} className="pf-star-svg" />
                      </span>
                    </span>
                  ) : castle ? null : (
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

      {bubble && <SpeechBubble key={bubble.id} bubble={bubble} onDone={onBubbleDone} />}
    </section>
  );
};

export default PixelFestiveFooter;
