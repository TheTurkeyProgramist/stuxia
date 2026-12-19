import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInAnonymously,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
} from "firebase/auth";
import { initializeFirestore } from "firebase/firestore";
import { initializeAppCheck, ReCaptchaV3Provider, getToken } from "firebase/app-check";

import { firebaseConfig, appCheckSiteKey } from "./firebaseConfig.js";

const app = initializeApp(firebaseConfig);

// App Check: перед Firestore/Auth, щоб усі запити одразу ішли з токеном.
// На localhost SDK друкує в консоль debug-токен — його додають у Firebase Console →
// App Check → Apps → Manage debug tokens.
let appCheck = null;
if (appCheckSiteKey && typeof window !== "undefined") {
  if (import.meta.env?.DEV) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  try {
    appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn("App Check не запустився:", err);
  }
}

/** Токен App Check для запитів поза SDK (REST); null, якщо App Check вимкнено чи не вдався. */
export const getAppCheckToken = async () => {
  if (!appCheck) return null;
  try {
    return (await getToken(appCheck, false)).token;
  } catch {
    return null;
  }
};

export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
});
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export { signInWithPopup, signInAnonymously, signOut, sendEmailVerification };

/**
 * Гарантує Firebase-сесію для «локального» акаунта (пошта + пароль).
 * Спочатку пробує увійти, якщо акаунта ще немає — створює його.
 * Ніколи не кидає помилку: локальний вхід має працювати і без Firebase.
 *
 * @returns {Promise<import("firebase/auth").User|null>}
 */
export async function ensureEmailPasswordAuth(
  email,
  password,
  { createIfMissing = true } = {},
) {
  if (!email || !password) return null;
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user;
  } catch (err) {
    const missing =
      err.code === "auth/user-not-found" ||
      err.code === "auth/invalid-credential";
    if (!missing) {
      console.warn("Firebase вхід не вдався:", err.code);
      return null;
    }
  }
  if (!createIfMissing) return null;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    return cred.user;
  } catch (err) {
    // email-already-in-use тут означає, що пароль у Firebase інший.
    console.warn("Firebase реєстрація не вдалася:", err.code);
    return null;
  }
}

