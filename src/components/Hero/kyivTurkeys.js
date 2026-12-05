import classicPoster from "../../media/characters/pixel-classic-poster.webp";
import cosmicPoster from "../../media/characters/pixel-cosmic-poster.webp";
import seasonPoster from "../../media/characters/pixel-season-poster.webp";
import classicVideo from "../../media/characters/pixel-classic.webm";
import cosmicVideo from "../../media/characters/pixel-cosmic.webm";
import seasonVideo from "../../media/characters/pixel-season.webm";
import cosmicStill from "../../media/characters/cosmoturkeys-still.webp";
import cosmicAnim from "../../media/characters/cosmoturkeys-anim.webp";
import seasonStill from "../../media/characters/seasonturkeys-still.webp";
import seasonAnim from "../../media/characters/seasonturkeys-anim.webp";

// Готові прозорі малюнки Доміно й Кейт для шпалери «Київ» (замість намальованої пари).
// Розмір і місце — у координатах сцени (viewBox 0 0 400 220), земля — на y ≈ 207.
// still — нерухомий кадр, anim — анімований webp з прозорістю (працює і в Safari).
export const KYIV_TURKEYS = {
  cosmic: { still: cosmicStill, anim: cosmicAnim, x: 95, y: 151.5, width: 154, height: 57.3 },
  season: { still: seasonStill, anim: seasonAnim, x: 97, y: 146, width: 150, height: 64.8 },
};

// Піксельні відеоверсії (500 px завширшки): кадр для кнопки вибору й відео для повного екрана
export const TURKEY_VIDEOS = {
  classic: { poster: classicPoster, video: classicVideo },
  cosmic: { poster: cosmicPoster, video: cosmicVideo },
  season: { poster: seasonPoster, video: seasonVideo },
};
