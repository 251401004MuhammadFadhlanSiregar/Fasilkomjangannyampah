import * as THREE from 'three';

export interface PbrTextureSet {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  aoMap?: THREE.DataTexture;
}

export type PbrMaterialKind =
  | 'stuccoCream'
  | 'stuccoWhite'
  | 'charcoalConcrete'
  | 'asphalt'
  | 'pavingGrey'
  | 'checkerPlaza'
  | 'redBrick'
  | 'terracottaRoof'
  | 'darkRoofMetal'
  | 'warmWood'
  | 'darkWood'
  | 'barkBanyan'
  | 'barkPalm'
  | 'foliageCanopy'
  | 'tropicalLawn'
  | 'stoneSlab'
  | 'pedestrianBlock'
  | 'windowGlass'
  | 'frostedDoorBlue'
  | 'soilMulch'
  | 'pondBed'
  | 'lilyPad';

/**
 * Shared global shader uniforms driven per-frame by CampusEngine for wind sway,
 * water ripples/caustics, and directional sun backlighting (subsurface scattering).
 */
export interface RealisticWorldUniforms {
  uTime: { value: number };
  uWindStrength: { value: number };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uSkyColor: { value: THREE.Color };
  uRealismLevel: { value: number }; // 0 = low, 1 = medium, 2 = high, 3 = ultra
}

export const SHARED_REALISM_UNIFORMS: RealisticWorldUniforms = {
  uTime: { value: 0 },
  uWindStrength: { value: 1.0 },
  uSunDir: { value: new THREE.Vector3(0.78, 0.53, 0.33).normalize() },
  uSunColor: { value: new THREE.Color(0xfff4dc) },
  uSkyColor: { value: new THREE.Color(0xc6e4f9) },
  uRealismLevel: { value: 3.0 },
};

// ============================================================================
// Pure-Math Seamless Periodic Noise Toolkit (100% tileable, Node + Browser safe)
// ============================================================================

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function hash2Periodic(ix: number, iy: number, px: number, py: number, seed: number): number {
  const x = ((ix % px) + px) % px;
  const y = ((iy % py) + py) % py;
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967295;
}

function valueNoisePeriodic(
  u: number,
  v: number,
  freqX: number,
  freqY: number,
  seed: number,
): number {
  const x = u * freqX;
  const y = v * freqY;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);

  const n00 = hash2Periodic(ix, iy, freqX, freqY, seed);
  const n10 = hash2Periodic(ix + 1, iy, freqX, freqY, seed);
  const n01 = hash2Periodic(ix, iy + 1, freqX, freqY, seed);
  const n11 = hash2Periodic(ix + 1, iy + 1, freqX, freqY, seed);

  const nx0 = n00 + (n10 - n00) * sx;
  const nx1 = n01 + (n11 - n01) * sx;
  return nx0 + (nx1 - nx0) * sy;
}

function fbmPeriodic(
  u: number,
  v: number,
  baseFreqX: number,
  baseFreqY: number,
  octaves: number,
  seed: number,
): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let fx = baseFreqX;
  let fy = baseFreqY;
  for (let o = 0; o < octaves; o++) {
    sum += amp * valueNoisePeriodic(u, v, fx, fy, seed + o * 97);
    norm += amp;
    amp *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  return sum / norm;
}

function worleyPeriodic(
  u: number,
  v: number,
  cellsX: number,
  cellsY: number,
  seed: number,
): { f1: number; f2: number; cellId: number } {
  const x = u * cellsX;
  const y = v * cellsY;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let f1 = 10;
  let f2 = 10;
  let cellId = 0;

  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cx = ix + dx;
      const cy = iy + dy;
      const rx = hash2Periodic(cx, cy, cellsX, cellsY, seed);
      const ry = hash2Periodic(cx, cy, cellsX, cellsY, seed + 53);
      const px = cx + 0.15 + rx * 0.7;
      const py = cy + 0.15 + ry * 0.7;
      const d = Math.hypot(x - px, y - py);
      if (d < f1) {
        f2 = f1;
        f1 = d;
        cellId = hash2Periodic(cx, cy, cellsX, cellsY, seed + 131);
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
  return { f1, f2, cellId };
}

function createDataTex(
  data: Uint8Array,
  size: number,
  colorSpace: THREE.ColorSpace,
  anisotropy: number,
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Converts a seamless scalar heightfield [0..1] into a crisp tangent-space Normal Map
 * using a wrapped 3x3 Sobel filter so normals wrap with zero seams across tile edges.
 */
function buildNormalFromHeight(
  height: Float32Array,
  size: number,
  strength: number,
  anisotropy: number,
): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const sample = (x: number, y: number): number => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br) - (tl + 2 * l + bl);
      const dy = (bl + 2 * b + br) - (tl + 2 * t + tr);

      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * size + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  return createDataTex(data, size, THREE.NoColorSpace, anisotropy);
}

interface SamplePixelResult {
  r: number;
  g: number;
  b: number;
  h: number;
  rough: number;
  ao: number;
}

function generatePbrTextureSet(
  size: number,
  normalStrength: number,
  anisotropy: number,
  sampler: (u: number, v: number) => SamplePixelResult,
): PbrTextureSet {
  const albedo = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const aoData = new Uint8Array(size * size * 4);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const s = sampler(u, v);
      const i = y * size + x;
      const idx = i * 4;

      albedo[idx] = Math.round(clamp01(s.r) * 255);
      albedo[idx + 1] = Math.round(clamp01(s.g) * 255);
      albedo[idx + 2] = Math.round(clamp01(s.b) * 255);
      albedo[idx + 3] = 255;

      const rg = Math.round(clamp01(s.rough) * 255);
      roughData[idx] = rg;
      roughData[idx + 1] = rg;
      roughData[idx + 2] = rg;
      roughData[idx + 3] = 255;

      const aoByte = Math.round(clamp01(s.ao) * 255);
      aoData[idx] = aoByte;
      aoData[idx + 1] = aoByte;
      aoData[idx + 2] = aoByte;
      aoData[idx + 3] = 255;

      heights[i] = clamp01(s.h);
    }
  }

  return {
    map: createDataTex(albedo, size, THREE.SRGBColorSpace, anisotropy),
    normalMap: buildNormalFromHeight(heights, size, normalStrength, anisotropy),
    roughnessMap: createDataTex(roughData, size, THREE.NoColorSpace, anisotropy),
    aoMap: createDataTex(aoData, size, THREE.NoColorSpace, anisotropy),
  };
}

// ============================================================================
// Specialized Campus PBR Material Generators (Cached Singletons)
// ============================================================================

const pbrCache = new Map<PbrMaterialKind, PbrTextureSet>();

