// «Де видно затемнення»: країни за рівнями (ідеально / чудово / помірно) і найкраще місце.
// Дані пораховані наперед: scripts/build-eclipse-map.mjs → public/astro/.
import { useEffect, useState } from "react";
import styled from "styled-components";
import { FaChevronDown, FaEarthEurope, FaLocationDot, FaMoon, FaSun } from "react-icons/fa6";
import { ECLIPSE_WHERE_TEXTS, PARTIAL_REGIONS_NOTE } from "./eclipseWhereTexts.js";
import { ASTRO_CALENDAR_TEXTS } from "./astroCalendarTexts.js";
import SmoothFold, { FoldArrow } from "./SmoothFold.jsx";

const SHOW_REGIONS = 12;
const SHOW_COUNTRIES = 18;
const LEVEL_COLORS = { ideal: "#22c55e", great: "#38bdf8", moderate: "#f59e0b" };

const fetchJson = async (name, signal) => {
  const res = await fetch(`${import.meta.env.BASE_URL}astro/${name}.json`, { signal });
  // Dev-сервер на відсутній файл віддає index.html
  if (!res.ok || !(res.headers.get("content-type") || "").includes("json")) throw new Error(`astro/${name}`);
  return res.json();
};

const Title = styled.h3`
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 16px 0 8px;
  font-size: 15px;
  font-weight: 700;
  color: ${(p) => (p.$dark ? "#93c5fd" : "#1d4ed8")};
`;

// Поле вибору: видно наш підпис у два рядки (довгий переноситься), а справжній select — прозорий поверх нього.
// Сам select довгу назву не переносить, і на телефоні вона вилазила за рамку
const FieldBox = styled.label`
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 0 1 auto;
  min-width: 0;
  min-height: 48px;
  box-sizing: border-box;
  padding: 6px 12px;
  border: 1px solid ${(p) => (p.$dark ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.3)")};
  border-radius: 10px;
  color: ${(p) => (p.$dark ? "#e5e7eb" : "#1f2937")};
  background: ${(p) => (p.$dark ? "#1f2937" : "#fff")};

  > svg {
    flex: none;
    font-size: 18px;
    color: ${(p) => (p.$dark ? "#93c5fd" : "#1d4ed8")};
  }
  > svg:last-of-type {
    font-size: 12px;
    color: inherit;
    opacity: 0.7;
  }
  .text {
    flex: 1;
    min-width: 0;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }
  small {
    display: block;
    font-size: 12px;
    opacity: 0.8;
  }
  b {
    font-weight: 700;
  }
  &:focus-within {
    outline: 2px solid ${(p) => (p.$dark ? "#93c5fd" : "#1d4ed8")};
    outline-offset: 1px;
  }
  select {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    /* 16px — інакше iPhone збільшує сторінку при натисканні */
    font-size: 16px;
    cursor: pointer;
    /* Явні кольори й для option: інакше білий текст на білому */
    color: ${(p) => (p.$dark ? "#e5e7eb" : "#1f2937")};
    background: ${(p) => (p.$dark ? "#1f2937" : "#fff")};
  }
  && select::picker(select) {
    box-sizing: border-box;
    max-width: calc(100vw - 16px);
  }
  && option {
    padding-block: 8px;
    font-size: 15px;
    white-space: normal;
    color: ${(p) => (p.$dark ? "#e5e7eb" : "#1f2937")};
    background: ${(p) => (p.$dark ? "#1f2937" : "#fff")};
  }
`;

const Field = ({ dark, Icon, caption, text, label, value, onChange, children }) => (
  <FieldBox $dark={dark}>
    <Icon aria-hidden="true" />
    <span className="text" aria-hidden="true">
      <small>{caption}</small>
      <b>{text}</b>
    </span>
    <FaChevronDown aria-hidden="true" />
    <select aria-label={label} value={value} onChange={onChange}>{children}</select>
  </FieldBox>
);

const Controls = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;

  /* Телефон: кожне поле на всю ширину */
  @media (max-width: 600px) {
    flex-direction: column;
  }
