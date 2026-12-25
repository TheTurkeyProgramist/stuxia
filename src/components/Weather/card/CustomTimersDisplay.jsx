import { useState, useEffect } from "react";
import i18n from "../../../i18n/i18n.js";
import { TimerList, TimerCard } from "./styles/tabStyles.js";

export const CustomTimersDisplay = ({ customDays, cardId }) => {
  const [now, setNow] = useState(new Date());
  const myEvents = customDays.filter(d => d.cardId === 'all' || d.cardId === cardId);
  const hasEvents = myEvents.length > 0;
  useEffect(() => {
    if (!hasEvents) return undefined;
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, [hasEvents]);

  if (!hasEvents) return null;

  return (
    <TimerList>
      {myEvents.map(ev => {
        const evStart = new Date(`${ev.date}T${ev.time}:00`);
        const evEnd = new Date(evStart.getTime());
        if (ev.durationUnit === "days") evEnd.setDate(evEnd.getDate() + ev.duration);
        else evEnd.setHours(evEnd.getHours() + ev.duration);
        
        const diffToStart = evStart - now;
        const diffToEnd = evEnd - now;

        if (diffToEnd <= 0) return null; // past event, auto delete could be handled here or redux

        const formatDiff = (ms) => {
          const d = Math.floor(ms / (1000 * 60 * 60 * 24));
          const h = Math.floor((ms / (1000 * 60 * 60)) % 24);
          const m = Math.floor((ms / 1000 / 60) % 60);
          const s = Math.floor((ms / 1000) % 60);
          return i18n.t("newsWeather.Weather.dni", { d: d, v1: String(h).padStart(2,'0'), v2: String(m).padStart(2,'0'), v3: String(s).padStart(2,'0') });
        };

        return (
          <TimerCard key={ev.id}>
            {ev.reason}: {diffToStart > 0 ? i18n.t("newsWeather.Weather.doPodii", { v0: formatDiff(diffToStart) }) : i18n.t("newsWeather.Weather.podiiaTryvatymeShche", { v0: formatDiff(diffToEnd) })}
          </TimerCard>
        );
      })}
    </TimerList>
  );
};
