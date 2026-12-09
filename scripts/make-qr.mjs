// Makes a QR code SVG (black on white) with no dependencies.
//   node scripts/make-qr.mjs "https://lottery-project-zeta.vercel.app/?install=1" public/icons/qr-install.svg
// Byte mode, error correction level M, QR versions 1-6 (up to 106 bytes).
// Follows the QR spec (ISO/IEC 18004); structure after Nayuki's QR generator.
import fs from 'node:fs';

const [text, outFile] = process.argv.slice(2);
if (!text || !outFile) {
  console.error('Usage: node scripts/make-qr.mjs <text> <out.svg>');
  process.exit(1);
}

// Level M: [ec codewords per block, number of blocks] for versions 1..6
const EC_M = [null, [10, 1], [16, 1], [26, 1], [18, 2], [24, 2], [16, 4]];
const TOTAL = [null, 26, 44, 70, 100, 134, 172]; // all codewords per version
const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34]];

const bytes = [...new TextEncoder().encode(text)];

// 1. Smallest version that fits
let version = 0;
for (let v = 1; v <= 6; v++) {
  const dataCw = TOTAL[v] - EC_M[v][0] * EC_M[v][1];
  if (4 + 8 + bytes.length * 8 <= dataCw * 8) { version = v; break; }
}
if (!version) throw new Error('Text too long for this small generator (max 106 bytes)');
const [ecLen, numBlocks] = EC_M[version];
const dataCw = TOTAL[version] - ecLen * numBlocks;
const size = version * 4 + 17;

// 2. Bit stream: mode 0100 (byte), 8-bit length, data, terminator, padding
const bits = [];
const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
put(0b0100, 4);
put(bytes.length, 8);
bytes.forEach((b) => put(b, 8));
put(0, Math.min(4, dataCw * 8 - bits.length));
while (bits.length % 8) bits.push(0);
const data = [];
for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
for (let pad = 0xec; data.length < dataCw; pad ^= 0xec ^ 0x11) data.push(pad);

// 3. Reed-Solomon error correction over GF(256), polynomial 0x11D
function gfMul(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}
function rsDivisor(degree) {
  const result = new Array(degree - 1).fill(0);
  result.push(1);
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gfMul(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = gfMul(root, 0x02);
  }
  return result;
}
function rsRemainder(block, divisor) {
  const result = divisor.map(() => 0);
  for (const b of block) {
    const factor = b ^ result.shift();
    result.push(0);
    divisor.forEach((coef, i) => (result[i] ^= gfMul(coef, factor)));
  }
  return result;
}

// Versions 1-6 at level M have equal-sized blocks.
const blockLen = dataCw / numBlocks;
const divisor = rsDivisor(ecLen);
const blocks = [];
for (let b = 0; b < numBlocks; b++) {
  const d = data.slice(b * blockLen, (b + 1) * blockLen);
  blocks.push({ d, ec: rsRemainder(d, divisor) });
}
const codewords = [];
for (let i = 0; i < blockLen; i++) blocks.forEach((blk) => codewords.push(blk.d[i]));
for (let i = 0; i < ecLen; i++) blocks.forEach((blk) => codewords.push(blk.ec[i]));

// 4. Function patterns
const modules = Array.from({ length: size }, () => new Array(size).fill(false));
const isFunc = Array.from({ length: size }, () => new Array(size).fill(false));
const setF = (x, y, dark) => { modules[y][x] = dark; isFunc[y][x] = true; };

for (let i = 0; i < size; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); } // timing
for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) { // finders + separators
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= size || y >= size) continue;
      const dist = Math.max(Math.abs(dx), Math.abs(dy));
      setF(x, y, dist !== 2 && dist !== 4);
    }
  }
}
const pos = ALIGN[version];
for (let i = 0; i < pos.length; i++) { // alignment patterns
  for (let j = 0; j < pos.length; j++) {
    const last = pos.length - 1;
    if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++)
        setF(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }
}

function drawFormat(mask) {
  const d = (0 << 3) | mask; // level M = 00
  let rem = d;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const f = ((d << 10) | rem) ^ 0x5412;
  const bit = (i) => ((f >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) setF(8, i, bit(i));
  setF(8, 7, bit(6));
  setF(8, 8, bit(7));
  setF(7, 8, bit(8));
  for (let i = 9; i < 15; i++) setF(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) setF(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) setF(8, size - 15 + i, bit(i));
  setF(8, size - 8, true); // dark module
}
drawFormat(0); // reserve the area

// 5. Place data bits in the zigzag order
let k = 0;
for (let right = size - 1; right >= 1; right -= 2) {
  if (right === 6) right = 5;
  for (let vert = 0; vert < size; vert++) {
    for (let j = 0; j < 2; j++) {
      const x = right - j;
      const upward = ((right + 1) & 2) === 0;
      const y = upward ? size - 1 - vert : vert;
      if (!isFunc[y][x] && k < codewords.length * 8) {
        modules[y][x] = ((codewords[k >>> 3] >>> (7 - (k & 7))) & 1) === 1;
        k++;
      }
    }
  }
}

// 6. Try the 8 masks, keep the one with the lowest penalty
const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];
function applyMask(m) {
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (!isFunc[y][x] && MASKS[m](x, y)) modules[y][x] = !modules[y][x];
}
function penalty() {
  let p = 0;
  const line = (get) => {
    for (let a = 0; a < size; a++) {
      let run = 1;
      for (let b = 1; b <= size; b++) {
        if (b < size && get(a, b) === get(a, b - 1)) run++;
        else { if (run >= 5) p += run - 2; run = 1; }
      }
      for (let b = 0; b + 11 <= size; b++) { // finder-like 1011101 with 4 light
        const s = Array.from({ length: 11 }, (_, i) => (get(a, b + i) ? 1 : 0)).join('');
        if (s === '10111010000' || s === '00001011101') p += 40;
      }
    }
  };
  line((a, b) => modules[a][b]);
  line((a, b) => modules[b][a]);
  for (let y = 0; y < size - 1; y++)
    for (let x = 0; x < size - 1; x++) {
      const c = modules[y][x];
      if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) p += 3;
    }
  const dark = modules.flat().filter(Boolean).length;
  p += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
  return p;
}
let best = 0, bestScore = Infinity;
for (let m = 0; m < 8; m++) {
  applyMask(m); drawFormat(m);
  const s = penalty();
  if (s < bestScore) { bestScore = s; best = m; }
  applyMask(m); // undo (XOR)
}
applyMask(best);
drawFormat(best);

// 7. SVG: 4-module white quiet zone, one path for the dark modules
const q = 4, full = size + q * 2;
let d = '';
for (let y = 0; y < size; y++)
  for (let x = 0; x < size; x++)
    if (modules[y][x]) d += `M${x + q} ${y + q}h1v1h-1z`;
const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" shape-rendering="crispEdges">` +
  `<rect width="${full}" height="${full}" fill="#FFFFFF"/><path fill="#000000" d="${d}"/></svg>\n`;
fs.writeFileSync(outFile, svg);
console.log(`${outFile}: version ${version}, ${size}x${size}, mask ${best}`);
