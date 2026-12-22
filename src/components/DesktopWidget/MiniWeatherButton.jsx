// Міні-вікно погоди поверх усіх вікон — «віджет на робочий стіл» без встановлення програм.
// Document Picture-in-Picture: Chrome/Edge 116+, Firefox 151+; на телефонах і в Safari API немає —
// тоді кнопка не з'являється. Вікно живе, поки відкрита вкладка чи встановлений застосунок Стихії
// (його можна згорнути). Браузер дозволяє одне таке вікно на сторінку: кнопка іншої картки
// просто перемикає вже відкрите вікно на своє місто.
import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { useTranslation } from "react-i18next";
import { MdPictureInPictureAlt, MdRefresh } from "react-icons/md";
import { BiWind } from "react-icons/bi";
import { Tooltip } from "../Tooltip/Tooltip";
import { getWeatherIconSymbol } from "../../utils/weatherIcons.jsx";
import { describeKey, fetchForecast, formatTemp, iconKey, upcomingHours, widgetTexts } from "./miniWeather.js";

const REFRESH_MS = 10 * 60 * 1000;
const RTL = new Set(["ar", "fa"]);
const CHANGE_EVENT = "stuxia-mini-window";

const pip = { win: null, root: null, owner: null };

export const isMiniWindowSupported = () => typeof window !== "undefined" && "documentPictureInPicture" in window;

// Стилі всередині вікна PiP: у нього свій документ, стилі сайту туди не потрапляють.
// Висоту вікна людина змінює сама — зайве ховаємо медіазапитами (вони рахуються від розміру вікна PiP).
const CSS = `
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:linear-gradient(135deg,#0a1220,#1b3556);color:#fff;
  font:14px/1.3 system-ui,"Segoe UI",Roboto,sans-serif;overflow:hidden;user-select:none}
.mw{height:100%;display:flex;flex-direction:column;gap:6px;padding:10px 14px 12px}
.mw-head{display:flex;align-items:center;gap:8px;min-height:24px}
.mw-city{flex:1;min-width:0;color:#00eeff;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mw-upd{color:#ffffff99;font-size:11px}
.mw-btn{display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;padding:0;
  border:0;border-radius:50%;background:transparent;color:#fff;font-size:17px;cursor:pointer}
.mw-btn:hover{background:#ffffff1f}
.mw-btn:focus-visible{outline:2px solid #00eeff;outline-offset:1px}
.mw-main{display:flex;align-items:center;gap:12px;flex:1;min-height:0}
.mw-icon{display:inline-flex;font-size:46px;flex:none}
.mw-temp{font-size:34px;font-weight:700;line-height:1}
.mw-desc{color:#ffffffdd;font-size:13px;margin-top:3px}
.mw-facts{display:flex;flex-wrap:wrap;gap:4px 12px;color:#ffffffcc;font-size:12px}
.mw-facts span{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
.mw-hours{display:flex;justify-content:space-between;gap:4px;padding-top:8px;border-top:1px solid #00eeff22}
.mw-hour{display:flex;flex-direction:column;align-items:center;gap:3px;flex:1;font-size:11px;color:#ffffffaa}
.mw-hour .mw-icon{font-size:20px}
.mw-hour b{color:#fff;font-size:13px}
.mw-empty{flex:1;display:flex;align-items:center;justify-content:center;text-align:center;color:#ffffffcc}
.i-sun{color:#ffc83d}.i-moon,.i-cloud_moon{color:#d6deff}.i-cloud_sun{color:#ffe7a3}.i-fog{color:#cfd8dc}
.i-drizzle,.i-rain_day,.i-rain_night,.i-showers_night{color:#8fd3ff}.i-snow{color:#e3f2fd}.i-storm{color:#ffd54f}
@media (max-height:215px){.mw-hours{display:none}}
@media (max-height:150px){.mw-facts{display:none}.mw-icon{font-size:36px}.mw-temp{font-size:28px}}
@media (max-width:240px){.mw-desc,.mw-upd{display:none}}
`;

