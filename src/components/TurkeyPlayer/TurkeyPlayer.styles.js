// Стилі програвача .turkey: темне вікно на кшталт «Медіапрогравача» Windows, акцент — помаранчевий,
// індик — коричневий (#d4a373). Усі кольори явні, щоб не залежати від теми Стихії.
import styled from "styled-components";

export const ACCENT = "#e8833a";
export const TURKEY = "#d4a373";

export const Wrap = styled.div`
  position: fixed; inset: 0; z-index: 99999; display: grid;
  grid-template-columns: 260px 1fr; grid-template-rows: 1fr auto;
  background: #1b1b20; color: #ececf1; font-family: inherit;
  input[type="range"] { accent-color: ${ACCENT}; }
  @media (max-width: 760px) { grid-template-columns: 1fr; grid-template-rows: auto 1fr auto; }
`;

// ── Бокова панель ──
export const Side = styled.nav`
  background: #202026; border-right: 1px solid rgba(255, 255, 255, 0.06);
  display: flex; flex-direction: column; gap: 4px; padding: 12px 8px; min-height: 0; overflow-y: auto;
  @media (max-width: 760px) {
    flex-direction: row; flex-wrap: wrap; overflow: visible; border-right: 0;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06); padding: 8px;
  }
`;
export const Brand = styled.div`
  display: flex; align-items: center; gap: 10px; padding: 6px 10px 12px; font-size: 14px; color: #d6d6dc;
  @media (max-width: 760px) { display: none; }
`;
export const Search = styled.label`
  display: flex; align-items: center; gap: 8px; margin: 0 4px 10px; padding: 8px 12px; border-radius: 6px;
  background: #2b2b31; border-bottom: 2px solid rgba(255, 255, 255, 0.25); color: #a9a9b3;
  &:focus-within { border-bottom-color: ${ACCENT}; }
  input { flex: 1; min-width: 0; background: transparent; border: 0; outline: 0; color: #ececf1; font-size: 15px; }
  @media (max-width: 760px) { flex: 1 1 100%; margin: 0 0 6px; }
`;
export const NavBtn = styled.button`
  position: relative; display: flex; align-items: center; gap: 14px; width: 100%; padding: 11px 14px;
  border: 0; border-radius: 6px; cursor: pointer; font-size: 15px; text-align: left;
  background: ${(p) => (p.$active ? "rgba(255,255,255,0.07)" : "transparent")}; color: #ececf1;
  &:hover { background: rgba(255, 255, 255, 0.09); }
  &::before {
    content: ""; position: absolute; left: 0; top: 30%; bottom: 30%; width: 3px; border-radius: 3px;
    background: ${(p) => (p.$active ? ACCENT : "transparent")};
  }
  svg { font-size: 19px; flex-shrink: 0; }
  @media (max-width: 760px) { width: auto; padding: 8px 10px; font-size: 13px; gap: 6px; span { display: none; } }
`;
export const SideSep = styled.div`
  height: 1px; background: rgba(255, 255, 255, 0.08); margin: 8px 4px;
  @media (max-width: 760px) { display: none; }
`;
export const SideBottom = styled.div`margin-top: auto; @media (max-width: 760px) { margin-top: 0; }`;

// ── Основна частина ──
export const Main = styled.main`min-height: 0; overflow-y: auto; padding: 28px 36px 36px; @media (max-width: 760px) { padding: 16px; }`;
export const PageHead = styled.div`
  display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 22px;
  h1 { font-size: 40px; font-weight: 700; margin: 0 auto 0 0; letter-spacing: -0.01em; color: #fff; }
  @media (max-width: 760px) { h1 { font-size: 26px; } }
`;
export const H2 = styled.h2`font-size: 21px; font-weight: 600; margin: 8px 0 18px; color: #fff;`;
export const Muted = styled.p`color: #a9a9b3; font-size: 14px; margin: 0 0 16px;`;

export const Btn = styled.button`
  display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 6px; cursor: pointer;
  border: 1px solid rgba(255, 255, 255, 0.14); background: ${(p) => (p.$primary ? ACCENT : "#2b2b31")};
  color: ${(p) => (p.$primary ? "#1b1b20" : "#ececf1")}; font-size: 14px; font-weight: ${(p) => (p.$primary ? 600 : 400)};
  &:hover { filter: brightness(1.15); }
  &:disabled { opacity: 0.5; cursor: default; }
  svg { font-size: 16px; }
`;

export const Grid = styled.div`
  display: grid; gap: 22px 18px; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  @media (max-width: 760px) { grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 14px; }
`;
export const Card = styled.div`
  position: relative; min-width: 0; cursor: pointer;
  &:hover .cover { border-color: rgba(255, 255, 255, 0.3); }
  &:hover .hover-actions, &:focus-within .hover-actions { opacity: 1; }
`;
export const CoverBox = styled.div`
  aspect-ratio: 1; width: 100%; border-radius: 6px; overflow: hidden; display: flex; align-items: center;
  justify-content: center; background: #26262c; border: 1px solid rgba(255, 255, 255, 0.1); color: #c9c9d0;
  img { width: 100%; height: 100%; object-fit: cover; display: block; }
`;
export const CardTitle = styled.div`
  margin-top: 10px; font-size: 15px; font-weight: 600; line-height: 1.3; color: #fff;
  display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: break-word;
`;
export const CardSub = styled.div`font-size: 13px; color: #a9a9b3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`;
export const HoverActions = styled.div`
  position: absolute; left: 8px; right: 8px; top: 8px; display: flex; justify-content: space-between;
  opacity: 0; transition: opacity 0.15s;
  @media (hover: none) { opacity: 1; }
`;
export const RoundBtn = styled.button`
  width: 38px; height: 38px; border-radius: 50%; border: 0; cursor: pointer; font-size: 17px;
  display: inline-flex; align-items: center; justify-content: center;
  background: ${(p) => (p.$accent ? ACCENT : "rgba(20,20,24,0.85)")}; color: ${(p) => (p.$accent ? "#1b1b20" : "#fff")};
  &:hover { filter: brightness(1.15); }
`;
export const Menu = styled.div`
  position: absolute; z-index: 5; top: 50px; right: 8px; min-width: 220px; padding: 6px; border-radius: 8px;
  background: #2b2b31; border: 1px solid rgba(255, 255, 255, 0.12); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
  button {
    display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 10px; border: 0; border-radius: 5px;
    background: transparent; color: #ececf1; font-size: 14px; text-align: left; cursor: pointer;
    &:hover { background: rgba(255, 255, 255, 0.08); }
  }
  hr { border: 0; height: 1px; background: rgba(255, 255, 255, 0.1); margin: 4px 0; }
`;

