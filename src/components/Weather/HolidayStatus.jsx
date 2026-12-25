// Статус дня: яке свято, який піст, а якщо звичайний день — коли наступне свято.
// HolidayTile — плитка у «Зараз»; HolidayStrip — рядок над годинним прогнозом для вибраного дня.
// Обидва показують лише свята, які людина вибрала, і відкривають вікно вибору.
import styled from "styled-components";
import { useTranslation } from "react-i18next";
import { FaChevronRight, FaGift, FaSeedling } from "react-icons/fa6";
import { fastColor } from "../../utils/chartFasts.js";
import { fastDayText, fastsOn, festiveEventsOn, festiveLabel, nextFestiveEvent } from "../../utils/festiveCalendar.js";
import { openHolidayPicker, useHolidayPrefs } from "../../utils/holidayPrefs.js";
import { formatDayMonth } from "../PixelFestive/useToday.js";
import { Tooltip } from "../Tooltip/Tooltip";

const HOLIDAY = { dark: "#ff7b7b", light: "#c62828" };
const PLAIN = { dark: "#ffb36c", light: "#8a5a2b" };

/** { isHoliday, title, name, fasts: [{ name, short, full, color }], full } — day «YYYY-MM-DD». */
const useHolidayStatus = (day, todayIso, isDark) => {
  const { t, i18n } = useTranslation();
  const { isShown, isFastShown } = useHolidayPrefs();
  const today = festiveEventsOn(day, isShown);
  const next = today.length ? null : nextFestiveEvent(new Date(`${day}T12:00:00`), isShown);
  const dateText = (iso) => formatDayMonth(iso, i18n.language);

  let title = t("ui.HolidayPicker.open");
  if (today.length) title = day === todayIso ? t("ui.PixelFestive.today") : dateText(day);
  else if (next) title = t("ui.PixelFestive.next", { date: dateText(next.day) });

  const dayFasts = fastsOn(day, isFastShown);
  // Один піст за обома стилями — один рядок; котрий день, пишемо, лише коли він однозначний
  const fasts = [...new Set(dayFasts.map((f) => f.name))].map((name) => {
    const list = dayFasts.filter((f) => f.name === name);
    return {
      name,
      short: list.length > 1 ? t(`ui.HolidayPicker.${name}`) : fastDayText(t, list[0]),
      full: list.map((f) => fastDayText(t, f)).join("; "),
      color: fastColor(list[0], isDark),
    };
  });
  const name = (today.length ? today : next ? [next] : []).map((e) => festiveLabel(t, e, new Date(`${todayIso}T12:00:00`))).join(" · ");
  return {
    isHoliday: today.length > 0,
    title,
    name,
    fasts,
    full: [name ? `${title}: ${name}` : title, ...fasts.map((f) => f.full)].join(". "),
    pick: t("ui.HolidayPicker.title"),
  };
};

const TileButton = styled.button`
  width: 100%;
  height: 100%;
  min-width: 0;
  padding: 0;
  font: inherit;
  color: inherit;
  background: none;
  border: none;
  border-radius: 8px;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--brand-amber);
    outline-offset: -2px;
  }
`;

const Clamp = styled.span`
  display: -webkit-box;
  -webkit-line-clamp: ${(p) => p.$lines};
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.2;
  overflow-wrap: anywhere;
`;

/** ui — ті самі styled-компоненти плиток, що й у решти «Зараз». Плитки «Зараз» темні в обох темах. */
export const HolidayTile = ({ day, isDarkMode, ui }) => {
  const { IndicatorCard, IconBox, TextContent, SubText } = ui;
  const s = useHolidayStatus(day, day, true);
  const color = (s.isHoliday ? HOLIDAY : PLAIN).dark;
  return (
    <Tooltip content={s.full} isDarkMode={isDarkMode}>
      <TileButton type="button" aria-haspopup="dialog" aria-label={`${s.full}. ${s.pick}`} onClick={openHolidayPicker}>
        <IndicatorCard>
          <IconBox $color={color}>
            <FaGift />
          </IconBox>
          <TextContent $size="10px">
            {s.title}
            {s.name && (
              <SubText $weight="bold" $opacity={1} style={{ color }}>
                <Clamp $lines={s.fasts.length ? 1 : 2}>{s.name}</Clamp>
              </SubText>
            )}
            {s.fasts.slice(0, 1).map((f) => (
              <SubText key={f.name} $size="9px" $opacity={1} style={{ color: f.color }}>
                <Clamp $lines={1}>{f.short}</Clamp>
              </SubText>
            ))}
          </TextContent>
        </IndicatorCard>
      </TileButton>
    </Tooltip>
  );
};

const Strip = styled.button`
  display: flex;
  align-items: center;
  gap: 4px 14px;
  width: 100%;
  min-height: 30px;
  margin: 0 0 6px;
  padding: 4px 10px;
  box-sizing: border-box;
  flex-shrink: 0;
  font: inherit;
  font-size: 13px;
  line-height: 1.25;
  text-align: start;
  color: ${(p) => (p.$dark ? "#fff" : "#1a1a1a")};
  background: ${(p) => (p.$dark ? "rgba(20, 20, 28, 0.85)" : "rgba(255, 255, 255, 0.94)")};
  border: 1px solid ${(p) => (p.$dark ? "rgba(255, 255, 255, 0.16)" : "rgba(0, 0, 0, 0.14)")};
  border-radius: 8px;
  cursor: pointer;

  .part {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
  .main {
    flex: 0 1 auto;
  }
  .part svg,
  .go {
    flex: none;
  }
  .text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .go {
    margin-inline-start: auto;
    opacity: 0.6;
  }
  &:hover {
    border-color: var(--brand-amber);
  }
  &:focus-visible {
    outline: 2px solid var(--brand-amber);
    outline-offset: 1px;
  }
  /* Телефон: свято й піст — окремими рядками */
  @media (max-width: 767px) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    font-size: 12px;
    .part {
      grid-column: 1;
    }
    .go {
      grid-column: 2;
      grid-row: 1;
    }
  }
`;

export const HolidayStrip = ({ day, todayIso, isDarkMode }) => {
  const s = useHolidayStatus(day, todayIso, isDarkMode);
  const color = (s.isHoliday ? HOLIDAY : PLAIN)[isDarkMode ? "dark" : "light"];
  return (
    <Strip type="button" $dark={isDarkMode} aria-haspopup="dialog" title={s.full} aria-label={`${s.full}. ${s.pick}`} onClick={openHolidayPicker}>
      <span className="part main">
        <FaGift color={color} aria-hidden="true" />
        <span className="text">
          <b style={{ color }}>{s.title}</b>
          {s.name && ` · ${s.name}`}
        </span>
      </span>
      {s.fasts.map((f) => (
        <span className="part" key={f.name} style={{ color: f.color }}>
          <FaSeedling aria-hidden="true" />
          <span className="text">{f.short}</span>
        </span>
      ))}
      <FaChevronRight className="go" size={11} aria-hidden="true" />
    </Strip>
  );
};
