// Піксельні образи Доміно й Кейт: класичний, пергамент («Чорнило») і дракон із сакурою («Сакура»).
// Основа — наявні шари індиків media/characters/festive-*, решту домальовано тут.
// Запуск: node scripts/build-turkey-looks.mjs [тека для проби або ""] [all] [вигляд]   (потрібен ffmpeg)
/* global process, Buffer, console */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";

const SRC = "src/media/characters/";
const preview = process.argv[2] || undefined;
const OUT = preview ? `${preview}/` : SRC;
const BLOCK = 2.925; // розмір «пікселя» у файлах festive-*
const W = 320, H = 180, GROUND = 164;
const FPS = 12, FRAMES = 72;

/* ───────── Полотно ───────── */
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const col = (c) => (typeof c === "string" ? hex(c) : c);
const hash = (x, y, s = 0) => { let n = (x * 374761393 + y * 668265263 + s * 982451653) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const ramp = (stops) => { const s = stops.map(([p, c]) => [p, hex(c)]); return (l) => { let i = 0; while (i < s.length - 2 && l > s[i + 1][0]) i++; return mix(s[i][1], s[i + 1][1], Math.min(1, Math.max(0, (l - s[i][0]) / (s[i + 1][0] - s[i][0])))); }; };

class Canvas {
  constructor(w, h) { this.w = w; this.h = h; this.d = Buffer.alloc(w * h * 4); }
  at(x, y) { const i = (y * this.w + x) * 4; return x < 0 || y < 0 || x >= this.w || y >= this.h ? [0, 0, 0, 0] : [...this.d.subarray(i, i + 4)]; }
  px(x, y, c, a = 1) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, k = this.d[i + 3] ? a : 1; c = col(c);
    if (!this.d[i + 3] && a < 0.5) return;
    for (let j = 0; j < 3; j++) this.d[i + j] = Math.round(this.d[i + j] * (1 - k) + c[j] * k);
    this.d[i + 3] = 255;
  }
  rect(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c, a); }
  line(x0, y0, x1, y1, c, t = 1, a = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) this.dot(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c, t, a);
  }
  dot(x, y, c, t, a) { if (t <= 1) return this.px(x, y, c, a); const r = t / 2; for (let j = Math.ceil(-r); j <= r; j++) for (let i = Math.ceil(-r); i <= r; i++) if (i * i + j * j <= r * r + 0.3) this.px(x + i, y + j, c, a); }
  // Квадратична крива; товщина може звужуватись: t0 → t1
  curve(p0, p1, p2, c, t0 = 1, t1 = t0) { for (let i = 0; i <= 60; i++) { const t = i / 60, u = 1 - t; this.dot(u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1], typeof c === "function" ? c(t) : c, t0 + (t1 - t0) * t, 1); } }
  ell(cx, cy, rx, ry, c, a) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.px(x, y, typeof c === "function" ? c(x, y) : c, a); }
  poly(pts, c, a) {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs = [];
      pts.forEach(([x0, y0], i) => { const [x1, y1] = pts[(i + 1) % pts.length]; if (y0 <= y !== y1 <= y) xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)); });
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) this.px(x, y, typeof c === "function" ? c(x, y) : c, a);
    }
  }
  art(x, y, rows, pal) { rows.forEach((r, j) => [...r].forEach((ch, i) => pal[ch] && this.px(x + i, y + j, pal[ch]))); }
  // Темний обвід довкола малюнка
  outline(c) { const o = Buffer.from(this.d); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const i = (y * this.w + x) * 4; if (o[i + 3]) continue; const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < this.w && y + b < this.h && o[((y + b) * this.w + x + a) * 4 + 3]); if (near) this.px(x, y, c); } return this; }
  // breathe: рядки вище split опускаються на піксель
  put(src, ox, oy, split = 0, down = 0) { for (let y = 0; y < src.h; y++) { if (down && y === split - 1) continue; for (let x = 0; x < src.w; x++) { const i = (y * src.w + x) * 4; if (src.d[i + 3]) this.px(ox + x, oy + y + (down && y < split ? 1 : 0), [src.d[i], src.d[i + 1], src.d[i + 2]]); } } }
  image(scale) { return sharp(this.d, { raw: { width: this.w, height: this.h, channels: 4 } }).resize(this.w * scale, this.h * scale, { kernel: "nearest" }); }
}

