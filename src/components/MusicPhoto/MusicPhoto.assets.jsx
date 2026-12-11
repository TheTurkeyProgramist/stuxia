import songAiKnowledge from "./songAiKnowledge.json";
import faded from "../../media/backgrounds/scenes/resort.webp";
import harmony from "../../media/backgrounds/asium/japanese-temple.webp";
import horse from "../../media/backgrounds/scenes/white-horse.webp";
import theorytwo from "../../media/backgrounds/scenes/black-hole.webp";
import desertthree from "../../media/backgrounds/desert/cacti.webp";
import desertone from "../../media/backgrounds/desert/ships-in-desert.webp";
import turkeys from "../../media/turkeys/kate.webp";
import chess from "../../media/backgrounds/scenes/chess.webp";
import turkeytwo from "../../media/turkeys/small-but-confident.webp";
import turkeythree from "../../media/turkeys/look-me-in-the-eyes.webp";
import turkeyseven from "../../media/turkeys/looking-for-a-friend.webp";
import asiumone from "../../media/backgrounds/asium/harmony.webp";
import asiumtwo from "../../media/backgrounds/asium/sakura-field.webp";
import asiumthree from "../../media/backgrounds/asium/cave.webp";
import asiumfour from "../../media/backgrounds/asium/lava-river.webp";
import asiumfive from "../../media/backgrounds/asium/mountain-descent.webp";
import asiumsix from "../../media/backgrounds/asium/treasury.webp";
import asiumten from "../../media/backgrounds/asium/winter-forest.webp";
import asiumeleven from "../../media/backgrounds/asium/waterfall.webp";
import asiumseven from "../../media/backgrounds/asium/japanese-balcony.webp";
import swamptwo from "../../media/backgrounds/swamp/note.webp";
import swampthree from "../../media/backgrounds/swamp/candle-hint.webp";
import swampsix from "../../media/backgrounds/swamp/crystal-cave.webp";
import swampseven from "../../media/backgrounds/swamp/watching-fog.webp";
import swampeight from "../../media/backgrounds/swamp/swamp-dragon.webp";
import swampnine from "../../media/backgrounds/swamp/lake-of-freedom.webp";
import deadlocked from "../../media/backgrounds/swamp/swamp-of-torment.webp";
import horror from "../../media/backgrounds/scenes/fighting-dog.webp";
import waterCover from "../../media/backgrounds/scenes/night-river-burnt-tree.webp";
import earthCover from "../../media/backgrounds/scenes/mountains.webp";
import viterAudio from "../../mp3/viter.turkey?url";
import vodaAudio from "../../mp3/voda.turkey?url";
import vohonAudio from "../../mp3/vohon.turkey?url";
import zemliaAudio from "../../mp3/zemlia.turkey?url";
import porozhnechaAudio from "../../mp3/porozhnecha.turkey?url";
export const assetMap = {
  faded,
  harmony,
  horse,
  theorytwo,
  desertthree,
  desertone,
  turkeys,
  chess,
  turkeytwo,
  turkeythree,
  turkeyseven,
  asiumone,
  asiumtwo,
  asiumthree,
  asiumfour,
  asiumfive,
  asiumsix,
  asiumten,
  asiumeleven,
  asiumseven,
  swamptwo,
  swampthree,
  swampsix,
  swampseven,
  swampeight,
  swampnine,
  deadlocked,
  horror,
  waterCover,
  earthCover,
  viterAudio,
  vodaAudio,
  vohonAudio,
  zemliaAudio,
  porozhnechaAudio,
};

export const musicCards = songAiKnowledge.map((card) => ({
  ...card,
  image: assetMap[card.image] || card.image,
  audio: assetMap[card.audio] || card.audio,
  video: assetMap[card.video] || card.video,
  images: Array.isArray(card.images)
    ? card.images.map((img) => assetMap[img] || img)
    : card.images,
  filters: Array.isArray(card.filters)
    ? card.filters.map((f) => ({
        ...f,
        imageUrl: assetMap[f.imageUrl] || f.imageUrl,
      }))
    : card.filters,
}));

export { songAiKnowledge };