function buildPbrKind(kind: PbrMaterialKind, anisotropy: number): PbrTextureSet {
  const hero256 =
    kind === 'checkerPlaza' ||
    kind === 'pavingGrey' ||
    kind === 'redBrick' ||
    kind === 'terracottaRoof' ||
    kind === 'warmWood' ||
    kind === 'asphalt' ||
    kind === 'tropicalLawn' ||
    kind === 'foliageCanopy' ||
    kind === 'barkBanyan';
  const sz = hero256 ? 256 : 128;

  switch (kind) {
    case 'stuccoCream':
      return generatePbrTextureSet(sz, 0.95, anisotropy, (u, v) => {
        const macro = fbmPeriodic(u, v, 3, 3, 3, 11);
        const micro = fbmPeriodic(u, v, 14, 14, 3, 29);
        const grain = valueNoisePeriodic(u, v, 48, 48, 43);
        const rainStreak = fbmPeriodic(u * 2.0, v * 0.4, 8, 2, 2, 61);
        const seamH = smoothstep(0.0, 0.012, Math.abs(v - 0.5)) * smoothstep(0.0, 0.012, Math.min(v, 1 - v));
        const dirt = (1 - rainStreak) * 0.055 + (1 - seamH) * 0.11;
        const tone = 0.945 + (macro - 0.5) * 0.08 + (micro - 0.5) * 0.042 - dirt;
        return {
          r: 0.91 * tone,
          g: 0.878 * tone,
          b: 0.802 * tone,
          h: clamp01((micro * 0.55 + grain * 0.35 + macro * 0.1) * (0.72 + 0.28 * seamH)),
          rough: clamp01(0.76 + (1 - micro) * 0.15 + dirt * 0.22),
          ao: clamp01(0.9 + 0.1 * seamH - (1 - micro) * 0.06),
        };
      });

    case 'stuccoWhite':
      return generatePbrTextureSet(sz, 0.85, anisotropy, (u, v) => {
        const macro = fbmPeriodic(u, v, 3, 3, 3, 73);
        const micro = fbmPeriodic(u, v, 16, 16, 3, 89);
        const fine = valueNoisePeriodic(u, v, 48, 48, 101);
        const streak = fbmPeriodic(u, v * 0.5, 8, 2, 2, 107);
        const tone = 0.96 + (macro - 0.5) * 0.065 + (micro - 0.5) * 0.036 - (1 - streak) * 0.04;
        return {
          r: 0.955 * tone,
          g: 0.952 * tone,
          b: 0.942 * tone,
          h: clamp01(micro * 0.55 + fine * 0.35 + macro * 0.1),
          rough: clamp01(0.72 + (1 - micro) * 0.16),
          ao: clamp01(0.93 + micro * 0.07),
        };
      });

    case 'charcoalConcrete':
      return generatePbrTextureSet(sz, 1.9, anisotropy, (u, v) => {
        const macro = fbmPeriodic(u, v, 4, 4, 3, 131);
        const pores = fbmPeriodic(u, v, 22, 22, 4, 149);
        const grit = valueNoisePeriodic(u, v, 72, 72, 163);
        const pit = smoothstep(0.18, 0.32, pores);
        const base = 0.165 + (macro - 0.5) * 0.045 + (grit - 0.5) * 0.03;
        const shade = base * (0.82 + 0.18 * pit);
        return {
          r: shade * 0.94,
          g: shade * 1.0,
          b: shade * 1.08,
          h: clamp01(pores * 0.55 + grit * 0.35 + macro * 0.1) * (0.75 + 0.25 * pit),
          rough: clamp01(0.68 + (1 - pit) * 0.24 + (1 - grit) * 0.1),
          ao: clamp01(0.76 + 0.24 * pit),
        };
      });

    case 'asphalt':
      return generatePbrTextureSet(sz, 2.75, anisotropy, (u, v) => {
        const aggregate = valueNoisePeriodic(u, v, 96, 96, 211);
        const mediumStone = worleyPeriodic(u, v, 28, 28, 223);
        const macro = fbmPeriodic(u, v, 4, 4, 4, 227);
        // Subtle weathered crack network via ridge Worley edge
        const crackCell = worleyPeriodic(u, v, 3, 3, 239);
        const crackEdge = smoothstep(0.0, 0.042, crackCell.f2 - crackCell.f1);
        const crackMask = lerp(1.0, crackEdge, smoothstep(0.54, 0.72, macro));
        // Subtle tire-track longitudinal polish
        const tireWear = 0.5 + 0.5 * Math.sin(u * Math.PI * 4.0);
        const pebble = 1.0 - smoothstep(0.0, 0.55, mediumStone.f1);
        const stoneSpark = aggregate > 0.78 ? 0.065 : 0.0;

        const luma =
          (0.205 + (macro - 0.5) * 0.055 + (aggregate - 0.5) * 0.06 + pebble * 0.032 + stoneSpark) *
          (0.62 + 0.38 * crackMask);
        return {
          r: luma * 0.96,
          g: luma * 0.99,
          b: luma * 1.05,
          h: clamp01((pebble * 0.45 + aggregate * 0.42 + macro * 0.13) * crackMask),
          rough: clamp01(0.84 - tireWear * 0.09 - stoneSpark * 1.8 + (1 - crackMask) * 0.14),
          ao: clamp01(0.72 + 0.28 * crackMask - (1 - pebble) * 0.08),
        };
      });

    case 'pavingGrey':
      return generatePbrTextureSet(sz, 2.9, anisotropy, (u, v) => {
        const rows = 6;
        const cols = 6;
        const row = Math.floor(v * rows);
        const rowShift = (row % 2) * 0.5;
        const gx = u * cols + rowShift;
        const gy = v * rows;
        const ix = Math.floor(gx);
        const iy = Math.floor(gy);
        const fx = gx - ix;
        const fy = gy - iy;

        const edgeX = Math.min(fx, 1 - fx);
        const edgeY = Math.min(fy, 1 - fy);
        const edge = Math.min(edgeX, edgeY);
        const bevel = smoothstep(0.025, 0.095, edge);
        const grout = smoothstep(0.015, 0.042, edge);

        const blockRand = hash2Periodic(ix, iy, cols, rows, 307);
        const stoneTex = fbmPeriodic(u, v, 16, 16, 4, 311);
        const grit = valueNoisePeriodic(u, v, 64, 64, 317);
        const mossHint = smoothstep(0.56, 0.78, fbmPeriodic(u, v, 5, 5, 3, 331)) * (1 - grout);

        const baseStone = 0.56 + (blockRand - 0.5) * 0.11 + (stoneTex - 0.5) * 0.08 + (grit - 0.5) * 0.04;
        const groutLuma = 0.27;
        let r = lerp(groutLuma, baseStone * 0.98, grout);
        let g = lerp(groutLuma, baseStone * 1.0, grout);
        let b = lerp(groutLuma, baseStone * 1.01, grout);
        // Subtle tropical damp moss inside occasional joints
        r = lerp(r, 0.24, mossHint * 0.55);
        g = lerp(g, 0.34, mossHint * 0.55);
        b = lerp(b, 0.2, mossHint * 0.55);

        return {
          r,
          g,
          b,
          h: clamp01(grout * 0.25 + bevel * 0.6 + (stoneTex * 0.1 + grit * 0.05) * grout),
          rough: clamp01(lerp(0.95, 0.78 + (blockRand - 0.5) * 0.1 + (1 - stoneTex) * 0.1, grout)),
          ao: clamp01(0.45 + 0.55 * grout),
        };
      });

    case 'checkerPlaza':
      return generatePbrTextureSet(sz, 2.2, anisotropy, (u, v) => {
        // Exact 2x2 checker matching world-aligned CHECKER_TILE_PAIR_METERS (2.2m)
        const tx = Math.floor(u * 2);
        const ty = Math.floor(v * 2);
        const isDark = (tx + ty) % 2 === 0;
        const fx = (u * 2) % 1;
        const fy = (v * 2) % 1;
        // Sub-grid 2x2 ceramic slabs within each checker square (real campus ceramic tiles!)
        const sfx = (fx * 2) % 1;
        const sfy = (fy * 2) % 1;
        const edgeOuter = Math.min(Math.min(fx, 1 - fx), Math.min(fy, 1 - fy));
        const edgeInner = Math.min(Math.min(sfx, 1 - sfx), Math.min(sfy, 1 - sfy));
        const groutOuter = smoothstep(0.008, 0.028, edgeOuter);
        const groutInner = smoothstep(0.006, 0.02, edgeInner);
        const grout = Math.min(groutOuter, 0.45 + 0.55 * groutInner);
        const bevel = smoothstep(0.015, 0.055, edgeInner);

        const tileNoise = fbmPeriodic(u, v, 8, 8, 4, 347);
        const ceramicGrain = valueNoisePeriodic(u, v, 48, 48, 353);
        const wear = fbmPeriodic(u, v, 3, 3, 3, 359);

        const baseLight = isDark ? 0.49 : 0.78;
        const tileTone = baseLight + (tileNoise - 0.5) * 0.065 + (ceramicGrain - 0.5) * 0.025 - (1 - wear) * 0.045;
        const groutColor = 0.31;

        return {
          r: lerp(groutColor, tileTone * 0.985, grout),
          g: lerp(groutColor, tileTone * 1.0, grout),
          b: lerp(groutColor, tileTone * 1.02, grout),
          h: clamp01(grout * 0.35 + bevel * 0.55 + ceramicGrain * 0.06),
          // Ceramic plaza has crisp realistic satin sheen when angled toward sunlight!
          rough: clamp01(lerp(0.92, (isDark ? 0.44 : 0.38) + (1 - wear) * 0.22 + (1 - tileNoise) * 0.1, grout)),
          ao: clamp01(0.55 + 0.45 * grout),
        };
      });

    case 'redBrick':
      return generatePbrTextureSet(sz, 3.1, anisotropy, (u, v) => {
        const rows = 8;
        const cols = 4;
        const row = Math.floor(v * rows);
        const gx = u * cols + (row % 2) * 0.5;
        const gy = v * rows;
        const ix = Math.floor(gx);
        const iy = Math.floor(gy);
        const fx = gx - ix;
        const fy = gy - iy;

        const mortarX = smoothstep(0.018, 0.05, Math.min(fx, 1 - fx));
        const mortarY = smoothstep(0.04, 0.1, Math.min(fy, 1 - fy));
        const brickMask = mortarX * mortarY;

        const brickHash = hash2Periodic(ix, iy, cols, rows, 401);
        const brickHash2 = hash2Periodic(ix, iy, cols, rows, 419);
        const clayTex = fbmPeriodic(u, v, 14, 14, 4, 431);
        const pores = valueNoisePeriodic(u, v, 64, 64, 439);

        const br = 0.61 + (brickHash - 0.5) * 0.16 + (clayTex - 0.5) * 0.08;
        const bg = 0.295 + (brickHash2 - 0.5) * 0.09 + (clayTex - 0.5) * 0.05;
        const bb = 0.21 + (brickHash - 0.5) * 0.06 + (clayTex - 0.5) * 0.04;

        const mortar = 0.67 + (pores - 0.5) * 0.09;
        return {
          r: lerp(mortar * 1.01, br, brickMask),
          g: lerp(mortar * 0.96, bg, brickMask),
          b: lerp(mortar * 0.89, bb, brickMask),
          h: clamp01(0.18 + brickMask * (0.58 + clayTex * 0.16 + pores * 0.08)),
          rough: clamp01(lerp(0.95, 0.78 + (1 - clayTex) * 0.14, brickMask)),
          ao: clamp01(0.42 + 0.58 * brickMask),
        };
      });

    case 'terracottaRoof':
      return generatePbrTextureSet(sz, 3.4, anisotropy, (u, v) => {
        // Authentic Indonesian curved clay roof tiles (genteng)
        const cols = 10;
        const rows = 8;
        const gx = u * cols;
        const gy = v * rows;
        const ix = Math.floor(gx);
        const iy = Math.floor(gy);
        const fx = gx - ix;
        const fy = gy - iy;

        // S-wave curved profile across each tile + overlap shadow lip along each row
        const arch = Math.sin(fx * Math.PI);
        const overlapLip = smoothstep(0.0, 0.16, fy);
        const tileId = hash2Periodic(ix, iy, cols, rows, 503);
        const weather = fbmPeriodic(u, v, 6, 6, 4, 521);
        const dust = valueNoisePeriodic(u, v, 48, 48, 541);

        const sunBake = 0.86 + (tileId - 0.5) * 0.16 + (weather - 0.5) * 0.12;
        const shadowLip = 0.58 + 0.42 * overlapLip;
        const crestLight = 0.86 + 0.18 * arch;
        const factor = sunBake * shadowLip * crestLight;

        return {
          r: clamp01(0.56 * factor + (dust - 0.5) * 0.03),
          g: clamp01(0.265 * factor + (dust - 0.5) * 0.02),
          b: clamp01(0.195 * factor + (dust - 0.5) * 0.015),
          h: clamp01(0.15 + arch * 0.48 + (1 - fy) * 0.25 * overlapLip + dust * 0.08),
          rough: clamp01(0.68 + (1 - weather) * 0.2 + (1 - overlapLip) * 0.12),
          ao: clamp01(0.45 + 0.35 * overlapLip + 0.2 * arch),
        };
      });

    case 'darkRoofMetal':
      return generatePbrTextureSet(sz, 2.4, anisotropy, (u, v) => {
        const ribs = 14;
        const fx = (u * ribs) % 1;
        const rib = smoothstep(0.0, 0.15, fx) * (1 - smoothstep(0.85, 1.0, fx));
        const ridge = smoothstep(0.35, 0.5, fx) * (1 - smoothstep(0.5, 0.65, fx));
        const weather = fbmPeriodic(u, v, 5, 5, 4, 557);
        const micro = valueNoisePeriodic(u, v, 48, 48, 569);
        const luma = 0.185 + (weather - 0.5) * 0.055 + ridge * 0.045 - (1 - rib) * 0.035;
        return {
          r: luma * 0.94,
          g: luma * 1.0,
          b: luma * 1.07,
          h: clamp01(0.35 + rib * 0.32 + ridge * 0.25 + micro * 0.05),
          rough: clamp01(0.46 + (1 - weather) * 0.22 + (1 - rib) * 0.14),
          ao: clamp01(0.65 + 0.35 * rib),
        };
      });

    case 'warmWood':
    case 'darkWood': {
      const isDark = kind === 'darkWood';
      return generatePbrTextureSet(sz, 2.5, anisotropy, (u, v) => {
        const planks = 6;
        const plankIdx = Math.floor(v * planks);
        const fv = (v * planks) % 1;
        const plankGap = smoothstep(0.015, 0.055, Math.min(fv, 1 - fv));
        const plankSeed = hash2Periodic(plankIdx, 0, planks, 1, isDark ? 613 : 601);

        // Domain-warped wood growth rings elongated along U
        const warp = fbmPeriodic(u + plankSeed, v, 3, 6, 4, isDark ? 631 : 619);
        const fibers = fbmPeriodic(u, v, 4, 48, 3, isDark ? 643 : 641);
        const ringVal = Math.sin((v * 26.0 + warp * 9.5 + plankSeed * 12.0) * Math.PI);
        const ring = 0.5 + 0.5 * ringVal;
        const pore = valueNoisePeriodic(u, v, 16, 96, 653);

        const plankTone = 0.88 + (plankSeed - 0.5) * 0.18;
        const grainShade = (0.82 + ring * 0.22 + (fibers - 0.5) * 0.14) * plankTone * (0.45 + 0.55 * plankGap);

        const br = isDark ? 0.31 : 0.62;
        const bg = isDark ? 0.22 : 0.425;
        const bb = isDark ? 0.155 : 0.26;
        return {
          r: br * grainShade,
          g: bg * grainShade,
          b: bb * grainShade,
          h: clamp01(plankGap * (0.35 + ring * 0.3 + fibers * 0.25 + pore * 0.1)),
          rough: clamp01(lerp(0.92, (isDark ? 0.64 : 0.58) + (1 - ring) * 0.18 + (1 - fibers) * 0.1, plankGap)),
          ao: clamp01(0.45 + 0.55 * plankGap),
        };
      });
    }

    case 'barkBanyan':
      return generatePbrTextureSet(sz, 3.8, anisotropy, (u, v) => {
        // Deeply furrowed tropical bark with vertical gnarled crevices & mossy hints
        const warp = fbmPeriodic(u, v, 4, 3, 3, 701);
        const ridge = fbmPeriodic(u + warp * 0.14, v * 0.5, 16, 4, 4, 719);
        const furrow = smoothstep(0.24, 0.68, ridge);
        const roughBark = fbmPeriodic(u, v, 32, 16, 3, 733);
        const moss = smoothstep(0.62, 0.82, fbmPeriodic(u, v, 5, 5, 3, 743)) * (1 - furrow * 0.55);

        const shade = 0.46 + furrow * 0.54 + (roughBark - 0.5) * 0.16;
        let r = 0.36 * shade;
        let g = 0.285 * shade;
        let b = 0.22 * shade;
        r = lerp(r, 0.21, moss * 0.52);
        g = lerp(g, 0.32, moss * 0.52);
        b = lerp(b, 0.15, moss * 0.52);

        return {
          r,
          g,
          b,
          h: clamp01(furrow * 0.72 + roughBark * 0.28),
          rough: clamp01(0.86 + (1 - furrow) * 0.12),
          ao: clamp01(0.38 + 0.62 * furrow),
        };
      });

    case 'barkPalm':
      return generatePbrTextureSet(sz, 3.2, anisotropy, (u, v) => {
        // Horizontal ringed leaf-scar ridges on tall tropical palm trunks
        const rings = 12;
        const wobble = (fbmPeriodic(u, v, 4, 4, 3, 761) - 0.5) * 0.18;
        const rv = ((v + wobble * 0.08) * rings) % 1;
        const scar = smoothstep(0.0, 0.22, rv) * (1 - smoothstep(0.82, 1.0, rv));
        const fiber = fbmPeriodic(u, v, 24, 8, 4, 773);
        const lichen = smoothstep(0.64, 0.86, fbmPeriodic(u, v, 6, 6, 3, 787));

        const shade = (0.64 + scar * 0.36) * (0.85 + (fiber - 0.5) * 0.28);
        let r = 0.51 * shade;
        let g = 0.45 * shade;
        let b = 0.37 * shade;
        r = lerp(r, 0.62, lichen * 0.25);
        g = lerp(g, 0.64, lichen * 0.28);
        b = lerp(b, 0.54, lichen * 0.22);

        return {
          r,
          g,
          b,
          h: clamp01(scar * 0.68 + fiber * 0.32),
          rough: clamp01(0.84 + (1 - scar) * 0.12),
          ao: clamp01(0.48 + 0.52 * scar),
        };
      });

    case 'foliageCanopy':
      return generatePbrTextureSet(sz, 3.3, anisotropy, (u, v) => {
        // Overlapping crisp tropical leaves with waxy cuticle specular variation & deep leaf-gap AO
        const layerA = worleyPeriodic(u, v, 10, 10, 811);
        const layerB = worleyPeriodic(u + 0.31, v + 0.47, 16, 16, 823);
        const macro = fbmPeriodic(u, v, 4, 4, 3, 829);

        const leafA = 1 - smoothstep(0.08, 0.62, layerA.f1);
        const leafB = 1 - smoothstep(0.05, 0.58, layerB.f1);
        const combined = Math.max(leafA, leafB * 0.92);
        const depthGap = smoothstep(0.12, 0.72, combined);
        const hueShift = layerA.cellId * 0.55 + layerB.cellId * 0.45;
        // Midrib vein highlight inside each leaf cluster
        const vein = Math.exp(-Math.abs(layerA.f2 - layerA.f1 - 0.18) * 14.0) * 0.14;

        // Neutral-bright rich green base so material.color tints naturally for dark/mid/palm/pine varieties
        const bright = 0.48 + depthGap * 0.52 + (macro - 0.5) * 0.18 + vein;
        return {
          r: clamp01((0.56 + hueShift * 0.22) * bright),
          g: clamp01((0.78 + hueShift * 0.16) * bright),
          b: clamp01((0.46 + (1 - hueShift) * 0.14) * bright),
          h: clamp01(combined * 0.8 + vein * 0.4 + macro * 0.15),
          // Tropical leaves have a natural waxy cuticle glint!
          rough: clamp01(0.46 + (1 - depthGap) * 0.36 + (1 - hueShift) * 0.12),
          ao: clamp01(0.32 + 0.68 * depthGap),
        };
      });

    case 'tropicalLawn':
      return generatePbrTextureSet(sz, 2.8, anisotropy, (u, v) => {
        // High-detail seamless tropical grass lawn designed to multiply cleanly with grassMat.color
        const macro = fbmPeriodic(u, v, 3, 3, 4, 853);
        const tufts = worleyPeriodic(u, v, 14, 14, 863);
        const blades = fbmPeriodic(u, v, 42, 42, 3, 877);
        const fine = valueNoisePeriodic(u, v, 96, 96, 883);
        const soilPatch = smoothstep(0.68, 0.88, macro) * smoothstep(0.45, 0.85, tufts.f1);

        const bladeHeight = clamp01(blades * 0.55 + fine * 0.35 + (1 - tufts.f1) * 0.25);
        // Keep base near bright white-green (~0.85..1.05) so grassMat.color tinting stays vibrant & true!
        const luma = 0.78 + bladeHeight * 0.28 + (macro - 0.5) * 0.16;
        let r = luma * (0.93 + (1 - blades) * 0.08);
        let g = luma * (1.03 + blades * 0.05);
        let b = luma * (0.86 + (1 - macro) * 0.06);
        // Subtle earthy soil speckle peeking between grass tufts
        r = lerp(r, 0.68, soilPatch * 0.42);
        g = lerp(g, 0.58, soilPatch * 0.42);
        b = lerp(b, 0.44, soilPatch * 0.42);

        return {
          r: clamp01(r),
          g: clamp01(g),
          b: clamp01(b),
          h: clamp01(bladeHeight * (1 - soilPatch * 0.45)),
          rough: clamp01(0.74 + (1 - bladeHeight) * 0.2 + soilPatch * 0.12),
          ao: clamp01(0.62 + 0.38 * bladeHeight),
        };
      });

    case 'stoneSlab':
      return generatePbrTextureSet(sz, 3.2, anisotropy, (u, v) => {
        const rock = fbmPeriodic(u, v, 5, 5, 5, 907);
        const fracture = worleyPeriodic(u, v, 6, 6, 919);
        const crack = smoothstep(0.015, 0.09, fracture.f2 - fracture.f1);
        const speckle = valueNoisePeriodic(u, v, 64, 64, 929);
        const moss = smoothstep(0.65, 0.85, rock) * (1 - crack * 0.65);

        const luma = (0.58 + (rock - 0.5) * 0.2 + (speckle - 0.5) * 0.08) * (0.68 + 0.32 * crack);
        let r = luma * 0.99;
        let g = luma * 1.0;
        let b = luma * 1.01;
        r = lerp(r, 0.25, moss * 0.55);
        g = lerp(g, 0.38, moss * 0.55);
        b = lerp(b, 0.2, moss * 0.55);

        return {
          r,
          g,
          b,
          h: clamp01((rock * 0.62 + speckle * 0.18 + (1 - fracture.f1) * 0.2) * (0.55 + 0.45 * crack)),
          rough: clamp01(0.76 + (1 - rock) * 0.18 + moss * 0.1),
          ao: clamp01(0.5 + 0.5 * crack),
        };
      });

    case 'pedestrianBlock':
      return generatePbrTextureSet(sz, 2.85, anisotropy, (u, v) => {
        const cols = 4;
        const rows = 8;
        const row = Math.floor(v * rows);
        const gx = u * cols + (row % 2) * 0.5;
        const gy = v * rows;
        const ix = Math.floor(gx);
        const iy = Math.floor(gy);
        const fx = gx - ix;
        const fy = gy - iy;

        const edge = Math.min(Math.min(fx, 1 - fx), Math.min(fy, 1 - fy) * 0.65);
        const joint = smoothstep(0.02, 0.055, edge);
        const bevel = smoothstep(0.035, 0.11, edge);
        const id = hash2Periodic(ix, iy, cols, rows, 947);
        const grain = fbmPeriodic(u, v, 18, 18, 3, 953);

        const tone = 0.72 + (id - 0.5) * 0.12 + (grain - 0.5) * 0.07;
        return {
          r: lerp(0.38, tone * 1.0, joint),
          g: lerp(0.36, tone * 0.97, joint),
          b: lerp(0.32, tone * 0.91, joint),
          h: clamp01(joint * 0.25 + bevel * 0.62 + grain * 0.12),
          rough: clamp01(lerp(0.95, 0.8 + (1 - grain) * 0.12, joint)),
          ao: clamp01(0.48 + 0.52 * joint),
        };
      });

    case 'windowGlass':
      return generatePbrTextureSet(sz, 0.9, anisotropy, (u, v) => {
        // Architectural reflective glass with subtle interior floor-slab depth & horizontal blinds
        const mullionX = smoothstep(0.015, 0.038, Math.min(u, 1 - u));
        const mullionMid = smoothstep(0.01, 0.028, Math.abs(u - 0.5));
        const mullionY = smoothstep(0.018, 0.042, Math.min(v, 1 - v));
        const frame = Math.min(Math.min(mullionX, mullionMid), mullionY);

        // Subtle interior venetian blinds & warm-cool interior room depth
        const blinds = 0.88 + 0.12 * Math.sin(v * Math.PI * 26.0);
        const roomGlow = smoothstep(0.15, 0.78, v) * 0.28;
        const paneNoise = fbmPeriodic(u, v, 3, 3, 2, 977);
        const glassDepth = (0.65 + roomGlow + (paneNoise - 0.5) * 0.16) * blinds;

        const gr = 0.18 * glassDepth;
        const gg = 0.31 * glassDepth;
        const gb = 0.44 * glassDepth;

        return {
          r: lerp(0.12, gr, frame),
          g: lerp(0.14, gg, frame),
          b: lerp(0.17, gb, frame),
          h: clamp01(lerp(0.85, 0.48 + (paneNoise - 0.5) * 0.04, frame)),
          rough: clamp01(lerp(0.58, 0.09 + (1 - paneNoise) * 0.05, frame)),
          ao: clamp01(0.7 + 0.3 * frame),
        };
      });

    case 'frostedDoorBlue':
      return generatePbrTextureSet(sz, 1.0, anisotropy, (u, v) => {
        // Opaque architectural frosted blue glass door (strictly compatible with matte door test: roughness >= 0.72)
        const borderX = smoothstep(0.025, 0.06, Math.min(u, 1 - u));
        const borderY = smoothstep(0.025, 0.06, Math.min(v, 1 - v));
        const midTransom = smoothstep(0.012, 0.032, Math.abs(v - 0.48));
        const glassMask = Math.min(borderX, Math.min(borderY, midTransom));

        const frost = fbmPeriodic(u, v, 14, 14, 3, 991);
        const vertGrad = 0.88 + 0.2 * v;
        const gr = 0.35 * vertGrad + (frost - 0.5) * 0.04;
        const gg = 0.56 * vertGrad + (frost - 0.5) * 0.04;
        const gb = 0.71 * vertGrad + (frost - 0.5) * 0.04;

        return {
          r: lerp(0.24, gr, glassMask),
          g: lerp(0.32, gg, glassMask),
          b: lerp(0.39, gb, glassMask),
          h: clamp01(lerp(0.8, 0.45 + frost * 0.08, glassMask)),
          rough: clamp01(lerp(0.76, 0.8 + (1 - frost) * 0.08, glassMask)),
          ao: clamp01(0.75 + 0.25 * glassMask),
        };
      });

    case 'soilMulch':
      return generatePbrTextureSet(sz, 3.4, anisotropy, (u, v) => {
        const clods = worleyPeriodic(u, v, 16, 16, 1009);
        const soil = fbmPeriodic(u, v, 10, 10, 4, 1021);
        const grit = valueNoisePeriodic(u, v, 64, 64, 1031);
        const leafFleck = smoothstep(0.84, 0.93, grit);
        const shade = 0.55 + (1 - clods.f1) * 0.35 + (soil - 0.5) * 0.22;
        return {
          r: lerp(0.26 * shade, 0.42, leafFleck * 0.45),
          g: lerp(0.2 * shade, 0.31, leafFleck * 0.45),
          b: lerp(0.145 * shade, 0.18, leafFleck * 0.45),
          h: clamp01((1 - clods.f1) * 0.55 + soil * 0.3 + grit * 0.15),
          rough: clamp01(0.88 + (1 - soil) * 0.1),
          ao: clamp01(0.45 + 0.55 * (1 - clods.f1)),
        };
      });

    case 'pondBed':
      return generatePbrTextureSet(sz, 2.9, anisotropy, (u, v) => {
        const pebbles = worleyPeriodic(u, v, 12, 12, 1049);
        const silt = fbmPeriodic(u, v, 6, 6, 4, 1061);
        const pebbleRim = smoothstep(0.02, 0.14, pebbles.f2 - pebbles.f1);
        const tone = 0.22 + pebbles.cellId * 0.18 + (silt - 0.5) * 0.09;
        return {
          r: tone * 0.65 * (0.55 + 0.45 * pebbleRim),
          g: tone * 0.95 * (0.55 + 0.45 * pebbleRim),
          b: tone * 0.85 * (0.55 + 0.45 * pebbleRim),
          h: clamp01(pebbleRim * 0.72 + silt * 0.28),
          rough: 0.92,
          ao: clamp01(0.45 + 0.55 * pebbleRim),
        };
      });

    case 'lilyPad':
      return generatePbrTextureSet(sz, 2.2, anisotropy, (u, v) => {
        const cx = u - 0.5;
        const cy = v - 0.5;
        const rDist = Math.hypot(cx, cy) * 2.0;
        const angle = Math.atan2(cy, cx);
        const radialVeins = Math.pow(0.5 + 0.5 * Math.cos(angle * 16.0), 6.0);
        const subtle = fbmPeriodic(u, v, 6, 6, 3, 1091);
        const rimDark = smoothstep(0.78, 1.0, rDist) * 0.18;
        const shade = 0.82 + radialVeins * 0.2 + (subtle - 0.5) * 0.12 - rimDark;
        return {
          r: clamp01(0.21 * shade),
          g: clamp01(0.47 * shade),
          b: clamp01(0.22 * shade),
          h: clamp01(0.45 + radialVeins * 0.35 + subtle * 0.15),
          rough: clamp01(0.44 + (1 - radialVeins) * 0.16),
          ao: clamp01(0.75 + 0.25 * (1 - rimDark)),
        };
      });
  }
}

