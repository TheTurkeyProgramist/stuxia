import prisonVideo from "../../media/videos/crystal-prison.webm";
import art from "../../media/backgrounds/scenes/art-studio.webp";
import turkeyStudioForest from "../../media/backgrounds/scenes/foggy-forest-loader.webp";
import mountainsVideo from "../../media/videos/mountains.webm";
import abandonedReception from "../../media/backgrounds/scenes/abandoned-reception.webp";
import fantasyBeachVideo from "../../media/videos/fantasy-beach.webm";
import hillsVideo from "../../media/videos/foggy-forest.webm";
import dinofrozVideo from "../../media/third-party/dinofroz/emperor-nitseron.webm";
import harmony from "../../media/backgrounds/asium/japanese-temple.webp";
import theorytwo from "../../media/backgrounds/scenes/black-hole.webp";
import theoryVideo from "../../media/videos/campfire.webm";
import backrooms from "../../media/backgrounds/scenes/backrooms.webp"
// Desert
import desertthree from "../../media/backgrounds/desert/cacti.webp";
import desertone from "../../media/backgrounds/desert/ships-in-desert.webp";
import turkeys from "../../media/turkeys/kate.webp";
// Horses
import chess from "../../media/backgrounds/scenes/chess.webp";
// Turkeys
import turkeytwo from "../../media/turkeys/small-but-confident.webp";
import turkeythree from "../../media/turkeys/look-me-in-the-eyes.webp";
import dominoElderYounger from "../../media/turkeys/domino-elder-and-younger.webp";
import dominoRedBeard from "../../media/turkeys/domino-red-beard.webp";
import turkeyseven from "../../media/turkeys/looking-for-a-friend.webp";
// Asium
import asiumone from "../../media/backgrounds/asium/harmony.webp";
import asiumtwo from "../../media/backgrounds/asium/sakura-field.webp";
import asiumthree from "../../media/backgrounds/asium/cave.webp";
import lavaRiverVideo from "../../media/videos/lava-river.webm";
import asiumfive from "../../media/backgrounds/asium/mountain-descent.webp";
import asiumsix from "../../media/backgrounds/asium/treasury.webp";
import asiumten from "../../media/backgrounds/asium/winter-forest.webp";
import asiumeleven from "../../media/backgrounds/asium/waterfall.webp";
import asiumseven from "../../media/backgrounds/asium/japanese-balcony.webp";
// Swamp
import swamptwo from "../../media/backgrounds/swamp/note.webp";
import swampthree from "../../media/backgrounds/swamp/candle-hint.webp";
import swampsix from "../../media/backgrounds/swamp/crystal-cave-eerie.webp"; // оригінал — crystal-cave.webp
import swampseven from "../../media/backgrounds/swamp/watching-fog.webp";
import swampeight from "../../media/backgrounds/swamp/swamp-dragon.webp";
import swampnine from "../../media/backgrounds/swamp/lake-of-freedom.webp";
import deadlocked from "../../media/backgrounds/swamp/swamp-of-torment.webp";
// Horror
import horror from "../../media/backgrounds/scenes/fighting-dog.webp";
// Дракони
import vladOneVideo from "../../media/third-party/dinofroz/general-vlad-s1.webm";
// Mia and me
import clubstepVideo from "../../media/videos/unknown-place.webm";
// Pesimistic future
import electrodynamixVideo from "../../media/videos/thunderstorm.webm";
import volcanoVideo from "../../media/videos/volcano.webm";
import whitesound from "../../media/videos/white-noise.webm";
import loft from "../../media/backgrounds/scenes/loft.webp";
import secret from "../../media/backgrounds/scenes/egyptian-hieroglyphs.webp";
import i18n from "../../i18n/i18n.js";
// Фон головної, поки користувач не обрав свій (і заглушка, якщо обраний не завантажився)
export const DEFAULT_HERO_BG = turkeyStudioForest;

// Фото з написом по центру: на телефоні показуємо цілим (contain), а порожні смуги
// заповнює розмита копія — як колись на заставці завантаження. Інакше напис обрізається
export const MOBILE_CONTAIN_BGS = new Set([turkeyStudioForest]);

