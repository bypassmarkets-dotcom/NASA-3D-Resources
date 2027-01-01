import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Stars } from "../../components/Space";
import { Camera, Stage } from "../../components/Stage";
import { theme } from "../../theme";
import { bubbleStyle, mix, Probe, ramp } from "./shared";

/** 39.1–44.5 s. The groove becomes an empty message: the viewer's turn. */
export const Farewell: React.FC = () => {
  const { fps } = useVideoConfig();
  const t = 39.1 + useCurrentFrame() / fps;
  const open = ramp(t, 39.1, 39.55, theme.ease.out);
  const far = ramp(t, 39.1, 43.2, theme.ease.inOut);
  const ask = ramp(t, 42.3, 42.6, theme.ease.out);
  const blink = (t - 39.5) % 1 < 0.55;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: ramp(t, 39.1, 39.5) }}>
        <Stage environment={0.4} keyLight={[-5, 4, 6]} keyIntensity={4.4}>
          <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
          <Stars seed="farewell" count={800} drift={far * 1.2} />
          <Probe
            x={mix(430, 620, far)}
            y={mix(700, 520, far)}
            size={6.2 * Math.exp(-far * 2.1)}
            rotation={[0.66 - far * 0.9, 0.9 + far * 1.6, 0.2]}
          />
        </Stage>
      </AbsoluteFill>
      <div
        style={{
          ...bubbleStyle,
          left: 540 - mix(18, 912, open) / 2,
          top: 1132 - mix(18, 124, open) / 2,
          width: mix(18, 912, open),
          height: mix(18, 124, open),
          borderBottomRightRadius: mix(46, 10, open),
          backgroundColor: theme.colors.hero,
          textAlign: "left",
          overflow: "hidden",
          paddingLeft: open * 44,
        }}
      >
        <span
          style={{
            display: "inline-block",
            width: 7,
            height: 70,
            marginRight: 18,
            verticalAlign: "middle",
            backgroundColor: theme.colors.space,
            opacity: blink || t > 43.4 ? open : 0,
          }}
        />
        <span style={{ fontWeight: 500, opacity: 0.62 * ask }}>
          ตอบไว้ในคอมเมนต์
        </span>
      </div>
      <div
        style={{
          position: "absolute",
          left: 84,
          right: 84,
          bottom: 430,
          fontSize: 40,
          fontWeight: 500,
          lineHeight: 1.45,
          textAlign: "center",
          color: theme.colors.text,
          opacity: ramp(t, 42.6, 42.85),
        }}
      >
        โมเดล 3D และภาพโลก: NASA
        <br />
        <span style={{ color: theme.colors.dim }}>
          NASA ไม่ได้จัดทำหรือรับรองคลิปนี้
        </span>
      </div>
    </AbsoluteFill>
  );
};