export const Rows = styled.div`display: flex; flex-direction: column; gap: 2px;`;
export const Row = styled.div`
  display: grid; grid-template-columns: 44px 1fr auto; align-items: center; gap: 12px; padding: 6px 10px;
  border-radius: 6px; cursor: pointer;
  background: ${(p) => (p.$current ? "rgba(232,131,58,0.14)" : "transparent")};
  &:hover { background: ${(p) => (p.$current ? "rgba(232,131,58,0.2)" : "rgba(255,255,255,0.06)")}; }
  .thumb { width: 44px; height: 44px; }
  .t { min-width: 0; }
  .t b { display: block; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: ${(p) => (p.$current ? ACCENT : "#fff")}; }
  .t small { font-size: 12px; color: #a9a9b3; }
  .a { display: flex; gap: 2px; }
`;
export const IconBtn = styled.button`
  width: 34px; height: 34px; border: 0; border-radius: 6px; cursor: pointer; background: transparent; color: #d6d6dc;
  display: inline-flex; align-items: center; justify-content: center; font-size: 16px;
  &:hover { background: rgba(255, 255, 255, 0.1); color: #fff; }
  &:disabled { opacity: 0.35; cursor: default; }
`;
export const FolderRow = styled.div`
  display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 6px; background: #232329;
  font-size: 13px; color: #d6d6dc; span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`;

// ── Нижня панель ──
export const Bar = styled.footer`
  grid-column: 1 / -1; background: #202026; border-top: 1px solid rgba(255, 255, 255, 0.06);
  padding: 10px 20px 14px; display: flex; flex-direction: column; gap: 8px;
  @media (max-width: 760px) { padding: 8px 12px 12px; }
`;
export const Progress = styled.div`
  display: flex; align-items: center; gap: 14px; font-size: 13px; font-variant-numeric: tabular-nums; color: #d6d6dc;
  input { flex: 1; min-width: 0; }
`;
export const BarRow = styled.div`
  display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 12px;
  @media (max-width: 900px) { grid-template-columns: 1fr; justify-items: center; }
`;
export const NowInfo = styled.div`
  display: flex; align-items: center; gap: 14px; min-width: 0;
  .cv { width: 64px; height: 64px; flex-shrink: 0; }
  .t { min-width: 0; display: flex; flex-direction: column; }
  b { font-size: 19px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #fff; }
  small { font-size: 13px; color: #a9a9b3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
`;
export const Center = styled.div`display: flex; align-items: center; gap: 10px;`;
export const Right = styled.div`
  display: flex; align-items: center; gap: 6px; justify-content: flex-end; flex-wrap: wrap;
  input[type="range"] { width: 96px; }
`;
export const CtrlBtn = styled.button`
  position: relative; background: transparent; border: 0; width: 40px; height: 40px; border-radius: 8px;
  color: ${(p) => (p.$on ? ACCENT : "#ececf1")}; font-size: 20px; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center;
  sub { position: absolute; bottom: 3px; font-size: 9px; }
  &:hover { background: rgba(255, 255, 255, 0.08); }
  &:disabled { opacity: 0.35; cursor: default; }
`;
export const PlayBtn = styled.button`
  width: 60px; height: 60px; border-radius: 50%; cursor: pointer; font-size: 24px; color: #fff;
  border: 3px solid transparent;
  background-image: linear-gradient(#202026, #202026), linear-gradient(135deg, ${ACCENT}, #a04ad6);
  background-origin: border-box; background-clip: padding-box, border-box;
  display: inline-flex; align-items: center; justify-content: center;
  &:hover { filter: brightness(1.15); }
`;
export const LiveStrip = styled.div`
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 13px; color: #a9a9b3;
  input[type="datetime-local"] {
    background: #2b2b31; color: #ececf1; border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 5px;
    padding: 4px 6px; font-size: 13px; color-scheme: dark;
  }
`;
export const Chip = styled.span`
  display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 999px;
  background: rgba(212, 163, 115, 0.12); border: 1px solid rgba(212, 163, 115, 0.35); color: #f1dcc6;
  ${(p) => (p.$preview ? "border-style: dashed;" : "")}
`;
export const Params = styled.span`font-size: 12px; color: #8d8d97; font-variant-numeric: tabular-nums;`;
export const DropHint = styled.div`
  position: fixed; inset: 0; z-index: 100000; pointer-events: none; display: flex; align-items: center; justify-content: center;
  background: rgba(232, 131, 58, 0.12); border: 3px dashed ${ACCENT}; font-size: 22px; color: #fff;
`;