export const DEFAULT_BGS = [
  {
    src: secret,
    get name() { return i18n.t("ui.defaultBgs.iehypetskiIierohlify"); },
    category: "Фентезі та Легенди",
    author: "TheTurkeyStudio",
  },
  
  {
    src: desertone,
    get name() { return i18n.t("ui.defaultBgs.korabliUPusteli"); },
    category: "Фентезі та Легенди",
    get author() { return i18n.t("ui.defaultBgs.heneratsiiaShiGemini"); },
    aiGenerated: true, // замість підпису — значок зірки Gemini
    // Неба в кадрі нема — лише тонування дня й ночі, без місяця
    dayNight: {},
  },
  {
    src: turkeyStudioForest,
    get name() { return i18n.t("ui.defaultBgs.lisTheturkeystudio"); },
    category: "Темрява та Містика",
    author: "TheTurkeyStudio",
  },
  {
    src: hillsVideo,
    get name() { return i18n.t("ui.defaultBgs.tumannyiLisVideo"); },
    category: "Темрява та Містика",
    author: "TheTurkeyStudio",
    start: 0,
    end: 300,
  },
  {
    src: art,
    get name() { return i18n.t("ui.defaultBgs.khudozhniaStudiia"); },
    category: "Фентезі та Легенди",
    author: "TheTurkeyStudio",
  },
  {
    src: electrodynamixVideo,
    get name() { return i18n.t("ui.defaultBgs.hrozaVideo"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
    start: 0,
    end: 7,
  },
  {
    src: volcanoVideo,
    get name() { return i18n.t("ui.defaultBgs.vulkanVideo"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
    start: 0,
    end: 300,
  },
  {
    src: swampseven,
    get name() { return i18n.t("ui.defaultBgs.tumanShchoDyvytsia"); },
    category: "Темрява та Містика",
    author: "TheTurkeyStudio",
  },
  {
    src: prisonVideo,
    get name() { return i18n.t("ui.defaultBgs.kryshtalevaViaznytsia"); },
    category: "Темрява та Містика",
    author: "TheTurkeyStudio",
    start: 0,
    end: 4,
  },
  {
    src: loft,
    get name() { return i18n.t("ui.defaultBgs.stylLoft"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
  },
  {
    src: whitesound,
    get name() { return i18n.t("ui.defaultBgs.bilyiShum"); },
    category: "Темрява та Містика",
    author: "TheTurkeyStudio",
    start: 0,
    end: 300,
  },
  // Світ Динофроз та Дракони
  {
    src: dinofrozVideo,
    get name() { return i18n.t("ui.defaultBgs.imperatorNeseronVideo"); },
    category: "Фентезі та Легенди",
    author: "Mondo TV",
    get source() { return i18n.t("ui.defaultBgs.mSDynofroz"); },
    start: 0,
    end: 300,
  },
  {
    src: vladOneVideo,
    get name() { return i18n.t("ui.defaultBgs.heneralVladVideoSezon"); },
    category: "Фентезі та Легенди",
    author: "Mondo TV",
    get source() { return i18n.t("ui.defaultBgs.mSDynofroz"); },
    start: 0,
    end: 300,
  },
  // Тварини та Істоти (Індики, Коні)
  {
    src: turkeys,
    get name() { return i18n.t("ui.defaultBgs.indychkaKeit"); },
    category: "Фентезі та Легенди",
    author: "TheTurkeyStudio",
    hasTurkeys: true, // з індиками — використовувати лише з указанням автора
  },
  {
    src: turkeytwo,
    get name() { return i18n.t("ui.defaultBgs.malyiAleVpevnenyi"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
    hasTurkeys: true, // з індиками — використовувати лише з указанням автора
    aiEdited: true, // оригіналу нема: фото пройшло через Gemini — чесно кажемо в підказці
  },
  {
    src: turkeythree,
    get name() { return i18n.t("ui.defaultBgs.dyvysMeniVOchi"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
    hasTurkeys: true, // з індиками — використовувати лише з указанням автора
  },
  // Нові оригінальні фото Доміно (без обробки ШІ)
  {
    src: dominoElderYounger,
    get name() { return i18n.t("ui.defaultBgs.starshyiIMolodshyi"); },
    category: "Фентезі та Легенди",
    author: "TheTurkeyStudio",
    hasTurkeys: true,
  },
  {
    src: dominoRedBeard,
    get name() { return i18n.t("ui.defaultBgs.chervonaBoroda"); },
    category: "Фентезі та Легенди",
    author: "TheTurkeyStudio",
    hasTurkeys: true,
  },
  {
    src: turkeyseven,
    get name() { return i18n.t("ui.defaultBgs.shukaiuDruha"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
    hasTurkeys: true, // з індиками — використовувати лише з указанням автора
    aiEdited: true, // оригіналу нема: фото пройшло через Gemini — чесно кажемо в підказці
  },
  // Природа та Локації (Пустеля, Болото, Азіум)
  {
    src: backrooms,
    get name() { return i18n.t("ui.defaultBgs.neskinchennyiKorydor"); },
    category: "Темрява та Містика",
    author: "TheTurkeyStudio",
  },
  {
    src: desertthree,
    get name() { return i18n.t("ui.defaultBgs.kaktusy"); },
    category: "Природа та Стихії",
    get author() { return i18n.t("ui.defaultBgs.heneratsiiaShiGemini"); },
    aiGenerated: true, // замість підпису — значок зірки Gemini
    // Місяць — у чистому небі праворуч, подалі від грози зліва
    dayNight: { moon: { x: 80, y: 10 } },
  },
  {
    src: swampnine,
    get name() { return i18n.t("ui.defaultBgs.ozeroVoli"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
    // День і ніч за сонцем міста; місяць — у небі вгорі посередині (у % кадру)
    dayNight: { moon: { x: 52, y: 13 } },
  },
  {
    src: swamptwo,
    get name() { return i18n.t("ui.defaultBgs.zapyska"); },
    category: "Темрява та Містика",
    author: "TheTurkeyStudio",
  },
  {
    src: asiumten,
    get name() { return i18n.t("ui.defaultBgs.zymovyiLis"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
  },
  {
    src: asiumeleven,
    get name() { return i18n.t("ui.defaultBgs.vodospad"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
  },
  // Містичні та Казкові місця
  {
    src: asiumone,
    get name() { return i18n.t("ui.defaultBgs.harmoniia"); },
    category: "Фентезі та Легенди",
    author: "TheTurkeyStudio",
  },
  {
    src: asiumtwo,
    get name() { return i18n.t("ui.defaultBgs.poleISakury"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
  },
  {
    src: asiumthree,
    get name() { return i18n.t("ui.defaultBgs.pechera"); },
    category: "Фентезі та Легенди",
    author: "TheTurkeyStudio",
  },
  {
    src: lavaRiverVideo,
    get name() { return i18n.t("ui.defaultBgs.richkaZLavy"); },
    category: "Фентезі та Легенди",
    author: "TheTurkeyStudio",
    start: 0,
    end: 8,
  },
  {
    src: asiumfive,
    get name() { return i18n.t("ui.defaultBgs.spuskZHory"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
  },
  {
    src: asiumsix,
    get name() { return i18n.t("ui.defaultBgs.skarbnytsiaVidsylky"); },
    category: "Фентезі та Легенди",
    author: "TheTurkeyStudio",
  },
  {
    src: asiumseven,
    get name() { return i18n.t("ui.defaultBgs.iaponskyiBalkon"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
  },
  {
    src: harmony,
    get name() { return i18n.t("ui.defaultBgs.iaponskyiKhram"); },
    category: "Фентезі та Легенди",
    author: "TheTurkeyStudio",
  },
  // Хоррор та Болото (Темна тематика)
  {
    src: horror,
    get name() { return i18n.t("ui.defaultBgs.biitsivskaSobaka"); },
    category: "Темрява та Містика",
    get author() { return i18n.t("ui.defaultBgs.heneratsiiaShiGemini2"); },
    aiGenerated: true, // замість підпису — значок зірки Gemini
  },
  {
    src: swampeight,
    get name() { return i18n.t("ui.defaultBgs.bolotnyiDrakon"); },
    category: "Темрява та Містика",
    author: "TheTurkeyStudio",
  },
  {
    src: deadlocked,
    get name() { return i18n.t("ui.defaultBgs.bolotoMuk"); },
    category: "Темрява та Містика",
    author: "TheTurkeyStudio",
  },
  // Ігри та Техно
  {
    src: theorytwo,
    get name() { return i18n.t("ui.defaultBgs.chornaDira"); },
    category: "Темрява та Містика",
    author: "TheTurkeyStudio",
  },
  {
    src: clubstepVideo,
    get name() { return i18n.t("ui.defaultBgs.nevidomeMistseVideo"); },
    category: "Темрява та Містика",
    author: "TheTurkeyStudio",
    start: 0,
    end: 300,
  },
  {
    src: theoryVideo,
    get name() { return i18n.t("ui.defaultBgs.vohnyshcheVideo"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
    start: 0,
    end: 300,
  },
  { src: chess, get name() { return i18n.t("ui.defaultBgs.shakhy"); }, category: "Фентезі та Легенди", author: "TheTurkeyStudio" },
  {
    src: swampthree,
    get name() { return i18n.t("ui.defaultBgs.pidkazkaSvichky"); },
    category: "Темрява та Містика",
    author: "TheTurkeyStudio",
  },
  {
    src: swampsix,
    get name() { return i18n.t("ui.defaultBgs.pecheraKrystaliv"); },
    category: "Темрява та Містика",
    author: "TheTurkeyStudio",
  },
  {
    src: mountainsVideo,
    get name() { return i18n.t("ui.defaultBgs.horyVideo"); },
    category: "Природа та Стихії",
    author: "TheTurkeyStudio",
    start: 0,
    end: 8,
  },
  {
    src: fantasyBeachVideo,
    get name() { return i18n.t("ui.defaultBgs.kazkovyiPliazhVideo"); },
    category: "Фентезі та Легенди",
    author: "TheTurkeyStudio",
    start: 0,
    end: 8,
  },
  {
    src: abandonedReception,
    get name() { return i18n.t("ui.defaultBgs.pokynutaRetseptsiia"); },
    category: "Темрява та Містика",
    get author() { return i18n.t("ui.defaultBgs.heneratsiiaShiGemini"); },
    aiGenerated: true, // замість підпису — значок зірки Gemini
  },
];
