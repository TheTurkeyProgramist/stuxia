// Астрокалендар — вкладка картки погоди: повні з назвами, молодики, супермісяці,
// затемнення (і чи видно їх саме звідси) та ретроградний Меркурій — на рік уперед.
import { useEffect, useId, useState } from "react";
import styled from "styled-components";
import { useTranslation } from "react-i18next";
import { FaEye, FaEyeSlash, FaFeather, FaFish } from "react-icons/fa6";
import { FaSnowflake } from "react-icons/fa";
import { BsStars, BsClockHistory, BsCalendar3, BsMoonStars } from "react-icons/bs";
import {
  GiWolfHead, GiEarthWorm, GiFlowers, GiFlowerPot, GiStrawberry, GiDeer, GiCorn, GiWheat, GiBowArrow, GiBeaver,
} from "react-icons/gi";
import { buildAstroCalendar, buildAstroSchedule, MOON_NAMES, nextOfEachKind } from "../../utils/astroCalendar.js";
import { makeAstroFormats } from "../../utils/astroFormats.js";
import { useHour12 } from "../../utils/timeFormat.js";
import { ASTRO_CALENDAR_TEXTS } from "./astroCalendarTexts.js";
import EclipseWhere from "./EclipseWhere.jsx";
import SmoothFold, { FoldArrow } from "./SmoothFold.jsx";

// Відтінок диска й значок у кутку для кожної назви повні
const MOON_LOOK = {
  wolf: ["#c9d3e0", GiWolfHead],
  snow: ["#dcecff", FaSnowflake],
  worm: ["#dcc3a5", GiEarthWorm],
  pink: ["#f6b6cf", GiFlowers],
  flower: ["#e3c6f2", GiFlowerPot],
  strawberry: ["#f0a3a0", GiStrawberry],
  buck: ["#d9b48a", GiDeer],
  sturgeon: ["#b4cfd6", FaFish],
  corn: ["#f3d774", GiCorn],
  harvest: ["#f2b45c", GiWheat],
  hunter: ["#e89a62", GiBowArrow],
  beaver: ["#c7a98c", GiBeaver],
  cold: ["#a9cdf5", null], // замість значка — бурульки
  blue: ["#7fa8f0", null],
};

const CRATERS = [[15, 14, 4], [27, 19, 5], [17, 27, 3.5], [28, 30, 2.6], [22, 9, 2]];

