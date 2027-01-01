import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Stars } from "../../components/Space";
import { Camera, Stage } from "../../components/Stage";
import { theme } from "../../theme";
import { Figure, mix, Overlay, Probe, ramp, Spark } from "./shared";

/** Length of the ruler in pixels at full zoom; one mark per 1,000 million km. */
const LENGTH = 5200;
const MARKS = 26;

/** 11.7–20.8 s. Ride the ruler from Earth to the probe, then let light run it. */
export const Distance: React.FC = () => {
  const { fps } = useVideoConfig();
  const t = 11.7 + useCurrentFrame() / fps;
  const ride = ramp(t, 11.9, 17.9, Easing.bezier(0.45, 0, 0.55, 1));
  const wide = ramp(t, 17.75, 18.45, theme.ease.inOut);
  const zoom = mix(1, 470 / LENGTH, wide);
  const anchor = mix(
    mix(1000, 780, ramp(t, 15.5, 17.9, theme.ease.inOut)),
    680,
    wide,
  );
  const y = (distance: number) => anchor - (distance - ride) * LENGTH * zoom;
  const light = ramp(t, 18.45, 20.55);
  // Light ends in the dish, which sits above the point the probe turns around
  const lightY = (p: number) => mix(y(0), y(1) - 95, p);
  const earth = mix(620, 190, wide);
  return (
    <AbsoluteFill>
      <Stage environment={0.4} keyLight={[-5, 3, 6]} keyIntensity={4.4}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="distance" count={520} drift={ride * 26 - wide * 3} />
        <Probe
          x={540}
          y={y(1)}
          size={5 - wide * 0.8}
          rotation={[1.0, 0.5 + t * 0.06, 0]}
        />
      </Stage>
      <Overlay>
        <line
          x1={540}
          x2={540}
          y1={Math.min(2000, y(0) - earth * 0.36)}
          y2={Math.max(-80, y(1) + 60)}
          stroke={theme.colors.dim}
          strokeOpacity={0.6}
          strokeWidth={4}
        />
        {new Array(MARKS - 1).fill(0).map((_, i) => {
          const n = i + 1;
          const major = n % 5 === 0;
          const at = y(n / MARKS);
          if (at < -60 || at > 1980 || wide > 0.9) return null;
          return (
            <g key={n} opacity={1 - wide / 0.9}>
              <line
                x1={major ? 490 : 515}
                x2={major ? 590 : 565}
                y1={at}
                y2={at}
                stroke={major ? theme.colors.text : theme.colors.dim}
                strokeWidth={4}
              />
              {/* Numbers stay out of the captions */}
              {major && (at < 1240 || at > 1540) ? (
                <text
                  x={626}
                  y={at + 17}
                  fontSize={50}
                  fontWeight={500}
                  fontFamily={theme.font}
                  fill={theme.colors.text}
                >
                  {(n * 1000).toLocaleString("en-US")}
                </text>
              ) : null}
            </g>
          );
        })}
        {light > 0
          ? [0.24, 0.18, 0.12, 0.06, 0].map((lag, i) => (
              <Spark
                key={lag}
                x={540}
                y={lightY(Math.max(0, light - lag))}
                r={14 + i * 11}
              />
            ))
          : null}
      </Overlay>
      <Img
        src={staticFile("images/earth.jpg")}
        style={{
          position: "absolute",
          width: earth,
          left: 540 - earth / 2,
          top: y(0) - earth * 0.53,
          mixBlendMode: "screen",
        }}
      />
      {/* Keeps the ruler and the arriving probe out of the figure */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(${theme.colors.space} 440px, transparent 580px)`,
          opacity: ramp(t, 12, 12.3) * (1 - ramp(t, 18, 18.2)),
        }}
      />
      {t < 18.2 ? (
        <Figure
          // The running figure is not a light-day until the ride is over
          label={ride < 0.97 ? "ห่างจากโลก" : "1 วันแสง เกือบ"}
          unit="ล้าน กม."
          size={190}
          opacity={ramp(t, 12, 12.2) * (1 - ramp(t, 18, 18.2))}
        >
          {(Math.round(ride * 2600) * 10).toLocaleString("en-US")}
        </Figure>
      ) : (
        <Figure
          label="แสงออกจากโลกมาแล้ว"
          unit="ชั่วโมง"
          opacity={ramp(t, 18.25, 18.45)}
        >
          {Math.round(light * 24)}
        </Figure>
      )}
    </AbsoluteFill>
  );
};
