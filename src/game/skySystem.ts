import * as THREE from 'three';
import type { TimeOfDay } from './types';

export interface SkyLightingPreset {
  mood: TimeOfDay;
  /** Normalized world direction pointing FROM campus origin TOWARD the sun (+X East, -X West, +Y Up, +Z South) */
  sunDirection: { x: number; y: number; z: number };
  /** World distance used to position the DirectionalLight along sunDirection */
  sunLightDistance: number;
  sunLightColor: number;
  sunLightIntensity: number;
  hemiSkyColor: number;
  hemiGroundColor: number;
  hemiIntensity: number;
  backgroundColor: number;
  fogColor: number;
  fogNear: number;
  fogFar: number;
  zenithColor: number;
  midSkyColor: number;
  horizonColor: number;
  sunDiscColor: number;
  sunGlowColor: number;
  cloudLitColor: number;
  cloudShadowColor: number;
  /** Very subtle maximum additive strength of camera-facing god rays / lens glow (strictly <= 0.26, never blinding) */
  maxGodRayStrength: number;
}

function normalizedDir(x: number, y: number, z: number): { x: number; y: number; z: number } {
  const len = Math.hypot(x, y, z) || 1;
  return { x: x / len, y: y / len, z: z / len };
}

/**
 * Natural atmospheric presets synced to the story's chapter progression:
 * - Prolog & Bab 1 ('morning'): soft warm sun in the East (+X), airy pale-blue horizon
 * - Bab 2 ('noon'): high midday sun, neutral crisp light, gentle clear blue sky
 * - Bab 3 ('afternoon'): warm golden afternoon sun moving West (-X)
 * - Epilog ('golden'): low golden-hour sun in the West (-X), gentle warm horizon without crushing darks
 */
export const SKY_LIGHTING_PRESETS: Record<TimeOfDay, SkyLightingPreset> = {
  morning: {
    mood: 'morning',
    sunDirection: normalizedDir(56, 38, 24), // East (+X), ~33 deg elevation
    sunLightDistance: 136,
    sunLightColor: 0xfff4dc,
    sunLightIntensity: 1.42,
    hemiSkyColor: 0xc6e4f9,
    hemiGroundColor: 0x627850,
    hemiIntensity: 0.85,
    backgroundColor: 0xe4f2fa,
    fogColor: 0xe9f4fa,
    fogNear: 112,
    fogFar: 273,
    zenithColor: 0x5c9ed1,
    midSkyColor: 0x9acced,
    horizonColor: 0xedf6fb,
    sunDiscColor: 0xfffaf0,
    sunGlowColor: 0xffebca,
    cloudLitColor: 0xffffff,
    cloudShadowColor: 0xd9e6f1,
    maxGodRayStrength: 0.14,
  },
  noon: {
    mood: 'noon',
    sunDirection: normalizedDir(18, 66, 20), // High overhead (~68 deg elevation)
    sunLightDistance: 136,
    sunLightColor: 0xfffaf0,
    sunLightIntensity: 1.48,
    hemiSkyColor: 0xc0e4fa,
    hemiGroundColor: 0x688255,
    hemiIntensity: 0.88,
    backgroundColor: 0xe0f1fa,
    fogColor: 0xe6f4fa,
    fogNear: 119,
    fogFar: 284,
    zenithColor: 0x4b93cb,
    midSkyColor: 0x8ec9eb,
    horizonColor: 0xe8f5fb,
    sunDiscColor: 0xfffdf7,
    sunGlowColor: 0xfff3dc,
    cloudLitColor: 0xffffff,
    cloudShadowColor: 0xdbe8f2,
    maxGodRayStrength: 0.11,
  },
  afternoon: {
    mood: 'afternoon',
    sunDirection: normalizedDir(-54, 34, 22), // West (-X), ~30 deg elevation
    sunLightDistance: 136,
    sunLightColor: 0xffe3b2,
    sunLightIntensity: 1.38,
    hemiSkyColor: 0xcfdce9,
    hemiGroundColor: 0x70644c,
    hemiIntensity: 0.79,
    backgroundColor: 0xf0e1c9,
    fogColor: 0xf2e3cc,
    fogNear: 105,
    fogFar: 259,
    zenithColor: 0x5a8cb8,
    midSkyColor: 0xaec8df,
    horizonColor: 0xf4e4cb,
    sunDiscColor: 0xfff4d6,
    sunGlowColor: 0xffdba4,
    cloudLitColor: 0xfffaf0,
    cloudShadowColor: 0xd9ced0,
    maxGodRayStrength: 0.16,
  },
  golden: {
    mood: 'golden',
    sunDirection: normalizedDir(-64, 22, 24), // Low West (-X), ~18 deg elevation
    sunLightDistance: 136,
    sunLightColor: 0xffc98e,
    sunLightIntensity: 1.36,
    hemiSkyColor: 0xdec0a5,
    hemiGroundColor: 0x645443,
    hemiIntensity: 0.75,
    backgroundColor: 0xedd0a6,
    fogColor: 0xefd3aa,
    fogNear: 102,
    fogFar: 249,
    zenithColor: 0x54729d,
    midSkyColor: 0xc59f8f,
    horizonColor: 0xf3d4aa,
    sunDiscColor: 0xffebd0,
    sunGlowColor: 0xffc488,
    cloudLitColor: 0xffedd2,
    cloudShadowColor: 0xc9a89a,
    maxGodRayStrength: 0.18,
  },
};

