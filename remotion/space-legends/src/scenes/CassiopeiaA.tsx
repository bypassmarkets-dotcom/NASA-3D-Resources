import React, { useCallback, useMemo } from "react";
import { AbsoluteFill, Easing, Img, random } from "remotion";
import * as THREE from "three";
import { Dots, type Dot } from "../components/Dots";
import { at, EndCard, Tag, useClipTime, type Scene } from "../components/Film";
import { Model } from "../components/Model";
import { personPoints } from "../components/Person";
import { Stars } from "../components/Space";
import { Camera, Stage, type Vec3 } from "../components/Stage";
import { theme } from "../theme";
import { Figure, mix, Overlay, ramp, Spark } from "./voyager/shared";

const IRON = "#FF7A3D";
const OXYGEN = "#4FA8FF";
const CALCIUM = "#F6F2EA";

/**
 * The remnant. The file marks iron in green (chandra.si.edu/photo/2009/casa2).
 * `iron` fades the rest away, `built` turns measured points into the solid model.
 */
const Remnant: React.FC<{
  size: number;
  rotation: Vec3;
  position: Vec3;
  iron?: number;
  built?: number;
}> = ({ size, rotation, position, iron = 0, built = 1 }) => {
  const uniforms = useMemo(
    () => ({
      iron: { value: 0 },
      built: { value: 1 },
      hot: { value: new THREE.Color(IRON) },
    }),
    [],
  );
  uniforms.iron.value = iron;
  uniforms.built.value = built;
  const prepare = useCallback(
    (object: THREE.Object3D) => {
      const found: THREE.Mesh[] = [];
      object.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) found.push(o as THREE.Mesh);
      });
      for (const mesh of found) {
        const source = mesh.material as THREE.MeshStandardMaterial;
        const box = new THREE.Box3().setFromObject(mesh);
        const low = box.min.y;
        const span = box.max.y - box.min.y;
        const material = new THREE.MeshStandardMaterial({
          map: source.map,
          roughness: 0.62,
          side: THREE.DoubleSide,
          transparent: true,
        });
        const place = (shader: { vertexShader: string }) => {
          shader.vertexShader =
            `varying float rise;\n${shader.vertexShader}`.replace(
              "#include <begin_vertex>",
              `#include <begin_vertex>
             rise = ((mat4(${new THREE.Matrix4()
               .copy(mesh.matrixWorld)
               .elements.map((n) => n.toFixed(8))
               .join(
                 ",",
               )}) * vec4(position, 1.0)).y - (${low.toFixed(5)})) / ${span.toFixed(5)};`,
            );
        };
        material.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, uniforms);
          place(shader);
          shader.fragmentShader =
            `uniform float iron; uniform float built; uniform vec3 hot; varying float rise; float isIron;\n${shader.fragmentShader}`
              .replace(
                "#include <map_fragment>",
                `if (rise > built * 1.02) discard;
                 vec3 key = texture2D(map, vMapUv).rgb;
                 isIron = step(0.35, key.g - key.b) * step(0.1, key.g - key.r);
                 float red = step(0.3, key.r - key.g);
                 float violet = step(0.15, key.b - key.g);
                 vec3 c = mix(vec3(0.42, 0.52, 0.72), vec3(0.55, 0.13, 0.2), red);
                 c = mix(c, vec3(0.3, 0.3, 0.85), violet * (1.0 - red));
                 c = mix(c, hot * hot, isIron);
                 diffuseColor.rgb = c;
                 diffuseColor.a = mix(1.0, mix(0.045, 1.0, isIron), iron);
                 if (diffuseColor.a < 0.02) discard;`,
              )
              .replace(
                "#include <emissivemap_fragment>",
                `totalEmissiveRadiance += diffuseColor.rgb * (0.16 + isIron * (0.2 + iron * 0.75));
                 totalEmissiveRadiance += vec3(1.0, 0.72, 0.35) * smoothstep(0.03, 0.0, built * 1.02 - rise) * step(built, 0.999);`,
              );
        };
        mesh.material = material;
        const points = new THREE.Points(
          mesh.geometry,
          new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false }),
        );
        points.material.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, uniforms);
          place(shader);
          shader.fragmentShader =
            `uniform float built; varying float rise;\n${shader.fragmentShader}`.replace(
              "#include <color_fragment>",
              "if (rise < built * 1.02) discard; diffuseColor.rgb = vec3(0.45, 0.72, 1.0);",
            );
        };
        points.name = "cloud";
        points.frustumCulled = false;
        mesh.add(points);
      }
    },
    [uniforms],
  );
  const pose = (object: THREE.Object3D) =>
    object.traverse((o) => {
      if (o.name === "cloud") o.visible = built < 1;
    });
  return (
    <group position={position} rotation={rotation}>
      <Model name="cassiopeia-a" size={size} prepare={prepare} pose={pose} />
    </group>
  );
};

