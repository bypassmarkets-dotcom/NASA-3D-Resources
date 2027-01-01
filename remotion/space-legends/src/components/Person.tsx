import { random } from "remotion";

type Limb = [number, number, number, number, number];
const half: Limb[] = [
  [-58, 214, -40, 420, 42],
  [-88, 212, -124, 345, 23],
  [-124, 345, -140, 476, 18],
  [-36, 440, -44, 620, 37],
  [-44, 620, -50, 786, 25],
];
const mirror = ([a, b, c, d, r]: Limb): Limb => [-a, b, -c, d, r];
/** A standing figure 815 units tall with the top of the head at y = 0. */
const LIMBS: Limb[] = [
  [0, 58, 0, 64, 58],
  [0, 110, 0, 170, 28],
  [0, 205, 0, 430, 44],
  ...half,
  ...half.map(mirror),
];

export const Person: React.FC<{
  x: number;
  /** Where the feet stand */
  y: number;
  height: number;
  fill: string;
  opacity?: number;
}> = ({ x, y, height, fill, opacity = 1 }) => {
  const k = height / 815;
  return (
    <g
      transform={`translate(${x} ${y - height}) scale(${k})`}
      stroke={fill}
      strokeLinecap="round"
      opacity={opacity}
    >
      {LIMBS.map(([a, b, c, d, r], i) => (
        <line key={i} x1={a} y1={b} x2={c} y2={d} strokeWidth={r * 2} />
      ))}
    </g>
  );
};

const inside = (x: number, y: number) =>
  LIMBS.some(([a, b, c, d, r]) => {
    const vx = c - a;
    const vy = d - b;
    const k = Math.min(
      1,
      Math.max(0, ((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy)),
    );
    return Math.hypot(x - a - vx * k, y - b - vy * k) < r - 4;
  });

/** Evenly spread points inside the figure. */
export const personPoints = (step: number) => {
  const points: { x: number; y: number }[] = [];
  for (let y = 0, row = 0; y < 815; y += step * 0.87, row++) {
    for (let x = -170 + (row % 2) * (step / 2); x < 170; x += step) {
      const px = x + (random(`px${x}${y}`) - 0.5) * step * 0.5;
      const py = y + (random(`py${x}${y}`) - 0.5) * step * 0.5;
      if (inside(px, py)) points.push({ x: px, y: py });
    }
  }
  return points;
};
