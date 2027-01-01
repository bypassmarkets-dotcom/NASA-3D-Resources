import type { Caption } from "@remotion/captions";
import { Audio } from "@remotion/media";
import React, { useLayoutEffect, useMemo } from "react";
import {
  AbsoluteFill,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import * as THREE from "three";
import { bubbleStyle, mix, ramp } from "../scenes/voyager/shared";
import { theme } from "../theme";
import { Finish } from "./Overlay";
import type { Vec3 } from "./Stage";
import { ThaiCaptions } from "./ThaiCaptions";

/** A scene gets its own start so that it can read clip time, the clock of the voice. */
export type Scene = React.FC<{ start: number }>;
export type Cut = { name: string; from: number; to: number; Scene: Scene };

export const useClipTime = (start: number) => {
  const { fps } = useVideoConfig();
  return start + useCurrentFrame() / fps;
};

/** Scenes, grain, captions, voice and score of one narrated clip. */
export const Film: React.FC<{
  slug: string;
  cuts: Cut[];
  captions: Caption[];
}> = ({ slug, cuts, captions }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{ backgroundColor: theme.colors.space, fontFamily: theme.font }}
    >
      {cuts.map(({ name, from, to, Scene }) => (
        <Sequence
          key={name}
          name={name}
          from={Math.round(from * fps)}
          durationInFrames={Math.round(to * fps) - Math.round(from * fps)}
        >
          <Scene start={Math.round(from * fps) / fps} />
        </Sequence>
      ))}
      <Finish />
      <ThaiCaptions captions={captions} />
      <Audio src={staticFile(`audio/${slug}-voice.wav`)} />
      <Audio src={staticFile(`audio/${slug}-score.wav`)} />
    </AbsoluteFill>
  );
};

/** With the camera at z = 12 and a 32° lens, one unit at z = 0 covers this many pixels. */
export const UNIT = 279.1;
export const at = (x: number, y: number, z = 0): Vec3 => [
  (x - 540) / UNIT,
  (960 - y) / UNIT,
  z,
];

/** A glowing path that can be drawn from any point to any other. */
export const Path3D: React.FC<{
  points: THREE.Vector3[];
  from?: number;
  to?: number;
  radius?: number;
  color?: string;
  opacity?: number;
  closed?: boolean;
  segments?: number;
}> = ({
  points,
  from = 0,
  to = 1,
  radius = 0.012,
  color = theme.colors.hero,
  opacity = 1,
  closed = false,
  segments = 400,
}) => {
  const geometry = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points, closed),
        segments,
        radius,
        6,
        closed,
      ),
    [points, closed, segments, radius],
  );
  useLayoutEffect(() => {
    const a = Math.round(Math.max(0, from) * segments);
    const b = Math.round(Math.min(1, to) * segments);
    geometry.setDrawRange(a * 36, Math.max(0, b - a) * 36);
  });
  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        toneMapped={false}
      />
    </mesh>
  );
};

/** The closing shot of every clip: an empty message for the viewer, and the credit. */
export const EndCard: React.FC<{
  t: number;
  from: number;
  question: string;
  credit: string;
  top?: number;
}> = ({ t, from, question, credit, top = 1070 }) => {
  const open = ramp(t, from, from + 0.45, theme.ease.out);
  return (
    <>
      <div
        style={{
          ...bubbleStyle,
          left: 540 - mix(18, 912, open) / 2,
          top: top + 62 - mix(18, 124, open) / 2,
          width: mix(18, 912, open),
          height: mix(18, 124, open),
          borderBottomRightRadius: mix(46, 10, open),
          backgroundColor: theme.colors.hero,
          opacity: ramp(t, from, from + 0.1),
          overflow: "hidden",
        }}
      >
        <span style={{ opacity: ramp(t, from + 0.3, from + 0.5) }}>
          {question}
        </span>
      </div>
      <div
        style={{
          position: "absolute",
          left: 84,
          right: 84,
          top: top + 190,
          fontSize: 40,
          fontWeight: 500,
          lineHeight: 1.45,
          textAlign: "center",
          color: theme.colors.text,
          textShadow: "0 2px 18px rgba(0,0,0,0.8)",
          opacity: ramp(t, from + 0.5, from + 0.75),
        }}
      >
        ตอบไว้ในคอมเมนต์
        <br />
        <span style={{ fontSize: 34 }}>{credit}</span>
        <br />
        <span style={{ fontSize: 34, color: theme.colors.dim }}>
          NASA ไม่ได้จัดทำหรือรับรองคลิปนี้
        </span>
      </div>
    </>
  );
};

/** A small name tag for a part of a drawing. */
export const Tag: React.FC<{
  x: number;
  y: number;
  children: React.ReactNode;
  opacity?: number;
  size?: number;
  color?: string;
  align?: "left" | "center" | "right";
}> = ({
  x,
  y,
  children,
  opacity = 1,
  size = 46,
  color = theme.colors.text,
  align = "center",
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      translate: `${{ left: "0", center: "-50%", right: "-100%" }[align]} -50%`,
      fontSize: size,
      fontWeight: 500,
      whiteSpace: "nowrap",
      color,
      opacity,
      textShadow: "0 2px 16px rgba(0,0,0,0.85)",
    }}
  >
    {children}
  </div>
);