const glow = {
  environment: 0.16,
  keyLight: [5, 7, 6] as Vec3,
  keyColor: "#FFE2C4",
  keyIntensity: 2.6,
  rimIntensity: 5,
};

/** One red blood cell: a disc, dished on both sides. */
const cellGeometry = () => {
  const profile: THREE.Vector2[] = [];
  const thick = (r: number) =>
    Math.sqrt(Math.max(0, 1 - r * r)) * (0.11 + 0.62 * r ** 2 - 0.36 * r ** 4);
  for (let i = 0; i <= 40; i++)
    profile.push(new THREE.Vector2(i / 40, -thick(i / 40)));
  for (let i = 39; i >= 0; i--)
    profile.push(new THREE.Vector2(i / 40, thick(i / 40)));
  return new THREE.LatheGeometry(profile, 72);
};

/** 0–2.95 s. Into one red blood cell; its iron flies out and turns into the remnant. */
const Hook: Scene = ({ start }) => {
  const t = useClipTime(start);
  const geometry = useMemo(cellGeometry, []);
  const dive = ramp(t, 0, 1.75, Easing.bezier(0.5, 0, 0.8, 0.6));
  const burst = ramp(t, 1.5, 2.6, theme.ease.out);
  const fade = ramp(t, 1.45, 1.8);
  const specks: Dot[] = new Array(240).fill(0).map((_, i) => {
    const r = (k: string) => random(`iron-${k}-${i}`);
    const a = r("a") * 6.283;
    const inner = Math.sqrt(r("d")) * mix(190, 420, dive);
    const d = inner + burst * (200 + r("v") * 1100);
    return {
      x: 540 + Math.cos(a + burst * 0.5) * d,
      y: 860 + Math.sin(a + burst * 0.5) * d * mix(0.72, 1, burst),
      r: (2.2 + r("s") * 4) * (1 + dive * 1.3) * (1 - burst * 0.9),
      color: new THREE.Color(IRON).lerp(
        new THREE.Color("#FFE0B0"),
        r("c") * 0.8,
      ),
    };
  });
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(circle at 50% 45%, #5A0E14, #140306 75%)",
          opacity: 1 - fade,
        }}
      />
      <Stage
        environment={0.3}
        keyLight={[-4, 6, 7]}
        keyColor="#FFD9CC"
        keyIntensity={3.2}
        rimColor="#FF6A5A"
      >
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        {fade === 1 ? <Stars seed="cas" count={500} drift={t * 0.4} /> : null}
        {fade < 1
          ? new Array(26).fill(0).map((_, i) => {
              const r = (k: string) => random(`cell-${k}-${i}`);
              const main = i === 0;
              const out = 1 + dive * 1.5;
              const p: Vec3 = main
                ? at(540, 860, dive * 2.5)
                : [
                    (r("x") - 0.5) * 6.4 * out,
                    (r("y") - 0.5) * 10 * out + t * 0.25,
                    -1.2 - r("z") * 5 + dive * 3,
                  ];
              const s = main ? 1.02 + dive * 0.5 : 0.62 + r("s") * 0.3;
              return (
                <mesh
                  key={i}
                  geometry={geometry}
                  position={p}
                  scale={s}
                  rotation={
                    main
                      ? [0.95 + dive * 0.4, 0, 0.15 - t * 0.1]
                      : [r("a") * 3 + t * 0.4, r("b") * 3, r("c") * 3 + t * 0.3]
                  }
                >
                  <meshStandardMaterial
                    color="#C3222B"
                    roughness={0.42}
                    transparent
                    opacity={1 - fade}
                  />
                </mesh>
              );
            })
          : null}
        {burst < 1 ? <Dots dots={specks} z={4} /> : null}
        {t > 1.6 ? (
          <Remnant
            size={mix(0.6, 4.1, ramp(t, 1.6, 2.6, theme.ease.out))}
            position={at(540, 860, 0)}
            rotation={[0.2, 0.5 + t * 0.25, 0]}
            iron={1 - ramp(t, 2.3, 2.95)}
          />
        ) : null}
      </Stage>
      <Figure size={210} opacity={1 - ramp(t, 1.5, 1.7)}>
        มาจากไหน?
      </Figure>
    </AbsoluteFill>
  );
};

