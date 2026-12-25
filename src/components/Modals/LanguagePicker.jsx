import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { MdLanguage } from 'react-icons/md';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import { FiSearch, FiCheck, FiMaximize2, FiX } from 'react-icons/fi';
import { FaRobot } from 'react-icons/fa6';
import { LuFlipHorizontal2 } from 'react-icons/lu';
import LanguageScene from './LanguageScene.jsx';
import { useSceneDecor } from '../../utils/sceneDecor.js';
import { ALL_LANGUAGES, isRTL } from '../../i18n/useI18nHelpers';
import { saveChosenLanguage } from '../../i18n/i18n.js';
import { getActivePack, activatePack } from '../../i18n/customPacks.js';
import CustomLangPacks from './CustomLangPacks.jsx';
import '../../../src/i18n/i18n.css';
import { BlackStage } from "../shared/Layout.jsx";

// ── Styled Components ──────────────────────────────────────────────────────────

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const SearchRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--lm-input, #2b2b30);
  border: 1px solid rgba(var(--lm-ink, 255, 255, 255), 0.12);
  border-radius: 8px;
  padding: 8px 12px;
  transition: border-color 0.15s;

  &:focus-within {
    border-color: var(--lm-accent, var(--brand-sky));
    box-shadow: 0 0 0 2px rgba(var(--lm-accent-rgb, 96, 205, 255), 0.15);
  }
`;

const SearchInput = styled.input`
  background: transparent;
  border: none;
  outline: none;
  color: var(--lm-text, #ffffff);
  font-size: 13px;
  font-family: inherit;
  flex: 1;

  &::placeholder {
    color: var(--lm-muted, #8a8a90);
  }
`;

// На ПК 4 в ряд, на планшеті 2, на телефоні 1.
// Сітка на 12 колонок: картка займає 3, а неповний останній ряд розтягується
// (3 картки — по 4 колонки, 2 — по 6, 1 — на всю ширину), тож порожнеч немає.
const LangGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 12px;

  > * {
    grid-column: span 3;
  }

  > :nth-child(4n + 1):nth-last-child(3),
  > :nth-child(4n + 1):nth-last-child(3) ~ * {
    grid-column: span 4;
  }

  > :nth-child(4n + 1):nth-last-child(2),
  > :nth-child(4n + 1):nth-last-child(2) + * {
    grid-column: span 6;
  }

  > :nth-child(4n + 1):last-child {
    grid-column: span 12;
  }

  @media (max-width: 1199px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));

    > *,
    > :nth-child(4n + 1):nth-last-child(3),
    > :nth-child(4n + 1):nth-last-child(3) ~ *,
    > :nth-child(4n + 1):nth-last-child(2),
    > :nth-child(4n + 1):nth-last-child(2) + *,
    > :nth-child(4n + 1):last-child {
      grid-column: span 1;
    }

    > :nth-child(2n + 1):last-child {
      grid-column: span 2;
    }
  }

  @media (max-width: 768px) {
    gap: 10px;
  }

  @media (max-width: 480px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;

    > *,
    > :nth-child(2n + 1):last-child {
      grid-column: auto;
    }
  }
`;

// Обгортка картки: кнопка «на весь екран» не може бути всередині кнопки-картки
const CardWrap = styled.div`
  position: relative;
  display: flex;

  > button:first-child {
    flex: 1;
    min-width: 0;
  }
`;

const ZoomButton = styled.button`
  position: absolute;
  z-index: 2;
  bottom: 8px;
  inset-inline-end: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  color: #ffffff;
  font-size: 16px;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;

  &:hover,
  &:focus-visible {
    background: rgba(0, 0, 0, 0.75);
    border-color: var(--lm-accent, var(--brand-sky));
  }
`;

const viewerBtn = {
  background: 'rgba(0,0,0,0.6)',
  border: '1px solid rgba(255,255,255,0.3)',
  borderRadius: '8px',
  height: '40px',
  minWidth: '40px',
  padding: '0 12px',
  color: '#fff',
  fontSize: '14px',
  fontWeight: 600,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '6px',
};

const SceneTitle = styled.div`
  position: absolute;
  top: 12px;
  inset-inline-start: 16px;
  z-index: 5;
  color: #fff;
  font-size: 18px;
  font-weight: 700;
  text-shadow: 0 1px 6px rgba(0,0,0,0.7);
`;
const SceneSubtitle = styled.span`
  margin-inline-start: 8px;
  font-size: 14px;
  font-weight: 500;
  opacity: 0.85;
`;
const SceneActions = styled.div`
  position: absolute;
  top: 12px;
  inset-inline-end: 12px;
  z-index: 5;
  display: flex;
  gap: 8px;
`;
const ClearSearchBtn = styled.button`
  background: none;
  border: none;
  color: var(--lm-muted, #8a8a90);
  cursor: pointer;
  padding: 0;
  font-size: 14px;
`;
const EmptyNote = styled.div`
  color: var(--lm-muted, #8a8a90);
  font-size: 13px;
  text-align: center;
  padding: 20px;
`;

// Сцена мови на весь екран (портал у body, як перегляд живих шпалер)
const SceneFullscreen = ({ lang, active, onSelect, onClose }) => {
  const { t } = useTranslation();

  // Escape закриває лише перегляд, а не все вікно мов (тому capture + stop)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);

  return createPortal(
    <BlackStage
      role="dialog"
      aria-modal="true"
      aria-label={t('ui.BgModal.naVesEkran2', { label: lang.nativeName })}
      onClick={onClose}
    >
      <LanguageScene code={lang.code} />
      <SceneTitle
      >
        {lang.nativeName}
        {lang.code !== 'en' && (
          <SceneSubtitle>
            ({lang.name})
          </SceneSubtitle>
        )}
      </SceneTitle>
      <SceneActions>
        {!active && (
          <button
            type="button"
            style={viewerBtn}
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
              onClose();
            }}
          >
            <FiCheck aria-hidden="true" />
            {lang.nativeName}
          </button>
        )}
        <button type="button" style={viewerBtn} onClick={onClose} aria-label={t('common.close')}>
          <FiX aria-hidden="true" />
        </button>
      </SceneActions>
    </BlackStage>,
    document.body
  );
};

