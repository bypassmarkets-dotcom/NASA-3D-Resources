import { AbsoluteFill } from "remotion";
import { Model } from "./components/Model";
import { Camera, Stage } from "./components/Stage";
import { theme } from "./theme";

/** Six sides of the model, for checking materials, logos and which way it faces. */
export const ModelSheet: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: theme.colors.space }}>
    <Stage environment={0.5}>
      <Camera position={[0, 0, 30]} target={[0, 0, 0]} fov={32} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <group
          key={i}
          position={[i % 2 ? 2.3 : -2.3, 5.4 - Math.floor(i / 2) * 5.4, 0]}
          rotation={
            i < 4 ? [0.25, (i * Math.PI) / 2, 0] : [i === 4 ? 1.4 : -1.4, 0, 0]
          }
        >
          <Model name="parker" size={6} />
        </group>
      ))}
    </Stage>
  </AbsoluteFill>
);
