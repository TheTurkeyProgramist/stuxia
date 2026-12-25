import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import styled from "styled-components";
import { isSelectable } from "./decoratorDom";
import { clamp, closeUpScale, fixedTop, placeView, stepScale, topFor } from "./decoratorCamera";
import i18n from "../../i18n/i18n.js";

// «Наживо»: зменшена копія сторінки просто в Декораторі. Це знімок DOM в окремому iframe без скриптів:
// другий екземпляр сайту не запускається (ні музики, ні запитів), а стилі, :hover і медіазапити — справжні,
// бо iframe має ширину вікна. CSS правок оновлюється одразу, сам знімок — після збереження змін
// у шаблон або кнопкою «Оновити». «Камера» (decoratorCamera.js) показує вибраний елемент зблизька:
// сторінка лишається завширшки з вікно, збільшується лише її зображення.
const Stage = styled.div`
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background: var(--d-bg);
  iframe {
    position: absolute;
    top: 0;
    left: 0;
    /* App.css обмежує всі iframe шириною контейнера, а тут потрібна ширина вікна */
    max-width: none;
    border: 0;
    transform-origin: 0 0;
    opacity: ${(p) => (p.$ready ? 1 : 0)};
    transition: opacity 0.15s;
  }
`;

const Frame = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  box-sizing: border-box;
  display: none;
  pointer-events: none;
  border: ${(p) => (p.$hover ? "1px dashed" : "2px solid")} var(--d-accent);
  border-radius: 3px;
  background: ${(p) => (p.$hover ? "rgba(var(--d-accent-rgb), 0.12)" : "none")};
