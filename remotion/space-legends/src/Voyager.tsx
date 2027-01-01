import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import captions from "./captions/voyager.json";
import { Finish } from "./components/Overlay";
import { ThaiCaptions } from "./components/ThaiCaptions";
import { Distance } from "./scenes/voyager/Distance";
import { Farewell } from "./scenes/voyager/Farewell";
import { Hook } from "./scenes/voyager/Hook";
import { Journey, Speed } from "./scenes/voyager/Journey";
import { Signal } from "./scenes/voyager/Signal";
import { theme } from "./theme";

// Seconds. Cuts sit just before the phrase they belong to in captions/voyager.json.
const scenes = [
  { name: "Hook", from: 0, to: 3.77, Scene: Hook },
  { name: "Journey", from: 3.77, to: 9.3, Scene: Journey },
  { name: "Speed", from: 9.3, to: 11.7, Scene: Speed },
  { name: "Distance", from: 11.7, to: 20.8, Scene: Distance },
  { name: "Signal", from: 20.8, to: 39.1, Scene: Signal },
  { name: "Farewell", from: 39.1, to: 44.5, Scene: Farewell },
];

export const Voyager: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{ backgroundColor: theme.colors.space, fontFamily: theme.font }}
    >
      {scenes.map(({ name, from, to, Scene }) => (
        <Sequence
          key={name}
          name={name}
          from={Math.round(from * fps)}
          durationInFrames={Math.round(to * fps) - Math.round(from * fps)}
        >
          <Scene />
        </Sequence>
      ))}
      <Finish />
      <ThaiCaptions captions={captions} />
      <Audio src={staticFile("audio/voyager-voice.wav")} />
      <Audio src={staticFile("audio/voyager-score.wav")} />
    </AbsoluteFill>
  );
};
