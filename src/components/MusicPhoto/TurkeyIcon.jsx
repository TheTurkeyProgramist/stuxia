// Власна іконка індика (силует, currentColor): віяло хвоста, тулуб, шия, голова з дзьобом і сережкою.
// Не емодзі: малюється SVG і підлаштовується під колір та розмір, як іконки react-icons.
const TurkeyIcon = ({ size = "1em", style, ...rest }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" style={style} aria-hidden="true" focusable="false" {...rest}>
    {[-75, -50, -25, 0, 22].map((a) => (
      <g key={a} transform={`rotate(${a} 10 14)`}>
        <ellipse cx="10" cy="8" rx="1.7" ry="5.2" />
      </g>
    ))}
    <ellipse cx="11.5" cy="15" rx="5.5" ry="4" />
    <path d="M14 13 Q17.4 12 17.4 8" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
    <circle cx="17.5" cy="7.2" r="1.8" />
    <path d="M19 6.8 L21.4 7.6 L19 8.3 Z" />
    <ellipse cx="18.6" cy="9.5" rx="0.7" ry="1.1" />
    <path d="M10 18.5 V22 M13 18.5 V22" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export default TurkeyIcon;
