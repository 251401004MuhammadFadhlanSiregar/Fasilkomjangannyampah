import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  SHARED_REALISM_UNIFORMS,
  createOrganicCanopyGeometry,
  createPbrStandardMaterial,
} from './pbrMaterials';
import type { SkyLightingPreset } from './skySystem';
import type { TimeOfDay } from './types';
import {
  BERINGIN_SPEC,
  CAR_PARKING_CANOPY,
  CHECKER_PLAZA_RECT,
  GARDEN_POND,
  GAZEBO_SPEC,
  GEDUNG_A,
  GEDUNG_A_CERAMIC_PLAZA,
  LAB_PSI_SEATING_SPEC,
  PEDESTRIAN_ACCESS_WAYS,
  PENDOPO_SPEC,
  PLAZA_NORTH_APRON_RECT,
  PODIUM_SPEC,
  S,
  WORLD_BOUND,
  buildWorldObstacles,
} from './worldData';

export type GraphicsQuality = 'ultra' | 'high' | 'medium' | 'low';

export const GRAPHICS_QUALITY_STORAGE_KEY = 'fasilkom_graphics_quality_v1';

export const GRAPHICS_QUALITY_OPTIONS: ReadonlyArray<{
  value: GraphicsQuality;
  label: string;
  shortDesc: string;
}> = [
  {
    value: 'ultra',
    label: 'Ultra (Realistis)',
    shortDesc: 'PBR penuh, GTAO, Bloom, Sunbeams & Rumput 3D',
  },
  {
    value: 'high',
    label: 'Tinggi',
    shortDesc: 'PBR penuh, Bayangan Tajam, Bloom & Rumput 3D',
  },
  {
    value: 'medium',
    label: 'Sedang',
    shortDesc: 'PBR, Bayangan & Air Animasi (FPS Seimbang)',
  },
  {
    value: 'low',
    label: 'Ringan',
    shortDesc: 'Tanpa Post-Processing & Bayangan (Maksimal FPS)',
  },
];

export function isValidGraphicsQuality(v: unknown): v is GraphicsQuality {
  return v === 'ultra' || v === 'high' || v === 'medium' || v === 'low';
}

export function getStoredGraphicsQuality(): GraphicsQuality {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(GRAPHICS_QUALITY_STORAGE_KEY);
      if (isValidGraphicsQuality(saved)) return saved;
    }
  } catch {
    // Ignore storage quota/privacy restrictions
  }
  return 'ultra';
}

export function saveGraphicsQuality(quality: GraphicsQuality): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(GRAPHICS_QUALITY_STORAGE_KEY, quality);
    }
  } catch {
    // Ignore storage errors
  }
}

export function qualityToNumericLevel(quality: GraphicsQuality): number {
  switch (quality) {
    case 'ultra':
      return 3;
    case 'high':
      return 2;
    case 'medium':
      return 1;
    case 'low':
      return 0;
  }
}

// ============================================================================
// 1. Dynamic Outdoor Sky-Matched PMREM IBL Environment (replaces indoor RoomEnvironment)
// ============================================================================

