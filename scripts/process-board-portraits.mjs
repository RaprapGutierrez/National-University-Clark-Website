import sharp from "sharp";
import fs from "fs";
import path from "path";

const dir = path.join(process.cwd(), "public", "about");
const srcDir = path.join(dir, "_board-src");
const files = [
  "board-hans-sy.webp",
  "board-teddy-ocampo.webp",
  "board-renato-ermita.webp",
  "board-herbert-sy.webp",
  "board-susan-dimacali.webp",
  "board-nilo-ocampo.webp",
  "board-elizabeth-sy.webp",
];

function colorDist(r, g, b, sr, sg, sb) {
  return Math.hypot(r - sr, g - sg, b - sb);
}

async function processFile(file) {
  const src = path.join(srcDir, file);
  const { data, info } = await sharp(src)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const px = Buffer.from(data);

  let sr = 0;
  let sg = 0;
  let sb = 0;
  let n = 0;
  for (let x = 0; x < w; x++) {
    for (const y of [0, 1, 2, h - 1, h - 2, h - 3]) {
      const i = (y * w + x) * 4;
      sr += px[i];
      sg += px[i + 1];
      sb += px[i + 2];
      n++;
    }
  }
  for (let y = 0; y < h; y++) {
    for (const x of [0, 1, 2, w - 1, w - 2, w - 3]) {
      const i = (y * w + x) * 4;
      sr += px[i];
      sg += px[i + 1];
      sb += px[i + 2];
      n++;
    }
  }
  sr /= n;
  sg /= n;
  sb /= n;

  const thresh = 50;
  const visited = new Uint8Array(w * h);
  const q = [];
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const id = y * w + x;
    if (visited[id]) return;
    const i = id * 4;
    if (colorDist(px[i], px[i + 1], px[i + 2], sr, sg, sb) > thresh) return;
    visited[id] = 1;
    q.push(id);
  };
  for (let x = 0; x < w; x++) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    push(0, y);
    push(w - 1, y);
  }
  for (let qi = 0; qi < q.length; qi++) {
    const id = q[qi];
    const x = id % w;
    const y = (id / w) | 0;
    push(x + 1, y);
    push(x - 1, y);
    push(x, y + 1);
    push(x, y - 1);
  }

  const alpha = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) alpha[i] = visited[i] ? 0 : 255;

  const erode = new Uint8Array(alpha);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const id = y * w + x;
      if (alpha[id] === 0) continue;
      if (!alpha[id - 1] || !alpha[id + 1] || !alpha[id - w] || !alpha[id + w]) {
        erode[id] = 0;
      }
    }
  }

  for (let pass = 0; pass < 2; pass++) {
    const copy = Uint8Array.from(erode);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const id = y * w + x;
        if (copy[id] === 0) continue;
        let minN = 255;
        for (const nId of [
          id - 1,
          id + 1,
          id - w,
          id + w,
          id - w - 1,
          id - w + 1,
          id + w - 1,
          id + w + 1,
        ]) {
          minN = Math.min(minN, copy[nId]);
        }
        if (minN < copy[id]) erode[id] = Math.max(0, Math.min(copy[id], minN + 85));
      }
    }
  }

  for (let i = 0; i < w * h; i++) {
    px[i * 4 + 3] = erode[i];
    if (erode[i] > 0 && erode[i] < 220) {
      const r = px[i * 4];
      const g = px[i * 4 + 1];
      const b = px[i * 4 + 2];
      if (b > r + 15 && b > g + 10) {
        px[i * 4 + 2] = Math.round((b + g) / 2);
      }
    }
  }

  const base = file.replace(/\.webp$/i, "");
  const outPng = path.join(dir, `${base}.png`);
  const outWebp = path.join(dir, `${base}.webp`);
  const scale = 2;
  const buf = await sharp(px, { raw: { width: w, height: h, channels: 4 } })
    .resize(w * scale, h * scale, { kernel: "lanczos3" })
    .png()
    .toBuffer();
  await sharp(buf).toFile(outPng);
  await sharp(buf).webp({ quality: 92, alphaQuality: 100 }).toFile(outWebp);

  const check = await sharp(outPng)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let t = 0;
  let o = 0;
  for (let i = 3; i < check.data.length; i += 4) {
    if (check.data[i] < 20) t++;
    else o++;
  }
  console.log(
    base,
    `${check.info.width}x${check.info.height}`,
    `transparent ${((t / (t + o)) * 100).toFixed(1)}%`,
  );
}

for (const f of files) {
  await processFile(f);
}
console.log("done");