export function getPbrTextureSet(
  kind: PbrMaterialKind,
  anisotropy = 4,
): PbrTextureSet {
  const existing = pbrCache.get(kind);
  if (existing) return existing;
  const created = buildPbrKind(kind, anisotropy);
  pbrCache.set(kind, created);
  return created;
}

/**
 * Clones a cached texture with custom repeat factors (shares underlying image data buffer -> zero extra RAM!).
 */
function cloneWithRepeat(
  tex: THREE.DataTexture,
  repeatX: number,
  repeatY: number,
  anisotropy?: number,
): THREE.DataTexture {
  if (repeatX === 1 && repeatY === 1) return tex;
  const cloned = tex.clone();
  cloned.wrapS = THREE.RepeatWrapping;
  cloned.wrapT = THREE.RepeatWrapping;
  cloned.repeat.set(repeatX, repeatY);
  if (anisotropy !== undefined) cloned.anisotropy = Math.max(1, anisotropy);
  cloned.needsUpdate = true;
  return cloned;
}

export interface CreatePbrMaterialOptions {
  kind: PbrMaterialKind;
  color?: THREE.ColorRepresentation;
  repeatX?: number;
  repeatY?: number;
  normalScale?: number;
  roughness?: number;
  metalness?: number;
  envMapIntensity?: number;
  anisotropy?: number;
  weatheringHeight?: number; // Enables world-space ground-contact AO/damp weathering
  side?: THREE.Side;
  polygonOffset?: boolean;
  polygonOffsetFactor?: number;
  polygonOffsetUnits?: number;
}

