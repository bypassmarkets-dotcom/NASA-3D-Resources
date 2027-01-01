// Builds public/ from the NASA files in this repository.
// Agency and lab logos are painted out of the model textures; the originals are never modified.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../../..");
const pub = path.resolve(here, "../public");
fs.mkdirSync(path.join(pub, "models"), { recursive: true });
fs.mkdirSync(path.join(pub, "images"), { recursive: true });

// [left, top, width, height] in texture pixels
// Parker Solar Probe carries no logo: its two textures were opened and checked.
const LOGOS = {};

const MODELS = { "Parker Solar Probe": "parker" };

// Fill a rectangle by interpolating between the pixels just outside its left and right edges.
const paintOut = async (bytes, mime, rects) => {
  const { data, info } = await sharp(bytes)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels: c } = info;
  for (const [x0, y0, w, h] of rects) {
    if (x0 < 1 || y0 < 0 || x0 + w > width || y0 + h > height) {
      throw new Error(`Logo rectangle is outside a ${width}x${height} texture`);
    }
    const left = x0 - 1;
    const right = Math.min(x0 + w, width - 1);
    const mean = (x, k) => {
      const v = [];
      for (let y = y0; y < y0 + h; y++) v.push(data[(y * width + x) * c + k]);
      return v.sort((a, b) => a - b)[v.length >> 1];
    };
    for (let k = 0; k < c; k++) {
      const a = mean(left, k);
      const b = mean(right, k);
      for (let y = y0; y < y0 + h; y++) {
        for (let x = x0; x < x0 + w; x++) {
          data[(y * width + x) * c + k] = a + ((b - a) * (x - x0)) / w;
        }
      }
    }
  }
  const out = sharp(data, { raw: { width, height, channels: c } });
  if (mime === "image/webp") return out.webp({ quality: 95 }).toBuffer();
  if (mime === "image/png") return out.png().toBuffer();
  return out.jpeg({ quality: 95 }).toBuffer();
};

for (const [name, slug] of Object.entries(MODELS)) {
  const glb = fs.readFileSync(
    path.join(repo, "3D Models", name, `${name}.glb`),
  );
  const jsonLength = glb.readUInt32LE(12);
  const gltf = JSON.parse(glb.subarray(20, 20 + jsonLength).toString("utf8"));
  const bin = glb.subarray(28 + jsonLength);
  const views = gltf.bufferViews.map((v) =>
    bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength),
  );
  const todo = new Set(Object.keys(LOGOS[name] ?? {}));
  for (const image of gltf.images ?? []) {
    const rects = LOGOS[name]?.[image.name];
    if (!rects) continue;
    views[image.bufferView] = await paintOut(
      views[image.bufferView],
      image.mimeType,
      rects,
    );
    todo.delete(image.name);
  }
  if (todo.size)
    throw new Error(`${name}: textures not found: ${[...todo].join(", ")}`);

  let offset = 0;
  const parts = [];
  views.forEach((bytes, i) => {
    gltf.bufferViews[i].byteOffset = offset;
    gltf.bufferViews[i].byteLength = bytes.length;
    const pad = (4 - (bytes.length % 4)) % 4;
    parts.push(bytes, Buffer.alloc(pad));
    offset += bytes.length + pad;
  });
  gltf.buffers[0].byteLength = offset;
  let json = Buffer.from(JSON.stringify(gltf));
  json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
  const header = Buffer.alloc(20);
  header.write("glTF", 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + json.length + offset, 8);
  header.writeUInt32LE(json.length, 12);
  header.write("JSON", 16);
  const binHeader = Buffer.alloc(8);
  binHeader.writeUInt32LE(offset, 0);
  binHeader.write("BIN\0", 4);
  fs.writeFileSync(
    path.join(pub, "models", `${slug}.glb`),
    Buffer.concat([header, json, binHeader, ...parts]),
  );
  console.log(`models/${slug}.glb`);
}

// Film grain, one frame plus 256 px of room to shift, seeded so that every build is identical
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const grain = Buffer.alloc(1336 * 2176).map(
  () => 128 + (random() + random() - 1) * 120,
);
await sharp(grain, { raw: { width: 1336, height: 2176, channels: 1 } })
  .png()
  .toFile(path.join(pub, "images/grain.png"));

fs.cpSync(
  path.resolve(here, "../node_modules/three/examples/jsm/libs/draco/gltf"),
  path.join(pub, "draco"),
  { recursive: true },
);
fs.mkdirSync(path.join(pub, "fonts"), { recursive: true });
for (const subset of ["thai", "latin"]) {
  for (const weight of [500, 800]) {
    const file = `kanit-${subset}-${weight}-normal.woff2`;
    fs.copyFileSync(
      path.resolve(here, "../node_modules/@fontsource/kanit/files", file),
      path.join(pub, "fonts", file),
    );
  }
}
console.log("fonts, images and Draco decoder ready");
