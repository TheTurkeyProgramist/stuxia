// Письмо ручкою: нові літери в полі проступають зліва направо за кінчиком пера чи пензлика.
// Окрему літеру в <input> сховати не можна, тож на частку секунди поверх поля лягає його точна
// копія, де ще не написаний шматок закрито маскою, а власний напис поля стає прозорим.

const MAX_LENGTH = 2000; // у дуже довгому тексті копія дорожча за красу
const CATCH_UP_MS = 85; // перо наздоганяє друк експоненційно…
const MIN_SPEED = 0.09; // …але не повільніше за стільки px/мс
const LIFT_MS = 420; // скільки перо висить над полем, коли друк спинився

const TEXT_TYPES = new Set(["text", "search", "url", "tel"]);
const canWrite = (el) =>
  (el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && TEXT_TYPES.has(el.type))) && !el.readOnly;

const COPIED = [
  "font-family", "font-size", "font-weight", "font-style", "font-stretch", "font-size-adjust", "font-kerning",
  "font-feature-settings", "text-rendering", "line-height", "letter-spacing", "word-spacing", "text-transform", "text-align",
  "text-indent", "tab-size", "direction", "padding-top", "padding-right", "padding-bottom", "padding-left",
  "border-top-width", "border-right-width", "border-bottom-width", "border-left-width",
];

const noMotion = () =>
  document.documentElement.hasAttribute("data-animations-off") ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Скільки px перо проходить за кадр
export const penStep = (left, dt) => Math.min(left, Math.max(left * (1 - Math.exp(-dt / CATCH_UP_MS)), MIN_SPEED * dt));

