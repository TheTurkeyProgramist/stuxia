// «Які свята показувати»: традиція (релігія) і вид дня (державні, сімейні, природа…), а всередині — окремі свята.
// На весь екран: угорі найближче свято й пости, що тривають, далі групи; список групи відкривається під її рядом.
// Вибір діє одразу: у прогнозі на місяць, біля лого й у піксельній сцені внизу (utils/holidayPrefs.js).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { useTranslation } from "react-i18next";
import {
  FaAppleWhole, FaBookOpen, FaBroom, FaCakeCandles, FaCalendarDays, FaChurch, FaCross, FaDove, FaDragon, FaDroplet, FaEgg,
  FaEyeSlash, FaFeatherPointed, FaFilm, FaGift, FaHeart, FaLandmark, FaLanguage, FaLeaf, FaMoon, FaSeedling, FaStar,
  FaStarAndCrescent, FaStarOfDavid, FaSun, FaTree, FaTv, FaWheatAwn,
} from "react-icons/fa6";
import { GiCandleLight, GiFeather, GiFlowers, GiLaurelCrown, GiMustache, GiOldLantern, GiRingedPlanet, GiSunflower } from "react-icons/gi";
import { PiBalloonFill } from "react-icons/pi";
import { MdCelebration, MdCheck } from "react-icons/md";
import {
  fastsOn,
  fastText,
  festiveLabel,
  FESTIVE_DAYS,
  FESTIVE_GROUPS,
  upcomingFasts,
  upcomingFestive,
} from "../../utils/festiveCalendar.js";
import {
  activePreset,
  FAITH_GROUPS,
  FASTS_GROUP,
  HOLIDAY_PRESETS,
  isFastShown,
  isHolidayShown,
  OTHER_GROUPS,
  resetHidden,
  saveHidden,
  useHolidayPrefs,
} from "../../utils/holidayPrefs.js";
import { fastColor } from "../../utils/chartFasts.js";
import { makeAstroFormats } from "../../utils/astroFormats.js";
import { useToday } from "../PixelFestive/useToday.js";
import { FoldArrow } from "../Weather/SmoothFold.jsx";
import { SheetBackdrop, SheetHeader, sheetPanelAnim, useSheetClose } from "./sheetModal.jsx";

const LOOK = {
  christianNew: { Icon: FaChurch, color: "#f2b354", dark: "#8a5a00" },
  christianOld: { Icon: FaCross, color: "#d9a066", dark: "#7a4a17" },
  christianWest: { Icon: FaDove, color: "#8ec5ff", dark: "#1d5fa8" },
  islam: { Icon: FaStarAndCrescent, color: "#5fd39a", dark: "#0f7a47" },
  judaism: { Icon: FaStarOfDavid, color: "#8aa8ff", dark: "#2f4fc0" },
  fasts: { Icon: FaSeedling, color: "#9bd77a", dark: "#3f7a1c" },
  state: { Icon: FaLandmark, color: "#ffd84d", dark: "#7d6200" },
  family: { Icon: FaGift, color: "#ff9ecb", dark: "#a72c6b" },
  nature: { Icon: FaMoon, color: "#c3b1ff", dark: "#5f3fc4" },
  stuxia: { Icon: GiFeather, color: "#4fd6e8", dark: "#04758a" },
};

// Іконка свята — за його головним предметом (items у festiveCalendar.js)
const ITEM_ICONS = {
  apple: FaAppleWhole, balloon: PiBalloonFill, book: FaBookOpen, broom: FaBroom, cake: FaCakeCandles, candle: GiCandleLight,
  dragon: FaDragon, drop: FaDroplet, egg: FaEgg, film: FaFilm, flower: GiFlowers, gift: FaGift, heart: FaHeart,
  lantern: GiOldLantern, leaf: FaLeaf, moon: FaMoon, mustache: GiMustache, planet: GiRingedPlanet, quill: FaFeatherPointed,
  sprig: FaSeedling, star: FaStar, sun: FaSun, sunflower: GiSunflower, tree: FaTree, tulip: GiFlowers, tv: FaTv,
  wheat: FaWheatAwn, wreath: GiLaurelCrown,
};
const ItemIcon = ({ event }) => {
  const Icon = ITEM_ICONS[event.items[0]] || FaCalendarDays;
  return <Icon aria-hidden="true" />;
};

