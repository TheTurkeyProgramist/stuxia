// Стислий запис подій Місяця: літера виду + хвилини від 1970 року в системі числення 36.
// Види: new — молодик, full — повня, super — супермісяць, solar — сонячне затемнення,
// lunar / lunarPart / lunarPale — повне, часткове й півтіньове місячне затемнення.
const CODES = { new: "N", full: "F", super: "S", solar: "O", lunar: "T", lunarPart: "P", lunarPale: "H" };
const KINDS = Object.fromEntries(Object.entries(CODES).map(([kind, code]) => [code, kind]));
const MIN = 60000;

const kindOf = (e) => {
  if (e.kind === "full") return e.isSuper ? "super" : "full";
  if (e.kind === "lunar") return { total: "lunar", partial: "lunarPart" }[e.type] || "lunarPale";
  return CODES[e.kind] ? e.kind : null;
};

/** Події астрокалендаря → [{ kind, time }]; ретроградний Меркурій лого не стосується. */
export const moonEvents = (calendar) =>
  calendar.map((e) => ({ kind: kindOf(e), time: Math.round(e.date.getTime() / MIN) * MIN })).filter((e) => e.kind);

export const packMoonEvents = (events) => events.map((e) => CODES[e.kind] + (e.time / MIN).toString(36)).join("");

export const unpackMoonEvents = (text) =>
  [...text.matchAll(/([A-Z])([a-z0-9]+)/g)].map(([, code, time]) => ({ kind: KINDS[code], time: parseInt(time, 36) * MIN }));
