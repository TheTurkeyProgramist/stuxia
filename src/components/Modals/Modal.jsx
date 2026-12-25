import toast from "react-hot-toast";
import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FaLock } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import styled, { keyframes } from "styled-components";
import localforage from "localforage";
import InfoModal from "./UserSearchModal.jsx";
import {
  hashPassword,
  verifyPassword,
  canHash,
  stripSecrets,
} from "../../utils/passwordHash";
import {
  auth,
  googleProvider,
  signInWithPopup,
  ensureEmailPasswordAuth,
  sendEmailVerification,
  signOut,
} from "../../firebase";
import { rememberDeviceAccount } from "../../utils/deviceAccounts";
import { MAX_DEVICE_ACCOUNTS } from "../../utils/ownLimits";
import { lockScroll } from "../../utils/scrollLock.js";

import i18n from "../../i18n/i18n.js";
const slideIn = keyframes`
  0% { 
    transform: translateY(100%) scale(0.5);
    opacity: 0;
  }
  100% { 
    transform: translateY(0%) scale(1);
    opacity: 1;
  }
`;

const slideOut = keyframes`
  0% { 
    transform: translateY(0%) scale(1); 
    opacity: 1; 
  }
  100% { 
    transform: translateY(100%) scale(0.5); 
    opacity: 0; 
  }
`;

const fadeOut = keyframes`
  0% { opacity: 1; }
  100% { opacity: 0; }
`;

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  backdrop-filter: blur(3px);
  /* вище за всі секції сторінки (вони сягають 10001+), як у LanguageModal */
  z-index: 200000;
  overflow-y: auto;
  padding: 12px 0;
  box-sizing: border-box;
  animation: ${(props) => (props.$isClosing ? fadeOut : "none")} 0.5s ease-out
    forwards;
`;

const ModalContent = styled.div`
  background: ${(props) =>
    props.$isDarkMode
      ? "linear-gradient(145deg, #1f1f26, #121319)"
      : "linear-gradient(145deg, #fffdf9, #f6f3ff)"};
  color: ${(props) => (props.$isDarkMode ? "#f0f0f0" : "#111111")};
  padding: 24px 20px 18px;
  border-radius: 24px;
  width: min(92vw, 440px);
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  box-shadow: 0 22px 60px rgba(15, 23, 42, 0.32);
  max-height: calc(100dvh - 24px);
  overflow-y: auto;
  border: 1px solid ${(props) => (props.$isDarkMode ? "#3d3f4d" : "#f1d9c5")};
  animation: ${(props) => (props.$isClosing ? slideOut : slideIn)} 0.5s ease-out
    forwards;

  &::-webkit-scrollbar {
    width: 8px;
  }

  &::-webkit-scrollbar-thumb {
    background: rgba(255, 179, 108, 0.7);
    border-radius: 999px;
  }
`;

const FormColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1;
  min-width: 250px;
`;

const CloseButton = styled.button`
  position: absolute;
  top: 12px;
  right: 12px;
  width: 34px;
  height: 34px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 1px solid ${(props) => (props.$isDarkMode ? "#3d3f4d" : "#ebd4c0")};
  background: ${(props) => (props.$isDarkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)")};
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
  color: ${(props) => (props.$isDarkMode ? "#f5f5f5" : "#000000")};
  transition: background 0.2s ease, color 0.2s ease;
  &:hover {
    color: var(--brand-amber);
    background: ${(props) => (props.$isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)")};
  }
`;

const Title = styled.h3`
  text-align: center;
  margin: 0;
  font-weight: 900;
  letter-spacing: 0.02em;
  color: ${(props) => (props.$isDarkMode ? "#fff" : "#1b1b1b")};
  width: 100%;
  font-size: 2rem;
  background: linear-gradient(135deg, var(--brand-amber), #ff7a59, #7ac7ff);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
`;

const HeaderCaption = styled.div`
  text-align: center;
  font-size: 12px;
  line-height: 1.5;
  color: ${(props) => (props.$isDarkMode ? "#d6d6d6" : "#5d5d5d")};
  margin-top: -4px;
  /* один рядок на нормальній ширині; на вузьких телефонах дозволяємо перенос */
  @media (min-width: 480px) {
    white-space: nowrap;
  }
`;