const Disc = ({ color, id, shade }) => (
  <>
    <defs>
      <radialGradient id={id} cx="38%" cy="34%" r="70%">
        <stop offset="0" stopColor="#fff" />
        <stop offset="0.45" stopColor={color} />
        <stop offset="1" stopColor={color} stopOpacity="0.75" />
      </radialGradient>
    </defs>
    <circle cx="22" cy="20" r="16" fill="#3b4252" />
    <circle cx="22" cy="20" r="16" fill={`url(#${id})`} />
    {CRATERS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#1f2937" opacity="0.14" />)}
    {shade}
  </>
);

const EventIcon = ({ event }) => {
  const id = `astro${useId().replace(/[^\w-]/g, "")}`;
  const svg = (children) => <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">{children}</svg>;

  if (event.kind === "new") {
    return svg(<circle cx="22" cy="20" r="15.5" fill="#1f2937" stroke="#94a3b8" strokeWidth="1.2" />);
  }
  if (event.kind === "solar") {
    const type = event.localType || event.type;
    return svg(
      <>
        <circle cx="22" cy="20" r="19" fill="#ffb524" opacity="0.28" />
        <circle cx="22" cy="20" r="15" fill="#ffc93c" />
        <circle cx={type === "partial" ? 29 : 22} cy={type === "partial" ? 15 : 20} r={type === "annular" ? 11.5 : 14} fill="#111827" />
      </>,
    );
  }
  if (event.kind === "lunar") {
    const total = event.type === "total";
    const shade = event.type === "partial"
      ? <path d="M22 4a16 16 0 0 1 0 32A22 22 0 0 0 22 4Z" fill="#7f1d1d" opacity="0.8" />
      : event.type === "penumbral"
        ? <circle cx="22" cy="20" r="16" fill="#111827" opacity="0.3" />
        : null;
    return svg(<Disc id={id} color={total ? "#c2553a" : "#e5e1d3"} shade={shade} />);
  }
  if (event.kind === "mercury") {
    return svg(
      <>
        <circle cx="22" cy="20" r="10" fill="#b8a48c" />
        <circle cx="19" cy="17" r="2.4" fill="#1f2937" opacity="0.2" />
        <circle cx="25" cy="23" r="1.8" fill="#1f2937" opacity="0.2" />
        {/* Стрілка назад */}
        <path d="M37 25A16 16 0 1 0 22 36" fill="none" stroke="#a78bfa" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M41 23l-4 6-5-5Z" fill="#a78bfa" />
      </>,
    );
  }
  const [color, Badge] = MOON_LOOK[event.name];
  return (
    <>
      {svg(
        <>
          {event.isSuper && <circle cx="22" cy="20" r="19" fill={color} opacity="0.35" />}
          <Disc id={id} color={color} />
          {event.name === "cold" && (
            <path d="M9 30l2 10 2.5-7 2.5 10 3-8 3 9 3-9 2.5 8 2.5-10 2.5 6 2-9Q22 41 9 30Z" fill="#cfe6ff" stroke="#8fbdf0" strokeWidth="0.6" />
          )}
        </>,
      )}
      {Badge && <BadgeBox><Badge aria-hidden="true" /></BadgeBox>}
    </>
  );
};

const BadgeBox = styled.span`
  position: absolute;
  right: -3px;
  bottom: -1px;
  display: grid;
  place-items: center;
  width: 19px;
  height: 19px;
  border-radius: 50%;
  font-size: 13px;
  color: #fff;
  background: #1f2937;
`;

const Box = styled.section`
  box-sizing: border-box;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid ${(p) => (p.$dark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)")};
  background: ${(p) => (p.$dark ? "rgba(0,0,0,0.72)" : "rgba(255,255,255,0.88)")};
  color: ${(p) => (p.$dark ? "#e5e7eb" : "#1f2937")};
  font-size: 14px;
  line-height: 1.4;
`;

const Title = styled.h3`
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 8px;
  font-size: 15px;
  font-weight: 700;
  color: ${(p) => (p.$dark ? "#93c5fd" : "#1d4ed8")};
`;

const List = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 270px), 1fr));
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

const Item = styled.li`
  display: flex;
  gap: 10px;
  padding: 8px;
  border-radius: 10px;
  background: ${(p) => (p.$dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)")};
`;

const IconBox = styled.span`
  position: relative;
  flex: none;
  width: 44px;
  height: 44px;
`;

const Text = styled.div`
  display: grid;
  align-content: start;
  gap: 2px;
  min-width: 0;
  overflow-wrap: anywhere;

  small {
    font-size: 12px;
    opacity: 0.8;
  }
  strong {
    font-weight: 700;
  }
  /* App.css робить усі svg блоковими — тут око стоїть у рядку з текстом */
  small svg {
    display: inline-block;
    vertical-align: -2px;
    margin-inline-end: 4px;
  }
`;

const SuperTag = styled.span`
  display: inline-block;
  margin-inline-start: 6px;
  padding: 0 6px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  color: #1f2937;
  background: #ffd76a;
`;