const PRESET_LOOK = {
  all: { Icon: FaCalendarDays },
  noFaith: { Icon: FaChurch, off: true },
  noState: { Icon: FaLandmark, off: true },
  none: { Icon: FaEyeSlash },
};

const Panel = styled.div`
  position: fixed;
  inset: 0;
  z-index: 99999;
  display: flex;
  flex-direction: column;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  --sheet-accent: ${(p) => (p.$light ? "#8a5a2b" : "#ffb36c")};
  --line: ${(p) => (p.$light ? "rgba(63, 42, 27, 0.18)" : "rgba(255, 255, 255, 0.12)")};
  --card: ${(p) => (p.$light ? "#fff" : "#1d1b1c")};
  --soft: ${(p) => (p.$light ? "#5b5047" : "#c9c1ba")};
  color: ${(p) => (p.$light ? "#1f1a17" : "#fff")};
  background: ${(p) =>
    p.$light ? "linear-gradient(180deg, #fbf6ef, #f3ebe0)" : "linear-gradient(180deg, #151314, #1d1714)"};
  outline: none;
  ${sheetPanelAnim}
`;

const Body = styled.div`
  width: 100%;
  max-width: 1720px;
  margin: 0 auto;
  padding: clamp(10px, 1.4vw, 22px) clamp(10px, 2vw, 32px) calc(24px + env(safe-area-inset-bottom, 0px));
  box-sizing: border-box;
`;

// Найближче свято й пости, що тривають: плитки ділять увесь ряд порівну
const Hero = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 10px;
`;

const HeroTile = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
  padding: 12px 16px;
  color: #fff6e6;
  background: linear-gradient(120deg, #5c3d27, #3f2a1b);
  border-radius: 14px;

  > svg {
    flex: none;
    font-size: 30px;
    color: ${(p) => p.$color};
  }
  .txt {
    flex: 1;
    min-width: 0;
  }
  small {
    display: block;
    font-size: 13px;
    line-height: 1.3;
    color: #f3d3a8;
  }
  b {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
    font-size: 16px;
    line-height: 1.3;
  }
  .bar {
    height: 5px;
    margin-top: 6px;
    overflow: hidden;
    background: rgba(255, 255, 255, 0.18);
    border-radius: 9px;
  }
  .bar i {
    display: block;
    height: 100%;
    background: ${(p) => p.$color};
    border-radius: 9px;
  }

  @media (max-width: 619px) {
    gap: 12px;
    padding: 10px 14px;
    > svg {
      font-size: 24px;
    }
  }
`;

// Одна смуга кнопок, як перемикач «Графіки / Таблиця / Блоки»: іконка над підписом, без порожніх проміжків
const Presets = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 1px;
  margin-top: 10px;
  overflow: hidden;
  background: var(--line);
  border: 1px solid var(--line);
  border-radius: 14px;

  button {
    flex: 1 1 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    min-width: 0;
    min-height: 62px;
    padding: 8px 6px;
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.2;
    text-align: center;
    overflow-wrap: anywhere;
    color: inherit;
    background: var(--card);
    border: none;
    cursor: pointer;
  }
  .ico {
    position: relative;
    display: grid;
    font-size: 20px;
    color: var(--sheet-accent);
  }
  /* «Без …» — та сама іконка, перекреслена */
  .ico.off::after {
    content: "";
    position: absolute;
    top: 50%;
    left: -4px;
    right: -4px;
    height: 2px;
    background: currentColor;
    box-shadow: 0 2px 0 var(--card);
    transform: rotate(-45deg);
  }
  button:hover {
    background: color-mix(in srgb, var(--sheet-accent) 12%, var(--card));
  }
  button[aria-pressed="true"] {
    color: #fff6e6;
    background: linear-gradient(180deg, #6b482f, #3f2a1b);
  }
  button[aria-pressed="true"] .ico {
    color: var(--brand-amber);
  }
  button:focus-visible {
    outline: 2px solid var(--sheet-accent);
    outline-offset: -3px;
  }
  /* Телефон: 3 + 2, обидва ряди на всю ширину */
  @media (max-width: 619px) {
    button {
      flex-basis: 30%;
      font-size: 13px;
    }
  }
`;

const SectionTitle = styled.h3`
  margin: 20px 2px 10px;
  font-size: 16px;
  font-weight: 700;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(${(p) => p.$cols}, minmax(0, 1fr));
  gap: 10px;
`;

// div, а не section: App.css відкладає малювання секцій поза екраном, і картки відкривались порожніми
const Card = styled.div`
  --tone: ${(p) => (p.$light ? p.$look.dark : p.$look.color)};
  display: flex;
  flex-direction: column;
  overflow: hidden;
  scroll-margin: 60px 0 12px;
  background: var(--card);
  border: 1px solid ${(p) => (p.$open ? "var(--tone)" : p.$on ? "color-mix(in srgb, var(--tone) 55%, transparent)" : "var(--line)")};
  border-radius: 14px;
  transition: border-color 0.2s ease;

  .icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    font-size: 19px;
    color: ${(p) => (p.$on ? "var(--tone)" : "var(--soft)")};
    background: color-mix(in srgb, ${(p) => (p.$on ? "var(--tone)" : "var(--soft)")} 15%, transparent);
    border-radius: 11px;
    transition: color 0.2s ease, background 0.2s ease;
  }
