import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Probe, Wind } from "../components/Probe";
import { Stars } from "../components/Space";
import { Camera, Stage } from "../components/Stage";
import { Sun } from "../components/Sun";
import { theme } from "../theme";
import { move, project, Words, type View } from "./kit";

const hot = {
  environment: 0.2,
  keyColor: "#FFAA55",
  keyIntensity: 6,
} as const;

/** 0–3 s. "…and melts" until one word lands in the middle of the sentence. */
export const Melt: React.FC = () => {
  const frame = useCurrentFrame();
  const p = move(frame, [0, 100], [0, 1], theme.ease.drift);
  const open = move(frame, [41, 48], [0, 1], theme.ease.out);
  const sag = move(frame, [4, 40], [0, 1]) * (1 - open);
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <Stage
        environment={0.16}
        keyLight={[-6, -4, -5]}
        keyColor="#FFB060"
        keyIntensity={7}
        rimLight={[5, 5, 8]}
        rimColor="#FFD9B0"
        rimIntensity={0.9}
      >
        <Camera
          position={[0.5 - p, 0.5, 12 - p * 2.6]}
          target={[0, 0.55, 0]}
          fov={34}
          roll={0.06 - p * 0.09}
        />
        <Sun radius={11} time={frame / 30} position={[-7.5, -6.5, -17]} />
        <Probe
          sun={[-0.62, -0.42, -0.66]}
          position={[1 - p * 0.95, -0.7 - p * 0.35, 0]}
          scale={0.86}
          roll={0.45 + p * 0.25}
        />
      </Stage>
      <Words y={236} size={82}>
        ยานลำนี้แตะดวงอาทิตย์
      </Words>
      <Words y={350} size={150}>
        <span style={{ display: "inline-flex" }}>
          แล้ว
          <span
            style={{
              width: open * 152,
              opacity: open,
              translate: `0 ${(1 - open) * -90}px`,
              display: "flex",
              justifyContent: "center",
            }}
          >
            ไม่
          </span>
          <span
            style={{
              color: open > 0.5 ? theme.colors.text : theme.colors.hero,
              transformOrigin: "50% 30%",
              transform: `scaleY(${1 + sag * 0.3}) skewX(${sag * -5}deg)`,
              filter: `blur(${sag * 2.4}px)`,
            }}
          >
            ละลาย
          </span>
        </span>
      </Words>
    </AbsoluteFill>
  );
};

