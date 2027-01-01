import React from "react";
import { Composition } from "remotion";
import cassini from "./captions/cassini.json";
import webb from "./captions/webb.json";
import cassiopeia from "./captions/cassiopeia-a.json";
import ingenuity from "./captions/ingenuity.json";
import { Film } from "./components/Film";
import { cassiniCuts } from "./scenes/Cassini";
import { webbCuts } from "./scenes/Webb";
import { cassiopeiaCuts } from "./scenes/CassiopeiaA";
import { ingenuityCuts } from "./scenes/Ingenuity";

// Components rather than default props: props are serialised and would drop the scenes
const clips = [
  {
    id: "Cassini",
    cuts: cassiniCuts,
    Clip: () => <Film slug="cassini" cuts={cassiniCuts} captions={cassini} />,
  },
  {
    id: "Ingenuity",
    cuts: ingenuityCuts,
    Clip: () => (
      <Film slug="ingenuity" cuts={ingenuityCuts} captions={ingenuity} />
    ),
  },
  {
    id: "CassiopeiaA",
    cuts: cassiopeiaCuts,
    Clip: () => (
      <Film slug="cassiopeia-a" cuts={cassiopeiaCuts} captions={cassiopeia} />
    ),
  },
  {
    id: "Webb",
    cuts: webbCuts,
    Clip: () => <Film slug="webb" cuts={webbCuts} captions={webb} />,
  },
];

/** The narrated clips that share one structure: a list of cuts over one voice-over. */
export const Clips: React.FC = () => (
  <>
    {clips.map(({ id, cuts, Clip }) => (
      <Composition
        key={id}
        id={id}
        component={Clip}
        durationInFrames={cuts[cuts.length - 1].to * 30}
        fps={30}
        width={1080}
        height={1920}
      />
    ))}
  </>
);