/**
 * Creates a full photorealistic MeshStandardMaterial backed by procedural seamless
 * Albedo + Normal + Roughness maps, with optional world-space architectural weathering.
 */
export function createPbrStandardMaterial(
  opts: CreatePbrMaterialOptions,
): THREE.MeshStandardMaterial {
  const aniso = opts.anisotropy ?? 4;
  const set = getPbrTextureSet(opts.kind, aniso);
  const rx = opts.repeatX ?? 1;
  const ry = opts.repeatY ?? 1;
  const ns = opts.normalScale ?? 1.0;

  const mat = new THREE.MeshStandardMaterial({
    color: opts.color ?? 0xffffff,
    map: cloneWithRepeat(set.map, rx, ry, aniso),
    normalMap: cloneWithRepeat(set.normalMap, rx, ry, aniso),
    normalScale: new THREE.Vector2(ns, ns),
    roughnessMap: cloneWithRepeat(set.roughnessMap, rx, ry, aniso),
    roughness: opts.roughness ?? 1.0,
    metalness: opts.metalness ?? 0.0,
    envMapIntensity: opts.envMapIntensity ?? 0.9,
    side: opts.side ?? THREE.FrontSide,
    polygonOffset: opts.polygonOffset ?? false,
    polygonOffsetFactor: opts.polygonOffsetFactor ?? 0,
    polygonOffsetUnits: opts.polygonOffsetUnits ?? 0,
  });

  if (opts.weatheringHeight && opts.weatheringHeight > 0) {
    applyArchitecturalWeathering(mat, opts.weatheringHeight);
  }

  return mat;
}

