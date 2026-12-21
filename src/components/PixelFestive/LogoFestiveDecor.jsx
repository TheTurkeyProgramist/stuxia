import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { festiveTextKey, logoDecorFor, nextFestiveEvent } from "../../utils/festiveCalendar.js";
import { PixelIcon } from "./PixelSprite.jsx";
import { formatDayMonth, useToday } from "./useToday.js";
import "./PixelFestive.css";

/**
 * Піксельна прикраса біля лого «Стихії»: у свято — його предмети, від Миколая до Водохреща — сани
 * з подарунками, інакше — прикраса місяця. Клік — підстрибує й показує, що за день і яке свято далі.
 * edge — край екрана, де стоїть лого (знизу — підказка відкривається вгору).
 */
const LogoFestiveDecor = ({ edge = "top" }) => {
  const { t, i18n } = useTranslation();
  const today = useToday();
  const { sprites, event } = logoDecorFor(today);
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const timer = setTimeout(() => setOpen(false), 9000);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const next = event ? null : nextFestiveEvent(today);
  const label = event ? t(festiveTextKey(event)) : t("ui.PixelFestive.noHoliday");

  return (
    <span className="pf-logo-decor" ref={rootRef}>
      <button
        type="button"
        className="pf-logo-btn"
        aria-label={label}
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
        }}
      >
        <span className="pf-logo-sprites">
          {sprites.map((name, i) => (
            <PixelIcon key={`${name}-${i}`} name={name} height={name === "sledGifts" ? 30 : 24} />
          ))}
        </span>
      </button>
      {open && (
        <div className={`pf-pop pf-logo-pop${edge === "bottom" ? " pf-pop-up" : ""}`} role="status">
          <b>{event ? t("ui.PixelFestive.today") : formatDayMonth(today, i18n.language)}</b>
          <span>{label}</span>
          {next && (
            <>
              <b className="pf-pop-next">{t("ui.PixelFestive.next", { date: formatDayMonth(next.day, i18n.language) })}</b>
              <span>{t(festiveTextKey(next))}</span>
            </>
          )}
        </div>
      )}
    </span>
  );
};

export default LogoFestiveDecor;
