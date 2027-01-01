import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import { CutFlash, Finish } from "./components/Overlay";
import { Hook, SaturnV } from "./scenes/Launch";
import { Ending, Perseverance } from "./scenes/Mars";
import { Hubble, LunarModule, Shuttle } from "./scenes/Orbit";
import { theme } from "./theme";

// Seconds. Cuts sit on the beats of the 120 BPM score in scripts/make-audio.mjs.
const scenes = [
  { name: "Hook", from: 0, to: 3, Scene: Hook },
  { name: "Saturn V", from: 3, to: 8, Scene: SaturnV },
  { name: "Lunar Module", from: 8, to: 13, Scene: LunarModule },
  { name: "Space Shuttle", from: 13, to: 17.5, Scene: Shuttle },
  { name: "Hubble", from: 17.5, to: 22, Scene: Hubble },
  { name: "Perseverance", from: 22, to: 26.5, Scene: Perseverance },
  { name: "Ending", from: 26.5, to: 30, Scene: Ending },
];

export const SpaceLegends: React.FC = () => {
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
