import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React, { useLayoutEffect, useMemo } from "react";
import { useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { theme } from "../theme";

export type Vec3 = [number, number, number];

const Environment: React.FC<{ intensity: number }> = ({ intensity }) => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = intensity;
    return () => {
      scene.environment = null;
      target.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, intensity]);
  return null;
};

// The camera is a pure function of the frame, so renders are deterministic
export const Camera: React.FC<{
  position: Vec3;
  target: Vec3;
  fov?: number;
  roll?: number;
}> = ({ position, target, fov = 30, roll = 0 }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...position);
    camera.up.set(0, 1, 0);
    camera.lookAt(...target);
    camera.rotateZ(roll);
    camera.fov = fov;
    camera.near = 0.05;
    camera.far = 400;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  });
  return null;
};

export const Stage: React.FC<{
  children: React.ReactNode;
  environment?: number;
  keyLight?: Vec3;
  keyColor?: string;
  keyIntensity?: number;
  rimLight?: Vec3;
  rimColor?: string;
  rimIntensity?: number;
  shadows?: boolean;
}> = ({
  children,
  environment = 0.25,
  keyLight = [6, 7, 8],
  keyColor = "#FFF3E0",
  keyIntensity = 3,
  rimLight = [-7, 3, -6],
  rimColor = theme.colors.rim,
  rimIntensity = 4,
  shadows = false,
}) => {
  const { width, height } = useVideoConfig();
  const gl = useMemo(
    () => ({
      antialias: true,
      alpha: true,
      toneMapping: THREE.ACESFilmicToneMapping,
    }),
    [],
  );
  return (
    <ThreeCanvas width={width} height={height} gl={gl} shadows={shadows}>
      <Environment intensity={environment} />
      <directionalLight
        position={keyLight}
        color={keyColor}
        intensity={keyIntensity}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />
      <directionalLight
        position={rimLight}
        color={rimColor}
        intensity={rimIntensity}
      />
      {children}
    </ThreeCanvas>
  );
};
