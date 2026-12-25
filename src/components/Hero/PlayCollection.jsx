import React, { useCallback, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { FiChevronLeft, FiChevronRight, FiImage, FiRotateCcw } from "react-icons/fi";
import i18n from "../../i18n/i18n.js";
import { isAnimationsDisabled } from "../../utils/animationsPref.js";

// Колекція «Погратися»: невеликі інтерактивні полотна, результат яких можна
// одним кліком зробити своїм фоном. Ідея подачі — карусель-колекція інтерактивних
// штук, а «Чорнило» навіяне однойменною роботою Felix Rieseberg (Ink).
// Код і візуал тут власні, не копія.

const W = 960;
const H = 540;

const rand = (a, b) => a + Math.random() * (b - a);

/* ───────────────────────── Іграшка 1 · Чорнило ───────────────────────── */

const INK_COLORS = ["#10206b", "#c4284a", "#0f6b57", "#c9731f", "#1a1a1f", "#e8b21a"];
const PAPER = "#eef1f0";

function useInk(canvasRef, color, resetKey) {
  const ref = useRef({ color });
  ref.current.color = color;
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    let last = null;
    let speed = 0;
    let down = false;
    const pos = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
    };
    const blot = (x, y, radius) => {
      ctx.fillStyle = ref.current.color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    };
    // Чорнило «тягнеться» за курсором: швидше рух — тонша, але довша смуга з пасмами
    const move = (e) => {
      const p = pos(e);
      if (!down) {
        last = p;
        return;
      }
      const dx = p.x - last.x;
      const dy = p.y - last.y;
      const dist = Math.hypot(dx, dy);
      speed = speed * 0.8 + dist * 0.2;
      const radius = Math.max(2, 26 - speed * 0.7);
      const steps = Math.max(1, Math.ceil(dist / 3));
      for (let i = 0; i < steps; i += 1) {
        const t = i / steps;
        const x = last.x + dx * t;
        const y = last.y + dy * t;
        blot(x, y, radius);
        // пасма-«ворсинки» вздовж руху, щоб виглядало як вологий мазок
        if (Math.random() < 0.35) blot(x + rand(-radius, radius) * 0.9, y + rand(-radius, radius) * 0.9, rand(0.6, 2.2));
      }
      last = p;
    };
    const start = (e) => {
      down = true;
      last = pos(e);
      canvas.setPointerCapture?.(e.pointerId);
      blot(last.x, last.y, 12);
    };
    const end = () => {
      down = false;
      speed = 0;
    };
    canvas.addEventListener("pointerdown", start);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    return () => {
      canvas.removeEventListener("pointerdown", start);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", end);
      canvas.removeEventListener("pointercancel", end);
    };
  }, [canvasRef, resetKey]);
}

const InkToy = ({ canvasRef, resetKey }) => {
  const [color, setColor] = useState(INK_COLORS[0]);
  useInk(canvasRef, color, resetKey);
  return (
    <>
      <Canvas ref={canvasRef} width={W} height={H} style={{ background: PAPER, cursor: "crosshair" }} aria-label={i18n.t("ui.BgModal.playInkName")} />
      <Palette>
        {INK_COLORS.map((c) => (
          <Swatch key={c} type="button" $color={c} $active={c === color} onClick={() => setColor(c)} aria-label={c} />
        ))}
      </Palette>
    </>
  );
};

/* ───────────────────────── Карусель ───────────────────────── */

const TOYS = [
  { id: "ink", Toy: InkToy, title: "playInkName", hint: "playInkHint", credit: "Felix Rieseberg · Ink", creditUrl: "https://felixrieseberg.com" },
];