/**
 * Creates a realistic sky-reflecting architectural window material (MeshPhysicalMaterial)
 * with subtle interior depth blinds & crisp clearcoat sky reflection.
 * NOTE: Do NOT use on `doorRole === 'panel'` building doors (which require opaque matte MeshStandardMaterial).
 */
export function createArchitecturalGlassMaterial(
  tintHex: number,
  anisotropy = 4,
  repeatX = 1,
  repeatY = 1,
): THREE.MeshPhysicalMaterial {
  const set = getPbrTextureSet('windowGlass', anisotropy);
  return new THREE.MeshPhysicalMaterial({
    color: tintHex,
    map: cloneWithRepeat(set.map, repeatX, repeatY, anisotropy),
    normalMap: cloneWithRepeat(set.normalMap, repeatX, repeatY, anisotropy),
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughnessMap: cloneWithRepeat(set.roughnessMap, repeatX, repeatY, anisotropy),
    roughness: 0.14,
    metalness: 0.12,
    reflectivity: 0.95,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.55,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
  });
}

/**
 * Creates an opaque, flicker-free architectural frosted-blue door material
 * that looks tactile and realistic while strictly passing all building-door invariants:
 * transparent=false, opacity=1.0, depthWrite=true, metalness=0.0, roughness>=0.72.
 */