const Input = styled.input`
  padding: 12px 14px;
  border: 1px solid ${(props) => (props.$isDarkMode ? "#4d5365" : "#ebd4c0")};
  border-radius: 12px;
  width: 100%;
  box-sizing: border-box;
  font-size: 14px;
  color: ${(props) => (props.$isDarkMode ? "#fff" : "#111")};
  background: ${(props) => (props.$isDarkMode ? "#2a2d38" : "rgba(255,255,255,0.7)")};
  transition: all 0.2s ease;
  &::placeholder {
    color: ${(props) => (props.$isDarkMode ? "#a7abb8" : "#7a7a7a")};
  }
  &:focus {
    outline: none;
    border-color: var(--brand-amber);
    box-shadow: 0 0 0 3px rgba(255, 179, 108, 0.2);
  }
`;

const SubmitButton = styled.button`
  background: linear-gradient(135deg, var(--brand-amber) 0%, #ff8d6c 100%);
  color: ${(props) => (props.$isDarkMode ? "#181818" : "#111")};
  font-weight: 800;
  padding: 14px 16px;
  border-radius: 14px;
  cursor: pointer;
  border: none;
  font-size: 16px;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  box-shadow: 0 10px 22px rgba(255, 153, 93, 0.25);
  transition: transform 0.2s ease, opacity 0.2s ease;
  &:hover:not(:disabled) {
    transform: translateY(-1px);
  }
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    box-shadow: none;
  }
`;

const LoginForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const Divider = styled.div`
  text-align: center;
  font-size: 12px;
  color: ${(props) => (props.$isDarkMode ? "#a7abb8" : "#777")};
`;

const CheckboxRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  line-height: 1.4;
  color: ${(props) => (props.$isDarkMode ? "#d7d7d7" : "#4e4e4e")};
  padding: 4px 2px;

  input {
    accent-color: var(--brand-amber);
    width: 15px;
    height: 15px;
  }
`;


const TermsBtn = styled.button`
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  color: var(--brand-amber);
  text-decoration: underline;
  cursor: pointer;
  font-weight: bold;
`;


// Ряд кнопок входу через провайдера.
const ProviderRow = styled.div`
  display: flex;
  gap: 10px;
  align-items: stretch;
  & > button {
    flex: 1 1 0;
    min-width: 0;
  }
`;

// Рівний контур, біла/темна заливка, кольорове лого.
const GoogleButton = styled.button`
  background: ${(props) => (props.$isDarkMode ? "#131314" : "#ffffff")};
  color: ${(props) => (props.$isDarkMode ? "#e3e3e3" : "#1f1f1f")};
  border: 1px solid ${(props) => (props.$isDarkMode ? "#8e918f" : "#747775")};
  border-radius: 8px;
  box-sizing: border-box;
  min-height: 40px;
  padding: 8px 12px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  font: 500 14px/1.4286 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto,
    "Helvetica Neue", Arial, sans-serif;
  white-space: nowrap;
  svg {
    flex: none;
    width: 20px;
    height: 20px;
  }
  &:hover:not(:disabled) {
    background: ${(props) => (props.$isDarkMode ? "#262628" : "#f2f2f2")};
  }
  &:focus-visible {
    outline: 2px solid ${(props) => (props.$isDarkMode ? "#e3e3e3" : "#1f1f1f")};
    outline-offset: 2px;
  }
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const ErrorMessage = styled.div`
  font-size: 12px;
  line-height: 1.4;
  color: #ff6b6b;
  background: rgba(255, 107, 107, 0.09);
  border: 1px solid rgba(255, 107, 107, 0.2);
  border-radius: 10px;
  padding: 10px 12px;
  text-align: center;
`;