/** 2.95–9 s. The remnant on its own, and how old its light is. */
const Name: Scene = ({ start }) => {
  const t = useClipTime(start);
  const back = ramp(t, 6.3, 8.6, theme.ease.inOut);
  const size =
    mix(4.1, 4.9, ramp(t, 2.95, 6.3, theme.ease.drift)) * mix(1, 0.72, back);
  return (
    <AbsoluteFill>
      <Stage {...glow}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="cas" count={500} drift={t * 0.4} />
        <Remnant
          size={size}
          position={at(540, 870)}
          rotation={[0.2 + back * 0.2, 0.5 + t * 0.25, 0]}
        />
      </Stage>
      <Figure
        label="แสงที่เห็นวันนี้ ออกเดินทางเมื่อราว"
        unit="ปีก่อน"
        size={200}
        opacity={ramp(t, 6.4, 6.7)}
      >
        {(
          Math.round(ramp(t, 6.5, 8.4, theme.ease.out) * 110) * 100
        ).toLocaleString("en-US")}
      </Figure>
    </AbsoluteFill>
  );
};

/** 9–11.15 s. A cloud of measured points fills up into the solid model. */
const Data: Scene = ({ start }) => {
  const t = useClipTime(start);
  const sources = ["รังสีเอกซ์", "อินฟราเรด", "แสงที่ตามองเห็น"];
  return (
    <AbsoluteFill>
      <Stage {...glow}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="cas" count={500} drift={t * 0.4} />
        <Remnant
          size={4.1}
          position={at(540, 870)}
          rotation={[0.4, 0.5 + t * 0.25, 0]}
          built={ramp(t, 9.5, 10.9, theme.ease.inOut)}
        />
      </Stage>
      {sources.map((name, i) => (
        <Tag
          key={name}
          x={84}
          y={270 + i * 76}
          align="left"
          size={54}
          opacity={ramp(t, 9.1 + i * 0.35, 9.3 + i * 0.35)}
        >
          {name}
        </Tag>
      ))}
    </AbsoluteFill>
  );
};

/** 11.15–12.8 s. Everything but the iron fades. */
const Iron: Scene = ({ start }) => {
  const t = useClipTime(start);
  return (
    <AbsoluteFill>
      <Stage {...glow}>
        <Camera
          position={[0, 0, 12 - ramp(t, 11.15, 12.8) * 0.8]}
          target={[0, 0, 0]}
          fov={32}
        />
        <Stars seed="cas" count={500} drift={t * 0.4} />
        <Remnant
          size={4.1}
          position={at(540, 870)}
          rotation={[0.4, 0.5 + t * 0.25, 0]}
          iron={ramp(t, 11.2, 11.8, theme.ease.inOut)}
        />
      </Stage>
      <Figure size={190} color={IRON} opacity={ramp(t, 11.3, 11.5)}>
        เหล็ก
      </Figure>
    </AbsoluteFill>
  );
};