export function createRealisticDoorPanelMaterial(
  anisotropy = 4,
): THREE.MeshStandardMaterial {
  const set = getPbrTextureSet('frostedDoorBlue', anisotropy);
  return new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: set.map,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.76,
    metalness: 0.0,
    envMapIntensity: 0.25,
    transparent: false,
    opacity: 1.0,
    depthWrite: true,
  });
}

// ============================================================================
// GPU Shaders: Architectural Ground-Contact Weathering, Foliage Wind + SSS,
// Macro Ground Variation, and Flow-Map / Caustics Pond Water
// ============================================================================

/**
 * Injects world-space ground-contact AO/damp weathering & subtle macro plaster variation
 * so large campus facades feel naturally grounded and never look repetitively tiled.
 */
export function applyArchitecturalWeathering(
  mat: THREE.MeshStandardMaterial,
  weatherHeight = 1.15,
): void {
  const key = `arch-weather-${weatherHeight.toFixed(2)}`;
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWeatherHeight = { value: weatherHeight };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vArchWorldPos;
        varying vec3 vArchWorldNormal;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vArchWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vArchWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWeatherHeight;
        varying vec3 vArchWorldPos;
        varying vec3 vArchWorldNormal;
        float archHash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        float archNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(archHash21(i), archHash21(i + vec2(1.0, 0.0)), u.x),
            mix(archHash21(i + vec2(0.0, 1.0)), archHash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          // Macro non-repeating plaster/concrete weathering variation across world coordinates
          float macroN = archNoise(vArchWorldPos.xz * 0.14 + vec2(vArchWorldPos.y * 0.18, 0.0));
          float fineStreak = archNoise(vec2((vArchWorldPos.x + vArchWorldPos.z) * 0.85, vArchWorldPos.y * 0.12));
          // Ground-contact damp splash & ambient occlusion darkening near Y = 0
          float wallVertical = 1.0 - abs(vArchWorldNormal.y);
          float baseAO = 1.0 - smoothstep(0.0, uWeatherHeight, max(vArchWorldPos.y, 0.0));
          float splashMask = baseAO * wallVertical * (0.55 + 0.45 * fineStreak);
          // Subtle rain streak toning + grounded base shading
          float macroTone = 0.93 + macroN * 0.11 - (1.0 - fineStreak) * 0.035 * wallVertical;
          diffuseColor.rgb *= macroTone * (1.0 - splashMask * 0.24);
        }`,
      );
  };
}

/**
 * Injects large-scale non-repeating tropical lawn macro-variation so the 520m campus ground
 * breaks up tile repetition from both third-person and high Top-Down 3D views.
 */
export function applyWorldGroundMacroShader(
  mat: THREE.MeshStandardMaterial,
): void {
  mat.customProgramCacheKey = () => 'world-ground-macro-v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vGroundWorldPos;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vGroundWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vGroundWorldPos;
        float gHash(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        float gNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(gHash(i), gHash(i + vec2(1.0, 0.0)), u.x),
            mix(gHash(i + vec2(0.0, 1.0)), gHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          // Multi-scale non-repeating world-space grass/meadow patch variation (eliminates aerial tiling!)
          float macroA = gNoise(vGroundWorldPos.xz * 0.028);
          float macroB = gNoise(vGroundWorldPos.xz * 0.095 + vec2(13.7, 5.2));
          float macroC = gNoise(vec2(
            vGroundWorldPos.x * 0.24 + vGroundWorldPos.z * 0.15,
            -vGroundWorldPos.x * 0.15 + vGroundWorldPos.z * 0.24
          ));
          float patchMix = macroA * 0.52 + macroB * 0.30 + macroC * 0.18;
          vec3 lushShift = mix(vec3(0.80, 0.88, 0.78), vec3(1.12, 1.07, 0.90), patchMix);
          // Smoothly blend distant lawn texture contrast into natural macro meadow color to prevent moire
          float camD = length(cameraPosition - vGroundWorldPos);
          float distBlend = smoothstep(45.0, 145.0, camD);
          vec3 avgGrass = vec3(dot(diffuseColor.rgb, vec3(0.30, 0.55, 0.15))) * vec3(0.92, 1.06, 0.84);
          diffuseColor.rgb = mix(diffuseColor.rgb, avgGrass, distBlend * 0.42) * lushShift;
        }`,
      );
  };
}