export function createOutdoorSkyEnvironment(
  renderer: THREE.WebGLRenderer,
  preset: SkyLightingPreset,
): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  const skyEnvGeo = new THREE.SphereGeometry(50, 24, 16);
  const skyEnvMat = new THREE.ShaderMaterial({
    uniforms: {
      uZenith: { value: new THREE.Color(preset.zenithColor) },
      uMid: { value: new THREE.Color(preset.midSkyColor) },
      uHorizon: { value: new THREE.Color(preset.horizonColor) },
      uGround: { value: new THREE.Color(preset.hemiGroundColor) },
      uSunDir: {
        value: new THREE.Vector3(
          preset.sunDirection.x,
          preset.sunDirection.y,
          preset.sunDirection.z,
        ).normalize(),
      },
      uSunColor: { value: new THREE.Color(preset.sunDiscColor) },
      uGlowColor: { value: new THREE.Color(preset.sunGlowColor) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uGround;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uGlowColor;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        vec3 col;
        if (d.y >= 0.0) {
          float h = clamp(d.y, 0.0, 1.0);
          col = mix(uHorizon, uMid, smoothstep(0.0, 0.45, h));
          col = mix(col, uZenith, smoothstep(0.28, 1.0, h));
        } else {
          // Warm tropical lawn & concrete campus bounce below horizon
          col = mix(uHorizon * 0.72, uGround * 0.85, smoothstep(0.0, -0.55, d.y));
        }
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        // Strong HDR solar lobe for crisp specular reflections on water, glass & chrome!
        col += uGlowColor * pow(sunDot, 10.0) * 0.55;
        col += uSunColor * pow(sunDot, 160.0) * 5.2;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });

  const dome = new THREE.Mesh(skyEnvGeo, skyEnvMat);
  envScene.add(dome);

  const envRT = pmrem.fromScene(envScene, 0.025);
  skyEnvGeo.dispose();
  skyEnvMat.dispose();
  pmrem.dispose();

  return envRT;
}

// ============================================================================
// 2. Layered Organic Tropical Horizon Treeline (replaces low-poly perimeter dodecahedrons)
// ============================================================================

export function createDistantTreeline(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'DistantTropicalTreeline';
  group.userData.isCameraIgnored = true;
  group.userData.noGtao = true;

  const treeCount = 96;
  const trunkGeo = new THREE.CylinderGeometry(0.95, 1.55, 12.0, 7);
  const trunkMat = createPbrStandardMaterial({
    kind: 'barkBanyan',
    color: 0x6f5a47,
    repeatX: 1,
    repeatY: 2,
    normalScale: 0.9,
    roughness: 0.95,
  });

  const crownGeoA = createOrganicCanopyGeometry(10.5, 2, 71, 0.22);
  const crownGeoB = createOrganicCanopyGeometry(8.2, 2, 113, 0.24);

  const crownMatDeep = createPbrStandardMaterial({
    kind: 'foliageCanopy',
    color: 0x2f5a33,
    repeatX: 3,
    repeatY: 3,
    normalScale: 0.9,
    roughness: 0.94,
  });
  const crownMatMid = createPbrStandardMaterial({
    kind: 'foliageCanopy',
    color: 0x3e6d3d,
    repeatX: 3,
    repeatY: 3,
    normalScale: 0.9,
    roughness: 0.92,
  });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const crownsA = new THREE.InstancedMesh(crownGeoA, crownMatDeep, treeCount);
  const crownsB = new THREE.InstancedMesh(crownGeoB, crownMatMid, treeCount);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let seed = 48271;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < treeCount; i++) {
    const baseAngle = (i / treeCount) * Math.PI * 2 + (rand() - 0.5) * 0.05;
    // Two staggered rings of lush Medan tropical forest canopies outside the campus
    const ring = i % 2;
    const dist = (ring === 0 ? 228 : 268) + rand() * 44;
    const tx = Math.cos(baseAngle) * dist;
    const tz = Math.sin(baseAngle) * dist;
    const scaleH = 0.85 + rand() * 0.72;
    const scaleW = 0.92 + rand() * 0.65;

    dummy.position.set(tx, 5.5 * scaleH, tz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(scaleW * 0.85, scaleH, scaleW * 0.85);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 12.2 * scaleH + rand() * 2.4, tz);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(scaleW * 1.18, scaleH * 0.86, scaleW * 1.12);
    dummy.updateMatrix();
    crownsA.setMatrixAt(i, dummy.matrix);

    // Offset secondary sunlit upper crown for natural layered tree silhouettes
    const offA = rand() * Math.PI * 2;
    dummy.position.set(
      tx + Math.cos(offA) * 5.2 * scaleW,
      15.8 * scaleH + rand() * 3.0,
      tz + Math.sin(offA) * 5.2 * scaleW,
    );
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(scaleW * 1.05, scaleH * 0.82, scaleW * 1.05);
    dummy.updateMatrix();
    crownsB.setMatrixAt(i, dummy.matrix);

    color.setHSL(0.3 + (rand() - 0.5) * 0.04, 0.34 + rand() * 0.1, 0.24 + rand() * 0.08);
    crownsA.setColorAt(i, color);
    color.setHSL(0.28 + (rand() - 0.5) * 0.04, 0.38 + rand() * 0.1, 0.32 + rand() * 0.1);
    crownsB.setColorAt(i, color);
  }

  trunks.instanceMatrix.needsUpdate = true;
  crownsA.instanceMatrix.needsUpdate = true;
  crownsB.instanceMatrix.needsUpdate = true;
  if (crownsA.instanceColor) crownsA.instanceColor.needsUpdate = true;
  if (crownsB.instanceColor) crownsB.instanceColor.needsUpdate = true;

  [trunks, crownsA, crownsB].forEach((m) => {
    m.frustumCulled = false;
    m.userData.isCameraIgnored = true;
    m.userData.noGtao = true;
    group.add(m);
  });

  return group;
}

