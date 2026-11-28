// Перемикач карт на телефоні: ряд іконок (вбудовані) і ряд цифр (свої фрейми) зі стрілками.
// Затиснув іконку чи цифру — можна перетягнути на інше місце, вони поміняються.
import React, { useCallback, useEffect, useRef } from "react";
import styled from "styled-components";
import { FiChevronLeft, FiChevronRight, FiPlus } from "react-icons/fi";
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

const SourceDock = ({ sources, activeId, isDarkMode, labels, hint, onSelect, onReorder, onAdd }) => {
  const builtin = sources.filter((item) => !item.frame);
  const own = sources.filter((item) => item.frame);
  const allIds = sources.map((item) => item.id);
  const reorderRow = (rowIds) => onReorder(mergeRow(allIds, rowIds));
  const active = sources.find((item) => item.id === activeId);

  return (
    <Dock $dark={isDarkMode} role="group" aria-label={labels.group}>
      <Name>
        <strong>{active?.title}</strong>
        <span>{hint}</span>
      </Name>
      {/* Власних фреймів ще немає — окремий порожній ряд не потрібен, «+» стоїть у кінці першого */}
      <Row items={builtin} activeId={activeId} labels={labels} onSelect={onSelect} onReorder={reorderRow} onAdd={own.length ? undefined : onAdd} />
      {own.length > 0 && (
        <Row items={own} activeId={activeId} numbered labels={labels} onSelect={onSelect} onReorder={reorderRow} onAdd={onAdd} />
      )}
    </Dock>
  );
};

const Dock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  margin: 4px 0 24px;
  padding: 4px;
  border-radius: 14px;
  border: 1px solid ${(p) => (p.$dark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.12)")};
  background: ${(p) => (p.$dark ? "rgba(16, 20, 32, 0.92)" : "rgba(255, 255, 255, 0.95)")};
  color: ${(p) => (p.$dark ? "#fff" : "#15202e")};
  font-family: var(--font-family);
`;

const Name = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  padding: 0 4px;
  font-size: 13px;

  strong {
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