`;

const Card = styled.div`
  margin-bottom: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  border-inline-start: 4px solid ${(p) => p.$color || "transparent"};
  background: ${(p) => (p.$dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)")};
  overflow-wrap: anywhere;

  strong {
    font-weight: 700;
  }
  small {
    font-size: 12px;
    opacity: 0.8;
  }
  a {
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  svg {
    display: inline-block;
    vertical-align: -2px;
    margin-inline-end: 5px;
  }
`;

const Countries = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin: 6px 0 0;
  padding: 0;
  list-style: none;

  li {
    flex: ${(p) => (p.$rows ? "1 1 100%" : "0 1 auto")};
  }
`;

const More = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  padding: 3px 10px;
  border: 1px solid currentColor;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 2px;
  }
`;

const Notes = styled.div`
  font-size: 12px;
  opacity: 0.75;

  ul {
    display: grid;
    gap: 3px;
    margin: 4px 0 0;
    padding: 0;
    padding-inline-start: 18px;
  }
  li {
    display: list-item;
    list-style: disc;
  }
`;

const Coords = ({ lat, lon }) => (
  <a
    href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=6/${lat}/${lon}`}
    target="_blank"
    rel="noopener noreferrer"
    dir="ltr"
  >
    {`${lat.toFixed(2)}, ${lon.toFixed(2)}`}
  </a>
);

const levelOf = (event, iso) =>
  event.ideal.includes(iso) ? "ideal" : event.great[iso] ? "great" : event.moderate[iso] ? "moderate" : null;