// ============================================================================
// 3. 3D Instanced Tropical Lawn Grass Tufts (GPU Wind Sway + Backlit Tip Glow)
// ============================================================================

export interface CampusGrassRig {
  mesh: THREE.InstancedMesh;
  material: THREE.MeshStandardMaterial;
  maxCount: number;
  setDensityRatio: (ratio: number) => void;
  setCleanlinessTint: (grassColor: THREE.Color) => void;
}

interface GrassExclusionRect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function buildGrassExclusionRects(): GrassExclusionRect[] {
  const pad = 0.65;
  const rects: GrassExclusionRect[] = [];

  // All campus building and solid obstacle footprints
  const { boxes: obstacleBoxes } = buildWorldObstacles();
  for (const b of obstacleBoxes) {
    rects.push({
      minX: b.minX - pad,
      maxX: b.maxX + pad,
      minZ: b.minZ - pad,
      maxZ: b.maxZ + pad,
    });
  }

  // Main campus asphalt roads, Jl. Universitas, Jl. Alumni & front ditch/sidewalk band
  rects.push(
    { minX: S(-70), maxX: S(70), minZ: S(44.2), maxZ: S(58.0) }, // Jl. Universitas + Parit + Front Sidewalk + Hedge
    { minX: S(45.2), maxX: S(55.0), minZ: S(-65), maxZ: S(58) }, // Jl. Alumni
    { minX: S(-13.4), maxX: S(-4.6), minZ: S(-37), maxZ: S(50) }, // Road 5a (Jalan Utama)
    { minX: S(-13.2), maxX: S(30.4), minZ: S(19.5), maxZ: S(31.2) }, // Road 5b + centralSouthOpenPlaza
    { minX: S(3.5), maxX: S(9.6), minZ: S(-25.5), maxZ: S(27.5) }, // Road 5c
    { minX: S(22.9), maxX: S(29.2), minZ: S(-43.5), maxZ: S(30.5) }, // Road 5d
    { minX: S(-13.0), maxX: S(29.8), minZ: S(-25.3), maxZ: S(-18.8) }, // Road 5e
    { minX: S(6.0), maxX: S(26.5), minZ: S(-1.8), maxZ: S(2.6) }, // C-D crosswalk
    { minX: S(-7.2), maxX: S(5.8), minZ: S(-1.6), maxZ: S(2.4) }, // Ditsintek-E crosswalk
  );

  // Ceramic plazas, Gedung A sidewalks/border, north parking/kantin lot, west paving lot, car parking canopy, podium, pendopo, gazebo, PSI seating
  const sw = GEDUNG_A_CERAMIC_PLAZA.southWing;
  const ew = GEDUNG_A_CERAMIC_PLAZA.eastWing;
  const ss = GEDUNG_A_CERAMIC_PLAZA.southSidewalk;
  const es = GEDUNG_A_CERAMIC_PLAZA.eastSidewalk;
  const sb = GEDUNG_A_CERAMIC_PLAZA.southBorder;
  const cp = CHECKER_PLAZA_RECT;
  const na = PLAZA_NORTH_APRON_RECT;
  const padSlab = 0.95;

