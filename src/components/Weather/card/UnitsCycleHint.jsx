import { useState, useEffect } from "react";
import { useAnimationsDisabled } from "../../../utils/animationsPref";
import i18n from "../../../i18n/i18n.js";
import { SettingsItemHint } from "./styles/settingsMenuStyles.js";
import { SettingsCycleText } from "./SettingsTileContent.jsx";

/* Підпис «Одиниці виміру»: по черзі показує, що в яких одиницях (як плитка в правій панелі),
   поточна одиниця виділена, поруч — інші можливі варіанти.
   items: [{ title, current, others: [] }] */
const UNITS_CYCLE_MS = 2600;
export const UNIT_SHORT_TITLES = {
  get temp() { return i18n.t("newsWeather.Weather.temperatura"); },
  get wind() { return i18n.t("newsWeather.Weather.viter"); },
  get pressure() { return i18n.t("newsWeather.Weather.tysk"); },
  get distance() { return i18n.t("newsWeather.Weather.vidstan"); },
  get precip() { return i18n.t("newsWeather.Weather.opady"); },
};
export const UnitsCycleHint = ({ items }) => {
  const animationsDisabled = useAnimationsDisabled();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (animationsDisabled || items.length < 2) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % items.length), UNITS_CYCLE_MS);
    return () => clearInterval(timer);
  }, [animationsDisabled, items.length]);

  if (animationsDisabled) {
    return <SettingsItemHint>{items.map((it) => it.current).join(" · ")}</SettingsItemHint>;
  }
  const item = items[index % items.length];
  return (
    <SettingsItemHint aria-live="off">
      <SettingsCycleText key={index}>
        {item.title}: <b style={{ color: "#ffb36c", fontWeight: 700 }}>{item.current}</b>
        {item.others.length > 0 && <> {i18n.t("newsWeather.Weather.takozh")} {item.others.join(", ")}</>}
      </SettingsCycleText>
    </SettingsItemHint>
  );
};