const native = async (name, w, h) => {
  const { data, info } = await sharp(`${SRC}${name}.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const c = new Canvas(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (Math.min(info.height - 1, Math.floor((y + 0.5) * BLOCK)) * info.width + Math.min(info.width - 1, Math.floor((x + 0.5) * BLOCK))) * 4;
    if (data[i + 3] > 127) c.px(x, y, [data[i], data[i + 1], data[i + 2]]);
  }
  return c;
};
const kind = ([r, g, b]) => { const s = Math.max(r, g, b) - Math.min(r, g, b); if (s < 26) return "feather"; if (b > r + 12) return "blue"; if (r - g > 26 && b > g - 6) return "red"; if (r - g > 60 && g < 110) return "red"; return r - b > 26 ? (g > 120 && r - g < 90 ? "beak" : "red") : "feather"; };
const lum = ([r, g, b]) => (r * 0.3 + g * 0.59 + b * 0.11) / 255;

/* ───────── Шари індиків ───────── */
const [dBase, dPaper, dFull, kBase, kTail, kFull, plant] = await Promise.all([
  native("festive-domino-base-noshadow", 108, 94), native("festive-domino-paper", 108, 94), native("festive-domino", 108, 94),
  native("festive-kate-base-nocan", 86, 76), native("festive-kate-tail", 86, 76),
  native("festive-kate", 86, 76), native("festive-plant", 24, 26),
]);
const MX = 26, MY = 22; // поля довкола індика — для рогів, хвоста, меча

const paint = (dst, src, map, test = () => true) => { for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const p = src.at(x, y); if (!p[3] || !test(x, y, p)) continue; const c = map(p, x, y); if (c) dst.px(x + MX, y + MY, c); } };
const edgeDist = (src, x, y, max = 3) => { for (let r = 1; r <= max; r++) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, -r], [r, -r], [-r, r]]) if (!src.at(x + a, y + b)[3]) return r; return max + 1; };
const isHand = (x, y, p) => (x < 71 && y > 56 && y < 71 && kind(p) === "feather" && !(x > 58 && p[0] - p[2] > 9)) || (x > 94 && y > 56 && y < 70 && Math.abs(p[0] - p[2]) < 12);
const blossom = (c, x, y, a = "#ffc4d6", b = "#c93b6b") => { c.art(x - 2, y - 2, [".aa..", "aaaaa", "aabaa", ".aaa.", ".a.a."], { a, b }); };

/* ───────── Пергаментний Доміно ───────── */
const PARCH = ramp([[0, "#2e1a0c"], [0.35, "#7b5228"], [0.55, "#bb8d4f"], [0.72, "#e2c083"], [0.86, "#f5e0ab"], [1, "#fff3d0"]]);
const WAX = ramp([[0, "#4a0f0d"], [0.35, "#9c2a22"], [0.6, "#d05a45"], [1, "#f2a58c"]]);
const INKBLUE = ramp([[0, "#17233c"], [0.45, "#3d5681"], [1, "#9cb3d2"]]);
const GOLD = ramp([[0, "#5a3a10"], [0.4, "#a87424"], [0.75, "#e3b955"], [1, "#fff0b8"]]);

const LETTERS = { С: ["###", "#..", "#..", "#..", "###"], Т: ["###", ".#.", ".#.", ".#.", ".#."], И: ["#..#", "#.##", "##.#", "#..#", "#..#"], Х: ["#.#", "#.#", ".#.", "#.#", "#.#"], І: ["#", "#", "#", "#", "#"], Я: ["###", "#.#", "###", ".##", "#.#"], Н: ["#.#", "#.#", "###", "#.#", "#.#"], О: ["###", "#.#", "#.#", "#.#", "###"], В: ["##.", "#.#", "##.", "#.#", "##."] };
const word = (c, x, y, text, color) => { for (const ch of text) { c.art(x, y, LETTERS[ch], { "#": color }); x += LETTERS[ch][0].length + 1; } };

const parchmentDomino = (f) => {
  const c = new Canvas(108 + MX * 2, 94 + MY);
  const at = (x, y) => [x + MX, y + MY];
  const INK = "#3a2110";
  paint(c, dFull, (p, x, y) => {
    const k = kind(p), l = lum(p);
    if (k === "red") return y > 68 ? GOLD(l * 0.9) : WAX(l);
    if (k === "blue") return INKBLUE(l);
    if (k === "beak") return GOLD(l);
    const e = edgeDist(dFull, x, y);
    // Обпалені й трохи рвані краї аркуша
    if (e === 1 && x < 50 && hash(x, y, 4) > 0.72) return null;
    return e === 1 ? mix(PARCH(l), hex("#4a2810"), 0.75) : e === 2 ? mix(PARCH(l), hex("#8a5524"), 0.45) : PARCH(l);
  }, (x, y, p) => y < 86 && !(dPaper.at(x, y)[3] && x > 58) || (y >= 76 && y < 89 && kind(p) === "red"));
  // Рядки письма на пір'ї
  for (let y = 11; y < 74; y += 3) for (let x = 5; x < 58; x++) { const p = dFull.at(x, y); if (p[3] && lum(p) > 0.76 && kind(p) === "feather" && edgeDist(dFull, x, y, 2) > 2 && hash(Math.floor(x / 3), y, 9) > 0.3 && x % 3 !== 2) c.px(...at(x, y), hash(x, y) > 0.35 ? "#8a5e34" : "#b08650"); }
  // Мапа скарбів на хвості: пунктир і хрестик
  const route = [[7, 44], [11, 37], [7, 30], [13, 24], [19, 27], [25, 21], [22, 15]];
  let step = 0;
  for (let i = 0; i + 1 < route.length; i++) for (let t = 0; t < 1; t += 0.12) { step++; if (step % 4 < 2) c.dot(...at(route[i][0] + (route[i + 1][0] - route[i][0]) * t, route[i][1] + (route[i + 1][1] - route[i][1]) * t), "#a32a1c", 1.6, 1); }
  c.art(...at(24, 9), ["x...x", ".x.x.", "..x..", ".x.x.", "x...x"], { x: "#b3261a" });
  c.art(...at(31, 40), ["...n...", "...n...", "..nnn..", "wnnonne", "..sss..", "...s...", "...s..."], { n: "#a32a1c", s: INK, w: INK, e: INK, o: "#fff3d0" });
  // Сувій
  const P = [[63, 44], [105, 41], [101, 76], [57, 78]].map(([x, y]) => at(x, y));
  c.poly(P, (x, y) => mix(hex("#fdf0c8"), hex("#dcb878"), Math.max(0, (hash(x >> 2, y >> 2, 2) - 0.72) * 1.4)));
  for (const [a, b] of [[at(61, 43), at(107, 40)], [at(55, 78), at(103, 76)]]) { c.line(a[0], a[1], b[0], b[1], "#6b3f18", 5); c.line(a[0], a[1] - 1, b[0], b[1] - 1, "#d9ad68", 3); c.line(a[0] + 1, a[1] - 2, b[0] - 1, b[1] - 2, "#f7e2ae", 1); for (const e of [a, b]) c.dot(e[0], e[1], "#8c2a1e", 5, 1); }
  word(c, ...at(72, 48), "СТИХІЯ", "#8c2a1e");
  // Перо дописує рядки: рядок за рядком, потім пауза
  const total = 5 * 24, done = Math.min(total, Math.floor((f / (FRAMES * 0.72)) * total));
  let tip = at(92, 72);
  for (let n = 0; n < done; n++) { const row = Math.floor(n / 24), i = n % 24, x = 71 + i - row * 0.5, y = 56 + row * 3.4 - i * 0.05; if (i % 6 < 4 + (row % 2)) c.px(...at(x, y), INK); tip = at(x, y); }
  c.art(...at(62, 58), ["..y..", ".yyy.", "yyoyy", ".yyy.", "..y.."], { y: "#c98a1e", o: "#fff3d0" });
  paint(c, dPaper, (p) => PARCH(lum(p)), isHand);
  const [qx, qy] = tip, sw = f % 4 < 2 ? 0 : 1;
  c.line(qx, qy, qx + 5, qy - 7, "#3a2110");
  c.curve([qx + 5, qy - 7], [qx + 10, qy - 18], [qx + 19 + sw, qy - 27], (t) => (t > 0.8 ? "#8a5524" : "#fff6dc"), 3, 5);
  c.curve([qx + 5, qy - 7], [qx + 11, qy - 18], [qx + 19 + sw, qy - 27], "#a87c48");
  if (f > 40 && f < 44) for (const x of [54, 66]) c.rect(...at(x, 8), 3, 4, "#7d221c");
  return c.outline("#2a160a");
};

/* ───────── Кейт — розписаний аркуш ───────── */
const SHEET = ramp([[0, "#33241a"], [0.35, "#8f7d66"], [0.6, "#d3c5aa"], [0.76, "#f4ecd9"], [1, "#fffdf6"]]);
const CORAL = ramp([[0, "#5b1d19"], [0.45, "#b8483c"], [0.7, "#e88a76"], [1, "#ffd9c8"]]);

const petrykivka = (c, x, y, r, t, main = "#c8281e", light = "#f0705a") => {
  if (t <= 0) return;
  const R = r * Math.min(1, t);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.3; c.line(x, y, x + Math.cos(a) * R, y + Math.sin(a) * R, main, R > 4 ? 3 : 2); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.3; c.px(x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8, light); }
  c.dot(x, y, "#f3b92b", Math.max(1, R * 0.7), 1); c.px(x, y, "#7a3d0c");
};
const leaf = (c, x0, y0, x1, y1, color = "#2f7a3a") => { const mx = (x0 + x1) / 2 - (y1 - y0) * 0.28, my = (y0 + y1) / 2 + (x1 - x0) * 0.28; c.curve([x0, y0], [mx, my], [x1, y1], color, 2.6, 1); };
const berries = (c, pts, color) => pts.forEach(([x, y]) => { c.dot(x, y, color, 2, 1); });

const paintedKate = (f) => {
  const c = new Canvas(86 + MX * 2, 76 + MY), at = (x, y) => [x + MX, y + MY];
  const map = (src) => (p, x, y) => { const k = kind(p), l = lum(p); if (k !== "feather") return y > 54 ? GOLD(l * 0.95) : k === "beak" ? GOLD(l) : CORAL(l); if (l < 0.12) return hex("#20314f"); return edgeDist(src, x, y, 1) === 1 ? mix(SHEET(l), hex("#7a5a3a"), 0.55) : SHEET(l); };
  paint(c, kTail, map(kTail)); paint(c, kBase, map(kBase), (x, y, p) => !(x > 63 && y > 47 && lum(p) < 0.75 && x > 66));
  // Згини аркуша
  for (const [a, b] of [[[21, 40], [38, 22]], [[40, 54], [62, 24]]]) c.line(...at(...a), ...at(...b), "#d9cbb0", 1, 0.8);
  const g = f / FRAMES, t = (s) => (g > 0.9 ? 1 : Math.min(1, Math.max(0, (g - s) * 9)));
  const L = (s, ...a) => t(s) > 0.4 && leaf(c, ...at(a[0], a[1]), ...at(a[2], a[3]), a[4]);
  L(0.1, 44, 38, 34, 48); L(0.12, 48, 40, 60, 46); L(0.14, 44, 34, 36, 28, "#4c9a4a"); L(0.16, 50, 34, 60, 30, "#4c9a4a"); L(0.2, 46, 42, 48, 51); L(0.22, 52, 42, 58, 51, "#4c9a4a");
  petrykivka(c, ...at(47, 38), 7, t(0.02));
  petrykivka(c, ...at(28, 40), 5, t(0.24), "#1f56a5", "#7fb0ea"); L(0.3, 28, 45, 34, 51); L(0.3, 26, 35, 23, 29, "#4c9a4a"); L(0.32, 31, 37, 35, 32);
  petrykivka(c, ...at(64, 40), 3.6, t(0.36), "#e08a1c", "#ffd36b");
  if (t(0.42) > 0.5) { berries(c, [at(38, 25), at(41, 24), at(44, 25)], "#c8281e"); berries(c, [at(23, 47), at(25, 49), at(28, 50)], "#e08a1c"); berries(c, [at(56, 25), at(59, 27)], "#1f56a5"); }
  if (t(0.48) > 0.5) { leaf(c, ...at(70, 47), ...at(80, 56), "#1f56a5"); leaf(c, ...at(69, 51), ...at(76, 58), "#c8281e"); berries(c, [at(72, 52)], "#f3b92b"); }
  // Пензлик у дзьобі
  const b = f % 24 < 12 ? 0 : 1;
  c.line(...at(20, 11), ...at(6, 20 + b), "#a8642a", 2); c.line(...at(9, 18 + b), ...at(6, 20 + b), "#c9ced6", 2); c.line(...at(5, 21 + b), ...at(1, 25 + b), "#5a2413", 3); c.dot(...at(1, 26 + b), "#d3301f", 3, 1);
  if (f > 20 && f < 24) c.rect(...at(25, 5), 2, 3, "#d8705f");
  return c.outline("#2a160a");
};

/* ───────── Доміно — Білий Дракон ───────── */
const PEARL = ramp([[0, "#26345a"], [0.35, "#6d85b8"], [0.58, "#b4c9ea"], [0.75, "#e3edfb"], [1, "#ffffff"]]);
const CRIMSON = ramp([[0, "#4b0a1c"], [0.35, "#b01e3c"], [0.6, "#e4566a"], [1, "#ffc2c4"]]);
const AQUA = ramp([[0, "#0f3f4f"], [0.45, "#2f9fae"], [1, "#c6fbf4"]]);

const katana = (c, x, y, dx, dy, len, glint) => {
  const n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n;
  for (let i = -11; i <= 0; i++) c.dot(x + ux * i, y + uy * i, i % 3 ? "#8c1d2e" : "#f0d9a0", 2.6, 1);
  for (let i = 1; i <= len; i++) { const bend = (i / len) ** 2 * 3.5; const bx = x + ux * i + uy * bend * -1, by = y + uy * i + ux * bend * 1; c.dot(bx, by, "#8fa6c4", i > len - 3 ? 1 : 2.6, 1); c.px(bx - uy, by + ux, Math.abs(i - glint) < 3 ? "#ffffff" : "#e8f2ff"); if (Math.abs(i - glint) < 1) for (const s of [-3, -2, 2, 3]) { c.px(bx + s, by, "#ffffff"); c.px(bx, by + s, "#ffffff"); } }
  c.line(x + uy * 4, y - ux * 4, x - uy * 4, y + ux * 4, "#d8a531", 2.4);
};

const dragonDomino = (f) => {
  const c = new Canvas(108 + MX * 2, 94 + MY), at = (x, y) => [x + MX, y + MY], w = Math.sin((f / FRAMES) * Math.PI * 6);
  // Хвіст дракона за тілом
  c.curve(at(30, 74), at(2, 92), at(-13, 74 + w), "#26345a", 11, 7); c.curve(at(30, 74), at(2, 92), at(-13, 74 + w), (t) => (Math.floor(t * 18) % 2 ? "#dbe7fa" : "#b4c9ea"), 9, 5);
  c.curve(at(-13, 74 + w), at(-22, 62), at(-13 + w, 53), "#26345a", 6, 4); c.curve(at(-13, 74 + w), at(-22, 62), at(-13 + w, 53), "#eef5ff", 4, 2.5);
  for (const [dx, dy] of [[-9, -7], [-3, -13], [4, -11], [8, -4]]) c.curve(at(-13 + w, 55), at(-13 + dx * 0.6 + w, 50 + dy * 0.3), at(-13 + dx + w * 1.6, 53 + dy), (t) => AQUA(0.35 + t * 0.6), 4, 1);
  // Полум'яні шпичаки на хвості-віялі
  for (const [x, y] of [[3, 45], [1, 36], [1, 27], [5, 17], [11, 9], [20, 5], [30, 6], [38, 13], [44, 20]]) { const dx = x - 26, dy = y - 34, n = Math.hypot(dx, dy), s = 8 + ((x + f / 6) % 3 < 1 ? 1 : 0); c.poly([at(x - (dy / n) * 4 - (dx / n) * 3, y + (dx / n) * 4 - (dy / n) * 3), at(x + (dy / n) * 4 - (dx / n) * 3, y - (dx / n) * 4 - (dy / n) * 3), at(x + (dx / n) * s, y + (dy / n) * s)], "#2f9fae"); c.line(...at(x, y), ...at(x + (dx / n) * (s - 2), y + (dy / n) * (s - 2)), "#9ff0ea", 2); }
  // Груди (у шарі без газети їх немає) з черевними пластинами
  c.ell(...at(51, 55), 20, 23, "#c9d9f2");
  c.ell(...at(56, 55), 14.5, 22, (x, y) => ((y - MY) % 5 === 0 ? "#c39a45" : (y - MY) % 5 === 1 ? "#fff3c8" : "#f3dda0"));
  paint(c, dFull, (p) => GOLD(lum(p) + 0.1), (x, y, p) => y >= 76 && y < 89 && kind(p) === "red" && x > 44);
  c.poly([at(46, 74), at(62, 72), at(60, 80), at(50, 81)], "#b4c9ea");
  paint(c, dBase, (p, x, y) => {
    const k = kind(p), l = lum(p);
    if (k === "red") return CRIMSON(l); if (k === "blue") return AQUA(l); if (k === "beak") return GOLD(l);
    // Віяло — біле з бірюзовим краєм, тіло — в лусці
    if (x < 30 || y < 32) { const e = edgeDist(dBase, x, y, 4); return x < 50 && e < 5 ? mix(PEARL(l), hex("#5fd0c9"), 0.6 - e * 0.12) : PEARL(l); }
    const row = Math.floor(y / 4), u = (x + (row % 2) * 3) % 6, v = y % 4;
    return l > 0.62 && ((v === 3 && u > 1 && u < 5) || (v === 2 && (u === 1 || u === 5)) || (v === 1 && u === 0)) ? mix(PEARL(l), hex("#7d9bd0"), 0.6) : PEARL(l);
  }, (x, y) => !(x > 52 && y > 36) && y < 77);
  // Грива, роги, вуса
  for (const [x, y, dx, dy] of [[54, 6, -9, 1], [53, 12, -10, 5], [54, 18, -9, 8], [56, 25, -9, 9], [69, 6, 9, 1], [69, 12, 10, 5], [67, 18, 9, 8], [66, 25, 9, 9]]) c.curve(at(x, y), at(x + dx * 0.7, y + dy * 0.1), at(x + dx, y + dy + w), (t) => AQUA(0.4 + t * 0.55), 4, 1);
  paint(c, dBase, (p) => (kind(p) === "red" ? CRIMSON(lum(p)) : kind(p) === "blue" ? AQUA(lum(p)) : kind(p) === "beak" ? GOLD(lum(p)) : PEARL(lum(p))), (x, y) => x > 51 && y < 34);
  for (const s of [-1, 1]) { const X = (v) => 61 + s * v; c.curve(at(X(4), 2), at(X(6), -7), at(X(12), -15), (t) => GOLD(0.45 + t * 0.5), 4, 1.5); c.curve(at(X(7), -6), at(X(12), -6), at(X(15), -10), (t) => GOLD(0.5 + t * 0.4), 3, 1); c.curve(at(X(5), 15), at(X(14), 13), at(X(18), 27 + w * 2 * s), "#f5d98a", 2, 1); }
  for (const x of [54, 66]) { c.rect(...at(x, 8), 3, 4, "#ffcf3f"); c.rect(...at(x + 1, 8), 1, 4, "#1a1030"); }
  if (f > 50 && f < 54) for (const x of [54, 66]) c.rect(...at(x, 8), 3, 4, "#2f9fae");
  katana(c, ...at(69, 60), 25, -40, 54, ((f * 1.6) % 110));
  paint(c, dPaper, (p) => PEARL(lum(p)), (x, y, p) => x < 71 && isHand(x, y, p));
  return c.outline("#1b2140");
};

/* ───────── Кейт-сакура ───────── */
const ROSE = ramp([[0, "#5e1e3a"], [0.35, "#b45b7e"], [0.58, "#eaa6bf"], [0.76, "#fcdfe8"], [1, "#fffafb"]]);
const PINKFACE = ramp([[0, "#4d1330"], [0.45, "#c2436e"], [0.7, "#f28bab"], [1, "#ffdce6"]]);

const sakuraKate = (f) => {
  const c = new Canvas(86 + MX * 2, 76 + MY), at = (x, y) => [x + MX, y + MY];
  // Меч у піхвах за спиною
  c.line(...at(43, 24), ...at(80, 66), "#3a1020", 4); c.line(...at(43, 23), ...at(80, 65), "#8c1d2e", 2); c.dot(...at(80, 66), "#d8a531", 4, 1);
  for (let i = 0; i <= 12; i++) c.dot(...at(41 - i * 0.62, 21 - i), i % 3 ? "#2c1a3a" : "#f0d9a0", 2.8, 1);
  c.line(...at(37, 23), ...at(46, 20), "#d8a531", 2.4);
  const map = (p, x, y) => { const k = kind(p), l = lum(p); if (k !== "feather") return y > 54 ? GOLD(l * 0.95) : k === "beak" ? GOLD(l) : PINKFACE(l); if (l < 0.12) return hex("#a82a58"); return ROSE(l); };
  paint(c, kTail, map); paint(c, kBase, map, (x, y, p) => !(x > 66 && y > 47 && lum(p) < 0.75));
  // Гілка сакури вздовж крила
  c.curve(at(68, 46), at(52, 30), at(34, 46), "#5c3524", 2.6, 1); c.curve(at(54, 36), at(50, 28), at(42, 27), "#5c3524", 2, 1); c.curve(at(44, 38), at(42, 46), at(48, 50), "#5c3524", 2, 1);
  const B = [[42, 27], [48, 31], [55, 36], [61, 40], [44, 38], [36, 44], [48, 49], [57, 45], [26, 38], [28, 47], [24, 30], [70, 50], [77, 57]];
  B.forEach(([x, y], i) => blossom(c, ...at(x, y), i % 3 === 1 ? "#ffffff" : i % 3 ? "#ff9fbe" : "#ffc4d6"));
  // Капелюх каса
  const hat = (x, y) => { const s = (x - MX - 25) / Math.max(1, y - MY + 13); const k = 0.72 - Math.abs(s) * 0.18 - (Math.round(s * 7) % 2 ? 0.16 : 0) - ((y - MY) % 4 === 0 ? 0.1 : 0) + (s < 0 ? 0.1 : 0); return GOLD(k); };
  c.poly([at(24, -13), at(27, -13), at(46, 3), at(44, 5), at(6, 5), at(5, 3)], hat);
  c.line(...at(5, 4), ...at(45, 4), "#6b4516"); c.line(...at(8, 5), ...at(43, 5), "#8a5a20"); c.dot(...at(25, -13), "#b0263f", 3, 1);
  c.line(...at(31, 6), ...at(30, 17), "#c22645", 1); c.line(...at(30, 17), ...at(24, 20), "#c22645", 1);
  blossom(c, ...at(37, 0));
  if (f > 26 && f < 30) c.rect(...at(25, 5), 2, 3, "#f28bab");
  return c.outline("#3d1428");
};

/* ───────── Реквізит між ними ───────── */
const inkwell = (c, x, y, f) => {
  c.ell(x + 9, y + 1, 13, 2, "#6e4a24");
  c.poly([[x + 1, y], [x, y - 11], [x + 4, y - 15], [x + 14, y - 15], [x + 18, y - 11], [x + 17, y]], "#1f2f50"); c.rect(x + 3, y - 11, 2, 8, "#6d8fc4"); c.rect(x + 5, y - 19, 8, 4, "#16223c"); c.rect(x + 4, y - 20, 10, 2, "#c99a3c");
  c.rect(x + 6, y - 9, 8, 6, "#f5e0ab"); c.art(x + 7, y - 8, ["#.#.#.", ".#.#.#", "#.#.#."], { "#": "#8c2a1e" });
  const s = f % 36 < 18 ? 0 : 1; c.line(x + 9, y - 20, x + 13, y - 32, "#3a2110"); c.curve([x + 12, y - 28], [x + 15, y - 40], [x + 23 + s, y - 48], (t) => (t > 0.82 ? "#a32a1c" : "#fff6dc"), 3, 5); c.line(x + 12, y - 28, x + 21 + s, y - 46, "#b98d50");
};
const lantern = (c, x, y, f) => {
  const g = "#7c8794", d = "#4d5766", l = "#aab5c0", hot = f % 12 < 6 ? "#ffd873" : "#ffc24d";
  c.rect(x + 2, y - 3, 18, 3, d); c.rect(x + 4, y - 5, 14, 2, g); c.rect(x + 8, y - 18, 6, 13, g); c.rect(x + 8, y - 18, 2, 13, l); c.rect(x + 3, y - 21, 16, 3, d); c.rect(x + 5, y - 32, 12, 11, g); c.rect(x + 7, y - 30, 8, 8, hot); c.rect(x + 10, y - 30, 1, 8, d); c.rect(x + 7, y - 26, 8, 1, d);
  c.poly([[x - 1, y - 32], [x + 23, y - 32], [x + 15, y - 39], [x + 7, y - 39]], d); c.line(x, y - 32, x + 22, y - 32, l); c.rect(x + 9, y - 43, 4, 4, g);
};

/* ───────── Дерево між ними (заставка мапи, плашка завантаження) ───────── */
const crown = (c, blobs, paintAt) => { for (const [x, y, r] of blobs) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j * 1.15 < r * r * (0.82 + hash((x + i) >> 1, (y + j) >> 1, 5) * 0.3)) c.px(x + i, y + j, paintAt(x + i, y + j, j / r)); };
const inkTree = (main, x, y, f) => {
  const c = new Canvas(120, 130), X = 60, Y = 124;
  c.curve([X, Y], [X + 3, Y - 24], [X - 1, Y - 60], "#c99c5c", 11, 7); c.curve([X, Y - 40], [X + 12, Y - 50], [X + 20, Y - 62], "#c99c5c", 5, 3); c.curve([X, Y - 36], [X - 12, Y - 48], [X - 20, Y - 60], "#c99c5c", 5, 3);
  for (let i = 0; i < 16; i++) c.line(X - 3 + (i % 3) * 3, Y - 4 - i * 3, X - 2 + (i % 3) * 3, Y - 8 - i * 3, "#6b431d");
  c.poly([[X - 6, Y], [X - 13, Y + 3], [X + 14, Y + 3], [X + 6, Y - 1]], "#c99c5c");
  // Крона — паперові клапті з рядками письма, як у Доміно
  crown(c, [[X - 22, Y - 70, 20], [X + 22, Y - 70, 20], [X, Y - 64, 20], [X - 13, Y - 92, 20], [X + 14, Y - 92, 20], [X, Y - 100, 17]], (px, py, k) => (py % 4 === 0 && hash(px >> 2, py, 6) > 0.35 && px % 4 ? "#a5793f" : k > 0.45 ? "#d3ab68" : k < -0.5 ? "#fff0c4" : "#eed39a"));
  for (const [lx, ly, a] of [[-30, -74, 1], [-6, -80, -1], [18, -64, 1], [28, -80, -1], [-18, -100, 1], [10, -104, -1], [-2, -60, 1], [30, -66, 1], [-32, -62, -1]]) leaf(c, X + lx, Y + ly, X + lx + 9 * a, Y + ly - 6, a > 0 ? "#2f7a3a" : "#4c9a4a");
  for (const [ox, oy] of [[-26, -84], [-8, -98], [14, -88], [28, -72], [-20, -64], [2, -72], [10, -112], [-32, -70], [20, -56]]) { c.dot(X + ox, Y + oy, "#b8481a", 7, 1); c.dot(X + ox, Y + oy, "#ee7d22", 5, 1); c.px(X + ox - 1, Y + oy - 1, "#ffd08a"); c.line(X + ox, Y + oy - 4, X + ox + 2, Y + oy - 6, "#2f7a3a"); }
  c.outline("#2a160a"); main.put(c, x - 60, y - 124, 90, Math.sin((f / FRAMES) * Math.PI * 4) > 0.3 ? 1 : 0);
};
const sakuraTree = (main, x, y, f) => {
  const c = new Canvas(130, 130), X = 65, Y = 124, w = Math.sin((f / FRAMES) * Math.PI * 4) > 0.3 ? 1 : 0;
  c.curve([X + 2, Y], [X - 10, Y - 26], [X + 3, Y - 56], "#4a2a35", 11, 7); c.curve([X - 3, Y - 32], [X + 14, Y - 44], [X + 27, Y - 60], "#4a2a35", 6, 3); c.curve([X - 2, Y - 40], [X - 18, Y - 48], [X - 29, Y - 60], "#4a2a35", 6, 3); c.curve([X, Y - 4], [X - 8, Y - 26], [X + 1, Y - 50], "#6d4350", 3, 2);
  c.poly([[X - 5, Y], [X - 13, Y + 3], [X + 15, Y + 3], [X + 8, Y - 1]], "#4a2a35");
  crown(c, [[X - 32, Y - 66, 19], [X + 31, Y - 66, 19], [X - 2, Y - 68, 21], [X - 18, Y - 88, 21], [X + 18, Y - 88, 21], [X, Y - 101, 18]], (px, py, k) => { const q = hash(px >> 1, py >> 1, 7); return q > 0.82 ? "#fff4f7" : k > 0.42 ? (q > 0.4 ? "#e07fa5" : "#cf6791") : k < -0.35 ? "#ffd6e3" : q > 0.42 ? "#ffbcd2" : "#f79dbb"; });
  for (const [ox, oy] of [[-34, -70], [-14, -98], [12, -84], [30, -72], [-20, -76], [2, -110], [22, -98], [-2, -64]]) blossom(c, X + ox, Y + oy, "#ffffff", "#d6386f");
  c.outline("#3d1428"); main.put(c, x - 65, y - 124, 88, w);
};

/* ───────── Сцени ───────── */
const oldMap = () => {
  const c = new Canvas(W, H), INK = "#5a3a1c", n = (x, y, s) => { const a = x / s, b = y / s, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j; return (hash(i, j, s) * (1 - u) + hash(i + 1, j, s) * u) * (1 - v) + (hash(i, j + 1, s) * (1 - u) + hash(i + 1, j + 1, s) * u) * v; };
  const base = ramp([[0, "#8d6231"], [0.5, "#b8894d"], [1, "#cfa568"]]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const e = Math.min(x, y, W - 1 - x, H - 1 - y) + n(x, y, 9) * 9; c.px(x, y, mix(base(Math.round((n(x, y, 40) * 0.6 + n(x, y, 11) * 0.4) * 9) / 9), hex("#4a2a10"), e < 5 ? 0.85 : e < 9 ? 0.5 : e < 13 ? 0.22 : 0)); }
  // Гори, ліс, море
  const peak = (x, y, h) => { c.poly([[x - h, y], [x, y - h * 1.15], [x + h, y]], "#c79c5e"); c.line(x - h, y, x, y - h * 1.15, INK); c.line(x, y - h * 1.15, x + h, y, INK); for (let i = 3; i < h; i += 3) c.line(x + i * 0.9, y - (h - i) * 1.1, x + i * 0.35, y - 1, INK, 1, 0.55); };
  for (const [x, h] of [[30, 26], [58, 38], [92, 30], [120, 21], [16, 17]]) peak(x, 112, h);
  for (let i = 0; i < 26; i++) { const x = 196 + ((i * 37) % 108), y = 108 + ((i * 13) % 14); c.line(x, y, x, y + 4, INK); c.poly([[x - 4, y], [x, y - 9], [x + 4, y]], "#8a7a3e"); c.line(x - 4, y, x, y - 9, INK); c.line(x, y - 9, x + 4, y, INK); }
  // Сонце з променями
  c.ell(42, 36, 13, 13, INK); c.ell(42, 36, 12, 12, "#d99a34"); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 19 : 23; c.line(42 + Math.cos(a) * 15, 36 + Math.sin(a) * 15, 42 + Math.cos(a) * r, 36 + Math.sin(a) * r, "#9c5a18", i % 2 ? 1 : 2); }
  c.rect(37, 33, 2, 2, INK); c.rect(45, 33, 2, 2, INK); c.line(38, 40, 46, 40, INK); c.px(37, 39, INK); c.px(47, 39, INK);
  // Хмара з завитками й дощем, ізобари
  for (const [x, y, r] of [[118, 34, 9], [131, 28, 12], [146, 34, 9]]) c.ell(x, y, r, r * 0.85, "#e3c48a"); c.rect(112, 36, 40, 6, "#e3c48a");
  for (const [x, y, r] of [[118, 34, 5], [131, 28, 7], [146, 34, 5]]) for (let a = 0; a < 9; a += 0.12) c.px(x + Math.cos(a) * r * (1 - a / 11), y + Math.sin(a) * r * 0.85 * (1 - a / 11), INK);
  c.line(110, 42, 154, 42, INK); for (let i = 0; i < 6; i++) c.line(116 + i * 7, 46, 113 + i * 7, 53, "#2e4a78", 1);
  for (let r = 14; r <= 34; r += 10) for (let a = 0; a < 6.28; a += 0.02) if (Math.floor(a * 8) % 3) c.px(212 + Math.cos(a) * r * 1.25, 44 + Math.sin(a) * r, "#8c3a22", 0.75);
  c.art(210, 41, ["#..#", "#..#", "####", "#..#", "#..#"].map((r) => r), { "#": "#8c3a22" });
  // Роза вітрів
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 11 : 20; c.poly([[284 + Math.cos(a) * r, 38 + Math.sin(a) * r], [284 + Math.cos(a + 0.5) * 5, 38 + Math.sin(a + 0.5) * 5], [284 + Math.cos(a - 0.5) * 5, 38 + Math.sin(a - 0.5) * 5]], i % 2 ? "#8a5a2a" : i === 6 ? "#a32a1c" : INK); } c.ell(284, 38, 3, 3, "#f5e0ab");
  // Земля — штрихований край аркуша
  for (let y = 128; y < H; y++) for (let x = 0; x < W; x++) { const top = 130 + Math.sin(x / 23) * 3; if (y > top) c.px(x, y, mix(c.at(x, y).slice(0, 3), hex("#7d5226"), y - top < 1.2 ? 0.9 : 0.32)); }
  for (let i = 0; i < 90; i++) { const x = (i * 53) % W, y = 138 + ((i * 29) % 38); c.line(x, y, x + 5 + (i % 5), y - 1, "#6a4420", 1, 0.55); }
  return c;
};

const dusk = () => {
  const c = new Canvas(W, H), stops = [hex("#2c2358"), hex("#5b3478"), hex("#a34d86"), hex("#e2788f"), hex("#f9ac93"), hex("#ffd9ac")], bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = Math.min(0.999, y / 128) * (stops.length - 1), i = Math.floor(v); c.px(x, y, v - i > (bayer[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? stops[Math.min(i + 1, 5)] : stops[i]); }
  for (let i = 0; i < 40; i++) c.px((i * 83) % W, (i * 31) % 44, "#ffe9f2", 0.8);
  c.ell(176, 64, 30, 30, "#e8384f"); c.ell(176, 64, 28, 28, "#f4505c"); for (const y of [74, 79, 85]) c.rect(140, y, 72, 1, "#f08a90");
  // Фудзі
  const fuji = (y) => (y < 66 ? 7 + (y - 58) * 1.1 : 16 + (y - 66) * 1.55); for (let y = 58; y < 128; y++) { const w = fuji(y); for (let x = -w; x <= w; x++) { const snow = y < 78 + ((Math.abs(Math.round(x * 1.7)) * 7) % 9); c.px(86 + x, y, snow ? (x > 0 ? "#d9d5f0" : "#fbf6ff") : x > 0 ? "#4b3b7c" : "#5f4b92"); } }
  // Вода й торії
  for (let y = 118; y < 136; y++) for (let x = 0; x < W; x++) c.px(x, y, mix(hex("#7a4a90"), hex("#f3a093"), Math.abs(x - 176) < 34 - (y - 118) && (x + y * 3) % 7 < 5 ? 0.85 : (y - 118) / 40));
  for (let i = 0; i < 30; i++) c.line((i * 47) % W, 120 + ((i * 7) % 15), ((i * 47) % W) + 7, 120 + ((i * 7) % 15), "#ffc7c0", 1, 0.6);
  const R = "#c4283a", D = "#7d1730"; c.rect(243, 82, 5, 50, R); c.rect(277, 82, 5, 50, R); c.rect(247, 82, 1, 50, D); c.rect(281, 82, 1, 50, D); c.rect(238, 88, 49, 4, R); c.rect(238, 91, 49, 1, D); c.poly([[231, 74], [294, 74], [290, 81], [235, 81]], R); c.line(229, 73, 296, 73, "#2c1a3a", 3); c.rect(260, 81, 5, 7, D);
  // Пагода ліворуч
  for (let i = 0; i < 4; i++) { const y = 126 - i * 17, w = 19 - i * 3; c.rect(20 - w + 5, y - 11, w * 2 - 10, 11, "#3c2350"); c.rect(18, y - 8, 4, 5, "#ffcf6b"); c.poly([[20 - w - 2, y - 10], [20 + w + 2, y - 10], [20 + w - 6, y - 16], [20 - w + 6, y - 16]], "#24163c"); } c.line(20, 60, 20, 48, "#24163c", 2);
  // Мохова земля з доріжкою
  for (let y = 132; y < H; y++) for (let x = 0; x < W; x++) { const top = 134 + Math.sin(x / 31) * 2.5; if (y > top) c.px(x, y, y - top < 2 ? "#8fbf6a" : hash(x >> 1, y >> 1, 3) > 0.82 ? "#5e9a55" : "#4b8450"); }
  for (let i = 0; i < 9; i++) c.ell(20 + i * 36, 171 + (i % 2) * 3, 13, 3, i % 2 ? "#a9adb8" : "#bfc3cc"); for (let i = 0; i < 70; i++) c.px((i * 61) % W, 142 + ((i * 23) % 36), i % 3 ? "#ffc4d6" : "#ffffff");
  // Сакура праворуч і гілка згори
  c.curve([318, 152], [300, 110], [306, 60], "#3d2233", 13, 8); c.curve([306, 66], [290, 30], [220, 14], "#3d2233", 7, 2); c.curve([308, 80], [286, 62], [268, 56], "#3d2233", 4, 1.5); c.curve([306, 50], [312, 20], [298, 2], "#3d2233", 5, 2);
  for (const [x, y, r] of [[300, 10, 20], [272, 16, 17], [246, 12, 14], [222, 12, 11], [314, 34, 18], [288, 36, 13], [268, 54, 9]]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const q = hash((x + i) >> 1, (y + j) >> 1, 7); if (i * i + j * j * 1.7 < r * r * (0.62 + q * 0.5)) c.px(x + i, y + j, q > 0.8 ? "#fff2f6" : q > 0.45 ? "#ffbcd2" : j > r * 0.2 ? "#d9709a" : "#f795b6"); }
  return c;
};

const petals = (c, f, n, x0, x1, y1) => { for (let i = 0; i < n; i++) { const t = (f / FRAMES + hash(i, 1)) % 1, x = x0 + ((hash(i, 2) * (x1 - x0) + (1 - t) * 60 + Math.sin(t * 12 + i) * 5) % (x1 - x0)), y = t * y1; c.px(x, y, i % 3 ? "#ffb3cb" : "#ffffff"); c.px(x + 1, y + ((f + i) % 8 < 4 ? 0 : 1), "#f77fa6"); } };

/* ───────── Класичні: справжні кольори, червона зала музею ───────── */
const asIs = (p) => p.slice(0, 3);
const classicDomino = (f) => {
  const c = new Canvas(108 + MX * 2, 94 + MY);
  paint(c, dFull, asIs, (x, y, p) => y < 86 || (y < 89 && kind(p) === "red")); // без тіні
  // Дрібний заголовок газети в цій сітці нечитний — пишемо свій
  for (let x = 65; x < 104; x++) { const y0 = Math.round(x < 88 ? 45 + (x - 65) * 0.12 : 48 - (x - 88) * 0.28); for (let y = y0; y < y0 + 8; y++) if (dPaper.at(x, y)[3]) c.px(x + MX, y + MY, "#ebe6d2"); }
  [..."НОВИНИ"].reduce((x, ch) => { word(c, x + MX, Math.round(x < 86 ? 46.5 + (x - 65) * 0.12 : 48.5 - (x - 86) * 0.22) + MY, ch, "#34322f"); return x + LETTERS[ch][0].length + 2; }, 69);
  if (f > 40 && f < 44) for (const x of [53, 64]) c.rect(x + MX, 8 + MY, 5, 4, "#5f83b8");
  return c;
};
const classicKate = (f) => {
  const c = new Canvas(86 + MX * 2, 76 + MY);
  paint(c, kFull, asIs, (x, y) => y < 68);
  if (f > 20 && f < 24) c.rect(25 + MX, 5 + MY, 2, 3, "#d98c98");
  return c;
};
// Вазон перед Кейт і краплі з її лійки
const wateredPlant = (c, x, y, f) => {
  c.ell(x + 12, y + 5, 11, 2, c.shadow ?? "#54301f");
  c.put(plant, x, y - 20);
  for (let i = 0; i < 4; i++) { const t = (f / 12 + i / 4) % 1; c.rect(x + 17 - t * 5, y - 23 + t * t * 12, 1, 2, i % 2 ? "#8fd0ee" : "#d6f1fb"); }
};
const hall = () => {
  const c = new Canvas(W, H), FLOOR = 123, D = "#4a1717", G = "#d9a03c";
  c.rect(0, 0, W, FLOOR, "#8c3a36");
  c.rect(0, 0, W, 13, "#e9e0c4"); for (let x = 6; x < W; x += 14) for (let y = 2; y < 12; y += 4) c.px(x, y, "#c9bd99"); c.rect(0, 12, W, 2, "#c9bd99"); c.rect(0, 14, W, 3, "#6b2626");
  for (let x = 0; x < W; x += 10) c.art(x, 19, ["ggggggg...", "g.....g...", "g..gggg...", "g........."], { g: G }); c.rect(0, 24, W, 1, G);
  c.rect(0, FLOOR - 8, W, 8, "#6b2626"); for (let x = 5; x < W; x += 12) c.px(x, FLOOR - 4, G);
  // Сувої з драконами й золота таблиця
  for (const [x, y, w, h] of [[8, 29, 24, 62], [35, 34, 20, 54], [58, 39, 17, 46]]) {
    c.rect(x, y, w, h, D); c.rect(x + 2, y + 2, w - 4, h - 4, "#ecd2c8"); c.rect(x + 2, y + 2, w - 4, 1, "#b5682a");
    const m = x + w / 2, a = w / 2 - 5; for (let j = 8; j < h - 6; j += 0.5) c.dot(m + Math.sin(j / 6.5) * a, y + j, "#a8332c", 2.4, 1);
    c.rect(m - 3, y + 5, 6, 4, "#a8332c"); c.px(m - 1, y + 6, "#ffffff"); for (let j = 10; j < h - 5; j += 5) c.px(x + 4 + ((j * 7) % (w - 8)), y + j, "#d98a7c");
  }
  c.rect(82, 36, 17, 56, "#3d2418"); c.rect(84, 38, 13, 52, "#c98a35"); for (let j = 0; j < 11; j++) c.rect(87 + ((j * 3) % 5), 42 + j * 4, 3, 1, "#6b3517");
  // Вхід: колони, дах із черепиці, арка з нішею
  c.rect(121, 47, 82, FLOOR - 47, "#7a2e2c"); for (const x of [121, 195]) { c.rect(x, 47, 8, FLOOR - 47, "#5a1c1c"); c.rect(x + 1, 47, 1, FLOOR - 47, "#7d2f2d"); }
  for (let y = 60; y < FLOOR; y++) { const k = y < 92 ? Math.sqrt(1 - ((92 - y) / 32) ** 2) : 1; for (let x = -32 * k; x <= 32 * k; x++) c.px(162 + x, y, mix(hex("#d29181"), hex("#a8685b"), Math.abs(y - 86) / 40)); }
  for (let y = 82; y < 117; y++) { const k = y < 90 ? 0.72 + ((y - 82) / 8) * 0.28 : 1; c.rect(162 - 15 * k, y, 30 * k, 1, "#7a3a36"); } c.rect(158, 93, 8, 24, "#e6d8cb"); c.rect(159, 91, 6, 2, "#e6d8cb");
  for (let y = 27; y < 46; y++) { const w = 32 + (y - 27) * 0.7 + Math.max(0, y - 36) ** 2 * 0.17; for (let x = Math.round(162 - w); x <= 162 + w; x++) c.px(x, y, (x + (y >> 1) * 3) % 6 < 3 ? (y % 2 ? "#50617f" : "#657796") : y % 2 ? "#36425b" : "#465473"); }
  c.rect(119, 46, 86, 3, G); c.rect(118, 46, 12, 6, "#e0a94a"); c.rect(194, 46, 12, 6, "#e0a94a");
  // Вікна
  for (const [x, y, w, h] of [[219, 34, 28, 66], [255, 29, 34, 71]]) {
    c.rect(x, y, w, h, D); for (let j = 3; j < h - 2; j++) { const cut = Math.max(0, 5 - j); c.rect(x + 3 + cut, y + j, w - 6 - cut * 2, 1, mix(hex("#fbe3e3"), hex("#e3a9ac"), j / h)); }
    c.rect(x + w / 2 - 0.5, y + 9, 1, h - 11, "#7a2e2c"); for (let j = 18; j < h - 3; j += 14) c.rect(x + 3, y + j, w - 6, 1, "#7a2e2c");
  }
  // Цегляна підлога зі світлом од вікон
  c.rect(0, FLOOR, W, H - FLOOR, "#6e3a2f");
  for (let r = 0; r * 8 < H - FLOOR; r++) for (let i = -1; i < 18; i++) { const x = i * 20 + (r % 2) * 10, q = hash(i, r, 5); c.rect(x + 1, FLOOR + r * 8 + 1, 19, 7, q > 0.7 ? "#b8705a" : q > 0.35 ? "#a65e4a" : "#96503f"); c.rect(x + 1, FLOOR + r * 8 + 1, 19, 1, q > 0.7 ? "#c9836c" : "#b56d58"); }
  for (let y = FLOOR; y < H; y++) for (let x = 205 + (y - FLOOR) * 0.75; x < 270 + (y - FLOOR) * 0.8; x++) if ((Math.round(x) + y) % 2) c.px(x, y, "#f0b9a4", 0.55);
  // Постаменти зі статуетками, вітрина, столик, вазони
  for (const [x, w, y, A, B] of [[3, 28, 107, "#a87a26", "#6b4a12"], [34, 21, 111, "#4d9966", "#27593a"]]) { c.rect(x, y, w, FLOOR - y + 1, "#9b9097"); c.rect(x, y, w, 2, "#c4bac0"); c.rect(x + w - 3, y + 2, 3, FLOOR - y - 1, "#77696f"); const m = x + w / 2; c.curve([m + 6, y - 2], [m - 10, y - 5], [m + 1, y - 13], B, 7, 5); c.curve([m + 6, y - 2], [m - 10, y - 5], [m + 1, y - 13], A, 5, 3); c.rect(m - 1, y - 17, 8, 5, A); c.px(m + 4, y - 16, "#ffffff"); c.rect(m - 6, y - 2, 14, 2, B); }
  c.rect(206, 100, 32, 24, "#6d8294"); c.rect(207, 101, 30, 22, "#bcdce6"); c.rect(207, 101, 30, 2, "#eef9fc"); c.rect(214, 110, 5, 12, "#8a6236"); c.ell(228, 115, 4, 4, "#b18a5a"); c.rect(224, 119, 9, 3, "#7a5a34");
  c.rect(258, 113, 36, 3, "#532020"); c.rect(261, 116, 2, 8, "#3b1414"); c.rect(270, 106, 13, 7, "#2b3b44"); c.rect(271, 107, 11, 5, "#78b39c");
  for (const x of [297, 312]) { for (let i = -3; i <= 3; i++) c.line(x, 114, x + i * 2.4, 101 + Math.abs(i) * 2.4, i % 2 ? "#3f8a4a" : "#6abb63", 1); c.rect(x - 6, 114, 12, 10, "#a8463a"); c.rect(x - 6, 114, 12, 2, "#c8604f"); c.rect(x - 3, 118, 6, 1, "#f0d29a"); }
  return c;
};
// Ліхтар мерехтить, у світлі з вікон кружляє пил
const hallGlow = (c, f) => {
  const r = 21 + Math.sin((f / FRAMES) * Math.PI * 6) * 2;
  for (let y = -26; y <= 26; y++) for (let x = -26; x <= 26; x++) { const d = Math.hypot(x, y) / r; if (d < 1 && (x + y) % 2 === 0 && (d < 0.55 || x % 2 === 0)) c.px(162 + x, 51 + y, "#ffd873", 1 - d * 0.6); }
  c.rect(162, 17, 1, 26, "#3a1a14"); c.rect(157, 42, 11, 2, "#c98a2c"); c.rect(158, 44, 9, 13, "#ffc94f"); c.rect(160, 45, 5, 11, "#fff0b0"); c.rect(157, 57, 11, 2, "#a86e1e"); c.rect(162, 59, 1, 4, "#c4392f");
  for (let i = 0; i < 16; i++) { const t = (f / FRAMES + hash(i, 1)) % 1; c.px(212 + hash(i, 2) * 90 + Math.sin(t * Math.PI * 2 + i) * 5, 40 + ((hash(i, 3) + t) % 1) * 90, "#ffeede", 0.75); }
};

const LOOKS = {
  classic: { back: hall, domino: classicDomino, kate: classicKate, front: (c, ox, oy, f) => wateredPlant(c, ox + 154, oy, f), fx: hallGlow, dx: 46, kx: 171, shadow: "#54301f", grass: "#35683f", poster: 50 },
  parchment: { back: oldMap, domino: parchmentDomino, kate: paintedKate, tree: inkTree, prop: inkwell, propX: 20, shadow: "#6e4a24", poster: 50 },
  sakura: { back: dusk, domino: dragonDomino, kate: sakuraKate, tree: sakuraTree, prop: lantern, propX: 14, shadow: "#35683f", poster: 34 },
};
const D_X = 68, K_X = 168; // поруч: у вузькій картці краї сцени обрізає

const cast = (c, look, f, ox, oy, dx = LOOKS[look].dx ?? D_X, kx = LOOKS[look].kx ?? K_X, prop = true) => {
  const L = LOOKS[look], breath = (s) => (Math.sin((f / FRAMES) * Math.PI * 8 + s) > 0 ? 1 : 0);
  for (const [x, r] of [[dx + 54, 38], [kx + 42, 28]]) c.ell(ox + x, oy + 1, r, 4, c.shadow ?? L.shadow);
  if (prop) L.prop?.(c, ox + L.propX, oy + 1, f);
  c.put(L.domino(f), ox + dx - MX, oy - 88 - MY, MY + 72, breath(0));
  c.put(L.kate(f), ox + kx - MX, oy - 66 - MY, MY + 52, breath(1.7));
  L.front?.(c, ox, oy, f);
};

const CAST = { x: 10, w: 250, h: 116 }; // прозора пара без тла

for (const look of process.argv[4] ? [process.argv[4]] : Object.keys(LOOKS)) {
  const back = LOOKS[look].back(), scene = (f) => { const c = new Canvas(W, H); back.d.copy(c.d); LOOKS[look].fx?.(c, f); cast(c, look, f, 0, GROUND); if (look === "sakura") petals(c, f, 34, 0, W, H); return c; };
  const duo = (f) => { const c = new Canvas(CAST.w, CAST.h); c.shadow = LOOKS[look].grass; cast(c, look, f, -CAST.x, CAST.h - 6); if (look === "sakura") petals(c, f, 10, 0, CAST.w, CAST.h - 4); return c; };
  // Доміно, дерево, Кейт — заміна kate-and-domino-*
  const grove = (f) => { const c = new Canvas(340, 136), y = 129; c.ell(190, y + 1, 26, 4, LOOKS[look].shadow); LOOKS[look].tree(c, 190, y, f); cast(c, look, f, 0, y, 26, 244, false); if (look === "sakura") petals(c, f, 14, 0, 340, 127); return c; };
  const P = LOOKS[look].poster;
  if (LOOKS[look].tree) await grove(P).image(2).webp({ lossless: true, effort: 6 }).toFile(`${OUT}${look}turkeys-tree-still.webp`);
  // Окремі герої для сцени внизу сторінки: малюнок і повіки
  if (LOOKS[look].tree) for (const [who, draw, blink] of [["domino", LOOKS[look].domino, look === "sakura" ? 52 : 42], ["kate", LOOKS[look].kate, look === "sakura" ? 28 : 22]]) {
    const open = draw(P), shut = draw(blink), lids = new Canvas(open.w, open.h);
    const [x0, x1] = who === "domino" ? [53, 70] : [24, 28];
    for (let y = MY + 4; y < MY + 13; y++) for (let x = MX + x0; x < MX + x1; x++) if (open.at(x, y).join() !== shut.at(x, y).join()) lids.px(x, y, shut.at(x, y).slice(0, 3));
    await open.image(2).webp({ lossless: true, effort: 6 }).toFile(`${OUT}${look}-${who}.webp`);
    await lids.image(2).webp({ lossless: true, effort: 6 }).toFile(`${OUT}${look}-${who}-blink.webp`);
  }
  await scene(P).image(2).webp({ lossless: true, effort: 6 }).toFile(`${OUT}pixel-${look}-poster.webp`);
  await duo(P).image(2).webp({ lossless: true, effort: 6 }).toFile(`${OUT}${look}turkeys-still.webp`);
  if (preview === undefined || process.argv[3] === "all") {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "turkeys-"));
    await Promise.all(Array.from({ length: FRAMES }, (_, f) => scene(f).image(2).png().toFile(path.join(tmp, `${String(f).padStart(3, "0")}.png`))));
    const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-framerate", String(FPS), "-i", path.join(tmp, "%03d.png"), "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-pix_fmt", "yuv420p", "-row-mt", "1", `${OUT}pixel-${look}.webm`], { stdio: "inherit" });
    fs.rmSync(tmp, { recursive: true });
    if (r.status) throw new Error("ffmpeg не зібрав відео");
    for (const [name, draw, step] of [["anim", duo, 2], ["tree-anim", grove, 3]].slice(0, LOOKS[look].tree ? 2 : 1)) {
      const pages = []; // пара — 6 кадрів на секунду, з деревом — 4 (файл легший)
      for (let f = 0; f < FRAMES; f += step) pages.push(await draw(f).image(2).png().toBuffer());
      await sharp(pages, { join: { animated: true } }).webp({ lossless: true, effort: 5, loop: 0, delay: pages.map(() => Math.round((1000 * step) / FPS)) }).toFile(`${OUT}${look}turkeys-${name}.webp`);
    }
  }
  console.log(look, "готово");
}
