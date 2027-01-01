import { Composition, Still } from "remotion";
import { CUT2_SECONDS, ParkerSunCut2 } from "./cut2/ParkerSunCut2";
import { ModelSheet } from "./ModelSheet";
import { ParkerSun } from "./ParkerSun";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="ParkerSun"
      component={ParkerSun}
      durationInFrames={900}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="ParkerSunCut2"
      component={ParkerSunCut2}
      durationInFrames={CUT2_SECONDS * 30}
      fps={30}
      width={1080}
      height={1920}
    />
    <Still id="ModelSheet" component={ModelSheet} width={1080} height={1920} />
  </>
);
