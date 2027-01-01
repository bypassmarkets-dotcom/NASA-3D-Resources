import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Probe, Wind } from "../components/Probe";
import { Stars } from "../components/Space";
import { Camera, Stage } from "../components/Stage";
import { Sun } from "../components/Sun";
import { theme } from "../theme";
import { COLD, move, project, Words, type View } from "./kit";

/** 10–17.5 s. One take around the rim: lit face, 11 cm of shield, shadow. */
export const Around: React.FC = () => {
  const frame = useCurrentFrame();
  const toEdge = move(frame, [52, 92], [0, 1]);
  const toBack = move(frame, [142, 178], [0, 1]);
  const angle =
    ((24 + // degrees away from the sun, seen from the probe
      move(frame, [0, 60], [0, 9], theme.ease.drift) +
      toEdge * 55 +
      move(frame, [88, 146], [0, 5], (t) => t) +
      toBack * 84 +
      move(frame, [174, 225], [0, 4], theme.ease.drift)) *
      Math.PI) /
    180;
  const away = 9.3 + toEdge * 2.8 - toBack * 2.6;
  const side = toEdge * (1 - toBack);
  const view: View = {
    position: [
      Math.sin(angle) * away,
      1.1 - side * 0.5,
      Math.cos(angle) * away + side * 1.03,
    ],
    target: [0, 0.75 - side * 0.35, side * 1.03],
    fov: 36,
  };
  const wall = project([0, 0, 1.47], view);
  const rim = project([0, 1.5, 1.47], view);
  const heat = Math.max(0, 1 - toEdge);
  const hotSize = 190 - toEdge * 74;
  const coldIn = move(frame, [98, 108], [0, 1], theme.ease.out);
  const coldSize = 150 + toBack * 40;
  const backdrop = `linear-gradient(90deg, #5A2209 0%, #35140A ${(wall.x / 10.8) * (0.6 + 0.4 * side)}%, ${theme.colors.space} ${100 - side * (96 - wall.x / 10.8)}%)`;
  return (
    <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
      <AbsoluteFill
        style={{
          opacity: 1 - toBack,
          background: backdrop,
        }}
      />
      <Stage
        environment={0.1}
        keyLight={[1.5, 1.5, 9]}
        keyColor="#FF9A45"
        keyIntensity={0.9 + side * 2 + toBack * 3}
        rimLight={[5, 4, -8]}
        rimColor={COLD}
        rimIntensity={2.4}
      >
        <Camera {...view} />
        <group rotation={[0, Math.PI, 0]}>
          <Stars count={220} seed="shadow" />
        </group>
        <Sun radius={4.5} time={17 + frame / 30} position={[0, -1.5, 23]} />
        {/* The wind stops at the shield: nothing streams through the shadow */}
        <group rotation={[0, Math.PI / 2, 0]} position={[0, 0, 5.4]}>
          <Wind
            time={frame / 30}
            speed={12}
            count={130}
            length={0.7}
            spread={6}
            reach={7.2}
            opacity={0.5 * (1 - toBack)}
            color="#FF9A4A"
          />
        </group>
        <Probe
          sun={[0, 0, 1]}
          scale={1.02}
          roll={0.1}
          heat={{ time: frame / 30, power: 0.45 + heat * 0.25 }}
        />
      </Stage>
      <AbsoluteFill
        style={{
          opacity: 1 - side,
          background: `linear-gradient(${theme.colors.space} 0%, rgba(4,6,11,0.85) 26%, transparent 38%)`,
        }}
      />

      {/* Same backdrop again over the top third, so no streak runs behind the words */}
      <AbsoluteFill
        style={{
          opacity: side,
          background: `${backdrop}, ${theme.colors.space}`,
          maskImage: "linear-gradient(black 31%, transparent 37%)",
        }}
      />
      <div style={{ opacity: 1 - move(frame, [142, 152], [0, 1]) }}>
        <Words y={236} size={62} opacity={1 - move(frame, [50, 60], [0, 1])}>
          หน้าโล่ ทนร้อนได้ราว
        </Words>
        <Words
          x={84 - toEdge * 40}
          y={310 + toEdge * 130}
          size={hotSize}
          color={theme.colors.hero}
        >
          1,370
          {side > 0.5 ? "°" : <span style={{ fontSize: "0.5em" }}> °C</span>}
        </Words>
      </div>

      <div style={{ opacity: coldIn }}>
        <Words
          x={(wall.x + 60) * (1 - toBack) + 84 * toBack}
          y={440 - toBack * 130}
          size={coldSize}
          color={COLD}
        >
          29
          {toBack > 0.5 ? <span style={{ fontSize: "0.5em" }}> °C</span> : "°"}
        </Words>
      </div>
      <Words
        y={236}
        size={62}
        opacity={move(frame, [166, 176], [0, 1], theme.ease.out)}
      >
        หลังโล่ พอ ๆ กับห้องที่คุณนั่งอยู่
      </Words>

      {/* 11 cm: pinned to the rim while the camera sees the shield side-on */}
      <div
        style={{
          opacity:
            move(frame, [92, 99], [0, 1], theme.ease.out) *
            (1 - move(frame, [138, 145], [0, 1])),
        }}
      >
        <div
          style={{
            position: "absolute",
            left: rim.x - 2,
            top: 440,
            width: 4,
            height: Math.max(0, rim.y - 456),
            backgroundColor: theme.colors.text,
          }}
        />
        <Words y={236} size={82}>
          กั้นด้วยโล่หนาแค่ 11 ซม.
        </Words>
      </div>
    </AbsoluteFill>
  );
};