const Modal = ({
  onClose,
  onRegister,
  isDarkMode = false,
}) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [error, setError] = useState("");
  const [isClosing, setIsClosing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const closeTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(closeTimerRef.current), []);

  // Поки модалка відкрита, сторінка під нею не гортається.
  useEffect(() => lockScroll(), []);

  const handleClose = (e) => {
    if (e) e.stopPropagation();
    if (closeTimerRef.current) return;
    setIsClosing(true);
    closeTimerRef.current = setTimeout(onClose, 500);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && !showTerms) handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showTerms, onClose]);

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    const login = email.trim().toLowerCase();
    if (!login || !password) return setError(i18n.t("modals.Modal.vveditGmailIParol"));
    setIsSubmitting(true);
    setError("");
    try {
      const saved = await localforage.getItem("registered_user");
      const savedUser = saved?.account?.toLowerCase() === login ? saved : null;
      if (!savedUser) {
        // Локального профілю немає (новий пристрій) — пробуємо акаунт, що вже існує у Firebase.
        // Нових акаунтів тут не створюємо (createIfMissing: false), лише підтягуємо справжні.
        const remote = await ensureEmailPasswordAuth(login, password, { createIfMissing: false });
        if (!remote) return setError(i18n.t("modals.Modal.nevirnyiGmailAboParol"));
        // Підтверджена пошта — єдина ознака, що це жива людина, а не вигадана адреса чи бот.
        if (!remote.emailVerified) {
          await sendEmailVerification(remote).catch(() => {});
          await signOut(auth);
          return setError(
            i18n.t("modals.Modal.confirmEmailSent", {
              defaultValue: "Підтвердіть пошту: ми надіслали лист на {{email}}. Після підтвердження увійдіть знову.",
              email: login,
            }),
          );
        }
        await finishProviderLogin(remote, { email: login });
        return;
      }

      // Старі акаунти зберігали пароль відкритим текстом — приймаємо його
      // востаннє і одразу переводимо на хеш.
      let passwordOk = false;
      let credentials = savedUser.passwordHash
        ? {
            passwordHash: savedUser.passwordHash,
            passwordSalt: savedUser.passwordSalt,
          }
        : {};
      let firebaseUser = null;
      if (savedUser.passwordHash && canHash()) {
        passwordOk = await verifyPassword(password, savedUser);
      } else if (savedUser.password) {
        passwordOk = savedUser.password === password;
        if (passwordOk) credentials = await hashPassword(password);
      } else {
        // Локального хеша немає — пароль перевіряє Firebase.
        firebaseUser = await ensureEmailPasswordAuth(
          savedUser.account,
          password,
          { createIfMissing: false },
        );
        passwordOk = Boolean(firebaseUser);
        if (passwordOk) credentials = await hashPassword(password);
      }
      if (!passwordOk) return setError(i18n.t("modals.Modal.nevirnyiGmailAboParol"));

      let loggedUser = { ...stripSecrets(savedUser), ...credentials };
      // Зміна пошти підтверджується листом: якщо підтверджено, Firebase вже
      // приймає нову пошту — переносимо її в локальний профіль.
      if (savedUser.pendingEmail) {
        const changed = await ensureEmailPasswordAuth(
          savedUser.pendingEmail,
          password,
          { createIfMissing: false },
        );
        if (changed) {
          firebaseUser = changed;
          loggedUser = {
            ...loggedUser,
            account: savedUser.pendingEmail,
            email: savedUser.pendingEmail,
          };
          delete loggedUser.pendingEmail;
        }
      }
      if (!firebaseUser) {
        firebaseUser = await ensureEmailPasswordAuth(
          savedUser.account,
          password,
        );
      }
      if (firebaseUser) {
        // Хмарні дані пишуться лише з підтвердженою поштою: оновлюємо токен після
        // підтвердження, а непідтвердженим раз на добу надсилаємо лист.
        try {
          if (!firebaseUser.emailVerified) await firebaseUser.reload();
          if (firebaseUser.emailVerified) {
            await firebaseUser.getIdToken(true);
          } else {
            const key = `verify_mail_${firebaseUser.uid}`;
            const last = Number(localStorage.getItem(key)) || 0;
            if (Date.now() - last > 24 * 60 * 60 * 1000) {
              localStorage.setItem(key, String(Date.now()));
              await sendEmailVerification(firebaseUser);
              toast(i18n.t("modals.Modal.confirmEmailSent", {
                defaultValue: "Підтвердіть пошту: ми надіслали лист на {{email}}. Після підтвердження увійдіть знову.",
                email: savedUser.account,
              }));
            }
          }
        } catch (err) {
          console.warn("Перевірка пошти не вдалася:", err?.code || err);
        }
        loggedUser = {
          ...loggedUser,
          uid: firebaseUser.uid,
          id: firebaseUser.uid,
        };
      }
      await localforage.setItem("registered_user", loggedUser);
      onRegister(stripSecrets(loggedUser));
      handleClose();
    } catch (err) {
      console.error("Email login error:", err);
      setError(i18n.t("modals.Modal.neVdalosiaUviitySprobuite"));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Спільне завершення входу через Google чи Firebase: ліміт акаунтів на пристрої,
  // локальний профіль і onRegister. extra — пошта/ім'я, яких може не бути у firebaseUser
  // (напр. пошта, якої може не бути у firebaseUser).
  const finishProviderLogin = async (firebaseUser, extra = {}, e) => {
    if (!(await rememberDeviceAccount(firebaseUser.uid))) {
      await signOut(auth);
      setError(i18n.t("modals.Modal.accountsLimit", { max: MAX_DEVICE_ACCOUNTS }));
      return false;
    }

    const registrationData = {
      uid: firebaseUser.uid,
      id: firebaseUser.uid,
      account: firebaseUser.email || extra.email || "",
      firstName:
        firebaseUser.displayName ||
        extra.name ||
        firebaseUser.email ||
        extra.email ||
        i18n.t("modals.Modal.korystuvach"),
      avatar: firebaseUser.photoURL || "",
      photoURL: firebaseUser.photoURL || "",
      textColor: "grey",
      borderColor: "grey",
      birthDate: "2000-01-01",
    };

    // registered_user — єдиний слот із облікових даних. Не затираємо
    // чужий email-акаунт (і хеш пароля), а свій оновлюємо поверх.
    const existing = await localforage.getItem("registered_user");
    let sessionUser = registrationData;
    if (!existing) {
      await localforage.setItem("registered_user", registrationData);
    } else if (
      existing.account?.toLowerCase() === registrationData.account.toLowerCase()
    ) {
      const merged = {
        ...existing,
        uid: registrationData.uid,
        id: registrationData.id,
        photoURL: registrationData.photoURL || existing.photoURL || "",
      };
      await localforage.setItem("registered_user", merged);
      sessionUser = stripSecrets(merged);
    }
    localforage.removeItem("signup_draft").catch(() => {});
    onRegister(sessionUser);
    handleClose(e);
    return true;
  };

  const handleGoogleAuth = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSubmitting) return;
    if (!accepted) return setError(i18n.t("modals.Modal.pidtverditShchoVamIe"));
    setIsSubmitting(true);
    setError("");
    try {
      const result = await signInWithPopup(auth, googleProvider);
      await finishProviderLogin(result.user, {}, e);
    } catch (err) {
      console.error("Google Auth Error:", err);
      if (err?.code !== "auth/popup-closed-by-user") {
        setError(i18n.t("modals.Modal.pomylkaGoogle", { v0: err.message || err.toString() }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Портал у body: інакше overlay потрапляє в stacking-контекст предка,
  // і секції сторінки (Погода) перекривають модалку.
  return createPortal(
    <>
      <ModalOverlay $isClosing={isClosing} onClick={handleClose}>
        <ModalContent
          $isClosing={isClosing}
          onClick={(e) => e.stopPropagation()}
          $isDarkMode={isDarkMode}
        >
          <CloseButton onClick={handleClose} $isDarkMode={isDarkMode}>
            &times;
          </CloseButton>
          <Title $isDarkMode={isDarkMode}>{i18n.t("modals.Modal.vkhid")}</Title>
          <HeaderCaption $isDarkMode={isDarkMode}>
            {i18n.t("modals.Modal.uviidyCherezGmailChy")}
          </HeaderCaption>

          <FormColumn>
            <LoginForm onSubmit={handleEmailLogin}>
              <Input
                type="email"
                name="login-email"
                placeholder="Gmail"
                value={email}
                autoComplete="email"
                onChange={(e) => setEmail(e.target.value)}
                $isDarkMode={isDarkMode}
              />
              <Input
                type="password"
                name="login-password"
                placeholder={i18n.t("modals.Modal.parol")}
                value={password}
                autoComplete="current-password"
                onChange={(e) => setPassword(e.target.value)}
                $isDarkMode={isDarkMode}
              />
              <SubmitButton
                type="submit"
                disabled={isSubmitting}
                $isDarkMode={isDarkMode}
              >
                <FaLock aria-hidden="true" />
                {i18n.t("modals.Modal.uviity")}
              </SubmitButton>
            </LoginForm>
            {error && <ErrorMessage>{error}</ErrorMessage>}

            <CheckboxRow $isDarkMode={isDarkMode}>
              <input
                id="accept-terms"
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
              />
              <label htmlFor="accept-terms">
                {i18n.t("modals.Modal.meniVypovnylosia14Rokiv")}{" "}
                <TermsBtn
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowTerms(true);
                  }}
                >
                  {i18n.t("modals.Modal.uhodoiu")}
                </TermsBtn>
              </label>
            </CheckboxRow>
            <ProviderRow>
            <GoogleButton
              type="button"
              $isDarkMode={isDarkMode}
              onClick={handleGoogleAuth}
              disabled={isSubmitting}
            >
              <FcGoogle aria-hidden="true" />
              {i18n.t("modals.Modal.googleVkhid")}
            </GoogleButton>
            </ProviderRow>
          </FormColumn>
        </ModalContent>
      </ModalOverlay>
      {showTerms && (
        <InfoModal
          isOpen={showTerms}
          isDarkMode={isDarkMode}
          onClose={() => setShowTerms(false)}
        />
      )}
    </>,
    document.body
  );
};
export default Modal;
