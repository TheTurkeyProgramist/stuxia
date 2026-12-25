import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { festiveText } from "../../utils/festiveCalendar.js";
import { useHolidayPrefs } from "../../utils/holidayPrefs.js";
import { isSouthern, logoLook } from "../../utils/logoLook.js";
import LogoGarland from "./LogoGarland.jsx";
import { PixelSprite } from "./PixelSprite.jsx";
import { spriteSize } from "./pixelSprites.js";
import { useToday } from "./useToday.js";
import "./PixelFestive.css";

// Малюємо в координатах малюнка лого заввишки 80; на екрані лого вдвічі менше, тож 2 — рівно піксель
const PX = 2;
const LETTER_TOP = 17;
const SPOTS = [0.17, 0.45, 0.91]; // де на літерах є місце: частки ширини лого
const SEASON_ITEMS = { spring: ["pButterfly", "pButterfly"], autumn: ["leaf", "leaf", "leaf"] };
const FALLING = { winter: "pSnow", spring: "pPetal", autumn: "pLeaf" };

// Вид події Місяця → ключ пояснення
const MOON_TEXT = { new: "new", full: "full", super: "super", solar: "solar", lunar: "lunar", lunarPart: "lunar", lunarPale: "lunar" };

/** Яке сьогодні лого (див. logoLook.js) і чому: why — рядки пояснення для підказки. */
export const useLogoLook = () => {
  const { t } = useTranslation();
  const today = useToday();
  const { isShown } = useHolidayPrefs();
  const look = useMemo(
    () => logoLook(today, { isShown, southern: isSouthern(Intl.DateTimeFormat().resolvedOptions().timeZone) }),
    [today, isShown],
  );
  const say = (key, params) => t(`ui.logoLook.${key}`, params);
  const why = [
    look.event && `${t("ui.PixelFestive.today")}: ${festiveText(t, look.event)}`,
    look.moon && say(MOON_TEXT[look.moon], { tab: t("astro.calendarTab") }),
    // Улітку прикраса — сонце за літерами, а в день події Місяця його місце займає Місяць
    look.garland ? say("garland") : !look.event && !(look.moon && look.season === "summer") && say(look.season),
  ].filter(Boolean);
  return { look, why };
};

// Предмети стоять на верхівках літер
const Items = ({ names, width }) =>
  SPOTS.slice(0, Math.max(names.length, 2)).map((spot, i) => {
    const name = names[i % names.length];
    const { w, h } = spriteSize(name);
    return <PixelSprite key={spot} name={name} scale={PX} x={Math.round(width * spot - (w * PX) / 2)} y={LETTER_TOP - h * PX} />;
  });

const STARS = [[0.06, 6], [0.27, 4], [0.4, 9], [0.63, 3], [0.8, 8], [0.97, 5]];

// Небо за літерами: Місяць у дні його подій, улітку — сонце
const Sky = ({ moon, season, width }) => {
  const x = width * 0.58;
  if (!moon) {
    return season === "summer" ? (
      <g>
        <circle cx={x} cy="24" r="25" fill="#ffcf4d" opacity="0.3" />
        <circle cx={x} cy="24" r="19" fill="#ffc83d" />
        <circle cx={x - 4} cy="20" r="11" fill="#ffe28a" opacity="0.8" />
      </g>
    ) : null;
  }
  const stars = STARS.map(([sx, y]) => <circle key={sx} cx={width * sx} cy={y} r="1.5" fill="#e8f0ff" stroke="#4a5a80" strokeWidth="0.5" />);
  if (moon === "new") {
    return (
      <g>
        {stars}
        <circle cx={x} cy="22" r="19" fill="#1d2333" stroke="#9fb0d8" strokeWidth="1.2" />
      </g>
    );
  }
  if (moon === "solar") {
    return (
      <g>
        <circle cx={x} cy="22" r="28" fill="#ffb52e" opacity="0.3" />
        <circle cx={x} cy="22" r="23" fill="#ffd97a" />
        <circle cx={x} cy="22" r="20" fill="#14161f" />
      </g>
    );
  }
  const r = moon === "super" ? 26 : 20;
  const [disc, spot, glow] = moon === "lunar" ? ["#c4633a", "#8f3f22", "#ff9a66"] : ["#f6f0d8", "#d9cfae", "#cfe0ff"];
  return (
    <g>
      {stars}
      <circle cx={x} cy="22" r={r + 7} fill={glow} opacity="0.28" />
      <circle cx={x} cy="22" r={r} fill={disc} stroke={spot} strokeWidth="1" />
      {[[-0.35, -0.3, 0.2], [0.3, -0.45, 0.13], [0.35, 0.15, 0.22], [-0.2, 0.35, 0.14]].map(([dx, dy, k]) => (
        <circle key={dx} cx={x + dx * r} cy={22 + dy * r} r={k * r} fill={spot} opacity="0.7" />
      ))}
      {moon === "lunarPart" && <path d={`M${x} ${22 - r}A${r} ${r} 0 0 1 ${x} ${22 + r}A${r * 1.3} ${r * 1.3} 0 0 0 ${x} ${22 - r}Z`} fill="#6e2f1b" opacity="0.85" />}
    </g>
  );
};

// Сніг лежить там, де в літер є верхній край: силует мінус він сам, опущений на depth
const SnowFilter = ({ id, depth }) => (
  <filter id={id} className="pf-logo-snow" x="-2%" y="-6%" width="104%" height="112%">
    <feMorphology in="SourceAlpha" operator="erode" radius="0.5" result="body" />
    <feOffset in="body" dy={depth} result="low" />
    <feComposite in="body" in2="low" operator="out" result="edge" />
    <feMorphology in="edge" operator="dilate" radius="0.25" result="cap" />
    <feFlood floodColor="#f3f9ff" />
    <feComposite in2="cap" operator="in" result="snow" />
    <feMerge>
      <feMergeNode in="SourceGraphic" />
      <feMergeNode in="snow" />
    </feMerge>
  </filter>
);

/**
 * Лого, що змінюється: за літерами небо, на літерах — сніг, гірлянда чи предмети свята.
 * children — сам малюнок лого, width — його ширина при висоті 80.
 */
const LogoFestiveDecor = ({ look, width, children }) => {
  const { season, garland, event, moon } = look;
  const items = event ? event.items : SEASON_ITEMS[season];
  const falling = FALLING[season];
  const box = { className: "pf-logo-layer", viewBox: `0 0 ${width} 80`, "aria-hidden": "true", focusable: "false" };
  return (
    <span className="pf-logo" data-season={season} data-moon={moon || undefined} data-garland={garland ? "" : undefined}>
      <svg {...box}>
        <SnowFilter id="pf-logo-snow" depth={1.3} />
        <SnowFilter id="pf-logo-snow-thin" depth={0.65} />
        <Sky moon={moon} season={season} width={width} />
      </svg>
      {children}
      <svg {...box}>
        {garland ? <LogoGarland width={width} /> : items && <Items names={items} width={width} />}
      </svg>
      {falling &&
        [0, 1, 2].map((i) => {
          const { w, h } = spriteSize(falling);
          return (
            <svg key={i} className="pf-logo-fall" data-n={i} viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
              <PixelSprite name={falling} />
            </svg>
          );
        })}
    </span>
  );
};

export default LogoFestiveDecor;
