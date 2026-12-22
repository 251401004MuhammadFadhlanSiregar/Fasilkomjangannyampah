import * as THREE from 'three';
import {
  S,
  type BuildingRect,
  type DeskPlacement,
  type SouthDitchBridge,
  type SouthDitchSegment,
  type TrimmedHedgeSegment,
} from './worldData';
import {
  DITCH_WATER_FLOW_DIRECTION,
  DITCH_WATER_FLOW_SPEED,
  DITCH_WATER_TILE_WORLD_LENGTH,
} from './rules';
import {
  applyFoliageRealismShader,
  createArchitecturalGlassMaterial,
  createDisplacedRockGeometry,
  createOrganicCanopyGeometry,
  createPbrStandardMaterial,
  createRealisticDoorPanelMaterial,
  createRealisticFoliageMaterial,
  createRealisticPondWaterMaterial,
  getPbrTextureSet,
} from './pbrMaterials';

// Exact Fasilkom-TI USU Material Palette
export const PALETTE = {
  cream: 0xe8e0cc,
  white: 0xf4f4f2,
  charcoal: 0x23272b,
  blueGlass: 0x5e93b8,
  redBrick: 0xa6533c,
  hedgeGreen: 0x3e6b34,
  purpleShrub: 0x6e2a4a,
  pavingGrey: 0x9aa0a3,
  asphalt: 0x3a3f44,
  pendopoRoof: 0x7a3b2e,
  warmWood: 0x9b6b43,
  darkTile: 0x6f757a,
  lightTile: 0xcfd3d6,
  palmTrunk: 0x87745e,
  palmLeaf: 0x3b6e34,
} as const;

export interface TurtleRig {
  group: THREE.Group;
  angle: number;
  speed: number;
  radius: number;
  centerX: number;
  centerZ: number;
  swims: boolean;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy = 4,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

export function createBrickTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#C9B9A6';
  ctx.fillRect(0, 0, 256, 128);
  const rows = 8;
  const rowH = 128 / rows;
  const cols = 4;
  const colW = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const shade = (r * 7 + c * 13) % 3;
      ctx.fillStyle =
        shade === 0 ? '#A6533C' : shade === 1 ? '#994A35' : '#B35D45';
      ctx.fillRect(c * colW + offset + 2, r * rowH + 2, colW - 4, rowH - 4);
    }
  }
  return finalizeTexture(canvas, anisotropy, 4, 2);
}

export const CHECKER_TILE_PAIR_METERS = 2.2;

export function createCheckerPlazaTexture(
  anisotropy = 4,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const half = 64;
  ctx.fillStyle = '#CFD3D6';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#858B90';
  ctx.fillRect(0, 0, half, half);
  ctx.fillRect(half, half, half, half);
  ctx.strokeStyle = '#6A7075';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);
  ctx.beginPath();
  ctx.moveTo(half, 0);
  ctx.lineTo(half, 128);
  ctx.moveTo(0, half);
  ctx.lineTo(128, half);
  ctx.stroke();
  const tex = finalizeTexture(canvas, anisotropy, repeatX, repeatY);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Builds a BoxGeometry whose top/side UVs are projected directly in world-space (meters / pairMeters),
 * so adjacent ceramic checkerboard plaza slabs connect with ZERO seam and identical square tile scale.
 */
export function createWorldAlignedCheckerBoxGeometry(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  height = 0.064,
  pairMeters = CHECKER_TILE_PAIR_METERS,
): THREE.BoxGeometry {
  const w = maxX - minX;
  const d = maxZ - minZ;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const geo = new THREE.BoxGeometry(w, height, d);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const ly = pos.getY(i);
    const lz = pos.getZ(i);
    const wx = cx + lx;
    const wz = cz + lz;
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    if (ny > 0.5) {
      uv.setXY(i, wx / pairMeters, -wz / pairMeters);
    } else if (nx > 0.5) {
      uv.setXY(i, wz / pairMeters, (ly + height / 2) / pairMeters);
    } else {
      uv.setXY(i, wx / pairMeters, (ly + height / 2) / pairMeters);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

export function createGreyPavingTexture(
  anisotropy = 4,
  repeatX = 12,
  repeatY = 12,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#9AA0A3';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#7E8589';
  ctx.lineWidth = 2;
  for (let y = 0; y <= 128; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }
  for (let row = 0; row < 4; row++) {
    const off = row % 2 === 0 ? 0 : 16;
    for (let x = off; x <= 128; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, row * 32);
      ctx.lineTo(x, (row + 1) * 32);
      ctx.stroke();
    }
  }
  return finalizeTexture(canvas, anisotropy, repeatX, repeatY);
}

export function createKanstinTexture(
  anisotropy = 4,
  repeatX = 10,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F4F4F2';
  ctx.fillRect(0, 0, 64, 32);
  ctx.fillStyle = '#23272B';
  ctx.fillRect(64, 0, 64, 32);
  return finalizeTexture(canvas, anisotropy, repeatX, 1);
}

export function createZebraCrossTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#3A3F44';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#F4F4F2';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(14, 14 + i * 40, 228, 22);
  }
  return finalizeTexture(canvas, anisotropy);
}

export function createOutMarkaTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#F4F4F2';
  ctx.font = '900 108px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('OUT', 128, 134);
  // Subtle directional arrow below
  ctx.beginPath();
  ctx.moveTo(128, 232);
  ctx.lineTo(96, 198);
  ctx.lineTo(116, 198);
  ctx.lineTo(116, 178);
  ctx.lineTo(140, 178);
  ctx.lineTo(140, 198);
  ctx.lineTo(160, 198);
  ctx.closePath();
  ctx.fill();
  return finalizeTexture(canvas, anisotropy);
}

export function createGuidePavingTexture(
  anisotropy = 4,
  repeatX = 1,
  repeatY = 8,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  // Warm light terracotta / soft red-brick pedestrian guide paving with crisp cream borders
  ctx.fillStyle = '#B86A54';
  ctx.fillRect(0, 0, 128, 128);
  const rows = 4;
  const rowH = 128 / rows;
  const cols = 2;
  const colW = 128 / cols;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#D4846E' : '#C8755E';
      ctx.fillRect(c * colW + off + 3, r * rowH + 3, colW - 6, rowH - 6);
    }
  }
  // Subtle light border edges on left & right sides so the walkway reads clearly from far away
  ctx.fillStyle = '#EFE5D6';
  ctx.fillRect(0, 0, 5, 128);
  ctx.fillRect(123, 0, 5, 128);
  const tex = finalizeTexture(canvas, anisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export function fitCanvasFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidthPx: number,
  weight: string,
  startPx: number,
  minPx = 18,
): number {
  let size = startPx;
  while (size > minPx) {
    ctx.font = `${weight} ${size}px sans-serif`;
    const measured =
      typeof ctx.measureText === 'function'
        ? ctx.measureText(text).width
        : text.length * size * 0.62;
    if (measured <= maxWidthPx) break;
    size -= 2;
  }
  ctx.font = `${weight} ${size}px sans-serif`;
  return size;
}

export function createArchSignTexture(
  title: string,
  bgHex: string,
  textHex = '#F4F4F2',
  subtitle?: string,
  anisotropy = 4,
  borderHex = '#E8D27C',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 768, 192);

  // Crisp outer rim + high-contrast inner accent border
  ctx.strokeStyle = '#15191D';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 758, 182);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 740, 164);

  const maxTextW = 676; // 46px safe margin on both left and right
  ctx.fillStyle = textHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (subtitle) {
    fitCanvasFontSize(ctx, title, maxTextW, '900', 74, 28);
    ctx.fillText(title, 384, 74, maxTextW);
    fitCanvasFontSize(ctx, subtitle, maxTextW, '700', 34, 18);
    ctx.fillStyle = textHex;
    ctx.globalAlpha = 0.92;
    ctx.fillText(subtitle, 384, 142, maxTextW);
    ctx.globalAlpha = 1;
  } else {
    fitCanvasFontSize(ctx, title, maxTextW, '900', 88, 32);
    ctx.fillText(title, 384, 98, maxTextW);
  }
  return finalizeTexture(canvas, anisotropy);
}

export interface MountedSignboardOptions {
  label: string;
  width: number;
  height: number;
  depth?: number;
  texture: THREE.Texture;
  facing: '+z' | '-z' | '+x' | '-x';
  frameColor?: number;
  isCameraRoof?: boolean;
  isCameraWall?: boolean;
  bracketLength?: number;
  supportLegHeight?: number;
}

/**
 * Builds a clean architectural signboard with a dark solid backing box,
 * a single outward-facing road-oriented text PlaneGeometry (no smeared edges or z-fighting),
 * and optional rear wall brackets or bottom roof-mount posts.
 */
export function createMountedSignboard(opts: MountedSignboardOptions): THREE.Group {
  const depth = opts.depth ?? 0.14;
  const signGroup = new THREE.Group();
  signGroup.userData.isBuildingSign = true;
  signGroup.userData.signLabel = opts.label;
  signGroup.userData.signFacing = opts.facing;

  if (opts.facing === '-z') signGroup.rotation.y = Math.PI;
  else if (opts.facing === '+x') signGroup.rotation.y = Math.PI / 2;
  else if (opts.facing === '-x') signGroup.rotation.y = -Math.PI / 2;

  const frameMat = new THREE.MeshStandardMaterial({
    color: opts.frameColor ?? 0x1b2025,
    roughness: 0.56,
    metalness: 0.12,
  });
  const backing = new THREE.Mesh(new THREE.BoxGeometry(opts.width, opts.height, depth), frameMat);
  backing.userData.isSignBacking = true;
  signGroup.add(backing);

  const faceMat = new THREE.MeshStandardMaterial({
    map: opts.texture,
    roughness: 0.38,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(opts.width - 0.04, opts.height - 0.04), faceMat);
  face.position.z = depth / 2 + 0.014;
  face.userData.isSignFace = true;
  face.userData.signLabel = opts.label;
  signGroup.add(face);

  if (opts.bracketLength && opts.bracketLength > 0) {
    const bLen = opts.bracketLength;
    const bx = Math.max(0.25, opts.width * 0.34);
    for (const side of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, bLen), frameMat);
      strut.position.set(side * bx, 0, -(depth / 2 + bLen / 2));
      strut.userData.isSignBracket = true;
      signGroup.add(strut);
    }
  }

  if (opts.supportLegHeight && opts.supportLegHeight > 0) {
    const legH = opts.supportLegHeight;
    const lx = Math.max(0.3, opts.width * 0.32);
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, legH, 0.1), frameMat);
      leg.position.set(side * lx, -(opts.height / 2 + legH / 2 - 0.02), 0);
      leg.userData.isSignBracket = true;
      signGroup.add(leg);
    }
  }

  signGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (opts.isCameraRoof) obj.userData.isCameraRoof = true;
      else if (opts.isCameraWall) obj.userData.isCameraWall = true;
    }
  });

  return signGroup;
}

function createFasilkomWallTexture(anisotropy = 4): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Red brick background
  ctx.fillStyle = '#C6B5A2';
  ctx.fillRect(0, 0, 1024, 256);
  const rows = 10;
  const rowH = 256 / rows;
  const cols = 16;
  const colW = 1024 / cols;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const s = (r * 5 + c * 11) % 3;
      ctx.fillStyle = s === 0 ? '#A6533C' : s === 1 ? '#974934' : '#B05B43';
      ctx.fillRect(c * colW + off + 2, r * rowH + 2, colW - 4, rowH - 4);
    }
  }

  // Circular USU / Fasilkom-TI crest logo on left
  const lx = 152;
  const ly = 128;
  ctx.save();
  ctx.shadowColor = 'rgba(20, 24, 22, 0.55)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 5;
  ctx.beginPath();
  ctx.arc(lx, ly, 68, 0, Math.PI * 2);
  ctx.fillStyle = '#2E6B3A';
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#E8D27C';
  ctx.stroke();
  ctx.restore();

  // Inner geometric crest emblem
  ctx.beginPath();
  ctx.arc(lx, ly, 48, 0, Math.PI * 2);
  ctx.fillStyle = '#F4F4F2';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(lx, ly, 36, 0, Math.PI * 2);
  ctx.fillStyle = '#3E6B34';
  ctx.fill();
  ctx.fillStyle = '#E8D27C';
  ctx.beginPath();
  ctx.moveTo(lx, ly - 24);
  ctx.lineTo(lx + 18, ly + 14);
  ctx.lineTo(lx - 18, ly + 14);
  ctx.closePath();
  ctx.fill();

  // Embossed raised green "Fasilkom-TI" lettering with drop shadow & highlight
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '900 112px sans-serif';
  // Deep shadow for raised 3D look
  ctx.fillStyle = '#1E2420';
  ctx.fillText('Fasilkom-TI', 258, 120);
  ctx.fillStyle = '#284B22';
  ctx.fillText('Fasilkom-TI', 255, 117);
  // Bright raised face
  ctx.fillStyle = '#4A8A3E';
  ctx.fillText('Fasilkom-TI', 251, 113);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#DCE8D5';
  ctx.strokeText('Fasilkom-TI', 251, 113);

  // Subtitle
  ctx.font = '700 32px sans-serif';
  ctx.fillStyle = '#1E2420';
  ctx.fillText('UNIVERSITAS SUMATERA UTARA', 258, 192);
  ctx.fillStyle = '#F4F4F2';
  ctx.fillText('UNIVERSITAS SUMATERA UTARA', 255, 189);

  return finalizeTexture(canvas, anisotropy);
}

// 1. Red Brick "Fasilkom-TI" Entry Wall with Circular Logo & Small Gable Roof
export function createFasilkomEntrySignWall(
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  group.userData.isOccludingBuilding = true;
  const signTex = createFasilkomWallTexture(anisotropy);

  const plinthMat = createPbrStandardMaterial({
    kind: 'charcoalConcrete',
    repeatX: 4,
    repeatY: 1,
    normalScale: 1.15,
    anisotropy,
    weatheringHeight: 0.8,
  });
  const brickMat = createPbrStandardMaterial({
    kind: 'redBrick',
    repeatX: 5,
    repeatY: 1.8,
    normalScale: 1.45,
    anisotropy,
    weatheringHeight: 0.9,
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: signTex,
    normalMap: getPbrTextureSet('redBrick', anisotropy).normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.68,
  });
  const roofMat = createPbrStandardMaterial({
    kind: 'terracottaRoof',
    repeatX: 6,
    repeatY: 1.4,
    normalScale: 1.5,
    anisotropy,
  });
  const trimMat = createPbrStandardMaterial({
    kind: 'stuccoWhite',
    repeatX: 2,
    repeatY: 1,
    normalScale: 0.8,
    anisotropy,
  });

  const concreteFootMat = createPbrStandardMaterial({
    kind: 'stoneSlab',
    color: 0xaab0b4,
    repeatX: 6,
    repeatY: 1,
    normalScale: 1.1,
    anisotropy,
  });
  const concreteCapMat = createPbrStandardMaterial({
    kind: 'stoneSlab',
    color: 0xc2c8cb,
    repeatX: 6,
    repeatY: 1,
    normalScale: 0.9,
    anisotropy,
  });

  // Continuous concrete foundation slab behind the parit (embedded to Y=-0.04)
  // Supports the main brick wall, both roof columns, AND both end striped pillars with zero air gap!
  const continuousFoundation = new THREE.Mesh(
    new THREE.BoxGeometry(21.4, 0.34, 2.05),
    concreteFootMat,
  );
  continuousFoundation.position.set(0, 0.13, 0);
  continuousFoundation.castShadow = castShadow;
  continuousFoundation.receiveShadow = true;
  group.add(continuousFoundation);

  const foundationTopTrim = new THREE.Mesh(
    new THREE.BoxGeometry(21.5, 0.05, 2.12),
    concreteCapMat,
  );
  foundationTopTrim.position.set(0, 0.31, 0);
  foundationTopTrim.receiveShadow = true;
  group.add(foundationTopTrim);

  // Charcoal masonry plinth resting squarely on top of the continuous concrete foundation
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.42, 1.72), plinthMat);
  plinth.position.y = 0.52;
  plinth.castShadow = castShadow;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Main brick wall body (solid red brick with raised green "Fasilkom-TI" + circular crest)
  const wall = new THREE.Mesh(new THREE.BoxGeometry(15.6, 3.0, 1.15), brickMat);
  wall.position.y = 2.22;
  wall.castShadow = castShadow;
  wall.receiveShadow = true;
  wall.userData.isCameraWall = true;
  group.add(wall);

  // Raised embossed front plaque face (+Z facing front campus street)
  const frontFace = new THREE.Mesh(new THREE.BoxGeometry(15.2, 2.8, 0.1), frontMat);
  frontFace.position.set(0, 2.22, 0.62);
  frontFace.userData.isCameraWall = true;
  group.add(frontFace);

  // Physical raised 3D circular medallion ring beside the lettering
  const logoDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.84, 0.14, 20),
    new THREE.MeshStandardMaterial({ color: PALETTE.hedgeGreen, roughness: 0.48 }),
  );
  logoDisc.rotation.x = Math.PI / 2;
  logoDisc.position.set(-5.35, 2.24, 0.68);
  const logoRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.84, 0.075, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0xe8d27c, roughness: 0.35, metalness: 0.3 }),
  );
  logoRim.position.set(-5.35, 2.24, 0.74);
  group.add(logoDisc, logoRim);

  // Side columns supporting pitched gable roof (seated squarely on continuous foundation)
  [-7.95, 7.95].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 3.85, 1.4), plinthMat);
    pillar.position.set(px, 2.25, 0);
    pillar.castShadow = castShadow;
    pillar.receiveShadow = true;
    pillar.userData.isCameraWall = true;
    group.add(pillar);
  });

  // Small pitched gable roof
  const roofSlopeL = new THREE.Mesh(new THREE.BoxGeometry(17.1, 0.2, 1.95), roofMat);
  roofSlopeL.position.set(0, 4.3, 0.72);
  roofSlopeL.rotation.x = 0.4;
  roofSlopeL.castShadow = castShadow;
  roofSlopeL.userData.isCameraRoof = true;

  const roofSlopeR = new THREE.Mesh(new THREE.BoxGeometry(17.1, 0.2, 1.95), roofMat);
  roofSlopeR.position.set(0, 4.3, -0.72);
  roofSlopeR.rotation.x = -0.4;
  roofSlopeR.castShadow = castShadow;
  roofSlopeR.userData.isCameraRoof = true;

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(17.25, 0.22, 0.32), plinthMat);
  ridge.position.set(0, 4.68, 0);
  ridge.userData.isCameraRoof = true;
  group.add(roofSlopeL, roofSlopeR, ridge);

  // Decorative dark striped flanking pillars seated firmly on stepped concrete plinths fused into foundation
  [-9.75, 9.75].forEach((fx) => {
    const pillarBase = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.18, 1.15), concreteCapMat);
    pillarBase.position.set(fx, 0.4, 0);
    pillarBase.receiveShadow = true;
    pillarBase.castShadow = castShadow;

    const post = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.45, 0.92), plinthMat);
    post.position.set(fx, 1.2, 0);
    post.castShadow = castShadow;
    post.receiveShadow = true;

    const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.96), trimMat);
    stripe1.position.set(fx, 0.96, 0);
    const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.96), trimMat);
    stripe2.position.set(fx, 1.5, 0);
    group.add(pillarBase, post, stripe1, stripe2);
  });

  return group;
}

// 2. Black-and-White Diagonal Lattice Parking Portal (rangka besi kotak-kotak hitam-putih terangkat miring diagonal ke atas!)
export function createParkingPortal(
  side: 'left' | 'right',
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({
    color: PALETTE.charcoal,
    roughness: 0.55,
    metalness: 0.18,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: PALETTE.white,
    roughness: 0.48,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xd99b26,
    roughness: 0.45,
  });

  const footingMat = new THREE.MeshStandardMaterial({
    color: 0xa4aaae,
    roughness: 0.85,
  });

  // Grounded concrete footing pad embedded to Y=-0.02 so portal housing never hovers on paving
  const footingPad = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.16, 0.96), footingMat);
  footingPad.position.y = 0.06;
  footingPad.receiveShadow = true;
  footingPad.castShadow = castShadow;

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.72), darkMat);
  base.position.y = 0.24;
  base.receiveShadow = true;
  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.25, 0.54), darkMat);
  housing.position.y = 0.92;
  housing.castShadow = castShadow;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.58), accentMat);
  cap.position.y = 1.6;
  const stripeFront = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.56), whiteMat);
  stripeFront.position.y = 1.2;
  group.add(footingPad, base, housing, cap, stripeFront);

  // Tall black-and-white striped lattice truss gate arm tilted ~54 deg diagonally upward
  const pivot = new THREE.Group();
  pivot.position.set(0, 1.22, 0);
  const dir = side === 'left' ? 1 : -1;
  pivot.rotation.z = dir * 0.94;

  const segCount = 14;
  const segLen = 0.74;
  const latticeH = 1.24;
  const mainGeo = new THREE.BoxGeometry(segLen, 0.14, 0.11);
  const topGeo = new THREE.BoxGeometry(segLen, 0.09, 0.09);
  const midGeo = new THREE.BoxGeometry(segLen, 0.05, 0.055);
  const strutGeo = new THREE.BoxGeometry(0.065, latticeH, 0.065);
  for (let i = 0; i < segCount; i++) {
    const xPos = dir * (0.4 + i * segLen);
    const mainSeg = new THREE.Mesh(mainGeo, i % 2 === 0 ? whiteMat : darkMat);
    mainSeg.position.set(xPos, 0, 0);
    mainSeg.castShadow = castShadow;
    mainSeg.userData.isCameraRoof = true;

    const topSeg = new THREE.Mesh(topGeo, i % 2 === 0 ? darkMat : whiteMat);
    topSeg.position.set(xPos, latticeH, 0);
    topSeg.userData.isCameraRoof = true;

    const midSeg = new THREE.Mesh(midGeo, whiteMat);
    midSeg.position.set(xPos, latticeH * 0.5, 0);
    midSeg.userData.isCameraRoof = true;
    pivot.add(mainSeg, topSeg, midSeg);

    if (i % 2 === 0 || i === segCount - 1) {
      const strut = new THREE.Mesh(strutGeo, whiteMat);
      strut.position.set(xPos + dir * segLen * 0.45, latticeH * 0.5, 0);
      strut.userData.isCameraRoof = true;
      pivot.add(strut);
    }
  }
  group.add(pivot);

  return group;
}

