/**
 * Generates simple PNG icons for TabDrop using pure Node.js.
 * Color: Indigo-500 (#6366f1) on white background with a tab shape.
 * Run: node scripts/generate-icons.mjs
 */
import { writeFileSync, mkdirSync } from "fs";
import { createDeflate } from "zlib";
import { Writable } from "stream";

function deflateSync(buf) {
  // Simple sync wrapper using deflate with level 6
  const chunks = [];
  return new Promise((resolve) => {
    const d = createDeflate({ level: 6 });
    d.on("data", (c) => chunks.push(c));
    d.on("end", () => resolve(Buffer.concat(chunks)));
    d.write(buf);
    d.end();
  });
}

function crc32(buf) {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c;
  }
  let crc = 0xffffffff;
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, "ascii");
  const body = Buffer.concat([typeBytes, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(body));
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length);
  return Buffer.concat([lenBuf, body, crcBuf]);
}

async function makePng(size) {
  // Draw a simple tab/arrow icon
  // Background: white (255,255,255), Icon: Indigo-500 (99,102,241)
  const IR = 99, IG = 102, IB = 241;
  const pixels = new Uint8Array(size * size * 4); // RGBA

  // Fill white background
  for (let i = 0; i < size * size; i++) {
    pixels[i * 4] = 255;
    pixels[i * 4 + 1] = 255;
    pixels[i * 4 + 2] = 255;
    pixels[i * 4 + 3] = 255;
  }

  const set = (x, y, r, g, b, a = 255) => {
    if (x < 0 || x >= size || y < 0 || y >= size) return;
    const i = (y * size + x) * 4;
    pixels[i] = r; pixels[i + 1] = g; pixels[i + 2] = b; pixels[i + 3] = a;
  };

  const fillRect = (x, y, w, h) => {
    for (let dy = 0; dy < h; dy++)
      for (let dx = 0; dx < w; dx++)
        set(x + dx, y + dy, IR, IG, IB);
  };

  const s = size;
  const pad = Math.max(1, Math.round(s * 0.1));

  if (size <= 16) {
    // Simple: rounded rect (tab body) + down arrow
    // Tab body: top 40% of icon
    fillRect(pad, pad, s - pad * 2, Math.round(s * 0.35));
    // Tab notch (top-left corner cutout to make it look like a tab)
    fillRect(pad, pad, Math.round(s * 0.35), Math.round(s * 0.15));
    // Down arrow: bottom half
    const cx = Math.floor(s / 2);
    const ay = Math.round(s * 0.55);
    const ah = Math.round(s * 0.3);
    // Arrow shaft
    fillRect(cx - 1, ay, 2, ah - 3);
    // Arrow head
    for (let i = 0; i <= 3; i++) {
      fillRect(cx - i, ay + ah - 3 + i, i * 2 + 1, 1);
    }
  } else {
    // Larger: more detailed tab + arrow
    const tabH = Math.round(s * 0.3);
    const tabW = s - pad * 2;
    const tabNotchW = Math.round(tabW * 0.4);
    const tabNotchH = Math.round(tabH * 0.35);
    const borderR = Math.max(1, Math.round(s * 0.06));

    // Draw tab body (rectangle with rounded top)
    for (let dy = 0; dy < tabH; dy++) {
      for (let dx = 0; dx < tabW; dx++) {
        // Round top-right corner
        const inTopRight =
          dx > tabW - borderR - 1 && dy < borderR &&
          Math.sqrt((dx - (tabW - borderR - 1)) ** 2 + (dy - borderR) ** 2) > borderR;
        // Left side: tab notch top
        const inNotch = dx < tabNotchW && dy < tabNotchH;
        if (!inTopRight && !inNotch) {
          set(pad + dx, pad + dy, IR, IG, IB);
        }
      }
    }

    // Down arrow
    const cx = Math.floor(s / 2);
    const ay = Math.round(s * 0.48);
    const ah = Math.round(s * 0.38);
    const sw = Math.max(2, Math.round(s * 0.1)); // shaft width half

    // Arrow shaft
    fillRect(cx - sw, ay, sw * 2, ah - sw * 2);
    // Arrow head (triangle)
    const headSize = Math.round(s * 0.2);
    for (let i = 0; i <= headSize; i++) {
      fillRect(cx - headSize + i, ay + ah - headSize * 2 + i, (headSize - i) * 2 + sw * 2, 1);
    }
  }

  // Encode as RGBA PNG (color type 6)
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(size, 0);
  ihdrData.writeUInt32BE(size, 4);
  ihdrData[8] = 8;  // bit depth
  ihdrData[9] = 6;  // color type: RGBA
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace

  // Build raw scanline data (filter byte 0 + RGBA per row)
  const rawRows = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 4);
    row[0] = 0; // filter: None
    for (let x = 0; x < size; x++) {
      const pi = (y * size + x) * 4;
      row[1 + x * 4] = pixels[pi];
      row[1 + x * 4 + 1] = pixels[pi + 1];
      row[1 + x * 4 + 2] = pixels[pi + 2];
      row[1 + x * 4 + 3] = pixels[pi + 3];
    }
    rawRows.push(row);
  }
  const raw = Buffer.concat(rawRows);
  const compressed = await deflateSync(raw);

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdrData),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

mkdirSync("public/icons", { recursive: true });

for (const size of [16, 32, 48, 128]) {
  makePng(size).then((buf) => {
    writeFileSync(`public/icons/icon${size}.png`, buf);
    console.log(`✓ icon${size}.png`);
  });
}