/** A picture in which every pixel has its own shade, so that each can be one Earth. */
const pixels = (side: number, color: string, count: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = Math.ceil(count / side);
  const c = canvas.getContext("2d")!;
  const image = c.createImageData(canvas.width, canvas.height);
  const base = new THREE.Color(color).convertLinearToSRGB();
  let seed = 5;
  for (let i = 0; i < count; i++) {
    seed = (seed * 16807) % 2147483647;
    const k = 0.62 + (seed / 2147483647) * 0.5;
    image.data.set(
      [base.r * 255 * k, base.g * 255 * k, base.b * 255 * k, 255],
      i * 4,
    );
  }
  c.putImageData(image, 0, 0);
  return canvas.toDataURL("image/png");
};

/** 12.8–17.85 s. One pixel stands for one Earth: 70,000 of iron, a million of oxygen. */
const Masses: Scene = ({ start }) => {
  const t = useClipTime(start);
  const iron = useMemo(() => pixels(265, IRON, 70000), []);
  const oxygen = useMemo(() => pixels(1000, OXYGEN, 1000000), []);
  const a = ramp(t, 12.9, 14.3, theme.ease.inOut);
  const aside = ramp(t, 14.75, 15.3, theme.ease.inOut);
  const b = ramp(t, 15.3, 17.2, Easing.bezier(0.5, 0, 0.6, 1));
  const box = (width: number, height: number): React.CSSProperties => ({
    position: "absolute",
    width,
    height,
    maxWidth: "none",
    imageRendering: "pixelated",
  });
  return (
    <AbsoluteFill>
      <Img
        src={oxygen}
        style={{
          ...box(1000, 1000),
          left: 40,
          top: 560,
          clipPath: `inset(${(1 - b) * 100}% 0 0 0)`,
        }}
      />
      <Img
        src={iron}
        style={{
          ...box(265, 265),
          left: Math.round(mix(408, 775, aside)),
          top: Math.round(mix(720, 250, aside)),
          clipPath: `inset(${(1 - a) * 100}% 0 0 0)`,
        }}
      />
      {/* One Earth, so small that it needs pointing out */}
      <Tag x={540} y={1060} size={46} opacity={ramp(t, 13, 13.2) * (1 - aside)}>
        1 พิกเซล = โลก 1 ใบ
      </Tag>
      {aside < 0.5 ? (
        <Figure
          label="เหล็ก"
          unit="ใบ"
          size={200}
          color={IRON}
          opacity={1 - aside * 2}
        >
          {(Math.round(a * 700) * 100).toLocaleString("en-US")}
        </Figure>
      ) : (
        <Figure
          label="ออกซิเจน"
          size={148}
          color={OXYGEN}
          opacity={aside * 2 - 1}
        >
          {(Math.round(b * 1000) * 1000).toLocaleString("en-US")}
        </Figure>
      )}
      <Tag
        x={996}
        y={535}
        align="right"
        size={36}
        opacity={ramp(t, 15.3, 15.5)}
        color={IRON}
      >
        เหล็ก
      </Tag>
    </AbsoluteFill>
  );
};

const BODY = personPoints(13);
const FEET = 1270;
// Simplified vessels, in the coordinates of components/Person
const VESSELS = [
  [
    [14, 265],
    [0, 200],
    [0, 110],
    [0, 40],
  ],
  [
    [14, 265],
    [-60, 215],
    [-100, 250],
    [-124, 345],
    [-140, 470],
  ],
  [
    [14, 265],
    [60, 215],
    [100, 250],
    [124, 345],
    [140, 470],
  ],
  [
    [14, 265],
    [0, 420],
    [-36, 460],
    [-44, 620],
    [-50, 780],
  ],
  [
    [14, 265],
    [0, 420],
    [36, 460],
    [44, 620],
    [50, 780],
  ],
].map(
  (line) =>
    new THREE.CatmullRomCurve3(
      line.map(([x, y]) => new THREE.Vector3(x, y, 0)),
    ),
);
const bones = (() => {
  const d: string[] = [
    "M -34 40 a 34 38 0 1 1 68 0 q 0 34 -18 50 l -32 0 q -18 -16 -18 -50",
    "M 0 118 L 0 424",
    "M -84 206 Q 0 190 84 206",
    "M -46 424 Q 0 470 46 424 Q 0 396 -46 424",
  ];
  for (let i = 0; i < 6; i++) {
    const y = 226 + i * 22;
    const w = 50 - Math.abs(i - 2) * 4;
    d.push(`M 0 ${y} q ${-w} 4 ${-w + 6} 26 M 0 ${y} q ${w} 4 ${w - 6} 26`);
  }
  for (const s of [-1, 1]) {
    d.push(
      `M ${s * 88} 212 L ${s * 122} 342 M ${s * 125} 352 L ${s * 139} 466`,
    );
    d.push(`M ${s * 36} 440 L ${s * 44} 614 M ${s * 45} 628 L ${s * 50} 780`);
  }
  return d;
})();