export default function EclipseWhere({ lang, formats, isDarkMode }) {
  const tx = ECLIPSE_WHERE_TEXTS[lang] || ECLIPSE_WHERE_TEXTS.en;
  const names = ASTRO_CALENDAR_TEXTS[lang] || ASTRO_CALENDAR_TEXTS.en;
  const { dateFmt, timeFmt, pctFmt: pct, listFmt: list, ownCountries } = formats;
  const [data, setData] = useState(null);
  const [picked, setPicked] = useState(null);
  // Спершу країна мови сайту: українська → Україна, італійська → Італія
  const [country, setCountry] = useState(() => new Intl.Locale(lang).maximize().region || "UA");
  const [full, setFull] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchJson("eclipses", controller.signal),
      fetchJson(`regions-${lang}`, controller.signal),
      ownCountries ? fetchJson(`countries-${lang}`, controller.signal) : null,
    ])
      .then(([{ events }, regions, countries]) => setData({ events, regions, countries }))
      .catch(() => {}); // немає файлів чи мережі — блок просто не показується
    return () => controller.abort();
  }, [lang, ownCountries]);

  const events = (data?.events || []).filter((e) => Date.parse(e.peak) > Date.now() - 43200000);
  if (!events.length) return null;

  const event = events.find((e) => e.peak === picked) || events[0];
  const regionNames = new Intl.DisplayNames(lang, { type: "region" });
  const countryName = (iso) => data.countries?.[iso] || regionNames.of(iso);
  const range = ([min, max]) => (min === max ? pct.format(max / 100) : `${pct.format(min / 100)} – ${pct.format(max / 100)}`);
  const duration = (sec) => {
    const [m, s] = [Math.floor(sec / 60), sec % 60];
    return [m && formats.unit(m, "minute"), s && formats.unit(s, "second")].filter(Boolean).join(" ");
  };
  const allCountries = [...new Set(data.events.flatMap((e) => [...e.ideal, ...Object.keys(e.great), ...Object.keys(e.moderate)]).concat(country))]
    .map((iso) => [iso, countryName(iso)])
    .sort((a, b) => a[1].localeCompare(b[1], lang));

  const moderateHint = event.kind === "solar" ? tx.solarHint : event.type === "penumbral" ? tx.penumbralHint : tx.lunarHint;
  // Set: латвійські краї, об'єднані у Валмієру, на карті ще окремі, але мають одну назву
  const regionsOf = (iso) => [...new Set(event.great[iso].regions.map((i) => data.regions[i]).filter(Boolean))];
  const foldedRegions = (iso) => {
    const items = regionsOf(iso);
    const rest = items.length - SHOW_REGIONS;
    if (rest <= 0) return list.format(items);
    return (
      <>
        <span data-short="">{`${list.format(items.slice(0, SHOW_REGIONS))} … ${tx.more.replace("{n}", rest)}`}</span>
        <span data-extra="">{list.format(items)}</span>
      </>
    );
  };
  const myLevel = levelOf(event, country);
  const best = event.best;
  const bestRegion = data.regions[best.region];

  const groups = [
    ["ideal", tx.idealHint, event.ideal],
    ["great", tx.greatHint, Object.keys(event.great)],
    ["moderate", moderateHint, Object.keys(event.moderate)],
  ].filter(([, , isos]) => isos.length);

  return (
    <>
      <Title $dark={isDarkMode}><FaEarthEurope aria-hidden="true" />{tx.title}</Title>
      <Controls>
        <Field
          dark={isDarkMode}
          Icon={event.kind === "solar" ? FaSun : FaMoon}
          caption={dateFmt.format(new Date(event.peak))}
          text={names[`${event.kind}_${event.type}`]}
          label={tx.title}
          value={event.peak}
          onChange={(e) => { setPicked(e.target.value); setFull({}); }}
        >
          {events.map((e) => (
            <option key={e.peak} value={e.peak}>{`${dateFmt.format(new Date(e.peak))} — ${names[`${e.kind}_${e.type}`]}`}</option>
          ))}
        </Field>
        <Field
          dark={isDarkMode}
          Icon={FaLocationDot}
          caption={tx.country}
          text={countryName(country)}
          label={tx.country}
          value={country}
          onChange={(e) => setCountry(e.target.value)}
        >
          {allCountries.map(([iso, name]) => <option key={iso} value={iso}>{name}</option>)}
        </Field>
      </Controls>

      <Card $dark={isDarkMode} $color={LEVEL_COLORS[myLevel] || "#6b7280"} aria-live="polite">
        <strong>{`${countryName(country)}: ${myLevel ? tx[myLevel] : tx.none}`}</strong>
        {myLevel === "moderate" && <strong>{`, ${range(event.moderate[country])}`}</strong>}
        <br />
        {myLevel === "ideal" && <small>{tx.idealHint}</small>}
        {myLevel === "moderate" && <small>{moderateHint}</small>}
        {myLevel === "great" && <small>{`${tx.greatHint}: ${list.format(regionsOf(country))}`}</small>}
      </Card>

      <Card $dark={isDarkMode}>
        <strong><FaLocationDot aria-hidden="true" />{`${tx.best}: ${[countryName(best.iso), bestRegion].filter(Boolean).join(", ")}`}</strong>
        <br />
        <Coords lat={best.lat} lon={best.lon} />
        {` · ${dateFmt.format(new Date(best.time))}, ${timeFmt.format(new Date(best.time))}`}
        {best.percent != null && ` · ${pct.format(best.percent / 100)}`}
        {best.seconds && <><br /><small>{tx.phase.replace("{d}", duration(best.seconds))}</small></>}
        {event.center && !event.center.iso && (
          <><br /><small>{tx.ocean.split("{c}")[0]}<Coords lat={event.center.lat} lon={event.center.lon} />{tx.ocean.split("{c}")[1]}</small></>
        )}
      </Card>

      {groups.map(([level, hint, isos]) => {
        const limit = level === "great" ? 10 : SHOW_COUNTRIES;
        const rest = isos.length - limit;
        return (
          <Card key={`${event.peak}-${level}`} $dark={isDarkMode} $color={LEVEL_COLORS[level]}>
            <strong>{tx[level]}</strong> <small>{`— ${hint}`}</small>
            <SmoothFold open={Boolean(full[level])}>
              <Countries $rows={level === "great"}>
                {isos.map((iso, i) => (
                  <li key={iso} data-extra={i < limit ? undefined : ""}>
                    {countryName(iso)}
                    {level === "great" && <small>{": "}{foldedRegions(iso)}</small>}
                    {level === "moderate" && <small>{` ${range(event.moderate[iso])}`}</small>}
                  </li>
                ))}
              </Countries>
            </SmoothFold>
            {rest > 0 && (
              <More type="button" aria-expanded={Boolean(full[level])} onClick={() => setFull((f) => ({ ...f, [level]: !f[level] }))}>
                {full[level] ? names.less : tx.more.replace("{n}", rest)}
                <FoldArrow $open={Boolean(full[level])} />
              </More>
            )}
          </Card>
        );
      })}
      <Notes>
        <strong>{tx.notes}</strong>
        <ul>
          {[tx.gridNote, tx.lunarNote, tx.overseasNote, tx.crimeaNote, PARTIAL_REGIONS_NOTE[lang]]
            .filter(Boolean)
            .map((note) => <li key={note}>{note}</li>)}
        </ul>
      </Notes>
    </>
  );
}