export const listenSkinPen = (skin) => {
  let run = null; // те, що зараз пишеться
  let before = null; // де стояв курсор перед набором
  let frame = 0;
  let liftTimer = 0;
  const pen = document.createElement("skin-pen");
  pen.className = `skin-pen skin-pen-${skin}`;
  pen.setAttribute("aria-hidden", "true");
  pen.setAttribute("data-decorator-ignore", "true");

  const removePen = () => {
    clearTimeout(liftTimer);
    pen.remove();
  };
  // Напис повертається самому полю
  const finish = (lift = false) => {
    cancelAnimationFrame(frame);
    if (run) {
      run.el.removeAttribute("data-skin-writing");
      run.copy.remove();
      run = null;
    }
    clearTimeout(liftTimer);
    if (!lift) removePen();
    else {
      pen.dataset.lift = "";
      liftTimer = setTimeout(removePen, LIFT_MS);
    }
  };

  const makeCopy = (el) => {
    const style = getComputedStyle(el);
    const multiline = el instanceof HTMLTextAreaElement;
    const copy = document.createElement("skin-pen");
    copy.className = "skin-pen-copy";
    copy.setAttribute("aria-hidden", "true");
    copy.setAttribute("data-decorator-ignore", "true");
    COPIED.forEach((prop) => copy.style.setProperty(prop, style.getPropertyValue(prop), "important"));
    copy.style.setProperty("color", style.color, "important");
    if (multiline) copy.dataset.multiline = "";
    // Поле, довше за рядок, прокручується від початку, хоч би як був вирівняний текст
    else if (el.scrollWidth <= el.clientWidth && style.textAlign === "center") copy.style.justifyContent = "center";
    else if (el.scrollWidth <= el.clientWidth && /right|end/.test(style.textAlign) && style.direction !== "rtl") copy.style.justifyContent = "flex-end";
    const text = document.createElement("skin-pen");
    text.className = "skin-pen-text";
    text.style.setProperty("font-family", style.fontFamily, "important");
    // В однорядковому полі браузер бере власну висоту рядка шрифту
    if (!multiline) copy.style.setProperty("line-height", "normal", "important");
    copy.append(text);
    document.body.append(copy);
    return { copy, text, rtl: style.direction === "rtl" };
  };

  const place = () => {
    const { el, copy, text } = run;
    const box = el.getBoundingClientRect();
    copy.style.left = `${box.left}px`;
    copy.style.top = `${box.top}px`;
    copy.style.width = `${el.offsetWidth - (copy.dataset.multiline === "" ? el.offsetWidth - el.clientWidth - el.clientLeft * 2 : 0)}px`;
    copy.style.height = `${el.offsetHeight}px`;
    text.style.transform = `translate(${-el.scrollLeft}px, ${-el.scrollTop}px)`;
  };

  // Рядок, на якому стоїть перо, у координатах тексту копії
  const measure = () => {
    const { text, from, to, rtl } = run;
    const range = document.createRange();
    range.setStart(text.firstChild, from);
    range.setEnd(text.firstChild, to);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0);
    const rect = rects.at(-1);
    if (!rect) return false;
    const base = text.getBoundingClientRect();
    const start = (rtl ? rect.right : rect.left) - base.left;
    const line = { top: rect.top - base.top, height: rect.height };
    // Той самий рядок — перо пише далі, новий — починає з його краю
    if (run.line === undefined || Math.abs(run.line.top - line.top) > 2) run.x = start;
    run.line = line;
    run.end = (rtl ? rect.left : rect.right) - base.left;
    return true;
  };

  const draw = () => {
    const { text, x, end, line, rtl } = run;
    const hole = Math.abs(end - x) + 12; // хвостик останньої літери виступає за її межі
    const from = rtl ? x - hole : x;
    const mask = `linear-gradient(${rtl ? 270 : 90}deg, transparent, #000 5px)`;
    text.style.maskImage = `linear-gradient(#000, #000), ${mask}`;
    text.style.maskPosition = `0 0, ${from}px ${line.top - 6}px`;
    text.style.maskSize = `100% 100%, ${hole}px ${line.height + 12}px`;
    const base = text.getBoundingClientRect();
    // Рука ходить угору-вниз, поки пише
    const sway = Math.sin(x * 0.55) * line.height * 0.13;
    pen.style.transform = `translate(${base.left + x}px, ${base.top + line.top + line.height * 0.62 + sway}px)`;
  };

  const tick = (now) => {
    const { el, value } = run;
    // Сайт сам змінив поле, його закрили чи покинули — нічого не вдаємо
    if (!el.isConnected || el.value !== value || document.activeElement !== el) return finish();
    const dt = Math.min(48, now - run.time);
    run.time = now;
    place();
    const left = Math.abs(run.end - run.x);
    run.x += Math.sign(run.end - run.x) * penStep(left, dt);
    draw();
    if (Math.abs(run.end - run.x) < 0.5) return finish(true);
    frame = requestAnimationFrame(tick);
    return undefined;
  };

  const onBeforeInput = (e) => {
    before = canWrite(e.target) ? { el: e.target, start: e.target.selectionStart } : null;
  };
  const onInput = (e) => {
    const el = e.target;
    const typed = before?.el === el && /^insert(Text|FromPaste|LineBreak)$/.test(e.inputType || "") && !e.isComposing;
    if (!typed || el.value.length > MAX_LENGTH || noMotion()) {
      if (run) finish();
      return;
    }
    const to = el.selectionEnd;
    if (to <= before.start || el.value.slice(before.start, to).trim() === "") {
      // Пробіл чи новий рядок: писати нічого, але розпочате слово дописуємо
      if (!run || run.el !== el) return;
    }
    cancelAnimationFrame(frame);
    if (run && run.el !== el) finish();
    if (!run) {
      run = { el, ...makeCopy(el), time: performance.now() };
      el.setAttribute("data-skin-writing", "");
    }
    // Курсор переставили в інше місце — перо переноситься туди, а не дописує з попереднього
    if (run.to !== before.start) run.line = undefined;
    run.value = el.value;
    run.from = before.start;
    run.to = to;
    run.text.textContent = el.value;
    place();
    if (!measure()) {
      finish(true);
      return;
    }
    clearTimeout(liftTimer);
    delete pen.dataset.lift;
    if (!pen.isConnected) document.body.append(pen);
    draw();
    frame = requestAnimationFrame(tick);
  };

  document.addEventListener("beforeinput", onBeforeInput, true);
  document.addEventListener("input", onInput, true);
  return () => {
    document.removeEventListener("beforeinput", onBeforeInput, true);
    document.removeEventListener("input", onInput, true);
    finish();
  };
};