/** 17.85–26.85 s. The debris gathers into a person: iron, calcium, then oxygen. */
const Body: Scene = ({ start }) => {
  const t = useClipTime(start);
  const gather = (i: number) =>
    ramp(
      t,
      17.85 + random(`g${i}`) * 0.5,
      19.3 + random(`g${i}`) * 0.5,
      theme.ease.inOut,
    );
  const blood = ramp(t, 19.9, 20.3) * (1 - ramp(t, 21.8, 22));
  const calcium =
    ramp(t, 21.9, 23, theme.ease.inOut) * (1 - ramp(t, 23.7, 23.95) * 0.75);
  const oxygen = ramp(t, 23.9, 25.5, theme.ease.inOut);
  const dim = new THREE.Color("#3D4A66");
  const grey = new THREE.Color("#8C9AB8");
  const dots: Dot[] = BODY.map((p, i) => {
    const r = (k: string) => random(`body-${k}-${i}`);
    const g = gather(i);
    const a = r("a") * 6.283 + (1 - g) * 1.2;
    const d = 120 + r("d") * 560;
    const on = r("o") < 0.65 * oxygen;
    return {
      x: mix(540 + Math.cos(a) * d, 540 + p.x, g) + Math.sin(t * 2 + i) * 1.2,
      y:
        mix(860 + Math.sin(a) * d, FEET - 815 + p.y, g) +
        Math.cos(t * 1.7 + i) * 1.2,
      r: on ? 5.6 : 4.2,
      color: on
        ? new THREE.Color(OXYGEN)
        : grey.clone().lerp(dim, Math.max(blood, calcium, oxygen)),
    };
  });
  const stream: Dot[] = new Array(170).fill(0).map((_, i) => {
    const k = (random(`s${i}`) + t * 0.42) % 1;
    const p = VESSELS[i % VESSELS.length].getPointAt(k);
    return {
      x: 540 + p.x + (random(`w${i}`) - 0.5) * 11,
      y: FEET - 815 + p.y + (random(`v${i}`) - 0.5) * 11,
      r: (4 + random(`r${i}`) * 3.5) * blood,
      color: new THREE.Color(IRON),
    };
  });
  const beat = Math.max(0, Math.sin((t - 19.9) * 7.5)) ** 6 * blood;
  const title = t < 21.85 ? "เหล็ก" : t < 23.75 ? "แคลเซียม" : null;
  return (
    <AbsoluteFill>
      <Stage environment={0.1}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="body" count={420} drift={t * 0.3} />
        <Dots dots={dots} />
        {blood > 0 ? <Dots dots={stream} z={0.1} /> : null}
      </Stage>
      <Overlay>
        {blood > 0 ? <Spark x={554} y={FEET - 550} r={34 + beat * 40} /> : null}
        <g
          transform={`translate(540 ${FEET - 815})`}
          fill="none"
          stroke={CALCIUM}
          strokeWidth={10}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={
            calcium > 0 ? mix(0.25, 1, calcium) * (t > 23.95 ? 0.6 : 1) : 0
          }
        >
          {bones.map((d, i) => (
            <path
              key={d}
              d={d}
              pathLength={1}
              strokeDasharray={`${ramp(t, 21.9 + i * 0.05, 22.5 + i * 0.05)} 2`}
            />
          ))}
        </g>
      </Overlay>
      {title && t > 19.9 ? (
        <Figure size={190} color={t < 21.85 ? IRON : CALCIUM}>
          {title}
        </Figure>
      ) : null}
      {title ? null : (
        <Figure label="ออกซิเจน" unit="%" size={210} color={OXYGEN}>
          {Math.round(oxygen * 65)}
        </Figure>
      )}
    </AbsoluteFill>
  );
};

