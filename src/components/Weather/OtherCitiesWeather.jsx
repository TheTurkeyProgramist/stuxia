import React, { useEffect, useMemo, useRef, useState } from "react";
import styled from "styled-components";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { OTHER_CITIES_TEXTS } from "./otherCitiesTexts.js";
import { UA_NAMES, WORLD } from "./otherCitiesList.js";
import { FaLocationDot, FaEarthEurope } from "react-icons/fa6";
import { WeatherIcon } from "./WeatherConditionIcon.jsx";
import { useAnimationsDisabled } from "../../utils/animationsPref.js";
import { CARD_ADD_EVENT, CARD_FIND_EVENT, CARD_OPEN_EVENT } from "../ClimateMap/styxiaCardEvents.js";
import { UKRAINE_CITIES_40, getCityPagePath, getCityNameForLang } from "../../utils/citiesDatabase.js";

// Блок «Погода в інших населених пунктах» (за зразком Синоптика): сітка міст
// з температурою зараз, добовим діапазоном і словесним описом неба.
// Спершу міста України, далі світові. Дані вантажимо порціями — лише для відкритої сторінки
// (один пакетний запит Open-Meteo на сторінку), кеш по містах на 30 хв.

const CYRILLIC = new Set(["uk", "be", "bg"]);
const PAGE_SIZE = 24; // 4 колонки × 6 рядів (на вужчих екранах колонок менше, рядів більше)
const PAGE_SIZE_PHONE = 6; // одна колонка — не робимо сторінку надто довгою
const PHONE_PAGES = 5; // на телефоні менше міст: 5 сторінок по 6, а не 16
const PHONE_QUERY = "(max-width: 560px)";

const useIsPhone = () => {
  const [phone, setPhone] = useState(() => typeof window !== "undefined" && window.matchMedia?.(PHONE_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(PHONE_QUERY);
    if (!mq) return undefined;
    const on = () => setPhone(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return phone;
};

// Світове місто без власної сторінки: відкриваємо його картку погоди, а якщо її ще немає — створюємо
const openOrAddCard = (city) => {
  const find = { lat: city.lat, lon: city.lon, id: null };
  window.dispatchEvent(new CustomEvent(CARD_FIND_EVENT, { detail: find }));
  const open = (id) => window.dispatchEvent(new CustomEvent(CARD_OPEN_EVENT, { detail: { id } }));
  if (find.id != null) return open(find.id);
  return window.dispatchEvent(
    new CustomEvent(CARD_ADD_EVENT, {
      detail: { name: city.name, lat: city.lat, lon: city.lon, done: (id) => id != null && open(id) },
    }),
  );
};
const CACHE_KEY = "other_cities_weather_v2";
const CACHE_TTL_MS = 30 * 60 * 1000;

const TEXTS = OTHER_CITIES_TEXTS;

const fmtTemp = (n) => {
  const r = Math.round(n);
  return `${r > 0 ? "+" : ""}${r}°`;
};

// Умовний код для іконки та підпис неба: опади — за кодом WMO, інакше — за хмарністю (як у Синоптика)
const describe = (code, cover) => {
  if (code >= 95) return { icon: 95, key: "thunder" };
  if (code >= 85) return { icon: 71, key: "snow" };
  if (code >= 80) return { icon: 80, key: "showers" };
  if (code >= 71) return { icon: 71, key: "snow" };
  if (code === 66 || code === 67 || code === 56 || code === 57) return { icon: 66, key: "sleet" };
  if (code >= 61) return { icon: 61, key: "rain" };
  if (code >= 51) return { icon: 51, key: "drizzle" };
  if (code >= 45) return { icon: 45, key: "fog" };
  if (cover < 15) return { icon: 0, key: "clear" };
  if (cover < 35) return { icon: 1, key: "fewClouds" };
  if (cover < 60) return { icon: 2, key: "variable" };
  if (cover < 85) return { icon: 2, key: "partly" };
  return { icon: 3, key: "overcast" };
};


const readCache = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
    const now = Date.now();
    return Object.fromEntries(Object.entries(raw).filter(([, v]) => v && now - v.at < CACHE_TTL_MS));
  } catch {
    return {};
  }
};

const fetchBatch = async (cities, signal) => {
  const url =
    "https://api.open-meteo.com/v1/forecast" +
    `?latitude=${cities.map((c) => c.lat).join(",")}` +
    `&longitude=${cities.map((c) => c.lon).join(",")}` +
    "&current=temperature_2m,weather_code,cloud_cover,is_day" +
    "&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=auto";
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`open-meteo ${res.status}`);
  const json = await res.json();
  const list = Array.isArray(json) ? json : [json];
  const at = Date.now();
  return Object.fromEntries(
    cities.map((c, i) => {
      const d = list[i] || {};
      return [
        c.key,
        {
          at,
          temp: d.current?.temperature_2m,
          code: d.current?.weather_code ?? 3,
          cover: d.current?.cloud_cover ?? 100,
          isDay: d.current?.is_day ?? 1,
          min: d.daily?.temperature_2m_min?.[0],
          max: d.daily?.temperature_2m_max?.[0],
        },
      ];
    }),
  );
};