// 3. Gedung A & Gedung B (4-story cream facade, blue vertical glass strips, dark windows, balconies, black ground floor + white columns, tiered dark grey roof)
export function createGedungAB(
  rect: BuildingRect,
  facingRoad: 'east' | 'west',
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  group.userData.isOccludingBuilding = true;
  const w = rect.maxX - rect.minX;
  const d = rect.maxZ - rect.minZ;
  const cx = (rect.minX + rect.maxX) / 2;
  const cz = (rect.minZ + rect.maxZ) / 2;
  group.position.set(cx, 0, cz);

  const creamMat = createPbrStandardMaterial({
    kind: 'stuccoCream',
    repeatX: 4,
    repeatY: 3,
    normalScale: 1.05,
    anisotropy,
    weatheringHeight: 1.35,
  });
  const whiteMat = createPbrStandardMaterial({
    kind: 'stuccoWhite',
    repeatX: 3,
    repeatY: 2,
    normalScale: 0.9,
    anisotropy,
    weatheringHeight: 1.15,
  });
  const charcoalMat = createPbrStandardMaterial({
    kind: 'charcoalConcrete',
    repeatX: 3,
    repeatY: 2,
    normalScale: 1.15,
    anisotropy,
    weatheringHeight: 1.05,
  });
  const roofMat = createPbrStandardMaterial({
    kind: 'darkRoofMetal',
    repeatX: 5,
    repeatY: 5,
    normalScale: 1.25,
    metalness: 0.22,
    anisotropy,
  });
  // Reflective architectural blue curtain-wall strips (non-door glass)
  const glassBlueMat = createArchitecturalGlassMaterial(0x7cb8de, anisotropy, 1, 3);
  // Opaque matte architectural frosted-blue lobby door (Test 32 compliant: metalness=0, roughness>=0.72)
  const doorBlueMat = createRealisticDoorPanelMaterial(anisotropy);
  const darkWinMat = createArchitecturalGlassMaterial(0x46637a, anisotropy, 2, 1);

  const groundH = 4.6;
  const floorH = 4.2;
  const upperH = floorH * 3; // 3 upper floors (4.2m each) -> total 4 stories = 17.2m (stepped roof to ~19.8m)
  const totalH = groundH + upperH;

  // Ground floor: dark charcoal recessed core + crisp white exterior columns + human-scale glass lobby doors
  const groundCore = new THREE.Mesh(
    new THREE.BoxGeometry(w - 1.35, groundH, d - 1.35),
    charcoalMat,
  );
  groundCore.position.y = groundH / 2;
  groundCore.castShadow = castShadow;
  groundCore.receiveShadow = true;
  groundCore.userData.isCameraWall = true;
  group.add(groundCore);

  // White ground-floor columns around perimeter (5 evenly spaced bays per facade)
  const colGeo = new THREE.BoxGeometry(0.58, groundH, 0.58);
  const colXs = [-w / 2 + 0.48, -w / 4, 0, w / 4, w / 2 - 0.48];
  const colZs = [-d / 2 + 0.48, -d / 4, 0, d / 4, d / 2 - 0.48];
  for (const x of colXs) {
    for (const z of colZs) {
      if (Math.abs(x) < w / 2 - 0.8 && Math.abs(z) < d / 2 - 0.8) continue;
      // Leave central lobby bay open on road-facing and front sides
      if ((Math.abs(x) < 0.1 && z > d / 2 - 0.8) || (Math.abs(z) < 0.1 && Math.abs(x) > w / 2 - 0.8)) continue;
      const col = new THREE.Mesh(colGeo, whiteMat);
      col.position.set(x, groundH / 2, z);
      col.castShadow = castShadow;
      group.add(col);
    }
  }

  // Human-scale ground-floor lobby entrance doors + slim entrance canopies (road-facing & south front)
  // Strict non-coplanar depth layering (6cm separation between frame, solid blue door panel, and center mullion)
  const roadDir = facingRoad === 'east' ? 1 : -1;
  const doorFrameRoad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.95, 3.68), whiteMat);
  doorFrameRoad.position.set(roadDir * (w / 2 - 0.64), 1.48, 0);
  doorFrameRoad.userData.isBuildingDoor = true;
  doorFrameRoad.userData.doorRole = 'frame';
  const doorGlassRoad = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.75, 3.4), doorBlueMat);
  doorGlassRoad.position.set(roadDir * (w / 2 - 0.55), 1.4, 0);
  doorGlassRoad.userData.isBuildingDoor = true;
  doorGlassRoad.userData.doorRole = 'panel';
  const doorMullionRoad = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.73, 0.12), charcoalMat);
  doorMullionRoad.position.set(roadDir * (w / 2 - 0.48), 1.4, 0);
  doorMullionRoad.userData.isBuildingDoor = true;
  doorMullionRoad.userData.doorRole = 'mullion';
  const lobbyCanopyRoad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 4.4), charcoalMat);
  lobbyCanopyRoad.position.set(roadDir * (w / 2 - 0.12), 3.18, 0);
  group.add(doorFrameRoad, doorGlassRoad, doorMullionRoad, lobbyCanopyRoad);

  const doorFrameFront = new THREE.Mesh(new THREE.BoxGeometry(3.68, 2.95, 0.16), whiteMat);
  doorFrameFront.position.set(0, 1.48, d / 2 - 0.64);
  doorFrameFront.userData.isBuildingDoor = true;
  doorFrameFront.userData.doorRole = 'frame';
  const doorGlassFront = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.75, 0.1), doorBlueMat);
  doorGlassFront.position.set(0, 1.4, d / 2 - 0.55);
  doorGlassFront.userData.isBuildingDoor = true;
  doorGlassFront.userData.doorRole = 'panel';
  const doorMullionFront = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.73, 0.08), charcoalMat);
  doorMullionFront.position.set(0, 1.4, d / 2 - 0.48);
  doorMullionFront.userData.isBuildingDoor = true;
  doorMullionFront.userData.doorRole = 'mullion';
  const lobbyCanopyFront = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 0.95), charcoalMat);
  lobbyCanopyFront.position.set(0, 3.18, d / 2 - 0.12);
  group.add(doorFrameFront, doorGlassFront, doorMullionFront, lobbyCanopyFront);

  // Gedung A also opens directly onto the East road & Checker Plaza sidewalk (+X)
  if (rect.id === 'gedung_a') {
    const plazaDir = -roadDir;
    const doorFramePlaza = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.95, 3.68), whiteMat);
    doorFramePlaza.position.set(plazaDir * (w / 2 - 0.64), 1.48, 0);
    doorFramePlaza.userData.isBuildingDoor = true;
    doorFramePlaza.userData.doorRole = 'frame';
    const doorGlassPlaza = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.75, 3.4), doorBlueMat);
    doorGlassPlaza.position.set(plazaDir * (w / 2 - 0.55), 1.4, 0);
    doorGlassPlaza.userData.isBuildingDoor = true;
    doorGlassPlaza.userData.doorRole = 'panel';
    const doorMullionPlaza = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.73, 0.12), charcoalMat);
    doorMullionPlaza.position.set(plazaDir * (w / 2 - 0.48), 1.4, 0);
    doorMullionPlaza.userData.isBuildingDoor = true;
    doorMullionPlaza.userData.doorRole = 'mullion';
    const lobbyCanopyPlaza = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 4.4), charcoalMat);
    lobbyCanopyPlaza.position.set(plazaDir * (w / 2 - 0.12), 3.18, 0);
    group.add(doorFramePlaza, doorGlassPlaza, doorMullionPlaza, lobbyCanopyPlaza);
  }

  // Floors 2-4 main cream volume
  const upperBody = new THREE.Mesh(new THREE.BoxGeometry(w, upperH, d), creamMat);
  upperBody.position.y = groundH + upperH / 2;
  upperBody.castShadow = castShadow;
  upperBody.receiveShadow = true;
  upperBody.userData.isCameraWall = true;
  group.add(upperBody);

  // Horizontal cream/charcoal floor slab bands
  for (let fl = 0; fl <= 3; fl++) {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.34, 0.28, d + 0.34),
      fl === 0 ? charcoalMat : whiteMat,
    );
    band.position.y = groundH + fl * floorH;
    group.add(band);
  }

  // Vertical blue glass curtain-wall strips on both East/West and Front (+Z) facades
  const stripOffZ = d * 0.27;
  [-stripOffZ, stripOffZ].forEach((offsetZ) => {
    const blueStrip = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, upperH - 0.5, 2.55),
      glassBlueMat,
    );
    blueStrip.position.set(roadDir * (w / 2 + 0.06), groundH + upperH / 2, offsetZ);
    group.add(blueStrip);
  });
  const stripOffX = w * 0.27;
  [-stripOffX, stripOffX].forEach((offsetX) => {
    const frontStrip = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, upperH - 0.5, 0.28),
      glassBlueMat,
    );
    frontStrip.position.set(offsetX, groundH + upperH / 2, d / 2 + 0.06);
    group.add(frontStrip);
  });

  // Dark windows + recessed cantilevered balconies with horizontal slatted black railings on floors 2, 3, 4
  const balcRoadW = 4.6;
  const balcFrontW = 4.8;
  const balcDepth = 0.72;
  for (let fl = 0; fl < 3; fl++) {
    const wy = groundH + 2.18 + fl * floorH;
    const by = groundH + 0.16 + fl * floorH;

    // Road-facing windows + central cantilevered balcony with 3 horizontal railing bars
    const winRoad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.05, 4.3), darkWinMat);
    winRoad.position.set(roadDir * (w / 2 + 0.04), wy, 0);
    group.add(winRoad);

    const balcSlab = new THREE.Mesh(new THREE.BoxGeometry(balcDepth, 0.2, balcRoadW), charcoalMat);
    balcSlab.position.set(roadDir * (w / 2 + balcDepth / 2), by, 0);
    group.add(balcSlab);
    for (const rOff of [0.36, 0.68, 1.0]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, balcRoadW), charcoalMat);
      bar.position.set(roadDir * (w / 2 + balcDepth - 0.04), by + rOff, 0);
      group.add(bar);
    }

    // Front (+Z) & Back (-Z) dark windows + front balcony
    for (const sz of [1, -1]) {
      const winFB = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.05, 0.16), darkWinMat);
      winFB.position.set(0, wy, sz * (d / 2 + 0.04));
      group.add(winFB);
    }
    const fBalcSlab = new THREE.Mesh(new THREE.BoxGeometry(balcFrontW, 0.2, balcDepth), charcoalMat);
    fBalcSlab.position.set(0, by, d / 2 + balcDepth / 2);
    group.add(fBalcSlab);
    for (const rOff of [0.36, 0.68, 1.0]) {
      const fBar = new THREE.Mesh(new THREE.BoxGeometry(balcFrontW, 0.06, 0.08), charcoalMat);
      fBar.position.set(0, by + rOff, d / 2 + balcDepth - 0.04);
      group.add(fBar);
    }

    // Opposite side windows (facing Plaza for Gedung A, Car Parking for Gedung B)
    [-d * 0.28, 0, d * 0.28].forEach((oz) => {
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.95, 3.1), darkWinMat);
      sideW.position.set(-roadDir * (w / 2 + 0.04), wy, oz);
      group.add(sideW);
    });
  }

  // Stepped dark grey tiered roof (atap bertingkat abu gelap, top ~19.8m)
  const roofTier1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.72, 0.68, d + 0.72), roofMat);
  roofTier1.position.y = totalH + 0.34;
  roofTier1.castShadow = castShadow;
  roofTier1.userData.isCameraWall = true;
  const roofTier2 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.74, 1.15, d * 0.74), charcoalMat);
  roofTier2.position.y = totalH + 1.2;
  roofTier2.castShadow = castShadow;
  roofTier2.userData.isCameraWall = true;
  const roofTier3 = new THREE.Mesh(new THREE.BoxGeometry(w * 0.46, 0.82, d * 0.46), roofMat);
  roofTier3.position.y = totalH + 2.12;
  roofTier3.userData.isCameraWall = true;
  group.add(roofTier1, roofTier2, roofTier3);

  // Signboards "GEDUNG A" / "GEDUNG B" — mounted cleanly OUTSIDE floor-2 balcony railings (+0.98m)
  // and facade slab bands (+0.48m) on all 4 road-facing sides so zero geometry ever clips the letters!
  const signTex = createArchSignTexture(rect.label, '#1D2228', '#FFFFFF', 'FASILKOM-TI', anisotropy);
  const signY = groundH + 0.88;

  const signRoad = createMountedSignboard({
    label: rect.label,
    width: 7.4,
    height: 1.72,
    depth: 0.16,
    texture: signTex,
    facing: roadDir > 0 ? '+x' : '-x',
    isCameraWall: true,
    bracketLength: 0.28,
  });
  signRoad.position.set(roadDir * (w / 2 + 0.98), signY, 0);
  group.add(signRoad);

  const signSide = createMountedSignboard({
    label: rect.label,
    width: 7.4,
    height: 1.72,
    depth: 0.16,
    texture: signTex,
    facing: roadDir > 0 ? '-x' : '+x',
    isCameraWall: true,
    bracketLength: 0.3,
  });
  signSide.position.set(-roadDir * (w / 2 + 0.48), signY, 0);
  group.add(signSide);

  const signFront = createMountedSignboard({
    label: rect.label,
    width: 7.4,
    height: 1.72,
    depth: 0.16,
    texture: signTex,
    facing: '+z',
    isCameraWall: true,
    bracketLength: 0.28,
  });
  signFront.position.set(0, signY, d / 2 + 0.98);
  group.add(signFront);

  const signNorth = createMountedSignboard({
    label: rect.label,
    width: 7.4,
    height: 1.72,
    depth: 0.16,
    texture: signTex,
    facing: '-z',
    isCameraWall: true,
    bracketLength: 0.3,
  });
  signNorth.position.set(0, signY, -(d / 2 + 0.48));
  group.add(signNorth);

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) obj.userData.isCameraWall = true;
  });
  return group;
}

// 4. Gedung C, E, Ditsintek & Direktorat SI (3-story white-grey, deeper exterior corridor balconies with black railings, black column bases)
export function createGedungCE(
  rect: BuildingRect,
  signSide: 'east' | 'west',
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  group.userData.isOccludingBuilding = true;
  const w = rect.maxX - rect.minX;
  const d = rect.maxZ - rect.minZ;
  const cx = (rect.minX + rect.maxX) / 2;
  const cz = (rect.minZ + rect.maxZ) / 2;
  group.position.set(cx, 0, cz);

  const whiteMat = createPbrStandardMaterial({
    kind: 'stuccoWhite',
    repeatX: 4,
    repeatY: 3,
    normalScale: 1.0,
    anisotropy,
    weatheringHeight: 1.25,
  });
  const lightGreyMat = createPbrStandardMaterial({
    kind: 'stuccoWhite',
    color: 0xd8dcde,
    repeatX: 4,
    repeatY: 2,
    normalScale: 1.05,
    anisotropy,
    weatheringHeight: 1.0,
  });
  const charcoalMat = createPbrStandardMaterial({
    kind: 'charcoalConcrete',
    repeatX: 3,
    repeatY: 2,
    normalScale: 1.15,
    anisotropy,
    weatheringHeight: 0.9,
  });
  const winMat = createArchitecturalGlassMaterial(0x4b6980, anisotropy, 2, 1);
  const blueMat = createArchitecturalGlassMaterial(0x7ab6dc, anisotropy, 1, 3);
  const doorWoodMat = createPbrStandardMaterial({
    kind: 'darkWood',
    color: 0xdfb996,
    repeatX: 1,
    repeatY: 1.6,
    normalScale: 1.15,
    roughness: 0.82,
    metalness: 0.0,
    envMapIntensity: 0.25,
    anisotropy,
  });

  const floorH = 4.2;
  const totalH = floorH * 3; // 12.6m (3 human-scale academic stories)
  const dir = signSide === 'east' ? 1 : -1;
  const corridorDepth = 1.9;

  // Recessed main white-grey core (leaving spacious exterior balcony corridor on the road-facing side)
  const core = new THREE.Mesh(new THREE.BoxGeometry(w - corridorDepth, totalH, d - 0.5), whiteMat);
  core.position.set(-dir * (corridorDepth * 0.44), totalH / 2, 0);
  core.castShadow = castShadow;
  core.receiveShadow = true;
  core.userData.isCameraWall = true;
  group.add(core);

  // 3 floor slabs extending out to form exterior corridor balconies
  for (let fl = 0; fl <= 3; fl++) {
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.24, 0.28, d + 0.24),
      fl === 3 ? charcoalMat : lightGreyMat,
    );
    slab.position.y = fl === 0 ? 0.14 : fl * floorH;
    slab.castShadow = castShadow;
    slab.receiveShadow = true;
    if (fl > 0) slab.userData.isCameraWall = true;
    group.add(slab);
  }

  const isElongatedEW = w > d * 1.35;

  // Columns with BLACK bases (dasar kolom hitam) evenly spaced along exterior corridor edge
  const colCount = d < 12 ? Math.max(3, Math.round(d / 3.8) + 1) : Math.max(4, Math.round(d / 6.8) + 1);
  const colBaseGeo = new THREE.BoxGeometry(0.56, 1.15, 0.56);
  const colShaftGeo = new THREE.BoxGeometry(0.44, totalH - 1.15, 0.44);
  for (let i = 0; i < colCount; i++) {
    const czLocal = -d / 2 + 0.55 + (i / (colCount - 1)) * (d - 1.1);
    const blackBase = new THREE.Mesh(colBaseGeo, charcoalMat);
    blackBase.position.set(dir * (w / 2 - 0.3), 0.62, czLocal);
    const colShaft = new THREE.Mesh(colShaftGeo, whiteMat);
    colShaft.position.set(dir * (w / 2 - 0.3), 1.15 + (totalH - 1.15) / 2, czLocal);
    colShaft.castShadow = castShadow;
    group.add(blackBase, colShaft);
  }

  // Ground-floor human-scale classroom doors & windows along exterior corridor
  const bayCount = d < 12 ? Math.max(1, Math.floor((d - 1.6) / 3.6)) : Math.max(3, Math.floor((d - 4.0) / 5.4));
  const baySpan = d < 12 ? Math.max(0, d - 4.2) : d - 5.2;
  const winGeo = new THREE.BoxGeometry(0.14, 1.95, Math.min(2.7, d < 12 ? 2.1 : 2.7));
  const doorGeo = new THREE.BoxGeometry(0.16, 2.35, 1.25);
  for (let b = 0; b < bayCount; b++) {
    const wz = bayCount === 1 ? 0 : -baySpan / 2 + (b / (bayCount - 1)) * baySpan;
    const gDoor = new THREE.Mesh(doorGeo, doorWoodMat);
    gDoor.position.set(dir * (w / 2 - corridorDepth + 0.14), 1.32, wz);
    gDoor.userData.isBuildingDoor = true;
    gDoor.userData.doorRole = 'panel';
    group.add(gDoor);
  }

  // Horizontal black-slat corridor balcony railings & multi-bay windows on floors 2 & 3
  for (let fl = 1; fl <= 2; fl++) {
    const ry = fl * floorH;
    for (const rOff of [0.3, 0.56, 0.82, 1.08]) {
      const slatRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, d - 0.3), charcoalMat);
      slatRail.position.set(dir * (w / 2 - 0.08), ry + rOff, 0);
      group.add(slatRail);
    }

    for (let b = 0; b < bayCount; b++) {
      const wz = bayCount === 1 ? 0 : -baySpan / 2 + (b / (bayCount - 1)) * baySpan;
      const win = new THREE.Mesh(winGeo, winMat);
      win.position.set(dir * (w / 2 - corridorDepth + 0.14), ry + 2.2, wz);
      const backWin = new THREE.Mesh(winGeo, winMat);
      backWin.position.set(-dir * (w / 2 + 0.14), ry + 2.2, wz);
      group.add(win, backWin);
    }
  }

  if (isElongatedEW) {
    // Elongated East-West academic wing (Gedung Ditsintek): crisp multi-bay windows along long South (+Z) & North (-Z) facades
    // plus a solid non-flickering ground-floor South entrance door with slim canopy
    const longWinGeo = new THREE.BoxGeometry(2.3, 1.88, 0.14);
    const longBayCount = Math.max(3, Math.floor((w - 3.6) / 3.8));
    const longBaySpan = w - 5.0;
    for (let fl = 0; fl <= 2; fl++) {
      const wy = fl === 0 ? 2.15 : fl * floorH + 2.2;
      for (let b = 0; b < longBayCount; b++) {
        const wx = longBayCount === 1 ? 0 : -longBaySpan / 2 + (b / (longBayCount - 1)) * longBaySpan;
        // Leave central ground-floor South bay open for the entrance door
        if (!(fl === 0 && Math.abs(wx) < 1.8)) {
          const sWin = new THREE.Mesh(longWinGeo, winMat);
          sWin.position.set(wx, wy, d / 2 - 0.14);
          group.add(sWin);
        }
        const nWin = new THREE.Mesh(longWinGeo, winMat);
        nWin.position.set(wx, wy, -(d / 2 - 0.14));
        group.add(nWin);
      }
    }
    const southDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.65, 2.68, 0.16), whiteMat);
    southDoorFrame.position.set(0, 1.38, d / 2 - 0.18);
    southDoorFrame.userData.isBuildingDoor = true;
    southDoorFrame.userData.doorRole = 'frame';
    const southDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.48, 0.1), doorWoodMat);
    southDoorPanel.position.set(0, 1.3, d / 2 - 0.08);
    southDoorPanel.userData.isBuildingDoor = true;
    southDoorPanel.userData.doorRole = 'panel';
    const southDoorMullion = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.46, 0.08), charcoalMat);
    southDoorMullion.position.set(0, 1.3, d / 2 - 0.01);
    southDoorMullion.userData.isBuildingDoor = true;
    southDoorMullion.userData.doorRole = 'mullion';
    const southCanopy = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 0.9), charcoalMat);
    southCanopy.position.set(0, 2.95, d / 2 + 0.3);
    group.add(southDoorFrame, southDoorPanel, southDoorMullion, southCanopy);
  } else {
    // Cantilevered silver-grey balcony projection box (compact so it never juts into road!)
    const cantBox = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.35, 2.8), lightGreyMat);
    cantBox.position.set(dir * (w / 2 - 0.12), floorH * 2 + 0.68, d / 2 - 2.1);
    cantBox.castShadow = castShadow;
    group.add(cantBox);

    // Vertical blue glass accent on front (+Z) stair bay
    const stairGlass = new THREE.Mesh(new THREE.BoxGeometry(2.5, totalH - 1.1, 0.22), blueMat);
    stairGlass.position.set(-dir * 1.0, totalH / 2, d / 2 - 0.18);
    group.add(stairGlass);
  }

  // Dark grey overhanging roof cap (top ~13.4m)
  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.64, d + 0.7), charcoalMat);
  roofCap.position.y = totalH + 0.44;
  roofCap.castShadow = castShadow;
  group.add(roofCap);

  // Signboards "GEDUNG C" / "GEDUNG E" / "GEDUNG DITSINTEK" / "DIREKTORAT SISTEM INFORMASI"
  const displayTitle =
    rect.id === 'direktorat_si' ? 'DIREKTORAT SISTEM INFORMASI' : rect.label;
  const isLongName = displayTitle.length >= 16;
  const sideW = Math.min(isLongName ? 9.6 : 7.4, d - 0.9);
  const frontW = isElongatedEW
    ? Math.min(w - 2.2, 10.6)
    : isLongName
      ? Math.min(w - 2.2, 9.2)
      : Math.min(w - 1.8, 7.2);
  const signH = isLongName ? 1.82 : 1.66;
  const sideSignH = d < 12 ? 1.68 : signH;
  const signY = floorH * 2 + 1.48; // cleanly above floor-3 slab & below roof cap
  const sideSignZ = isElongatedEW ? 0 : -2.6;

  const signTex = createArchSignTexture(displayTitle, '#1D2228', '#FFFFFF', 'FASILKOM-TI', anisotropy);

  const sideSign = createMountedSignboard({
    label: displayTitle,
    width: sideW,
    height: sideSignH,
    depth: 0.16,
    texture: signTex,
    facing: dir > 0 ? '+x' : '-x',
    isCameraWall: true,
    bracketLength: 0.34,
  });
  sideSign.position.set(dir * (w / 2 + 0.44), signY, sideSignZ);

  const oppSign = createMountedSignboard({
    label: displayTitle,
    width: sideW,
    height: sideSignH,
    depth: 0.16,
    texture: signTex,
    facing: dir > 0 ? '-x' : '+x',
    isCameraWall: true,
    bracketLength: 0.36,
  });
  oppSign.position.set(-dir * (w / 2 + 0.48), signY, 0);

  const frontSign = createMountedSignboard({
    label: displayTitle,
    width: frontW,
    height: signH,
    depth: 0.16,
    texture: signTex,
    facing: '+z',
    isCameraWall: true,
    bracketLength: 0.34,
  });
  frontSign.position.set(0, signY, d / 2 + 0.44);

  const northSign = createMountedSignboard({
    label: displayTitle,
    width: frontW,
    height: signH,
    depth: 0.16,
    texture: signTex,
    facing: '-z',
    isCameraWall: true,
    bracketLength: 0.34,
  });
  northSign.position.set(0, signY, -(d / 2 + 0.44));

  group.add(sideSign, oppSign, frontSign, northSign);

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.userData.isCameraWall = true;
    }
  });

  return group;
}

