import { useLoader } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import { staticFile } from "remotion";
import * as THREE from "three";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

let draco: DRACOLoader | null = null;
const extend = (loader: GLTFLoader) => {
  draco ??= new DRACOLoader().setDecoderPath(staticFile("draco/"));
  loader.setDRACOLoader(draco);
};

export type ModelName =
  | "saturn-v"
  | "lunar-module"
  | "space-shuttle"
  | "hubble"
  | "perseverance"
  | "voyager"
  | "cassini"
  | "ingenuity"
  | "cassiopeia-a"
  | "webb";

/** Loads a model, centres it on the origin and scales its longest side to `size`. */
export const Model: React.FC<{
  name: ModelName;
  size: number;
  /** "base" puts the lowest point at y = 0; "authored" keeps the file's own origin */
  origin?: "center" | "base" | "authored";
  /** Playback position of the embedded animation, in seconds */
  time?: number;
  castShadow?: boolean;
  /** Runs once on this copy of the model, before its first frame */
  prepare?: (object: THREE.Object3D) => void;
  /** Runs on every frame, for moving parts; must depend on the frame only */
  pose?: (object: THREE.Object3D) => void;
}> = ({
  name,
  size,
  origin = "center",
  time,
  castShadow = false,
  prepare,
  pose,
}) => {
  const gltf = useLoader(GLTFLoader, staticFile(`models/${name}.glb`), extend);

  const { root, scale, offset, mixer } = useMemo(() => {
    const object = clone(gltf.scene);
    object.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(object);
    const dims = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    if (origin === "base") center.y = box.min.y;
    if (origin === "authored") center.set(0, 0, 0);
    object.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = castShadow;
      mesh.frustumCulled = false;
      for (const m of [mesh.material].flat() as THREE.MeshStandardMaterial[]) {
        if (m.map) m.map.anisotropy = 8;
      }
    });
    prepare?.(object);
    const animation = new THREE.AnimationMixer(object);
    for (const clip of gltf.animations) {
      const action = animation.clipAction(clip);
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
    }
    return {
      root: object,
      scale: size / Math.max(dims.x, dims.y, dims.z),
      offset: center.negate(),
      mixer: animation,
    };
  }, [gltf, size, origin, castShadow, prepare]);

  useLayoutEffect(() => {
    if (time !== undefined) mixer.setTime(time);
  }, [mixer, time]);
  useLayoutEffect(() => pose?.(root));

  return (
    <group scale={scale}>
      <primitive object={root} position={offset} />
    </group>
  );
};
