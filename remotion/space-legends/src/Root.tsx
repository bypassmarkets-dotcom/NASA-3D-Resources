import { Composition } from "remotion";
import { Clips } from "./Clips";
import { SpaceLegends } from "./SpaceLegends";
import { Voyager } from "./Voyager";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="SpaceLegends"
      component={SpaceLegends}
      durationInFrames={900}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Voyager"
      component={Voyager}
      durationInFrames={1335}
      fps={30}
      width={1080}
      height={1920}
    />
    <Clips />
  </>
);
