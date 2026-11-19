import type { ShapeKind } from "@/shared/repairs/ambiguity";

// Geometry of the floor 2 shapes, in a 100x100 viewBox. Each shape misses a
// part sized by `cut`: the top right corner of the square, the apex of the
// triangle, a wedge of the circle from twelve o'clock. A fragment is that
// same part drawn with its own cut, anchored where the gap is, so a larger
// one runs over the shape and a smaller one leaves the gap partly open.

const SQUARE = { x0: 14, y0: 14, side: 72 } as const;
const TRIANGLE = { apexX: 50, apexY: 10, baseY: 86, halfBase: 40 } as const;
const CIRCLE = { cx: 50, cy: 50, r: 36 } as const;

/** Rounds coordinates, so paths stay short and stable in tests. */
function n(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function squareParts(cut: number) {
  const { x0, y0, side } = SQUARE;
  const x1 = x0 + side;
  const y1 = y0 + side;
  const g = cut * side;
  return {
    body: `M ${n(x0)} ${n(y0)} H ${n(x1 - g)} V ${n(y0 + g)} H ${n(x1)} V ${n(y1)} H ${n(x0)} Z`,
    part: `M ${n(x1 - g)} ${n(y0)} H ${n(x1)} V ${n(y0 + g)} H ${n(x1 - g)} Z`,
  };
}

function triangleParts(cut: number) {
  const { apexX, apexY, baseY, halfBase } = TRIANGLE;
  const height = baseY - apexY;
  const y = apexY + cut * height;
  const half = halfBase * cut;
  const xl = apexX - half;
  const xr = apexX + half;
  return {
    body: `M ${n(xl)} ${n(y)} L ${n(xr)} ${n(y)} L ${n(apexX + halfBase)} ${n(baseY)} L ${n(apexX - halfBase)} ${n(baseY)} Z`,
    part: `M ${n(apexX)} ${n(apexY)} L ${n(xr)} ${n(y)} L ${n(xl)} ${n(y)} Z`,
  };
}

function circleParts(cut: number) {
  const { cx, cy, r } = CIRCLE;
  const at = (turn: number) => {
    // From twelve o'clock, clockwise, as the y axis points down.
    const angle = turn * 2 * Math.PI - Math.PI / 2;
    return `${n(cx + r * Math.cos(angle))} ${n(cy + r * Math.sin(angle))}`;
  };
  const large = (turns: number) => (turns > 0.5 ? 1 : 0);
  return {
    body: `M ${n(cx)} ${n(cy)} L ${at(cut)} A ${r} ${r} 0 ${large(1 - cut)} 1 ${at(0)} Z`,
    part: `M ${n(cx)} ${n(cy)} L ${at(0)} A ${r} ${r} 0 ${large(cut)} 1 ${at(cut)} Z`,
  };
}

const PARTS: Record<
  ShapeKind,
  (cut: number) => { body: string; part: string }
> = {
  square: squareParts,
  triangle: triangleParts,
  circle: circleParts,
};

/** The shape with its gap cut out. */
export function shapeBody(shape: ShapeKind, cut: number): string {
  return PARTS[shape](cut).body;
}

/** The missing part, or a fragment of that size. */
export function shapePart(shape: ShapeKind, cut: number): string {
  return PARTS[shape](cut).part;
}

/** Where a fragment waits above its gap before CONFIRMA, in viewBox units. */
export const HOVER: Record<ShapeKind, { x: number; y: number }> = {
  square: { x: 8, y: -8 },
  triangle: { x: 0, y: -8 },
  circle: { x: 6, y: -8 },
};

/** The symbol of each shape in the request text. */
export const SHAPE_GLYPH: Record<ShapeKind, string> = {
  square: "■",
  triangle: "▲",
  circle: "●",
};
