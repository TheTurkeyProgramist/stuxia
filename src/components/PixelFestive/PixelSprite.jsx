import { memo } from "react";
import { PALETTE, spriteRuns, spriteSize } from "./pixelSprites.js";

/**
 * Спрайт усередині SVG: <g> з прямокутників у пікселях спрайта.
 * x, y — лівий верхній кут; scale — розмір пікселя; colors — підміна кольорів палітри
 * (null — не малювати піксель).
 */
export const PixelSprite = memo(function PixelSprite({ name, x = 0, y = 0, scale = 1, colors, className, ...rest }) {
  const runs = spriteRuns(name);
  const transform = x || y || scale !== 1 ? `translate(${x} ${y})${scale !== 1 ? ` scale(${scale})` : ""}` : undefined;
  return (
    <g transform={transform} className={className} {...rest}>
      {runs.map(([rx, ry, len, ch]) => {
        const fill = colors && ch in colors ? colors[ch] : PALETTE[ch];
        if (!fill) return null;
        return <rect key={`${rx}-${ry}`} x={rx} y={ry} width={len} height={1} fill={fill} />;
      })}
    </g>
  );
});

/** Окрема іконка-спрайт (для HTML): висота height px, ширина — за пропорціями. */
export const PixelIcon = ({ name, height = 32, colors, title, ...rest }) => {
  const { w, h } = spriteSize(name);
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width={(height * w) / h}
      height={height}
      shapeRendering="crispEdges"
      aria-hidden={title ? undefined : true}
      role={title ? "img" : undefined}
      {...rest}
    >
      {title && <title>{title}</title>}
      <PixelSprite name={name} colors={colors} />
    </svg>
  );
};
