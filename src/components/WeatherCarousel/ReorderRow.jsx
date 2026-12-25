import styled from "styled-components";
import { MdPlace } from "react-icons/md";
import i18n from "../../i18n/i18n.js";
import { Reorder, useDragControls } from "framer-motion";
import { FaGripVertical } from "react-icons/fa6";

export const ReorderHint = styled.p`
  margin: 0 0 6px;
  font-size: 12px;
  opacity: 0.75;
  color: ${(props) => (props.$isDarkMode ? "#e6fffc" : "#111")};
`;

export const ReorderRowItem = styled(Reorder.Item)`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  margin-bottom: 4px;
  border-radius: 5px;
  list-style: none;
  border: 1px solid rgba(0, 255, 229, 0.35);
  background: ${(props) => (props.$isDarkMode ? "#111" : "#f5f8fc")};
  color: ${(props) => (props.$isDarkMode ? "#e6fffc" : "#111")};
  font-size: 15px;
  user-select: none;

  & > span {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
`;

export const DragHandle = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border: none;
  border-radius: 5px;
  background: rgba(0, 255, 229, 0.15);
  color: inherit;
  cursor: grab;
  touch-action: none;

  &:active {
    cursor: grabbing;
  }
`;

export const ReorderRow = ({ item, index, isDarkMode, onDragEnd }) => {
  const controls = useDragControls();
  return (
    <ReorderRowItem
      value={item.id}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDragEnd}
      $isDarkMode={isDarkMode}
      whileDrag={{ scale: 1.03, boxShadow: "0 6px 18px rgba(0, 255, 229, 0.35)" }}
    >
      <DragHandle
        type="button"
        aria-label={i18n.t("ui.App.peretiahnutyKartku", { label: item.label })}
        onPointerDown={(e) => {
          e.preventDefault();
          controls.start(e);
        }}
      >
        <FaGripVertical />
      </DragHandle>
      <span title={item.label}>
        {index + 1}. {item.isMain && <MdPlace aria-hidden="true" style={{ verticalAlign: "-2px", color: "#00ffe5" }} />}{item.isMain ? " " : ""}
        {item.label}
      </span>
    </ReorderRowItem>
  );
};