// 5. Gedung D (3-story white-grey L-backed academic building + Enterable Ground-Floor Frosted-Glass Corridor & Classroom!)
export function createGedungDWithClassroom(
  bounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    floorY: number;
    wallHeight: number;
  },
  backWing: BuildingRect,
  eastWing: BuildingRect,
  desks: DeskPlacement[],
  teacherDesk: { x: number; z: number },
  castShadow: boolean,
  anisotropy = 4,
): { group: THREE.Group; deskGroups: Map<string, THREE.Group> } {
  const group = new THREE.Group();
  const deskGroups = new Map<string, THREE.Group>();

  const whiteMat = createPbrStandardMaterial({
    kind: 'stuccoWhite',
    repeatX: 4,
    repeatY: 3,
    normalScale: 1.0,
    anisotropy,
    weatheringHeight: 1.2,
  });
  const lightGreyMat = createPbrStandardMaterial({
    kind: 'stuccoWhite',
    color: 0xd8dcde,
    repeatX: 4,
    repeatY: 2,
    normalScale: 1.0,
    anisotropy,
  });
  const silverFrameMat = new THREE.MeshStandardMaterial({ color: 0xa4acb2, roughness: 0.34, metalness: 0.65 });
  const charcoalMat = createPbrStandardMaterial({
    kind: 'charcoalConcrete',
    repeatX: 3,
    repeatY: 2,
    normalScale: 1.15,
    anisotropy,
  });
  const winMat = createArchitecturalGlassMaterial(0x4b6980, anisotropy, 2, 1);
  const frostedGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdce8ee,
    roughness: 0.24,
    metalness: 0.05,
    clearcoat: 0.8,
    clearcoatRoughness: 0.18,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
  });

  // --- A. 3-Story Gedung D Upper/Back Architectural Mass (North & East wings so camera from South/West never clips!) ---
  const floorH = 4.2;
  const totalH = floorH * 3; // 12.6m
  const buildWing = (rect: BuildingRect) => {
    const w = rect.maxX - rect.minX;
    const d = rect.maxZ - rect.minZ;
    const cx = (rect.minX + rect.maxX) / 2;
    const cz = (rect.minZ + rect.maxZ) / 2;
    const wing = new THREE.Group();
    wing.userData.isOccludingBuilding = true;
    wing.position.set(cx, 0, cz);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), whiteMat);
    body.position.y = totalH / 2;
    body.castShadow = castShadow;
    body.receiveShadow = true;
    wing.add(body);

    for (let fl = 1; fl <= 3; fl++) {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.32, 0.28, d + 0.32),
        fl === 3 ? charcoalMat : lightGreyMat,
      );
      band.position.y = fl * floorH;
      wing.add(band);
    }

    // Exterior balcony black railings on floors 2 & 3 facing South (+Z) for backWing
    if (rect.id === 'gedung_d_back') {
      for (let fl = 1; fl <= 2; fl++) {
        for (const rOff of [0.36, 0.72, 1.06]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(w - 0.8, 0.07, 0.08), charcoalMat);
          rail.position.set(0, fl * floorH + rOff, d / 2 + 0.14);
          wing.add(rail);
        }
        for (let wx = -w / 2 + 3.0; wx <= w / 2 - 2.6; wx += 4.6) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.9, 0.16), winMat);
          win.position.set(wx, fl * floorH + 2.2, d / 2 + 0.05);
          wing.add(win);
        }
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.68, 0.62, d + 0.68), charcoalMat);
      roof.position.y = totalH + 0.42;
      wing.add(roof);
    } else {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.68, 0.62, d + 0.68), charcoalMat);
      roof.position.y = totalH + 0.42;
      wing.add(roof);
    }
    wing.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.userData.isCameraWall = true;
      }
    });
    group.add(wing);
  };
  buildWing(backWing);
  buildWing(eastWing);

  // High bold "GEDUNG D" signboards readable from South (+Z), North (-Z), Jalan Tengah (-X), East Road (+X), and Corridor Entrance!
  const signTex = createArchSignTexture('GEDUNG D', '#1D2228', '#FFFFFF', 'FASILKOM-TI', anisotropy);
  const cw = bounds.maxX - bounds.minX;
  const cd = bounds.maxZ - bounds.minZ;
  const ccx = (bounds.minX + bounds.maxX) / 2;
  const ccz = (bounds.minZ + bounds.maxZ) / 2;
  const h = bounds.wallHeight;
  const doorWidth = S(4.4);
  const partStart = bounds.minX + doorWidth;
  const corridorDepth = 4.2;

  const gedungDSignFront = createMountedSignboard({
    label: 'GEDUNG D',
    width: 7.6,
    height: 1.72,
    depth: 0.16,
    texture: signTex,
    facing: '+z',
    isCameraWall: true,
    bracketLength: 0.34,
  });
  gedungDSignFront.position.set(ccx, totalH - 1.55, backWing.maxZ + 0.48);

  const gedungDSignNorth = createMountedSignboard({
    label: 'GEDUNG D',
    width: 7.6,
    height: 1.72,
    depth: 0.16,
    texture: signTex,
    facing: '-z',
    isCameraWall: true,
    bracketLength: 0.34,
  });
  gedungDSignNorth.position.set(ccx, floorH * 2 + 1.48, backWing.minZ - 0.48);

  const gedungDSignRoad = createMountedSignboard({
    label: 'GEDUNG D',
    width: 4.8,
    height: 1.42,
    depth: 0.16,
    texture: signTex,
    facing: '-x',
    isCameraWall: true,
    bracketLength: 0.34,
  });
  gedungDSignRoad.position.set(backWing.minX - 0.48, floorH * 2 + 1.48, (backWing.minZ + backWing.maxZ) / 2);

  const gedungDSignEast = createMountedSignboard({
    label: 'GEDUNG D',
    width: 7.6,
    height: 1.72,
    depth: 0.16,
    texture: signTex,
    facing: '+x',
    isCameraWall: true,
    bracketLength: 0.34,
  });
  gedungDSignEast.position.set(eastWing.maxX + 0.48, floorH * 2 + 1.48, ccz);

  const gedungDSignFrontCorridor = createMountedSignboard({
    label: 'GEDUNG D',
    width: 6.0,
    height: 1.32,
    depth: 0.16,
    texture: signTex,
    facing: '+z',
    isCameraRoof: true,
    bracketLength: 0.26,
  });
  gedungDSignFrontCorridor.position.set(bounds.minX + doorWidth * 0.5, h + 0.72, bounds.maxZ + corridorDepth + 0.36);

  group.add(
    gedungDSignFront,
    gedungDSignNorth,
    gedungDSignRoad,
    gedungDSignEast,
    gedungDSignFrontCorridor,
  );

  // --- B. Ground-Floor Enterable Ruang Kelas + Front Frosted-Glass Corridor ---
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(cw, 0.16, cd),
    new THREE.MeshStandardMaterial({ color: 0xefede6, roughness: 0.72 }),
  );
  floor.position.set(ccx, bounds.floorY, ccz);
  floor.receiveShadow = true;
  group.add(floor);

  // Spacious front corridor floor with white columns on black bases
  const corridorFloor = new THREE.Mesh(
    new THREE.BoxGeometry(cw + 1.4, 0.14, corridorDepth),
    new THREE.MeshStandardMaterial({ color: 0xdce0e2, roughness: 0.75 }),
  );
  corridorFloor.position.set(ccx, 0.07, bounds.maxZ + corridorDepth / 2);
  corridorFloor.receiveShadow = true;
  group.add(corridorFloor);

  // Corridor front white columns with black bases (wide open doorway entry at X=bounds.minX..partStart!)
  [bounds.minX, partStart + 0.25, partStart + (bounds.maxX - partStart) * 0.52, bounds.maxX].forEach((px) => {
    const colBase = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.05, 0.52), charcoalMat);
    colBase.position.set(px, 0.525, bounds.maxZ + corridorDepth - 0.25);
    colBase.userData.isCameraRoof = true;
    const colTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, h - 1.05, 0.42), whiteMat);
    colTop.position.set(px, 1.05 + (h - 1.05) / 2, bounds.maxZ + corridorDepth - 0.25);
    colTop.castShadow = castShadow;
    colTop.userData.isCameraRoof = true;
    group.add(colBase, colTop);
  });

  // Front corridor lintel beam (tagged camera roof so it never obscures player!)
  const corridorBeamMat = new THREE.MeshStandardMaterial({ color: PALETTE.charcoal, roughness: 0.68 });
  const corridorBeam = new THREE.Mesh(new THREE.BoxGeometry(cw + 1.4, 0.4, 0.65), corridorBeamMat);
  corridorBeam.position.set(ccx, h, bounds.maxZ + corridorDepth - 0.25);
  corridorBeam.userData.isCameraRoof = true;
  group.add(corridorBeam);

  // East wall (holds whiteboard) + North wall
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, h, cd), whiteMat);
  eastWall.position.set(bounds.maxX, h / 2, ccz);
  eastWall.castShadow = castShadow;
  eastWall.receiveShadow = true;
  eastWall.userData.isCameraWall = true;
  group.add(eastWall);

  const northWall = new THREE.Mesh(new THREE.BoxGeometry(cw, h, 0.42), whiteMat);
  northWall.position.set(ccx, h / 2, bounds.minZ);
  northWall.castShadow = castShadow;
  northWall.receiveShadow = true;
  northWall.userData.isCameraWall = true;
  group.add(northWall);

  // South wall (Z = bounds.maxZ): Frosted-Glass Partition from partStart to bounds.maxX, wide doorway at bounds.minX..partStart!
  const partEnd = bounds.maxX;
  const partW = partEnd - partStart;
  const partCx = (partStart + partEnd) / 2;

  const kneeWall = new THREE.Mesh(new THREE.BoxGeometry(partW, 0.96, 0.24), lightGreyMat);
  kneeWall.position.set(partCx, 0.48, bounds.maxZ);
  kneeWall.receiveShadow = true;
  kneeWall.userData.isCameraRoof = true;
  const glassPanel = new THREE.Mesh(new THREE.BoxGeometry(partW - 0.2, 2.95, 0.08), frostedGlassMat);
  glassPanel.position.set(partCx, 2.44, bounds.maxZ);
  glassPanel.renderOrder = 4;
  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(partW, 0.16, 0.24), silverFrameMat);
  topFrame.position.set(partCx, 3.96, bounds.maxZ);
  topFrame.userData.isCameraRoof = true;
  const midFrame = new THREE.Mesh(new THREE.BoxGeometry(partW, 0.09, 0.18), silverFrameMat);
  midFrame.position.set(partCx, 2.3, bounds.maxZ);
  midFrame.userData.isCameraRoof = true;
  group.add(kneeWall, glassPanel, topFrame, midFrame);
  for (let mx = partStart; mx <= partEnd + 0.05; mx += partW / 5) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.04, 0.2), silverFrameMat);
    mullion.position.set(mx, 2.48, bounds.maxZ);
    mullion.userData.isCameraRoof = true;
    group.add(mullion);
  }
  // Doorway frame pillar at west edge of corridor entrance (flush-butted below header, zero coplanar corner overlap)
  const doorPost = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.85, 0.28), silverFrameMat);
  doorPost.position.set(bounds.minX + 0.14, 1.925, bounds.maxZ);
  doorPost.userData.isCameraRoof = true;
  doorPost.userData.isBuildingDoor = true;
  doorPost.userData.doorRole = 'frame';
  const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(doorWidth, 0.22, 0.28), silverFrameMat);
  doorHeader.position.set(bounds.minX + doorWidth / 2, 3.96, bounds.maxZ);
  doorHeader.userData.isCameraRoof = true;
  doorHeader.userData.isBuildingDoor = true;
  doorHeader.userData.doorRole = 'frame';
  group.add(doorPost, doorHeader);

  // Room plaque beside doorway (clear standoff from glass partition mullions & crisp auto-fit typography)
  const roomSignTex = createArchSignTexture(
    'RUANG KELAS D-101',
    '#1D2228',
    '#FFFFFF',
    'Gedung D · Fasilkom-TI',
    anisotropy,
  );
  const roomSign = createMountedSignboard({
    label: 'RUANG KELAS D-101',
    width: 3.4,
    height: 0.86,
    depth: 0.1,
    texture: roomSignTex,
    facing: '+z',
    isCameraRoof: true,
    bracketLength: 0.18,
  });
  roomSign.position.set(partStart + 2.1, 3.22, bounds.maxZ + 0.28);
  group.add(roomSign);

  // Whiteboard on East wall (exact geometry compatible with wipe_c2)
  const boardTex = createArchSignTexture('PAPAN TULIS', '#1F4D36', '#F4F4F2', 'Gedung D · Ruang Kelas', anisotropy);
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.82, 5.4), charcoalMat);
  boardFrame.position.set(bounds.maxX - 0.22, 2.15, ccz);
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.65, 5.2),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.55 }),
  );
  board.position.set(bounds.maxX - 0.25, 2.15, ccz);
  group.add(boardFrame, board);

  // Student Desks + Chairs (exact IDs for tidy_c1_desk1..3 animations!)
  const deskWood = new THREE.MeshStandardMaterial({ color: 0xc2935c, roughness: 0.76 });
  const metalMat = new THREE.MeshStandardMaterial({ color: PALETTE.charcoal, roughness: 0.58 });
  for (const dk of desks) {
    const dg = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 1.45), deskWood);
    top.position.y = 0.76;
    top.castShadow = castShadow;
    top.receiveShadow = true;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 1.2), metalMat);
    legs.position.y = 0.36;
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.44), deskWood);
    chair.position.set(-0.78, 0.28, 0);
    dg.add(top, legs, chair);
    dg.position.set(dk.x, bounds.floorY, dk.z);
    group.add(dg);
    deskGroups.set(dk.id, dg);
  }

  // Teacher Desk
  const tDesk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.82, 2.2), deskWood);
  tDesk.position.set(teacherDesk.x, bounds.floorY + 0.41, teacherDesk.z);
  tDesk.castShadow = castShadow;
  group.add(tDesk);

  return { group, deskGroups };
}

// 6. Pendopo (Photos 3 & 5: Enterable open pavilion, thick black twin columns, reddish-brown pyramid hip roof #7A3B2E, ceramic floor, interior perimeter benches)
export function createPendopo(
  spec: { x: number; z: number; width: number; depth: number },
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(spec.x, 0, spec.z);

  const floorMat = createPbrStandardMaterial({
    kind: 'checkerPlaza',
    color: 0xf4f0e4,
    repeatX: 4,
    repeatY: 4,
    normalScale: 0.75,
    roughness: 0.72,
    anisotropy,
  });
  const pillarMat = createPbrStandardMaterial({
    kind: 'charcoalConcrete',
    repeatX: 2,
    repeatY: 3,
    normalScale: 1.05,
    roughness: 0.78,
    metalness: 0.12,
    anisotropy,
    weatheringHeight: 0.85,
  });
  const roofBeamMat = createPbrStandardMaterial({
    kind: 'charcoalConcrete',
    repeatX: 4,
    repeatY: 1,
    normalScale: 1.0,
    roughness: 0.72,
    metalness: 0.18,
    anisotropy,
  });
  const roofMat = createPbrStandardMaterial({
    kind: 'terracottaRoof',
    repeatX: 6,
    repeatY: 3,
    normalScale: 1.6,
    anisotropy,
  });
  const benchWood = createPbrStandardMaterial({
    kind: 'warmWood',
    repeatX: 3,
    repeatY: 1,
    normalScale: 1.25,
    anisotropy,
  });

  // Low ceramic tile floor slab (100% walkable!)
  const floor = new THREE.Mesh(new THREE.BoxGeometry(spec.width, 0.14, spec.depth), floorMat);
  floor.position.y = 0.07;
  floor.receiveShadow = true;
  group.add(floor);

  // 4 thick twin-style dark charcoal steel pillars at corners — tagged isCameraRoof so they fade if between camera & player
  const hw = spec.width / 2 - 0.55;
  const hd = spec.depth / 2 - 0.55;
  [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ].forEach(([px, pz]) => {
    const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.72, 0.96), pillarMat);
    pedestal.position.set(px, 0.42, pz);
    pedestal.userData.isCameraRoof = true;
    const shaftA = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.15, 0.32), pillarMat);
    shaftA.position.set(px - 0.18, 2.76, pz);
    shaftA.castShadow = castShadow;
    shaftA.userData.isCameraRoof = true;
    const shaftB = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.15, 0.32), pillarMat);
    shaftB.position.set(px + 0.18, 2.76, pz);
    shaftB.castShadow = castShadow;
    shaftB.userData.isCameraRoof = true;
    group.add(pedestal, shaftA, shaftB);
  });

  // Top fascia ring beam (tagged as camera roof so it fades transparently when player enters Pendopo!)
  const beam = new THREE.Mesh(new THREE.BoxGeometry(spec.width + 0.65, 0.38, spec.depth + 0.65), roofBeamMat);
  beam.position.y = 4.85;
  beam.userData.isCameraRoof = true;
  group.add(beam);

  // Two-tier reddish-brown pyramid hip roof (#7A3B2E, top ~9.45m)
  const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(spec.width * 0.8, 2.6, 4), roofMat);
  lowerRoof.position.y = 6.22;
  lowerRoof.rotation.y = Math.PI / 4;
  lowerRoof.castShadow = castShadow;
  lowerRoof.userData.isCameraRoof = true;

  const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(spec.width * 0.46, 2.15, 4), roofMat);
  upperRoof.position.y = 7.92;
  upperRoof.rotation.y = Math.PI / 4;
  upperRoof.castShadow = castShadow;
  upperRoof.userData.isCameraRoof = true;

  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), roofBeamMat);
  crown.position.y = 9.15;
  crown.userData.isCameraRoof = true;
  group.add(lowerRoof, upperRoof, crown);

  // Bold high-contrast "PENDOPO" signboards mounted cleanly outside fascia beam & strictly below lowerRoof eave (4.92m)
  const pendopoSignTex = createArchSignTexture(
    'PENDOPO',
    '#1D2228',
    '#FFFFFF',
    'FASILKOM-TI',
    anisotropy,
    '#E8D27C',
  );
  const pendopoSignY = 4.18;

  const signWest = createMountedSignboard({
    label: 'PENDOPO',
    width: 5.4,
    height: 1.24,
    depth: 0.14,
    texture: pendopoSignTex,
    facing: '-x',
    isCameraRoof: true,
    bracketLength: 0.26,
  });
  signWest.position.set(-(spec.width / 2 + 0.48), pendopoSignY, 0);

  const signNorth = createMountedSignboard({
    label: 'PENDOPO',
    width: 5.4,
    height: 1.24,
    depth: 0.14,
    texture: pendopoSignTex,
    facing: '-z',
    isCameraRoof: true,
    bracketLength: 0.26,
  });
  signNorth.position.set(0, pendopoSignY, -(spec.depth / 2 + 0.48));

  const signSouth = createMountedSignboard({
    label: 'PENDOPO',
    width: 5.4,
    height: 1.24,
    depth: 0.14,
    texture: pendopoSignTex,
    facing: '+z',
    isCameraRoof: true,
    bracketLength: 0.26,
  });
  signSouth.position.set(0, pendopoSignY, spec.depth / 2 + 0.48);

  group.add(signWest, signNorth, signSouth);

  // Interior human-scale wooden benches along East edge + flanking NE/SE corner seating (West/North/South entrances stay wide open!)
  const eastBench = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, spec.depth - 2.6), benchWood);
  eastBench.position.set(hw - 0.2, 0.36, 0);
  eastBench.castShadow = castShadow;
  eastBench.receiveShadow = true;
  const eastBack = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, spec.depth - 2.8), pillarMat);
  eastBack.position.set(hw + 0.08, 0.72, 0);
  const neBench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.48, 0.6), benchWood);
  neBench.position.set(hw - 1.9, 0.36, -hd + 0.22);
  neBench.castShadow = castShadow;
  const seBench = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.48, 0.6), benchWood);
  seBench.position.set(hw - 1.9, 0.36, hd - 0.22);
  seBench.castShadow = castShadow;
  group.add(eastBench, eastBack, neBench, seBench);

  return group;
}

// 7. Tiered Outdoor Seating Podium (crisp 3-step amphitheater concrete seating rising toward South behind Pendopo/Plaza!)
export function createTieredPodium(
  spec: { minX: number; maxX: number; minZ: number; maxZ: number },
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const w = spec.maxX - spec.minX;
  const d = spec.maxZ - spec.minZ;
  const cx = (spec.minX + spec.maxX) / 2;
  const cz = (spec.minZ + spec.maxZ) / 2;
  group.position.set(cx, 0, cz);

  const riserMat = createPbrStandardMaterial({
    kind: 'stuccoWhite',
    repeatX: 4,
    repeatY: 1,
    normalScale: 0.9,
    weatheringHeight: 0.75,
  });
  const seatTopMat = createPbrStandardMaterial({
    kind: 'stoneSlab',
    color: 0xd8dce0,
    repeatX: 4,
    repeatY: 2,
    normalScale: 0.85,
  });
  const trimMat = createPbrStandardMaterial({
    kind: 'charcoalConcrete',
    repeatX: 3,
    repeatY: 1,
    normalScale: 1.0,
  });

  const tiers = [
    { zOff: -d * 0.34, depth: d * 0.33, height: 0.54 },
    { zOff: 0, depth: d * 0.34, height: 1.12 },
    { zOff: d * 0.34, depth: d * 0.34, height: 1.72 },
  ];
  for (const t of tiers) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(w, t.height, t.depth), riserMat);
    step.position.set(0, t.height / 2, t.zOff);
    step.castShadow = castShadow;
    step.receiveShadow = true;
    step.userData.isCameraWall = true;

    const seatSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.1, t.depth + 0.08), seatTopMat);
    seatSlab.position.set(0, t.height + 0.05, t.zOff);
    seatSlab.receiveShadow = true;

    const noseStrip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 0.07, 0.1), trimMat);
    noseStrip.position.set(0, t.height + 0.055, t.zOff - t.depth / 2);
    group.add(step, seatSlab, noseStrip);
  }

  // Low stepped architectural cheek walls framing both sides of the tiered seating podium
  [-w / 2 - 0.15, w / 2 + 0.15].forEach((sx) => {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.9, d + 0.16), trimMat);
    cheek.position.set(sx, 0.95, 0);
    cheek.castShadow = castShadow;
    cheek.receiveShadow = true;
    group.add(cheek);
  });

  return group;
}

// 8. Giant Banyan Tree (Pohon Beringin Raksasa + Batang Lebar Berakar Gantung Lebat + Bangku Melingkar Setinggi Manusia!)
export function createGiantBanyanTree(
  spec: { x: number; z: number; benchRadius: number },
  contactShadowTex: THREE.CanvasTexture,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(spec.x, 0, spec.z);

  const barkMat = createPbrStandardMaterial({
    kind: 'barkBanyan',
    color: 0xd4c2b0,
    repeatX: 3,
    repeatY: 4,
    normalScale: 2.1,
    roughness: 0.96,
  });
  const rootMat = createPbrStandardMaterial({
    kind: 'barkBanyan',
    color: 0xe2ceb8,
    repeatX: 1.5,
    repeatY: 5,
    normalScale: 1.85,
    roughness: 0.94,
  });
  const rootDarkMat = createPbrStandardMaterial({
    kind: 'barkBanyan',
    color: 0xb29a85,
    repeatX: 1.5,
    repeatY: 5,
    normalScale: 1.95,
    roughness: 0.96,
  });
  const foliageDark = createRealisticFoliageMaterial(0x285626, 4, {
    swayAmp: 0.068,
    swayFreq: 1.25,
    sssStrength: 0.38,
    repeat: 3.4,
  });
  const foliageMid = createRealisticFoliageMaterial(0x3b6e33, 4, {
    swayAmp: 0.082,
    swayFreq: 1.38,
    sssStrength: 0.46,
    repeat: 3.2,
  });
  const foliageSun = createRealisticFoliageMaterial(0x4e853c, 4, {
    swayAmp: 0.095,
    swayFreq: 1.48,
    sssStrength: 0.54,
    repeat: 3.0,
  });
  const curbMat = createPbrStandardMaterial({
    kind: 'stoneSlab',
    color: 0x9aa09a,
    repeatX: 8,
    repeatY: 1,
    normalScale: 1.35,
    roughness: 0.92,
  });
  const benchSlatMat = createPbrStandardMaterial({
    kind: 'darkWood',
    color: 0xd4bfa8,
    repeatX: 10,
    repeatY: 1.5,
    normalScale: 1.3,
    roughness: 0.82,
  });
  const benchFrameMat = createPbrStandardMaterial({
    kind: 'charcoalConcrete',
    repeatX: 1,
    repeatY: 1,
    roughness: 0.48,
    metalness: 0.52,
  });

  // Ground shadow disc
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(18.2, 18.2),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  shadow.userData.noGtao = true;
  group.add(shadow);

  // Circular low planter curb + continuous slatted circular bench (HUMAN seat height 0.48m!) + slim backrest ring
  const benchR = spec.benchRadius;
  const curb = new THREE.Mesh(
    new THREE.CylinderGeometry(benchR - 0.34, benchR - 0.24, 0.34, 36),
    curbMat,
  );
  curb.position.y = 0.17;
  curb.receiveShadow = true;
  curb.castShadow = castShadow;
  const soilBed = new THREE.Mesh(
    new THREE.CylinderGeometry(benchR - 0.46, benchR - 0.46, 0.38, 28),
    createPbrStandardMaterial({
      kind: 'soilMulch',
      repeatX: 4,
      repeatY: 4,
      normalScale: 1.8,
      roughness: 0.98,
    }),
  );
  soilBed.position.y = 0.19;
  soilBed.receiveShadow = true;
  group.add(curb, soilBed);

  // Continuous circular slatted dark wood seat ring (y = 0.48m human seat height) + inner backrest ring
  const seatOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(benchR + 0.22, benchR + 0.22, 0.08, 36, 1, false),
    benchSlatMat,
  );
  seatOuter.position.y = 0.48;
  seatOuter.castShadow = castShadow;
  seatOuter.receiveShadow = true;

  const backrestRing = new THREE.Mesh(
    new THREE.TorusGeometry(benchR - 0.38, 0.06, 10, 36),
    benchSlatMat,
  );
  backrestRing.rotation.x = Math.PI / 2;
  backrestRing.position.y = 0.8;
  backrestRing.castShadow = castShadow;

  const legGeo = new THREE.BoxGeometry(0.08, 0.48, 0.08);
  const backPostGeo = new THREE.BoxGeometry(0.055, 0.44, 0.055);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const leg = new THREE.Mesh(legGeo, benchFrameMat);
    leg.position.set(Math.cos(a) * (benchR + 0.04), 0.24, Math.sin(a) * (benchR + 0.04));
    leg.castShadow = castShadow;
    const backPost = new THREE.Mesh(backPostGeo, benchFrameMat);
    backPost.position.set(Math.cos(a) * (benchR - 0.38), 0.64, Math.sin(a) * (benchR - 0.38));
    group.add(leg, backPost);
  }
  group.add(seatOuter, backrestRing);

  // MASSIVE organically furrowed interwoven root-column trunk core proportional to the scaled plaza
  const trunkGeo = new THREE.CylinderGeometry(1.75, 2.35, 7.6, 18, 6);
  const tkPos = trunkGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tkPos.count; i++) {
    const x = tkPos.getX(i);
    const y = tkPos.getY(i);
    const z = tkPos.getZ(i);
    const ang = Math.atan2(z, x);
    const hNorm = (y + 3.8) / 7.6;
    const ribWave = 1.0 + Math.sin(ang * 7.0 + hNorm * 2.4) * 0.1 + Math.cos(ang * 13.0 - hNorm * 3.1) * 0.045;
    const flare = hNorm < 0.25 ? 1.0 + (0.25 - hNorm) * 0.45 : 1.0;
    tkPos.setXYZ(i, x * ribWave * flare, y, z * ribWave * flare);
  }
  trunkGeo.computeVertexNormals();
  const trunkCore = new THREE.Mesh(trunkGeo, barkMat);
  trunkCore.position.y = 3.85;
  trunkCore.castShadow = castShadow;
  trunkCore.receiveShadow = true;
  group.add(trunkCore);

  // 14 thick gnarled vertical & buttress bark ribs fused around the massive trunk
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const rad = 1.68 + (i % 2) * 0.32;
    const rib = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.42, 7.3, 8),
      i % 2 === 0 ? barkMat : rootDarkMat,
    );
    rib.position.set(Math.cos(a) * rad, 3.7, Math.sin(a) * rad);
    rib.rotation.z = Math.cos(a) * 0.08;
    rib.rotation.x = -Math.sin(a) * 0.08;
    rib.castShadow = castShadow;
    rib.receiveShadow = true;
    group.add(rib);
  }

  // Spreading horizontal banyan limbs radiating out under the high canopy
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.18;
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 5.4, 8), barkMat);
    limb.position.set(Math.cos(a) * 2.9, 7.6, Math.sin(a) * 2.9);
    limb.rotation.z = -Math.cos(a) * 1.18;
    limb.rotation.x = Math.sin(a) * 1.18;
    limb.castShadow = castShadow;
    group.add(limb);
  }

  // Grounded aerial roots wrapping from upper canopy down into planter bed
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + (i % 3) * 0.08;
    const rad = 2.2 + (i % 3) * 0.36;
    const topY = 8.0 + (i % 2) * 0.35;
    const bottomY = 0.28;
    const rootLen = topY - bottomY;
    const thick = i % 3 === 0 ? 0.1 : 0.065;
    const root = new THREE.Mesh(
      new THREE.CylinderGeometry(thick * 0.72, thick, rootLen, 6),
      i % 2 === 0 ? rootMat : rootDarkMat,
    );
    const slant = 0.09 + (i % 3) * 0.04;
    root.position.set(Math.cos(a) * rad, (topY + bottomY) / 2, Math.sin(a) * rad);
    root.rotation.z = -Math.cos(a) * slant;
    root.rotation.x = Math.sin(a) * slant;
    root.castShadow = castShadow;
    group.add(root);
  }

  // Outer curtain of free-hanging aerial roots cascading down from canopy limbs + organic vine leaf tufts
  const vineLeafMat = createRealisticFoliageMaterial(0x3a6e33, 4, {
    swayAmp: 0.11,
    swayFreq: 1.75,
    sssStrength: 0.48,
    repeat: 1.8,
  });
  const vineTuftGeo = createOrganicCanopyGeometry(0.42, 1, 88, 0.22);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2 + (i % 4) * 0.07;
    const isOuterTendril = i % 3 === 2;
    const rad = isOuterTendril ? 4.25 + (i % 2) * 0.75 : 3.15 + (i % 3) * 0.3;
    const topY = isOuterTendril ? 7.9 : 8.2;
    const bottomY = isOuterTendril ? 2.1 + (i % 3) * 0.45 : 0.34;
    const rootLen = topY - bottomY;
    const thick = isOuterTendril ? 0.04 : 0.06 + (i % 2) * 0.025;
    const root = new THREE.Mesh(
      new THREE.CylinderGeometry(thick * 0.65, thick, rootLen, 6),
      i % 2 === 0 ? rootMat : rootDarkMat,
    );
    const slant = isOuterTendril ? 0.04 : 0.13;
    root.position.set(Math.cos(a) * rad, (topY + bottomY) / 2, Math.sin(a) * rad);
    root.rotation.z = -Math.cos(a) * slant;
    root.rotation.x = Math.sin(a) * slant;
    group.add(root);

    if (i % 4 === 0) {
      const tuft = new THREE.Mesh(vineTuftGeo, vineLeafMat);
      tuft.scale.set(0.85, 1.45, 0.85);
      tuft.position.set(Math.cos(a) * (rad + 0.16), topY - 1.55 - (i % 3) * 0.35, Math.sin(a) * (rad + 0.16));
      group.add(tuft);
    }
  }

  // Broad lush spreading banyan canopy — organically displaced multi-lobe clusters (elevated high y=8.3..12.4m, tagged camera roof!)
  const clusters: Array<[number, number, number, number, number]> = [
    [0, 10.2, 0, 4.9, 1],
    [-4.2, 8.6, 2.0, 3.6, 0],
    [4.2, 8.7, 1.9, 3.5, 1],
    [-3.6, 8.7, -3.1, 3.6, 1],
    [3.7, 8.4, -3.2, 3.45, 0],
    [0.2, 8.3, 4.3, 3.4, 0],
    [-0.3, 8.4, -4.4, 3.4, 1],
    [0, 12.1, 0.3, 3.5, 2],
    [-2.4, 11.1, 2.3, 2.75, 2],
    [2.6, 11.0, -2.1, 2.65, 2],
    [-2.8, 10.7, -2.2, 2.55, 1],
    [2.9, 10.6, 2.4, 2.55, 2],
  ];
  clusters.forEach(([cx, cy, cz, r, matTier], idx) => {
    const geo = createOrganicCanopyGeometry(r, 2, 131 + idx * 17, 0.19);
    const mat = matTier === 0 ? foliageDark : matTier === 1 ? foliageMid : foliageSun;
    const puff = new THREE.Mesh(geo, mat);
    puff.scale.set(1.18, 0.72, 1.18);
    puff.position.set(cx, cy, cz);
    puff.rotation.y = idx * 0.9;
    puff.castShadow = castShadow;
    puff.receiveShadow = true;
    puff.userData.isCameraRoof = true;
    group.add(puff);
  });

  return group;
}

