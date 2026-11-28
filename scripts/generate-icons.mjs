import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();

const PALETTE = {
  canvas: [242, 244, 239, 255], // #F2F4EF
  white: [255, 255, 255, 255], // #FFFFFF
  ink: [30, 38, 35, 255], // #1E2623
  matcha: [201, 232, 215, 255], // #C9E8D7
  matchaFold: [174, 219, 194, 255], // #AEDBC2
  terracotta: [247, 209, 196, 255], // #F7D1C4
  sunbeam: [250, 240, 190, 255], // #FAF0BE
  transparent: [0, 0, 0, 0],
};

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function blendPixel(buf, idx, color, alphaFactor) {
  const srcA = (color[3] / 255) * clamp(alphaFactor, 0, 1);
  if (srcA <= 0) return;

  const dstR = buf[idx];
  const dstG = buf[idx + 1];
  const dstB = buf[idx + 2];
  const dstA = buf[idx + 3] / 255;

  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) {
    buf[idx] = 0;
    buf[idx + 1] = 0;
    buf[idx + 2] = 0;
    buf[idx + 3] = 0;
    return;
  }

  buf[idx] = Math.round((color[0] * srcA + dstR * dstA * (1 - srcA)) / outA);
  buf[idx + 1] = Math.round((color[1] * srcA + dstG * dstA * (1 - srcA)) / outA);
  buf[idx + 2] = Math.round((color[2] * srcA + dstB * dstA * (1 - srcA)) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

function sdRoundedBox(px, py, cx, cy, halfW, halfH, r) {
  const qx = Math.abs(px - cx) - (halfW - r);
  const qy = Math.abs(py - cy) - (halfH - r);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - r;
}

function sdSegment(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const denom = bax * bax + bay * bay || 1;
  const h = clamp((pax * bax + pay * bay) / denom, 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function sdTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const e0x = bx - ax;
  const e0y = by - ay;
  const e1x = cx - bx;
  const e1y = cy - by;
  const e2x = ax - cx;
  const e2y = ay - cy;

  const v0x = px - ax;
  const v0y = py - ay;
  const v1x = px - bx;
  const v1y = py - by;
  const v2x = px - cx;
  const v2y = py - cy;

  const pq0t = clamp((v0x * e0x + v0y * e0y) / (e0x * e0x + e0y * e0y), 0, 1);
  const pq1t = clamp((v1x * e1x + v1y * e1y) / (e1x * e1x + e1y * e1y), 0, 1);
  const pq2t = clamp((v2x * e2x + v2y * e2y) / (e2x * e2x + e2y * e2y), 0, 1);

  const d0 = (v0x - e0x * pq0t) ** 2 + (v0y - e0y * pq0t) ** 2;
  const d1 = (v1x - e1x * pq1t) ** 2 + (v1y - e1y * pq1t) ** 2;
  const d2 = (v2x - e2x * pq2t) ** 2 + (v2y - e2y * pq2t) ** 2;

  const s = Math.sign(e0x * e2y - e0y * e2x) || 1;
  const c0 = s * (v0x * e0y - v0y * e0x);
  const c1 = s * (v1x * e1y - v1y * e1x);
  const c2 = s * (v2x * e2y - v2y * e2x);

  const minD = Math.sqrt(Math.min(d0, d1, d2));
  const minC = Math.min(c0, c1, c2);
  return minC >= 0 ? -minD : minD;
}

function renderWalletomyIcon(size, opts = {}) {
  const {
    mode = 'card', // 'card' | 'maskable' | 'foreground' | 'round'
    scaleFactor = 1,
  } = opts;

  const buf = Buffer.alloc(size * size * 4);
  const aa = 512 / size;

  const paintShape = (idx, dFill, fillCol, dStroke, strokeCol, strokeW) => {
    if (fillCol) {
      const aFill = 1 - smoothstep(-aa * 0.75, aa * 0.75, dFill);
      if (aFill > 0) blendPixel(buf, idx, fillCol, aFill);
    }
    if (strokeCol && strokeW > 0) {
      const half = strokeW / 2;
      const aStroke = 1 - smoothstep(half - aa * 0.75, half + aa * 0.75, Math.abs(dStroke));
      if (aStroke > 0) blendPixel(buf, idx, strokeCol, aStroke);
    }
  };

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const idx = (py * size + px) * 4;

      // Map pixel into 512x512 canonical canvas
      let u = ((px + 0.5) / size) * 512;
      let v = ((py + 0.5) / size) * 512;

      if (mode === 'maskable') {
        buf[idx] = PALETTE.canvas[0];
        buf[idx + 1] = PALETTE.canvas[1];
        buf[idx + 2] = PALETTE.canvas[2];
        buf[idx + 3] = 255;
      }

      if (scaleFactor !== 1) {
        u = 256 + (u - 256) / scaleFactor;
        v = 256 + (v - 256) / scaleFactor;
      }

      // Outer tile for card / round
      if (mode === 'card') {
        const dTile = sdRoundedBox(u, v, 256, 256, 232, 232, 112);
        paintShape(idx, dTile, PALETTE.canvas, dTile, PALETTE.ink, 20);
      } else if (mode === 'round') {
        const dCircle = Math.hypot(u - 256, v - 256) - 236;
        paintShape(idx, dCircle, PALETTE.canvas, dCircle, PALETTE.ink, 20);
      }

      // 1. Crisp Cotton Back Bill-Fold (x=104..314, y=126..286, cx=209, cy=206)
      const dBill = sdRoundedBox(u, v, 209, 206, 105, 80, 28);
      paintShape(idx, dBill, PALETTE.white, dBill, PALETTE.ink, 18);

      // 2. Terracotta Impulse Corner (320,112) -> (416,112) -> (416,208)
      const dCorner = sdTriangle(u, v, 320, 112, 416, 112, 416, 208);
      paintShape(idx, dCorner, PALETTE.terracotta, dCorner, PALETTE.ink, 18);

      // 3. Folded Origami Pocket-Wallet Body (x=88..404, y=178..402, cx=246, cy=290)
      const dWallet = sdRoundedBox(u, v, 246, 290, 158, 112, 36);
      paintShape(idx, dWallet, PALETTE.matcha, dWallet, PALETTE.ink, 20);

      // 4. Origami Pocket Fold Flap (96,198) -> (246,298) -> (396,198)
      const dFlap = sdTriangle(u, v, 96, 198, 396, 198, 246, 298);
      const aFlapFill = 1 - smoothstep(-aa * 0.75, aa * 0.75, dFlap);
      if (aFlapFill > 0) blendPixel(buf, idx, PALETTE.matchaFold, aFlapFill);
      const dFlapLeft = sdSegment(u, v, 96, 198, 246, 298);
      const dFlapRight = sdSegment(u, v, 246, 298, 396, 198);
      const dFlapStroke = Math.min(dFlapLeft, dFlapRight);
      const aFlapStroke = 1 - smoothstep(9 - aa * 0.75, 9 + aa * 0.75, dFlapStroke);
      if (aFlapStroke > 0) blendPixel(buf, idx, PALETTE.ink, aFlapStroke);

      // 5. Sunbeam Butter Pocket Snap Clasp
      const dClasp = Math.hypot(u - 246, v - 304) - 26;
      paintShape(idx, dClasp, PALETTE.sunbeam, dClasp, PALETTE.ink, 16);
      const dClaspDot = Math.hypot(u - 246, v - 304) - 7;
      paintShape(idx, dClaspDot, PALETTE.ink, 0, null, 0);

      // 6. Surgeon's Dotted Cut-Line (286,104) -> (424,242)
      const dots = [
        [286, 104],
        [313.6, 131.6],
        [341.2, 159.2],
        [368.8, 186.8],
        [396.4, 214.4],
        [424, 242],
      ];
      let minDot = 9999;
      for (const [dx, dy] of dots) {
        minDot = Math.min(minDot, Math.hypot(u - dx, v - dy) - 7.5);
      }
      const aDots = 1 - smoothstep(-aa * 0.75, aa * 0.75, minDot);
      if (aDots > 0) blendPixel(buf, idx, PALETTE.ink, aDots);

      // 7. Mini Surgical Scissors Pinching the Cut-Line
      const dBlade1 = sdSegment(u, v, 274, 118, 386, 206) - 9;
      const dBlade2 = sdSegment(u, v, 252, 164, 394, 162) - 9;
      const dBlades = Math.min(dBlade1, dBlade2);
      const aBlades = 1 - smoothstep(-aa * 0.75, aa * 0.75, dBlades);
      if (aBlades > 0) blendPixel(buf, idx, PALETTE.ink, aBlades);

      const dRing1 = Math.hypot(u - 250, v - 108) - 24;
      paintShape(idx, dRing1, PALETTE.white, dRing1, PALETTE.ink, 16);

      const dRing2 = Math.hypot(u - 230, v - 170) - 24;
      paintShape(idx, dRing2, PALETTE.white, dRing2, PALETTE.ink, 16);

      const dPivot = Math.hypot(u - 322, v - 160) - 13;
      paintShape(idx, dPivot, PALETTE.sunbeam, dPivot, PALETTE.ink, 10);
    }
  }

  return buf;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  const crc = crc32(Buffer.concat([typeBuf, data]));
  crcBuf.writeUInt32BE(crc, 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function writePng(relPath, size, opts) {
  const rgba = renderWalletomyIcon(size, opts);
  const png = encodePng(size, size, rgba);
  const absPath = path.join(ROOT, relPath);
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, png);
  console.log(`Generated ${relPath} (${size}x${size}, ${png.length} bytes)`);
}

// PWA & Web Icons
writePng('public/favicon-32x32.png', 32, { mode: 'card' });
writePng('public/apple-touch-icon.png', 180, { mode: 'card' });
writePng('public/icon-192.png', 192, { mode: 'card' });
writePng('public/icon-512.png', 512, { mode: 'card' });
writePng('public/pwa-192x192.png', 192, { mode: 'card' });
writePng('public/pwa-512x512.png', 512, { mode: 'card' });
writePng('public/pwa-maskable-512x512.png', 512, { mode: 'maskable', scaleFactor: 0.78 });

// Android Mipmap Launcher Icons
const androidRes = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
if (fs.existsSync(androidRes)) {
  const densities = [
    { dir: 'mipmap-mdpi', launcher: 48, fg: 108 },
    { dir: 'mipmap-hdpi', launcher: 72, fg: 162 },
    { dir: 'mipmap-xhdpi', launcher: 96, fg: 216 },
    { dir: 'mipmap-xxhdpi', launcher: 144, fg: 324 },
    { dir: 'mipmap-xxxhdpi', launcher: 192, fg: 432 },
  ];

  for (const d of densities) {
    writePng(`android/app/src/main/res/${d.dir}/ic_launcher.png`, d.launcher, { mode: 'card' });
    writePng(`android/app/src/main/res/${d.dir}/ic_launcher_round.png`, d.launcher, { mode: 'round' });
    writePng(`android/app/src/main/res/${d.dir}/ic_launcher_foreground.png`, d.fg, {
      mode: 'foreground',
      scaleFactor: 0.66,
    });
  }
}
