import classicPoster from "../../media/characters/pixel-classic-poster.webp";
import parchmentPoster from "../../media/characters/pixel-parchment-poster.webp";
import sakuraPoster from "../../media/characters/pixel-sakura-poster.webp";
import classicVideo from "../../media/characters/pixel-classic.webm";
import parchmentVideo from "../../media/characters/pixel-parchment.webm";
import sakuraVideo from "../../media/characters/pixel-sakura.webm";
import classicStill from "../../media/characters/classicturkeys-still.webp";
import classicAnim from "../../media/characters/classicturkeys-anim.webp";
import parchmentStill from "../../media/characters/parchmentturkeys-still.webp";
import parchmentAnim from "../../media/characters/parchmentturkeys-anim.webp";
import sakuraStill from "../../media/characters/sakuraturkeys-still.webp";
import sakuraAnim from "../../media/characters/sakuraturkeys-anim.webp";

// Готові прозорі малюнки Доміно й Кейт для шпалери «Київ» (замість намальованої пари).
// Розмір і місце — у координатах сцени (viewBox 0 0 400 220), земля — на y ≈ 207.
// still — нерухомий кадр, anim — анімований webp з прозорістю (працює і в Safari).
export const KYIV_TURKEYS = {
  classic: { still: classicStill, anim: classicAnim, x: 98, y: 146.6, width: 134, height: 62.2 },
  parchment: { still: parchmentStill, anim: parchmentAnim, x: 98, y: 146.6, width: 134, height: 62.2 },
  sakura: { still: sakuraStill, anim: sakuraAnim, x: 98, y: 146.6, width: 134, height: 62.2 },
};

// Піксельні відеоверсії (scripts/build-turkey-looks.mjs): кадр для кнопки вибору й відео для повного екрана
export const TURKEY_VIDEOS = {
  classic: { poster: classicPoster, video: classicVideo },
  parchment: { poster: parchmentPoster, video: parchmentVideo },
  sakura: { poster: sakuraPoster, video: sakuraVideo },
};
