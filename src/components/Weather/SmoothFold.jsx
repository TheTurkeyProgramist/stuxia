// Плавне «ще / згорнути». Усі діти завжди на сторінці: [data-extra] видно лише розгорнутим,
// [data-short] — лише згорнутим. Висота їде від поточної до нової, тож швидкі повторні натискання не смикають.
import { useLayoutEffect, useRef } from "react";
import styled from "styled-components";
import { FaChevronDown } from "react-icons/fa6";

const DURATION = 340;

const Box = styled.div`
  display: flow-root; /* без цього відступи дітей стрибають, коли overflow стає hidden */
  scroll-margin-top: 12px;

  &[data-closed] [data-extra],
  &:not([data-closed]) [data-short] {
    display: none;
  }
`;

export default function SmoothFold({ open, children }) {
  const ref = useRef(null);
  const animation = useRef(null);
  const wasOpen = useRef(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const first = wasOpen.current === null;
    if (wasOpen.current === open) return;
    wasOpen.current = open;
    const from = el.getBoundingClientRect().height;
    animation.current?.cancel();
    el.style.overflow = "";
    el.toggleAttribute("data-closed", !open);
    if (first || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || !el.animate) return;

    const to = el.getBoundingClientRect().height;
    // Поки згортається, зайве ще видно — зникає разом із висотою, а не одразу
    el.removeAttribute("data-closed");
    el.style.overflow = "hidden";
    const options = { duration: DURATION, easing: "cubic-bezier(0.4, 0, 0.2, 1)" };
    const run = el.animate({ height: [`${from}px`, `${to}px`] }, options);
    animation.current = run;
    run.onfinish = () => {
      el.style.overflow = "";
      el.toggleAttribute("data-closed", !open);
    };
    if (open) {
      for (const item of el.querySelectorAll("[data-extra]")) item.animate({ opacity: [0, 1] }, options);
      return;
    }
    // Початок списку вже вище екрана — повертаємось до нього, щоб не опинитись посеред іншого розділу
    const scroller = el.closest("[data-tab-scroll]");
    if (scroller && el.getBoundingClientRect().top < scroller.getBoundingClientRect().top) {
      el.scrollIntoView({ block: "start", behavior: "smooth" });
    }
  }, [open]);

  useLayoutEffect(() => () => {
    animation.current?.cancel();
    wasOpen.current = null;
  }, []);

  return <Box ref={ref}>{children}</Box>;
}

/** Стрілка кнопки: повертається разом зі списком. */
export const FoldArrow = styled(FaChevronDown).attrs({ "aria-hidden": true })`
  flex: none;
  transform: rotate(${(p) => (p.$open ? 180 : 0)}deg);
  transition: transform ${DURATION}ms cubic-bezier(0.4, 0, 0.2, 1);

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;