`;

// Уся шапка групи — перемикач
const GroupSwitch = styled.button`
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
  width: 100%;
  padding: 12px;
  font: inherit;
  text-align: start;
  color: inherit;
  background: none;
  border: none;
  cursor: pointer;

  .name {
    flex: 1;
    min-width: 0;
    font-size: 15px;
    font-weight: 700;
    line-height: 1.25;
  }
  .name small {
    display: block;
    margin-top: 2px;
    font-size: 12px;
    font-weight: 400;
    line-height: 1.3;
    color: var(--sheet-accent);
  }
  &:focus-visible {
    outline: 2px solid var(--tone);
    outline-offset: -3px;
    border-radius: 14px;
  }
`;

const Track = styled.span`
  position: relative;
  flex: none;
  width: 42px;
  height: 24px;
  background: ${(p) => (p.$on ? "var(--tone)" : "color-mix(in srgb, var(--soft) 40%, transparent)")};
  border-radius: 999px;
  transition: background 0.2s ease;

  &::after {
    content: "";
    position: absolute;
    top: 3px;
    inset-inline-start: ${(p) => (p.$on ? "21px" : "3px")};
    width: 18px;
    height: 18px;
    background: #fff;
    border-radius: 50%;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
    transition: inset-inline-start 0.2s ease;
  }
`;

const FoldButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  min-height: 42px;
  margin-top: auto; /* у ряду карток різної висоти — завжди внизу */
  padding: 6px 14px;
  font: inherit;
  font-size: 13px;
  color: var(--soft);
  background: none;
  border: none;
  border-top: 1px solid var(--line);
  cursor: pointer;

  &:hover {
    color: inherit;
  }
  &:focus-visible {
    outline: 2px solid var(--tone);
    outline-offset: -3px;
  }
`;

// Список відкритої групи — на всю ширину під рядом карток, у кілька колонок
const DaysPanel = styled.div`
  --tone: ${(p) => (p.$light ? p.$look.dark : p.$look.color)};
  grid-column: 1 / -1;
  overflow: hidden;
  background: color-mix(in srgb, var(--tone) 6%, var(--card));
  border: 1px solid color-mix(in srgb, var(--tone) 55%, transparent);
  border-radius: 14px;
`;

const Days = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr));
  margin: 0;
  padding: 8px;
  list-style: none;

  button {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 44px;
    padding: 6px 8px;
    font: inherit;
    text-align: start;
    color: inherit;
    background: none;
    border: none;
    border-radius: 9px;
    cursor: pointer;
  }
  button:hover:not(:disabled) {
    background: color-mix(in srgb, var(--tone) 12%, transparent);
  }
  button:focus-visible {
    outline: 2px solid var(--tone);
    outline-offset: -2px;
  }
  button:disabled {
    cursor: default;
  }
  button[aria-checked="false"] .what {
    opacity: 0.6;
  }
  .art {
    flex: none;
    display: grid;
    place-items: center;
    width: 26px;
    font-size: 20px;
    color: var(--tone);
  }
  button[aria-checked="false"] .art {
    color: var(--soft);
  }
  .what {
    flex: 1;
    min-width: 0;
    font-size: 13px;
    line-height: 1.3;
  }
  .what small {
    display: block;
    font-size: 12px;
    color: var(--soft);
  }
  .box {
    flex: none;
    display: grid;
    place-items: center;
    width: 20px;
    height: 20px;
    font-size: 15px;
    color: transparent;
    border: 2px solid var(--soft);
    border-radius: 6px;
  }
  button[aria-checked="true"] .box {
    color: ${(p) => (p.$light ? "#fff" : "#1b1b1f")};
    background: var(--tone);
    border-color: var(--tone);
  }