export interface FoliageShaderOptions {
  swayAmp?: number;
  swayFreq?: number;
  sssStrength?: number;
  colorVariation?: number;
}

/**
 * Applies tropical wind sway + warm backlit Subsurface Scattering (SSS) + per-cluster hue variation
 * to foliage MeshStandardMaterials. Preserved safely via userData.foliageShaderOpts so cloned
 * camera-fade materials can be re-hooked automatically.
 */
export function applyFoliageRealismShader(
  mat: THREE.MeshStandardMaterial,
  opts: FoliageShaderOptions = {},
): void {
  const swayAmp = opts.swayAmp ?? 0.075;
  const swayFreq = opts.swayFreq ?? 1.45;
  const sssStrength = opts.sssStrength ?? 0.34;
  const colorVariation = opts.colorVariation ?? 0.14;

  mat.userData.foliageShaderOpts = { swayAmp, swayFreq, sssStrength, colorVariation };
  const cacheKey = `foliage-realism-${swayAmp.toFixed(3)}-${swayFreq.toFixed(2)}-${sssStrength.toFixed(2)}`;
  mat.customProgramCacheKey = () => cacheKey;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = SHARED_REALISM_UNIFORMS.uTime;
    shader.uniforms.uWindStrength = SHARED_REALISM_UNIFORMS.uWindStrength;
    shader.uniforms.uSunDir = SHARED_REALISM_UNIFORMS.uSunDir;
    shader.uniforms.uSunColor = SHARED_REALISM_UNIFORMS.uSunColor;
    shader.uniforms.uSwayAmp = { value: swayAmp };
    shader.uniforms.uSwayFreq = { value: swayFreq };
    shader.uniforms.uSssStrength = { value: sssStrength };
    shader.uniforms.uColorVar = { value: colorVariation };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWindStrength;
        uniform float uSwayAmp;
        uniform float uSwayFreq;
        varying vec3 vFolWorldPos;
        varying vec3 vFolWorldNormal;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 folWp0 = modelMatrix * vec4(transformed, 1.0);
        float heightWeight = clamp((folWp0.y - 0.35) * 0.28, 0.0, 1.35);
        float phase = folWp0.x * 0.37 + folWp0.z * 0.43 + folWp0.y * 0.65;
        float gust = sin(uTime * uSwayFreq + phase) * 0.72 + cos(uTime * (uSwayFreq * 1.73) - phase * 1.3) * 0.28;
        float flutter = sin(uTime * 3.4 + phase * 3.1) * 0.22;
        float disp = (gust + flutter) * uSwayAmp * uWindStrength * heightWeight;
        transformed.x += disp;
        transformed.z += disp * 0.58;
        transformed.y += abs(flutter) * uSwayAmp * 0.25 * uWindStrength * heightWeight;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vFolWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vFolWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSssStrength;
        uniform float uColorVar;
        varying vec3 vFolWorldPos;
        varying vec3 vFolWorldNormal;
        float folHash(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          // Organic per-cluster tonal & canopy-height variation (warmer sunlit crown tips, richer deep interior)
          float patchVar = folHash(floor(vFolWorldPos.xz * 0.45));
          float topSunTint = smoothstep(-0.35, 0.85, vFolWorldNormal.y);
          vec3 crownTint = mix(vec3(0.72, 0.79, 0.74), vec3(1.14, 1.12, 0.88), topSunTint);
          vec3 speciesVar = mix(vec3(0.90, 0.96, 0.88), vec3(1.10, 1.04, 0.90), patchVar);
          diffuseColor.rgb *= mix(vec3(1.0), crownTint * speciesVar, clamp(uColorVar * 4.2, 0.25, 0.85));
        }`,
      )
      .replace(
        '#include <dithering_fragment>',
        `{
          // View-dependent warm Subsurface Scattering (sunlight transmitting through tropical leaves)
          vec3 viewDirW = normalize(cameraPosition - vFolWorldPos);
          vec3 sunDirW = normalize(uSunDir);
          float backLight = pow(clamp(dot(viewDirW, -sunDirW), 0.0, 1.0), 3.0);
          float rimLift = pow(1.0 - abs(dot(normalize(vFolWorldNormal), viewDirW)), 2.0);
          float sunUp = smoothstep(-0.1, 0.65, dot(normalize(vFolWorldNormal), sunDirW) * 0.5 + 0.5);
          vec3 sssTint = vec3(0.36, 0.54, 0.14) * uSunColor;
          gl_FragColor.rgb += sssTint * (backLight * 0.58 + rimLift * 0.22 * sunUp) * uSssStrength * diffuseColor.rgb;
        }
        #include <dithering_fragment>`,
      );
  };
}

/**
 * Helper to create a rich foliage MeshStandardMaterial with seamless leaf PBR maps,
 * waxy cuticle roughness, and animated wind + subsurface scattering shader.
 */
export function createRealisticFoliageMaterial(
  colorHex: number,
  anisotropy = 4,
  opts?: FoliageShaderOptions & { repeat?: number; side?: THREE.Side },
): THREE.MeshStandardMaterial {
  const rep = opts?.repeat ?? 2.2;
  const mat = createPbrStandardMaterial({
    kind: 'foliageCanopy',
    color: colorHex,
    repeatX: rep,
    repeatY: rep,
    normalScale: 1.45,
    roughness: 0.92,
    envMapIntensity: 0.72,
    anisotropy,
    side: opts?.side ?? THREE.FrontSide,
  });
  applyFoliageRealismShader(mat, opts);
  return mat;
}

