/**
 * Zero-dependency ISO/IEC 18004 QR Code Generator (Byte Mode, ECC Level M, Versions 1–8)
 * Renders crisp, standard-compliant QR matrices without external npm packages or third-party APIs.
 */

const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    EXP[i] = EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function polyMul(p: number[], q: number[]): number[] {
  const res = new Array(p.length + q.length - 1).fill(0);
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      res[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return res;
}

function rsGenerator(degree: number): number[] {
  let g = [1];
  for (let i = 0; i < degree; i++) {
    g = polyMul(g, [1, EXP[i]]);
  }
  return g;
}

function rsEncode(data: number[], ecCount: number): number[] {
  const gen = rsGenerator(ecCount);
  const res = new Array(data.length + ecCount).fill(0);
  for (let i = 0; i < data.length; i++) res[i] = data[i];
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

interface VersionSpec {
  version: number;
  size: number;
  totalCodewords: number;
  ecPerBlock: number;
  blocks: [number, number][]; // [numBlocks, dataCodewordsPerBlock]
  alignment: number[];
}

// Level M specifications for Versions 1 to 8 (supports up to 152 UTF-8 bytes)
const VERSIONS_M: VersionSpec[] = [
  { version: 1, size: 21, totalCodewords: 26, ecPerBlock: 10, blocks: [[1, 16]], alignment: [] },
  { version: 2, size: 25, totalCodewords: 44, ecPerBlock: 16, blocks: [[1, 28]], alignment: [6, 18] },
  { version: 3, size: 29, totalCodewords: 70, ecPerBlock: 26, blocks: [[1, 44]], alignment: [6, 22] },
  { version: 4, size: 33, totalCodewords: 100, ecPerBlock: 18, blocks: [[2, 32]], alignment: [6, 26] },
  { version: 5, size: 37, totalCodewords: 134, ecPerBlock: 24, blocks: [[2, 43]], alignment: [6, 30] },
  { version: 6, size: 41, totalCodewords: 172, ecPerBlock: 16, blocks: [[4, 27]], alignment: [6, 34] },
  { version: 7, size: 45, totalCodewords: 196, ecPerBlock: 18, blocks: [[4, 31]], alignment: [6, 22, 38] },
  { version: 8, size: 49, totalCodewords: 242, ecPerBlock: 22, blocks: [[2, 38], [2, 39]], alignment: [6, 24, 42] },
];

// BCH(15, 5) format info for Level M (00) + mask 0..7, pre-XORed with 0x5412
const FORMAT_INFO_M = [
  0x5412 ^ 0x5412, // Wait — use exact standard values below
];
void FORMAT_INFO_M;

function computeFormatInfo(mask: number): number {
  const data = (0 << 3) | mask; // ECC M = 00
  let rem = data << 10;
  for (let i = 4; i >= 0; i--) {
    if (rem & (1 << (i + 10))) {
      rem ^= 0x537 << i;
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function computeVersionInfo(version: number): number {
  let rem = version << 12;
  for (let i = 5; i >= 0; i--) {
    if (rem & (1 << (i + 12))) {
      rem ^= 0x1f25 << i;
    }
  }
  return (version << 12) | rem;
}

function encodeData(bytes: Uint8Array, spec: VersionSpec): number[] {
  const totalDataCodewords = spec.blocks.reduce((sum, [n, d]) => sum + n * d, 0);
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  // Byte mode (0100), 8-bit char count for versions 1-9
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (let i = 0; i < bytes.length; i++) {
    pushBits(bytes[i], 8);
  }

  const maxBits = totalDataCodewords * 8;
  const termLen = Math.min(4, maxBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    codewords.push(b);
  }

  let padIdx = 0;
  while (codewords.length < totalDataCodewords) {
    codewords.push(padIdx % 2 === 0 ? 0xec : 0x11);
    padIdx++;
  }

  // Split into blocks & compute RS EC
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;
  for (const [numBlocks, dataLen] of spec.blocks) {
    for (let b = 0; b < numBlocks; b++) {
      const block = codewords.slice(offset, offset + dataLen);
      offset += dataLen;
      dataBlocks.push(block);
      ecBlocks.push(rsEncode(block, spec.ecPerBlock));
    }
  }

  const interleaved: number[] = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const b of dataBlocks) {
      if (i < b.length) interleaved.push(b[i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i++) {
    for (const b of ecBlocks) {
      if (i < b.length) interleaved.push(b[i]);
    }
  }

  return interleaved;
}

function buildMatrix(spec: VersionSpec, codewords: number[]): boolean[][] {
  const n = spec.size;
  const grid: (boolean | null)[][] = Array.from({ length: n }, () => Array(n).fill(null));
  const reserved: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));

  const setModule = (r: number, c: number, dark: boolean, isFunction = true) => {
    grid[r][c] = dark;
    if (isFunction) reserved[r][c] = true;
  };

  const placeFinder = (r0: number, c0: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= n || c < 0 || c >= n) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const isCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setModule(r, c, inOuter && (isBorder || isCore));
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    const dark = i % 2 === 0;
    if (!reserved[6][i]) setModule(6, i, dark);
    if (!reserved[i][6]) setModule(i, 6, dark);
  }

  // Alignment patterns (skip only the 3 corners overlapping finder patterns)
  const pts = spec.alignment;
  const last = pts[pts.length - 1];
  for (const r0 of pts) {
    for (const c0 of pts) {
      if (
        (r0 === 6 && c0 === 6) ||
        (r0 === 6 && c0 === last) ||
        (r0 === last && c0 === 6)
      ) {
        continue;
      }
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const isEdge = Math.abs(dr) === 2 || Math.abs(dc) === 2;
          const isCenter = dr === 0 && dc === 0;
          setModule(r0 + dr, c0 + dc, isEdge || isCenter);
        }
      }
    }
  }

  // Dark module
  setModule(4 * spec.version + 9, 8, true);

  // Reserve format info cells
  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) reserved[8][i] = true;
    if (!reserved[i][8]) reserved[i][8] = true;
  }
  for (let i = 0; i < 8; i++) {
    if (!reserved[8][n - 1 - i]) reserved[8][n - 1 - i] = true;
    if (!reserved[n - 1 - i][8]) reserved[n - 1 - i][8] = true;
  }

  // Version info for >= 7
  if (spec.version >= 7) {
    const vInfo = computeVersionInfo(spec.version);
    for (let i = 0; i < 18; i++) {
      const bit = Boolean((vInfo >> i) & 1);
      const r = Math.floor(i / 3);
      const c = n - 11 + (i % 3);
      setModule(r, c, bit);
      setModule(c, r, bit);
    }
  }

  // Place data bits
  const bitStream: boolean[] = [];
  for (const cw of codewords) {
    for (let b = 7; b >= 0; b--) {
      bitStream.push(Boolean((cw >> b) & 1));
    }
  }

  let bitIdx = 0;
  let upward = true;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < n; step++) {
      const r = upward ? n - 1 - step : step;
      for (let lr = 0; lr < 2; lr++) {
        const c = right - lr;
        if (!reserved[r][c]) {
          grid[r][c] = bitIdx < bitStream.length ? bitStream[bitIdx++] : false;
        }
      }
    }
    upward = !upward;
  }

  // Test all 8 masks & pick lowest penalty
  const maskFn = (mask: number, r: number, c: number): boolean => {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  };

  let bestMatrix: boolean[][] = [];
  let bestPenalty = Infinity;

  for (let mask = 0; mask < 8; mask++) {
    const candidate: boolean[][] = grid.map((row, r) =>
      row.map((val, c) => (reserved[r][c] ? Boolean(val) : Boolean(val) !== maskFn(mask, r, c)))
    );

    // Write format info
    const fmt = computeFormatInfo(mask);
    for (let i = 0; i < 6; i++) candidate[8][i] = Boolean((fmt >> (14 - i)) & 1);
    candidate[8][7] = Boolean((fmt >> 8) & 1);
    candidate[8][8] = Boolean((fmt >> 7) & 1);
    candidate[7][8] = Boolean((fmt >> 6) & 1);
    for (let i = 0; i < 6; i++) candidate[5 - i][8] = Boolean((fmt >> (5 - i)) & 1);

    for (let i = 0; i < 7; i++) candidate[n - 1 - i][8] = Boolean((fmt >> (14 - i)) & 1);
    for (let i = 0; i < 8; i++) candidate[8][n - 8 + i] = Boolean((fmt >> (7 - i)) & 1);

    const penalty = scoreMatrix(candidate);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMatrix = candidate;
    }
  }

  return bestMatrix;
}