/** 3–7 s. The number sits in the gap it measures, and closes with it. */
export const Gap: React.FC = () => {
  const frame = useCurrentFrame();
  const fall = move(frame, [0, 74], [0, 1]);
  const late = move(frame, [74, 120], [0, 1], theme.ease.drift);
  const view: View = {
    position: [0, 0.3, 13],
    target: [0, 0.3, 0],
    fov: 34,
  };
  const radius = 16;
  // Exponential travel: a far disc that becomes a horizon
  const z = -220 * (9 / 220) ** fall;
  const depth = 13 - z;
  // Steer the edge of the disc, in degrees below the horizon, and find the centre from it
  const limb = ((-9 + fall * 3.6 + late * 0.25) * Math.PI) / 180;
  let centre = -limb;
  for (let i = 0; i < 40; i++) {
    centre =
      -limb + Math.asin(Math.min(1, (radius * Math.cos(centre)) / depth));
  }
  const y = 0.3 - Math.tan(centre) * depth;
  const sunTop = 960 - (Math.tan(limb) / Math.tan((17 * Math.PI) / 180)) * 960;
  const probeY = 1.85 - fall * 0.5 - late * 0.1;
  const shield = project([0, probeY - 1.4, 0], view).y + 26;
  const km = 150 * (6.2 / 150) ** fall;
  const middle = (shield + sunTop) / 2;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <Stage
        {...hot}
        keyLight={[-1, -8, 2]}
        rimLight={[6, 5, 5]}
        rimColor="#AFC6FF"
        rimIntensity={1.5}
      >
        <Camera {...view} />
        <Stars count={260} drift={frame * 0.02} seed="gap" />
        <Sun radius={radius} time={4 + frame / 30} position={[0, y, z]} />
        <Probe
          sun={[0.04, -1, -0.12]}
          position={[0, probeY, 0]}
          scale={0.84}
          roll={0.3 + fall * 0.9 + late * 0.15}
        />
      </Stage>
      <AbsoluteFill
        style={{
          opacity: move(frame, [60, 78], [0, 1]),
          background: `linear-gradient(${theme.colors.space} 0%, ${theme.colors.space} 17%, transparent 23%)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 300,
          top: shield,
          width: 4,
          height: Math.max(0, sunTop - shield - 10),
          backgroundColor: theme.colors.text,
        }}
      />
      {[shield, sunTop - 12].map((top, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: 274,
            top,
            width: 56,
            height: 4,
            backgroundColor: theme.colors.text,
          }}
        />
      ))}
      <Words x={356} y={middle - 92} size={126}>
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          {km >= 20 ? Math.round(km) : km.toFixed(1)}
        </span>
        <span style={{ fontSize: 66 }}> ล้าน กม.</span>
      </Words>
      <Words
        y={236}
        size={72}
        opacity={move(frame, [68, 78], [0, 1], theme.ease.out)}
      >
        ไม่มียานลำไหนเคยใกล้กว่านี้
      </Words>
    </AbsoluteFill>
  );
};

const CUT = 42;
/** 7–10 s. The probe crosses in front of the number and leaves it behind; then we ride along. */
export const Pass: React.FC = () => {
  const frame = useCurrentFrame();
  const riding = frame >= CUT;
  const ride = move(frame, [CUT, 92], [0, 1], theme.ease.drift);
  const x = -6.4 + frame * 0.44;
  const view: View = {
    position: riding ? [-2.6 + ride * 2, 0.5, 8.6] : [0, 0.4, 11],
    target: riding ? [0.1, 0.75, 0] : [0, 0.4, 0],
    fov: 36,
  };
  const edge = riding ? 1080 : project([x, 1.6, 0], view).x - 40;
  const shake = riding ? Math.sin(frame * 2.3) * 0.02 : 0;
  const sun = (
    <Sun
      radius={20}
      time={9 + frame / 12}
      position={[8 - frame * 0.16, -24.4, -11]}
    />
  );
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <svg width="0" height="0">
        <filter id="travel" x="-20%" width="140%">
          <feGaussianBlur stdDeviation="16 0" />
        </filter>
      </svg>
      <Stage {...hot} keyLight={[-3, -7, 1]}>
        <Camera {...view} roll={riding ? -0.12 + ride * 0.05 : 0} />
        {sun}
        <group rotation={[0, Math.PI, 0]} position={[0, -2.6, -3]}>
          <Wind
            time={frame / 30}
            speed={62}
            count={200}
            length={6}
            spread={7}
            reach={50}
          />
        </group>
      </Stage>
      <AbsoluteFill
        style={{ clipPath: `inset(0 ${Math.max(0, 1080 - edge)}px 0 0)` }}
      >
        <Words y={270} size={196} color={theme.colors.hero}>
          690,000
        </Words>
        <Words y={530} size={66}>
          กิโลเมตรต่อชั่วโมง
        </Words>
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          filter: riding ? undefined : "url(#travel)",
          maskImage: riding
            ? "linear-gradient(transparent 37%, black 44%)"
            : undefined,
        }}
      >
        <Stage
          {...hot}
          keyLight={[-3, -7, 1]}
          rimLight={[5, 5, 6]}
          rimColor="#CFE0FF"
          rimIntensity={1.7}
        >
          <Camera {...view} roll={riding ? -0.12 + ride * 0.05 : 0} />
          <Probe
            sun={[-0.3, -1, -0.45]}
            position={riding ? [0.1 + shake, -0.5, 0] : [x, 0.9, 0]}
            scale={riding ? 0.78 : 1.25}
            roll={riding ? 1.1 + ride * 0.3 : 0.6}
          />
        </Stage>
      </AbsoluteFill>
      <Words
        y={626}
        size={66}
        opacity={move(frame, [CUT + 2, CUT + 9], [0, 1], theme.ease.out)}
      >
        นิวยอร์กถึงโตเกียว ไม่ถึง 1 นาที
      </Words>
    </AbsoluteFill>
  );
};
