// Яке сьогодні лого «Стихії»: пора року, свято, новорічна гірлянда й події Місяця.
import { festiveEventsOn, isChristmasSeason } from "./festiveCalendar.js";
import { MOON_DATA } from "./logoMoonData.js";
import { unpackMoonEvents } from "./logoMoonPack.js";
import { getSeason } from "./sceneSeasons.js";

// Кілька подій в один день: затемнення важливіше за саму повню чи молодик
const RANK = ["solar", "lunar", "lunarPart", "lunarPale", "super", "full", "new"];

let events = null;
/** Подія Місяця в календарний день date (за часом пристрою) або null. */
export const moonEventOn = (date) => {
  events ||= unpackMoonEvents(MOON_DATA);
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
  const today = events.filter((e) => e.time >= start && e.time < end).map((e) => e.kind);
  return RANK.find((kind) => today.includes(kind)) || null;
};

// Пори року на південь від екватора навпаки. Місце відвідувача шапка не знає — судимо за часовим поясом
const SOUTH =
  /^(Australia|Antarctica)\/|^Pacific\/(Auckland|Chatham|Fiji|Noumea|Tongatapu|Apia|Tahiti|Rarotonga)|^America\/(Argentina|Buenos_Aires|Sao_Paulo|Santiago|Montevideo|Asuncion|La_Paz|Lima|Punta_Arenas|Campo_Grande|Cuiaba|Bahia|Recife)|^Africa\/(Johannesburg|Harare|Maputo|Lusaka|Windhoek|Gaborone|Maseru|Mbabane|Blantyre|Luanda|Lubumbashi)|^Indian\/(Antananarivo|Mauritius|Reunion|Mayotte|Comoro)|^Atlantic\/(Stanley|South_Georgia)/;
export const isSouthern = (timeZone) => SOUTH.test(timeZone || "");

export const logoLook = (date, { isShown, southern = false } = {}) => ({
  season: getSeason(date, southern),
  garland: isChristmasSeason(date),
  event: festiveEventsOn(date, isShown)[0] || null,
  moon: moonEventOn(date),
});
