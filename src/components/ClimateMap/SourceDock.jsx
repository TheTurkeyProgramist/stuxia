// Перемикач карт на телефоні: ряд іконок (вбудовані) і ряд цифр (свої фрейми) зі стрілками.
// Затиснув іконку чи цифру — можна перетягнути на інше місце, вони поміняються.
import React, { useCallback, useEffect, useRef } from "react";
import styled from "styled-components";
import { FiChevronDown, FiChevronLeft, FiChevronRight, FiPlus } from "react-icons/fi";
import { mergeRow } from "./sourceDockOrder.js";
import { useHoldReorder } from "../../utils/useHoldReorder.js";

const Row = ({ items, activeId, numbered, labels, onSelect, onReorder, onAdd }) => {
  const trackRef = useRef(null);
  const ids = items.map((item) => item.id);
  const { order, containerRef, bind, wasDragged } = useHoldReorder(ids, onReorder);
  const shown = order.map((id) => items.find((item) => item.id === id)).filter(Boolean);
  const setTrack = useCallback(
    (node) => {
      trackRef.current = node;
      containerRef(node);
    },
    [containerRef],
  );

  // Вибрана кнопка завжди на видноті
  useEffect(() => {
    const track = trackRef.current;
    const button = track?.querySelector('[aria-pressed="true"]');
    if (!button) return;
    const left = button.offsetLeft - (track.clientWidth - button.offsetWidth) / 2;
    track.scrollTo({ left, behavior: "smooth" });
  }, [activeId]);

  // Стрілки — попередня / наступна карта цього ряду
  const step = (delta) => {
    if (!ids.length) return;
    const at = ids.indexOf(activeId);
    const next = at === -1 ? (delta > 0 ? 0 : ids.length - 1) : (at + delta + ids.length) % ids.length;
    onSelect(ids[next]);
  };

  return (
    <Line>
      <Arrow type="button" aria-label={labels.prev} disabled={!ids.length} onClick={() => step(-1)}>
        <FiChevronLeft aria-hidden="true" />
      </Arrow>
      <Track ref={setTrack}>
        {shown.map((item) => {
          const { id, title, Icon, bg } = item;
          return (
            <Tile
              key={id}
              type="button"
              {...bind(id)}
              aria-pressed={activeId === id}
              aria-label={title}
              title={title}
              $bg={bg}
              onClick={() => {
                if (wasDragged()) return;
                onSelect(id);
              }}
            >
              {/* Номер — за місцем у ряду: після перестановки цифри йдуть по порядку */}
              {numbered ? <b>{order.indexOf(id) + 1}</b> : <Icon aria-hidden="true" />}
            </Tile>
          );
        })}
        {onAdd && (
          <Tile type="button" data-add aria-label={labels.add} title={labels.add} onClick={onAdd}>
            <FiPlus aria-hidden="true" />
          </Tile>
        )}
      </Track>
      <Arrow type="button" aria-label={labels.next} disabled={!ids.length} onClick={() => step(1)}>
        <FiChevronRight aria-hidden="true" />
      </Arrow>
    </Line>
  );
};

const SourceDock = ({ sources, activeId, isDarkMode, labels, hint, onSelect, onReorder, onAdd, collapsed = false, onToggleCollapsed }) => {
  const builtin = sources.filter((item) => !item.frame);
  const own = sources.filter((item) => item.frame);
  const allIds = sources.map((item) => item.id);
  const reorderRow = (rowIds) => onReorder(mergeRow(allIds, rowIds));
  const active = sources.find((item) => item.id === activeId);

  return (
    <Dock $dark={isDarkMode} $collapsed={collapsed} role="group" aria-label={labels.group}>
      <Name>
        <strong>{active?.title}</strong>
        {!collapsed && <span>{hint}</span>}
        {/* Стиснути: лишається тонкий рядок із назвою, мапа стає вищою */}
        <CollapseButton
          type="button"
          $dark={isDarkMode}
          aria-expanded={!collapsed}
          aria-label={collapsed ? labels.more : labels.collapse}
          title={collapsed ? labels.expand : labels.collapse}
          onClick={onToggleCollapsed}
        >
          {/* Згорнуто — підказка, що під рядком сховані інші карти */}
          {collapsed && <span>{labels.more}</span>}
          <FiChevronDown aria-hidden="true" />
        </CollapseButton>
      </Name>
      <Rows $open={!collapsed} aria-hidden={collapsed} inert={collapsed}>
        <div>
          {/* Власних фреймів ще немає — окремий порожній ряд не потрібен, «+» стоїть у кінці першого */}
          <Row items={builtin} activeId={activeId} labels={labels} onSelect={onSelect} onReorder={reorderRow} onAdd={own.length ? undefined : onAdd} />
          {own.length > 0 && (
            <Row items={own} activeId={activeId} numbered labels={labels} onSelect={onSelect} onReorder={reorderRow} onAdd={onAdd} />
          )}
        </div>
      </Rows>
    </Dock>
  );
};