const MiniWeatherView = ({ lat, lon, name, unit, lang }) => {
  const t = widgetTexts(lang);
  const rootRef = useRef(null);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await fetchForecast(lat, lon));
      setFailed(false);
    } catch {
      setFailed(true); // лишаємо попередні дані, якщо були
    }
  }, [lat, lon]);

  useEffect(() => {
    setData(null);
    load();
    const timer = setInterval(load, REFRESH_MS);
    window.addEventListener("online", load);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", load);
    };
  }, [load]);

  // Мова, напрям тексту й заголовок — у документі самого вікна PiP
  useEffect(() => {
    const doc = rootRef.current?.ownerDocument;
    if (!doc) return;
    doc.documentElement.lang = t.lang;
    doc.documentElement.dir = RTL.has(t.lang) ? "rtl" : "ltr";
    doc.title = name || "Stuxia";
  }, [t.lang, name]);

  const updated = data
    ? new Date(data.updatedAt).toLocaleTimeString(t.lang, { hour: "2-digit", minute: "2-digit" })
    : "";
  const desc = data ? t.sky[describeKey(data.code, data.cloud)] : "";
  const ik = data ? iconKey(data.code, data.isDay) : "";

  return (
    <div className="mw" ref={rootRef}>
      <div className="mw-head">
        <span className="mw-city">{name}</span>
        {updated && <span className="mw-upd" title={t.updated}>{updated}</span>}
        <button type="button" className="mw-btn" onClick={load} aria-label={t.refresh} title={t.refresh}>
          <MdRefresh aria-hidden="true" />
        </button>
      </div>
      {!data ? (
        <div className="mw-empty" role="status">{failed ? t.sky.error : t.sky.loading}</div>
      ) : (
        <>
          <div className="mw-main">
            <span className={`mw-icon i-${ik}`} role="img" aria-label={desc}>
              {getWeatherIconSymbol(data.code, data.isDay)}
            </span>
            <div>
              <div className="mw-temp">{formatTemp(data.temp, unit)}</div>
              <div className="mw-desc">{desc}</div>
            </div>
          </div>
          <div className="mw-facts">
            <span>{t.feels} {formatTemp(data.feels, unit)}</span>
            <span>↑ {formatTemp(data.max, unit)} ↓ {formatTemp(data.min, unit)}</span>
            <span><BiWind aria-hidden="true" /> {Math.round(data.wind * 10) / 10} {t.ms}</span>
          </div>
          <div className="mw-hours">
            {upcomingHours(data.hours).map((h) => (
              <div className="mw-hour" key={h.e}>
                <span>{h.t}</span>
                <span className={`mw-icon i-${iconKey(h.code, h.isDay)}`} role="img" aria-label={t.sky[describeKey(h.code)]}>
                  {getWeatherIconSymbol(h.code, h.isDay)}
                </span>
                <b>{formatTemp(h.temp, unit)}</b>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

const notify = () => window.dispatchEvent(new Event(CHANGE_EVENT));

const setupWindow = (win) => {
  const style = win.document.createElement("style");
  style.textContent = CSS;
  win.document.head.append(style);
  const mount = win.document.createElement("div");
  mount.style.height = "100%";
  win.document.body.append(mount);
  pip.win = win;
  pip.root = createRoot(mount);
  win.addEventListener(
    "pagehide",
    () => {
      pip.root?.unmount();
      pip.win = null;
      pip.root = null;
      pip.owner = null;
      notify();
    },
    { once: true },
  );
};

const MiniWeatherButton = ({ lat, lon, name, unit, isDarkMode }) => {
  const { i18n } = useTranslation();
  const lang = String(i18n.language || "uk").split("-")[0];
  const t = widgetTexts(lang);
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const la = Number(lat);
  const lo = Number(lon);

  // Відкрите вікно стежить за містом, одиницями й мовою своєї картки
  useEffect(() => {
    if (pip.owner === id && pip.root) {
      pip.root.render(<MiniWeatherView lat={la} lon={lo} name={name} unit={unit} lang={lang} />);
    }
  }, [id, la, lo, name, unit, lang]);

  useEffect(() => {
    const sync = () => setIsOpen(pip.owner === id);
    window.addEventListener(CHANGE_EVENT, sync);
    return () => window.removeEventListener(CHANGE_EVENT, sync);
  }, [id]);

  if (!isMiniWindowSupported() || !Number.isFinite(la) || !Number.isFinite(lo)) return null;

  const toggle = async () => {
    if (isOpen && pip.win) {
      pip.win.close();
      return;
    }
    try {
      if (!pip.win) {
        setupWindow(await window.documentPictureInPicture.requestWindow({ width: 320, height: 230 }));
      }
      pip.owner = id;
      pip.root.render(<MiniWeatherView lat={la} lon={lo} name={name} unit={unit} lang={lang} />);
      notify();
    } catch (err) {
      console.warn("Міні-вікно погоди не відкрилося:", err);
    }
  };

  const label = isOpen ? t.miniClose : t.miniOpen;
  return (
    <Tooltip content={label} isDarkMode={isDarkMode}>
      <button type="button" onClick={toggle} aria-label={label} aria-pressed={isOpen}
        style={isOpen ? { color: "#00eeff" } : undefined}>
        <MdPictureInPictureAlt aria-hidden="true" style={{ fontSize: "21px" }} />
      </button>
    </Tooltip>
  );
};

export default MiniWeatherButton;