const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;
const Head = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  small {
    display: block;
    font-size: 11px;
    font-weight: 600;
    color: var(--bm-muted, #8a8d9b);
  }
  h4 {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
    font-family: var(--font-serif);
    color: var(--bm-text, #fff);
  }
`;
const Arrows = styled.div`
  display: flex;
  gap: 6px;
`;
const Arrow = styled.button`
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  background: rgba(128, 128, 128, 0.28);
  color: var(--bm-text, #fff);
  font-size: 18px;
  &:hover { background: rgba(128, 128, 128, 0.45); }
  &:focus-visible { outline: 2px solid var(--brand-amber); outline-offset: 2px; }
`;
const Stage = styled.div`
  position: relative;
  border-radius: 16px;
  overflow: hidden;
  aspect-ratio: 16 / 9;
  background: #0b0e18;
  touch-action: none;
`;
const Canvas = styled.canvas`
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
`;
const Palette = styled.div`
  position: absolute;
  left: 12px;
  bottom: 12px;
  display: flex;
  gap: 6px;
  padding: 6px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.7);
  backdrop-filter: blur(6px);
`;
const Swatch = styled.button`
  width: 22px;
  height: 22px;
  border-radius: 50%;
  cursor: pointer;
  background: ${(p) => p.$color};
  border: 2px solid ${(p) => (p.$active ? "#fff" : "transparent")};
  box-shadow: ${(p) => (p.$active ? `0 0 0 2px ${p.$color}` : "none")};
`;
const Foot = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  p { margin: 0; font-size: 12px; color: var(--bm-muted, #8a8d9b); }
  em { font-style: normal; font-size: 11px; opacity: 0.85; }
`;
const Actions = styled.div`
  display: flex;
  gap: 6px;
`;
const Action = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 8px;
  border: 1px solid rgba(255, 179, 108, 0.35);
  background: rgba(255, 179, 108, 0.12);
  color: var(--bm-label, #ffc996);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  &:hover { background: rgba(255, 179, 108, 0.24); }
  &:focus-visible { outline: 2px solid var(--brand-amber); outline-offset: 2px; }
`;
const Dots = styled.div`
  display: flex;
  justify-content: center;
  gap: 6px;
`;
const Dot = styled.button`
  width: ${(p) => (p.$active ? "22px" : "8px")};
  height: 8px;
  border-radius: 8px;
  border: none;
  padding: 0;
  cursor: pointer;
  background: ${(p) => (p.$active ? "#ffb36c" : "rgba(128,128,128,0.45)")};
  transition: width 0.2s;
`;

// onSave(file) — завантажує файл так само, як «Завантажити своє» (стиснення й ліміти вже там)
const PlayCollection = ({ onSave }) => {
  const [index, setIndex] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const canvasRef = useRef(null);
  const { Toy, title, hint, credit, creditUrl, id } = TOYS[index];
  const go = (step) => setIndex((i) => (i + step + TOYS.length) % TOYS.length);

  const save = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !onSave) return;
    canvas.toBlob(
      (blob) => {
        if (blob) onSave(new File([blob], `${id}-${Date.now()}.png`, { type: "image/png" }));
      },
      "image/png",
    );
  }, [id, onSave]);

  return (
    <Wrap>
      <Head>
        <div>
          <small>{i18n.t("ui.BgModal.playCollection")}</small>
          <h4>{i18n.t(`ui.BgModal.${title}`)}</h4>
        </div>
        {TOYS.length > 1 && <Arrows>
          <Arrow type="button" onClick={() => go(-1)} aria-label={i18n.t("ui.BgModal.playPrev")}><FiChevronLeft /></Arrow>
          <Arrow type="button" onClick={() => go(1)} aria-label={i18n.t("ui.BgModal.playNext")}><FiChevronRight /></Arrow>
        </Arrows>}
      </Head>
      <Stage>
        <Toy key={`${id}-${resetKey}`} canvasRef={canvasRef} resetKey={resetKey} />
      </Stage>
      <Foot>
        <div>
          <p>{i18n.t(`ui.BgModal.${hint}`)}</p>
          {credit && (
            <em>
              {i18n.t("ui.BgModal.playInspiredBy")}:{" "}
              {creditUrl ? (
                <a href={creditUrl} target="_blank" rel="noopener noreferrer" style={{ color: "inherit", textDecoration: "underline" }}>{credit}</a>
              ) : credit}
            </em>
          )}
          {id === "ink" && <p style={{ fontSize: "11px", marginTop: "2px" }}>{i18n.t("ui.BgModal.playInkAbout")}</p>}
        </div>
        <Actions>
          <Action type="button" onClick={() => setResetKey((k) => k + 1)}><FiRotateCcw aria-hidden="true" /> {i18n.t("ui.BgModal.playClear")}</Action>
          <Action type="button" onClick={save}><FiImage aria-hidden="true" /> {i18n.t("ui.BgModal.playSave")}</Action>
        </Actions>
      </Foot>
      {TOYS.length > 1 && <Dots>
        {TOYS.map((toy, i) => (
          <Dot key={toy.id} type="button" $active={i === index} onClick={() => setIndex(i)} aria-label={i18n.t(`ui.BgModal.${toy.title}`)} />
        ))}
      </Dots>}
    </Wrap>
  );
};

export default PlayCollection;
