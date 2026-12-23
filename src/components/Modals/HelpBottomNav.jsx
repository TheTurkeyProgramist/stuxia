// Нижня панель «Довідки» на телефоні: одним дотиком на початок, до розділу чи в самий кінець.
import styled from "styled-components";
import { FiArrowDown, FiArrowUp, FiHeart, FiLayers, FiMail } from "react-icons/fi";
import i18n from "../../i18n/i18n.js";

const Bar = styled.nav`
  display: none;

  @media (max-width: 768px) {
    flex: none;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    padding-bottom: env(safe-area-inset-bottom, 0);
    border-top: 1px solid rgba(127, 243, 230, 0.35);
    background: #0e2227;
  }

  button {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-width: 0;
    min-height: 56px;
    padding: 8px 2px 6px;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: #ffffff;
    font: inherit;
    font-size: 11px;
    font-weight: 600;
    line-height: 1.15;
    text-align: center;
    overflow-wrap: anywhere;
    cursor: pointer;
    touch-action: manipulation;
    transition: opacity 0.2s ease, background 0.2s ease;
  }
  button + button {
    border-left: 1px solid rgba(255, 255, 255, 0.1);
  }
  svg {
    flex: none;
    font-size: 20px;
    color: #7ff3e6;
  }
  button:active {
    background: rgba(127, 243, 230, 0.18);
  }
  button:focus-visible {
    outline: 2px solid #ffd001;
    outline-offset: -3px;
  }
  /* уже на краю — далі нікуди */
  button[aria-disabled="true"] {
    opacity: 0.4;
  }
  @media (prefers-reduced-motion: reduce) {
    button {
      transition: none;
    }
  }
`;

const calm = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** areaRef — прокручувана область; edge — "top" | "bottom" | null; розділи шукаємо за data-help-section. */
export default function HelpBottomNav({ areaRef, edge }) {
  const behavior = () => (calm() ? "auto" : "smooth");
  const toEdge = (bottom) => {
    const area = areaRef.current;
    area?.scrollTo({ top: bottom ? area.scrollHeight : 0, behavior: behavior() });
  };
  const toSection = (id) => {
    const box = areaRef.current?.querySelector(`[data-help-section="${id}"]`);
    if (!box) return;
    box.scrollIntoView({ block: "start", behavior: behavior() });
    // коротко підсвічуємо, щоб було видно, куди потрапили
    box.firstElementChild?.animate?.([{ outline: "2px solid #ffd84d", outlineOffset: "-2px" }, { outline: "2px solid transparent", outlineOffset: "-2px" }], { duration: 1800, easing: "ease-in" });
  };
  const items = [
    { id: "top", Icon: FiArrowUp, label: i18n.t("modals.UserSearchModal.vhoru"), go: () => toEdge(false), off: edge === "top" },
    { id: "contacts", Icon: FiMail, label: i18n.t("modals.UserSearchModal.kontakty"), go: () => toSection("contacts") },
    { id: "powered", Icon: FiLayers, label: i18n.t("ui.HeroCredits.pratsiuieNaBazi").replace(/:$/, ""), go: () => toSection("powered") },
    { id: "thanks", Icon: FiHeart, label: i18n.t("ui.Header.podiaka"), go: () => toSection("thanks") },
    { id: "bottom", Icon: FiArrowDown, label: i18n.t("modals.UserSearchModal.donyzu"), go: () => toEdge(true), off: edge === "bottom" },
  ];
  return (
    <Bar aria-label={i18n.t("modals.UserSearchModal.navchannia")}>
      {items.map(({ id, Icon, label, go, off }) => (
        <button key={id} type="button" onClick={go} aria-disabled={off || undefined}>
          <Icon aria-hidden="true" />
          {label}
        </button>
      ))}
    </Bar>
  );
}
