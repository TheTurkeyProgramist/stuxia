/* global fetch, URL, URLSearchParams, AbortSignal, setTimeout, console */
// Назви областей мовами, яких немає в Natural Earth → public/astro/regions-<мова>.json.
//   bun scripts/build-region-names.mjs   (після build-eclipse-map.mjs; межі й затемнення не перераховує)
// Джерела за чергою: Wikidata → Unicode CLDR → заголовок статті Вікіпедії → region-names-extra.json
// (дописано вручну) → місцева назва. Кирилицею (be, bg) у кінці має не лишитись латиниці.
import { readFileSync, writeFileSync } from "node:fs";

export const LANGS = ["be", "bg", "cs", "ro", "lt", "fi", "so", "qu"];
const OUT = new URL("../public/astro/", import.meta.url);
const regions = JSON.parse(readFileSync(new URL("./eclipse-regions.json", import.meta.url), "utf8"));
const extra = JSON.parse(readFileSync(new URL("./region-names-extra.json", import.meta.url), "utf8"));

const sparql = async (query) => {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch("https://query.wikidata.org/sparql", {
      method: "POST",
      headers: { "User-Agent": "eclipse-map-build/1.0", Accept: "application/sparql-results+json" },
      body: new URLSearchParams({ query }),
      signal: AbortSignal.timeout(60000),
    });
    if (res.ok) return (await res.json()).results.bindings;
    const pause = Number(res.headers.get("retry-after")) || 5;
    if (attempt >= 3 || pause > 60) throw new Error(`Wikidata ${res.status}, просить паузу ${pause} с`);
    await new Promise((r) => setTimeout(r, pause * 1000));
  }
};
const idOf = (uri) => uri.split("/").pop();
const ids = [...new Set(regions.map((r) => r.q).filter((q) => /^Q\d+$/.test(q)))];

const loadLabels = async () => {
  const langs = [...LANGS, "be-tarask"].map((l) => `"${l}"`).join(",");
  const rows = await sparql(`SELECT ?i ?l WHERE { VALUES ?i { ${ids.map((q) => `wd:${q}`).join(" ")} } ?i owl:sameAs?/rdfs:label ?l . FILTER(LANG(?l) IN (${langs})) }`);
  const out = {};
  for (const { i, l } of rows) (out[idOf(i.value)] ??= {})[l["xml:lang"]] = l.value;
  return out;
};

const loadCldr = async (lang) => {
  const res = await fetch(`https://raw.githubusercontent.com/unicode-org/cldr/main/common/subdivisions/${lang}.xml`, { signal: AbortSignal.timeout(45000) });
  if (res.status === 404) return new Map(); // такої мови в CLDR немає (кечуа)
  if (!res.ok) throw new Error(`CLDR ${lang} ${res.status}`);
  return new Map([...(await res.text()).matchAll(/<subdivision type="(\w+)"[^>]*>([^<]+)</g)].map((m) => [m[1], m[2].replaceAll("&apos;", "'").replaceAll("&amp;", "&")]));
};

const loadTitles = async (need) => {
  const out = {};
  for (let i = 0; i < need.length; i += 300) {
    const rows = await sparql(`SELECT ?i ?a ?n WHERE { VALUES ?i { ${need.slice(i, i + 300).map((q) => `wd:${q}`).join(" ")} } ?a schema:about ?i ; schema:name ?n . FILTER(REGEX(STR(?a), "^https://(${LANGS.join("|")})\\\\.wikipedia")) }`);
    for (const { i: q, a, n } of rows) (out[idOf(q.value)] ??= {})[a.value.slice(8).split(".")[0]] = n.value;
  }
  return out;
};

// Уточнення «Bay, Somalia» чи «Kamdenas (Londonas)» зайве: країна й так підписана поруч
const tidy = (name) => name.replace(/ \([^)]*\)?$/, "").replace(/^([^,]+), (?!D\.C\.)\p{Lu}[^\s,]*( [^\s,]+)?$/u, "$1").replace(/[\s,]+$/, "");

const [labels, ...cldr] = await Promise.all([loadLabels(), ...LANGS.map(loadCldr)]);
const known = (r, lang, i) =>
  labels[r.q]?.[lang] || (lang === "be" && labels[r.q]?.["be-tarask"]) || cldr[i].get(r.code.replace("-", "").toLowerCase());
const titles = await loadTitles(ids.filter((q) => regions.some((r) => r.q === q && LANGS.some((l, i) => !known(r, l, i)))));

for (const [i, lang] of LANGS.entries()) {
  const cyrillic = lang === "be" || lang === "bg";
  let local = 0; // назва місцева: у чеській, румунській чи фінській вона часто так і пишеться (Devon)
  const names = regions.map((r) => {
    const options = [known(r, lang, i), titles[r.q]?.[lang], extra[lang]?.[`${r.iso}|${r.uk}`]];
    // У Wikidata трапляються білоруські й болгарські підписи латиницею — такі пропускаємо
    const own = options.find((n) => n && !(cyrillic && /[A-Za-z]{4}/.test(n)));
    if (!own) local++;
    return tidy(own || r.name || r.en || "");
  });
  const latin = cyrillic ? names.filter((n) => /[A-Za-z]{4}/.test(n)) : [];
  writeFileSync(new URL(`regions-${lang}.json`, OUT), JSON.stringify(names));
  console.log(`${lang}: з джерел і файлу ${names.length - local} з ${names.length}${latin.length ? `, латиницею: ${latin.join("; ")}` : ""}`);
}