// 9. Tall Tropical Palm Tree (Deretan Pohon Palem Tinggi di depan Gedung D)
let palmSeedCounter = 0;

/**
 * Builds an arched, tapered pinnate tropical palm frond with V-folded feathery leaflet segments.
 */
function createArchedPalmFrondGeometry(length: number, maxWidth: number): THREE.BufferGeometry {
  const segments = 9;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const z = t * length;
    // Natural graceful palm arch: rises near stem, curves gracefully outward & droops at tip
    const y = Math.sin(t * Math.PI * 0.78) * 0.72 - t * t * 0.58;
    // Tapered feather profile with gentle scalloped leaflet notches
    const env = Math.sin(Math.pow(t, 0.75) * Math.PI);
    const notch = i > 0 && i < segments ? (i % 2 === 0 ? 1.0 : 0.72) : 0.08;
    const halfW = maxWidth * env * notch;
    const droopV = halfW * 0.34; // Natural V-fold downward along blade edges

    // 3 vertices per cross-section: Left edge, Spine center, Right edge
    positions.push(-halfW, y - droopV, z);
    uvs.push(0, t);

    positions.push(0, y + 0.04, z);
    uvs.push(0.5, t);

    positions.push(halfW, y - droopV, z);
    uvs.push(1, t);

    if (i < segments) {
      const row = i * 3;
      const next = (i + 1) * 3;
      // Left half
      indices.push(row + 0, next + 0, row + 1);
      indices.push(row + 1, next + 0, next + 1);
      // Right half
      indices.push(row + 1, next + 1, row + 2);
      indices.push(row + 2, next + 1, next + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createPalmTree(
  scale: number,
  contactShadowTex: THREE.CanvasTexture,
  castShadow: boolean,
): THREE.Group {
  const seed = ++palmSeedCounter * 23;
  const group = new THREE.Group();
  const trunkMat = createPbrStandardMaterial({
    kind: 'barkPalm',
    color: 0xe6ddd0,
    repeatX: 2,
    repeatY: 3,
    normalScale: 1.7,
    roughness: 0.94,
  });
  const crownShaftMat = createPbrStandardMaterial({
    kind: 'foliageCanopy',
    color: 0x3b6c34,
    repeatX: 1.5,
    repeatY: 2,
    normalScale: 0.9,
    roughness: 0.72,
  });
  const leafMat = createRealisticFoliageMaterial(0x3c7634, 4, {
    swayAmp: 0.13,
    swayFreq: 1.65,
    sssStrength: 0.56,
    repeat: 1.8,
    side: THREE.DoubleSide,
  });
  const leafTipMat = createRealisticFoliageMaterial(0x4f8c3e, 4, {
    swayAmp: 0.15,
    swayFreq: 1.75,
    sssStrength: 0.62,
    repeat: 1.6,
    side: THREE.DoubleSide,
  });
  const coconutMat = createPbrStandardMaterial({
    kind: 'barkBanyan',
    color: 0x7c5a38,
    repeatX: 1,
    repeatY: 1,
    roughness: 0.85,
  });

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  shadow.userData.noGtao = true;
  group.add(shadow);

  // Tall gracefully curving ringed slender palm trunk (6.6m tall)
  const segs = 6;
  const segH = 1.1;
  let lastX = 0;
  let lastZ = 0;
  for (let i = 0; i < segs; i++) {
    const rTop = 0.25 - i * 0.018;
    const rBot = i === 0 ? 0.34 : 0.28 - i * 0.018;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH + 0.05, 11), trunkMat);
    const px = Math.sin(i * 0.24 + seed * 0.1) * 0.18;
    const pz = Math.cos(i * 0.18 + seed * 0.2) * 0.08;
    seg.position.set(px, segH * i + segH / 2, pz);
    seg.rotation.z = -(px - lastX) * 0.18;
    seg.castShadow = castShadow;
    seg.receiveShadow = true;
    group.add(seg);
    lastX = px;
    lastZ = pz;
  }

  // Crown shaft + coconut cluster + 11 arched feathered pinnate palm fronds in 2 tiers
  const crownY = segs * segH;
  const crown = new THREE.Group();
  crown.position.set(lastX, crownY, lastZ);

  const heart = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.82, 10), crownShaftMat);
  heart.position.y = 0.28;
  heart.castShadow = castShadow;
  crown.add(heart);

  // Small cluster of 4 coconuts tucked under the crownshaft
  const cocoGeo = new THREE.SphereGeometry(0.11, 8, 7);
  for (let c = 0; c < 4; c++) {
    const ca = (c / 4) * Math.PI * 2 + 0.4;
    const coco = new THREE.Mesh(cocoGeo, coconutMat);
    coco.scale.set(1.0, 1.25, 1.0);
    coco.position.set(Math.cos(ca) * 0.19, 0.02, Math.sin(ca) * 0.19);
    crown.add(coco);
  }

  const lowerFrondGeo = createArchedPalmFrondGeometry(2.75, 0.56);
  const upperFrondGeo = createArchedPalmFrondGeometry(2.15, 0.46);

  // Lower tier: 7 broad drooping tropical fronds
  for (let f = 0; f < 7; f++) {
    const a = (f / 7) * Math.PI * 2 + (seed % 5) * 0.2;
    const frond = new THREE.Mesh(lowerFrondGeo, leafMat);
    frond.position.y = 0.52;
    frond.rotation.y = a;
    frond.rotation.x = 0.1 + (f % 2) * 0.08;
    frond.castShadow = castShadow;
    frond.receiveShadow = true;
    crown.add(frond);
  }
  // Upper crown tier: 4 buoyant upright sunlit fronds
  for (let f = 0; f < 4; f++) {
    const a = (f / 4) * Math.PI * 2 + 0.42 + (seed % 5) * 0.2;
    const frond = new THREE.Mesh(upperFrondGeo, leafTipMat);
    frond.position.y = 0.68;
    frond.rotation.y = a;
    frond.rotation.x = -0.34;
    frond.castShadow = castShadow;
    crown.add(frond);
  }
  group.add(crown);

  group.scale.setScalar(scale);
  return group;
}

// 10. PISD Small Central Building
export function createPisdBuilding(
  rect: BuildingRect,
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  const w = rect.maxX - rect.minX;
  const d = rect.maxZ - rect.minZ;
  group.position.set((rect.minX + rect.maxX) / 2, 0, (rect.minZ + rect.maxZ) / 2);

  const whiteMat = createPbrStandardMaterial({ kind: 'stuccoWhite', repeatX: 2, repeatY: 1.5, anisotropy, weatheringHeight: 0.8 });
  const darkMat = createPbrStandardMaterial({ kind: 'charcoalConcrete', repeatX: 2, repeatY: 1, anisotropy });
  const glassMat = createRealisticDoorPanelMaterial(anisotropy);
  const roofMat = createPbrStandardMaterial({ kind: 'terracottaRoof', repeatX: 4, repeatY: 2, normalScale: 1.55, anisotropy });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.35, d + 0.2), darkMat);
  plinth.position.y = 0.175;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, 3.1, d), whiteMat);
  body.position.y = 1.9;
  body.castShadow = castShadow;
  body.receiveShadow = true;
  body.userData.isCameraWall = true;

  // Front & East glass entrance windows facing main avenue (solid blue, clear proud offset)
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.95, d * 0.56), glassMat);
  frontGlass.position.set(w / 2 + 0.03, 1.4, 0);
  frontGlass.userData.isBuildingDoor = true;
  frontGlass.userData.doorRole = 'panel';
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.82, 1.35, 4), roofMat);
  roof.position.y = 4.1;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = castShadow;
  roof.userData.isCameraWall = true;

  const signTex = createArchSignTexture('PISD', '#23272B', '#F4F4F2', undefined, anisotropy);
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 });
  const signF = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.72, 0.12), signMat);
  signF.position.set(0, 3.25, d / 2 + 0.14);
  const signE = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.72, 2.4), signMat);
  signE.position.set(w / 2 + 0.14, 3.25, 0);

  group.add(plinth, body, frontGlass, roof, signF, signE);
  return group;
}

// 11. Wifi Corner & Octagon (White columns on black bases, long student benches, bold readable signboards!)
export function createWifiCornerOctagon(
  wifiSpec: { x: number; z: number; width: number; depth: number },
  octSpec: { x: number; z: number; radius: number },
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  const whiteMat = createPbrStandardMaterial({ kind: 'stuccoWhite', repeatX: 2, repeatY: 2, anisotropy, weatheringHeight: 0.8 });
  const darkMat = createPbrStandardMaterial({ kind: 'charcoalConcrete', repeatX: 2, repeatY: 1, anisotropy });
  const wifiRoofMat = createPbrStandardMaterial({ kind: 'darkRoofMetal', repeatX: 4, repeatY: 3, metalness: 0.25, anisotropy });
  const octRoofMat = createPbrStandardMaterial({ kind: 'terracottaRoof', repeatX: 6, repeatY: 3, normalScale: 1.6, anisotropy });
  const floorMat = createPbrStandardMaterial({ kind: 'checkerPlaza', color: 0xe6eaea, repeatX: 4, repeatY: 4, normalScale: 0.7, anisotropy });
  const benchMat = createPbrStandardMaterial({ kind: 'warmWood', repeatX: 2.5, repeatY: 1, normalScale: 1.25, anisotropy });

  // --- Wifi Corner colonnade (spacious double work tables + student benches + charging post) ---
  const wifi = new THREE.Group();
  wifi.position.set(wifiSpec.x, 0, wifiSpec.z);

  const wFloor = new THREE.Mesh(new THREE.BoxGeometry(wifiSpec.width, 0.14, wifiSpec.depth), floorMat);
  wFloor.position.y = 0.07;
  wFloor.receiveShadow = true;
  wifi.add(wFloor);

  const hw = wifiSpec.width / 2 - 0.75;
  const hd = wifiSpec.depth / 2 - 0.7;
  [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ].forEach(([cx, cz]) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.9, 0.52), darkMat);
    base.position.set(cx, 0.48, cz);
    base.userData.isCameraRoof = true;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.1, 0.4), whiteMat);
    col.position.set(cx, 2.45, cz);
    col.castShadow = castShadow;
    col.userData.isCameraRoof = true;
    wifi.add(base, col);
  });

  const wRoof = new THREE.Mesh(new THREE.BoxGeometry(wifiSpec.width + 0.7, 0.34, wifiSpec.depth + 0.7), wifiRoofMat);
  wRoof.position.y = 4.08;
  wRoof.castShadow = castShadow;
  wRoof.userData.isCameraRoof = true;
  wifi.add(wRoof);

  // Two spacious wooden work tables + flanking student benches + central charging pillar
  [-2.5, 2.5].forEach((tx) => {
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.76, 1.0), benchMat);
    table.position.set(tx, 0.45, 0);
    table.castShadow = castShadow;
    wifi.add(table);
    [-1.12, 1.12].forEach((bz) => {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.46, 0.46), darkMat);
      bench.position.set(tx, 0.3, bz);
      wifi.add(bench);
    });
  });
  const chargePost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.25, 0.32), darkMat);
  chargePost.position.set(0, 0.7, 0);
  const chargeAccent = new THREE.Mesh(
    new THREE.BoxGeometry(0.35, 0.14, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.4, roughness: 0.3 }),
  );
  chargeAccent.position.set(0, 1.18, 0);
  wifi.add(chargePost, chargeAccent);

  // Rooftop-mounted "WIFI CORNER" signboards strictly above wRoof top (4.25m) facing South, East & North
  const wifiSignTex = createArchSignTexture('WIFI CORNER', '#1D2228', '#FFFFFF', undefined, anisotropy);
  const wifiSignY = 4.94;
  const wifiSignF = createMountedSignboard({
    label: 'WIFI CORNER',
    width: 5.2,
    height: 1.15,
    depth: 0.14,
    texture: wifiSignTex,
    facing: '+z',
    isCameraRoof: true,
    supportLegHeight: 0.18,
  });
  wifiSignF.position.set(0, wifiSignY, wifiSpec.depth / 2 + 0.24);

  const wifiSignE = createMountedSignboard({
    label: 'WIFI CORNER',
    width: 5.2,
    height: 1.15,
    depth: 0.14,
    texture: wifiSignTex,
    facing: '+x',
    isCameraRoof: true,
    supportLegHeight: 0.18,
  });
  wifiSignE.position.set(wifiSpec.width / 2 + 0.24, wifiSignY, 0);

  const wifiSignN = createMountedSignboard({
    label: 'WIFI CORNER',
    width: 5.2,
    height: 1.15,
    depth: 0.14,
    texture: wifiSignTex,
    facing: '-z',
    isCameraRoof: true,
    supportLegHeight: 0.18,
  });
  wifiSignN.position.set(0, wifiSignY, -(wifiSpec.depth / 2 + 0.24));

  wifi.add(wifiSignF, wifiSignE, wifiSignN);
  group.add(wifi);

  // --- Octagon student pavilion (bold "OKTAGON" signboards + central table + 4 perimeter benches!) ---
  const oct = new THREE.Group();
  oct.position.set(octSpec.x, 0, octSpec.z);

  const octFloor = new THREE.Mesh(
    new THREE.CylinderGeometry(octSpec.radius, octSpec.radius + 0.22, 0.16, 8),
    floorMat,
  );
  octFloor.position.y = 0.08;
  octFloor.receiveShadow = true;
  oct.add(octFloor);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const r = octSpec.radius - 0.48;
    if (i % 2 === 0) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.85, 0.46), darkMat);
      base.position.set(Math.cos(a) * r, 0.48, Math.sin(a) * r);
      base.userData.isCameraRoof = true;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.36, 3.35, 0.36), whiteMat);
      col.position.set(Math.cos(a) * r, 2.55, Math.sin(a) * r);
      col.castShadow = castShadow;
      col.userData.isCameraRoof = true;
      oct.add(base, col);
    } else {
      // 4 perimeter wooden benches placed cleanly between alternate sides (leaving 4 wide open walk-through entries!)
      const bR = octSpec.radius - 1.15;
      const b = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.46, 0.52), benchMat);
      b.position.set(Math.cos(a) * bR, 0.32, Math.sin(a) * bR);
      b.rotation.y = -a + Math.PI / 2;
      b.castShadow = castShadow;
      oct.add(b);
    }
  }

  // Octagonal center table (human height 0.78m)
  const octTable = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 0.78, 8), benchMat);
  octTable.position.y = 0.47;
  octTable.castShadow = castShadow;
  oct.add(octTable);

  const octRoof = new THREE.Mesh(
    new THREE.ConeGeometry(octSpec.radius + 0.65, 2.1, 8),
    octRoofMat,
  );
  octRoof.position.y = 5.3;
  octRoof.castShadow = castShadow;
  octRoof.userData.isCameraRoof = true;
  oct.add(octRoof);

  // "OKTAGON" signboards mounted cleanly strictly BELOW octRoof cone bottom (4.25m) & outside corner columns
  const octSignTex = createArchSignTexture('OKTAGON', '#1D2228', '#FFFFFF', undefined, anisotropy);
  const octSignY = 3.65;
  const octOffset = octSpec.radius + 0.16;

  const octSignE = createMountedSignboard({
    label: 'OKTAGON',
    width: 3.9,
    height: 0.96,
    depth: 0.14,
    texture: octSignTex,
    facing: '+x',
    isCameraRoof: true,
    bracketLength: 0.3,
  });
  octSignE.position.set(octOffset, octSignY, 0);

  const octSignW = createMountedSignboard({
    label: 'OKTAGON',
    width: 3.9,
    height: 0.96,
    depth: 0.14,
    texture: octSignTex,
    facing: '-x',
    isCameraRoof: true,
    bracketLength: 0.3,
  });
  octSignW.position.set(-octOffset, octSignY, 0);

  const octSignS = createMountedSignboard({
    label: 'OKTAGON',
    width: 3.9,
    height: 0.96,
    depth: 0.14,
    texture: octSignTex,
    facing: '+z',
    isCameraRoof: true,
    bracketLength: 0.3,
  });
  octSignS.position.set(0, octSignY, octOffset);

  const octSignN = createMountedSignboard({
    label: 'OKTAGON',
    width: 3.9,
    height: 0.96,
    depth: 0.14,
    texture: octSignTex,
    facing: '-z',
    isCameraRoof: true,
    bracketLength: 0.3,
  });
  octSignN.position.set(0, octSignY, -octOffset);

  oct.add(octSignE, octSignW, octSignS, octSignN);
  group.add(oct);

  return group;
}

// 12. Coffee Shop / Kantin "Ten" (Bab 1 Canteen behind Gedung D, facing South & West toward Parkiran Motor!)
export function createKantin10KV(
  stall: { x: number; z: number; width: number; depth: number },
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  group.userData.isOccludingBuilding = true;
  group.position.set(stall.x, 0, stall.z);

  const charcoalMat = createPbrStandardMaterial({ kind: 'charcoalConcrete', repeatX: 4, repeatY: 2, anisotropy, weatheringHeight: 0.9 });
  const creamMat = createPbrStandardMaterial({ kind: 'stuccoCream', repeatX: 2, repeatY: 2, anisotropy, weatheringHeight: 0.9 });
  const woodMat = createPbrStandardMaterial({ kind: 'warmWood', repeatX: 4, repeatY: 1, normalScale: 1.25, anisotropy });
  const glassMat = createRealisticDoorPanelMaterial(anisotropy);
  const awningMat = createPbrStandardMaterial({ kind: 'terracottaRoof', repeatX: 6, repeatY: 2, normalScale: 1.5, anisotropy });

  // Main building volume (faces +Z South onto terrace & parking lot)
  const backBody = new THREE.Mesh(new THREE.BoxGeometry(stall.width, 4.6, stall.depth - 1.2), charcoalMat);
  backBody.position.set(0, 2.3, -0.5);
  backBody.castShadow = castShadow;
  backBody.receiveShadow = true;
  backBody.userData.isCameraWall = true;
  group.add(backBody);

  // Cream decorative side framing
  [-stall.width / 2 + 0.8, stall.width / 2 - 0.8].forEach((sx) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.65, 4.65, stall.depth), creamMat);
    wing.position.set(sx, 2.325, 0);
    wing.castShadow = castShadow;
    wing.userData.isCameraWall = true;
    group.add(wing);
  });

  // Human-scale service counter + warm wood display shelf facing +Z terrace
  const counter = new THREE.Mesh(new THREE.BoxGeometry(stall.width - 3.8, 1.08, 1.35), woodMat);
  counter.position.set(0, 0.54, stall.depth / 2 - 0.55);
  counter.castShadow = castShadow;
  counter.receiveShadow = true;
  group.add(counter);

  // Glass storefront windows behind counter + illuminated menu header band (proud of backBody front face at stall.depth/2 - 1.10)
  const glassBay = new THREE.Mesh(new THREE.BoxGeometry(stall.width - 4.4, 2.15, 0.16), glassMat);
  glassBay.position.set(0, 2.45, stall.depth / 2 - 1.04);
  glassBay.userData.isBuildingDoor = true;
  glassBay.userData.doorRole = 'panel';
  const menuStrip = new THREE.Mesh(
    new THREE.BoxGeometry(stall.width - 6.0, 0.42, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xf4e4c1, roughness: 0.65 }),
  );
  menuStrip.position.set(0, 3.68, stall.depth / 2 - 0.98);
  group.add(glassBay, menuStrip);

  // Wide terracotta overhang canopy shading counter & terrace front (tagged camera roof!)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(stall.width + 1.0, 0.26, 4.6), awningMat);
  canopy.position.set(0, 4.18, stall.depth / 2 + 1.45);
  canopy.rotation.x = 0.08;
  canopy.castShadow = castShadow;
  canopy.userData.isCameraRoof = true;
  group.add(canopy);

  // High bold "KANTIN TEN · Ten Coffee by Talenta · Fasilkom-TI" front fascia signboard + proportional West & East side signboards
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 220;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1D2228';
  ctx.fillRect(0, 0, 1024, 220);
  ctx.strokeStyle = '#15191D';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 1014, 210);
  ctx.strokeStyle = '#E8D27C';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, 996, 192);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#E8D27C';
  fitCanvasFontSize(ctx, 'KANTIN TEN', 916, '900', 82, 42);
  ctx.fillText('KANTIN TEN', 512, 82, 916);
  ctx.fillStyle = '#FFFFFF';
  fitCanvasFontSize(ctx, 'Ten Coffee by Talenta · Fasilkom-TI', 916, '700', 36, 20);
  ctx.fillText('Ten Coffee by Talenta · Fasilkom-TI', 512, 162, 916);
  const frontSignTex = finalizeTexture(canvas, anisotropy);

  const sideSignTex = createArchSignTexture(
    'KANTIN TEN',
    '#1D2228',
    '#E8D27C',
    'Ten Coffee · Fasilkom-TI',
    anisotropy,
    '#E8D27C',
  );

  // Front (+Z) signboard mounted proudly above canopy top with support posts
  const signFront = createMountedSignboard({
    label: 'KANTIN TEN',
    width: 13.4,
    height: 2.15,
    depth: 0.2,
    texture: frontSignTex,
    facing: '+z',
    isCameraWall: false,
    supportLegHeight: 0.42,
  });
  signFront.traverse((sub) => {
    if (sub instanceof THREE.Mesh) {
      sub.userData.isCameraRoof = true;
    }
  });
  signFront.position.set(0, 5.62, stall.depth / 2 + 2.35);

  const signWest = createMountedSignboard({
    label: 'KANTIN TEN',
    width: 5.8,
    height: 1.48,
    depth: 0.18,
    texture: sideSignTex,
    facing: '-x',
    isCameraWall: true,
    bracketLength: 0.46,
  });
  signWest.position.set(-stall.width / 2 - 0.56, 5.42, 0);

  const signEast = createMountedSignboard({
    label: 'KANTIN TEN',
    width: 5.8,
    height: 1.48,
    depth: 0.18,
    texture: sideSignTex,
    facing: '+x',
    isCameraWall: true,
    bracketLength: 0.46,
  });
  signEast.position.set(stall.width / 2 + 0.56, 5.42, 0);

  group.add(signFront, signWest, signEast);

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh && !obj.userData.isCameraRoof) {
      obj.userData.isCameraWall = true;
    }
  });
  return group;
}