const Toggle = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  margin-top: 8px;
  padding: 7px 12px;
  border: 1px solid ${(p) => (p.$dark ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.25)")};
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    background: ${(p) => (p.$dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)")};
  }
  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
`;

const Note = styled.p`
  margin: 8px 0 0;
  font-size: 12px;
  opacity: 0.7;
`;

const SubTitle = styled(Title)`
  margin: 16px 0 8px;
`;

const Kind = styled.li`
  padding: 8px 10px;
  border-radius: 10px;
  background: ${(p) => (p.$dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)")};
`;

const KindHead = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
  font-weight: 700;

  small {
    flex: none;
    font-size: 12px;
    font-weight: 400;
    opacity: 0.8;
  }
`;

const Columns = styled.div`
  display: grid;
  /* Проміжки Меркурія довгі — «Були» й «Будуть» одне під одним */
  grid-template-columns: repeat(${(p) => (p.$stack ? 1 : 2)}, minmax(0, 1fr));
  gap: 8px;
  font-size: 13px;
`;

const Dates = styled.div`
  opacity: ${(p) => (p.$past ? 0.75 : 1)};

  b {
    display: block;
    font-size: 12px;
    font-weight: 600;
    opacity: 0.8;
  }
  span {
    display: block;
  }
  svg {
    display: inline-block;
    margin-inline-start: 5px;
    vertical-align: -2px;
  }
`;

const Signs = styled.ul`
  display: grid;
  gap: 5px;
  margin: 0;
  padding: 0;
  padding-inline-start: 18px;

  li {
    display: list-item;
    list-style: disc;
  }
`;

const Joke = styled.p`
  margin: -4px 0 8px;
  font-size: 13px;
  font-style: italic;
  opacity: 0.85;
`;

const Riddle = styled.div`
  margin-bottom: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  border-inline-start: 4px solid #a78bfa;
  background: ${(p) => (p.$dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)")};

  p {
    margin: 0;
  }
`;

const RiddleRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
  margin-top: 6px;
  font-size: 13px;

  span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 10px;
    border: 1px solid currentColor;
    border-radius: 8px;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  button:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
`;

const RiddleAnswer = styled.p`
  && {
    padding-top: 6px;
    font-size: 16px;
    font-weight: 700;
  }
`;

const MonthItem = styled(Item)`
  align-items: center;
  outline: ${(p) => (p.$now ? `2px solid ${p.$dark ? "#93c5fd" : "#1d4ed8"}` : "none")};
  outline-offset: -2px;
`;

const Steps = styled(Signs).attrs({ as: "ol" })`
  padding-inline-start: 22px;

  li {
    list-style: decimal;
  }
`;

const HALO_STEPS = [1, 2, 3, 4, 5, 6];
const SIGNS = ["new", "full", "halo", "red", "pale", "sow", "mercury"];

const DAY = 86400000;

// Готовий розрахунок для міста на сьогодні: вкладку відкривають багато разів, а рахувати досить раз
const ready = new Map();
const READY_MAX = 12;
const remember = (key, part) => {
  if (!ready.has(key) && ready.size >= READY_MAX) ready.delete(ready.keys().next().value);
  ready.set(key, { ...ready.get(key), ...part });
};

/** Часовий пояс міста; у старих збережених картках є лише зсув — тоді «+05:30». */
const cityTimeZone = (timeZone, offsetSeconds) => {
  const minutes = Math.round(Math.abs(offsetSeconds || 0) / 60);
  const offset = Number.isFinite(offsetSeconds)
    ? `${offsetSeconds < 0 ? "-" : "+"}${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`
    : null;
  for (const zone of [timeZone, offset]) {
    if (!zone) continue;
    try {
      new Intl.DateTimeFormat("en", { timeZone: zone });
      return zone;
    } catch {
      /* браузер не знає такого поясу — пробуємо наступний */
    }
  }
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
};

export default function AstroCalendar({ lat, lon, timeZone, utcOffsetSeconds, todayIso, isDarkMode }) {
  const { t, i18n } = useTranslation();
  const lang = (i18n.language || "uk").split("-")[0];
  const tx = ASTRO_CALENDAR_TEXTS[lang] || ASTRO_CALENDAR_TEXTS.en;
  const hour12 = useHour12();
  const zone = cityTimeZone(timeZone, utcOffsetSeconds);
  const readyKey = `${lat},${lon},${zone},${todayIso}`;
  const [events, setEvents] = useState(() => ready.get(readyKey)?.events || []);
  const [schedule, setSchedule] = useState(() => ready.get(readyKey)?.schedule || []);
  const [open, setOpen] = useState(false);
  const [answered, setAnswered] = useState(false);

  // Розрахунок ~0,2 с — після малювання вкладки, щоб перемикання не гальмувало. Новий день — новий список
  useEffect(() => {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return undefined;
    const place = { lat, lon, timeZone: zone };
    let alive = true;
    let id = setTimeout(() => {
      const saved = ready.get(readyKey);
      const list = saved?.events || buildAstroCalendar(place);
      setEvents(list);
      if (saved?.schedule) {
        setSchedule(saved.schedule);
        return;
      }
      remember(readyKey, { events: list });
      // Розклад на 4 роки — окремим кроком, коли найближчі події вже на екрані
      id = setTimeout(
        () =>
          buildAstroSchedule(place).then((schedule) => {
            remember(readyKey, { schedule });
            if (alive) setSchedule(schedule);
          }),
        50,
      );
    }, 50);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [lat, lon, zone, readyKey]);

  if (!events.length) return null;

  const formats = makeAstroFormats(lang, zone, hour12);
  const { dateFmt, shortFmt, timeFmt, pctFmt, kmFmt } = formats;
  const isoFmt = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });
  const inDays = (date) =>
    formats.inDays(Math.round((Date.parse(isoFmt.format(date)) - Date.parse(isoFmt.format(new Date()))) / DAY));

  const titleOf = (e) => {
    if (e.kind === "new") return t("astro.newMoon");
    if (e.kind === "full") return tx[e.name];
    if (e.kind === "mercury") return tx.mercury;
    return tx[`${e.kind}_${e.localType || e.type}`];
  };

  const nearest = new Set(nextOfEachKind(events));
  const renderEvent = (e) => {
    const eclipse = e.kind === "solar" || e.kind === "lunar";
    return (
      <Item key={`${e.kind}-${e.date.getTime()}`} $dark={isDarkMode} data-extra={nearest.has(e) ? undefined : ""}>
        <IconBox><EventIcon event={e} /></IconBox>
        <Text>
          <strong>
            {titleOf(e)}
            {e.isSuper && <SuperTag>{tx.super}</SuperTag>}
          </strong>
          {e.kind === "mercury" ? (
            <span>{dateFmt.formatRange(e.start, e.end)}</span>
          ) : (
            <span>{`${dateFmt.format(e.date)}, ${timeFmt.format(e.date)}`}</span>
          )}
          <small>
            {e.kind === "full" && `${t("astro.fullMoon")} · `}
            {inDays(e.date)}
            {e.isSuper && ` · ${kmFmt.format(e.distanceKm)}`}
          </small>
          {e.rise && <small>{tx.yellow.replace("{t}", timeFmt.format(e.rise))}</small>}
          {eclipse && (
            <small>
              {e.visible ? <FaEye aria-hidden="true" /> : <FaEyeSlash aria-hidden="true" />}
              {e.visible ? tx.visible : tx.hidden}
              {e.visible && `: ${timeFmt.format(e.start)} – ${timeFmt.format(e.end)}`}
              {e.obscuration != null && ` · ${tx.covered.replace("{p}", pctFmt.format(e.obscuration))}`}
            </small>
          )}
        </Text>
      </Item>
    );
  };

  // Прикмети — за порою року: у Південній півкулі січню відповідає липнева
  const monthNow = Number(isoFmt.format(new Date()).slice(5, 7)) - 1;
  const monthSigns = MOON_NAMES.map((_, month) => {
    const season = lat < 0 ? (month + 6) % 12 : month;
    return { month, moon: MOON_NAMES[season], text: tx[`m${season + 1}`], label: formats.monthName(month) };
  });

  const kindTitle = { new: t("astro.newMoon"), full: t("astro.fullMoon"), super: tx.super, solar: tx.solar, lunar: tx.lunar, mercury: tx.mercury };

  const renderDates = (label, list, past) => (
    <Dates $past={past}>
      <b>{label}</b>
      {list.map((e) => (
        <span key={e.date.getTime()} title={e.kind === "mercury" || e.kind === "new" ? undefined : titleOf(e)}>
          {e.kind === "mercury" ? shortFmt.formatRange(e.start, e.end) : shortFmt.format(e.date)}
          {e.visible === true && <FaEye role="img" aria-label={tx.visible} />}
          {e.visible === false && <FaEyeSlash role="img" aria-label={tx.hidden} opacity={0.6} />}
        </span>
      ))}
    </Dates>
  );

  return (
    <Box $dark={isDarkMode} aria-label={t("astro.calendarTitle")}>
      <Title $dark={isDarkMode}><BsStars aria-hidden="true" />{t("astro.calendarTitle")}</Title>
      <Joke>{tx.joke}</Joke>
      <Riddle $dark={isDarkMode}>
        <p>{tx.riddle}</p>
        <RiddleRow>
          <span><FaFeather aria-hidden="true" />{tx.riddleHint}</span>
          <button type="button" aria-expanded={answered} onClick={() => setAnswered((v) => !v)}>
            {tx.riddleAsk}
            <FoldArrow $open={answered} />
          </button>
        </RiddleRow>
        <SmoothFold open={answered}>
          <RiddleAnswer data-extra="">{`🦃 ${tx.riddleAnswer}`}</RiddleAnswer>
        </SmoothFold>
      </Riddle>
      <SmoothFold open={open}>
        <List>{events.map(renderEvent)}</List>
      </SmoothFold>
      <Toggle type="button" $dark={isDarkMode} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? tx.less : tx.all}
        <FoldArrow $open={open} />
      </Toggle>
      <Note>{tx.note}</Note>

      <EclipseWhere lang={lang} formats={formats} isDarkMode={isDarkMode} />

      {schedule.length > 0 && (
        <>
          <SubTitle $dark={isDarkMode}><BsClockHistory aria-hidden="true" />{tx.schedule}</SubTitle>
          <List>
            {schedule.map((k) => (
              <Kind key={k.key} $dark={isDarkMode}>
                <KindHead>
                  {kindTitle[k.key]}
                  <small>{`${k.year}: ×${k.yearCount}`}</small>
                </KindHead>
                <Columns $stack={k.key === "mercury"}>
                  {renderDates(tx.past, k.past, true)}
                  {renderDates(tx.next, k.next, false)}
                </Columns>
              </Kind>
            ))}
          </List>
        </>
      )}

      <SubTitle $dark={isDarkMode}><GiWheat aria-hidden="true" />{t("newsWeather.folkSigns.title")}</SubTitle>
      <Signs>{SIGNS.map((k) => <li key={k}>{tx[`sign_${k}`]}</li>)}</Signs>

      <SubTitle $dark={isDarkMode}><BsCalendar3 aria-hidden="true" />{tx.monthSigns}</SubTitle>
      <List>
        {monthSigns.map((m) => (
          <MonthItem key={m.month} $dark={isDarkMode} $now={m.month === monthNow} aria-current={m.month === monthNow ? "date" : undefined}>
            <IconBox><EventIcon event={{ kind: "full", name: m.moon }} /></IconBox>
            <Text>
              <strong>{m.label.charAt(0).toLocaleUpperCase(lang) + m.label.slice(1)}</strong>
              <span>{m.text}</span>
            </Text>
          </MonthItem>
        ))}
      </List>
      <Note>{tx.signsNote}</Note>

      <SubTitle $dark={isDarkMode}><BsMoonStars aria-hidden="true" />{tx.haloTitle}</SubTitle>
      <Steps>{HALO_STEPS.map((n) => <li key={n}>{tx[`halo${n}`]}</li>)}</Steps>
    </Box>
  );
}