export const SKY_CLOUD_DRIFT_SPEED = 0.0046; // Very slow, peaceful natural cloud drift (UV units/sec)
export const SKY_DOME_RADIUS = 295;
export const GOD_RAY_BILLBOARD_DISTANCE = 275;

export function getSkyLightingPreset(mood: TimeOfDay): SkyLightingPreset {
  return SKY_LIGHTING_PRESETS[mood] ?? SKY_LIGHTING_PRESETS.morning;
}

/**
 * Advances procedural cloud drift time calmly and respects prefers-reduced-motion.
 */
export function advanceSkyCloudTime(
  currentTime: number,
  dt: number,
  prefersReducedMotion: boolean,
): number {
  if (prefersReducedMotion) return currentTime;
  const clampedDt = Math.min(Math.max(dt, 0), 0.1);
  return currentTime + clampedDt;
}

/**
 * Computes the ultra-subtle god-ray / solar lens glow intensity [0..maxStrength].
 * Only activates gently when the camera actually looks toward the sun, and stays 0 when
 * looking away or in steep top-down view so the screen is never washed out.
 */
export function computeSunFacingGlowStrength(
  cameraForward: { x: number; y: number; z: number },
  sunDirection: { x: number; y: number; z: number },
  maxStrength: number,
): number {
  // Suppress lens glow when looking steeply downward (e.g. Top-Down Dev Cam)
  if (cameraForward.y < -0.52) return 0;

  const dot =
    cameraForward.x * sunDirection.x +
    cameraForward.y * sunDirection.y +
    cameraForward.z * sunDirection.z;

  // Smoothstep activation only when facing within ~53° of the sun (cos 53° ≈ 0.60)
  const t = THREE.MathUtils.clamp((dot - 0.6) / (0.97 - 0.6), 0, 1);
  const smooth = t * t * (3 - 2 * t);

  // Subtle horizon fade if camera pitches down
  const pitchFactor = THREE.MathUtils.clamp((cameraForward.y + 0.52) / 0.35, 0, 1);
  return smooth * pitchFactor * Math.min(maxStrength, 0.26);
}

