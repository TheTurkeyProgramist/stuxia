import styled from "styled-components";
import { FiVolume2, FiVolumeX } from "react-icons/fi";
import i18n from "../i18n/i18n.js";
import { playSkinSound } from "./skinSounds.js";
import { SKINS, setSkinVolume, useSkin, useSkinVolume } from "./skinStore.js";

const Row = styled.label`
  display: flex; align-items: center; flex-wrap: wrap; gap: 6px 12px;
  width: 100%; max-width: 420px; box-sizing: border-box;
  font-size: 13px; color: var(--s-text);
  > svg { flex-shrink: 0; font-size: 16px; color: var(--s-accent); }
  > input { flex: 1 1 140px; min-width: 0; accent-color: var(--s-accent); cursor: pointer; }
`;
const Value = styled.span`
  min-width: 40px; text-align: right; font-variant-numeric: tabular-nums; color: var(--s-muted);
`;

// Гучність звуків теми. Після руху повзунка одразу чути, як звучатимуть кнопки
const SkinVolume = () => {
  const volume = useSkinVolume();
  const skin = useSkin();
  const preview = () => playSkinSound(skin || SKINS[0].id, "press");
  const Icon = volume > 0 ? FiVolume2 : FiVolumeX;
  return (
    <Row>
      <Icon aria-hidden="true" />
      <span>{i18n.t("skins.volume")}</span>
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={volume}
        aria-label={i18n.t("skins.volume")}
        aria-valuetext={`${Math.round(volume * 100)}%`}
        onChange={(e) => setSkinVolume(Number(e.target.value))}
        onPointerUp={preview}
        onKeyUp={preview}
      />
      <Value>{Math.round(volume * 100)}%</Value>
    </Row>
  );
};

export default SkinVolume;
