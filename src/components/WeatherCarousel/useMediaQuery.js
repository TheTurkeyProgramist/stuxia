import { useState, useEffect } from "react";

/* Ряд із заголовком «Погода» над картками.
   З 768px пошук міст — бокова панель зліва від карток, на телефоні — випадаючий список над ними */
export const WIDE_WEATHER_ROW_QUERY = "(min-width: 768px)";

export const useMediaQuery = (query) => {
  const getMatch = () =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(query).matches
      : false;
  const [matches, setMatches] = useState(getMatch);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener?.("change", onChange);
    return () => mql.removeEventListener?.("change", onChange);
  }, [query]);
  return matches;
};
