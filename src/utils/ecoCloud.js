// Спільні лічильники «Екодій». Firestore: ecoActions/{uid} — лише числа й назва групи (без імені, фото, місця).
// Правила: firestore.rules → ecoActions. Без входу в акаунт дії лишаються тільки на пристрої.
import { loadFirebase } from "../firebaseLazy.js";
import { ecoCounts, ECO_IDS } from "./ecoQuests.js";

const GROUP_KEY = "ecoGroup";
const BASE_KEY = "ecoBase";
const DAILY_LIMIT = 40; // має збігатися з правилами

export const normGroup = (s) => String(s || "").trim().replace(/\s+/g, " ").toLowerCase().slice(0, 30);
export const getGroup = () => {
  try {
    return normGroup(localStorage.getItem(GROUP_KEY));
  } catch {
    return "";
  }
};
export const setGroup = (g) => {
  try {
    localStorage.setItem(GROUP_KEY, normGroup(g));
  } catch {
    /* ignore */
  }
};

const readBase = () => {
  try {
    return JSON.parse(localStorage.getItem(BASE_KEY) || "null");
  } catch {
    return null;
  }
};

async function realUser(fb) {
  await fb.auth.authStateReady?.();
  const u = fb.auth.currentUser;
  return u && !u.isAnonymous ? u : null;
}

/** Хто увійшов: true/false. Не кидає помилок. */
export async function isEcoSignedIn() {
  try {
    return !!(await realUser(await loadFirebase()));
  } catch {
    return false;
  }
}

/** Надіслати свої лічильники в хмару. status: ok | signedOut | limit | error */
export async function syncEco() {
  try {
    const fb = await loadFirebase();
    const u = await realUser(fb);
    if (!u) return { status: "signedOut" };
    const ref = fb.doc(fb.db, "ecoActions", u.uid);
    const snap = await fb.getDoc(ref);
    const cloud = snap.exists() ? snap.data() : null;
    const local = ecoCounts();
    // На новому пристрої локальний журнал порожній: запам'ятовуємо, скільки вже є в хмарі
    let base = readBase();
    if (!base) {
      base = Object.fromEntries(ECO_IDS.map((q) => [q, Math.max(0, (cloud?.[q] || 0) - local[q])]));
      try {
        localStorage.setItem(BASE_KEY, JSON.stringify(base));
      } catch {
        /* ignore */
      }
    }
    const vals = {};
    for (const q of ECO_IDS) {
      const want = (base[q] || 0) + local[q];
      vals[q] = cloud ? Math.min(want, (cloud[q] || 0) + 1) : Math.min(want, 366);
    }
    const today = new Date().toISOString().slice(0, 10);
    const sameDay = cloud?.syncAt?.toDate && cloud.syncAt.toDate().toISOString().slice(0, 10) === today;
    const syncCount = sameDay ? (cloud.syncCount || 0) + 1 : 1;
    if (syncCount > DAILY_LIMIT) return { status: "limit" };
    await fb.setDoc(ref, { ...vals, total: ECO_IDS.reduce((n, q) => n + vals[q], 0), group: getGroup(), syncCount, syncAt: fb.serverTimestamp() });
    return { status: "ok" };
  } catch {
    return { status: "error" };
  }
}

/** Спільні цифри: усі учасники й (за наявності) група. Повертає null при помилці. */
export async function fetchEcoStats(group) {
  try {
    const fb = await loadFirebase();
    const col = fb.collection(fb.db, "ecoActions");
    const spec = { total: fb.sum("total"), people: fb.count() };
    const read = async (q) => {
      const d = (await fb.getAggregateFromServer(q, spec)).data();
      return { total: d.total || 0, people: d.people || 0 };
    };
    const all = await read(col);
    const grp = group ? await read(fb.query(col, fb.where("group", "==", group))) : null;
    return { all, group: grp };
  } catch {
    return null;
  }
}
