// Виправлення пошукового запиту: не та розкладка («ht;bv» → «режим») і описки («декоротор» → «декоратор»).
// Здогадки звіряємо зі словами, які справді є там, де шукаємо, тож зайвого не вигадуємо.

const KEYS = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`\\";
const SHIFTED = { "{": "[", "}": "]", ":": ";", '"': "'", "<": ",", ">": ".", "~": "`", "|": "\\" };
// Літери тих самих клавіш по порядку KEYS
const LAYOUTS = [
  "йцукенгшщзхїфівапролджєячсмитьбю'ґ", // українська
  "йцукенгшщзхъфывапролджэячсмитьбюё\\", // російська
  "йцукенгшўзх'фывапролджэячсмітьбюё\\", // білоруська
  ";ςερτυθιοπ[]ασδφγηξκλ΄'ζχψωβνμ,.`\\", // грецька
];

const TO_LOCAL = LAYOUTS.map((letters) => new Map([...KEYS].map((key, i) => [key, letters[i]])));
const TO_LATIN = LAYOUTS.map((letters) => new Map([...letters].map((letter, i) => [letter, KEYS[i]])));

/** Те саме слово, ніби його набрали в іншій розкладці (в обидва боки). Слово — малими літерами. */
export const layoutVariants = (word) => {
  const out = new Set();
  TO_LOCAL.forEach((map) => out.add([...word].map((c) => map.get(SHIFTED[c] || c) ?? c).join("")));
  // Назад — лише якщо все слово лягає на клавіші цієї розкладки
  TO_LATIN.forEach((map) => {
    if ([...word].every((c) => map.has(c) || /[\d-]/.test(c))) out.add([...word].map((c) => map.get(c) ?? c).join(""));
  });
  out.delete(word);
  return [...out];
};

// Скільки описок пробачаємо: у коротких словах жодної, інакше «тон» стало б «фон»
const allowedTypos = (length) => (length < 4 ? 0 : length < 8 ? 1 : 2);

/**
 * Найменша кількість описок (заміна, пропуск, зайва літера, переставлені сусідні) між word і token
 * або його початком — людина могла ще не дописати слово. Повертає { distance, end }.
 */
export const typoDistance = (word, token) => {
  const a = [...word];
  const b = [...token];
  let before = [];
  let prev = b.map((_, j) => j).concat(b.length);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const same = a[i - 1] === b[j - 1];
      let best = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, before[j - 2] + 1);
      row.push(best);
    }
    before = prev;
    prev = row;
  }
  let end = b.length;
  prev.forEach((distance, j) => {
    if (distance < prev[end]) end = j;
  });
  return { distance: prev[end], end };
};

/** Слова тексту з кількістю повторів. */
export const collectVocabulary = (texts) => {
  const words = new Map();
  texts.forEach((text) => {
    (text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}']*/gu) || []).forEach((w) => words.set(w, (words.get(w) || 0) + 1));
  });
  return words;
};

const TYPO_OPTIONS = 4;

const typoOptions = (word, vocabulary) => {
  const max = allowedTypos([...word].length);
  if (!max) return [];
  const found = new Map();
  vocabulary.forEach((count, token) => {
    if ([...token].length < [...word].length - max) return;
    const { distance, end } = typoDistance(word, token);
    if (distance > max) return;
    const text = [...token].slice(0, end).join("");
    const known = found.get(text);
    if (!known) found.set(text, { text, distance, count, start: token[0] === word[0] });
    else known.count += count;
  });
  return [...found.values()]
    .sort((x, y) => x.distance - y.distance || y.start - x.start || y.count - x.count)
    .slice(0, TYPO_OPTIONS);
};

const MAX_GUESSES = 12;

/**
 * Можливі виправлення запиту — від найімовірнішого. words — слова запиту малими літерами.
 * Слово, яке й так є в текстах, лишається собою; якщо хоч одне не розпізнали — порожній список.
 */
export const correctWords = (words, vocabulary) => {
  const has = (word) => {
    for (const token of vocabulary.keys()) if (token.includes(word)) return true;
    return false;
  };
  const options = words.map((word) => {
    const list = [];
    if (has(word)) list.push({ text: word, cost: 0 });
    const variants = layoutVariants(word);
    variants.filter(has).forEach((text) => list.push({ text, cost: 1 }));
    if (list.length) return list;
    typoOptions(word, vocabulary).forEach((o) => list.push({ text: o.text, cost: 1 + o.distance }));
    variants.forEach((v) =>
      typoOptions(v, vocabulary).forEach((o) => list.push({ text: o.text, cost: 2 + o.distance })),
    );
    return list.sort((x, y) => x.cost - y.cost).slice(0, TYPO_OPTIONS);
  });

  let guesses = [{ words: [], cost: 0 }];
  for (const list of options) {
    guesses = guesses
      .flatMap((g) => list.map((o) => ({ words: [...g.words, o.text], cost: g.cost + o.cost })))
      .sort((x, y) => x.cost - y.cost)
      .slice(0, MAX_GUESSES);
  }
  const typed = words.join(" ");
  const seen = new Set([typed]);
  return guesses
    .map((g) => g.words)
    .filter((g) => g.length && !seen.has(g.join(" ")) && seen.add(g.join(" ")));
};