// 13. Small Red-Tiled Guard Post (Pos Satpam Kecil Atap Genteng Merah)
export function createGuardPost(
  rect: BuildingRect,
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  group.userData.isOccludingBuilding = true;
  const w = rect.maxX - rect.minX;
  const d = rect.maxZ - rect.minZ;
  group.position.set((rect.minX + rect.maxX) / 2, 0, (rect.minZ + rect.maxZ) / 2);

  const creamMat = createPbrStandardMaterial({ kind: 'stuccoCream', repeatX: 2, repeatY: 1.5, anisotropy, weatheringHeight: 0.7 });
  const darkMat = createPbrStandardMaterial({ kind: 'charcoalConcrete', repeatX: 2, repeatY: 1, anisotropy });
  const glassMat = createRealisticDoorPanelMaterial(anisotropy);
  const roofMat = createPbrStandardMaterial({ kind: 'terracottaRoof', repeatX: 4, repeatY: 2, normalScale: 1.55, anisotropy });

  const base = new THREE.Mesh(new THREE.BoxGeometry(w, 1.35, d), darkMat);
  base.position.y = 0.675;
  base.castShadow = castShadow;
  base.userData.isCameraWall = true;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w - 0.14, 2.05, d - 0.14), creamMat);
  upper.position.y = 2.38;
  upper.castShadow = castShadow;
  upper.userData.isCameraWall = true;
  const winF = new THREE.Mesh(new THREE.BoxGeometry(w * 0.65, 1.3, d + 0.08), glassMat);
  winF.position.y = 2.25;
  winF.userData.isBuildingDoor = true;
  winF.userData.doorRole = 'panel';
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.9, 1.75, 4), roofMat);
  roof.position.y = 4.25;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = castShadow;
  roof.userData.isCameraWall = true;

  // "POS SATPAM" mounted strictly below roof cone bottom (3.375m) & stood off clear of glass window
  const signTex = createArchSignTexture('POS SATPAM', '#1D2228', '#FFFFFF', undefined, anisotropy);
  const guardSignY = 2.94;
  const signS = createMountedSignboard({
    label: 'POS SATPAM',
    width: 3.1,
    height: 0.72,
    depth: 0.12,
    texture: signTex,
    facing: '+z',
    isCameraWall: true,
    bracketLength: 0.2,
  });
  signS.position.set(0, guardSignY, d / 2 + 0.26);

  const signE = createMountedSignboard({
    label: 'POS SATPAM',
    width: 2.95,
    height: 0.72,
    depth: 0.12,
    texture: signTex,
    facing: '+x',
    isCameraWall: true,
    bracketLength: 0.2,
  });
  signE.position.set(w / 2 + 0.26, guardSignY, 0);

  group.add(base, upper, winF, roof, signS, signE);

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) obj.userData.isCameraWall = true;
  });
  return group;
}

// 14. Red-Roofed Musholla near Gedung B (facing East +X & South +Z toward campus!)
export function createMusala(
  rect: BuildingRect,
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  group.userData.isOccludingBuilding = true;
  const w = rect.maxX - rect.minX;
  const d = rect.maxZ - rect.minZ;
  group.position.set((rect.minX + rect.maxX) / 2, 0, (rect.minZ + rect.maxZ) / 2);

  const whiteMat = createPbrStandardMaterial({ kind: 'stuccoWhite', repeatX: 3, repeatY: 2, anisotropy, weatheringHeight: 0.9 });
  const creamMat = createPbrStandardMaterial({ kind: 'stuccoCream', repeatX: 3, repeatY: 1, anisotropy });
  const roofMat = createPbrStandardMaterial({ kind: 'terracottaRoof', repeatX: 6, repeatY: 3, normalScale: 1.6, anisotropy });
  const darkMat = createPbrStandardMaterial({ kind: 'charcoalConcrete', repeatX: 2, repeatY: 1, anisotropy });
  const doorMat = createPbrStandardMaterial({
    kind: 'darkWood',
    color: 0x8a7d72,
    repeatX: 1,
    repeatY: 2,
    normalScale: 1.0,
    roughness: 0.8,
    metalness: 0.0,
    envMapIntensity: 0.16,
    anisotropy,
  });

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, 0.36, d + 0.55), creamMat);
  plinth.position.y = 0.18;
  plinth.receiveShadow = true;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w - 0.7, 4.1, d - 0.7), whiteMat);
  body.position.y = 2.41;
  body.castShadow = castShadow;
  body.receiveShadow = true;
  body.userData.isCameraWall = true;

  // Human-scale entrance frame facing East (+X toward main avenue & Gedung B!) + flanking windows
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.45, 2.0), doorMat);
  door.position.set(w / 2 - 0.32, 1.58, 0);
  door.userData.isBuildingDoor = true;
  door.userData.doorRole = 'panel';
  const doorCanopy = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 2.8), roofMat);
  doorCanopy.position.set(w / 2 - 0.05, 2.95, 0);

  // Proportionally fitted rectangular two-tier red pyramid roof (top ~8.2m < cam_musala 8.8m)
  const roofHalfW = (w + 0.9) * 0.5;
  const roofHalfD = (d + 0.9) * 0.5;
  const roof1Geo = new THREE.ConeGeometry(roofHalfW * Math.SQRT2, 2.15, 4);
  roof1Geo.rotateY(Math.PI / 4);
  const roof1 = new THREE.Mesh(roof1Geo, roofMat);
  roof1.scale.set(1, 1, roofHalfD / roofHalfW);
  roof1.position.y = 5.52;
  roof1.castShadow = castShadow;
  roof1.userData.isCameraWall = true;

  const roof2Geo = new THREE.ConeGeometry(roofHalfW * 0.54 * Math.SQRT2, 1.55, 4);
  roof2Geo.rotateY(Math.PI / 4);
  const roof2 = new THREE.Mesh(roof2Geo, roofMat);
  roof2.scale.set(1, 1, roofHalfD / roofHalfW);
  roof2.position.y = 7.05;
  roof2.castShadow = castShadow;
  roof2.userData.isCameraWall = true;

  const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.75, 6), darkMat);
  finial.position.y = 8.15;

  // "MUSHOLLA" signboards mounted cleanly strictly BELOW roof1 eave (4.44m) & ABOVE doorway (3.02m)
  const musalaLabel = rect.label || 'MUSHOLLA';
  const signTex = createArchSignTexture(musalaLabel, '#2F5D3A', '#FFFFFF', undefined, anisotropy, '#E8D27C');
  const musalaSignY = 3.74;

  const signE = createMountedSignboard({
    label: musalaLabel,
    width: 4.4,
    height: 0.96,
    depth: 0.14,
    texture: signTex,
    facing: '+x',
    isCameraWall: true,
    bracketLength: 0.24,
  });
  signE.position.set(w / 2 - 0.1, musalaSignY, 0);

  const signS = createMountedSignboard({
    label: musalaLabel,
    width: 4.4,
    height: 0.96,
    depth: 0.14,
    texture: signTex,
    facing: '+z',
    isCameraWall: true,
    bracketLength: 0.24,
  });
  signS.position.set(0, musalaSignY, d / 2 - 0.1);

  const signN = createMountedSignboard({
    label: musalaLabel,
    width: 4.4,
    height: 0.96,
    depth: 0.14,
    texture: signTex,
    facing: '-z',
    isCameraWall: true,
    bracketLength: 0.24,
  });
  signN.position.set(0, musalaSignY, -(d / 2 - 0.1));

  group.add(plinth, body, door, doorCanopy, roof1, roof2, finial, signE, signS, signN);
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) obj.userData.isCameraWall = true;
  });
  return group;
}

// 15. Turtle Pond with Spacious Wooden Gazebo & Low-Poly Turtles (Kolam Kura-Kura + Gazebo)
export function createGazeboPondWithTurtles(
  pond: { x: number; z: number; radius: number },
  gazebo: { x: number; z: number; size: number },
  castShadow: boolean,
): { group: THREE.Group; turtles: TurtleRig[] } {
  const group = new THREE.Group();
  const turtles: TurtleRig[] = [];
  const prScale = pond.radius / 3.4;

  // Pond with sculpted stone rim, pebbled underwater bed, mossy rim boulders & flow-map caustics water
  const pondGroup = new THREE.Group();
  pondGroup.position.set(pond.x, 0, pond.z);

  const stoneRimMat = createPbrStandardMaterial({
    kind: 'stoneSlab',
    color: 0xaab0b2,
    repeatX: 7,
    repeatY: 1,
    normalScale: 1.55,
    roughness: 0.88,
  });
  const boulderMat = createPbrStandardMaterial({
    kind: 'stoneSlab',
    color: 0x8d9590,
    repeatX: 2,
    repeatY: 2,
    normalScale: 1.85,
    roughness: 0.84,
  });
  const pondBedMat = createPbrStandardMaterial({
    kind: 'pondBed',
    repeatX: 4,
    repeatY: 4,
    normalScale: 1.6,
    roughness: 0.94,
  });

  // Outer carved stone basin wall (hollow ring look: outer rim + recessed pebbled bed below translucent water)
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(pond.radius + 0.52, pond.radius + 0.66, 0.38, 36),
    stoneRimMat,
  );
  rim.position.y = 0.19;
  rim.receiveShadow = true;
  rim.castShadow = castShadow;

  const rimCap = new THREE.Mesh(
    new THREE.TorusGeometry(pond.radius + 0.24, 0.24, 10, 36),
    stoneRimMat,
  );
  rimCap.rotation.x = Math.PI / 2;
  rimCap.scale.set(1, 1, 0.42);
  rimCap.position.y = 0.38;
  rimCap.receiveShadow = true;
  rimCap.castShadow = castShadow;

  const pondBed = new THREE.Mesh(
    new THREE.CylinderGeometry(pond.radius + 0.04, pond.radius + 0.04, 0.14, 32),
    pondBedMat,
  );
  pondBed.position.y = 0.12;
  pondBed.receiveShadow = true;

  // Animated flow-map distorted water surface with shimmering caustics, Fresnel reflection & shoreline foam
  const waterGeo = new THREE.CircleGeometry(pond.radius + 0.05, 40);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = createRealisticPondWaterMaterial(pond.radius);
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = 0.36;
  water.receiveShadow = true;
  pondGroup.add(rim, rimCap, pondBed, water);

  // Decorative mossy natural stones around the pond perimeter for organic rock-garden feel
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + 0.35;
    // Leave East edge beside Gazebo step unobstructed
    if (Math.cos(ang) < -0.78) continue;
    const bGeo = createDisplacedRockGeometry(0.28 + (i % 3) * 0.09, 311 + i * 19);
    const boulder = new THREE.Mesh(bGeo, boulderMat);
    boulder.scale.set(1.3, 0.65, 1.05);
    boulder.position.set(
      Math.cos(ang) * (pond.radius + 0.34),
      0.38,
      Math.sin(ang) * (pond.radius + 0.34),
    );
    boulder.rotation.y = i * 1.1;
    boulder.castShadow = castShadow;
    boulder.receiveShadow = true;
    pondGroup.add(boulder);
  }

  // Veined notched lily pads & tropical pink/cream lotus blooms
  const padMat = createPbrStandardMaterial({
    kind: 'lilyPad',
    repeatX: 1,
    repeatY: 1,
    normalScale: 1.2,
    roughness: 0.56,
  });
  const lotusPetalMat = new THREE.MeshStandardMaterial({ color: 0xf4a8bc, roughness: 0.45, side: THREE.DoubleSide });
  const lotusCoreMat = new THREE.MeshStandardMaterial({ color: 0xf6cf55, roughness: 0.55 });
  const padSpecs: Array<[number, number, number, boolean]> = [
    [-1.2, 0.9, 0.58, true],
    [1.1, -0.8, 0.5, false],
    [0.3, 1.35, 0.46, true],
    [-1.4, -1.1, 0.54, false],
    [1.6, 0.8, 0.44, false],
    [-0.35, -1.55, 0.42, true],
  ];
  padSpecs.forEach(([px, pz, pr, hasLotus], idx) => {
    // Notched circular lily pad (thetaLength ~ 332 deg)
    const padGeo = new THREE.CylinderGeometry(pr, pr * 0.96, 0.032, 18, 1, false, 0, Math.PI * 1.85);
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(px * prScale, 0.385, pz * prScale);
    pad.rotation.y = idx * 1.3;
    pad.receiveShadow = true;
    pondGroup.add(pad);

    if (hasLotus) {
      const lotus = new THREE.Group();
      lotus.position.set(px * prScale + 0.08, 0.41, pz * prScale - 0.05);
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), lotusCoreMat);
      lotus.add(core);
      for (let p = 0; p < 7; p++) {
        const pa = (p / 7) * Math.PI * 2;
        const petal = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.16, 4), lotusPetalMat);
        petal.position.set(Math.cos(pa) * 0.075, 0.04, Math.sin(pa) * 0.075);
        petal.rotation.z = -Math.cos(pa) * 0.72;
        petal.rotation.x = Math.sin(pa) * 0.72;
        lotus.add(petal);
      }
      pondGroup.add(lotus);
    }
  });

  // Sculpted displaced mossy basking rock
  const rock = new THREE.Mesh(createDisplacedRockGeometry(0.95, 421), boulderMat);
  rock.scale.set(1.25, 0.48, 1.0);
  rock.position.set(0.8 * prScale, 0.37, 0.5 * prScale);
  rock.castShadow = castShadow;
  rock.receiveShadow = true;
  pondGroup.add(rock);
  group.add(pondGroup);

  // 4 Turtles (kura-kura: 2 swimming gently, 2 basking on rock/lily pad)
  const shellMat = createPbrStandardMaterial({
    kind: 'stoneSlab',
    color: 0x5c7240,
    repeatX: 1,
    repeatY: 1,
    normalScale: 1.2,
    roughness: 0.48,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x6f8552, roughness: 0.74 });
  const makeTurtle = (scale: number) => {
    const tg = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), shellMat);
    shell.scale.set(1.0, 0.55, 1.25);
    shell.position.y = 0.08;
    shell.castShadow = castShadow;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), skinMat);
    head.scale.set(0.9, 0.85, 1.2);
    head.position.set(0, 0.09, 0.3);
    const flipGeo = new THREE.BoxGeometry(0.12, 0.04, 0.16);
    [
      [-0.22, 0.12],
      [0.22, 0.12],
      [-0.2, -0.14],
      [0.2, -0.14],
    ].forEach(([fx, fz]) => {
      const f = new THREE.Mesh(flipGeo, skinMat);
      f.position.set(fx, 0.04, fz);
      tg.add(f);
    });
    tg.add(shell, head);
    tg.scale.setScalar(scale);
    return tg;
  };

  [
    { angle: 0.4, speed: 0.34, radius: 1.85 * prScale, scale: 1.15 },
    { angle: 3.4, speed: -0.28, radius: 2.25 * prScale, scale: 1.0 },
  ].forEach((cfg) => {
    const tg = makeTurtle(cfg.scale);
    tg.position.set(
      pond.x + Math.cos(cfg.angle) * cfg.radius,
      0.38,
      pond.z + Math.sin(cfg.angle) * cfg.radius,
    );
    group.add(tg);
    turtles.push({
      group: tg,
      angle: cfg.angle,
      speed: cfg.speed,
      radius: cfg.radius,
      centerX: pond.x,
      centerZ: pond.z,
      swims: true,
    });
  });

  const bask1 = makeTurtle(1.05);
  bask1.position.set(pond.x + 0.72 * prScale, 0.62, pond.z + 0.44 * prScale);
  bask1.rotation.y = -0.8;
  const bask2 = makeTurtle(0.92);
  bask2.position.set(pond.x - 1.2 * prScale, 0.41, pond.z + 0.9 * prScale);
  bask2.rotation.y = 1.2;
  group.add(bask1, bask2);

  // Wooden Gazebo beside pond (elevated PBR teak deck, wooden rails & entry step facing pond, clay tile roof)
  const gz = new THREE.Group();
  gz.position.set(gazebo.x, 0, gazebo.z);
  const woodMat = createPbrStandardMaterial({ kind: 'warmWood', repeatX: 2.6, repeatY: 2.6, normalScale: 1.35 });
  const darkWoodMat = createPbrStandardMaterial({ kind: 'darkWood', repeatX: 2.2, repeatY: 1.5, normalScale: 1.3 });
  const roofMat = createPbrStandardMaterial({ kind: 'terracottaRoof', repeatX: 5, repeatY: 3, normalScale: 1.6 });
  const s = gazebo.size;

  const deck = new THREE.Mesh(new THREE.BoxGeometry(s, 0.48, s), woodMat);
  deck.position.y = 0.24;
  deck.castShadow = castShadow;
  deck.receiveShadow = true;
  // Entry step on East side facing pond
  const entryStep = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 1.8), darkWoodMat);
  entryStep.position.set(s / 2 + 0.26, 0.12, 0);
  entryStep.receiveShadow = true;
  gz.add(deck, entryStep);

  // 3-sided wooden perimeter benches & low guardrails (West, North, South)
  const benchW = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, s - 0.9), darkWoodMat);
  benchW.position.set(-s / 2 + 0.38, 0.68, 0);
  benchW.castShadow = castShadow;
  benchW.receiveShadow = true;
  const railW = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, s - 0.5), woodMat);
  railW.position.set(-s / 2 + 0.18, 1.18, 0);
  gz.add(benchW, railW);
  for (const sz of [-1, 1]) {
    const benchNS = new THREE.Mesh(new THREE.BoxGeometry(s - 1.2, 0.4, 0.5), darkWoodMat);
    benchNS.position.set(-0.15, 0.68, sz * (s / 2 - 0.38));
    benchNS.castShadow = castShadow;
    benchNS.receiveShadow = true;
    const railNS = new THREE.Mesh(new THREE.BoxGeometry(s - 0.6, 0.1, 0.1), woodMat);
    railNS.position.set(0, 1.18, sz * (s / 2 - 0.18));
    gz.add(benchNS, railNS);
  }

  const hs = s / 2 - 0.25;
  [
    [-hs, -hs],
    [hs, -hs],
    [-hs, hs],
    [hs, hs],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.15, 0.22), woodMat);
    post.position.set(px, 2.02, pz);
    post.castShadow = castShadow;
    gz.add(post);
  });

  const gzRoof = new THREE.Mesh(new THREE.ConeGeometry(s * 0.84, 1.95, 4), roofMat);
  gzRoof.position.y = 4.52;
  gzRoof.rotation.y = Math.PI / 4;
  gzRoof.castShadow = castShadow;
  gzRoof.receiveShadow = true;
  gz.add(gzRoof);
  group.add(gz);

  return { group, turtles };
}

// 16. Fotokopi "USU Press" (facing East +X & South +Z toward campus!)
export function createUsuPressKiosk(
  rect: BuildingRect,
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  group.userData.isOccludingBuilding = true;
  const w = rect.maxX - rect.minX;
  const d = rect.maxZ - rect.minZ;
  group.position.set((rect.minX + rect.maxX) / 2, 0, (rect.minZ + rect.maxZ) / 2);

  const whiteMat = createPbrStandardMaterial({ kind: 'stuccoWhite', repeatX: 2.5, repeatY: 1.5, anisotropy, weatheringHeight: 0.9 });
  const darkMat = createPbrStandardMaterial({ kind: 'charcoalConcrete', repeatX: 2, repeatY: 1, anisotropy });
  const glassMat = createRealisticDoorPanelMaterial(anisotropy);
  const awningMat = createPbrStandardMaterial({ kind: 'darkRoofMetal', color: 0x458056, repeatX: 3, repeatY: 1, anisotropy });

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, 4.1, d), whiteMat);
  body.position.y = 2.05;
  body.castShadow = castShadow;
  body.receiveShadow = true;
  body.userData.isCameraWall = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.42, d + 0.7), darkMat);
  roof.position.y = 4.25;
  roof.userData.isCameraWall = true;
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, d * 0.72), glassMat);
  glass.position.set(w / 2 + 0.04, 1.75, 0);
  glass.userData.isCameraWall = true;
  glass.userData.isBuildingDoor = true;
  glass.userData.doorRole = 'panel';
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, d - 0.3), awningMat);
  awning.position.set(w / 2 + 0.78, 3.25, 0);
  awning.rotation.z = -0.22;
  awning.userData.isCameraRoof = true;

  // "USU PRESS" rooftop fascia signboards mounted cleanly ABOVE roof top (4.46m) with vertical legs
  const signTex = createArchSignTexture('USU PRESS', '#2F5D3A', '#FFFFFF', 'Fotokopi & Percetakan', anisotropy, '#E8D27C');
  const usuSignY = 5.18;

  const signE = createMountedSignboard({
    label: 'USU PRESS',
    width: 6.2,
    height: 1.28,
    depth: 0.16,
    texture: signTex,
    facing: '+x',
    isCameraWall: true,
    supportLegHeight: 0.18,
  });
  signE.position.set(w / 2 + 0.22, usuSignY, 0);

  const signS = createMountedSignboard({
    label: 'USU PRESS',
    width: 6.2,
    height: 1.28,
    depth: 0.16,
    texture: signTex,
    facing: '+z',
    isCameraWall: true,
    supportLegHeight: 0.18,
  });
  signS.position.set(0, usuSignY, d / 2 + 0.22);

  const signN = createMountedSignboard({
    label: 'USU PRESS',
    width: 6.2,
    height: 1.28,
    depth: 0.16,
    texture: signTex,
    facing: '-z',
    isCameraWall: true,
    supportLegHeight: 0.18,
  });
  signN.position.set(0, usuSignY, -(d / 2 + 0.22));

  group.add(body, roof, glass, awning, signE, signS, signN);
  return group;
}

// 17. Red-Tiled Covered Walkway (Selasar Beratap Genteng Merah Penghubung Antar-Gedung — roof fades for camera!)
export function createCoveredWalkway(
  x: number,
  z1: number,
  z2: number,
  width: number,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const len = Math.abs(z2 - z1);
  const cz = (z1 + z2) / 2;
  group.position.set(x, 0, cz);

  const whiteMat = createPbrStandardMaterial({ kind: 'stuccoWhite', repeatX: 1, repeatY: 2, weatheringHeight: 0.7 });
  const darkMat = createPbrStandardMaterial({ kind: 'charcoalConcrete', repeatX: 1, repeatY: 1 });
  const roofMat = createPbrStandardMaterial({ kind: 'terracottaRoof', repeatX: 2, repeatY: 6, normalScale: 1.55 });
  const ridgeMat = createPbrStandardMaterial({ kind: 'charcoalConcrete', repeatX: 1, repeatY: 6 });

  const numPairs = Math.max(2, Math.round(len / 5.2) + 1);
  for (let i = 0; i < numPairs; i++) {
    const lz = -len / 2 + (i / (numPairs - 1)) * len;
    [-width / 2 + 0.22, width / 2 - 0.22].forEach((lx) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.7, 0.3), darkMat);
      base.position.set(lx, 0.35, lz);
      base.userData.isCameraRoof = true;
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.1, 0.22), whiteMat);
      col.position.set(lx, 2.25, lz);
      col.castShadow = castShadow;
      col.userData.isCameraRoof = true;
      group.add(base, col);
    });
  }

  const slopeW = width * 0.66;
  const slopeL = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.14, len + 0.5), roofMat);
  slopeL.position.set(-width * 0.26, 4.18, 0);
  slopeL.rotation.z = 0.34;
  slopeL.castShadow = castShadow;
  slopeL.userData.isCameraRoof = true;

  const slopeR = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.14, len + 0.5), roofMat);
  slopeR.position.set(width * 0.26, 4.18, 0);
  slopeR.rotation.z = -0.34;
  slopeR.castShadow = castShadow;
  slopeR.userData.isCameraRoof = true;

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, len + 0.56), ridgeMat);
  ridge.position.set(0, 4.55, 0);
  ridge.userData.isCameraRoof = true;
  group.add(slopeL, slopeR, ridge);

  return group;
}