const STAR = { x: 720, y: 430 };
const GROUND = 1075;
/** 26.85–35 s. Someone looks up; the iron runs between the old star and their chest. */
const LookUp: Scene = ({ start }) => {
  const t = useClipTime(start);
  const shrink = ramp(t, 26.85, 28.4, theme.ease.inOut);
  const height = mix(815, 250, shrink);
  const feet = mix(FEET, GROUND + 6, shrink);
  const x = mix(540, 400, shrink);
  const k = height / 815;
  const chest = { x: x + 14 * k, y: feet - height + 265 * k };
  const link = ramp(t, 29, 31.9, theme.ease.inOut);
  const color = new THREE.Color("#8C9AB8");
  const dots: Dot[] = BODY.map((p, i) => ({
    x: x + p.x * k,
    y: feet - height + p.y * k,
    r: mix(4.2, 2.4, shrink),
    color: random(`body-o-${i}`) < 0.65 ? new THREE.Color(OXYGEN) : color,
  }));
  const stream: Dot[] = new Array(90).fill(0).map((_, i) => {
    const p = (random(`l${i}`) + t * 0.16) % 1;
    const bend = Math.sin(Math.PI * p) * (60 + (random(`b${i}`) - 0.5) * 50);
    const reach = p < link;
    return {
      x: mix(STAR.x, chest.x, p) + bend,
      y: mix(STAR.y, chest.y, p) + bend * 0.3,
      r: reach ? 2.5 + random(`q${i}`) * 4.5 : 0,
      color: new THREE.Color(IRON),
    };
  });
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          background: "linear-gradient(#04060B 30%, #13203A 62%, #2B3350 100%)",
          opacity: shrink,
        }}
      />
      <Stage {...glow}>
        <Camera position={[0, 0, 12]} target={[0, 0, 0]} fov={32} />
        <Stars seed="night" count={1100} drift={t * 0.06} />
        <Remnant
          size={0.62 * ramp(t, 27.4, 28.4, theme.ease.out) + 0.001}
          position={at(STAR.x, STAR.y)}
          rotation={[0.3, t * 0.3, 0]}
        />
        {link > 0 ? <Dots dots={stream} z={0.2} /> : null}
        <Dots dots={dots} z={0.3} />
      </Stage>
      <Overlay>
        <path
          d={`M 0 ${GROUND + 40} Q 380 ${GROUND - 30} 700 ${GROUND + 24} T 1080 ${GROUND + 10} L 1080 1920 L 0 1920 Z`}
          fill="#05070C"
          opacity={shrink}
        />
      </Overlay>
      <EndCard
        t={t}
        from={32.4}
        top={1130}
        question="คืนนี้จะมองฟ้าไหม?"
        credit="โมเดล 3D: NASA/CXC/MIT/T.Delaney et al."
      />
    </AbsoluteFill>
  );
};

// Seconds. Cuts sit just before the phrase they belong to in captions/cassiopeia-a.json.
export const cassiopeiaCuts = [
  { name: "Hook", from: 0, to: 2.95, Scene: Hook },
  { name: "Name", from: 2.95, to: 9, Scene: Name },
  { name: "Data", from: 9, to: 11.15, Scene: Data },
  { name: "Iron", from: 11.15, to: 12.8, Scene: Iron },
  { name: "Masses", from: 12.8, to: 17.85, Scene: Masses },
  { name: "Body", from: 17.85, to: 26.85, Scene: Body },
  { name: "LookUp", from: 26.85, to: 35, Scene: LookUp },
];
