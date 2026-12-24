import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import "./SiteContextMenu.css";
import { getPref, subscribePrefs } from "../utils/prefsStore.js";
import { retryImport } from "../utils/lazyWithRetry.js";

const SITE_CONTEXT_MENU_KEY = "site_context_menu_enabled";
const LONG_PRESS_MS = 700;

// Власне меню за замовчуванням вимкнене, тож його код (і Radix) вантажиться лише тим, хто його ввімкнув.
// Не завантажилось — працює звичайне меню браузера, сайт не падає
const SiteContextMenuPanel = lazy(() =>
  retryImport(() => import("./SiteContextMenuPanel.jsx")).catch(() => ({ default: () => null })),
);

const readEnabled = () => {
  try {
    return getPref(SITE_CONTEXT_MENU_KEY) === "true";
  } catch {
    return false;
  }
};

export default function SiteContextMenu({ children, isDarkMode }) {
  const [isEnabled, setIsEnabled] = useState(readEnabled);
  const panelRef = useRef(null);
  const longPressRef = useRef(0);

  useEffect(() => {
    const syncEnabled = () => setIsEnabled(readEnabled());
    return subscribePrefs(syncEnabled);
  }, []);

  useEffect(() => () => clearTimeout(longPressRef.current), []);

  const cancelLongPress = () => clearTimeout(longPressRef.current);

  // React-обробники, а не addEventListener: так меню працює й у вікнах, винесених порталом у body
  const handlers = isEnabled
    ? {
        onContextMenu: (event) => {
          cancelLongPress();
          if (event.defaultPrevented || !panelRef.current) return;
          event.preventDefault();
          panelRef.current.openAt(event.clientX, event.clientY, event.target);
        },
        // iOS не надсилає contextmenu — довге натискання рахуємо самі
        onPointerDown: (event) => {
          if (event.pointerType === "mouse") return;
          cancelLongPress();
          const { clientX, clientY, target } = event;
          longPressRef.current = setTimeout(() => panelRef.current?.openAt(clientX, clientY, target), LONG_PRESS_MS);
        },
        onPointerMove: cancelLongPress,
        onPointerUp: cancelLongPress,
        onPointerCancel: cancelLongPress,
        style: { WebkitTouchCallout: "none" },
      }
    : null;

  return (
    <>
      {/* Обгортка завжди та сама: вмикання меню не перестворює сайт усередині */}
      <div className="site-context-menu-scope" {...handlers}>
        {children}
      </div>
      {isEnabled && (
        <Suspense fallback={null}>
          <SiteContextMenuPanel ref={panelRef} isDarkMode={isDarkMode} />
        </Suspense>
      )}
    </>
  );
}