  rects.push(
    { minX: sw.minX - padSlab, maxX: sw.maxX + padSlab, minZ: sw.minZ - padSlab, maxZ: sw.maxZ + padSlab },
    { minX: ew.minX - padSlab, maxX: ew.maxX + padSlab, minZ: ew.minZ - padSlab, maxZ: ew.maxZ + padSlab },
    { minX: ss.minX - padSlab, maxX: ss.maxX + padSlab, minZ: ss.minZ - padSlab, maxZ: ss.maxZ + padSlab },
    { minX: es.minX - padSlab, maxX: es.maxX + padSlab, minZ: es.minZ - padSlab, maxZ: es.maxZ + padSlab },
    { minX: sb.minX - padSlab, maxX: sb.maxX + padSlab, minZ: sb.minZ - padSlab, maxZ: sb.maxZ + padSlab },
    { minX: GEDUNG_A.minX - padSlab, maxX: es.maxX + padSlab, minZ: S(25.8), maxZ: GEDUNG_A.maxZ + padSlab },
    { minX: cp.minX - padSlab, maxX: cp.maxX + padSlab, minZ: cp.minZ - padSlab, maxZ: cp.maxZ + padSlab },
    { minX: na.minX - padSlab, maxX: na.maxX + padSlab, minZ: na.minZ - padSlab, maxZ: na.maxZ + padSlab },
    { minX: -70.8, maxX: -21.2, minZ: S(-24.5), maxZ: S(45.5) }, // West paving lot
    { minX: S(-16.8), maxX: S(33.2), minZ: S(-56.2), maxZ: S(-23.5) }, // North lot + Kantin Ten terrace
    {
      minX: CAR_PARKING_CANOPY.minX - pad,
      maxX: CAR_PARKING_CANOPY.maxX + pad,
      minZ: CAR_PARKING_CANOPY.minZ - pad,
      maxZ: CAR_PARKING_CANOPY.maxZ + pad,
    },
    {
      minX: PENDOPO_SPEC.x - PENDOPO_SPEC.width / 2 - 0.8,
      maxX: PENDOPO_SPEC.x + PENDOPO_SPEC.width / 2 + 0.8,
      minZ: PENDOPO_SPEC.z - PENDOPO_SPEC.depth / 2 - 0.8,
      maxZ: PENDOPO_SPEC.z + PENDOPO_SPEC.depth / 2 + 0.8,
    },
    {
      minX: PODIUM_SPEC.minX - pad,
      maxX: PODIUM_SPEC.maxX + pad,
      minZ: PODIUM_SPEC.minZ - pad,
      maxZ: PODIUM_SPEC.maxZ + pad,
    },
    {
      minX: GAZEBO_SPEC.x - GAZEBO_SPEC.size / 2 - 0.8,
      maxX: GAZEBO_SPEC.x + GAZEBO_SPEC.size / 2 + 0.8,
      minZ: GAZEBO_SPEC.z - GAZEBO_SPEC.size / 2 - 0.8,
      maxZ: GAZEBO_SPEC.z + GAZEBO_SPEC.size / 2 + 0.8,
    },
    {
      minX: LAB_PSI_SEATING_SPEC.minX - pad,
      maxX: LAB_PSI_SEATING_SPEC.maxX + pad,
      minZ: LAB_PSI_SEATING_SPEC.minZ - pad,
      maxZ: LAB_PSI_SEATING_SPEC.maxZ + pad,
    },
  );

  for (const w of PEDESTRIAN_ACCESS_WAYS) {
    rects.push({
      minX: w.minX - 0.5,
      maxX: w.maxX + 0.5,
      minZ: w.minZ - 0.5,
      maxZ: w.maxZ + 0.5,
    });
  }

  return rects;
}

/**
 * Builds a single multi-blade curved grass tuft BufferGeometry (3 crossed arched tapered blades = 9 triangles)
 * with baked root-to-tip vertex colors so every blade has grounded dark root AO and bright sunlit tips.
 */
function createGrassTuftGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const bladeCount = 4;
  let vOffset = 0;

  for (let b = 0; b < bladeCount; b++) {
    const yaw = (b / bladeCount) * Math.PI + (b % 2) * 0.38;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const lean = 0.08 + (b % 3) * 0.045;
    const h = 0.24 + (b % 2) * 0.09;
    const w = 0.036;
    const offX = Math.cos(yaw * 2.1) * 0.07;
    const offZ = Math.sin(yaw * 2.1) * 0.07;

    // 5 vertices per curved tapered blade: bottom-L, bottom-R, mid-L, mid-R, tip
    const pts: Array<[number, number, number, number]> = [
      [-w, 0.0, 0.0, 0.0],
      [w, 0.0, 0.0, 0.0],
      [-w * 0.62, h * 0.52, lean * 0.42, 0.52],
      [w * 0.62, h * 0.52, lean * 0.42, 0.52],
      [0.0, h, lean, 1.0],
    ];

    for (const [lx, ly, lz, t] of pts) {
      const rx = lx * cosY - lz * sinY + offX;
      const rz = lx * sinY + lz * cosY + offZ;
      positions.push(rx, ly, rz);
      // Upward-tilted soft grass normal prevents harsh dark backfaces
      normals.push(-sinY * 0.35, 0.92, cosY * 0.35);
      // Baked vertical micro-AO (rich deep mossy root -> bright warm sunlit blade tip)
      const rootDark = 0.42 + t * 0.68;
      colors.push(rootDark * (0.88 + t * 0.22), rootDark * (0.96 + t * 0.14), rootDark * (0.76 + t * 0.1));
    }

    indices.push(
      vOffset + 0, vOffset + 1, vOffset + 2,
      vOffset + 1, vOffset + 3, vOffset + 2,
      vOffset + 2, vOffset + 3, vOffset + 4,
    );
    vOffset += 5;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

export function createCampusGrassField(): CampusGrassRig {
  const exclusions = buildGrassExclusionRects();
  const isExcluded = (x: number, z: number): boolean => {
    // Keep grass strictly off stepping stones near Taman Lempeng Batu
    if (Math.hypot(x - GARDEN_POND.x, z - GARDEN_POND.z) < GARDEN_POND.radius + 1.2) return true;
    if (Math.hypot(x - BERINGIN_SPEC.x, z - BERINGIN_SPEC.z) < BERINGIN_SPEC.benchRadius + 1.2) return true;
    for (let i = 0; i < exclusions.length; i++) {
      const r = exclusions[i];
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return true;
    }
    return false;
  };

  const geo = createGrassTuftGeometry();
  const material = new THREE.MeshStandardMaterial({
    color: 0x6f9d4c,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  material.customProgramCacheKey = () => 'instanced-campus-grass-v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = SHARED_REALISM_UNIFORMS.uTime;
    shader.uniforms.uWindStrength = SHARED_REALISM_UNIFORMS.uWindStrength;
    shader.uniforms.uSunDir = SHARED_REALISM_UNIFORMS.uSunDir;
    shader.uniforms.uSunColor = SHARED_REALISM_UNIFORMS.uSunColor;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWindStrength;
        varying float vGrassTip;
        varying vec3 vGrassWorldPos;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vGrassTip = clamp(position.y * 3.1, 0.0, 1.0);
        vec3 instOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        float windWave =
          sin(uTime * 1.9 + instOrigin.x * 0.24 + instOrigin.z * 0.19) * 0.7 +
          cos(uTime * 3.1 - instOrigin.x * 0.42 + instOrigin.z * 0.37) * 0.3;
        float bend = windWave * 0.11 * uWindStrength * vGrassTip * vGrassTip;
        transformed.x += bend;
        transformed.z += bend * 0.55;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vGrassWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying float vGrassTip;
        varying vec3 vGrassWorldPos;`,
      )
      .replace(
        '#include <dithering_fragment>',
        `{
          vec3 vDir = normalize(cameraPosition - vGrassWorldPos);
          float backLight = pow(clamp(dot(vDir, -normalize(uSunDir)), 0.0, 1.0), 3.0);
          gl_FragColor.rgb += uSunColor * vec3(0.24, 0.38, 0.09) * backLight * vGrassTip * 0.45;
        }
        #include <dithering_fragment>`,
      );
  };

  const maxTarget = 5200;
  const placements: Array<{ x: number; z: number; s: number; sy: number; rot: number; hue: number; lit: number }> = [];

  let seed = 133791;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Focus higher grass density in visible campus lawns (Taman Lempeng Batu, Eastern lawn, Central greens, South lawn)
  let attempts = 0;
  while (placements.length < maxTarget && attempts < maxTarget * 6) {
    attempts++;
    const x = (rand() * 2 - 1) * (WORLD_BOUND - 2.0);
    const z = (rand() * 2 - 1) * (WORLD_BOUND - 2.0);
    if (isExcluded(x, z)) continue;

    // Clump naturally using deterministic low-frequency probability
    const clump = 0.5 + 0.5 * Math.sin(x * 0.18 + Math.cos(z * 0.14) * 2.0) * Math.cos(z * 0.16);
    if (rand() > 0.34 + clump * 0.66) continue;

    placements.push({
      x,
      z,
      s: 0.72 + rand() * 0.85,
      sy: 0.72 + rand() * 0.95,
      rot: rand() * Math.PI * 2,
      hue: (rand() - 0.5) * 0.045,
      lit: 0.86 + rand() * 0.28,
    });
  }

  const maxCount = placements.length;
  const mesh = new THREE.InstancedMesh(geo, material, maxCount);
  mesh.name = 'CampusInstancedGrass';
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  mesh.userData.isCameraIgnored = true;
  mesh.userData.noGtao = true;

  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  for (let i = 0; i < maxCount; i++) {
    const p = placements[i];
    dummy.position.set(p.x, 0.005, p.z);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.set(p.s, p.sy, p.s);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);

    c.setRGB(
      Math.min(1.15, (0.94 + p.hue * 1.4) * p.lit),
      Math.min(1.15, (1.0 + p.hue * 0.6) * p.lit),
      Math.min(1.15, (0.86 - p.hue) * p.lit),
    );
    mesh.setColorAt(i, c);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  return {
    mesh,
    material,
    maxCount,
    setDensityRatio: (ratio: number) => {
      const clamped = Math.max(0, Math.min(1, ratio));
      mesh.count = Math.floor(maxCount * clamped);
      mesh.visible = mesh.count > 0;
    },
    setCleanlinessTint: (grassColor: THREE.Color) => {
      material.color.copy(grassColor).multiplyScalar(1.06);
    },
  };
}

// ============================================================================
// 4. Volumetric Sunbeams / Canopy Light Shafts (under Banyan, Pendopo, Palms & Pond)
// ============================================================================

export interface VolumetricSunbeamsRig {
  group: THREE.Group;
  material: THREE.ShaderMaterial;
  shafts: THREE.Mesh[];
  update: (sunDir: { x: number; y: number; z: number }, sunColorHex: number, mood: TimeOfDay, time: number) => void;
}

export function createVolumetricSunbeams(): VolumetricSunbeamsRig {
  const group = new THREE.Group();
  group.name = 'VolumetricSunbeams';
  group.userData.isCameraIgnored = true;
  group.userData.noGtao = true;

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(0xfff0cc) },
      uOpacity: { value: 0.085 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormalV = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      void main() {
        if (uOpacity <= 0.002) discard;
        vec3 viewDir = normalize(vViewPos);
        // Edge-softening Fresnel so volumetric beam has NO hard cone silhouette
        float facing = pow(abs(dot(normalize(vNormalV), viewDir)), 1.9);
        // Vertical attenuation: soft near top canopy, fades gently toward ground
        float vertFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
        // Organic streaming sunbeam striations drifting gently through foliage gaps
        float streakA = 0.6 + 0.4 * sin(vUv.x * 18.8495 + uTime * 0.25);
        float streakB = 0.65 + 0.35 * cos(vUv.x * 31.4159 - uTime * 0.18 + vUv.y * 2.0);
        float alpha = facing * vertFade * streakA * streakB * uOpacity;
        if (alpha <= 0.002) discard;
        gl_FragColor = vec4(uColor * alpha, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Anchors beneath iconic shaded Fasilkom landmarks (Banyan canopy, Pendopo edge, Taman Batu, Kolam Kura-Kura, Palm row)
  const anchors: Array<{ x: number; y: number; z: number; topR: number; botR: number; len: number }> = [
    { x: BERINGIN_SPEC.x - 1.2, y: 5.5, z: BERINGIN_SPEC.z + 1.0, topR: 1.4, botR: 4.4, len: 12.0 },
    { x: BERINGIN_SPEC.x + 2.4, y: 5.3, z: BERINGIN_SPEC.z - 1.5, topR: 1.1, botR: 3.6, len: 11.5 },
    { x: PENDOPO_SPEC.x - 2.6, y: 4.5, z: PENDOPO_SPEC.z + 1.2, topR: 1.2, botR: 3.4, len: 10.0 },
    { x: GARDEN_POND.x + 0.8, y: 4.8, z: GARDEN_POND.z - 0.5, topR: 1.2, botR: 3.6, len: 10.5 },
    { x: S(28.5), y: 5.0, z: S(29.8), topR: 1.1, botR: 3.4, len: 11.0 },
    { x: S(17.5), y: 5.2, z: S(-12.5), topR: 1.0, botR: 3.2, len: 11.0 },
  ];

  const shafts: THREE.Mesh[] = [];
  for (const a of anchors) {
    const geo = new THREE.CylinderGeometry(a.topR, a.botR, a.len, 16, 1, true);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(a.x, a.y, a.z);
    mesh.renderOrder = 3;
    mesh.userData.isCameraIgnored = true;
    mesh.userData.noGtao = true;
    group.add(mesh);
    shafts.push(mesh);
  }

  const _up = new THREE.Vector3(0, 1, 0);
  const _dir = new THREE.Vector3();
  const _quat = new THREE.Quaternion();

  return {
    group,
    material,
    shafts,
    update: (sunDir, sunColorHex, mood, time) => {
      material.uniforms.uTime.value = time;
      (material.uniforms.uColor.value as THREE.Color).setHex(sunColorHex);
      const strengthByMood: Record<TimeOfDay, number> = {
        morning: 0.145,
        noon: 0.085,
        afternoon: 0.165,
        golden: 0.215,
      };
      material.uniforms.uOpacity.value = strengthByMood[mood] ?? 0.08;

      _dir.set(sunDir.x, sunDir.y, sunDir.z).normalize();
      _quat.setFromUnitVectors(_up, _dir);
      for (const s of shafts) {
        s.quaternion.copy(_quat);
      }
    },
  };
}

// ============================================================================
// 5. Floating Sunlit Dust / Pollen Motes
// ============================================================================

export interface SunlitDustRig {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  update: (time: number, sunColorHex: number, visible: boolean) => void;
}

export function createSunlitDustMotes(count = 260): SunlitDustRig {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  let s = 918273;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    positions[i * 3 + 0] = (rand() * 2 - 1) * (WORLD_BOUND * 0.85);
    positions[i * 3 + 1] = 0.8 + rand() * 8.5;
    positions[i * 3 + 2] = (rand() * 2 - 1) * (WORLD_BOUND * 0.85);
    seeds[i] = rand() * 6.28318;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xfff4d4) },
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.42 + aSeed) * 1.15;
        p.y += cos(uTime * 0.55 + aSeed * 1.7) * 0.48;
        p.z += cos(uTime * 0.36 - aSeed * 1.3) * 1.15;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        float dist = length(mvPos.xyz);
        // Smooth distance fade so motes shimmer naturally in foreground/midground
        vAlpha = smoothstep(55.0, 14.0, dist) * smoothstep(1.2, 4.5, dist) * (0.45 + 0.55 * sin(uTime * 1.4 + aSeed * 3.0));
        gl_PointSize = clamp(24.0 / max(dist, 1.0), 1.5, 6.5);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float glow = exp(-d * d * 3.4) * vAlpha * 0.62;
        gl_FragColor = vec4(uColor * glow, glow);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, material);
  points.name = 'SunlitDustMotes';
  points.frustumCulled = false;
  points.userData.isCameraIgnored = true;
  points.userData.noGtao = true;

  return {
    points,
    material,
    update: (time, sunColorHex, visible) => {
      points.visible = visible;
      if (!visible) return;
      material.uniforms.uTime.value = time;
      (material.uniforms.uColor.value as THREE.Color).setHex(sunColorHex);
    },
  };
}

