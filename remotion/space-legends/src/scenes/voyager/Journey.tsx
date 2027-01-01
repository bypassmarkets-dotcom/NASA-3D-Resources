import React from "react";
import {
  AbsoluteFill,
  Img,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Stars } from "../../components/Space";
import { Camera, Stage } from "../../components/Stage";
import { theme } from "../../theme";
import { Figure, mix, Probe, ramp } from "./shared";

/** 3.77–9.3 s. Close on the probe, then Earth drops away as the years run. */
export const Journey: React.FC = () => {
  const { fps } = useVideoConfig();
  const t = 3.77 + useCurrentFrame() / fps;
  const pull = ramp(t, 3.7, 6.6, theme.ease.out);
  const leave = ramp(t, 7.7, 9.3, theme.ease.inOut);
  const years = ramp(t, 8, 9.1, theme.ease.inOut);
  const earth = mix(1.5, 0.86, pull) * 0.05 ** leave;
  return (
    <AbsoluteFill>
      <Img
        src={staticFile("images/earth.jpg")}
        style={{
          position: "absolute",
          width: 1700,
          left: -310,
          top: 540,
          mixBlendMode: "screen",
          scale: String(earth),
          translate: `${leave * -130}px ${mix(330, 0, pull) + leave * -330}px`,
          rotate: `${t * 4}deg`,
        }}
      />
      <Stage environment={0.35} keyLight={[-5, 5, 6]} keyIntensity={4}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="journey" count={420} drift={t + leave * 9} />
        <Probe
          x={mix(330, 560, pull)}
          y={mix(760, 760, pull) - leave * 30}
          size={mix(15, 6, pull) - leave * 0.8}
          rotation={[mix(0.55, 0.2, pull), 0.5 + t * 0.16 + pull * 2.2, 0.12]}
        />
      </Stage>
      <Figure size={250} opacity={ramp(t, 5.6, 5.75)}>
        {Math.round(mix(1977, 2026, years))}
      </Figure>
    </AbsoluteFill>
  );
};

/** 9.3–11.7 s. The odometer is simply 17 km times the seconds since the clip began. */
export const Speed: React.FC = () => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const t = 9.3 + frame / fps;
  const go = ramp(t, 9.3, 11.7, theme.ease.drift);
  const rush = ramp(t, 9.3, 9.8, theme.ease.out);
  return (
    <AbsoluteFill>
      <Stage environment={0.4} keyLight={[-4, 6, 5]} keyIntensity={4.2}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <group rotation={[0, 0, -0.5]}>
          <Stars
            seed="speed"
            count={700}
            drift={frame * 1.9}
            stretch={1 + rush * 34}
          />
        </group>
        <Probe
          x={mix(250, 620, go)}
          y={mix(1180, 740, go) + Math.sin(frame * 1.9) * 3}
          size={mix(12, 5.4, go)}
          rotation={[-0.6, 2.35 + go * 0.35, -0.3]}
        />
      </Stage>
      <Figure label="ตั้งแต่คลิปเริ่ม ยานไปแล้ว" unit="กม." size={230}>
        {Math.floor(t * 17)}
      </Figure>
    </AbsoluteFill>
  );
};