const LangCard = styled.button`
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  min-height: ${(p) => (p.$decor ? '200px' : '64px')};
  /* Картки поза екраном браузер не малює зовсім — прокрутка легша */
  content-visibility: auto;
  contain-intrinsic-size: auto ${(p) => (p.$decor ? '200px' : '64px')};
  padding: 9px 10px;
  border-radius: 10px;
  cursor: pointer;
  overflow: hidden;
  border: 1px solid
    ${(p) =>
      p.$active
        ? 'var(--lm-accent, #60cdff)'
        : 'rgba(var(--lm-ink, 255, 255, 255), 0.12)'};
  box-shadow: ${(p) =>
    p.$active ? '0 0 0 2px rgba(var(--lm-accent-rgb, 96, 205, 255), 0.35)' : 'none'};
  background: var(--lm-card, #2b2b30);
  transition: border-color 0.15s ease;
  text-align: start;
  font-family: inherit;
  /* На малюнку міста текст завжди білий з тінню; на звичайній картці — за темою */
  --lm-card-fg: ${(p) => (p.$decor ? '#ffffff' : 'var(--lm-text, #ffffff)')};
  --lm-card-sub: ${(p) => (p.$decor ? 'rgba(255, 255, 255, 0.8)' : 'var(--lm-sub, rgba(255, 255, 255, 0.8))')};
  text-shadow: ${(p) =>
    p.$decor
      ? '0 1px 2px rgba(0, 0, 0, 0.9), 0 0 8px rgba(0, 0, 0, 0.6)'
      : 'var(--lm-card-shadow, 0 1px 2px rgba(0, 0, 0, 0.9), 0 0 8px rgba(0, 0, 0, 0.6))'};

  &:hover {
    border-color: rgba(var(--lm-accent-rgb, 96, 205, 255), 0.6);
  }
`;

const LangTextBlock = styled.div`
  position: relative;
  z-index: 1;
  flex: 1;
  min-width: 0;
`;

const LangNative = styled.div`
  font-size: 15px;
  font-weight: 700;
  color: var(--lm-card-fg, #ffffff);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.3;
`;

const LangEnglish = styled.span`
  font-weight: 500;
  color: var(--lm-card-sub, rgba(255, 255, 255, 0.8));
`;

// Значок RTL: іконка дзеркала над написом, на темній підкладці — щоб читався на малюнку
const RtlBadge = styled.span`
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.5px;
  line-height: 1;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  color: var(--brand-amber);
  text-shadow: none;
  border: 1px solid rgba(255, 179, 108, 0.45);
  border-radius: 6px;
  padding: 5px 7px;
  white-space: nowrap;
  flex-shrink: 0;

  svg {
    font-size: 20px;
  }
`;

const ActiveCheck = styled.div`
  position: relative;
  z-index: 1;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--lm-accent, var(--brand-sky));
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 10px;
  color: var(--lm-on-accent, #000);
`;

const FEEDBACK_EMAIL = 'theturkeystudio@gmail.com';