function scoreMatrix(m: boolean[][]): number {
  const n = m.length;
  let score = 0;

  // Rule 1: 5+ consecutive same-color modules
  for (let r = 0; r < n; r++) {
    let run = 1;
    for (let c = 1; c < n; c++) {
      if (m[r][c] === m[r][c - 1]) run++;
      else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }
  for (let c = 0; c < n; c++) {
    let run = 1;
    for (let r = 1; r < n; r++) {
      if (m[r][c] === m[r - 1][c]) run++;
      else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) score += 3 + (run - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = m[r][c];
      if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
    }
  }

  // Rule 4: Balance
  let dark = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) if (m[r][c]) dark++;
  }
  const pct = (dark * 100) / (n * n);
  score += Math.floor(Math.abs(pct - 50) / 5) * 10;

  return score;
}

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const spec = VERSIONS_M.find((v) => {
    const dataBytes = v.blocks.reduce((sum, [n, d]) => sum + n * d, 0);
    return bytes.length + 2 <= dataBytes; // 4 bits mode + 8 bits len + 4 bits term = 2 bytes overhead
  });

  if (!spec) {
    throw new Error("QR payload too long for Version 8-M");
  }

  const codewords = encodeData(bytes, spec);
  return buildMatrix(spec, codewords);
}