// Google-подібний ряд сторінок: 1 … 4 5 [6] 7 8 … 11
const pageList = (cur, total) => {
  const set = new Set([0, total - 1, cur - 1, cur, cur + 1]);
  if (cur < 3) [2, 3].forEach((n) => set.add(n));
  if (cur > total - 4) [total - 3, total - 4].forEach((n) => set.add(n));
  const nums = [...set].filter((n) => n >= 0 && n < total).sort((a, b) => a - b);
  const out = [];
  nums.forEach((n, i) => {
    if (i && n - nums[i - 1] > 1) out.push("gap" + n);
    out.push(n);
  });
  return out;
};

const PageBody = motion.div;

const Wrap = styled.div`
  margin: 20px 0 0;
  width: 100%;
  box-sizing: border-box;
  padding: 10px 16px 12px;
  border-radius: 14px;
  font-family: var(--font-family);
  color: ${(p) => (p.$isDarkMode ? "#fff" : "#111")};
  background: ${(p) =>
    p.$sticky
      ? p.$isDarkMode ? "rgba(0, 0, 0, 0.6)" : "rgba(255, 255, 255, 0.6)"
      : p.$isDarkMode ? "rgba(0, 0, 0, 0.85)" : "rgba(255, 255, 255, 0.92)"};
  backdrop-filter: ${(p) => (p.$sticky ? "blur(14px)" : "none")};
  -webkit-backdrop-filter: ${(p) => (p.$sticky ? "blur(14px)" : "none")};
  position: relative;
  z-index: 1;
  border: 2px solid ${(p) => (p.$isDarkMode ? "rgba(0, 255, 229, 0.45)" : "rgba(0, 0, 0, 0.18)")};
`;

const Heading = styled.h2`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;

  & > svg {
    font-size: 16px;
    color: var(--brand-aqua);
    flex: none;
  }
  margin: 0 0 8px;
  font-size: 17px;
  font-weight: 600;
  text-align: center;

  /* Телефон: заголовок в один рядок */
  @media (max-width: 560px) {
    font-size: 15px;
    white-space: nowrap;

    & > span {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px 24px;

  @media (max-width: 1250px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  @media (max-width: 900px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (max-width: 560px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
`;

const Item = styled.a`
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto 34px;
  grid-template-areas:
    "name temp icon"
    "desc range icon";
  align-items: baseline;
  column-gap: 8px;
  row-gap: 2px;
  color: inherit;
  text-decoration: none;
  padding: 4px 6px;
  border-radius: 8px;
  transition: background 0.2s ease;

  cursor: pointer;

  &:hover span span,
  &:focus-visible span span {
    text-decoration-color: currentColor;
  }

  &:hover,
  &:focus-visible {
    background: ${(p) => (p.$isDarkMode ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)")};
    outline: none;
  }
`;

const Name = styled.span`
  grid-area: name;
  display: flex;
  align-items: baseline;
  min-width: 0;
  font-weight: 700;
  font-size: 14px;

  &::after {
    content: "";
    flex: 1;
    margin-left: 4px;
    border-bottom: 1px dotted currentColor;
    opacity: 0.45;
    transform: translateY(-3px);
  }
`;