`;

const Note = styled.p`
  margin: ${(p) => (p.$top ? "12px" : "18px")} 2px 0;
  font-size: 13px;
  line-height: 1.45;
  color: var(--soft);
`;

const FAITH_IDS = [...FAITH_GROUPS, FASTS_GROUP];

const toggled = (set, value) => {
  const next = new Set(set);
  if (!next.delete(value)) next.add(value);
  return next;
};

const GroupCard = ({ id, light, open, onToggle, hidden, days, isChecked, t }) => {
  const isFasts = id === FASTS_GROUP;
  const on = !hidden.groups.has(id);
  const look = LOOK[id];
  // Групу вимкнено, але частина свят (Різдво 25 грудня…) є і в іншій увімкненій — пояснюємо, чому їх видно
  const still = on || isFasts ? [] : days.filter((e) => isHolidayShown(e, hidden));
  const stillIn = FESTIVE_GROUPS.filter((g) => !hidden.groups.has(g.id) && still.some((e) => e.groups.includes(g.id)));

  let note = isFasts ? t("ui.HolidayPicker.fastNote") : "";
  if (still.length)
    note = t("ui.HolidayPicker.still", {
      n: still.length,
      group: stillIn.map((g) => t(`ui.HolidayPicker.${g.id}`)).join(" · "),
    });

  return (
    <Card $light={light} $look={look} $on={on} $open={open} data-group={id}>
      <GroupSwitch
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => saveHidden({ ...hidden, groups: toggled(hidden.groups, id) })}
      >
        <span className="icon" aria-hidden="true">
          <look.Icon />
        </span>
        <span className="name">
          {t(`ui.HolidayPicker.${id}`)}
          {note && <small>{note}</small>}
        </span>
        <Track $on={on} aria-hidden="true" />
      </GroupSwitch>
      <FoldButton type="button" aria-expanded={open} onClick={onToggle}>
        <span>
          {t(isFasts ? "ui.HolidayPicker.pickFasts" : "ui.HolidayPicker.pick")} · {days.filter(isChecked).length}/{days.length}
        </span>
        <FoldArrow $open={open} />
      </FoldButton>
    </Card>
  );
};

const FOLD_MS = 300;

// Виїжджає по висоті; закривається так само, а потім просить батька прибрати себе
const GroupDays = ({ id, light, open, animate, onClosed, hidden, days, isAvailable, isChecked, text, dateOf }) => {
  const ref = useRef(null);
  const first = useRef(true);
  const onClosedRef = useRef(onClosed);
  useLayoutEffect(() => {
    onClosedRef.current = onClosed;
  });
  useLayoutEffect(() => {
    const el = ref.current;
    const skip = first.current && !animate;
    first.current = false;
    if (skip) return undefined;
    if (!el.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (!open) onClosedRef.current();
      return undefined;
    }
    const full = `${el.offsetHeight}px`;
    const frames = { height: ["0px", full], opacity: [0, 1] };
    const run = el.animate(frames, {
      duration: FOLD_MS,
      easing: "cubic-bezier(0.4, 0, 0.2, 1)",
      direction: open ? "normal" : "reverse",
      fill: open ? "none" : "forwards",
    });
    run.onfinish = () => !open && onClosedRef.current();
    return () => run.cancel();
  }, [open, animate]);

  return (
    <DaysPanel ref={ref} $light={light} $look={LOOK[id]}>
      <Days $light={light}>
        {days.map((e) => (
          <li key={e.key} style={e.end ? { "--tone": fastColor(e, !light) } : undefined}>
            <button
              type="button"
              role="checkbox"
              aria-checked={isChecked(e)}
              disabled={!isAvailable(e)}
              onClick={() => saveHidden({ ...hidden, days: toggled(hidden.days, e.key) })}
            >
              <span className="art">
                <ItemIcon event={e} />
              </span>
              <span className="what">
                {text(e)}
                <small>{dateOf(e)}</small>
              </span>
              <span className="box" aria-hidden="true">
                <MdCheck />
              </span>
            </button>
          </li>
        ))}
      </Days>
    </DaysPanel>
  );
};

// Скільки карток у ряду: 1 на телефоні, 2 на планшеті, wide на широкому екрані — так ряди завжди повні
const colsFor = (wide) => (window.innerWidth >= 1000 ? wide : window.innerWidth >= 620 ? 2 : 1);
const useCols = (wide) => {
  const [cols, setCols] = useState(() => colsFor(wide));
  useEffect(() => {
    const update = () => setCols(colsFor(wide));
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [wide]);
  return cols;
};

const Groups = ({ ids, wide, startOpen, daysOf, hidden, ...rest }) => {
  const cols = useCols(wide);
  const gridRef = useRef(null);
  // На широкому екрані одразу відкрито першу ввімкнену групу — місце не порожнє
  const [shown, setShown] = useState(() => {
    const id = startOpen && cols > 1 ? ids.find((g) => !hidden.groups.has(g)) : null;
    return id ? { id, open: true, animate: false } : null;
  });
  const toggle = (id) => {
    const same = shown?.id === id && shown.open;
    setShown({ id, open: !same, animate: true });
    if (!same)
      requestAnimationFrame(() =>
        gridRef.current?.querySelector(`[data-group="${id}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
      );
  };
  const checks = (id) => {
    const on = !hidden.groups.has(id);
    // Піст можна вибрати, лише коли ввімкнено його традицію
    const isAvailable = (e) => on && (id !== FASTS_GROUP || e.groups.some((g) => !hidden.groups.has(g)));
    return { isAvailable, isChecked: (e) => isAvailable(e) && !hidden.days.has(e.key) };
  };
  const rowEnd = shown ? Math.min(ids.length, (Math.floor(ids.indexOf(shown.id) / cols) + 1) * cols) : 0;
  const cards = ids.map((id) => (
    <GroupCard
      key={id}
      id={id}
      open={shown?.id === id && shown.open}
      onToggle={() => toggle(id)}
      days={daysOf(id)}
      hidden={hidden}
      light={rest.light}
      t={rest.t}
      isChecked={checks(id).isChecked}
    />
  ));
  if (shown)
    cards.splice(
      rowEnd,
      0,
      <GroupDays
        key={`days-${shown.id}`}
        id={shown.id}
        open={shown.open}
        animate={shown.animate}
        onClosed={() => setShown((v) => (v?.open ? v : null))}
        days={daysOf(shown.id)}
        hidden={hidden}
        light={rest.light}
        text={rest.text}
        dateOf={rest.dateOf}
        {...checks(shown.id)}
      />,
    );
  return (
    <Grid ref={gridRef} $cols={cols}>
      {cards}
    </Grid>
  );
};

