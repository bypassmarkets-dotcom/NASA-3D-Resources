import { Composition, Still } from "remotion";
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
    <Still id="ModelSheet" component={ModelSheet} width={1080} height={1920} />
  </>
);