const NameText = styled.span`
  text-decoration: underline;
  text-decoration-color: rgba(128, 128, 128, 0.45);
  text-underline-offset: 3px;
  text-decoration-thickness: 1px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const Temp = styled.span`
  grid-area: temp;
  font-weight: 700;
  font-size: 15px;
  text-align: right;
`;

const Desc = styled.span`
  grid-area: desc;
  font-size: 12px;
  opacity: 0.85;
`;

const Range = styled.span`
  grid-area: range;
  font-size: 12px;
  text-align: right;
  white-space: nowrap;
  opacity: 0.85;
`;

const IconBox = styled.span`
  grid-area: icon;
  align-self: center;
  justify-self: center;
  width: 30px;
  height: 30px;
  display: inline-flex;

  & > svg {
    width: 100%;
    height: 100%;
  }
`;

const Pager = styled.nav`
  display: flex;
  justify-content: center;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin-top: 8px;
  font-size: 14px;
`;

const PageBtn = styled.button`
  background: none;
  border: none;
  padding: 2px 4px;
  font: inherit;
  cursor: pointer;
  color: ${(p) => (p.$current ? (p.$isDarkMode === false ? "#c00" : "#ff6b6b") : "#6ea8ff")};
  font-weight: ${(p) => (p.$current ? 700 : 400)};
  cursor: ${(p) => (p.$current ? "default" : "pointer")};

  &:hover {
    text-decoration: ${(p) => (p.$current ? "none" : "underline")};
  }
`;

const Viewport = styled.div`
  overflow: hidden;
  min-height: 0;
`;

const Gap = styled.span`
  opacity: 0.6;
