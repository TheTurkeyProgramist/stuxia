import { useRef } from "react";
import styled from "styled-components";
import { DEFAULT_WIDTH, fitWidth, shouldCollapse } from "./panelWidth";
import i18n from "../../i18n/i18n.js";

// Межа правої панелі, як у VS Code: тягнемо — змінюється ширина, подвійний клік — типова,
// біля самого краю панель згортається. З клавіатури — стрілки ← і →.
const Handle = styled.div`
  position: absolute;
  top: 0;
  bottom: 0;
  left: -4px;
  z-index: 2;
  width: 8px;
  cursor: col-resize;
  touch-action: none;
  &::before {
    content: "";
    position: absolute;
    inset: 0 2px;
    background: var(--d-accent);
    opacity: 0;
    transition: opacity 0.15s;
  }
  /* Із затримкою: не блимає, коли курсор просто проходить повз */
  &:hover::before {
    opacity: 1;
    transition-delay: 0.2s;
  }
  &[data-dragging]::before,
  &:focus-visible::before {
    opacity: 1;
    transition-delay: 0s;
  }
  &:focus {
    outline: none;
  }
  /* Панелі стоять зверху, а не збоку */
  @media (max-width: 1100px) {
    display: none;
  }
`;

const STEP_PX = 24;

const PanelResizer = ({ width, onChange, onCollapse }) => {
  const drag = useRef(null);

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    const panel = e.currentTarget.parentElement;
    // Захоплення потрібне, щоб рух над iframe «Наживо» теж приходив сюди
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.dataset.dragging = "";
    const box = panel.getBoundingClientRect();
    drag.current = { panel, right: box.right, grip: e.clientX - box.left, total: panel.parentElement.clientWidth, px: null };
  };

  // Під час руху міняємо лише стиль: повний рендер модалки на кожен піксель був би зайвим
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    d.px = d.right - e.clientX + d.grip;
    d.panel.style.flexBasis = `${fitWidth(d.px, d.total)}%`;
  };

  const finish = (e, cancelled) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    delete e.currentTarget.dataset.dragging;
    if (d.px === null) return;
    if (cancelled || shouldCollapse(d.px)) d.panel.style.flexBasis = `${width}%`;
    if (cancelled) return;
    if (shouldCollapse(d.px)) onCollapse();
    else onChange(fitWidth(d.px, d.total));
  };

  const onKeyDown = (e) => {
    const step = { ArrowLeft: STEP_PX, ArrowRight: -STEP_PX }[e.key];
    if (!step) return;
    e.preventDefault();
    const panel = e.currentTarget.parentElement;
    onChange(fitWidth(panel.getBoundingClientRect().width + step, panel.parentElement.clientWidth));
  };

  return (
    <Handle
      role="separator"
      aria-orientation="vertical"
      aria-label={i18n.t("ui.decoratorSuggestions.shyryna")}
      aria-valuenow={Math.round(width)}
      aria-valuemin={0}
      aria-valuemax={100}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => finish(e, false)}
      onPointerCancel={(e) => finish(e, true)}
      onDoubleClick={() => onChange(DEFAULT_WIDTH)}
      onKeyDown={onKeyDown}
      data-decorator-ignore="true"
    />
  );
};

export default PanelResizer;
