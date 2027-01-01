import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Stars } from "../../components/Space";
import { Camera, Stage } from "../../components/Stage";
import { theme } from "../../theme";
import {
  bubbleStyle,
  Figure,
  mix,
  Overlay,
  Probe,
  ramp,
  Spark,
} from "./shared";

const DISH = { x: 365, y: 680 };
const SEND = { x: 800, y: 1060 };
const REPLY = { x: 230, y: 1060 };

/** 0–3.77 s. A chat message goes to the probe and back while two days run past. */
export const Hook: React.FC = () => {
  const { fps } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const out = ramp(t, 0.4, 1.65);
  const back = ramp(t, 1.65, 2.9);
  const trip = (k: number) => {
    const home = back > 0 ? REPLY : SEND;
    const p = back > 0 ? 1 - k : k;
    return {
      x: mix(home.x, DISH.x, p) + Math.sin(Math.PI * p) * (back > 0 ? -70 : 90),
      y: mix(home.y, DISH.y, p),
    };
  };
  const p = back > 0 ? back : out;
  const reply = ramp(t, 2.9, 3.12, theme.ease.out);
  const ping = ramp(t, 1.62, 2.1, theme.ease.out);
  return (
    <AbsoluteFill>
      <Stage environment={0.5} keyLight={[-5, 4, 6]} keyIntensity={4.6}>
        <Camera position={[0, 0, 12 - t * 0.12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="v" count={600} drift={t * 0.5} />
        <Probe
          x={400}
          y={800}
          size={6.2}
          rotation={[0.66, 0.5 + t * 0.09, 0.2]}
        />
      </Stage>
      <Overlay>
        {ping > 0 && ping < 1 ? (
          <circle
            cx={DISH.x}
            cy={DISH.y}
            r={30 + ping * 250}
            fill="none"
            stroke={theme.colors.hero}
            strokeWidth={10 * (1 - ping)}
          />
        ) : null}
        {out > 0 && back < 1
          ? [0.2, 0.15, 0.1, 0.05, 0].map((lag, i) => {
              const at = trip(Math.max(0, p - lag));
              return <Spark key={lag} {...at} r={14 + i * 11} />;
            })
          : null}
      </Overlay>
      <Figure
        unit="ชั่วโมง"
        size={230}
        color={back === 1 ? theme.colors.hero : theme.colors.text}
      >
        {Math.round((out + back) * 24)}
      </Figure>
      <div
        style={{
          ...bubbleStyle,
          right: 84,
          top: 1070,
          width: 430,
          borderBottomRightRadius: 10,
          backgroundColor: theme.colors.hero,
          // A small recoil as the message leaves
          translate: `0px ${Math.sin(Math.PI * ramp(t, 0.34, 0.6)) * 16}px`,
        }}
      >
        ยังอยู่ไหม?
      </div>
      <div
        style={{
          ...bubbleStyle,
          left: 84,
          top: 1070,
          width: 300,
          borderBottomLeftRadius: 10,
          backgroundColor: theme.colors.text,
          transformOrigin: "50% 0%",
          scale: String(reply),
        }}
      >
        ยังอยู่
      </div>
    </AbsoluteFill>
  );
};
