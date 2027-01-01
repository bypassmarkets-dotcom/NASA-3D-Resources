import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import { CutFlash, Finish } from "./components/Overlay";
import { Distance, Hook, Speed } from "./scenes/Approach";
import { Behind, Ending, Front, Passes } from "./scenes/Shield";
import { theme } from "./theme";

// Seconds. Cuts sit on the beats of the 120 BPM score in scripts/make-audio.mjs.
const scenes = [
  { name: "Hook", from: 0, to: 3, Scene: Hook },
  { name: "Distance", from: 3, to: 8, Scene: Distance },
  { name: "Speed", from: 8, to: 13, Scene: Speed },
  { name: "Shield, front", from: 13, to: 17.5, Scene: Front },
  { name: "Shield, behind", from: 17.5, to: 22, Scene: Behind },
  { name: "Passes", from: 22, to: 26.5, Scene: Passes },
  { name: "Ending", from: 26.5, to: 30, Scene: Ending },
];

export const ParkerSun: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{ backgroundColor: theme.colors.space, fontFamily: theme.font }}
    >
      {scenes.map(({ name, from, to, Scene }) => (
        <Sequence
          key={name}
          name={name}
          from={from * fps}
          durationInFrames={(to - from) * fps}
        >
          <Scene />
          {from > 0 ? <CutFlash /> : null}
        </Sequence>
      ))}
      <Finish />
      <Audio src={staticFile("audio/score.wav")} />
    </AbsoluteFill>
  );
};
