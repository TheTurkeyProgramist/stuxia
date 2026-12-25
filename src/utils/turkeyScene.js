import parchmentStill from "../media/characters/parchmentturkeys-tree-still.webp";
import parchmentAnim from "../media/characters/parchmentturkeys-tree-anim.webp";
import sakuraStill from "../media/characters/sakuraturkeys-tree-still.webp";
import sakuraAnim from "../media/characters/sakuraturkeys-tree-anim.webp";
import { getTurkeyLook, useTurkeyLook } from "./wallpaperPrefs.js";

// Доміно, дерево й Кейт у вибраному вигляді (680×272, прозоре тло; scripts/build-turkey-looks.mjs)
const SCENES = {
  parchment: { still: parchmentStill, anim: parchmentAnim },
  sakura: { still: sakuraStill, anim: sakuraAnim },
};

// Анімований webp не зупинити стилями, тож без руху й з економією трафіку беремо кадр
const isCalm = () =>
  document.documentElement.hasAttribute("data-animations-off") ||
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) ||
  Boolean(navigator.connection?.saveData);

const sceneFor = (look) => {
  const scene = SCENES[look];
  return scene ? { still: scene.still, src: isCalm() ? scene.still : scene.anim } : null;
};

/** { still, src } для нового вигляду або null для класичного — тоді місце показує власну картинку. */
export const useTurkeyScene = () => sceneFor(useTurkeyLook());
export const getTurkeyScene = () => sceneFor(getTurkeyLook());
