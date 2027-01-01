import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Model } from "../../components/Model";
import { Caption, Counter } from "../../components/Overlay";
import { Stars } from "../../components/Space";
import { Camera, Stage } from "../../components/Stage";
import { clamp, theme } from "../../theme";

const EARTH = { x: 190, y: 1130 };
// The middle of the dish on screen
const PROBE = { x: 745, y: 775 };

/** Light leaves Earth and needs the whole phrase to reach the probe. */
const Beam: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [6, 50], [0, 1], {
    ...clamp,
    easing: theme.ease.inOut,
  });
  const p = interpolate(frame, [from, to], [0, 1], clamp);
  const tail = Math.max(0, p - 0.3);
  const at = (k: number) => ({
    x: EARTH.x + (PROBE.x - EARTH.x) * k,
    y: EARTH.y + (PROBE.y - EARTH.y) * k,
  });
  const arrived = interpolate(frame, [to, to + 16], [0, 1], clamp);
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient
          id="tail"
          gradientUnits="userSpaceOnUse"
          x1={at(tail).x}
          y1={at(tail).y}
          x2={at(p).x}
          y2={at(p).y}
        >
          <stop offset="0" stopColor={theme.colors.hero} stopOpacity={0} />
          <stop offset="1" stopColor="#FFF1D6" />
        </linearGradient>
        <radialGradient id="dot">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.25" stopColor={theme.colors.hero} />
          <stop offset="1" stopColor={theme.colors.hero} stopOpacity={0} />
        </radialGradient>
      </defs>
      <line
        x1={EARTH.x}
        y1={EARTH.y}
        x2={at(draw).x}
        y2={at(draw).y}
        stroke={theme.colors.dim}
        strokeOpacity={0.55}
        strokeWidth={4}
        strokeDasharray="4 18"
        strokeLinecap="round"
      />
      {p > 0 && p < 1 ? (
        <>
          <line
            x1={at(tail).x}
            y1={at(tail).y}
            x2={at(p).x}
            y2={at(p).y}
            stroke="url(#tail)"
            strokeWidth={10}
            strokeLinecap="round"
          />
          <circle cx={at(p).x} cy={at(p).y} r={46} fill="url(#dot)" />
        </>
      ) : null}
      {arrived > 0 && arrived < 1 ? (
        <circle
          cx={PROBE.x}
          cy={PROBE.y}
          r={40 + arrived * 190}
          fill="none"
          stroke={theme.colors.hero}
          strokeWidth={8 * (1 - arrived)}
        />
      ) : null}
    </svg>
  );
};

/** 11.7–20.8 s. One light-day, with Earth and the probe at either end. Not to scale. */
export const Distance: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = interpolate(frame, [0, 9.1 * fps], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <Stage environment={0.4} keyLight={[-5, 3, 6]} keyIntensity={4.4}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="distance" count={520} drift={p * 2} />
        <group position={[1.11, 0.61, 0]} rotation={[0.5, 0.2 + p * 0.7, 0.95]}>
          <Model name="voyager" size={2.9} />
        </group>
      </Stage>
      <Beam from={Math.round(6.5 * fps)} to={Math.round(8.7 * fps)} />
      <Img
        src={staticFile("images/earth.jpg")}
        style={{
          position: "absolute",
          width: 300,
          left: EARTH.x - 150,
          top: EARTH.y - 159,
          mixBlendMode: "screen",
          rotate: `${p * 20}deg`,
        }}
      />
      <Sequence layout="none" durationInFrames={Math.round(2.5 * fps)}>
        <Caption
          label="18 พฤศจิกายน"
          figure="2026"
          until={Math.round(2.45 * fps)}
        />
      </Sequence>
      <Sequence
        layout="none"
        from={Math.round(2.5 * fps)}
        durationInFrames={Math.round(1.55 * fps)}
      >
        <Caption
          label="ระยะจากโลก"
          figure="1 วันแสง"
          figureSize={200}
          until={Math.round(1.5 * fps)}
        />
      </Sequence>
      <Sequence
        layout="none"
        from={Math.round(4.05 * fps)}
        durationInFrames={Math.round(2.4 * fps)}
      >
        <Caption
          label="เกือบ"
          figure={<Counter to={26000} at={2} frames={30} />}
          unit="ล้าน กม."
          figureSize={190}
          until={Math.round(2.35 * fps)}
        />
      </Sequence>
      <Sequence layout="none" from={Math.round(6.45 * fps)}>
        <LightClock frames={Math.round(2.25 * fps)} />
      </Sequence>
    </AbsoluteFill>
  );
};

const LightClock: React.FC<{ frames: number }> = ({ frames }) => {
  const frame = useCurrentFrame();
  return (
    <Caption
      label="แสงออกจากโลกมาแล้ว"
      figure={
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          {Math.floor(interpolate(frame, [0, frames], [0, 24], clamp))}
        </span>
      }
      unit="ชั่วโมง"
      until={1000}
    />
  );
};