const HolidayPickerModal = ({ onClose, isDarkMode = true }) => {
  const { t, i18n } = useTranslation();
  const light = !isDarkMode;
  const today = useToday();
  const { hidden, byLang } = useHolidayPrefs();
  const { closing, requestClose, onPanelAnimationEnd } = useSheetClose(true, onClose);
  const panelRef = useRef(null);

  // Фокус — у вікно, а після закриття назад на кнопку; сайт під вікном не гортається
  useEffect(() => {
    const before = document.activeElement;
    const { documentElement: html, body } = document;
    const prev = [html.style.overflow, body.style.overflow];
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    panelRef.current?.focus({ preventScroll: true });
    return () => {
      [html.style.overflow, body.style.overflow] = prev;
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  const days = useMemo(() => upcomingFestive(today), [today]);
  const byGroup = useMemo(
    () => Object.fromEntries(FESTIVE_GROUPS.map(({ id }) => [id, days.filter((e) => e.groups.includes(id))])),
    [days],
  );
  const dateOf = useMemo(() => {
    const { dateFmt } = makeAstroFormats((i18n.language || "uk").split("-")[0], "UTC", false);
    const at = (day) => new Date(`${day}T12:00:00Z`);
    return (e) => (e.end && e.end !== e.day ? dateFmt.formatRange(at(e.day), at(e.end)) : dateFmt.format(at(e.day)));
  }, [i18n.language]);
  const text = (e) => (e.end ? fastText(t, e) : festiveLabel(t, e, today));
  const fasts = useMemo(() => upcomingFasts(today), [today]);
  const nowFasts = fastsOn(today, (f) => isFastShown(f, hidden));

  const visible = days.filter((e) => isHolidayShown(e, hidden));
  const next = visible[0];
  const preset = byLang ? null : activePreset(hidden);
  const groupProps = { daysOf: (id) => (id === FASTS_GROUP ? fasts : byGroup[id]), hidden, light, text, dateOf, t };

  return createPortal(
    <>
      <SheetBackdrop $light={light} $closing={closing} onClick={requestClose} />
      <Panel
        ref={panelRef}
        tabIndex={-1}
        $light={light}
        $closing={closing}
        role="dialog"
        aria-modal="true"
        aria-labelledby="holiday-picker-title"
        onAnimationEnd={onPanelAnimationEnd}
      >
        <SheetHeader
          light={light}
          titleId="holiday-picker-title"
          icon={<MdCelebration />}
          title={t("ui.HolidayPicker.title")}
          subtitle={t("ui.HolidayPicker.count", { n: visible.length, total: FESTIVE_DAYS.length })}
          onClose={requestClose}
          closeLabel={t("common.close")}
        />
        <Body>
          <Hero aria-live="polite">
            <HeroTile $color="#ffd84d">
              {next ? <ItemIcon event={next} /> : <FaEyeSlash aria-hidden="true" />}
              <span className="txt">
                {next ? (
                  <>
                    <small>
                      {t("ui.HolidayPicker.next")} · {dateOf(next)}
                    </small>
                    <b>{text(next)}</b>
                  </>
                ) : (
                  <b>{t("ui.HolidayPicker.empty")}</b>
                )}
              </span>
            </HeroTile>
            {nowFasts.map((f) => (
              <HeroTile key={f.key} $color={fastColor(f)}>
                <FaSeedling aria-hidden="true" />
                <span className="txt">
                  <small>
                    {t("ui.HolidayPicker.fastNow")} · {t("ui.HolidayPicker.fastDay", { n: f.dayNo, total: f.total })}
                  </small>
                  <b>{fastText(t, f)}</b>
                  <div className="bar" aria-hidden="true">
                    <i style={{ width: `${(f.dayNo / f.total) * 100}%` }} />
                  </div>
                </span>
              </HeroTile>
            ))}
          </Hero>

          <Presets>
            <button type="button" aria-pressed={byLang} onClick={resetHidden}>
              <span className="ico" aria-hidden="true">
                <FaLanguage />
              </span>
              {t("ui.HolidayPicker.byLang")}
            </button>
            {HOLIDAY_PRESETS.map((p) => {
              const { Icon, off } = PRESET_LOOK[p.id];
              return (
              <button
                key={p.id}
                type="button"
                aria-pressed={preset === p.id}
                onClick={() => saveHidden({ groups: new Set(p.off), days: new Set() })}
              >
                <span className={off ? "ico off" : "ico"} aria-hidden="true">
                  <Icon />
                </span>
                {t(`ui.HolidayPicker.${p.id}`)}
              </button>
              );
            })}
          </Presets>

          {byLang && <Note $top>{t("ui.HolidayPicker.langNote")}</Note>}

          <SectionTitle>{t("ui.HolidayPicker.faith")}</SectionTitle>
          <Groups ids={FAITH_IDS} wide={3} startOpen {...groupProps} />
          <SectionTitle>{t("ui.HolidayPicker.other")}</SectionTitle>
          <Groups ids={OTHER_GROUPS} wide={4} {...groupProps} />

          <Note>
            {t("ui.HolidayPicker.where")} {t("ui.HolidayPicker.note")}
          </Note>
        </Body>
      </Panel>
    </>,
    document.body,
  );
};

export default HolidayPickerModal;