// 18. Canopy-Covered Car Parking Bay + White Stall Stripes + 5 Low-Poly Parked Cars
export function createCarParkingCanopy(
  bay: { minX: number; maxX: number; minZ: number; maxZ: number },
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const w = bay.maxX - bay.minX;
  const d = bay.maxZ - bay.minZ;
  const cx = (bay.minX + bay.maxX) / 2;
  const cz = (bay.minZ + bay.maxZ) / 2;
  group.position.set(cx, 0, cz);

  const postMat = new THREE.MeshStandardMaterial({ color: PALETTE.charcoal, roughness: 0.38, metalness: 0.65 });
  const canopyMat = createPbrStandardMaterial({
    kind: 'darkRoofMetal',
    color: 0x9ab0c4,
    repeatX: 6,
    repeatY: 3,
    normalScale: 1.2,
    metalness: 0.36,
  });
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf1f3f4 });

  // Steel canopy posts & pitched roof (3x2 bays, roof y = 3.88m)
  const postGeo = new THREE.CylinderGeometry(0.14, 0.14, 3.85, 10);
  [-w / 2 + 0.55, -w / 6, w / 6, w / 2 - 0.55].forEach((px) => {
    [-d / 2 + 0.55, d / 2 - 0.55].forEach((pz) => {
      const p = new THREE.Mesh(postGeo, postMat);
      p.position.set(px, 1.925, pz);
      p.castShadow = castShadow;
      p.userData.isCameraRoof = true;
      group.add(p);
    });
  });
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 0.2, d + 0.7), canopyMat);
  roof.position.y = 3.92;
  roof.rotation.z = -0.04;
  roof.castShadow = castShadow;
  roof.receiveShadow = true;
  roof.userData.isCameraRoof = true;
  group.add(roof);

  // Painted white stall lines on the parking pad
  const stallCount = 5;
  const stallW = (w - 1.6) / stallCount;
  const stallLineGeo = new THREE.PlaneGeometry(0.12, 5.4);
  for (let s = 0; s <= stallCount; s++) {
    const sx = -w / 2 + 0.8 + s * stallW;
    const line = new THREE.Mesh(stallLineGeo, stripeMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(sx, 0.045, 0);
    group.add(line);
  }

  // 5 well-spaced human-scale parked cars (metallic clearcoat automotive paint + sky-reflecting windshields!)
  const carColors = [0xd6dadf, 0x2b3640, 0x7d322c, 0x3f5e4d, 0x4a6680];
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1b1f22, roughness: 0.9 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b6078,
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.6,
  });
  const chassisGeo = new THREE.BoxGeometry(1.85, 0.66, 4.2);
  const cabinGeo = new THREE.BoxGeometry(1.62, 0.6, 2.2);
  const windGeo = new THREE.BoxGeometry(1.54, 0.46, 2.26);
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);

  carColors.forEach((hex, i) => {
    const car = new THREE.Group();
    const xPos = -w / 2 + 0.8 + (i + 0.5) * stallW;
    car.position.set(xPos, 0, (i % 2 === 0 ? 1 : -1) * 0.25);

    const paint = new THREE.MeshPhysicalMaterial({
      color: hex,
      roughness: 0.24,
      metalness: 0.45,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.35,
    });
    const chassis = new THREE.Mesh(chassisGeo, paint);
    chassis.position.y = 0.62;
    chassis.castShadow = castShadow;
    const cabin = new THREE.Mesh(cabinGeo, paint);
    cabin.position.set(0, 1.2, -0.18);
    const wind = new THREE.Mesh(windGeo, glassMat);
    wind.position.set(0, 1.2, -0.18);
    car.add(chassis, cabin, wind);

    [
      [-0.92, 1.32],
      [0.92, 1.32],
      [-0.92, -1.32],
      [0.92, -1.32],
    ].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(wx, 0.34, wz);
      car.add(wheel);
    });
    group.add(car);
  });

  return group;
}

// 19. Rear Motorcycle Lot (Low-Poly Parked Motorcycles in Organized Rows)
export function createMotorcycleLot(
  rows: Array<{
    id: string;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    count: number;
    facingZ: 1 | -1;
  }>,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  const bikeColors = [0x23272b, 0x9c322b, 0x2f537a, 0xe8e8e6, 0x3b6637, 0x4c545c];
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1e21, roughness: 0.9 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x2a2d30, roughness: 0.8 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xbac0c4, roughness: 0.35, metalness: 0.4 });
  const lineMat = new THREE.MeshBasicMaterial({ color: PALETTE.white });

  const tireGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.14, 9);
  tireGeo.rotateZ(Math.PI / 2);
  const bodyGeo = new THREE.BoxGeometry(0.42, 0.42, 1.18);
  const seatGeo = new THREE.BoxGeometry(0.34, 0.12, 0.62);
  const frontGeo = new THREE.BoxGeometry(0.38, 0.56, 0.28);
  const barGeo = new THREE.BoxGeometry(0.68, 0.06, 0.08);
  const bikePaintMats = bikeColors.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.42, metalness: 0.2 }),
  );

  let colorIdx = 0;
  for (const row of rows) {
    const rw = row.maxX - row.minX;
    const cz = (row.minZ + row.maxZ) / 2;

    // White parking lane border strips
    const line = new THREE.Mesh(new THREE.PlaneGeometry(rw + 0.8, 0.14), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set((row.minX + row.maxX) / 2, 0.045, row.facingZ > 0 ? row.maxZ + 0.2 : row.minZ - 0.2);
    group.add(line);

    for (let i = 0; i < row.count; i++) {
      const bx = row.minX + 0.85 + (i / Math.max(1, row.count - 1)) * (rw - 1.7);
      const bike = new THREE.Group();
      bike.position.set(bx, 0, cz);
      bike.rotation.y = row.facingZ > 0 ? 0 : Math.PI;
      bike.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.06;

      const paintMat = bikePaintMats[colorIdx++ % bikePaintMats.length];

      const wFront = new THREE.Mesh(tireGeo, tireMat);
      wFront.position.set(0, 0.26, 0.52);
      const wBack = new THREE.Mesh(tireGeo, tireMat);
      wBack.position.set(0, 0.26, -0.48);
      const body = new THREE.Mesh(bodyGeo, paintMat);
      body.position.set(0, 0.52, -0.02);
      body.castShadow = castShadow;
      const seat = new THREE.Mesh(seatGeo, seatMat);
      seat.position.set(0, 0.76, -0.18);
      const frontFairing = new THREE.Mesh(frontGeo, paintMat);
      frontFairing.position.set(0, 0.78, 0.42);
      const bar = new THREE.Mesh(barGeo, metalMat);
      bar.position.set(0, 1.04, 0.36);

      bike.add(wFront, wBack, body, seat, frontFairing, bar);
      group.add(bike);
    }
  }

  return group;
}

// 20. Flagpole (Tiang Bendera di Plaza Kotak-Kotak)
export function createFlagpole(
  spec: { x: number; z: number },
  castShadow: boolean,
): { group: THREE.Group; flagGroup: THREE.Group } {
  const group = new THREE.Group();
  group.position.set(spec.x, 0, spec.z);

  const plinthMat = createPbrStandardMaterial({ kind: 'stuccoWhite', repeatX: 2, repeatY: 1, weatheringHeight: 0.6 });
  const darkMat = createPbrStandardMaterial({ kind: 'charcoalConcrete', repeatX: 2, repeatY: 1 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xe6eaee, roughness: 0.22, metalness: 0.82 });

  const base1 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.32, 2.4), darkMat);
  base1.position.y = 0.16;
  base1.castShadow = castShadow;
  base1.receiveShadow = true;
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.36, 1.6), plinthMat);
  base2.position.y = 0.5;
  base2.castShadow = castShadow;
  base2.receiveShadow = true;
  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.08, 1.74), darkMat);
  baseTrim.position.y = 0.68;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 10.6, 8), poleMat);
  pole.position.y = 5.95;
  pole.castShadow = castShadow;
  const finialMat = new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.32, metalness: 0.62 });
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), finialMat);
  finial.position.y = 11.3;
  group.add(base1, base2, baseTrim, pole, finial);

  // Merah-Putih Indonesian flag
  const flagGroup = new THREE.Group();
  flagGroup.position.set(0, 10.55, 0);
  const red = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.62, 0.045),
    new THREE.MeshStandardMaterial({ color: 0xc22b26, roughness: 0.8 }),
  );
  red.position.set(1.08, 0.31, 0);
  const white = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.62, 0.045),
    new THREE.MeshStandardMaterial({ color: PALETTE.white, roughness: 0.8 }),
  );
  white.position.set(1.08, -0.31, 0);
  flagGroup.add(red, white);
  group.add(flagGroup);

  return { group, flagGroup };
}

// 21. Landscaping Details: Purple Leaf Shrubs (#6E2A4A), Trimmed Hedges (#3E6B34), White Planter Pots
export function createShrub(
  kind: 'purple' | 'hedge',
  scale: number,
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  if (kind === 'hedge') {
    const mat = createDenseHedgeMaterial(anisotropy);
    const tileMeters = HEDGE_FOLIAGE_TILE_METERS / Math.max(0.25, scale);
    const block = new THREE.Mesh(
      createWorldScaledHedgeBoxGeometry(1.65, 0.72, 0.92, tileMeters),
      mat,
    );
    block.position.y = 0.36;
    block.castShadow = castShadow;
    block.receiveShadow = true;
    const topBevel = new THREE.Mesh(
      createWorldScaledHedgeBoxGeometry(1.55, 0.16, 0.82, tileMeters),
      mat,
    );
    topBevel.position.y = 0.76;
    topBevel.receiveShadow = true;
    group.add(block, topBevel);
  } else {
    const mat = createRealisticFoliageMaterial(0xa44672, anisotropy, {
      swayAmp: 0.045,
      swayFreq: 1.7,
      sssStrength: 0.36,
      repeat: 2.0,
    });
    const soilMat = createPbrStandardMaterial({ kind: 'soilMulch', repeatX: 2, repeatY: 2, normalScale: 1.6, anisotropy });
    const curbMat = createPbrStandardMaterial({ kind: 'stoneSlab', color: 0xa2a9ad, repeatX: 3, repeatY: 1, anisotropy });
    const soilRing = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.72, 0.1, 16), curbMat);
    soilRing.position.y = 0.03;
    soilRing.receiveShadow = true;
    const soilMound = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.13, 14), soilMat);
    soilMound.position.y = 0.05;
    soilMound.receiveShadow = true;

    const main = new THREE.Mesh(createOrganicCanopyGeometry(0.56, 2, 211, 0.2), mat);
    main.scale.set(1.22, 0.76, 1.14);
    main.position.y = 0.36;
    main.castShadow = castShadow;
    main.receiveShadow = true;
    const side1 = new THREE.Mesh(createOrganicCanopyGeometry(0.38, 2, 223, 0.22), mat);
    side1.position.set(0.42, 0.26, 0.16);
    side1.castShadow = castShadow;
    const side2 = new THREE.Mesh(createOrganicCanopyGeometry(0.36, 2, 229, 0.22), mat);
    side2.position.set(-0.4, 0.24, -0.14);
    side2.castShadow = castShadow;
    group.add(soilRing, soilMound, main, side1, side2);
  }
  group.scale.setScalar(scale);
  return group;
}

export function createWhitePlanter(castShadow: boolean): THREE.Group {
  const group = new THREE.Group();
  const saucerMat = createPbrStandardMaterial({ kind: 'stoneSlab', color: 0x82898d, repeatX: 1, repeatY: 1 });
  const potMat = createPbrStandardMaterial({ kind: 'stuccoWhite', repeatX: 1.5, repeatY: 1.5, weatheringHeight: 0.45 });
  const rimMat = createPbrStandardMaterial({ kind: 'charcoalConcrete', repeatX: 1, repeatY: 1 });
  const leafMat = createRealisticFoliageMaterial(0x3f7537, 4, {
    swayAmp: 0.04,
    swayFreq: 1.85,
    sssStrength: 0.44,
    repeat: 1.8,
  });

  const saucer = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.7), saucerMat);
  saucer.position.y = 0.03;
  saucer.receiveShadow = true;
  saucer.castShadow = castShadow;
  const pot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.62), potMat);
  pot.position.y = 0.34;
  pot.castShadow = castShadow;
  pot.receiveShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.68), rimMat);
  trim.position.y = 0.64;
  const foliage = new THREE.Mesh(createOrganicCanopyGeometry(0.38, 2, 251, 0.22), leafMat);
  foliage.scale.set(1.0, 1.15, 1.0);
  foliage.position.y = 0.96;
  foliage.castShadow = castShadow;
  foliage.receiveShadow = true;
  group.add(saucer, pot, trim, foliage);
  return group;
}

function createWayfindingBladeTexture(
  label: string,
  bgHex: string,
  arrowRight: boolean,
  anisotropy = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 120;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 120);
  ctx.strokeStyle = '#E8D27C';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 112);

  // Auto-fit label safely inside non-arrow zone (342px width with generous margins)
  const maxLabelW = 342;
  ctx.fillStyle = '#FFFFFF';
  fitCanvasFontSize(ctx, label, maxLabelW, '800', 46, 22);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  const textX = arrowRight ? 206 : 306;
  ctx.fillText(label, textX, 62, maxLabelW);

  // Bold warm gold arrow chevron pointing toward the blade tip
  ctx.fillStyle = '#E8D27C';
  ctx.beginPath();
  if (arrowRight) {
    ctx.moveTo(480, 60);
    ctx.lineTo(432, 28);
    ctx.lineTo(432, 46);
    ctx.lineTo(398, 46);
    ctx.lineTo(398, 74);
    ctx.lineTo(432, 74);
    ctx.lineTo(432, 92);
  } else {
    ctx.moveTo(32, 60);
    ctx.lineTo(80, 28);
    ctx.lineTo(80, 46);
    ctx.lineTo(114, 46);
    ctx.lineTo(114, 74);
    ctx.lineTo(80, 74);
    ctx.lineTo(80, 92);
  }
  ctx.closePath();
  ctx.fill();

  return finalizeTexture(canvas, anisotropy);
}

