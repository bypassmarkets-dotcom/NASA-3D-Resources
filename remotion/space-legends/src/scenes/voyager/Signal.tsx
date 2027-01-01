import React from "react";
import {
  AbsoluteFill,
  interpolate,
  random,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Model } from "../../components/Model";
import { Caption, Counter, CutFlash, Reveal } from "../../components/Overlay";
import { Stars } from "../../components/Space";
import { Camera, Stage } from "../../components/Stage";
import { clamp, theme } from "../../theme";

const Y = 1120;

/** A scrolling trace. `power(x)` is its strength at each point across the screen, 0 to 1. */
const Trace: React.FC<{
  power: (x: number, frame: number) => number;
  color: string;
}> = ({ power, color }) => {
  const frame = useCurrentFrame();
  let d = "";
  for (let x = -10; x <= 1090; x += 6) {
    const t = x * 0.05 - frame * 0.55;
    const wave =
      Math.sin(t) * 0.5 + Math.sin(t * 2.7 + 1) * 0.3 + Math.sin(t * 6.1) * 0.2;
    const envelope = 0.45 + 0.55 * Math.sin(t * 0.21) ** 2;
    const hiss = (random(`${x}-${frame}`) - 0.5) * 7;
    d += `${d ? "L" : "M"}${x} ${(Y + wave * envelope * 105 * power(x, frame) + hiss).toFixed(1)}`;
  }
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeOpacity={0.22}
        strokeWidth={22}
      />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={5}
        strokeLinejoin="round"
      />
    </svg>
  );
};

/** Plain sheets with abstract lines: a stand-in, not a picture of a real NASA document. */
const Archive: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: 250,
        top: 640,
        width: 580,
        height: 600,
      }}
    >
      {[0, 1, 2, 3, 4].map((i) => {
        const p = interpolate(frame, [i * 7, i * 7 + 18], [0, 1], {
          ...clamp,
          easing: theme.ease.out,
        });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              inset: 0,
              padding: "56px 52px",
              boxSizing: "border-box",
              backgroundColor: [
                "#CBBE9F",
                "#D3C7A9",
                "#DACFB3",
                "#E0D6BC",
                "#E8DFC8",
              ][i],
              boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
              opacity: p,
              translate: `${(1 - p) * (i % 2 ? 620 : -620)}px ${(1 - p) * 180}px`,
              rotate: `${[-7, 5, -3.5, 3, -1.2][i] + (1 - p) * 24}deg`,
            }}
          >
            {new Array(13).fill(0).map((_, k) => (
              <div
                key={k}
                style={{
                  height: k === 0 ? 24 : 12,
                  width: `${k === 0 ? 46 : 45 + random(`line-${i}-${k}`) * 55}%`,
                  marginBottom: k === 0 ? 38 : 26,
                  backgroundColor: "#4A4334",
                  opacity: k === 0 ? 0.8 : 0.42,
                }}
              />
            ))}
          </div>
        );
      })}
    </div>
  );
};

const Probe: React.FC<{ light: number; turn: number }> = ({ light, turn }) => (
  <Stage
    environment={0.04 + light * 0.5}
    keyLight={[-5, 4, 6]}
    keyIntensity={0.15 + light * 4.6}
    rimIntensity={1.4 + light * 2}
  >
    <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
    <Stars seed="signal" count={420} />
    <group position={[0.1, 0.45, 0]} rotation={[0.55, 0.5 + turn, 0.2]}>
      <Model name="voyager" size={4.6} />
    </group>
  </Stage>
);

/** 20.8–28 s. The science data stops, and the answer is in old paper. */
export const Blackout: React.FC = () => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const lost = Math.round(1.55 * fps);
  const papers = Math.round(3.3 * fps);
  const light = interpolate(frame, [lost, lost + 12], [1, 0], clamp);
  return (
    <AbsoluteFill>
      <Probe light={light} turn={frame * 0.0016} />
      <Sequence layout="none" durationInFrames={papers}>
        {/* The dropout enters on the right, where new signal arrives */}
        <Trace
          power={(x, f) =>
            interpolate(
              x,
              [1090 - (f - lost) * 62, 1230 - (f - lost) * 62],
              [1, 0],
              clamp,
            )
          }
          color={theme.colors.rim}
        />
      </Sequence>
      <Sequence layout="none" durationInFrames={lost}>
        <Caption label="ย้อนไป 4 วัน" figure="14 พ.ย." until={lost - 1} />
      </Sequence>
      <Sequence layout="none" from={lost} durationInFrames={papers - lost}>
        <Caption
          label="14 พฤศจิกายน 2026"
          figure="เงียบ"
          line="ข้อมูลวิทยาศาสตร์หายไป"
          until={papers - lost - 1}
        />
      </Sequence>
      <Sequence layout="none" from={papers}>
        <AbsoluteFill style={{ backgroundColor: "rgba(4,6,11,0.72)" }} />
        <Archive />
        <Caption label="บันทึกอายุ 45 ปี จากปี" figure="1981" until={1000} />
      </Sequence>
    </AbsoluteFill>
  );
};

/** 28–32.7 s. Thirty-five days of silence, then the trace comes back. */
export const Return: React.FC = () => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const back = Math.round(3.45 * fps);
  const light = interpolate(frame, [back, back + 10], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <Probe light={light} turn={0.35 + frame * 0.0016} />
      <Trace
        power={(x, f) =>
          f < back
            ? 0
            : interpolate(
                x,
                [1000 - (f - back) * 90, 1140 - (f - back) * 90],
                [0, 1],
                clamp,
              )
        }
        color={light > 0 ? theme.colors.hero : theme.colors.rim}
      />
      <Sequence layout="none" durationInFrames={back}>
        <Caption
          label="เงียบไป"
          figure={<Counter to={35} at={8} frames={70} />}
          unit="วัน"
          until={back - 2}
        />
      </Sequence>
      <Sequence layout="none" from={back}>
        <CutFlash />
        <div style={{ position: "absolute", left: 84, right: 84, top: 236 }}>
          <Reveal>
            <div
              style={{
                fontSize: 50,
                fontWeight: 500,
                color: theme.colors.text,
              }}
            >
              19 ธันวาคม 2026
            </div>
            <div
              style={{
                fontSize: 190,
                fontWeight: 800,
                lineHeight: 1.3,
                color: theme.colors.hero,
              }}
            >
              กลับมาแล้ว
            </div>
          </Reveal>
        </div>
      </Sequence>
    </AbsoluteFill>
  );
};
