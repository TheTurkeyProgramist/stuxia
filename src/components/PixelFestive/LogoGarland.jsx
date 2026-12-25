const COLORS = ["#ffd34d", "#6fe3ff", "#ff9ec4", "#8dffa6"];
const SWAG = 40; // приблизна ширина однієї дуги
const TOP = 5; // над літерами: їхні верхівки — на 17 з 80
const SAG = 6; // лампочки лише торкаються верхівок, інакше літер не прочитати
const FROM = 8;

/** Новорічна гірлянда з лампочками, що висить над літерами; width — ширина малюнка лого при висоті 80. */
const LogoGarland = ({ width }) => {
  const count = Math.round((width - FROM * 2) / SWAG);
  const step = (width - FROM * 2) / count;
  const swags = Array.from({ length: count }, (_, i) => FROM + i * step);
  const wire = swags.reduce((d, x) => `${d}Q${x + step / 2} ${TOP + SAG * 2} ${x + step} ${TOP}`, `M${FROM} ${TOP}`);
  const bulbs = swags.flatMap((x) => [0.2, 0.5, 0.8].map((k) => ({ x: x + step * k, y: TOP + SAG * 4 * k * (1 - k) + 2 })));

  return (
    <g>
      <path d={wire} fill="none" stroke="#12261a" strokeWidth="2.8" />
      <path d={wire} fill="none" stroke="#4f8a5b" strokeWidth="1.6" />
      {bulbs.map(({ x, y }, i) => (
        <g key={i} fill={COLORS[i % COLORS.length]}>
          <circle cx={x} cy={y} r="2.8" stroke="#12261a" strokeWidth="1" opacity="0.75" />
          <g className="pf-garland-light" style={{ animationDelay: `${-(i % COLORS.length) * 0.7}s` }}>
            <circle cx={x} cy={y} r="5" opacity="0.35" />
            <circle cx={x} cy={y} r="2.8" />
            <circle cx={x - 1} cy={y - 1} r="1" fill="#fff" />
          </g>
        </g>
      ))}
    </g>
  );
};

export default LogoGarland;