// 22. Small Campus Intersection Directional Signpost ("Pendopo", "Kantin Ten", "Gedung D", "Parkiran", "Gerbang")
export function createWayfindingSignpost(
  blades: Array<{ label: string; angleY: number; colorHex?: string }>,
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({
    color: PALETTE.charcoal,
    roughness: 0.62,
    metalness: 0.25,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: PALETTE.white,
    roughness: 0.78,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xd99b26,
    roughness: 0.42,
    metalness: 0.3,
  });

  const footingMat = new THREE.MeshStandardMaterial({
    color: 0x8f969a,
    roughness: 0.86,
  });

  const footing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.1, 8), footingMat);
  footing.position.y = 0.03;
  footing.receiveShadow = true;
  footing.userData.isCameraRoof = true;

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.26, 8), plinthMat);
  plinth.position.y = 0.19;
  plinth.receiveShadow = true;
  plinth.castShadow = castShadow;
  plinth.userData.isCameraRoof = true;

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 3.05, 8), darkMat);
  pole.position.y = 1.64;
  pole.castShadow = castShadow;
  pole.userData.isCameraRoof = true;
  pole.userData.isSignPostPole = true;

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), capMat);
  finial.position.y = 3.2;
  finial.userData.isCameraRoof = true;
  group.add(footing, plinth, pole, finial);

  // 4 distinct non-overlapping vertical tiers so 4-blade intersection posts NEVER collide with each other!
  const heights = [2.82, 2.46, 2.1, 1.74];
  blades.forEach((b, idx) => {
    const bgHex = b.colorHex ?? '#23272B';
    const holder = new THREE.Group();
    holder.position.y = heights[idx] ?? 1.74 - (idx - 3) * 0.36;
    holder.rotation.y = b.angleY;
    holder.userData.isWayfindingBlade = true;
    holder.userData.signLabel = b.label;

    // Collar clamp encircling the pole cleanly, with blade inner edge starting at +0.09m (> pole radius 0.065m!)
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.14, 10), darkMat);
    collar.userData.isCameraRoof = true;

    const bladeCore = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.32, 0.07),
      new THREE.MeshStandardMaterial({ color: bgHex, roughness: 0.55 }),
    );
    bladeCore.position.x = 0.78; // inner edge at 0.09m strictly outside pole radius 0.065m
    bladeCore.castShadow = castShadow;
    bladeCore.userData.isCameraRoof = true;

    // Pointed tip at +X end
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.19, 0.24, 4),
      new THREE.MeshStandardMaterial({ color: bgHex, roughness: 0.55 }),
    );
    tip.rotation.z = -Math.PI / 2;
    tip.rotation.x = Math.PI / 4;
    tip.scale.set(0.32, 1.0, 1.12);
    tip.position.x = 1.57;
    tip.userData.isCameraRoof = true;

    // Front (+Z) face: +X is screen-right -> arrow points right
    const texFront = createWayfindingBladeTexture(b.label, bgHex, true, anisotropy);
    const faceFront = new THREE.Mesh(
      new THREE.PlaneGeometry(1.34, 0.3),
      new THREE.MeshStandardMaterial({
        map: texFront,
        roughness: 0.42,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    faceFront.position.set(0.78, 0, 0.042);
    faceFront.userData.isCameraRoof = true;
    faceFront.userData.isSignFace = true;
    faceFront.userData.signLabel = b.label;

    // Back (-Z) face rotated Y=PI: +X is screen-left -> arrow points left so it still points toward +X tip!
    const texBack = createWayfindingBladeTexture(b.label, bgHex, false, anisotropy);
    const faceBack = new THREE.Mesh(
      new THREE.PlaneGeometry(1.34, 0.3),
      new THREE.MeshStandardMaterial({
        map: texBack,
        roughness: 0.42,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );
    faceBack.rotation.y = Math.PI;
    faceBack.position.set(0.78, 0, -0.042);
    faceBack.userData.isCameraRoof = true;
    faceBack.userData.isSignFace = true;
    faceBack.userData.signLabel = b.label;

    holder.add(collar, bladeCore, tip, faceFront, faceBack);
    group.add(holder);
  });

  return group;
}

// === SOUTHERN EDGE: PROCEDURAL TEXTURES & BUILDERS FOR OPEN DRAINAGE DITCH (PARIT) & DENSE FRONT HEDGE ===

export const HEDGE_FOLIAGE_TILE_METERS = 1.25;

/**
 * Creates a crisp BoxGeometry whose per-face UVs are scaled strictly in world meters
 * (exact 1:1 texel density across front, back, top, bottom, and end caps on both short and long walls)
 * so seamless foliage textures never stretch along wall length or height.
 */
export function createWorldScaledHedgeBoxGeometry(
  width: number,
  height: number,
  depth: number,
  tileMeters = HEDGE_FOLIAGE_TILE_METERS,
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const safeTile = Math.max(0.25, tileMeters);
  // Standard Three.js BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z (4 vertices each)
  const faceDims: Array<[number, number]> = [
    [depth, height], // +X (east end)
    [depth, height], // -X (west end)
    [width, depth], // +Y (top)
    [width, depth], // -Y (bottom)
    [width, height], // +Z (front)
    [width, height], // -Z (back)
  ];
  for (let f = 0; f < 6; f++) {
    const [fw, fh] = faceDims[f];
    const scaleU = Math.max(0.02, fw / safeTile);
    const scaleV = Math.max(0.02, fh / safeTile);
    const base = f * 4;
    for (let v = 0; v < 4; v++) {
      uv.setXY(base + v, uv.getX(base + v) * scaleU, uv.getY(base + v) * scaleV);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

function drawSeamlessFoliageCanvas(
  size: number,
  mode: 'albedo' | 'bump',
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base deep shaded foliage interior (preserves campus PALETTE.hedgeGreen #3E6B34 tone overall)
  ctx.fillStyle = mode === 'albedo' ? '#1E3E1C' : '#262626';
  ctx.fillRect(0, 0, size, size);

  let seed = 24681357;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const drawWrappedLeaf = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    rot: number,
    color: string,
    alpha: number,
    pointed = true,
  ) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    const pad = Math.max(rx, ry) + 2;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -pad || px > size + pad || py < -pad || py > size + pad) continue;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.beginPath();
        if (pointed && typeof ctx.moveTo === 'function' && typeof ctx.quadraticCurveTo === 'function') {
          // Crisp pointed boxwood / teh-tehan leaf silhouette (zero streaks, isotropic angles)
          ctx.moveTo(-rx, 0);
          ctx.quadraticCurveTo(0, -ry * 1.25, rx, 0);
          ctx.quadraticCurveTo(0, ry * 1.25, -rx, 0);
        } else {
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }
    }
  };

  // Stratified toroidal grid scatter guarantees even dense coverage with ZERO repeating blotches or bald spots
  const scatterStratified = (
    gridN: number,
    jitter: number,
    rxMin: number,
    rxRange: number,
    ryRatioMin: number,
    ryRatioRange: number,
    albedoPalette: readonly string[],
    bumpPalette: readonly string[],
    alpha: number,
    pointed = true,
  ) => {
    const cell = size / gridN;
    const palette = mode === 'albedo' ? albedoPalette : bumpPalette;
    for (let gy = 0; gy < gridN; gy++) {
      for (let gx = 0; gx < gridN; gx++) {
        const cx = ((gx + 0.5 + (rand() - 0.5) * jitter) * cell + size) % size;
        const cy = ((gy + 0.5 + (rand() - 0.5) * jitter) * cell + size) % size;
        const rx = rxMin + rand() * rxRange;
        const ry = rx * (ryRatioMin + rand() * ryRatioRange);
        const rot = rand() * Math.PI * 2;
        const color = palette[Math.floor(rand() * palette.length)];
        drawWrappedLeaf(cx, cy, rx, ry, rot, color, alpha, pointed);
      }
    }
  };

  // Layer 1: Deep shaded inner leaf canopy (3.5–7cm leaves at random angles, soft depth without big blobs)
  scatterStratified(
    18,
    1.15,
    11.0,
    7.5,
    0.55,
    0.25,
    ['#21441E', '#264C23', '#2B5327', '#305A2B'],
    ['#424242', '#4E4E4E', '#585858'],
    0.85,
    false,
  );

  // Layer 2: Micro dark leaf-gap recesses for authentic leafy depth
  scatterStratified(
    22,
    1.1,
    5.0,
    4.5,
    0.5,
    0.3,
    ['#183416', '#1C3B19', '#20411D'],
    ['#1E1E1E', '#282828'],
    0.72,
    false,
  );

  // Layer 3: Dense mid-tone sheared campus hedge leaves (3–6cm pointed oval leaves)
  scatterStratified(
    30,
    1.18,
    7.5,
    6.0,
    0.46,
    0.24,
    ['#2F5D2B', '#366630', '#3E6F35', '#44773A', '#4B7F3F'],
    ['#7A7A7A', '#8C8C8C', '#9C9C9C'],
    0.92,
    true,
  );

  // Layer 4: Tight upper leaf layer creating rich woven foliage grain (2.5–5cm leaves)
  scatterStratified(
    36,
    1.2,
    5.8,
    4.8,
    0.45,
    0.25,
    ['#396A32', '#427439', '#4A7E3F', '#528744', '#5A904A'],
    ['#A8A8A8', '#B8B8B8', '#C6C6C6'],
    0.88,
    true,
  );

  // Layer 5: Crisp sunlit young leaf tips & micro shadow flecks (2–4cm)
  scatterStratified(
    28,
    1.22,
    4.2,
    3.6,
    0.44,
    0.24,
    ['#5B924B', '#649C53', '#6EA55B', '#76AD62'],
    ['#CFCFCF', '#DFDFDF', '#EAEAEA'],
    0.78,
    true,
  );
  scatterStratified(
    26,
    1.2,
    3.0,
    2.6,
    0.5,
    0.25,
    ['#1A3718', '#21421E', '#264B23'],
    ['#2C2C2C', '#383838'],
    0.52,
    true,
  );

  ctx.globalAlpha = 1;
  return canvas;
}

export function createDenseHedgeTexture(
  anisotropy = 4,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = drawSeamlessFoliageCanvas(512, 'albedo');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  // CRITICAL: Always enable RepeatWrapping even when repeat=(1,1), because BoxGeometry UVs span 0..40+ world tiles!
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createDenseHedgeBumpTexture(
  anisotropy = 4,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = drawSeamlessFoliageCanvas(512, 'bump');
  const tex = new THREE.CanvasTexture(canvas);
  // Linear data texture (NoColorSpace) for accurate bump shading
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createDenseHedgeMaterial(anisotropy = 4): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    map: createDenseHedgeTexture(anisotropy, 1, 1),
    bumpMap: createDenseHedgeBumpTexture(anisotropy, 1, 1),
    bumpScale: 0.055,
    roughness: 0.82,
    metalness: 0.0,
  });
  applyFoliageRealismShader(mat, {
    swayAmp: 0.008,
    swayFreq: 1.5,
    sssStrength: 0.24,
    colorVariation: 0.06,
  });
  return mat;
}

export interface DitchWaterFlowUniforms {
  uDitchTime: { value: number };
  uFlowDir: { value: number };
  uFlowSpeed: { value: number };
  uTileLen: { value: number };
}

export function createDitchWaterTexture(
  anisotropy = 4,
  repeatX = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Preserved murky blue-green drainage water gradient (darker near concrete walls, slightly lighter along center flow)
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0.0, '#1A3B3A');
  grad.addColorStop(0.22, '#275754');
  grad.addColorStop(0.5, '#336C66');
  grad.addColorStop(0.78, '#275754');
  grad.addColorStop(1.0, '#1A3B3A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Seamless, soft-edged longitudinal murky flow filaments & organic silt streaks (zero hard tile seams)
  let seed = 8821;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 72; i++) {
    const x = rand() * 256;
    const y = 8 + rand() * 112;
    const w = 22 + rand() * 64;
    const h = 2.0 + rand() * 4.2;
    const bright = rand() > 0.46;
    const drawStreak = (sx: number) => {
      const sg = ctx.createLinearGradient(sx, y, sx + w, y);
      if (bright) {
        sg.addColorStop(0, 'rgba(138, 198, 192, 0)');
        sg.addColorStop(0.32, 'rgba(138, 198, 192, 0.14)');
        sg.addColorStop(0.68, 'rgba(156, 212, 204, 0.16)');
        sg.addColorStop(1, 'rgba(138, 198, 192, 0)');
      } else {
        sg.addColorStop(0, 'rgba(16, 36, 36, 0)');
        sg.addColorStop(0.35, 'rgba(16, 36, 36, 0.21)');
        sg.addColorStop(0.65, 'rgba(16, 36, 36, 0.19)');
        sg.addColorStop(1, 'rgba(16, 36, 36, 0)');
      }
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(sx + w * 0.5, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawStreak(x);
    if (x + w > 256) drawStreak(x - 256);
    if (x < 0) drawStreak(x + 256);
  }

  return finalizeTexture(canvas, anisotropy, repeatX, 1);
}

/**
 * Updates the shared GPU flow-time uniform on the drainage ditch water shader.
 * Costs 1 float write per frame across all ditch segments in the campus.
 */
export function updateSouthDitchWaterFlow(
  ditchGroup: THREE.Group | null,
  flowTimeSec: number,
): void {
  if (!ditchGroup) return;
  const uniforms = ditchGroup.userData.ditchWaterUniforms as DitchWaterFlowUniforms | undefined;
  if (uniforms) {
    uniforms.uDitchTime.value = flowTimeSec;
  }
}

export function createSouthDrainageDitch(
  segments: ReadonlyArray<SouthDitchSegment>,
  bridges: ReadonlyArray<SouthDitchBridge>,
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();

  const concreteWallMat = createPbrStandardMaterial({
    kind: 'stoneSlab',
    color: 0x9aa0a4,
    repeatX: 6,
    repeatY: 1,
    normalScale: 1.35,
    anisotropy,
  });
  const concreteCapMat = createPbrStandardMaterial({
    kind: 'stoneSlab',
    color: 0xc0c6c9,
    repeatX: 6,
    repeatY: 1,
    normalScale: 1.05,
    anisotropy,
  });
  const innerDampWallMat = createPbrStandardMaterial({
    kind: 'stoneSlab',
    color: 0x4c5854,
    repeatX: 8,
    repeatY: 1,
    normalScale: 1.6,
    roughness: 0.78,
    anisotropy,
  });
  const darkBedMat = createPbrStandardMaterial({
    kind: 'pondBed',
    color: 0x3b4846,
    repeatX: 8,
    repeatY: 1,
    normalScale: 1.4,
    anisotropy,
  });
  const culvertShadowMat = new THREE.MeshStandardMaterial({ color: 0x12191a, roughness: 0.96 });
  const bridgeDeckMat = createPbrStandardMaterial({
    kind: 'pavingGrey',
    color: 0xd6dcdf,
    repeatX: 3,
    repeatY: 2,
    normalScale: 1.35,
    anisotropy,
  });
  const culvertDeckMat = createPbrStandardMaterial({
    kind: 'asphalt',
    repeatX: 4,
    repeatY: 2,
    normalScale: 1.5,
    anisotropy,
  });

  // Single shared world-space animated PBR water material for ALL ditch segments:
  // Preserves murky blue-green base color while adding calm West -> East flow,
  // laminar center-faster ripples, analytical normal perturbation, and smooth sunlit sheen.
  const ditchTileWorldLen = DITCH_WATER_TILE_WORLD_LENGTH;
  const ditchWaterUniforms: DitchWaterFlowUniforms = {
    uDitchTime: { value: 0 },
    uFlowDir: { value: DITCH_WATER_FLOW_DIRECTION }, // +X (Barat -> Timur)
    uFlowSpeed: { value: DITCH_WATER_FLOW_SPEED }, // m/s calm natural drainage current
    uTileLen: { value: ditchTileWorldLen },
  };
  const sharedWaterTex = createDitchWaterTexture(anisotropy, 1);
  const sharedWaterMat = new THREE.MeshPhysicalMaterial({
    map: sharedWaterTex,
    roughness: 0.19,
    metalness: 0.08,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16,
  });
  sharedWaterMat.customProgramCacheKey = () => 'south-ditch-water-flow-v1';
  sharedWaterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uDitchTime = ditchWaterUniforms.uDitchTime;
    shader.uniforms.uFlowDir = ditchWaterUniforms.uFlowDir;
    shader.uniforms.uFlowSpeed = ditchWaterUniforms.uFlowSpeed;
    shader.uniforms.uTileLen = ditchWaterUniforms.uTileLen;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vDitchWorldPos;
        varying vec2 vDitchUv;
        varying vec3 vDitchTangentX;
        varying vec3 vDitchTangentZ;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vDitchWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vDitchUv = uv;
        vDitchTangentX = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
        vDitchTangentZ = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uDitchTime;
        uniform float uFlowDir;
        uniform float uFlowSpeed;
        uniform float uTileLen;
        varying vec3 vDitchWorldPos;
        varying vec2 vDitchUv;
        varying vec3 vDitchTangentX;
        varying vec3 vDitchTangentZ;`,
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          float ditchV = clamp(vDitchUv.y, 0.0, 1.0);
          float ditchCenter = sin(ditchV * 3.14159265);
          // Laminar channel drag: center flows slightly ahead of damp concrete walls
          float ditchWallLag = (1.0 - ditchCenter) * 0.32 * uFlowDir;
          float ditchShift = uDitchTime * uFlowSpeed * uFlowDir;
          float ditchFlowX = vDitchWorldPos.x - ditchShift + ditchWallLag;
          float ditchFlowX2 = vDitchWorldPos.x - ditchShift * 0.64 + ditchWallLag * 0.55;

          // Dual-layer seamless scrolling of the murky blue-green drainage texture
          vec2 ditchUv1 = vec2(
            ditchFlowX / uTileLen,
            clamp(ditchV + sin(ditchFlowX * 0.85 + ditchV * 4.5) * 0.014, 0.02, 0.98)
          );
          vec2 ditchUv2 = vec2(
            ditchFlowX2 / (uTileLen * 1.41) + 0.37,
            clamp(1.0 - ditchV + cos(ditchFlowX2 * 0.62 - ditchV * 3.8) * 0.012, 0.02, 0.98)
          );
          vec4 ditchSample1 = texture2D(map, ditchUv1);
          vec4 ditchSample2 = texture2D(map, ditchUv2);
          vec4 sampledDiffuseColor = mix(ditchSample1, ditchSample2, 0.34);

          // Distance-aware ripple scales: smooth fine ripples up close, calm broad swells readable from Free Cam & Top-Down 3D
          float ditchCamDist = length(cameraPosition - vDitchWorldPos);
          float ditchFineMask = 1.0 - smoothstep(14.0, 44.0, ditchCamDist);
          float ditchMacroBoost = mix(1.0, 1.28, smoothstep(18.0, 65.0, ditchCamDist));

          // Multi-scale smooth harmonic ripples (zero high-frequency noise -> zero flicker)
          float dP1 = ditchFlowX * 1.55 + ditchV * 2.4;
          float dP2 = ditchFlowX * 0.92 - ditchV * 3.1 + 1.25;
          float dP3 = (vDitchWorldPos.x - ditchShift * 1.15 + ditchWallLag * 0.85) * 4.4 + ditchV * 5.0;
          float dP4 = (vDitchWorldPos.x - ditchShift * 0.82 + ditchWallLag * 0.5) * 3.1 - ditchV * 6.2;

          float dSwell = (sin(dP1) * 0.58 + sin(dP2) * 0.42);
          float dFine = (sin(dP3) * 0.55 + sin(dP4) * 0.45) * ditchFineMask;
          float dRippleWave = (dSwell * 0.68 + dFine * 0.32) * (0.38 + 0.62 * ditchCenter);

          // Soft moving sunlight sheen bands drifting gently with the current
          float dSheenWave = smoothstep(
            0.22,
            0.94,
            0.5 + 0.5 * sin(ditchFlowX * 1.12 + sin(ditchV * 3.6) * 0.65)
          );
          float dGlintBand =
            dSheenWave *
            smoothstep(0.15, 0.92, 0.5 + 0.5 * (sin(dP1 * 0.85 + 0.6) * 0.6 + cos(dP2 * 1.1) * 0.4)) *
            (0.32 + 0.68 * ditchCenter);

          // Balanced linear-space trough/crest tint keeps the exact murky teal-blue color (#1A3B3A..#336C66) while making motion clear
          vec3 ditchTroughTint = vec3(0.006, 0.024, 0.023);
          vec3 ditchCrestTint = vec3(0.078, 0.264, 0.240);
          vec3 ditchSunGlint = vec3(0.256, 0.555, 0.517);

          float dTroughAmt = smoothstep(0.0, -0.85, dRippleWave) * 0.28;
          float dCrestAmt = smoothstep(0.06, 0.90, dRippleWave) * 0.24 * ditchMacroBoost;
          float dGlintAmt = dGlintBand * 0.14 * ditchMacroBoost;

          sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, ditchTroughTint, dTroughAmt);
          sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, ditchCrestTint, dCrestAmt);
          sampledDiffuseColor.rgb += ditchSunGlint * dGlintAmt;

          diffuseColor *= sampledDiffuseColor;
        #endif`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        {
          float rV = clamp(vDitchUv.y, 0.0, 1.0);
          float rCenter = sin(rV * 3.14159265);
          float rFlowX = vDitchWorldPos.x - uDitchTime * uFlowSpeed * uFlowDir + (1.0 - rCenter) * 0.32 * uFlowDir;
          float rCrest = smoothstep(0.2, 0.9, 0.5 + 0.5 * sin(rFlowX * 1.55 + rV * 2.4));
          roughnessFactor = clamp(roughnessFactor - rCrest * 0.055 * rCenter, 0.09, 0.42);
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          float nV = clamp(vDitchUv.y, 0.0, 1.0);
          float nCenter = sin(nV * 3.14159265);
          float nAmp = 0.35 + 0.65 * nCenter;
          float nCamDist = length(cameraPosition - vDitchWorldPos);
          float nFineMask = 1.0 - smoothstep(14.0, 44.0, nCamDist);
          float nShift = uDitchTime * uFlowSpeed * uFlowDir;
          float nWallLag = (1.0 - nCenter) * 0.32 * uFlowDir;
          float nFlowX = vDitchWorldPos.x - nShift + nWallLag;

          float nP1 = nFlowX * 1.55 + nV * 2.4;
          float nP2 = nFlowX * 0.92 - nV * 3.1 + 1.25;
          float nP3 = (vDitchWorldPos.x - nShift * 1.15 + nWallLag * 0.85) * 4.4 + nV * 5.0;
          float nP4 = (vDitchWorldPos.x - nShift * 0.82 + nWallLag * 0.5) * 3.1 - nV * 6.2;

          float dhDx = (cos(nP1) * 0.58 * 1.55 + cos(nP2) * 0.42 * 0.92) * 0.055
            + (cos(nP3) * 0.55 * 4.4 + cos(nP4) * 0.45 * 3.1) * 0.018 * nFineMask;
          float dhDz = (cos(nP1) * 0.58 * 2.4 - cos(nP2) * 0.42 * 3.1) * 0.042
            + (cos(nP3) * 0.55 * 5.0 - cos(nP4) * 0.45 * 6.2) * 0.014 * nFineMask;

          normal = normalize(
            normal
            - vDitchTangentX * (dhDx * nAmp)
            - vDitchTangentZ * (dhDz * nAmp)
          );
        }`,
      );
  };
  group.userData.ditchWaterUniforms = ditchWaterUniforms;

  const wallThick = 0.19;
  const wallHeight = 0.24;

  for (const seg of segments) {
    const len = seg.maxX - seg.minX;
    const totalD = seg.maxZ - seg.minZ;
    const cx = (seg.minX + seg.maxX) / 2;
    const cz = (seg.minZ + seg.maxZ) / 2;
    const innerD = Math.max(0.6, totalD - wallThick * 2);

    // 1. Dark recessed ditch bed
    const bed = new THREE.Mesh(new THREE.BoxGeometry(len, 0.025, innerD), darkBedMat);
    bed.position.set(cx, 0.0125, cz);
    bed.receiveShadow = true;
    group.add(bed);

    // 2. Damp inner shadowed side walls inside the channel
    const innerNorth = new THREE.Mesh(new THREE.BoxGeometry(len, 0.2, 0.06), innerDampWallMat);
    innerNorth.position.set(cx, 0.11, seg.minZ + wallThick + 0.025);
    const innerSouth = new THREE.Mesh(new THREE.BoxGeometry(len, 0.2, 0.06), innerDampWallMat);
    innerSouth.position.set(cx, 0.11, seg.maxZ - wallThick - 0.025);
    group.add(innerNorth, innerSouth);

    // 3. Outer grey concrete channel lip walls (north & south) with crisp light concrete coping caps
    for (const side of [-1, 1] as const) {
      const wz = side < 0 ? seg.minZ + wallThick / 2 : seg.maxZ - wallThick / 2;
      const wall = new THREE.Mesh(new THREE.BoxGeometry(len, wallHeight, wallThick), concreteWallMat);
      wall.position.set(cx, wallHeight / 2, wz);
      wall.receiveShadow = true;
      wall.castShadow = castShadow;

      const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.02, 0.032, wallThick + 0.03), concreteCapMat);
      cap.position.set(cx, wallHeight + 0.016, wz);
      cap.receiveShadow = true;
      group.add(wall, cap);
    }

    // 4. Thin murky blue-green animated flowing water ribbon sunk cleanly below concrete lips
    // World-aligned UVs ensure identical scale & seamless phase across all segments & gate culvert
    const waterGeo = new THREE.PlaneGeometry(len, innerD - 0.06, 1, 1);
    const uvAttr = waterGeo.attributes.uv as THREE.BufferAttribute;
    const uMin = seg.minX / ditchTileWorldLen;
    const uMax = seg.maxX / ditchTileWorldLen;
    for (let vi = 0; vi < uvAttr.count; vi++) {
      const localU = uvAttr.getX(vi);
      uvAttr.setX(vi, localU < 0.5 ? uMin : uMax);
    }
    uvAttr.needsUpdate = true;

    const water = new THREE.Mesh(waterGeo, sharedWaterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(cx, 0.095, cz);
    water.receiveShadow = true;
    water.userData.isCameraIgnored = true;
    group.add(water);

    // 5. Dark culvert-mouth recess shadow tucked cleanly above the water line so water flows smoothly into/out of the culvert
    for (const endX of [seg.minX + 0.06, seg.maxX - 0.06]) {
      const endShadow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.095, innerD), culvertShadowMat);
      endShadow.position.set(endX, 0.152, cz);
      group.add(endShadow);
    }
  }

  // Culverts & small concrete pedestrian bridges over the ditch
  for (const br of bridges) {
    const bw = br.maxX - br.minX;
    const bd = br.maxZ - br.minZ;
    const cx = (br.minX + br.maxX) / 2;
    const cz = (br.minZ + br.maxZ) / 2;

    if (br.kind === 'culvert') {
      // Closed flush culvert roadway deck at GATE AWAL (keeps zebra crossing & guide paving 100% uninterrupted)
      const deck = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.056, bd), culvertDeckMat);
      deck.position.set(cx, 0.028, cz);
      deck.receiveShadow = true;
      group.add(deck);

      // Concrete culvert headwall edge curbs framing left & right where the open ditch dives underground
      for (const hx of [br.minX + 0.08, br.maxX - 0.08]) {
        const headwall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.25, bd), concreteCapMat);
        headwall.position.set(hx, 0.125, cz);
        headwall.receiveShadow = true;
        headwall.castShadow = castShadow;
        group.add(headwall);
      }
    } else {
      // Small concrete pedestrian bridge crossing the ditch at the official Plaza Gedung A entrance
      const deck = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.11, bd), bridgeDeckMat);
      deck.position.set(cx, 0.055, cz);
      deck.receiveShadow = true;
      deck.castShadow = castShadow;
      group.add(deck);

      // Subtle concrete edge coping/low parapet curbs on left & right sides of the pedestrian bridge
      for (const px of [br.minX + 0.1, br.maxX - 0.1]) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, bd + 0.04), concreteWallMat);
        curb.position.set(px, 0.17, cz);
        curb.castShadow = castShadow;
        curb.receiveShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, bd + 0.08), concreteCapMat);
        cap.position.set(px, 0.36, cz);
        cap.receiveShadow = true;
        group.add(curb, cap);
      }
    }
  }

  return group;
}

export function createSouthFrontHedgeWall(
  segments: ReadonlyArray<TrimmedHedgeSegment>,
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  const curbBaseMat = new THREE.MeshStandardMaterial({ color: 0x8d9396, roughness: 0.85 });
  const sharedCoreMat = createDenseHedgeMaterial(anisotropy);

  for (const seg of segments) {
    const len = seg.maxX - seg.minX;
    const depth = seg.maxZ - seg.minZ;
    const cx = (seg.minX + seg.maxX) / 2;
    const cz = (seg.minZ + seg.maxZ) / 2;
    const curbH = 0.16;
    const coreH = Math.max(0.95, seg.height - curbH);

    // 1. Low concrete curb base embedded down to Y=-0.02 grounding the front hedge cleanly
    const baseCurb = new THREE.Mesh(
      new THREE.BoxGeometry(len + 0.12, curbH + 0.02, depth + 0.08),
      curbBaseMat,
    );
    baseCurb.position.set(cx, (curbH - 0.02) / 2, cz);
    baseCurb.receiveShadow = true;
    baseCurb.castShadow = castShadow;
    baseCurb.userData.isCameraRoof = true;
    group.add(baseCurb);

    // 2. Clean, solid trimmed hedge wall preserving exact height, thickness, position & crisp edges
    // (zero protruding bush balls; seamless world-scaled foliage albedo + bump texture on all 6 faces)
    const core = new THREE.Mesh(
      createWorldScaledHedgeBoxGeometry(len, coreH, depth * 0.86, HEDGE_FOLIAGE_TILE_METERS),
      sharedCoreMat,
    );
    core.position.set(cx, curbH + coreH / 2, cz);
    core.castShadow = castShadow;
    core.receiveShadow = true;
    core.userData.isCameraRoof = true;
    group.add(core);
  }

  return group;
}

export interface DitsintekBarrierGateSpec {
  readonly id: string;
  readonly label: string;
  readonly housing: {
    readonly x: number;
    readonly z: number;
    readonly width: number;
    readonly depth: number;
    readonly height: number;
  };
  readonly arm: {
    readonly startX: number;
    readonly endX: number;
    readonly z: number;
    readonly heightY: number;
    readonly length: number;
  };
  readonly bollardsZ: number;
  readonly bollardHeight: number;
  readonly bollardRadius: number;
  readonly chainTopY: number;
  readonly chainSagY: number;
  readonly bollards: ReadonlyArray<{ readonly id: string; readonly x: number; readonly z: number }>;
}

/**
 * Palang Pintu Gedung Ditsintek (Barrier Gate + Row of Yellow Chained Bollards):
 * - Yellow/amber motor cabinet on East roadside beside Gedung Ditsintek SW corner
 * - Closed horizontal white-and-red striped boom arm spanning the main lane
 * - Row of 4 small yellow steel bollards slightly in front (south), linked by
 *   true sagging catenary chains (CatmullRomCurve3 + TubeGeometry dipping ~0.38m)
 */
export function createDitsintekBarrierGate(
  spec: DitsintekBarrierGateSpec,
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  group.name = spec.id;
  group.userData.isPalangDitsintek = true;

  const yellowCabinetMat = new THREE.MeshStandardMaterial({
    color: 0xe8a317,
    roughness: 0.44,
    metalness: 0.16,
  });
  const yellowBollardMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.46,
    metalness: 0.18,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x262b30,
    roughness: 0.56,
    metalness: 0.34,
  });
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x3b4148,
    roughness: 0.82,
    metalness: 0.08,
  });
  const boomWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8f9fa,
    roughness: 0.48,
    metalness: 0.08,
  });
  const boomRedMat = new THREE.MeshStandardMaterial({
    color: 0xd92d20,
    roughness: 0.46,
    metalness: 0.06,
  });
  const chainMat = new THREE.MeshStandardMaterial({
    color: 0x2f353c,
    roughness: 0.55,
    metalness: 0.44,
  });
  const indicatorMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x991b1b,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });

  // 1. Yellow/amber motor cabinet on East side of Jalan Utama
  const { housing } = spec;
  const cabinetGroup = new THREE.Group();
  cabinetGroup.name = 'ditsintek_barrier_housing';
  cabinetGroup.position.set(housing.x, 0, housing.z);

  const plinthH = 0.12;
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(housing.width + 0.14, plinthH, housing.depth + 0.14),
    plinthMat,
  );
  plinth.position.y = plinthH / 2;
  plinth.castShadow = castShadow;
  plinth.receiveShadow = true;

  const bodyH = housing.height - plinthH - 0.1;
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(housing.width, bodyH, housing.depth),
    yellowCabinetMat,
  );
  body.position.y = plinthH + bodyH / 2;
  body.castShadow = castShadow;
  body.receiveShadow = true;
  body.userData.isBarrierHousing = true;
  body.userData.isCameraWall = true;

  // Recessed front/south service door trim + dark charcoal top cap hood
  const doorTrim = new THREE.Mesh(
    new THREE.BoxGeometry(housing.width * 0.72, bodyH * 0.72, 0.03),
    darkSteelMat,
  );
  doorTrim.position.set(0, plinthH + bodyH * 0.48, housing.depth / 2 + 0.012);

  const topCap = new THREE.Mesh(
    new THREE.BoxGeometry(housing.width + 0.06, 0.11, housing.depth + 0.06),
    darkSteelMat,
  );
  topCap.position.y = housing.height - 0.055;
  topCap.castShadow = castShadow;

  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.055, 0.07, 10),
    indicatorMat,
  );
  beacon.position.set(0, housing.height + 0.035, 0);

  // Mechanical pivot hub on West (-X) face where boom arm clamps in
  const pivotHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.14, 14),
    darkSteelMat,
  );
  pivotHub.rotation.z = Math.PI / 2;
  pivotHub.position.set(-housing.width / 2 - 0.04, spec.arm.heightY, 0);

  cabinetGroup.add(plinth, body, doorTrim, topCap, beacon, pivotHub);
  group.add(cabinetGroup);

  // 2. Closed horizontal white-and-red striped boom arm spanning West across the lane
  const { arm } = spec;
  const armCenterX = (arm.startX + arm.endX) / 2;
  const armLen = Math.abs(arm.startX - arm.endX);
  const armGroup = new THREE.Group();
  armGroup.name = 'ditsintek_barrier_arm';
  armGroup.position.set(armCenterX, arm.heightY, arm.z);
  armGroup.userData.isBarrierArm = true;
  armGroup.userData.isClosedHorizontal = true;

  const boomBar = new THREE.Mesh(
    new THREE.BoxGeometry(armLen, 0.1, 0.056),
    boomWhiteMat,
  );
  boomBar.castShadow = castShadow;
  boomBar.receiveShadow = true;
  boomBar.userData.isBarrierArm = true;
  boomBar.userData.isClosedHorizontal = true;
  boomBar.userData.isCameraWall = true;
  armGroup.add(boomBar);

  // Crisp alternating matte red reflective stripe bands (zero z-fighting, readable at all distances)
  const stripeCount = 7;
  const stripeW = 0.28;
  const stripeGeo = new THREE.BoxGeometry(stripeW, 0.106, 0.062);
  for (let i = 0; i < stripeCount; i++) {
    const t = (i + 0.5) / stripeCount;
    const localX = -armLen / 2 + 0.22 + t * (armLen - 0.44);
    const stripe = new THREE.Mesh(stripeGeo, boomRedMat);
    stripe.position.set(localX, 0, 0);
    stripe.userData.isBarrierArm = true;
    armGroup.add(stripe);
  }

  // Clamp sleeve on cabinet side (+X) & dark rubber bumper tip on West end (-X)
  const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.095), darkSteelMat);
  clamp.position.set(armLen / 2 - 0.08, 0, 0);
  const tipCap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.066), darkSteelMat);
  tipCap.position.set(-armLen / 2 - 0.02, 0, 0);
  armGroup.add(clamp, tipCap);
  group.add(armGroup);

  // 3. Row of small yellow steel bollards in front of the barrier line
  const bollardBaseGeo = new THREE.CylinderGeometry(
    spec.bollardRadius * 1.45,
    spec.bollardRadius * 1.6,
    0.055,
    12,
  );
  const bollardPostGeo = new THREE.CylinderGeometry(
    spec.bollardRadius,
    spec.bollardRadius * 1.06,
    spec.bollardHeight,
    12,
  );
  const bollardCapGeo = new THREE.CylinderGeometry(
    spec.bollardRadius * 1.04,
    spec.bollardRadius * 1.04,
    0.065,
    12,
  );
  const bollardBandGeo = new THREE.CylinderGeometry(
    spec.bollardRadius * 1.06,
    spec.bollardRadius * 1.06,
    0.075,
    12,
  );
  const eyeRingGeo = new THREE.TorusGeometry(0.032, 0.009, 6, 12);

  for (const b of spec.bollards) {
    const bGroup = new THREE.Group();
    bGroup.name = b.id;
    bGroup.position.set(b.x, 0, b.z);
    bGroup.userData.isBollard = true;
    bGroup.userData.bollardId = b.id;

    const basePlate = new THREE.Mesh(bollardBaseGeo, darkSteelMat);
    basePlate.position.y = 0.028;
    basePlate.receiveShadow = true;

    const post = new THREE.Mesh(bollardPostGeo, yellowBollardMat);
    post.position.y = spec.bollardHeight / 2;
    post.castShadow = castShadow;
    post.receiveShadow = true;
    post.userData.isBollard = true;
    post.userData.bollardId = b.id;

    const cap = new THREE.Mesh(bollardCapGeo, darkSteelMat);
    cap.position.y = spec.bollardHeight + 0.01;

    const lowerBand = new THREE.Mesh(bollardBandGeo, darkSteelMat);
    lowerBand.position.y = 0.24;

    const upperBand = new THREE.Mesh(bollardBandGeo, darkSteelMat);
    upperBand.position.y = spec.bollardHeight - 0.14;

    // Side steel chain eye-hooks on West & East sides at chainTopY
    const eyeW = new THREE.Mesh(eyeRingGeo, darkSteelMat);
    eyeW.position.set(-spec.bollardRadius - 0.015, spec.chainTopY, 0);
    const eyeE = new THREE.Mesh(eyeRingGeo, darkSteelMat);
    eyeE.position.set(spec.bollardRadius + 0.015, spec.chainTopY, 0);

    bGroup.add(basePlate, post, cap, lowerBand, upperBand, eyeW, eyeE);
    group.add(bGroup);
  }

  // 4. Real sagging catenary chains linking each adjacent pair of bollards
  const linkBeadGeo = new THREE.BoxGeometry(0.036, 0.024, 0.024);
  for (let i = 0; i < spec.bollards.length - 1; i++) {
    const b0 = spec.bollards[i];
    const b1 = spec.bollards[i + 1];
    const spanX = b1.x - b0.x;
    const startX = b0.x + Math.sign(spanX) * (spec.bollardRadius + 0.02);
    const endX = b1.x - Math.sign(spanX) * (spec.bollardRadius + 0.02);

    // Sample true sagging catenary curve dipping from chainTopY down to chainSagY at midpoint
    const sagDepth = spec.chainTopY - spec.chainSagY;
    const sampleCount = 9;
    const curvePoints: THREE.Vector3[] = [];
    for (let s = 0; s < sampleCount; s++) {
      const u = s / (sampleCount - 1);
      const px = startX + (endX - startX) * u;
      const pz = b0.z + (b1.z - b0.z) * u;
      // Catenary-like parabolic sag: 0 at u=0 and u=1, sagDepth at u=0.5
      const sag = 4 * u * (1 - u) * sagDepth;
      const py = spec.chainTopY - sag;
      curvePoints.push(new THREE.Vector3(px, py, pz));
    }

    const catenaryCurve = new THREE.CatmullRomCurve3(curvePoints);
    const chainTube = new THREE.Mesh(
      new THREE.TubeGeometry(catenaryCurve, 20, 0.016, 6, false),
      chainMat,
    );
    chainTube.name = `ditsintek_chain_${i + 1}`;
    chainTube.castShadow = castShadow;
    chainTube.userData.isSaggingChain = true;
    chainTube.userData.chainTopY = spec.chainTopY;
    chainTube.userData.chainSagY = spec.chainSagY;
    group.add(chainTube);

    // Subtle chain-link nodules along the catenary curve for unmistakable chain texture
    const linkCount = 9;
    for (let k = 1; k < linkCount; k++) {
      const t = k / linkCount;
      const pt = catenaryCurve.getPoint(t);
      const tangent = catenaryCurve.getTangent(t);
      const bead = new THREE.Mesh(linkBeadGeo, chainMat);
      bead.position.copy(pt);
      bead.rotation.z = Math.atan2(tangent.y, tangent.x);
      bead.rotation.x = k % 2 === 0 ? 0 : Math.PI / 2;
      group.add(bead);
    }
  }

  return group;
}

// === INTERLOCKING PEDESTRIAN PAVING BLOCK TEXTURE (NON-ASPAL, ZERO LANE MARKINGS) ===
export function createPedestrianBlockTexture(
  anisotropy = 4,
  repeatX = 1,
  repeatY = 1,
): THREE.Texture {
  if (typeof document === 'undefined') {
    const tex = new THREE.DataTexture(new Uint8Array([194, 189, 178, 255]), 1, 1);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Mortar joint base
    ctx.fillStyle = '#8B877E';
    ctx.fillRect(0, 0, size, size);

    const rows = 8;
    const cols = 4;
    const brickW = size / cols;
    const brickH = size / rows;
    const tones = ['#C9C4B8', '#BEB8AB', '#CFCAC0', '#B8B2A5', '#C4BEB2'];

    for (let r = 0; r < rows; r++) {
      const offsetX = r % 2 === 0 ? 0 : brickW * 0.5;
      for (let c = -1; c <= cols; c++) {
        const bx = c * brickW + offsetX;
        const by = r * brickH;
        const tone = tones[(r * 5 + (c + 3) * 3) % tones.length];
        ctx.fillStyle = tone;
        ctx.fillRect(bx + 2, by + 2, brickW - 4, brickH - 4);

        // Subtle stone bevel highlight along top & left of each interlocking paving brick
        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.fillRect(bx + 2, by + 2, brickW - 4, 2);
        ctx.fillStyle = 'rgba(40, 38, 34, 0.14)';
        ctx.fillRect(bx + 2, by + brickH - 4, brickW - 4, 2);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

// === SATU KOMPLEKS LAB PSI (PUSAT SISTEM INFORMASI) + BANGUNAN PENDUKUNG MENEMPEL ===
export function createLabPsiComplex(
  labRect: BuildingRect,
  annexRect: BuildingRect,
  castShadow: boolean,
  anisotropy = 4,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'lab_psi_complex';
  group.userData.isOccludingBuilding = true;
  group.userData.isLabPsiComplex = true;

  const whiteWallMat = createPbrStandardMaterial({
    kind: 'stuccoWhite',
    color: 0xf7f8f5,
    repeatX: 4,
    repeatY: 2.5,
    normalScale: 1.0,
    anisotropy,
    weatheringHeight: 1.1,
  });
  const warmGreyMat = createPbrStandardMaterial({
    kind: 'stuccoWhite',
    color: 0xd5dad9,
    repeatX: 4,
    repeatY: 2,
    normalScale: 1.05,
    anisotropy,
    weatheringHeight: 1.0,
  });
  const slateTrimMat = createPbrStandardMaterial({
    kind: 'charcoalConcrete',
    color: 0x5d829c,
    repeatX: 3,
    repeatY: 1,
    normalScale: 0.9,
    anisotropy,
  });
  const charcoalMat = createPbrStandardMaterial({
    kind: 'charcoalConcrete',
    repeatX: 3,
    repeatY: 2,
    normalScale: 1.15,
    anisotropy,
  });
  const plinthMat = createPbrStandardMaterial({
    kind: 'stoneSlab',
    color: 0xb4babd,
    repeatX: 5,
    repeatY: 1,
    normalScale: 1.15,
    anisotropy,
  });
  const alumFrameMat = new THREE.MeshStandardMaterial({ color: 0x9aa6af, roughness: 0.34, metalness: 0.62 });
  const labWindowMat = createArchitecturalGlassMaterial(0x4c718c, anisotropy, 2, 1);
  // Solid matte non-flickering door panel (matches Prompt A #2 zero-flicker building door standard)
  const labDoorPanelMat = createRealisticDoorPanelMaterial(anisotropy);
  const serviceDoorMat = createPbrStandardMaterial({
    kind: 'charcoalConcrete',
    color: 0x9aa4ac,
    repeatX: 1,
    repeatY: 2,
    normalScale: 0.8,
    roughness: 0.8,
    metalness: 0.0,
    envMapIntensity: 0.16,
    anisotropy,
  });
  const deskSilhouetteMat = createPbrStandardMaterial({ kind: 'warmWood', color: 0xe6d9c8, repeatX: 1, repeatY: 1, anisotropy });
  const monitorSilhouetteMat = new THREE.MeshStandardMaterial({ color: 0x1a2229, roughness: 0.35, metalness: 0.25 });

  // --- 1. MAIN LAB PSI BUILDING (2-story institutional computing lab) ---
  const labGroup = new THREE.Group();
  labGroup.name = 'lab_psi_main';
  labGroup.userData.isLabPsiMain = true;
  const lw = labRect.maxX - labRect.minX;
  const ld = labRect.maxZ - labRect.minZ;
  const lcx = (labRect.minX + labRect.maxX) / 2;
  const lcz = (labRect.minZ + labRect.maxZ) / 2;
  const labH = 7.6;
  labGroup.position.set(lcx, 0, lcz);

  const labPlinth = new THREE.Mesh(new THREE.BoxGeometry(lw + 0.3, 0.24, ld + 0.3), plinthMat);
  labPlinth.position.y = 0.12;
  labPlinth.receiveShadow = true;

  const labBody = new THREE.Mesh(new THREE.BoxGeometry(lw, labH, ld), whiteWallMat);
  labBody.position.y = 0.24 + labH / 2;
  labBody.castShadow = castShadow;
  labBody.receiveShadow = true;

  const midBand = new THREE.Mesh(new THREE.BoxGeometry(lw + 0.24, 0.3, ld + 0.24), slateTrimMat);
  midBand.position.y = 4.05;

  const roofParapet = new THREE.Mesh(new THREE.BoxGeometry(lw + 0.52, 0.62, ld + 0.52), charcoalMat);
  roofParapet.position.y = 0.24 + labH + 0.31;
  roofParapet.castShadow = castShadow;

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(lw * 0.72, 0.45, ld * 0.82), warmGreyMat);
  roofCap.position.y = 0.24 + labH + 0.75;
  roofCap.castShadow = castShadow;

  labGroup.add(labPlinth, labBody, midBand, roofParapet, roofCap);

  // Vertical institutional concrete pilasters along East front (+X)
  const pilasterGeo = new THREE.BoxGeometry(0.28, labH, 0.34);
  for (const pz of [-ld / 2 + 0.5, -ld * 0.22, ld * 0.22, ld / 2 - 0.5]) {
    const pil = new THREE.Mesh(pilasterGeo, warmGreyMat);
    pil.position.set(lw / 2 + 0.05, 0.24 + labH / 2, pz);
    labGroup.add(pil);
  }

  // East (+X) main entrance facing Jalan Akses Paving, Bangku Batu PSI & Kolam Kura-Kura
  // Strict non-coplanar layering (>= 6cm separation, opaque matte door panel)
  const entryCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.22, 4.4), slateTrimMat);
  entryCanopy.position.set(lw / 2 + 0.68, 3.38, 0);
  entryCanopy.castShadow = castShadow;
  const entryStep = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.16, 4.1), plinthMat);
  entryStep.position.set(lw / 2 + 0.46, 0.08, 0);
  entryStep.receiveShadow = true;

  const labDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.78, 3.1), alumFrameMat);
  labDoorFrame.position.set(lw / 2 - 0.02, 1.62, 0);
  labDoorFrame.userData.isBuildingDoor = true;
  labDoorFrame.userData.doorRole = 'frame';

  const labDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.58, 2.86), labDoorPanelMat);
  labDoorPanel.position.set(lw / 2 + 0.07, 1.54, 0);
  labDoorPanel.userData.isBuildingDoor = true;
  labDoorPanel.userData.doorRole = 'panel';

  const labDoorMullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.56, 0.1), charcoalMat);
  labDoorMullion.position.set(lw / 2 + 0.14, 1.54, 0);
  labDoorMullion.userData.isBuildingDoor = true;
  labDoorMullion.userData.doorRole = 'mullion';

  labGroup.add(entryCanopy, entryStep, labDoorFrame, labDoorPanel, labDoorMullion);

  // Laboratory aluminum-framed glass windows + lightweight interior computer desk & monitor silhouettes
  const eastWinFrameGeo = new THREE.BoxGeometry(0.14, 1.9, 3.4);
  const eastWinGlassGeo = new THREE.BoxGeometry(0.1, 1.68, 3.16);
  const deskRowGeo = new THREE.BoxGeometry(0.06, 0.42, 2.75);
  const monitorGeo = new THREE.BoxGeometry(0.06, 0.34, 0.44);

  for (const wz of [-6.8, -3.1, 3.1, 6.8]) {
    // Ground floor lab windows (with subtle interior computer desk + monitor row cue)
    const wf1 = new THREE.Mesh(eastWinFrameGeo, alumFrameMat);
    wf1.position.set(lw / 2 + 0.02, 2.05, wz);
    const wg1 = new THREE.Mesh(eastWinGlassGeo, labWindowMat);
    wg1.position.set(lw / 2 + 0.08, 2.05, wz);
    const deskCue = new THREE.Mesh(deskRowGeo, deskSilhouetteMat);
    deskCue.position.set(lw / 2 + 0.12, 1.48, wz);
    labGroup.add(wf1, wg1, deskCue);
    for (const mz of [-0.85, 0, 0.85]) {
      const mon = new THREE.Mesh(monitorGeo, monitorSilhouetteMat);
      mon.position.set(lw / 2 + 0.13, 1.88, wz + mz);
      labGroup.add(mon);
    }

    // Second floor lab windows
    const wf2 = new THREE.Mesh(eastWinFrameGeo, alumFrameMat);
    wf2.position.set(lw / 2 + 0.02, 5.75, wz);
    const wg2 = new THREE.Mesh(eastWinGlassGeo, labWindowMat);
    wg2.position.set(lw / 2 + 0.08, 5.75, wz);
    labGroup.add(wf2, wg2);

    // West rear windows
    const wBack = new THREE.Mesh(eastWinGlassGeo, labWindowMat);
    wBack.position.set(-(lw / 2 + 0.06), 5.75, wz);
    labGroup.add(wBack);
  }

  // Center second-floor window above entrance
  const centerWf2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.9, 3.8), alumFrameMat);
  centerWf2.position.set(lw / 2 + 0.02, 5.75, 0);
  const centerWg2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.68, 3.55), labWindowMat);
  centerWg2.position.set(lw / 2 + 0.08, 5.75, 0);
  labGroup.add(centerWf2, centerWg2);

  // South (+Z) facade windows
  for (const wy of [2.05, 5.75]) {
    const sWin = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.72, 0.12), labWindowMat);
    sWin.position.set(0, wy, ld / 2 + 0.05);
    labGroup.add(sWin);
  }

  // Prominent readable signboard "LAB PSI — PUSAT SISTEM INFORMASI" facing East (+X) and South (+Z)
  const psiSignTex = createArchSignTexture(
    'LAB PSI — PUSAT SISTEM INFORMASI',
    '#1D2E3D',
    '#FFFFFF',
    'FASILKOM-TI USU',
    anisotropy,
  );
  const eastSign = createMountedSignboard({
    label: 'LAB PSI — PUSAT SISTEM INFORMASI',
    width: 11.4,
    height: 1.85,
    depth: 0.16,
    texture: psiSignTex,
    facing: '+x',
    isCameraWall: true,
    bracketLength: 0.34,
  });
  eastSign.position.set(lw / 2 + 0.48, 6.75, 0);

  const southSign = createMountedSignboard({
    label: 'LAB PSI — PUSAT SISTEM INFORMASI',
    width: Math.min(lw - 1.2, 7.2),
    height: 1.52,
    depth: 0.16,
    texture: psiSignTex,
    facing: '+z',
    isCameraWall: true,
    bracketLength: 0.32,
  });
  southSign.position.set(0, 6.75, ld / 2 + 0.46);

  labGroup.add(eastSign, southSign);
  group.add(labGroup);

  // --- 2. ATTACHED INSTITUTIONAL SUPPORT WING (Bangunan Pendukung Lab PSI, flush at Z = -19.2) ---
  // Merged seamlessly onto north end of Lab PSI (utility/server wing — zero residential house cues!)
  const annexGroup = new THREE.Group();
  annexGroup.name = 'lab_psi_annex';
  annexGroup.userData.isLabPsiAnnex = true;
  const aw = annexRect.maxX - annexRect.minX;
  const ad = annexRect.maxZ - annexRect.minZ;
  const acx = (annexRect.minX + annexRect.maxX) / 2;
  const acz = (annexRect.minZ + annexRect.maxZ) / 2;
  const annexH = 4.45;
  annexGroup.position.set(acx, 0, acz);

  const annexPlinth = new THREE.Mesh(new THREE.BoxGeometry(aw + 0.26, 0.24, ad + 0.26), plinthMat);
  annexPlinth.position.y = 0.12;
  annexPlinth.receiveShadow = true;

  const annexBody = new THREE.Mesh(new THREE.BoxGeometry(aw, annexH, ad), warmGreyMat);
  annexBody.position.y = 0.24 + annexH / 2;
  annexBody.castShadow = castShadow;
  annexBody.receiveShadow = true;

  // Matching institutional blue-slate cornice band continuing visually into the main Lab PSI wall
  const annexFascia = new THREE.Mesh(new THREE.BoxGeometry(aw + 0.22, 0.28, ad + 0.22), slateTrimMat);
  annexFascia.position.y = 4.05;

  const annexParapet = new THREE.Mesh(new THREE.BoxGeometry(aw + 0.44, 0.48, ad + 0.44), charcoalMat);
  annexParapet.position.y = 0.24 + annexH + 0.24;
  annexParapet.castShadow = castShadow;

  // Institutional steel utility roof unit + louver vents (clearly lab/server support, never residential)
  const hvacUnit = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.72, 2.8), alumFrameMat);
  hvacUnit.position.set(0, 0.24 + annexH + 0.72, -1.5);
  hvacUnit.castShadow = castShadow;

  // High horizontal clerestory institutional windows along East (+X) wall
  for (const wz of [-4.2, 0.2, 4.2]) {
    const cWin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 2.6), labWindowMat);
    cWin.position.set(aw / 2 + 0.05, 3.05, wz);
    annexGroup.add(cWin);
  }

  // Solid non-flickering utility service door on East (+X) side of support wing
  const sDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.46, 1.56), alumFrameMat);
  sDoorFrame.position.set(aw / 2 - 0.02, 1.47, 2.1);
  sDoorFrame.userData.isBuildingDoor = true;
  sDoorFrame.userData.doorRole = 'frame';
  const sDoorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.3, 1.38), serviceDoorMat);
  sDoorPanel.position.set(aw / 2 + 0.07, 1.4, 2.1);
  sDoorPanel.userData.isBuildingDoor = true;
  sDoorPanel.userData.doorRole = 'panel';
  const sDoorHood = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 1.9), charcoalMat);
  sDoorHood.position.set(aw / 2 + 0.35, 2.82, 2.1);

  annexGroup.add(
    annexPlinth,
    annexBody,
    annexFascia,
    annexParapet,
    hvacUnit,
    sDoorFrame,
    sDoorPanel,
    sDoorHood,
  );
  group.add(annexGroup);

  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.userData.isCameraWall = true;
    }
  });

  return group;
}

// === TEMPAT DUDUK BANGKU BATU + MEJA BATU BERATAP TENDA (LAB PSI) ===
export function createLabPsiSeatingPavilion(
  spec: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    centerX: number;
    centerZ: number;
    canopyHeight: number;
    roofPeakHeight: number;
    sets: readonly {
      id: string;
      x: number;
      z: number;
      tableWidth: number;
      tableDepth: number;
      benchSpanZ: number;
    }[];
    poles: readonly { id: string; x: number; z: number }[];
  },
  castShadow: boolean,
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'bangku_batu_psi';
  group.userData.isLabPsiSeating = true;

  const width = spec.maxX - spec.minX;
  const depth = spec.maxZ - spec.minZ;

  // Heavy natural stone / concrete granite materials (roughness >= 0.90, metalness = 0, clearly heavy stone, NOT plastic/wood)
  const stoneSlabMat = createPbrStandardMaterial({
    kind: 'stoneSlab',
    color: 0xb6bcbf,
    repeatX: 2,
    repeatY: 2,
    normalScale: 1.45,
    roughness: 0.92,
    metalness: 0.0,
  });
  const stonePedestalMat = createPbrStandardMaterial({
    kind: 'stoneSlab',
    color: 0x969ca0,
    repeatX: 1.5,
    repeatY: 1.5,
    normalScale: 1.5,
    roughness: 0.94,
    metalness: 0.0,
  });
  const apronMat = createPbrStandardMaterial({
    kind: 'pedestrianBlock',
    color: 0xd0cbc0,
    repeatX: 3,
    repeatY: 3,
    normalScale: 1.15,
    roughness: 0.9,
  });
  const poleSteelMat = new THREE.MeshStandardMaterial({ color: 0x2f353b, roughness: 0.36, metalness: 0.65 });
  const tentCanvasMat = createPbrStandardMaterial({
    kind: 'stuccoCream',
    color: 0xfaf4e6,
    repeatX: 3,
    repeatY: 3,
    normalScale: 0.5,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  const tentValenceMat = new THREE.MeshStandardMaterial({ color: 0x2f5d3a, roughness: 0.82 });

  // Ground stone pad flush with campus paving
  const pad = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.06, depth + 0.3), apronMat);
  pad.position.set(spec.centerX, 0.03, spec.centerZ);
  pad.receiveShadow = true;
  group.add(pad);

  // 4 slim steel corner poles supporting the tent canopy
  const poleGeo = new THREE.CylinderGeometry(0.065, 0.075, spec.canopyHeight, 10);
  const footGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.08, 10);
  for (const p of spec.poles) {
    const foot = new THREE.Mesh(footGeo, poleSteelMat);
    foot.position.set(p.x, 0.07, p.z);
    const pole = new THREE.Mesh(poleGeo, poleSteelMat);
    pole.position.set(p.x, spec.canopyHeight / 2, p.z);
    pole.castShadow = castShadow;
    pole.userData.isCameraWall = true;
    group.add(foot, pole);
  }

  // Perimeter eaves steel frame + forest-green tent valence + peaked taut canvas tent roof
  const eaveH = spec.canopyHeight;
  const roofGroup = new THREE.Group();
  roofGroup.name = 'psi_seating_tent_roof';
  roofGroup.userData.isTentCanopy = true;

  const frontBackValenceGeo = new THREE.BoxGeometry(width + 0.25, 0.3, 0.07);
  const sideValenceGeo = new THREE.BoxGeometry(0.07, 0.3, depth + 0.25);
  for (const sz of [-1, 1]) {
    const v = new THREE.Mesh(frontBackValenceGeo, tentValenceMat);
    v.position.set(spec.centerX, eaveH - 0.06, spec.centerZ + sz * (depth / 2 + 0.08));
    v.castShadow = castShadow;
    roofGroup.add(v);
  }
  for (const sx of [-1, 1]) {
    const v = new THREE.Mesh(sideValenceGeo, tentValenceMat);
    v.position.set(spec.centerX + sx * (width / 2 + 0.08), eaveH - 0.06, spec.centerZ);
    v.castShadow = castShadow;
    roofGroup.add(v);
  }

  // Peaked 4-sided pyramidal tent canopy roof (taut canvas pavilion)
  const peakH = spec.roofPeakHeight - eaveH;
  const tentGeo = new THREE.ConeGeometry(1, peakH, 4);
  tentGeo.rotateY(Math.PI / 4);
  const tentMesh = new THREE.Mesh(tentGeo, tentCanvasMat);
  tentMesh.scale.set((width + 0.45) / Math.SQRT2, 1, (depth + 0.45) / Math.SQRT2);
  tentMesh.position.set(spec.centerX, eaveH + peakH / 2 + 0.04, spec.centerZ);
  tentMesh.castShadow = castShadow;
  tentMesh.receiveShadow = true;
  tentMesh.userData.isTentCanopy = true;
  roofGroup.add(tentMesh);

  // Subtle ridge finial cap at tent apex
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), poleSteelMat);
  finial.position.set(spec.centerX, spec.roofPeakHeight + 0.08, spec.centerZ);
  roofGroup.add(finial);

  roofGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.userData.isCameraRoof = true;
    }
  });
  group.add(roofGroup);

  // Heavy carved stone tables + flanking heavy stone benches (2 sets with generous aisles)
  for (const set of spec.sets) {
    const setGroup = new THREE.Group();
    setGroup.name = set.id;
    setGroup.position.set(set.x, 0.06, set.z);

    // Monolithic stone table top + twin thick carved stone pedestals
    const tableTop = new THREE.Mesh(
      new THREE.BoxGeometry(set.tableWidth, 0.14, set.tableDepth),
      stoneSlabMat,
    );
    tableTop.position.set(0, 0.76, 0);
    tableTop.castShadow = castShadow;
    tableTop.receiveShadow = true;
    tableTop.userData.isStoneTable = true;

    const tablePedGeo = new THREE.BoxGeometry(0.32, 0.7, set.tableDepth * 0.62);
    for (const sx of [-1, 1]) {
      const ped = new THREE.Mesh(tablePedGeo, stonePedestalMat);
      ped.position.set(sx * (set.tableWidth * 0.31), 0.35, 0);
      ped.castShadow = castShadow;
      ped.receiveShadow = true;
      ped.userData.isStoneTable = true;
      setGroup.add(ped);
    }
    setGroup.add(tableTop);

    // Flanking North & South heavy monolithic stone benches
    const benchW = set.tableWidth * 0.96;
    const benchD = 0.44;
    const benchOffsetZ = set.benchSpanZ / 2 - benchD / 2;
    const benchSeatGeo = new THREE.BoxGeometry(benchW, 0.12, benchD);
    const benchLegGeo = new THREE.BoxGeometry(0.24, 0.42, benchD * 0.84);

    for (const sz of [-1, 1]) {
      const seat = new THREE.Mesh(benchSeatGeo, stoneSlabMat);
      seat.position.set(0, 0.46, sz * benchOffsetZ);
      seat.castShadow = castShadow;
      seat.receiveShadow = true;
      seat.userData.isStoneBench = true;
      setGroup.add(seat);

      for (const sx of [-1, 1]) {
        const leg = new THREE.Mesh(benchLegGeo, stonePedestalMat);
        leg.position.set(sx * (benchW * 0.34), 0.21, sz * benchOffsetZ);
        leg.castShadow = castShadow;
        leg.receiveShadow = true;
        leg.userData.isStoneBench = true;
        setGroup.add(leg);
      }
    }

    group.add(setGroup);
  }

  return group;
}