/**
 * Creates an organically vertex-displaced foliage cluster geometry (smooth rounded multi-lobe
 * leaf silhouette instead of sharp low-poly dodecahedron facets).
 */
export function createOrganicCanopyGeometry(
  radius: number,
  detail = 2,
  seed = 17,
  roughnessAmp = 0.17,
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();
    // Multi-harmonic organic lobing + leaf-bunch displacement
    const lobeA =
      Math.sin(dir.x * 4.2 + seed * 1.1) *
      Math.cos(dir.y * 3.8 - seed * 0.7) *
      Math.sin(dir.z * 4.5 + seed * 0.4);
    const lobeB =
      Math.cos(dir.x * 8.5 - dir.z * 7.2 + seed * 2.3) *
      Math.sin(dir.y * 7.8 + seed * 1.7);
    const disp = 1.0 + lobeA * roughnessAmp + lobeB * (roughnessAmp * 0.42);
    // Slightly flatten bottom of canopy naturally so foliage rests naturally over branches
    const ySquash = dir.y < 0 ? 0.86 : 1.0;
    pos.setXYZ(i, v.x * disp, v.y * disp * ySquash, v.z * disp);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a displaced natural boulder geometry with craggy faceted rock faces.
 */
export function createDisplacedRockGeometry(
  radius: number,
  seed = 41,
): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const d = v.clone().normalize();
    const n1 = Math.sin(d.x * 3.7 + seed) * Math.cos(d.y * 4.1 - seed * 0.6) * Math.sin(d.z * 3.4 + seed * 1.3);
    const n2 = Math.cos(d.x * 7.4 - d.y * 6.2 + seed * 2.1) * 0.35;
    const scale = 1.0 + n1 * 0.24 + n2 * 0.1;
    pos.setXYZ(i, v.x * scale, v.y * scale, v.z * scale);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a photorealistic Flow-Map Distorted Pond Water material with:
 * - Multi-scale animated ripples & analytical normal perturbation
 * - Fresnel sky reflection boost + crisp specular sun sparkle
 * - Animated sunlit Voronoi-style underwater caustics
 * - Soft concentric shoreline foam & depth absorption from center to rim
 */
export function createRealisticPondWaterMaterial(
  pondRadius: number,
): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x226e7c,
    roughness: 0.08,
    metalness: 0.05,
    reflectivity: 0.96,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.65,
    transparent: true,
    opacity: 0.86,
  });

  mat.customProgramCacheKey = () => 'realistic-pond-water-v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = SHARED_REALISM_UNIFORMS.uTime;
    shader.uniforms.uSunDir = SHARED_REALISM_UNIFORMS.uSunDir;
    shader.uniforms.uSunColor = SHARED_REALISM_UNIFORMS.uSunColor;
    shader.uniforms.uSkyColor = SHARED_REALISM_UNIFORMS.uSkyColor;
    shader.uniforms.uPondRadius = { value: pondRadius };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        varying vec3 vPondWorldPos;
        varying vec2 vPondLocalXZ;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vPondLocalXZ = position.xz;
        float rDist = length(position.xz);
        // Gentle real-time vertex wave displacement
        float waveY =
          sin(position.x * 2.6 + uTime * 1.45) * 0.011 +
          cos(position.z * 3.1 - uTime * 1.18) * 0.009 +
          sin(rDist * 4.8 - uTime * 1.9) * 0.006;
        transformed.y += waveY;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vPondWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyColor;
        uniform float uPondRadius;
        varying vec3 vPondWorldPos;
        varying vec2 vPondLocalXZ;

        float pondCausticLayer(vec2 p, float t) {
          vec2 uv = p;
          float a = sin(uv.x * 3.1 + t * 0.9 + sin(uv.y * 2.4 - t * 0.6));
          float b = cos(uv.y * 3.5 - t * 0.8 + cos(uv.x * 2.8 + t * 0.7));
          float c = sin((uv.x + uv.y) * 2.3 + t * 1.1);
          float v = abs(a + b + c) / 3.0;
          return pow(1.0 - clamp(v, 0.0, 1.0), 4.0);
        }`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          float rNorm = clamp(length(vPondLocalXZ) / max(uPondRadius, 0.1), 0.0, 1.0);
          // Swirling flow-map distortion coordinates
          vec2 swirlDir = vec2(-vPondLocalXZ.y, vPondLocalXZ.x) * 0.16;
          vec2 flowP1 = vPondLocalXZ * 1.45 + swirlDir * sin(uTime * 0.35) + vec2(uTime * 0.22, -uTime * 0.16);
          vec2 flowP2 = vPondLocalXZ * 2.25 - swirlDir * cos(uTime * 0.28) + vec2(-uTime * 0.17, uTime * 0.24);

          // Dual-layer sunlit caustics shimmering across pond water
          float c1 = pondCausticLayer(flowP1, uTime);
          float c2 = pondCausticLayer(flowP2, uTime * 1.15);
          float caustics = clamp((c1 * 0.6 + c2 * 0.55) * (1.0 - rNorm * 0.35), 0.0, 1.0);

          // Depth absorption: clear emerald-teal near shallow stone rim -> deep rich teal at center
          vec3 shallowCol = vec3(0.14, 0.44, 0.42);
          vec3 deepCol = vec3(0.035, 0.165, 0.215);
          vec3 waterBase = mix(deepCol, shallowCol, smoothstep(0.32, 0.96, rNorm));

          // Delicate shoreline meniscus foam around rim
          float edgeWave = sin(atan(vPondLocalXZ.y, vPondLocalXZ.x) * 14.0 + uTime * 1.6) * 0.025;
          float shoreFoam = smoothstep(0.89 + edgeWave, 0.99, rNorm) * 0.42;

          // View Fresnel sky reflection tint
          vec3 vDir = normalize(cameraPosition - vPondWorldPos);
          float fresnel = pow(1.0 - clamp(vDir.y, 0.0, 1.0), 3.2);

          vec3 col = waterBase + uSunColor * caustics * 0.22;
          col = mix(col, uSkyColor * 0.85, fresnel * 0.46);
          col = mix(col, vec3(0.86, 0.94, 0.93), shoreFoam);

          diffuseColor.rgb = col;
          diffuseColor.a = mix(0.88, 0.72, smoothstep(0.55, 0.98, rNorm)) + shoreFoam * 0.22;
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          // Multi-harmonic animated surface ripple normals (flow-map distorted)
          vec2 p = vPondLocalXZ;
          float r = length(p);
          float t = uTime;
          float dx =
            cos(p.x * 3.8 + t * 1.7 + sin(p.y * 2.5)) * 0.075 +
            cos(p.x * 6.5 - p.y * 4.2 - t * 2.1) * 0.045 +
            cos(r * 5.2 - t * 2.0) * (p.x / (r + 0.05)) * 0.04;
          float dz =
            cos(p.y * 4.1 - t * 1.5 + cos(p.x * 2.7)) * 0.075 +
            sin(p.x * 4.6 + p.y * 6.1 + t * 1.9) * 0.045 +
            cos(r * 5.2 - t * 2.0) * (p.y / (r + 0.05)) * 0.04;
          vec3 tx = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
          vec3 tz = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
          normal = normalize(normal - tx * dx - tz * dz);
        }`,
      );
  };

  return mat;
}