const SKY_DOME_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_DOME_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenithColor;
  uniform vec3 uMidSkyColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunDiscColor;
  uniform vec3 uSunGlowColor;
  uniform vec3 uCloudLitColor;
  uniform vec3 uCloudShadowColor;
  uniform float uCloudTime;
  uniform float uCloudDriftSpeed;

  varying vec3 vWorldDir;

  // Lightweight deterministic 2D value noise for soft, natural drifting clouds
  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise2D(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  // Fast 3-octave rounded fBM keeps GPU & software-WebGL cost minimal while forming puffy natural clouds
  float fbmClouds(vec2 p) {
    float v = 0.0;
    float amp = 0.56;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      v += amp * noise2D(p);
      p = rot * p * 2.02 + vec2(11.4, 7.2);
      amp *= 0.46;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    vec3 sunDir = normalize(uSunDir);

    // 1. Ultra-smooth soft blue zenith fading seamlessly into a very pale blue horizon (no harsh bands)
    float h = clamp(dir.y, 0.0, 1.0);
    float lowMix = smoothstep(0.0, 0.62, pow(h, 0.54));
    float highMix = smoothstep(0.12, 1.0, pow(h, 1.08));
    vec3 sky = mix(uHorizonColor, uMidSkyColor, lowMix);
    sky = mix(sky, uZenithColor, highMix);

    // Delicate luminous horizon mist so sky meets world edges naturally
    float horizonMist = pow(1.0 - h, 5.5) * 0.24;
    sky = mix(sky, uHorizonColor, horizonMist);

    // Soft haze below horizon so there is never a harsh dark band at world edges
    if (dir.y < 0.0) {
      sky = mix(uHorizonColor, uHorizonColor * 0.94, clamp(-dir.y * 2.8, 0.0, 1.0));
    }

    // 2. Physically-inspired Rayleigh + Mie atmospheric solar scatter around the sun (warm, natural, never whiteout)
    float sunDot = max(dot(dir, sunDir), 0.0);
    float horizonBoost = pow(1.0 - h, 3.2);
    float wideScatter = pow(sunDot, 4.5) * (0.14 + horizonBoost * 0.14);
    float tightHalo = pow(sunDot, 36.0) * 0.24;
    sky += uSunGlowColor * (wideScatter + tightHalo) * smoothstep(-0.08, 0.14, dir.y);

    // 3. Soft luminous HDR Sun Disc aligned identically with the DirectionalLight
    float sunDisc = smoothstep(0.9986, 0.99955, sunDot);
    float sunCorona = smoothstep(0.992, 0.9991, sunDot) * 0.36;
    vec3 skyWithSun = mix(sky, uSunDiscColor * 1.35, clamp(sunDisc + sunCorona * 0.56, 0.0, 1.0));

    // 4. Two lightweight natural cloud layers drifting very slowly (open sky always breathes!)
    if (dir.y > 0.022) {
      float horizonFade = smoothstep(0.022, 0.24, dir.y);
      float zenithSoften = 1.0 - 0.14 * smoothstep(0.76, 1.0, dir.y);
      vec2 baseDrift = vec2(uCloudTime * uCloudDriftSpeed, uCloudTime * uCloudDriftSpeed * 0.34);

      // Layer A: High wispy translucent cirrus veil (depth & natural softness)
      vec2 highUv = dir.xz / (dir.y + 0.44);
      vec2 highDrift = baseDrift * 0.52;
      float highWisps = fbmClouds(vec2(highUv.x * 0.56, highUv.y * 0.92) + highDrift + vec2(3.1, -5.4));
      float highMask = smoothstep(0.56, 0.84, highWisps) * horizonFade * 0.26;
      vec3 highCloudColor = mix(uCloudShadowColor, uCloudLitColor, 0.84);
      skyWithSun = mix(skyWithSun, highCloudColor, highMask);

      // Layer B: Main soft rounded white cumulus clusters (volumetric lit tops, cool ambient undersides)
      vec2 lowUv = dir.xz / (dir.y + 0.27);
      vec2 warp = vec2(
        noise2D(lowUv * 0.55 + baseDrift * 0.65) - 0.5,
        noise2D(lowUv * 0.55 - baseDrift * 0.45 + vec2(6.3, 2.9)) - 0.5
      ) * 0.28;
      vec2 cumulusUv = lowUv * 0.66 + warp + baseDrift;
      float macroShape = fbmClouds(cumulusUv);
      float puffDetail = fbmClouds(lowUv * 1.48 + baseDrift * 1.12 + vec2(4.2, -2.7));
      float combined = macroShape * 0.72 + puffDetail * 0.28;

      // Soft rounded edges without harsh clipping or full-sky blanket
      float cumulusMask = smoothstep(0.54, 0.79, combined) * horizonFade * zenithSoften * 0.82;

      // Sun-side directional volumetric cloud self-shadowing + crisp silver lining
      vec2 sunStep = normalize(sunDir.xz + vec2(0.0001)) * 0.105;
      float litSample = fbmClouds(cumulusUv + sunStep);
      float sunFacingBoost = clamp((macroShape - litSample) * 1.45 + 0.54, 0.0, 1.0);
      float silverLining = pow(sunDot, 6.0) * 0.28 * (1.0 - cumulusMask * 0.42);
      float lightFactor = clamp(0.32 + 0.44 * puffDetail + 0.28 * sunFacingBoost + silverLining, 0.0, 1.0);
      vec3 cumulusColor = mix(uCloudShadowColor * 0.92, uCloudLitColor * 1.08, lightFactor);

      skyWithSun = mix(skyWithSun, cumulusColor, cumulusMask);
    }

    gl_FragColor = vec4(skyWithSun, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const GOD_RAY_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GOD_RAY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uGlowColor;
  uniform float uStrength;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    if (uStrength <= 0.001) discard;

    vec2 centered = (vUv - 0.5) * 2.0;
    float r = length(centered);
    if (r >= 1.0) discard;

    float angle = atan(centered.y, centered.x);

    // Whisper-thin natural solar glow & faint radial shafts (no artificial lens flare rings, zero glare)
    float rayA = pow(0.5 + 0.5 * cos(angle * 6.0 + uTime * 0.045), 5.0);
    float rayB = pow(0.5 + 0.5 * cos(angle * 9.0 - uTime * 0.03 + 1.1), 6.0);
    float rays = (rayA * 0.62 + rayB * 0.38) * smoothstep(1.0, 0.16, r) * smoothstep(0.05, 0.26, r);

    float coreHalo = exp(-r * 4.2) * 0.68;

    float alpha = clamp((coreHalo + rays * 0.44) * uStrength, 0.0, 0.19);
    gl_FragColor = vec4(uGlowColor, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb *= alpha;
    gl_FragColor.a = alpha;
  }
`;

export interface NaturalSkyRig {
  group: THREE.Group;
  skyDome: THREE.Mesh;
  skyMat: THREE.ShaderMaterial;
  godRaysMesh: THREE.Mesh;
  godRaysMat: THREE.ShaderMaterial;
  currentPreset: SkyLightingPreset;
  cloudTime: number;
  lastGlowStrength: number;
}

const _camForward = new THREE.Vector3();
const _sunDirVec = new THREE.Vector3();

/**
 * Creates the complete lightweight natural sky rig:
 * 1) Procedural gradient sky dome with soft drifting clouds + visible sun disc (1 draw call)
 * 2) Ultra-subtle camera-facing god-ray / solar lens glow billboard (1 draw call, depth-tested behind buildings)
 */
export function createNaturalSkyRig(initialMood: TimeOfDay = 'morning'): NaturalSkyRig {
  const preset = getSkyLightingPreset(initialMood);

  const group = new THREE.Group();
  group.name = 'NaturalSkyRig';
  group.userData.isCameraIgnored = true;
  group.userData.noGtao = true;

  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uZenithColor: { value: new THREE.Color(preset.zenithColor) },
      uMidSkyColor: { value: new THREE.Color(preset.midSkyColor) },
      uHorizonColor: { value: new THREE.Color(preset.horizonColor) },
      uSunDir: {
        value: new THREE.Vector3(
          preset.sunDirection.x,
          preset.sunDirection.y,
          preset.sunDirection.z,
        ),
      },
      uSunDiscColor: { value: new THREE.Color(preset.sunDiscColor) },
      uSunGlowColor: { value: new THREE.Color(preset.sunGlowColor) },
      uCloudLitColor: { value: new THREE.Color(preset.cloudLitColor) },
      uCloudShadowColor: { value: new THREE.Color(preset.cloudShadowColor) },
      uCloudTime: { value: 0 },
      uCloudDriftSpeed: { value: SKY_CLOUD_DRIFT_SPEED },
    },
    vertexShader: SKY_DOME_VERTEX_SHADER,
    fragmentShader: SKY_DOME_FRAGMENT_SHADER,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(SKY_DOME_RADIUS, 32, 20), skyMat);
  skyDome.renderOrder = -10;
  skyDome.frustumCulled = false;
  skyDome.userData.isCameraIgnored = true;
  skyDome.userData.noGtao = true;
  group.add(skyDome);

  const godRaysMat = new THREE.ShaderMaterial({
    uniforms: {
      uGlowColor: { value: new THREE.Color(preset.sunGlowColor) },
      uStrength: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: GOD_RAY_VERTEX_SHADER,
    fragmentShader: GOD_RAY_FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true, // Naturally occluded when buildings/trees stand between camera and sun!
    fog: false,
  });

  const godRaysMesh = new THREE.Mesh(new THREE.PlaneGeometry(94, 94), godRaysMat);
  godRaysMesh.renderOrder = 2;
  godRaysMesh.frustumCulled = false;
  godRaysMesh.userData.isCameraIgnored = true;
  godRaysMesh.userData.noGtao = true;
  godRaysMesh.position.set(
    preset.sunDirection.x * GOD_RAY_BILLBOARD_DISTANCE,
    preset.sunDirection.y * GOD_RAY_BILLBOARD_DISTANCE,
    preset.sunDirection.z * GOD_RAY_BILLBOARD_DISTANCE,
  );
  group.add(godRaysMesh);

  return {
    group,
    skyDome,
    skyMat,
    godRaysMesh,
    godRaysMat,
    currentPreset: preset,
    cloudTime: 0,
    lastGlowStrength: 0,
  };
}

/**
 * Applies a chapter TimeOfDay lighting preset uniformly across the sky dome, visible sun,
 * DirectionalLight + soft shadow camera, HemisphereLight, background, and horizon fog.
 */
export function applySkyLightingPreset(
  rig: NaturalSkyRig,
  mood: TimeOfDay,
  scene: THREE.Scene,
  sunLight: THREE.DirectionalLight,
  hemiLight: THREE.HemisphereLight,
): SkyLightingPreset {
  const preset = getSkyLightingPreset(mood);
  rig.currentPreset = preset;

  // Update sky shader uniforms
  const u = rig.skyMat.uniforms;
  (u.uZenithColor.value as THREE.Color).setHex(preset.zenithColor);
  (u.uMidSkyColor.value as THREE.Color).setHex(preset.midSkyColor);
  (u.uHorizonColor.value as THREE.Color).setHex(preset.horizonColor);
  (u.uSunDir.value as THREE.Vector3).set(
    preset.sunDirection.x,
    preset.sunDirection.y,
    preset.sunDirection.z,
  );
  (u.uSunDiscColor.value as THREE.Color).setHex(preset.sunDiscColor);
  (u.uSunGlowColor.value as THREE.Color).setHex(preset.sunGlowColor);
  (u.uCloudLitColor.value as THREE.Color).setHex(preset.cloudLitColor);
  (u.uCloudShadowColor.value as THREE.Color).setHex(preset.cloudShadowColor);

  (rig.godRaysMat.uniforms.uGlowColor.value as THREE.Color).setHex(preset.sunGlowColor);
  rig.godRaysMesh.position.set(
    preset.sunDirection.x * GOD_RAY_BILLBOARD_DISTANCE,
    preset.sunDirection.y * GOD_RAY_BILLBOARD_DISTANCE,
    preset.sunDirection.z * GOD_RAY_BILLBOARD_DISTANCE,
  );

  // Sync DirectionalLight along the EXACT same sunDirection vector as the visible sky sun
  sunLight.color.setHex(preset.sunLightColor);
  sunLight.intensity = preset.sunLightIntensity;
  sunLight.position.set(
    preset.sunDirection.x * preset.sunLightDistance,
    preset.sunDirection.y * preset.sunLightDistance,
    preset.sunDirection.z * preset.sunLightDistance,
  );
  sunLight.target.position.set(0, 0, 0);
  sunLight.target.updateMatrixWorld();
  if (sunLight.castShadow) {
    sunLight.shadow.camera.updateProjectionMatrix();
  }

  // Balanced sky/ground hemisphere fill keeps soft shadows legible and never overly dark
  hemiLight.color.setHex(preset.hemiSkyColor);
  hemiLight.groundColor.setHex(preset.hemiGroundColor);
  hemiLight.intensity = preset.hemiIntensity;

  // Match background & distance fog seamlessly to horizon color
  if (scene.background instanceof THREE.Color) {
    scene.background.setHex(preset.backgroundColor);
  } else {
    scene.background = new THREE.Color(preset.backgroundColor);
  }
  if (scene.fog instanceof THREE.Fog) {
    scene.fog.color.setHex(preset.fogColor);
    scene.fog.near = preset.fogNear;
    scene.fog.far = preset.fogFar;
  } else {
    scene.fog = new THREE.Fog(preset.fogColor, preset.fogNear, preset.fogFar);
  }

  return preset;
}

/**
 * Per-frame zero-allocation sky update:
 * - Anchors sky dome & sun billboard to the camera position so the sky stays infinite in every mode
 * - Drifts clouds very slowly (pausing cleanly under prefers-reduced-motion)
 * - Orients and modulates the ultra-subtle god rays strictly when the camera faces the sun
 */
export function updateNaturalSkyRig(
  rig: NaturalSkyRig,
  camera: THREE.Camera,
  dt: number,
  prefersReducedMotion: boolean,
): void {
  rig.cloudTime = advanceSkyCloudTime(rig.cloudTime, dt, prefersReducedMotion);
  rig.skyMat.uniforms.uCloudTime.value = rig.cloudTime;
  rig.godRaysMat.uniforms.uTime.value = rig.cloudTime;

  // Keep sky dome centered on camera so horizon & sun remain at infinite apparent distance even in Free Cam / Top-Down
  rig.group.position.copy(camera.position);

  // Align god-rays billboard perpendicular to camera view direction
  const preset = rig.currentPreset;
  _sunDirVec.set(preset.sunDirection.x, preset.sunDirection.y, preset.sunDirection.z);
  camera.getWorldDirection(_camForward);

  const glow = computeSunFacingGlowStrength(
    _camForward,
    _sunDirVec,
    preset.maxGodRayStrength,
  );
  rig.lastGlowStrength = glow;
  rig.godRaysMat.uniforms.uStrength.value = glow;
  rig.godRaysMesh.visible = glow > 0.002;
  if (rig.godRaysMesh.visible) {
    rig.godRaysMesh.quaternion.copy(camera.quaternion);
  }
}
