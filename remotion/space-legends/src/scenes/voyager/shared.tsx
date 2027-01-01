import React from "react";
import { Easing, interpolate } from "remotion";
import { Model } from "../../components/Model";
import type { Vec3 } from "../../components/Stage";
import { clamp, theme } from "../../theme";

export const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/** Progress from 0 to 1 between two times, in the unit of `t`. */
export const ramp = (
  t: number,
  from: number,
  to: number,
  easing: (x: number) => number = Easing.linear,
) => interpolate(t, [from, to], [0, 1], { ...clamp, easing });

/** Camera at z = 12 with a 32° lens: how many pixels one unit covers at z = 0. */
const UNIT = 279.1;

/** The probe, placed by the screen position of its dish and turned around it. */
export const Probe: React.FC<{
  x: number;
  y: number;
  size: number;
  rotation: Vec3;
}> = ({ x, y, size, rotation }) => (
  <group position={[(x - 540) / UNIT, (960 - y) / UNIT, 0]} rotation={rotation}>
    <Model name="voyager" size={size} origin="authored" />
  </group>
);

export const Figure: React.FC<{
  children: React.ReactNode;
  unit?: string;
  label?: string;
  size?: number;
  color?: string;
  opacity?: number;
}> = ({
  children,
  unit,
  label,
  size = 200,
  color = theme.colors.hero,
  opacity = 1,
}) => (
  <div style={{ position: "absolute", left: 84, right: 84, top: 228, opacity }}>
    {label ? (
      <div style={{ fontSize: 50, fontWeight: 500, color: theme.colors.text }}>
        {label}
      </div>
    ) : null}
    <div
      style={{
        display: "flex",
        alignItems: "baseline",
        gap: 24,
        whiteSpace: "nowrap",
        fontVariantNumeric: "tabular-nums",
        fontWeight: 800,
        fontSize: size,
        lineHeight: 1.1,
        letterSpacing: "-0.02em",
        color,
        marginLeft: -6,
      }}
    >
      {children}
      {unit ? (
        <span style={{ fontSize: 80, letterSpacing: 0 }}>{unit}</span>
      ) : null}
    </div>
  </div>
);

export const bubbleStyle: React.CSSProperties = {
  position: "absolute",
  boxSizing: "border-box",
  height: 124,
  borderRadius: 46,
  color: theme.colors.space,
  fontSize: 64,
  fontWeight: 800,
  lineHeight: "112px",
  textAlign: "center",
  whiteSpace: "nowrap",
};

/** The light that carries every message: a hot core with a soft glow. */
export const Spark: React.FC<{ x: number; y: number; r?: number }> = ({
  x,
  y,
  r = 44,
}) => (
  <g>
    <defs>
      <radialGradient id="spark">
        <stop offset="0" stopColor="#FFFFFF" />
        <stop offset="0.24" stopColor={theme.colors.hero} />
        <stop offset="0.5" stopColor={theme.colors.hero} stopOpacity={0.28} />
        <stop offset="1" stopColor={theme.colors.hero} stopOpacity={0} />
      </radialGradient>
    </defs>
    <circle cx={x} cy={y} r={r} fill="url(#spark)" />
  </g>
);

export const Overlay: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
    {children}
  </svg>
);
