import { formatTime } from "../../../../utils/timeFormat.js";
import { BiChevronDown, BiChevronLeft, BiChevronRight } from "react-icons/bi";
import { localNowKey } from "../../../../utils/dailyTips";
import i18n from "../../../../i18n/i18n.js";
import { DailyPager } from "../styles/forecastBlockStyles.js";

// Гортання ‹ день › над блоками
export const createBlockPagers = ({
  dailyPaging, hourlyPaging, card, isDarkMode, dailyList, isNarrowScreen, isCapturing, hasPastDay,
  showPastDay, isPastDay, setShowPastDay, visibleHourly,
}) => {
  const { dailyBlocksPaging, safeDailyBlocksPage, dailyBlocksPages, goToDailyBlocksPage } = dailyPaging;
  const { safeHourlyBlocksPage, hourlyPerPage, hourlyBlocksPages, goToHourlyBlocksPage } = hourlyPaging;

  // Панель гортання блоків (16 днів і години): ‹ [підпис-список ▾] ›.
  // Підпис поточної пари — він же список: натиск відкриває всі пари, вибір — перехід до неї.
  // Невидимий нативний select поверх підпису (зручний і на телефоні)
  const renderBlocksPager = ({ page, pages, onGo, current, options, prevButton, what, stacked, onDark }) => (
    <DailyPager $isDarkMode={isDarkMode} $stacked={stacked} $onDark={onDark}>
      {prevButton || (
        <button type="button" onClick={() => onGo(page - 1)} disabled={page === 0} aria-label={i18n.t("newsWeather.Weather.poperedni", { what: what })}>
          <BiChevronLeft />
        </button>
      )}
      <label className="jump" title={i18n.t("newsWeather.Weather.pereityDo", { what: what })}>
        <span aria-live="polite">
          {current}
          <small>
            <span className="pager-dot"> · </span>
            {page + 1} {i18n.t("newsWeather.Weather.z")} {pages}
          </small>
        </span>
        <BiChevronDown aria-hidden="true" />
        <select value={page} onChange={(e) => onGo(Number(e.target.value))} aria-label={i18n.t("newsWeather.Weather.pereityDo", { what: what })}>
          {options.map((text, p) => (
            <option key={p} value={p}>{text}</option>
          ))}
        </select>
      </label>
      <button type="button" onClick={() => onGo(page + 1)} disabled={page >= pages - 1} aria-label={i18n.t("newsWeather.Weather.nastupni", { what: what })}>
        <BiChevronRight />
      </button>
    </DailyPager>
  );

  // Підписи пар для списку: [a, b] → «a – b»
  const pairLabels = (list, perPage, fmt) =>
    Array.from({ length: Math.max(1, Math.ceil(list.length / perPage)) }, (_, p) => {
      const a = list[p * perPage];
      const b = list[Math.min((p + 1) * perPage, list.length) - 1];
      return `${fmt(a)}${b && b !== a ? ` – ${fmt(b)}` : ""}`;
    });

  // Найближчі дні підписані словами («Сьогодні», «Завтра»…), а не датою. «Сьогодні» — за
  // місцевим часом міста картки, бо дні прогнозу теж у його часі
  const cityTodayMs = Date.parse(`${localNowKey(card.utcOffsetSeconds).slice(0, 10)}T00:00:00Z`);
  const RELATIVE_DAY_KEYS = {
    "-1": "newsWeather.Weather.vchora",
    0: "hero.danger.today",
    1: "hero.danger.tomorrow",
    2: "hero.danger.dayAfter",
  };
  const relativeDayLabel = (fullDate) => {
    if (!fullDate) return null;
    const diff = Math.round((Date.parse(`${fullDate}T00:00:00Z`) - cityTodayMs) / 86400000);
    const key = RELATIVE_DAY_KEYS[diff];
    return key ? i18n.t(key) : null;
  };

  // Гортання «по 2 дні» — стоїть в одному рядку з перемикачами вигляду (компактніше по висоті)
  const renderDailyPager = () => {
    const list = dailyList;
    if (!dailyBlocksPaging || !list || list.length === 0) return null;
    // Усі дні лишаються в ряду (скролбар не зникає), картка — пів ширини,
    // а сторінка — це позиція прокрутки. Підпис — дати поточної пари
    const fmtDay = (x) => `${x.date} ${x.day || ""}`.trim();
    // Телефон (по 1 дню): найближчі дні словом — «Сьогодні, 22.12 вт», далі просто дата
    const single = dailyBlocksPaging === 1;
    const options = single
      ? list.map((x) => {
          const rel = relativeDayLabel(x.fullDate);
          return rel ? `${rel}, ${fmtDay(x)}` : fmtDay(x);
        })
      : pairLabels(list, dailyBlocksPaging, fmtDay).map((text, p) =>
          isPastDay(list[p * dailyBlocksPaging]) ? i18n.t("newsWeather.Weather.uchora", { text: text }) : text
        );
    const start = safeDailyBlocksPage * dailyBlocksPaging;
    const first = list[start];
    const last = list[Math.min(start + dailyBlocksPaging, list.length) - 1];
    const firstRel = single ? relativeDayLabel(first?.fullDate) : null;
    return renderBlocksPager({
      page: safeDailyBlocksPage,
      pages: dailyBlocksPages,
      onGo: goToDailyBlocksPage,
      current: single
        ? firstRel ? `${firstRel}, ${first?.date}` : fmtDay(first || {})
        : `${first?.date}${last && last !== first ? ` – ${last.date}` : ""}`,
      options,
      what: i18n.t("newsWeather.Weather.dni2"),
      stacked: true,
      onDark: isNarrowScreen && !isCapturing,
      // На першій сторінці «назад» веде до вчорашнього дня (якщо він є й ще схований)
      prevButton:
        safeDailyBlocksPage === 0 && hasPastDay && !showPastDay ? (
          <button type="button" className="wide" onClick={() => setShowPastDay(true)} aria-label={i18n.t("newsWeather.Weather.pokazatyVchorashniiDen")}>
            <BiChevronLeft /> {i18n.t("newsWeather.Weather.vchora")}
          </button>
        ) : null,
    });
  };

  // Гортання годин «по 2» — як у блоках 16 днів, для орієнтації в добі
  const renderHourlyPager = () => {
    const list = visibleHourly;
    if (!list || list.length === 0) return null;
    const fmtHour = (x) => formatTime(x?.time || x?.label || "");
    const start = safeHourlyBlocksPage * hourlyPerPage;
    const first = list[start];
    const last = list[Math.min(start + hourlyPerPage, list.length) - 1];
    return renderBlocksPager({
      page: safeHourlyBlocksPage,
      pages: hourlyBlocksPages,
      onGo: goToHourlyBlocksPage,
      current: `${fmtHour(first)}${last && last !== first ? ` – ${fmtHour(last)}` : ""}`,
      options: pairLabels(list, hourlyPerPage, fmtHour),
      what: i18n.t("newsWeather.Weather.hodyny"),
    });
  };

  return { relativeDayLabel, renderDailyPager, renderHourlyPager };
};
