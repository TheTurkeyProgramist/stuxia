/* global console */
// Пакує авторські треки стихій у файли .turkey: це справжні аудіофайли (Ogg Opus) з правилами «живого звуку» в тезі TURKEY.
// Запуск: bun scripts/build-turkey.mjs
// Читає src/mp3/<id>.opus, пише src/mp3/<id>.turkey (потрібен ffmpeg). Самі .opus не змінює.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { TURKEY_TAG, TURKEY_VERSION, normalizeTurkey, parseTurkeyFile, serializeTurkey } from "../src/utils/turkey/turkeyFormat.js";

const DIR = path.resolve(import.meta.dirname, "../src/mp3");

// Правила: як саме кожна стихія змінюється за порою доби, року та фазою Місяця
const TRACKS = {
  viter: {
    name: "Вітер · Підйом у Карпатах",
    description: "Вдень повітряний і світлий, уночі глухіший і повільніший; взимку приглушений, влітку яскравий.",
    daypart: {
      night: { gain: -2, rate: 0.985, lowpass: 5000 },
      dawn: { highpass: 80, highShelf: 1 },
      day: { highShelf: 2 },
      dusk: { lowShelf: 1, lowpass: 9000 },
    },
    season: {
      winter: { lowpass: 6500, rate: 0.99 },
      spring: { highShelf: 1.5 },
      summer: { highShelf: 2 },
      autumn: { lowShelf: 1, rate: 0.99 },
    },
    moon: { new: { gain: -2 }, full: { highShelf: 2 } },
  },
  voda: {
    name: "Вода · Давній океан",
    description: "Уночі глибша й темніша; на новий і повний місяць — припливи: низи міцнішають.",
    daypart: {
      night: { gain: -2, lowpass: 3500, lowShelf: 2 },
      dawn: { highShelf: 1 },
      day: { highShelf: 1.5 },
      dusk: { lowShelf: 1.5 },
    },
    season: {
      winter: { lowpass: 5000, rate: 0.98 },
      summer: { highShelf: 2 },
      autumn: { lowShelf: 1 },
    },
    moon: { new: { lowShelf: 3 }, full: { lowShelf: 2, highShelf: 2 } },
  },
  vohon: {
    name: "Вогонь · Дракон у диму",
    description: "Уночі яскравіший і гучніший, удень стриманіший; взимку теплий і близький, влітку далекий.",
    daypart: {
      night: { gain: 1, lowShelf: 2, highShelf: 1 },
      dawn: { lowShelf: 1 },
      day: { gain: -1, lowpass: 8000 },
      dusk: { gain: 0.5, lowShelf: 2 },
    },
    season: {
      winter: { gain: 1.5, lowShelf: 2 },
      summer: { gain: -2, lowpass: 7000 },
      autumn: { lowShelf: 1.5 },
    },
    moon: { new: { gain: 0.5 } },
  },
  zemlia: {
    name: "Земля · Динозаври й індики",
    description: "Уночі глибша й повільніша; восени найтепліша й низька, узимку приглушена.",
    daypart: {
      night: { lowpass: 3000, lowShelf: 3, rate: 0.98 },
      dawn: { highShelf: 0.5 },
      day: {},
      dusk: { lowShelf: 1.5 },
    },
    season: {
      winter: { lowpass: 4500, gain: -1 },
      spring: { highShelf: 1 },
      autumn: { lowShelf: 2.5, rate: 0.985 },
    },
    moon: { new: { lowShelf: 3, gain: -1 } },
  },
  porozhnecha: {
    name: "Порожнеча · Наближення невідомості",
    description: "Удень майже стихає, уночі наростає; найсильніша на новий місяць, а на повний — холодна й тонка.",
    daypart: {
      night: { lowShelf: 3, gain: 1 },
      dawn: { lowShelf: 1.5 },
      day: { gain: -3, lowpass: 5000 },
      dusk: { lowShelf: 2, gain: 0.5 },
    },
    season: {
      winter: { lowpass: 4000, rate: 0.98 },
      autumn: { lowShelf: 1.5 },
    },
    moon: { new: { gain: 2, lowShelf: 4, rate: 0.97 }, full: { highShelf: 3, highpass: 100 } },
  },
};

const MB = (n) => (n / 1024 / 1024).toFixed(2);

for (const [id, rules] of Object.entries(TRACKS)) {
  const src = path.join(DIR, id + ".opus");
  const out = path.join(DIR, id + ".turkey");
  const turkey = { turkey: TURKEY_VERSION, author: "TheTurkeyStudio", intensity: 1, ...rules };
  const checked = normalizeTurkey(turkey);
  if (!checked.ok || checked.warnings.length) throw new Error(id + ": " + [...checked.errors, ...checked.warnings].join("; "));

  // Перепаковка БЕЗ перекодування: звук той самий, лише додаємо теги. Результат — справжній Ogg Opus
  execFileSync(
    "ffmpeg",
    [
      "-y", "-loglevel", "error", "-i", src, "-map", "0:a", "-c:a", "copy", "-map_metadata", "-1",
      "-metadata", "TITLE=" + rules.name,
      "-metadata", "ARTIST=TheTurkeyStudio",
      "-metadata", TURKEY_TAG + "=" + serializeTurkey(turkey),
      "-f", "opus", out,
    ],
    { stdio: "inherit" },
  );

  // Перевірка 1: наш розбір читає правила й віддає аудіо
  const back = parseTurkeyFile(fs.readFileSync(out));
  if (!back.ok || back.warnings.length) throw new Error(id + ": " + [...back.errors, ...back.warnings].join("; "));
  if (JSON.stringify(back.value) !== JSON.stringify(checked.value)) throw new Error(id + ": правила в файлі відрізняються від заданих");
  // Перевірка 2: це справді аудіо — ffmpeg декодує його до кінця без помилок
  execFileSync("ffmpeg", ["-v", "error", "-i", out, "-f", "null", "-"], { stdio: "inherit" });
  console.log(id + ".turkey  " + MB(fs.statSync(out).size) + " МБ  (звук незмінний, " + MB(fs.statSync(src).size) + " МБ)");
}