`;

const Note = styled.div`
  text-align: center;
  padding: 14px 0;
  opacity: 0.85;

  button {
    margin-left: 8px;
    padding: 4px 12px;
    border-radius: 8px;
    border: 1px solid currentColor;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
`;


const OtherCitiesWeather = ({ isDarkMode = true, isStickyBgMode = false }) => {
  const { i18n } = useTranslation();
  const lang = (i18n.language || "uk").split("-")[0];
  const tx = TEXTS[lang] || TEXTS.en;
  const animationsOff = useAnimationsDisabled();

  const cities = useMemo(() => {
    const ua = UA_NAMES.map((name) => UKRAINE_CITIES_40.find((c) => c.name === name))
      .filter(Boolean)
      .map((c) => ({
        key: `ua:${c.name}`,
        lat: c.lat,
        lon: c.lon,
        name: getCityNameForLang(c, lang),
        href: getCityPagePath(c, lang),
      }));
    const world = WORLD.map(([uk, en, lat, lon]) => ({
      key: `w:${en}`,
      lat,
      lon,
      name: CYRILLIC.has(lang) ? uk : en,
    }));
    // Лише повні сторінки: 24 ділиться на 4, 3, 2 колонки й на 6 для телефона — остання сторінка не «падає» по висоті
    const all = [...ua, ...world];
    return all.slice(0, all.length - (all.length % PAGE_SIZE));
  }, [lang]);

  const phone = useIsPhone();
  const pageSize = phone ? PAGE_SIZE_PHONE : PAGE_SIZE;
  const pageCount = phone ? Math.min(PHONE_PAGES, Math.ceil(cities.length / pageSize)) : Math.ceil(cities.length / pageSize);
  const rootRef = useRef(null);
  const dirRef = useRef(1);
  const [visible, setVisible] = useState(false);
  const [data, setData] = useState(() => readCache());
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [rawPage, setPage] = useState(0);
  const page = Math.min(rawPage, pageCount - 1); // розмір сторінки змінився (поворот телефона)

  // Безкінечна карусель: після останньої сторінки — перша, перед першою — остання
  const goTo = (n, dir) => {
    const target = (n + pageCount) % pageCount;
    if (target === page) return;
    dirRef.current = dir ?? (target > page ? 1 : -1);
    setPage(target);
  };

  useEffect(() => {
    const el = rootRef.current;
    if (!el || visible) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  const pageCities = cities.slice(page * pageSize, (page + 1) * pageSize);
  const missing = pageCities.filter((c) => !data[c.key]);

  useEffect(() => {
    if (!visible || !missing.length) return undefined;
    const controller = new AbortController();
    setFailed(false);
    fetchBatch(missing, controller.signal)
      .then((got) => {
        setData((prev) => {
          const next = { ...prev, ...got };
          try {
            localStorage.setItem(CACHE_KEY, JSON.stringify(next));
          } catch {
            /* сховище повне — не критично */
          }
          return next;
        });
      })
      .catch((err) => {
        if (err?.name !== "AbortError") setFailed(true);
      });
    return () => controller.abort();
    // missing змінюється щоразу — стежимо за сторінкою, мовою та «Спробувати ще»
  }, [visible, page, attempt, lang]);

  const slide = animationsOff ? 0 : 36;

  return (
    <Wrap ref={rootRef} $isDarkMode={isDarkMode} $sticky={isStickyBgMode} role="region" aria-label={tx.title}>
      <Heading>
        <FaEarthEurope aria-hidden="true" />
        <span>{tx.title}</span>
      </Heading>
      <Viewport>
        <AnimatePresence mode="wait" initial={false} custom={dirRef.current}>
          <PageBody
            key={page}
            custom={dirRef.current}
            variants={{
              enter: (d) => ({ opacity: 0, x: d * slide }),
              center: { opacity: 1, x: 0 },
              exit: (d) => ({ opacity: 0, x: -d * slide }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: animationsOff ? 0 : 0.18, ease: "easeOut" }}
          >
            {missing.length && failed ? (
              <Note role="alert">
                <FaLocationDot aria-hidden="true" /> {tx.error}
                <button type="button" onClick={() => setAttempt((n) => n + 1)}>
                  {tx.retry}
                </button>
              </Note>
            ) : (
              <Grid>
                {pageCities.map((city) => {
                  const d = data[city.key];
                  const ready = d && typeof d.temp === "number";
                  const { icon, key } = ready ? describe(d.code, d.cover) : {};
                  const body = (
                    <>
                      <Name>
                        <NameText>
                          {tx.weather} {city.name}
                        </NameText>
                      </Name>
                      <Temp>{ready ? fmtTemp(d.temp) : "…"}</Temp>
                      <Desc>{ready ? tx[key] : tx.loading}</Desc>
                      <Range>{ready ? `${fmtTemp(d.min)}..${fmtTemp(d.max)}` : ""}</Range>
                      <IconBox aria-hidden="true">
                        {ready && <WeatherIcon code={icon} isDay={d.isDay} isDarkMode={isDarkMode} />}
                      </IconBox>
                    </>
                  );
                  return city.href ? (
                    <Item as="a" key={city.key} href={city.href} $isDarkMode={isDarkMode} title={`${tx.weather} ${city.name}`}>
                      {body}
                    </Item>
                  ) : (
                    <Item
                      as="div"
                      key={city.key}
                      role="button"
                      tabIndex={0}
                      $isDarkMode={isDarkMode}
                      title={`${tx.weather} ${city.name}`}
                      onClick={() => openOrAddCard(city)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openOrAddCard(city);
                        }
                      }}
                    >
                      {body}
                    </Item>
                  );
                })}
              </Grid>
            )}
          </PageBody>
        </AnimatePresence>
      </Viewport>
      <Pager aria-label={tx.title}>
        <PageBtn type="button" onClick={() => goTo(page - 1, -1)}>
          ‹ {tx.prev}
        </PageBtn>
        {pageList(page, pageCount).map((n) =>
          typeof n === "string" ? (
            <Gap key={n} aria-hidden="true">
              …
            </Gap>
          ) : (
            <PageBtn
              key={n}
              type="button"
              $current={n === page}
              aria-current={n === page ? "page" : undefined}
              onClick={() => goTo(n)}
            >
              {n + 1}
            </PageBtn>
          ),
        )}
        <PageBtn type="button" onClick={() => goTo(page + 1, 1)}>
          {tx.next} ›
        </PageBtn>
      </Pager>
    </Wrap>
  );
};

export default OtherCitiesWeather;
