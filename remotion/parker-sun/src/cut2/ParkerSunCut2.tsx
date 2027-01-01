import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import { Finish } from "../components/Overlay";
import { theme } from "../theme";
import { Gap, Melt, Pass } from "./Arrive";
import { Question } from "./Question";
import { Around } from "./Shadow";

// Seconds. The same numbers drive scripts/make-audio-cut2.mjs.
const scenes = [
  { name: "Does not melt", from: 0, to: 3, Scene: Melt },
  { name: "The gap", from: 3, to: 7, Scene: Gap },
  { name: "Passing", from: 7, to: 10, Scene: Pass },
  { name: "Around the shield", from: 10, to: 17.5, Scene: Around },
  { name: "Thirty passes, one question", from: 17.5, to: 26, Scene: Question },
];
export const CUT2_SECONDS = 26;

/** Second edit of the same story: fewer captions, and type that answers to the picture. */
export const ParkerSunCut2: React.FC = () => {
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
        </Sequence>
      ))}
      <Finish />
      <Audio src={staticFile("audio/score-cut2.wav")} />
    </AbsoluteFill>
  );
};
