// «Затисни й перетягни»: кнопку в ряду тримають ~третину секунди, ведуть на іншу — вони міняються місцями.
// Коротке торкання й гортання лишаються як були.
import { useCallback, useEffect, useRef, useState } from "react";
import { swapIds } from "../components/ClimateMap/sourceDockOrder.js";

const HOLD_MS = 350;
const SLOP = 8; // стільки пікселів пальцю можна «тремтіти», поки це ще не гортання

export const useHoldReorder = (ids, onReorder) => {
  const [order, setOrder] = useState(null); // порядок під час перетягування
  const [dragId, setDragId] = useState(null);
  const [node, setNode] = useState(null);
  const press = useRef(null);
  const drag = useRef(null);
  const orderRef = useRef(null);
  const skipClick = useRef(false);

  // Поки тягнуть — ні ряд, ні сторінка не гортаються
  useEffect(() => {
    if (!node) return undefined;
    const block = (event) => {
      if (drag.current !== null) event.preventDefault();
    };
    node.addEventListener("touchmove", block, { passive: false });
    return () => node.removeEventListener("touchmove", block);
  }, [node]);

  useEffect(() => () => clearTimeout(press.current?.timer), []);

  const finish = () => {
    clearTimeout(press.current?.timer);
    if (drag.current === null) return;
    drag.current = null;
    setDragId(null);
    const next = orderRef.current;
    orderRef.current = null;
    setOrder(null);
    if (next && next.join("|") !== ids.join("|")) onReorder(next);
  };

  /** Обробники й ознаки для кнопки з цим id (рядок). */
  const bind = (id) => ({
    "data-hold-id": id,
    "data-dragging": dragId === id,
    onPointerDown: (event) => {
      skipClick.current = false;
      const target = event.currentTarget;
      const { pointerId, clientX, clientY } = event;
      clearTimeout(press.current?.timer);
      press.current = {
        x: clientX,
        y: clientY,
        timer: setTimeout(() => {
          drag.current = id;
          skipClick.current = true;
          orderRef.current = ids;
          setDragId(id);
          setOrder(ids);
          target.setPointerCapture?.(pointerId);
          navigator.vibrate?.(15);
        }, HOLD_MS),
      };
    },
    onPointerMove: (event) => {
      if (drag.current === null) {
        if (press.current && Math.hypot(event.clientX - press.current.x, event.clientY - press.current.y) > SLOP) clearTimeout(press.current.timer);
        return;
      }
      moveOver(event);
    },
    onPointerUp: finish,
    onPointerCancel: finish,
    onContextMenu: (event) => event.preventDefault(),
  });

  // Палець/курсор над іншою кнопкою — міняємо місцями
  const moveOver = (event) => {
    const over = event.currentTarget.ownerDocument.elementFromPoint(event.clientX, event.clientY)?.closest("[data-hold-id]");
    if (over && node?.contains(over)) {
      const next = swapIds(orderRef.current, drag.current, over.dataset.holdId);
      orderRef.current = next;
      setOrder(next);
    }
  };

  /** true — натискання завершило перетягування, а не є вибором. */
  const wasDragged = useCallback(() => skipClick.current, []);

  return { order: order || ids, containerRef: setNode, bind, wasDragged };
};
