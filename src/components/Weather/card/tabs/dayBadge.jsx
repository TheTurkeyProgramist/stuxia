import { Tooltip } from "../../../Tooltip/Tooltip";

export const createDayBadge = ({ isDarkMode }) => {
  // Бейдж дня у плитках. hint — що за свято/подія: показується підказкою на «?»
  const dayBadge = (text, color, bg, hint) => {
    const el = (
      <span
        tabIndex={hint ? 0 : undefined}
        aria-label={hint ? `${text} ${hint}` : undefined}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "4px",
          fontSize: "9px",
          background: bg,
          color,
          padding: "1px 4px 1px 6px",
          borderRadius: "4px",
          fontWeight: "bold",
          cursor: hint ? "help" : undefined,
        }}
      >
        {text}
        {hint && (
          <span
            aria-hidden="true"
            style={{
              display: "inline-grid",
              placeItems: "center",
              width: "11px",
              height: "11px",
              borderRadius: "50%",
              background: color,
              color: "#fff",
              fontSize: "8px",
              lineHeight: 1,
            }}
          >
            ?
          </span>
        )}
      </span>
    );
    return hint ? <Tooltip content={hint} isDarkMode={isDarkMode}>{el}</Tooltip> : el;
  };

  return { dayBadge };
};
