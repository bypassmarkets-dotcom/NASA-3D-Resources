import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { clamp, theme } from "../theme";

/** Rises, scales and fades in; leaves faster than it arrived. */
export const Reveal: React.FC<{
  children: React.ReactNode;
  at?: number;
  until?: number;
  style?: React.CSSProperties;
}> = ({ children, at = 0, until, style }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [at, at + 16], [0, 1], {
    ...clamp,
    easing: theme.ease.out,
  });
  const exit =
    until === undefined
      ? 0
      : interpolate(frame, [until - 8, until], [0, 1], {
          ...clamp,
          easing: theme.ease.in,
        });
  return (
    <div
      style={{
        opacity: enter * (1 - exit),
        translate: `0px ${(1 - enter) * 54 - exit * 30}px`,
        scale: String(0.94 + enter * 0.06),
        transformOrigin: "0% 100%",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export const Counter: React.FC<{
  from?: number;
  to: number;
  at: number;
  frames?: number;
}> = ({ from = 0, to, at, frames = 32 }) => {
  const frame = useCurrentFrame();
  const value = interpolate(frame, [at, at + frames], [from, to], {
    ...clamp,
    easing: theme.ease.out,
  });
  return (
    <span style={{ fontVariantNumeric: "tabular-nums" }}>
      {Math.round(value).toLocaleString("en-US")}
    </span>
  );
};

/** Quiet dark area behind the text: no star or streak may read as a Thai tone mark. */
export const TextShade: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `linear-gradient(${theme.colors.space} 0%, ${theme.colors.space} 32%, transparent 43%)`,
      opacity: 0.94,
    }}
  />
);

/** Shared caption block: small label, one big figure, one line of meaning. */
export const Caption: React.FC<{
  label: string;
  figure: React.ReactNode;
  unit?: string;
  line: string;
  until: number;
  figureSize?: number;
  figureColor?: string;
}> = ({
  label,
  figure,
  unit,
  line,
  until,
  figureSize = 236,
  figureColor = theme.colors.hero,
}) => (
  <AbsoluteFill>
    <TextShade />
    <div style={{ position: "absolute", left: 84, right: 84, top: 236 }}>
      <Reveal at={3} until={until}>
        <div
          style={{
            fontSize: 50,
            fontWeight: 500,
            color: theme.colors.text,
            lineHeight: 1.3,
          }}
        >
          {label}
        </div>
      </Reveal>
      <Reveal at={7} until={until}>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 24,
            whiteSpace: "nowrap",
            color: figureColor,
            fontWeight: 800,
            fontSize: figureSize,
            lineHeight: 1.08,
            letterSpacing: "-0.02em",
            marginLeft: -6,
          }}
        >
          {figure}
          {unit ? (
            <span style={{ fontSize: 84, letterSpacing: 0 }}>{unit}</span>
          ) : null}
        </div>
      </Reveal>
      <Reveal at={12} until={until}>
        <div
          style={{
            fontSize: 66,
            fontWeight: 500,
            color: theme.colors.text,
            lineHeight: 1.34,
            marginTop: 6,
            textShadow: "0 2px 24px rgba(0,0,0,0.55)",
          }}
        >
          {line}
        </div>
      </Reveal>
    </div>
  </AbsoluteFill>
);

/** Flash on a cut, so the beat reads visually as well as in the sound. */
export const CutFlash: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#FFE9C8",
        opacity: interpolate(frame, [0, 7], [0.5, 0], {
          ...clamp,
          easing: theme.ease.out,
        }),
      }}
    />
  );
};

export const Finish: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const shift = (axis: string) =>
    Math.round(random(`${axis}${Math.floor(frame / 2)}`) * 256);
  return (
    <>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 85% 70% at 50% 50%, transparent 55%, rgba(0,0,0,0.5) 100%)",
        }}
      />
      <Img
        src={staticFile("images/grain.png")}
        style={{
          position: "absolute",
          width: width + 256,
          height: height + 256,
          maxWidth: "none",
          left: -shift("x"),
          top: -shift("y"),
          mixBlendMode: "overlay",
          opacity: 0.16,
        }}
      />
    </>
  );
};
