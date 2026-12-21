import { useEffect, useState } from "react";

const dayOf = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Сьогоднішня дата, що сама змінюється опівночі (перевірка раз на хвилину). */
export const useToday = () => {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => {
      const now = new Date();
      setToday((prev) => (dayOf(prev) === dayOf(now) ? prev : now));
    }, 60_000);
    return () => clearInterval(id);
  }, []);
  return today;
};

/** «25 грудня» мовою сайту. */
export const formatDayMonth = (dateOrYmd, lang) => {
  const date =
    typeof dateOrYmd === "string"
      ? new Date(Number(dateOrYmd.slice(0, 4)), Number(dateOrYmd.slice(5, 7)) - 1, Number(dateOrYmd.slice(8, 10)))
      : dateOrYmd;
  try {
    return new Intl.DateTimeFormat(lang, { day: "numeric", month: "long" }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
};
