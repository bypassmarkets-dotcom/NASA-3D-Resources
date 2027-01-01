import { Composition } from "remotion";
import { SpaceLegends } from "./SpaceLegends";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="SpaceLegends"
    component={SpaceLegends}
    durationInFrames={900}
    fps={30}
    width={1080}
    height={1920}
  />
);