// ============================================================================
// 6. Post-Processing Pipeline: Artifact-Free CampusGTAOPass + Subtle Bloom +
//    Photographic ACES Color Grading + OutputPass
// ============================================================================

/**
 * Custom GTAOPass that skips transparent non-depthWrite helpers (contact shadow discs,
 * volumetric sunbeams, highlight rings, sky dome) during the GBuffer normal/depth override pass
 * so ambient occlusion ONLY grounds solid 3D architecture, curbs, furniture, and trees!
 */
class CampusGTAOPass extends GTAOPass {
  _overrideVisibility(): void {
    const cache = (this as unknown as { _visibilityCache: THREE.Object3D[] })._visibilityCache;
    this.scene.traverse((object) => {
      if (!object.visible) return;
      if (
        (object as THREE.Points).isPoints ||
        (object as THREE.Line).isLine ||
        object.userData?.noGtao === true ||
        object.name === 'NaturalSkyRig'
      ) {
        object.visible = false;
        cache.push(object);
        return;
      }
      if ((object as THREE.Mesh).isMesh) {
        const mat = (object as THREE.Mesh).material;
        if (!Array.isArray(mat) && mat && mat.transparent && mat.depthWrite === false) {
          object.visible = false;
          cache.push(object);
        }
      }
    });
  }
}

const CinematicGradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uContrast: { value: 1.06 },
    uSaturation: { value: 1.08 },
    uWarmth: { value: 0.02 },
    uVignette: { value: 0.14 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uWarmth;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      // Subtle photographic micro-contrast in linear HDR space around mid-grey (0.18)
      col = max(col, vec3(0.0));
      col = pow(col / 0.18, vec3(uContrast)) * 0.18;

      // Natural outdoor vibrance / saturation balance
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Gentle sunlit highlight warmth + cool crisp shadow depth
      float shadowMask = 1.0 - smoothstep(0.02, 0.25, luma);
      float highMask = smoothstep(0.35, 1.1, luma);
      col += vec3(-0.004, 0.0, 0.007) * shadowMask;
      col *= vec3(1.0 + uWarmth * highMask, 1.0 + uWarmth * 0.35 * highMask, 1.0 - uWarmth * 0.55 * highMask);

      // Soft natural camera lens vignette
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered);
      float vig = 1.0 - smoothstep(0.18, 0.78, r2) * uVignette;
      col *= vig;

      gl_FragColor = vec4(max(col, vec3(0.0)), tex.a);
    }
  `,
};

export class CampusPostProcessor {
  private composer: EffectComposer;
  private renderPass: RenderPass;
  private gtaoPass: CampusGTAOPass;
  private bloomPass: UnrealBloomPass;
  private gradePass: ShaderPass;
  private outputPass: OutputPass;
  private isSoftwareGl: boolean;
  private enabled = true;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    width: number,
    height: number,
    isSoftwareGl: boolean,
  ) {
    this.isSoftwareGl = isSoftwareGl;

    const rt = new THREE.WebGLRenderTarget(Math.max(width, 2), Math.max(height, 2), {
      type: THREE.HalfFloatType,
      samples: isSoftwareGl ? 0 : 4,
    });
    this.composer = new EffectComposer(renderer, rt);
    this.composer.setPixelRatio(renderer.getPixelRatio());
    this.composer.setSize(width, height);

    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);

    // Ground-Truth Ambient Occlusion (GTAO) tuned for realistic campus architecture crevices & grounding
    const aoW = isSoftwareGl ? Math.max(256, Math.floor(width * 0.55)) : width;
    const aoH = isSoftwareGl ? Math.max(144, Math.floor(height * 0.55)) : height;
    this.gtaoPass = new CampusGTAOPass(scene, camera, aoW, aoH);
    this.gtaoPass.output = GTAOPass.OUTPUT.Default;
    this.gtaoPass.blendIntensity = 0.72;
    this.gtaoPass.setSceneClipBox(
      new THREE.Box3(new THREE.Vector3(-145, -2, -145), new THREE.Vector3(145, 42, 145)),
    );
    this.gtaoPass.updateGtaoMaterial({
      radius: 1.15,
      distanceExponent: 1.5,
      thickness: 1.4,
      distanceFallOff: 0.85,
      scale: 1.05,
      samples: isSoftwareGl ? 8 : 14,
    });
    this.gtaoPass.updatePdMaterial({
      lumaPhi: 10,
      depthPhi: 2.2,
      normalPhi: 3.2,
      radius: 5,
      rings: 2,
      samples: isSoftwareGl ? 8 : 12,
    });
    this.composer.addPass(this.gtaoPass);

    // Subtle physical bloom ONLY on intense sun glints, lamp globes & sunlit speculars
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(width, 2), Math.max(height, 2)),
      0.16,
      0.55,
      1.04,
    );
    this.composer.addPass(this.bloomPass);

    // Photographic micro-contrast, outdoor vibrance & soft vignette
    this.gradePass = new ShaderPass(CinematicGradeShader);
    this.composer.addPass(this.gradePass);

    // Single ACESFilmic tone mapping + sRGB conversion
    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
  }

  public setQuality(quality: GraphicsQuality): void {
    if (quality === 'ultra') {
      this.enabled = true;
      this.gtaoPass.enabled = true;
      this.bloomPass.enabled = true;
      this.gradePass.enabled = true;
    } else if (quality === 'high') {
      this.enabled = true;
      this.gtaoPass.enabled = false;
      this.bloomPass.enabled = true;
      this.gradePass.enabled = true;
    } else {
      this.enabled = false;
      this.gtaoPass.enabled = false;
      this.bloomPass.enabled = false;
      this.gradePass.enabled = false;
    }
  }

  public syncMood(mood: TimeOfDay): void {
    const warmthMap: Record<TimeOfDay, number> = {
      morning: 0.025,
      noon: 0.008,
      afternoon: 0.048,
      golden: 0.075,
    };
    this.gradePass.uniforms.uWarmth.value = warmthMap[mood] ?? 0.02;
    this.bloomPass.strength = mood === 'golden' ? 0.21 : mood === 'afternoon' ? 0.18 : 0.15;
  }

  public setSize(width: number, height: number, pixelRatio: number): void {
    const w = Math.max(width, 2);
    const h = Math.max(height, 2);
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(w, h);
    const aoW = this.isSoftwareGl ? Math.max(256, Math.floor(w * 0.55)) : w;
    const aoH = this.isSoftwareGl ? Math.max(144, Math.floor(h * 0.55)) : h;
    this.gtaoPass.setSize(aoW, aoH);
    this.bloomPass.setSize(w, h);
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public render(): void {
    this.composer.render();
  }

  public dispose(): void {
    this.gtaoPass.dispose();
    this.bloomPass.dispose();
    this.outputPass.dispose();
    this.composer.dispose();
  }
}
