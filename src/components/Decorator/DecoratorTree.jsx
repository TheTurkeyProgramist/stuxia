import { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { FiChevronRight } from "react-icons/fi";
import { describeElement, treeChildren } from "./decoratorDom";
import i18n from "../../i18n/i18n.js";

// «Скелет»: дерево елементів сторінки. Клік вибирає елемент, наведення підсвічує його в «Наживо».
const Tree = styled.div`
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 4px 6px 10px;
  scrollbar-width: thin;
  scrollbar-color: rgba(var(--d-ink), 0.18) transparent;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  width: max-content;
  min-width: 100%;
  height: 26px;
  box-sizing: border-box;
  padding: 0 8px 0 ${(p) => 4 + p.$depth * 12}px;
  border-radius: 6px;
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
  color: ${(p) => (p.$active ? "var(--d-text)" : "var(--d-muted)")};
  background: ${(p) => (p.$active ? "rgba(var(--d-accent-rgb), 0.16)" : "transparent")};
  &:hover {
    background: ${(p) => (p.$active ? "rgba(var(--d-accent-rgb), 0.2)" : "rgba(var(--d-ink), 0.06)")};
    color: var(--d-text);
  }
  &:focus-visible {
    outline: 2px solid var(--d-accent);
    outline-offset: -2px;
  }
  code {
    font-family: var(--font-mono);
    color: ${(p) => (p.$active ? "var(--d-accent)" : "var(--d-text-2)")};
  }
`;

const Toggle = styled.span`
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 20px;
  height: 22px;
  font-size: 13px;
  visibility: ${(p) => (p.$hidden ? "hidden" : "visible")};
  svg {
    transform: rotate(${(p) => (p.$open ? 90 : 0)}deg);
    transition: transform 0.12s;
  }
`;

const ancestorsOf = (el) => {
  const list = [];
  for (let p = el?.parentElement; p && p !== document.body; p = p.parentElement) list.push(p);
  return list;
};

// Стабільні ключі для DOM-елементів
const ids = new WeakMap();
let nextId = 0;
const keyOf = (el) => {
  if (!ids.has(el)) ids.set(el, ++nextId);
  return ids.get(el);
};

const DecoratorTree = ({ target, onSelect, onHover }) => {
  const [open, setOpen] = useState(() => new Set(ancestorsOf(target)));
  const treeRef = useRef(null);

  // Вибрали елемент деінде (на сторінці чи в «Наживо») — розгортаємо шлях до нього
  const [shownTarget, setShownTarget] = useState(target);
  if (shownTarget !== target) {
    setShownTarget(target);
    setOpen((prev) => new Set([...prev, ...ancestorsOf(target)]));
  }
  useEffect(() => {
    const row = treeRef.current?.querySelector('[aria-selected="true"]');
    const box = treeRef.current;
    if (!row || !box) return;
    // Лише всередині дерева, без scrollIntoView: той зсунув би й саму модалку
    const top = row.offsetTop - box.offsetTop;
    if (top < box.scrollTop || top + row.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = top - box.clientHeight / 2;
    }
    // Глибоко вкладений рядок інакше починався б за правим краєм
    const indent = parseFloat(getComputedStyle(row).paddingLeft) || 0;
    box.scrollLeft = Math.max(0, indent - 60);
  }, [target]);

  const toggle = (el, on) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (on ?? !prev.has(el)) next.add(el);
      else next.delete(el);
      return next;
    });

  const onKeyDown = (e, el, hasChildren) => {
    const rows = [...treeRef.current.querySelectorAll('[role="treeitem"]')];
    const index = rows.indexOf(e.currentTarget);
    if (e.key === "ArrowDown") rows[index + 1]?.focus();
    else if (e.key === "ArrowUp") rows[index - 1]?.focus();
    else if (e.key === "ArrowRight" && hasChildren) toggle(el, true);
    else if (e.key === "ArrowLeft") toggle(el, false);
    else if (e.key === "Enter" || e.key === " ") onSelect(el);
    else return;
    e.preventDefault();
  };

  const rows = [];
  // parentLabel: обгортки одного блока мали б однаковий підпис — лишаємо його лише зовнішній
  const walk = (el, depth, parentLabel) => {
    const label = describeElement(el);
    const children = treeChildren(el);
    const expanded = open.has(el);
    const active = el === target;
    rows.push(
      <Row
        key={keyOf(el)}
        role="treeitem"
        aria-level={depth + 1}
        aria-selected={active}
        aria-expanded={children.length ? expanded : undefined}
        tabIndex={active ? 0 : -1}
        $depth={depth}
        $active={active}
        onClick={() => onSelect(el)}
        onMouseEnter={() => onHover(el)}
        onKeyDown={(e) => onKeyDown(e, el, children.length > 0)}
      >
        <Toggle
          $open={expanded}
          $hidden={!children.length}
          onClick={(e) => {
            e.stopPropagation();
            toggle(el);
          }}
        >
          <FiChevronRight aria-hidden="true" />
        </Toggle>
        <code>
          {el.tagName.toLowerCase()}
          {el.id ? `#${el.id}` : ""}
        </code>
        <span>{label === parentLabel ? "" : label}</span>
      </Row>,
    );
    if (expanded) children.forEach((child) => walk(child, depth + 1, label || parentLabel));
  };
  treeChildren(document.body).forEach((el) => walk(el, 0, ""));

  return (
    <Tree
      ref={treeRef}
      role="tree"
      aria-label={i18n.t("ui.DecoratorModal.skelet")}
      onMouseLeave={() => onHover(null)}
      data-decorator-ignore="true"
    >
      {rows}
    </Tree>
  );
};

export default DecoratorTree;