// Дві примітки в одній рамці: іконка | текст
const InfoNote = styled.div`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 8px 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--lm-text, #ffffff);
  background: rgba(255, 179, 108, 0.1);
  border: 1px solid rgba(255, 179, 108, 0.4);
  border-radius: 8px;
  padding: 10px 14px;
  line-height: 1.4;

  a {
    color: var(--lm-rtl, var(--brand-amber));
    text-underline-offset: 3px;
  }
  svg {
    flex-shrink: 0;
    font-size: 20px;
    color: var(--lm-rtl, var(--brand-amber));
  }
`;

// ── Component ───────────────────────────────────────────────────────────────────

/**
 * LanguagePicker
 * A searchable grid of all supported languages with a country scene on each card.
 * Integrates with react-i18next to change the app language.
 */
const LanguagePicker = () => {
  const { t, i18n } = useTranslation();
  const decorEnabled = useSceneDecor();
  const [search, setSearch] = useState('');
  const [fullscreenCode, setFullscreenCode] = useState(null);
  const fullscreenLang = ALL_LANGUAGES.find((l) => l.code === fullscreenCode);

  const currentLang = i18n.language?.split('-')[0] || 'uk';

  // Filter languages based on search query
  const filteredLanguages = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ALL_LANGUAGES;
    return ALL_LANGUAGES.filter(
      (lang) =>
        lang.nativeName.toLowerCase().includes(q) ||
        lang.name.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q)
    );
  }, [search]);

  // Звичайна мова вимикає свій мовний пакет, якщо він був увімкнений
  const handleSelectLanguage = async (code) => {
    saveChosenLanguage(code);
    if (getActivePack()) await activatePack(i18n, null);
    i18n.changeLanguage(code);
  };

  return (
    <Container>
      {/* Search */}
      <SearchRow>
        <FiSearch style={{ color: 'var(--lm-muted, #8a8a90)', fontSize: '14px', flexShrink: 0 }} />
        <SearchInput
          placeholder={t('settings.language.searchPlaceholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoComplete="off"
          spellCheck={false}
        />
        {search && (
          <ClearSearchBtn
            onClick={() => setSearch('')}
          >
            ×
          </ClearSearchBtn>
        )}
      </SearchRow>

      {/* Примітки — над мовами, щоб їх було видно одразу */}
      {!search && (
        <InfoNote>
          <MdLanguage aria-hidden="true" />
          <span>{t('settings.language.rtlNote')}</span>
          <FaRobot aria-hidden="true" />
          <span>
            {t('settings.language.aiNote')}{' '}
            <a href={`mailto:${FEEDBACK_EMAIL}`}>{t('ui.SiteFooter.feedback')}</a>
          </span>
        </InfoNote>
      )}

      <LangGrid>
        {filteredLanguages.map((lang) => {
          const isActive = currentLang === lang.code;
          const rtl = isRTL(lang.code);
          return (
            <CardWrap key={lang.code}>
              <LangCard
                $active={isActive}
                $decor={decorEnabled}
                onClick={() => handleSelectLanguage(lang.code)}
                title={lang.code === 'en' ? lang.nativeName : `${lang.nativeName} (${lang.name})`}
              >
                {decorEnabled && <LanguageScene code={lang.code} />}
                {isActive && (
                  <ActiveCheck>
                    <FiCheck />
                  </ActiveCheck>
                )}
                <LangTextBlock>
                  <LangNative>
                    {lang.nativeName}
                    {lang.code !== 'en' && <LangEnglish> ({lang.name})</LangEnglish>}
                  </LangNative>
                </LangTextBlock>
                {rtl && (
                  <RtlBadge>
                    <LuFlipHorizontal2 aria-hidden="true" />
                    RTL
                  </RtlBadge>
                )}
              </LangCard>
              {decorEnabled && (
                <ZoomButton
                  type="button"
                  onClick={() => setFullscreenCode(lang.code)}
                  aria-label={t('ui.BgModal.naVesEkran2', { label: lang.nativeName })}
                  title={t('ui.BgModal.naVesEkran')}
                >
                  <FiMaximize2 aria-hidden="true" />
                </ZoomButton>
              )}
            </CardWrap>
          );
        })}
      </LangGrid>

      {!search && <CustomLangPacks />}

      {/* No results */}
      {filteredLanguages.length === 0 && (
        <EmptyNote>
          {t('settings.language.noResults')}: "{search}"
        </EmptyNote>
      )}
      {fullscreenLang && (
        <SceneFullscreen
          lang={fullscreenLang}
          active={currentLang === fullscreenLang.code}
          onSelect={() => handleSelectLanguage(fullscreenLang.code)}
          onClose={() => setFullscreenCode(null)}
        />
      )}
    </Container>
  );
};

export default LanguagePicker;