`;

const STYLE_WAIT_MS = 3000;
const FLY_MS = 280;
const RESIZE_PAUSE_MS = 120;
const DRAG_START_PX = 4;
const prefersNoMotion = () =>
  document.documentElement.hasAttribute("data-animations-off") ||
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const EMBEDS = new Set(["IFRAME", "OBJECT", "EMBED", "AUDIO"]);

const copyAttributes = (from, to) => {
  [...from.attributes].forEach(({ name, value }) => to.setAttribute(name, value));
};

// Усі таблиці стилів у тому самому порядку. Правила <style> беремо з CSSOM:
// styled-components у збірці додає їх без тексту всередині тега
const copyStyles = (doc) => {
  const pending = [];
  const addStyle = (sheet) => {
    const style = doc.createElement("style");
    if (sheet.media?.mediaText) style.media = sheet.media.mediaText;
    style.textContent = [...sheet.cssRules].map((rule) => rule.cssText).join("\n");
    doc.head.append(style);
  };
  [...document.styleSheets].forEach((sheet) => {
    if (sheet.disabled || sheet.ownerNode?.closest?.("[data-decorator-modal]")) return;
    if (sheet.ownerNode?.tagName === "LINK") {
      const link = doc.importNode(sheet.ownerNode, false);
      pending.push(
        new Promise((resolve) => {
          link.onload = resolve;
          link.onerror = resolve;
        }),
      );
      doc.head.append(link);
      return;
    }
    try {
      addStyle(sheet);
    } catch {
      /* таблиця з чужого домену — її правила прочитати не можна */
    }
  });
  (document.adoptedStyleSheets || []).forEach(addStyle);
  // Власні шрифти, додані через FontFace
  document.fonts?.forEach?.((font) => {
    try {
      doc.fonts.add(font);
    } catch {
      /* шрифт уже є в таблиці стилів */
    }
  });
  return Promise.race([Promise.all(pending), new Promise((resolve) => setTimeout(resolve, STYLE_WAIT_MS))]);
};

// Копія без поведінки: порядок і назви тегів ті самі, тож селектори Декоратора збігаються
const cloneTree = (source, doc, link, after) => {
  const copy = doc.importNode(source, false);
  if (source.nodeType !== Node.ELEMENT_NODE) return copy;
  link(source, copy);
  // Сама модалка й плаваючі плашки Декоратора — не частина сайту
  if (
    source.hasAttribute("data-decorator-modal") ||
    (source.getAttribute("data-decorator-ignore") === "true" && getComputedStyle(source).position === "fixed")
  ) {
    copy.setAttribute("style", "display: none !important");
    return copy;
  }
  const tag = source.tagName;
  if (tag === "SCRIPT") {
    copy.removeAttribute("src");
    copy.type = "text/plain";
    return copy;
  }
  if (tag === "STYLE") return copy; // правила вже скопійовано в head
  if (EMBEDS.has(tag)) {
    ["src", "srcdoc", "data", "autoplay"].forEach((name) => copy.removeAttribute(name));
    return copy;
  }
  if (tag === "VIDEO") {
    copy.removeAttribute("autoplay");
    copy.muted = true;
    copy.preload = "metadata";
    const time = source.currentTime;
    if (time) copy.addEventListener("loadedmetadata", () => (copy.currentTime = time), { once: true });
  }
  if (tag === "CANVAS" && source.width && source.height) {
    try {
      copy.getContext("2d").drawImage(source, 0, 0);
    } catch {
      /* порожнє або недоступне полотно */
    }
  }
  if (tag === "INPUT" && !["password", "file"].includes(source.type)) {
    copy.value = source.value;
    copy.checked = source.checked;
  }
  source.childNodes.forEach((child) => copy.append(cloneTree(child, doc, link, after)));
  if (tag === "TEXTAREA" || tag === "SELECT") copy.value = source.value;
  if (source.scrollTop || source.scrollLeft) {
    const { scrollTop, scrollLeft } = source;
    after.push(() => copy.scrollTo({ top: scrollTop, left: scrollLeft, behavior: "instant" }));
  }
  return copy;
};

const firstTextNode = (el) => {
  const walker = el.ownerDocument.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) return walker.currentNode;
  return null;
};

// Чи є під курсором власна прокрутка (список, карусель), яка ще може рухатися в цей бік
const scrollsInside = (el, dx, dy) => {
  for (let p = el; p && p !== p.ownerDocument.body && p !== p.ownerDocument.documentElement; p = p.parentElement) {
    const style = p.ownerDocument.defaultView.getComputedStyle(p);
    const canY = dy && /auto|scroll/.test(style.overflowY) && (dy > 0 ? p.scrollTop + p.clientHeight < p.scrollHeight - 1 : p.scrollTop > 0);
    const canX = dx && /auto|scroll/.test(style.overflowX) && (dx > 0 ? p.scrollLeft + p.clientWidth < p.scrollWidth - 1 : p.scrollLeft > 0);
    if (canY || canX) return true;
  }
  return false;
};

const maxScrollOf = (win, size) => Math.max(0, (win.document.documentElement?.scrollHeight || 0) - size.height);

// Закріплений елемент (шапка сайту) не рухається разом зі сторінкою
const isFixed = (el) => {
  for (let p = el; p; p = p.parentElement) {
    if (p.ownerDocument.defaultView.getComputedStyle(p).position === "fixed") return true;
  }
  return false;
};

// Елемент може ховатися у внутрішній прокрутці. Не scrollIntoView: той зсунув би й саму модалку
const revealInside = (el) => {
  const { body, documentElement } = el.ownerDocument;
  for (let p = el.parentElement; p && p !== body && p !== documentElement; p = p.parentElement) {
    const scrollable = p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1;
    if (!scrollable || !/auto|scroll/.test(p.ownerDocument.defaultView.getComputedStyle(p).overflow)) continue;
    const a = el.getBoundingClientRect();
    const b = p.getBoundingClientRect();
    if (a.top < b.top || a.bottom > b.bottom) p.scrollTop += a.top - b.top - Math.max(0, (b.height - a.height) / 2);
    if (a.left < b.left || a.right > b.right) p.scrollLeft += a.left - b.left - Math.max(0, (b.width - a.width) / 2);
  }
};

/**
 * css — правки вибраного елемента; text — його власний текст; relative — 3D потребує точки відліку;
 * version — змінилося, отже знімок треба зробити заново; closeUp — елемент зблизька чи вся сторінка;
 * zoom — кроки кнопок «+» і «−» від автоматичного масштабу.
 */
const DecoratorLive = ({ target, hovered, css, text, relative, version, closeUp, zoom, onSelect, onHover }) => {
  const stageRef = useRef(null);
  const frameRef = useRef(null);
  const targetBox = useRef(null);
  const hoverBox = useRef(null);
  const copies = useRef(new WeakMap()); // елемент сайту → копія
  // Камера: масштаб і лівий верхній кут видимої частини в координатах сторінки; goal — куди вона летить
  const cam = useRef({ scale: 0, left: 0, top: 0 });
  const goal = useRef(null);
  const [size, setSize] = useState(null);
  const [built, setBuilt] = useState(0); // номер готового знімка; 0 — ще немає

  // Свіжі обробники для слухачів усередині iframe
  const handlers = useRef({});
  useLayoutEffect(() => {
    handlers.current = { onSelect, onHover, closeUp, size };
  });

  // iframe завширшки як вікно, зменшений до панелі
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const measure = () => {
      const width = window.innerWidth;
      const scale = stage.clientWidth / width;
      if (scale) {
        const height = Math.round(stage.clientHeight / scale);
        setSize({ width, height, scale, stageWidth: stage.clientWidth, stageHeight: stage.clientHeight });
      }
    };
    measure();
    // Поки межу панелі тягнуть, копію не перераховуємо — лише коли рух зупинився
    let timer = 0;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(measure, RESIZE_PAUSE_MS);
    });
    observer.observe(stage);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  const build = useCallback(async (isCancelled) => {
    const frame = frameRef.current;
    const scroll = frame.contentWindow.scrollY;
    const doc = frame.contentDocument;
    doc.open();
    doc.write("<!doctype html><html><head></head><body></body></html>");
    doc.close();
    copyAttributes(document.documentElement, doc.documentElement);
    copyAttributes(document.body, doc.body);
    // Позначки відкритої модалки: пауза анімацій і заборона прокрутки
    doc.documentElement.removeAttribute("data-overlay-open");
    [doc.documentElement, doc.body].forEach((el) => el.style.removeProperty("overflow"));

    const map = new WeakMap();
    const back = new WeakMap();
    const after = [];
    const link = (source, copy) => {
      map.set(source, copy);
      back.set(copy, source);
    };
    const styles = copyStyles(doc);
    const live = doc.createElement("style");
    live.id = "decorator-live";
    doc.head.append(live);
    doc.body.append(...[...document.body.childNodes].map((node) => cloneTree(node, doc, link, after)));

    const sourceOf = (e) => {
      const source = back.get(e.target);
      return isSelectable(source) ? source : null;
    };
    // Лише вибір елемента: посилання, форми й фокус у копії не діють
    doc.addEventListener("mousedown", (e) => e.preventDefault(), true);
    // Зблизька сторінку рухаємо самі: колесом, тачпадом або перетягуванням
    const pan = (dx, dy) => {
      const { scale } = cam.current;
      goal.current = null;
      cam.current.left += dx / scale;
      cam.current.top += dy / scale;
    };
    doc.addEventListener(
      "wheel",
      (e) => {
        if (!handlers.current.closeUp || e.ctrlKey) return;
        const unit = e.deltaMode === 1 ? 16 : 1;
        const dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * unit;
        const dy = (e.shiftKey && !e.deltaX ? 0 : e.deltaY) * unit;
        if (scrollsInside(e.target, dx, dy)) return;
        e.preventDefault();
        pan(dx, dy);
      },
      { capture: true, passive: false },
    );
    let drag = null;
    doc.addEventListener("pointerdown", (e) => {
      drag = handlers.current.closeUp && e.button === 0 ? { x: e.screenX, y: e.screenY, moved: false } : null;
    });
    doc.addEventListener("pointermove", (e) => {
      if (!drag) return;
      if (!e.buttons) {
        drag = null;
        return;
      }
      const dx = drag.x - e.screenX;
      const dy = drag.y - e.screenY;
      if (!drag.moved && Math.hypot(dx, dy) < DRAG_START_PX) return;
      drag = { x: e.screenX, y: e.screenY, moved: true };
      pan(dx, dy);
    });
    doc.addEventListener("submit", (e) => e.preventDefault(), true);
    doc.addEventListener(
      "click",
      (e) => {
        e.preventDefault();
        const dragged = drag?.moved;
        drag = null;
        if (dragged) return; // це було перетягування, а не вибір
        const source = sourceOf(e);
        if (source) handlers.current.onSelect(source);
      },
      true,
    );
    doc.addEventListener("mouseover", (e) => handlers.current.onHover(sourceOf(e)));
    doc.documentElement.addEventListener("mouseleave", () => handlers.current.onHover(null));

    await styles;
    if (isCancelled()) return;
    after.forEach((run) => run());
    // Анімації появи показуємо завершеними, нескінченні — на паузі, щоб копія не навантажувала пристрій
    doc.getAnimations?.().forEach((animation) => {
      try {
        if (animation.effect?.getComputedTiming().endTime === Infinity) animation.pause();
        else animation.finish();
      } catch {
        /* анімація без кінця відтворення */
      }
    });
    if (scroll) frame.contentWindow.scrollTo({ top: scroll, behavior: "instant" });
    copies.current = map;
    setBuilt((n) => n + 1);
  }, []);

  // Пауза перед знімком: стилі й тексти шаблону потрапляють на сторінку в ефектах після рендера
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => build(() => cancelled), 60);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [version, build]);

  // Правки вибраного елемента — одразу, без нового знімка
  useEffect(() => {
    const live = built && frameRef.current.contentDocument.getElementById("decorator-live");
    if (live) live.textContent = css;
  }, [css, built]);

  useEffect(() => {
    const copy = built && copies.current.get(target);
    if (!copy) return undefined;
    const undo = [];
    const node = text && firstTextNode(copy);
    if (node) {
      const before = node.nodeValue;
      node.nodeValue = text;
      undo.push(() => (node.nodeValue = before));
    }
    if (relative && copy.ownerDocument.defaultView?.getComputedStyle(copy).position === "static") {
      copy.style.position = "relative";
      undo.push(() => copy.style.removeProperty("position"));
    }
    return () => undo.forEach((run) => run());
  }, [text, relative, target, built]);

  // Камера летить до вибраного елемента, коли змінився він, масштаб, режим чи розмір панелі.
  // Новий знімок після правок її не зсуває
  const shown = useRef({});
  useEffect(() => {
    const copy = built && size && copies.current.get(target);
    const win = copy && copy.ownerDocument.defaultView;
    if (!win) return;
    const last = shown.current;
    if (last.target === target && last.size === size && last.closeUp === closeUp && last.zoom === zoom) return;
    shown.current = { target, size, closeUp, zoom };
    copy.ownerDocument.documentElement.style.touchAction = closeUp ? "none" : "";

    if (!closeUp) {
      const rect = copy.getBoundingClientRect();
      const outside = rect.top < 0 || rect.bottom > win.innerHeight;
      const offset = rect.height > win.innerHeight ? 40 : (win.innerHeight - rect.height) / 2;
      const top = win.scrollY + (outside ? rect.top - offset : 0);
      goal.current = { scale: size.scale, left: 0, top, start: 0 };
    } else {
      revealInside(copy);
      const rect = copy.getBoundingClientRect();
      const scale = stepScale(closeUpScale(rect, size), zoom, size.scale);
      const seenWidth = size.stageWidth / scale;
      const seenHeight = size.stageHeight / scale;
      goal.current = {
        scale,
        left: rect.width > seenWidth ? rect.left - 16 / scale : rect.left + (rect.width - seenWidth) / 2,
        top: isFixed(copy)
          ? fixedTop(topFor(rect, 0, seenHeight, 16 / scale), size.height - seenHeight, maxScrollOf(win, size))
          : topFor(rect, win.scrollY, seenHeight, 16 / scale),
        start: 0,
      };
    }
    goal.current.from = { ...cam.current };
    // Перший показ і вимкнені анімації — без польоту
    if (!cam.current.scale || prefersNoMotion()) goal.current.instant = true;
  }, [target, built, size, closeUp, zoom]);

  // Кожен кадр: камера, потім рамки вибраного й наведеного елемента
  useEffect(() => {
    if (!built || !size) return undefined;
    const frame = frameRef.current;
    let raf = 0;
    let applied = "";
    const move = (now) => {
      const to = goal.current;
      if (!to) return;
      to.start ||= now;
      const k = to.instant ? 1 : clamp((now - to.start) / FLY_MS, 0, 1);
      const ease = 1 - (1 - k) ** 3;
      ["scale", "left", "top"].forEach((key) => {
        cam.current[key] = to.from[key] + (to[key] - to.from[key]) * ease;
      });
      if (k === 1) {
        cam.current = { scale: to.scale, left: to.left, top: to.top };
        goal.current = null;
      }
    };
    const apply = () => {
      const win = frame.contentWindow;
      // Уся сторінка: прокрутка звичайна, камера лише йде за нею
      if (!handlers.current.closeUp && !goal.current) {
        cam.current = { scale: size.scale, left: 0, top: win.scrollY };
      }
      const view = placeView(cam.current, size, maxScrollOf(win, size));
      if (!goal.current) {
        cam.current.left = view.left;
        cam.current.top = view.top;
      }
      if (Math.abs(win.scrollY - view.scroll) > 0.5) win.scrollTo({ top: view.scroll, behavior: "instant" });
      const { scale } = cam.current;
      const transform = `translate(${-view.left * scale}px, ${-view.shift * scale}px) scale(${scale})`;
      if (transform !== applied) frame.style.transform = applied = transform;
      return view;
    };
    const place = (box, el, view) => {
      const rect = el && copies.current.get(el)?.getBoundingClientRect();
      if (!rect || (!rect.width && !rect.height)) {
        box.style.display = "none";
        return;
      }
      const { scale } = cam.current;
      box.style.display = "block";
      box.style.width = `${rect.width * scale + 4}px`;
      box.style.height = `${rect.height * scale + 4}px`;
      box.style.transform = `translate(${(rect.left - view.left) * scale - 2}px, ${(rect.top - view.shift) * scale - 2}px)`;
    };
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      if (!frame.contentDocument?.body) return;
      move(now);
      const view = apply();
      place(targetBox.current, target, view);
      place(hoverBox.current, hovered === target ? null : hovered, view);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, hovered, built, size]);

  return (
    <Stage ref={stageRef} $ready={built > 0} onMouseLeave={() => onHover(null)} data-decorator-ignore="true">
      <iframe
        ref={frameRef}
        title={i18n.t("ui.DecoratorModal.nazhyvo")}
        tabIndex={-1}
        style={size ? { width: size.width, height: size.height } : undefined}
      />
      <Frame ref={hoverBox} $hover />
      <Frame ref={targetBox} />
    </Stage>
  );
};

export default DecoratorLive;
