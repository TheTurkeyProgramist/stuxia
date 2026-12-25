import { useEffect, useCallback, useRef, useLayoutEffect } from "react";
import { WEATHER_CAROUSEL_JUMP_EVENT } from "./weatherCarouselEvents.js";

// Гортання карток: стрілки, свайпи, перехід за колом і стрибок до міста
export const useCarouselScroll = ({
  activeIndex, childCount, animationsDisabled, items, scrollRef, setActiveIndex, setIsCityJumpOpen,
  setCityQuery,
}) => {
  const scrollToIndex = useCallback((index, behavior = "smooth") => {
    const container = scrollRef.current;
    if (!container) return;
    const card = container.children[index];
    if (card) {
      container.scrollTo({ left: card.offsetLeft, behavior });
    }
  }, []);

  // Безкінечна карусель: з останньої картки ▶ веде на першу (і навпаки) не перемоткою
  // через усі картки, а миттєвим стрибком; сама картка м'яко проявляється на місці
  const wrapPendingRef = useRef(false);
  const changeSlide = useCallback((direction) => {
    if (childCount < 2) return;
    const rawIndex = activeIndex + direction;
    const wraps = rawIndex < 0 || rawIndex >= childCount;
    const nextIndex = (rawIndex + childCount) % childCount;
    setActiveIndex(nextIndex);
    if (wraps) {
      wrapPendingRef.current = true;
      scrollToIndex(nextIndex, "instant");
    } else {
      scrollToIndex(nextIndex);
    }
  }, [activeIndex, childCount, scrollToIndex]);

  // Після рендеру картка вже змонтована (не порожня заглушка) — проявляємо саме її,
  // без зсуву контейнера, тож сусідні картки й порожнеча не визирають
  useLayoutEffect(() => {
    if (!wrapPendingRef.current) return;
    wrapPendingRef.current = false;
    const card = scrollRef.current?.children[activeIndex];
    if (!card || animationsDisabled || typeof card.animate !== "function") return;
    card.animate(
      [
        { opacity: 0.25, transform: "scale(0.985)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: 280, easing: "ease-out" },
    );
  }, [activeIndex, animationsDisabled]);

  useEffect(() => {
    if (activeIndex >= childCount && childCount > 0) {
      setActiveIndex(childCount - 1);
    }
  }, [childCount, activeIndex]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return undefined;

    let timeoutId;
    const updateActiveIndex = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        const cards = Array.from(container.children);
        if (cards.length === 0) return;
        const nearestIndex = cards.reduce((bestIndex, card, index) => {
          const bestDistance = Math.abs(cards[bestIndex].offsetLeft - container.scrollLeft);
          const distance = Math.abs(card.offsetLeft - container.scrollLeft);
          return distance < bestDistance ? index : bestIndex;
        }, 0);
        setActiveIndex(nearestIndex);
      }, 50);
    };

    container.addEventListener("scroll", updateActiveIndex, { passive: true });
    return () => {
      clearTimeout(timeoutId);
      container.removeEventListener("scroll", updateActiveIndex);
    };
  }, [childCount]);

  // Свайп мишею на ПК, як пальцем на телефоні: тягнеш картку вбік — вона їде за мишею,
  // відпустив — переходить на сусідню (по колу, як стрілки). Дотик і тачпад гортають
  // карусель самі (нативна прокрутка), тому тут лише миша
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || childCount < 2) return undefined;
    const START_PX = 8; // з цього зсуву вже свайп, а не клік
    const SWITCH_PX = 60; // з цього — перехід на сусідню картку
    let drag = null;

    // Не перехоплюємо поля вводу й елементи, що самі гортаються вбік (графіки, стрічки годин)
    const canStartFrom = (target) => {
      if (!(target instanceof Element)) return false;
      if (target.closest("input, textarea, select, [contenteditable='true'], [data-no-carousel-drag]")) return false;
      for (let el = target; el && el !== container; el = el.parentElement) {
        const ox = getComputedStyle(el).overflowX;
        if ((ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth + 1) return false;
      }
      return true;
    };

    // Курсор просто над літерами — людина хоче виділити текст, а не гортати картки
    const isOverText = (target, x, y) => {
      if (target.closest("button, a, [role='button'], [role='tab']")) return false;
      if (getComputedStyle(target).userSelect === "none") return false;
      const range = document.createRange();
      return [...target.childNodes].some((node) => {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) return false;
        range.selectNodeContents(node);
        return [...range.getClientRects()].some((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
      });
    };

    const restore = () => {
      container.style.scrollSnapType = "";
      container.style.scrollBehavior = "";
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };

    const onDown = (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0 || !canStartFrom(e.target)) return;
      if (isOverText(e.target, e.clientX, e.clientY)) return;
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        scroll: container.scrollLeft,
        index: activeIndexRef.current,
        active: false,
      };
    };

    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (!drag.active) {
        if (Math.abs(dy) > START_PX && Math.abs(dy) >= Math.abs(dx)) {
          drag = null; // рух угору-вниз — це не свайп
          return;
        }
        if (Math.abs(dx) <= START_PX) return;
        drag.active = true;
        container.setPointerCapture?.(e.pointerId);
        container.style.scrollSnapType = "none";
        container.style.scrollBehavior = "auto";
        document.body.style.userSelect = "none";
        document.body.style.cursor = "grabbing";
        window.getSelection?.()?.removeAllRanges();
      }
      container.scrollLeft = drag.scroll - dx;
    };

    const onUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { active, index, x } = drag;
      drag = null;
      if (!active) return;
      const dx = e.clientX - x;
      restore();
      // Після свайпу кнопка/плитка під мишею не повинна «клацнути»
      const swallowClick = (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      window.addEventListener("click", swallowClick, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallowClick, { capture: true }), 0);

      const direction = dx <= -SWITCH_PX ? 1 : dx >= SWITCH_PX ? -1 : 0;
      const raw = index + direction;
      const wraps = raw < 0 || raw >= childCount;
      const next = (raw + childCount) % childCount;
      setActiveIndex(next);
      if (wraps) {
        wrapPendingRef.current = true;
        scrollToIndex(next, "instant");
      } else {
        scrollToIndex(next);
      }
    };

    const onCancel = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const { active, index } = drag;
      drag = null;
      if (!active) return;
      restore();
      scrollToIndex(index);
    };

    // Картинки й посилання браузер інакше тягне як файл
    const onDragStart = (e) => {
      if (drag) e.preventDefault();
    };

    container.addEventListener("pointerdown", onDown);
    container.addEventListener("pointermove", onMove);
    container.addEventListener("pointerup", onUp);
    container.addEventListener("pointercancel", onCancel);
    container.addEventListener("dragstart", onDragStart);
    return () => {
      container.removeEventListener("pointerdown", onDown);
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerup", onUp);
      container.removeEventListener("pointercancel", onCancel);
      container.removeEventListener("dragstart", onDragStart);
      restore();
    };
  }, [childCount, scrollToIndex]);

  const jumpTo = (index) => {
    setActiveIndex(index);
    scrollToIndex(index);
    setIsCityJumpOpen(false);
    setCityQuery("");
  };

  useEffect(() => {
    const handleJump = (e) => {
      const index = items.findIndex((item) => item.id === e.detail?.id);
      if (index === -1) return;
      setActiveIndex(index);
      scrollToIndex(index);
    };
    window.addEventListener(WEATHER_CAROUSEL_JUMP_EVENT, handleJump);
    return () => window.removeEventListener(WEATHER_CAROUSEL_JUMP_EVENT, handleJump);
  }, [items, scrollToIndex]);

  return { scrollToIndex, changeSlide, jumpTo };
};