const Dock = styled.div`
  /* Позиціонований блок: інакше липкий фон головної малюється поверх і ряд джерел «зникає» */
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: ${(p) => (p.$collapsed ? "0" : "2px")};
  min-width: 0;
  /* Впритул під мапою — один блок із нею */
  margin: 0 0 24px;
  padding: ${(p) => (p.$collapsed ? "2px 4px" : "4px")};
  transition: padding 0.3s ease;
  border-radius: 0 0 10px 10px;
  border: 1px solid ${(p) => (p.$dark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.12)")};
  border-top: none;
  background: ${(p) => (p.$dark ? "rgba(16, 20, 32, 0.92)" : "rgba(255, 255, 255, 0.95)")};
  color: ${(p) => (p.$dark ? "#fff" : "#15202e")};
  font-family: var(--font-family);
`;

const Name = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 0 0 4px;
  font-size: 13px;

  strong {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  span {
    flex-shrink: 0;
    font-size: 10px;
    opacity: 0.65;
  }
`;

const CollapseButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  flex: 0 0 auto;
  min-width: 30px;
  height: ${(p) => (p["aria-expanded"] ? 26 : 32)}px;
  padding: 0 ${(p) => (p["aria-expanded"] ? 0 : 8)}px;
  border: 1px solid ${(p) => (p.$dark ? "rgba(255, 255, 255, 0.16)" : "rgba(0, 0, 0, 0.14)")};
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font-size: 18px;
  cursor: pointer;

  && span {
    font-size: 13px;
    font-weight: 600;
    opacity: 1;
  }
  svg {
    transition: transform 0.3s ease;
  }
  /* Розгорнуто — стрілка вгору («стиснути») */
  &[aria-expanded="true"] svg {
    transform: rotate(180deg);
  }

  &:focus-visible {
    outline: 2px solid #ffaa00;
    outline-offset: 1px;
  }

  @media (prefers-reduced-motion: reduce) {
    svg {
      transition: none;
    }
  }
`;

// Плавне стискання рядів: grid-template-rows 0fr ↔ 1fr
const Rows = styled.div`
  display: grid;
  grid-template-rows: ${(p) => (p.$open ? "1fr" : "0fr")};
  opacity: ${(p) => (p.$open ? 1 : 0)};
  transition: grid-template-rows 0.3s ease, opacity 0.25s ease;

  & > div {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-height: 0;
    overflow: hidden;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

const Line = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
`;

/* Великі цілі під палець: стрілки й плитки не менші за 48px */
const Arrow = styled.button`
  display: grid;
  place-items: center;
  flex: 0 0 36px;
  height: 52px;
  padding: 0;
  border: 1px solid rgba(255, 170, 0, 0.6);
  border-radius: 10px;
  background: transparent;
  color: #ffaa00;
  font-size: 22px;
  cursor: pointer;

  &:active:not(:disabled) {
    background: rgba(255, 170, 0, 0.25);
  }
  &:disabled {
    opacity: 0.35;
  }
`;

const Track = styled.div`
  position: relative;
  display: flex;
  flex: 1;
  gap: 6px;
  min-width: 0;
  padding: 3px 1px;
  overflow-x: auto;
  scrollbar-width: none;
  overscroll-behavior-x: contain;

  &::-webkit-scrollbar {
    display: none;
  }
`;

const Tile = styled.button`
  display: grid;
  place-items: center;
  flex: 0 0 52px;
  width: 52px;
  height: 52px;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 13px;
  background: ${(p) => p.$bg || "rgba(0, 199, 190, 0.85)"};
  color: #fff;
  font-family: inherit;
  font-size: 24px;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
  transition: transform 0.15s ease, border-color 0.15s ease;

  b {
    font-size: 19px;
  }
  &[aria-pressed="true"] {
    border-color: #fff;
    box-shadow: 0 0 0 2px #ffaa00;
  }
  &:active {
    transform: scale(0.93);
  }
  /* «Піднята» плитка, яку зараз тягнуть */
  &[data-dragging="true"] {
    transform: scale(1.14);
    box-shadow: 0 6px 16px rgba(0, 0, 0, 0.5);
    opacity: 0.92;
  }
  &[data-add] {
    background: transparent;
    border: 2px dashed rgba(127, 140, 160, 0.7);
    color: inherit;
  }
`;

export default SourceDock;
