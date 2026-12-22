import * as THREE from 'three';
import type {
  ReturnVisualKind,
  TidyVisualKind,
  TimeOfDay,
  TrashItemSpec,
  WipeVisualKind,
} from './types';
import {
  createOrganicCanopyGeometry,
  createPbrStandardMaterial,
  createRealisticFoliageMaterial,
} from './pbrMaterials';

export interface CharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  bodyGroup: THREE.Group;
  heldIndicator: THREE.Mesh;
  propMesh?: THREE.Object3D;
}

export interface CatRig {
  group: THREE.Group;
  tail: THREE.Group;
  head: THREE.Group;
}

export interface BirdRig {
  group: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  orbitRadius: number;
  orbitSpeed: number;
  baseHeight: number;
  phase: number;
  centerX: number;
  centerZ: number;
}

export interface ButterflyRig {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  centerX: number;
  centerZ: number;
  radius: number;
  phase: number;
  speed: number;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(30, 36, 32, 0.42)');
  grad.addColorStop(0.65, 'rgba(30, 36, 32, 0.14)');
  grad.addColorStop(1, 'rgba(30, 36, 32, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyGradientTexture(mood: TimeOfDay = 'morning'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);

  if (mood === 'morning') {
    grad.addColorStop(0, '#5FA8D3');
    grad.addColorStop(0.45, '#9ED4EC');
    grad.addColorStop(0.75, '#E4F1EC');
    grad.addColorStop(1, '#F3EBD8');
  } else if (mood === 'noon') {
    grad.addColorStop(0, '#3D93CE');
    grad.addColorStop(0.48, '#7EC6EB');
    grad.addColorStop(0.78, '#D5EEF8');
    grad.addColorStop(1, '#EAF4E4');
  } else if (mood === 'afternoon') {
    grad.addColorStop(0, '#5A89B5');
    grad.addColorStop(0.45, '#B4C7D8');
    grad.addColorStop(0.75, '#F2D2A9');
    grad.addColorStop(1, '#F6DEBA');
  } else {
    grad.addColorStop(0, '#4E5D82');
    grad.addColorStop(0.36, '#B87A6B');
    grad.addColorStop(0.68, '#EC9F68');
    grad.addColorStop(1, '#F5C98E');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPavingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#E4DEC9';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#CFC6AE';
  ctx.lineWidth = 3;
  for (let y = 0; y <= 128; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }
  for (let row = 0; row < 4; row++) {
    const offset = row % 2 === 0 ? 0 : 16;
    for (let x = offset; x <= 128; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, row * 32);
      ctx.lineTo(x, (row + 1) * 32);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function fitPropSignFontSize(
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

export function createSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  textHex = '#FFFDF5',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 220;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 640, 220);

  // Crisp outer frame + inner high-contrast accent border
  ctx.strokeStyle = '#15191D';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 630, 210);
  ctx.strokeStyle = '#E8D27C';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 612, 192);

  const maxTextW = 552; // 44px safe margin on both sides
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = textHex;
  fitPropSignFontSize(ctx, title, maxTextW, '900', 60, 24);
  ctx.fillText(title, 320, 86, maxTextW);

  ctx.fillStyle = 'rgba(255,253,245,0.95)';
  fitPropSignFontSize(ctx, subtitle, maxTextW, '700', 32, 18);
  ctx.fillText(subtitle, 320, 154, maxTextW);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGeneralBinLabelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#23472C';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = '#F7F3E9';
  ctx.fillRect(28, 26, 200, 118);
  ctx.strokeStyle = '#1E2420';
  ctx.lineWidth = 5;
  ctx.strokeRect(28, 26, 200, 118);

  // Simple clean trash-can vector glyph (no emoji)
  ctx.strokeStyle = '#23472C';
  ctx.fillStyle = '#23472C';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Lid bar & handle
  ctx.beginPath();
  ctx.moveTo(86, 56);
  ctx.lineTo(170, 56);
  ctx.stroke();
  ctx.strokeRect(114, 42, 28, 14);
  // Tapered bin body
  ctx.beginPath();
  ctx.moveTo(96, 60);
  ctx.lineTo(104, 126);
  ctx.lineTo(152, 126);
  ctx.lineTo(160, 60);
  ctx.stroke();
  // Vertical ribs
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(118, 72);
  ctx.lineTo(120, 114);
  ctx.moveTo(138, 72);
  ctx.lineTo(136, 114);
  ctx.stroke();

  ctx.fillStyle = '#FFFDF5';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TONG', 128, 178);
  ctx.font = 'bold 32px sans-serif';
  ctx.fillText('SAMPAH', 128, 218);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWipeTexture(kind: WipeVisualKind): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  if (kind === 'whiteboard_chalk') {
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 192);
    // Dusty chalk wash & classroom scribbles
    ctx.fillStyle = 'rgba(247, 243, 233, 0.22)';
    ctx.fillRect(16, 14, 480, 164);
    ctx.strokeStyle = 'rgba(255, 253, 245, 0.92)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    // Formula/notes scribbles
    ctx.fillStyle = 'rgba(255, 253, 245, 0.94)';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('BAB 4: ETIKA & SOSIAL', 34, 56);
    ctx.font = '24px sans-serif';
    ctx.fillText('1. Tugas Kelompok -> Senin!', 42, 98);
    ctx.fillText('2. Presentasi jam 15.00', 42, 134);
    ctx.beginPath();
    ctx.moveTo(340, 44);
    ctx.lineTo(465, 44);
    ctx.lineTo(445, 138);
    ctx.lineTo(355, 128);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(40, 158);
    ctx.quadraticCurveTo(180, 148, 310, 162);
    ctx.stroke();
  } else {
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    const primary =
      kind === 'table_stain'
        ? 'rgba(164, 62, 32, 0.88)'
        : 'rgba(102, 74, 46, 0.86)';
    const secondary =
      kind === 'table_stain'
        ? 'rgba(196, 112, 34, 0.72)'
        : 'rgba(130, 98, 62, 0.68)';

    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.ellipse(120, 124, 72, 54, 0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.ellipse(168, 92, 34, 24, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(76, 160, 28, 20, 0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.arc(185, 156, 14, 0, Math.PI * 2);
    ctx.arc(72, 82, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStudentCharacter(options: {
  shirtHex: number;
  pantsHex: number;
  hairHex: number;
  skinHex?: number;
  backpackHex?: number;
  contactShadowTex: THREE.CanvasTexture;
  castShadow: boolean;
  prop?: 'tumbler' | 'broom' | 'apron' | 'cup';
  hasCap?: boolean;
}): CharacterRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const skinMat = new THREE.MeshStandardMaterial({
    color: options.skinHex ?? 0xefc097,
    roughness: 0.72,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: options.shirtHex,
    roughness: 0.78,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: options.pantsHex,
    roughness: 0.85,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x262928,
    roughness: 0.88,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: options.hairHex,
    roughness: 0.88,
  });

  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({
      map: options.contactShadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  group.add(shadowPlane);

  const makeLeg = (x: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(x, 0.56, 0);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.46, 0.2), pantsMat);
    upper.position.y = -0.23;
    upper.castShadow = options.castShadow;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.28), shoeMat);
    shoe.position.set(0, -0.5, 0.04);
    shoe.castShadow = options.castShadow;
    legGroup.add(upper, shoe);
    bodyGroup.add(legGroup);
    return legGroup;
  };
  const leftLeg = makeLeg(-0.14);
  const rightLeg = makeLeg(0.14);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.58, 0.3), shirtMat);
  torso.position.y = 0.88;
  torso.castShadow = options.castShadow;
  bodyGroup.add(torso);

  if (options.prop === 'apron') {
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.52, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xf7f3e9, roughness: 0.85 }),
    );
    apron.position.set(0, 0.78, 0.16);
    bodyGroup.add(apron);
  }

  if (options.backpackHex !== undefined) {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.44, 0.18),
      new THREE.MeshStandardMaterial({
        color: options.backpackHex,
        roughness: 0.78,
      }),
    );
    pack.position.set(0, 0.9, -0.23);
    pack.castShadow = options.castShadow;
    bodyGroup.add(pack);
  }

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), skinMat);
  head.position.y = 1.4;
  head.castShadow = options.castShadow;
  bodyGroup.add(head);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), hairMat);
  hair.position.set(0, 1.56, -0.02);
  hair.castShadow = options.castShadow;
  bodyGroup.add(hair);

  if (options.hasCap) {
    const capMat = new THREE.MeshStandardMaterial({ color: 0x2f5d3a, roughness: 0.75 });
    const capTop = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.1, 0.43), capMat);
    capTop.position.set(0, 1.62, 0);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.18), capMat);
    brim.position.set(0, 1.57, 0.24);
    bodyGroup.add(capTop, brim);
  }

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e2420 });
  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), eyeMat);
  leftEye.position.set(-0.08, 1.42, 0.195);
  const rightEye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), eyeMat);
  rightEye.position.set(0.08, 1.42, 0.195);
  bodyGroup.add(leftEye, rightEye);

  const makeArm = (x: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(x, 1.12, 0);
    const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.24, 0.16), shirtMat);
    sleeve.position.y = -0.12;
    sleeve.castShadow = options.castShadow;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.22, 0.13), skinMat);
    hand.position.y = -0.34;
    hand.castShadow = options.castShadow;
    armGroup.add(sleeve, hand);
    bodyGroup.add(armGroup);
    return armGroup;
  };
  const leftArm = makeArm(-0.34);
  const rightArm = makeArm(0.34);

  let propMesh: THREE.Object3D | undefined;
  if (options.prop === 'tumbler') {
    const tumbler = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 0.26, 8),
      new THREE.MeshStandardMaterial({ color: 0xd9e8e3, roughness: 0.35, metalness: 0.3 }),
    );
    tumbler.position.set(0, -0.42, 0.09);
    rightArm.add(tumbler);
    propMesh = tumbler;
  } else if (options.prop === 'broom') {
    const broom = new THREE.Group();
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 1.35, 6),
      new THREE.MeshStandardMaterial({ color: 0x8b623c, roughness: 0.85 }),
    );
    stick.position.y = -0.25;
    const bristles = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.3, 6),
      new THREE.MeshStandardMaterial({ color: 0xc29e52, roughness: 0.9 }),
    );
    bristles.position.y = -0.95;
    broom.add(stick, bristles);
    broom.position.set(0.06, -0.2, 0.16);
    broom.rotation.x = 0.2;
    rightArm.add(broom);
    propMesh = broom;
  } else if (options.prop === 'cup') {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.048, 0.17, 8),
      new THREE.MeshStandardMaterial({ color: 0xe6a817, roughness: 0.4 }),
    );
    cup.position.set(0, -0.44, 0.1);
    rightArm.add(cup);
    propMesh = cup;
  }

  const heldIndicator = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.24, 0.24),
    new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.5 }),
  );
  heldIndicator.position.set(0, 0.92, 0.36);
  heldIndicator.visible = false;
  bodyGroup.add(heldIndicator);

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    bodyGroup,
    heldIndicator,
    propMesh,
  };
}

export function createOrangeCat(contactShadowTex: THREE.CanvasTexture): CatRig {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.75),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xd97925, roughness: 0.85 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf7e4c4, roughness: 0.85 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e2420 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.44), orangeMat);
  body.position.set(0, 0.18, 0);
  const belly = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.32), creamMat);
  belly.position.set(0, 0.12, 0.02);
  group.add(body, belly);

  const head = new THREE.Group();
  head.position.set(0, 0.31, 0.24);
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.21, 0.22), orangeMat);
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), creamMat);
  muzzle.position.set(0, -0.04, 0.11);
  const earL = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.11, 3), orangeMat);
  earL.position.set(-0.08, 0.13, 0);
  const earR = earL.clone();
  earR.position.x = 0.08;
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.022, 0.02), eyeMat);
  eyeL.position.set(-0.06, 0.02, 0.115);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.06;
  head.add(skull, muzzle, earL, earR, eyeL, eyeR);
  group.add(head);

  const pawGeo = new THREE.BoxGeometry(0.075, 0.12, 0.075);
  [
    [-0.09, 0.15],
    [0.09, 0.15],
    [-0.09, -0.15],
    [0.09, -0.15],
  ].forEach(([px, pz]) => {
    const paw = new THREE.Mesh(pawGeo, creamMat);
    paw.position.set(px, 0.06, pz);
    group.add(paw);
  });

  const tail = new THREE.Group();
  tail.position.set(0, 0.24, -0.22);
  const tailSeg = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.28, 0.065), orangeMat);
  tailSeg.position.set(0, 0.12, -0.05);
  tailSeg.rotation.x = -0.35;
  tail.add(tailSeg);
  group.add(tail);

  return { group, tail, head };
}

export function createGeneralBin(castShadow: boolean): {
  group: THREE.Group;
  highlightRing: THREE.Mesh;
} {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x264c30,
    roughness: 0.48,
    metalness: 0.08,
  });
  const lidMat = new THREE.MeshStandardMaterial({
    color: 0x1e3c26,
    roughness: 0.55,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e2420,
    roughness: 0.65,
  });

  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x7c8387,
    roughness: 0.86,
  });

  // Grounded concrete base plinth embedded to Y=-0.02
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.1, 0.8), plinthMat);
  plinth.position.y = 0.03;
  plinth.receiveShadow = true;
  plinth.castShadow = castShadow;
  group.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.06, 0.72), bodyMat);
  body.position.y = 0.59;
  body.castShadow = castShadow;
  body.receiveShadow = true;
  group.add(body);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.8), lidMat);
  lid.position.y = 1.18;
  lid.castShadow = castShadow;
  group.add(lid);

  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.24), darkMat);
  slot.position.set(0, 1.24, 0);
  group.add(slot);

  const labelTex = createGeneralBinLabelTexture();
  const labelMat = new THREE.MeshBasicMaterial({
    map: labelTex,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const frontLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.7), labelMat);
  frontLabel.position.set(0, 0.62, 0.376);
  const backLabel = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.7), labelMat);
  backLabel.position.set(0, 0.62, -0.376);
  backLabel.rotation.y = Math.PI;
  group.add(frontLabel, backLabel);

  // Top sign mounted on solid backing board strictly above stem (stem ends at y=1.37, board spans y=1.37..1.75)
  const topSignTex = createSignTexture('TONG SAMPAH', 'Buang Sampah di Sini', '#23472C');
  const topSignMat = new THREE.MeshBasicMaterial({
    map: topSignTex,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const signBacking = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.38, 0.05), darkMat);
  signBacking.position.set(0, 1.56, 0);
  signBacking.userData.isSignBacking = true;
  const topSign = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.34), topSignMat);
  topSign.position.set(0, 1.56, 0.032);
  topSign.userData.isSignFace = true;
  topSign.userData.signLabel = 'TONG SAMPAH';
  const topSignBack = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.34), topSignMat);
  topSignBack.position.set(0, 1.56, -0.032);
  topSignBack.rotation.y = Math.PI;
  topSignBack.userData.isSignFace = true;
  topSignBack.userData.signLabel = 'TONG SAMPAH';
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.06), darkMat);
  stem.position.set(0, 1.29, 0);
  stem.userData.isSignStem = true;
  group.add(stem, signBacking, topSign, topSignBack);

  const highlightRing = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.82, 24),
    new THREE.MeshBasicMaterial({
      color: 0x2f5d3a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.32,
    }),
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.065;
  group.add(highlightRing);

  return { group, highlightRing };
}

export function createTrayRack(castShadow: boolean): {
  group: THREE.Group;
  highlightRing: THREE.Mesh;
} {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2a312d, roughness: 0.6 });
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0xc2935c, roughness: 0.78 });
  const trayMat = new THREE.MeshStandardMaterial({ color: 0x8c5327, roughness: 0.65 });

  // 4 vertical posts
  const postGeo = new THREE.BoxGeometry(0.08, 1.35, 0.08);
  [
    [-0.55, -0.32],
    [0.55, -0.32],
    [-0.55, 0.32],
    [0.55, 0.32],
  ].forEach(([px, pz]) => {
    const p = new THREE.Mesh(postGeo, frameMat);
    p.position.set(px, 0.675, pz);
    p.castShadow = castShadow;
    group.add(p);
  });

  // 3 shelves
  [0.35, 0.78, 1.2].forEach((sy) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.07, 0.7), shelfMat);
    shelf.position.y = sy;
    shelf.castShadow = castShadow;
    shelf.receiveShadow = true;
    group.add(shelf);
  });

  // Sample clean stacked trays on lower shelf
  for (let i = 0; i < 3; i++) {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.38), trayMat);
    tray.position.set(-0.18, 0.41 + i * 0.05, 0);
    group.add(tray);
  }

  // Mounted sign on solid backing board + 2 support struts cleanly anchored to top shelf (y=1.20 -> 1.38)
  const signTex = createSignTexture('RAK NAMPAN', 'Kembalikan Nampan', '#B4552D');
  const signMat = new THREE.MeshBasicMaterial({
    map: signTex,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const signBacking = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.05), frameMat);
  signBacking.position.set(0, 1.6, 0);
  signBacking.userData.isSignBacking = true;
  for (const sx of [-0.42, 0.42]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.05), frameMat);
    strut.position.set(sx, 1.29, 0);
    strut.userData.isSignStem = true;
    group.add(strut);
  }
  const signF = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.4), signMat);
  signF.position.set(0, 1.6, 0.032);
  signF.userData.isSignFace = true;
  signF.userData.signLabel = 'RAK NAMPAN';
  const signB = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.4), signMat);
  signB.position.set(0, 1.6, -0.032);
  signB.rotation.y = Math.PI;
  signB.userData.isSignFace = true;
  signB.userData.signLabel = 'RAK NAMPAN';
  group.add(signBacking, signF, signB);

  const highlightRing = new THREE.Mesh(
    new THREE.RingGeometry(0.75, 0.95, 24),
    new THREE.MeshBasicMaterial({
      color: 0xb4552d,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.28,
    }),
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.03;
  group.add(highlightRing);

  return { group, highlightRing };
}

export function createLostFoundBox(castShadow: boolean): {
  group: THREE.Group;
  highlightRing: THREE.Mesh;
} {
  const group = new THREE.Group();
  const standMat = new THREE.MeshStandardMaterial({ color: 0x3b4340, roughness: 0.7 });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.62 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x1e2420, roughness: 0.7 });

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.56), standMat);
  stand.position.y = 0.31;
  stand.castShadow = castShadow;
  group.add(stand);

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.48, 0.68), boxMat);
  box.position.y = 0.86;
  box.castShadow = castShadow;
  group.add(box);

  const rim = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.74), rimMat);
  rim.position.y = 1.12;
  group.add(rim);

  // Mounted sign on solid backing board strictly above stem (stem ends at y=1.34, board spans y=1.34..1.78)
  const signTex = createSignTexture('BARANG TERTINGGAL', 'Titipkan di Sini', '#8C5327');
  const signMat = new THREE.MeshBasicMaterial({
    map: signTex,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const signBacking = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.05), rimMat);
  signBacking.position.set(0, 1.56, 0);
  signBacking.userData.isSignBacking = true;
  const signF = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.4), signMat);
  signF.position.set(0, 1.56, 0.032);
  signF.userData.isSignFace = true;
  signF.userData.signLabel = 'BARANG TERTINGGAL';
  const signB = new THREE.Mesh(new THREE.PlaneGeometry(1.14, 0.4), signMat);
  signB.position.set(0, 1.56, -0.032);
  signB.rotation.y = Math.PI;
  signB.userData.isSignFace = true;
  signB.userData.signLabel = 'BARANG TERTINGGAL';
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.06), rimMat);
  stem.position.set(0, 1.24, 0);
  stem.userData.isSignStem = true;
  group.add(stem, signBacking, signF, signB);

  const highlightRing = new THREE.Mesh(
    new THREE.RingGeometry(0.66, 0.86, 24),
    new THREE.MeshBasicMaterial({
      color: 0xd99b26,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.28,
    }),
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.position.y = 0.03;
  group.add(highlightRing);

  return { group, highlightRing };
}

export function createWipeVisual(kind: WipeVisualKind): {
  group: THREE.Group;
  fadeMaterial: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
} {
  const group = new THREE.Group();
  const tex = createWipeTexture(kind);
  const fadeMaterial = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  if (kind === 'whiteboard_chalk') {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.48), fadeMaterial);
    plane.rotation.y = 0;
    group.add(plane);
  } else if (kind === 'table_stain') {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.75), fadeMaterial);
    plane.rotation.x = -Math.PI / 2;
    group.add(plane);
  } else {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.56), fadeMaterial);
    plane.rotation.x = -Math.PI / 2;
    plane.rotation.z = Math.PI * 0.25;
    group.add(plane);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.36, 0.5, 20),
    new THREE.MeshBasicMaterial({
      color: 0xb4552d,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = kind === 'whiteboard_chalk' ? -1.98 : 0.02;
  if (kind === 'whiteboard_chalk') {
    ring.position.z = 0.95;
  }
  group.add(ring);

  return { group, fadeMaterial, ring };
}

export function createTidyProp(
  kind: TidyVisualKind,
  castShadow: boolean,
): { group: THREE.Group; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x9c6b3f, roughness: 0.78 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3e24, roughness: 0.85 });

  if (kind === 'canteen_chair') {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.48), woodMat);
    seat.position.y = 0.46;
    seat.castShadow = castShadow;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.07), woodMat);
    back.position.set(0, 0.7, -0.21);
    back.castShadow = castShadow;
    const legGeo = new THREE.BoxGeometry(0.06, 0.46, 0.06);
    [
      [-0.2, -0.19],
      [0.2, -0.19],
      [-0.2, 0.19],
      [0.2, 0.19],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, darkWoodMat);
      leg.position.set(lx, 0.23, lz);
      group.add(leg);
    });
    group.add(seat, back);
  } else if (kind === 'flower_pot') {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.22, 0.44, 10),
      new THREE.MeshStandardMaterial({ color: 0xb4552d, roughness: 0.82 }),
    );
    pot.position.y = 0.22;
    pot.castShadow = castShadow;
    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.05, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b2c1e, roughness: 0.95 }),
    );
    soil.position.y = 0.42;
    const plant = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({ color: 0x2f7d44, roughness: 0.8 }),
    );
    plant.position.y = 0.65;
    plant.castShadow = castShadow;
    const bloom = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshStandardMaterial({ color: 0xe6a817, roughness: 0.6 }),
    );
    bloom.position.set(0.1, 0.9, 0.05);
    group.add(pot, soil, plant, bloom);
  } else if (kind === 'teacher_markers') {
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.04, 0.56),
      new THREE.MeshStandardMaterial({ color: 0xe8e0ce, roughness: 0.7 }),
    );
    tray.position.y = 0.02;
    const eraser = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.07, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x2f5d3a, roughness: 0.75 }),
    );
    eraser.position.set(-0.04, 0.07, -0.1);
    const m1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.22, 7),
      new THREE.MeshStandardMaterial({ color: 0x1e2420, roughness: 0.4 }),
    );
    m1.rotation.x = Math.PI / 2;
    m1.position.set(0.08, 0.06, 0.08);
    const m2 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.22, 7),
      new THREE.MeshStandardMaterial({ color: 0xb4552d, roughness: 0.4 }),
    );
    m2.rotation.x = Math.PI / 2;
    m2.rotation.z = 0.25;
    m2.position.set(0.04, 0.06, 0.14);
    group.add(tray, eraser, m1, m2);
  }

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.52, 20),
    new THREE.MeshBasicMaterial({
      color: 0xd99b26,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  group.add(ring);

  return { group, ring };
}

export function createReturnItemMesh(kind: ReturnVisualKind): {
  group: THREE.Group;
  visualGroup: THREE.Group;
  ring: THREE.Mesh;
} {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.3, 0.44, 20),
    new THREE.MeshBasicMaterial({
      color: 0xd99b26,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  group.add(ring);

  if (kind === 'tray') {
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.05, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x8c5327, roughness: 0.6 }),
    );
    tray.position.y = 0.05;
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.12, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0xf7f3e9, roughness: 0.4 }),
    );
    plate.position.set(-0.08, 0.09, 0);
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.045, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0xd9e8e3, roughness: 0.25 }),
    );
    glass.position.set(0.14, 0.14, -0.04);
    visualGroup.add(tray, plate, glass);
  } else if (kind === 'tumbler') {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.075, 0.34, 12),
      new THREE.MeshStandardMaterial({ color: 0x2b6270, roughness: 0.3, metalness: 0.25 }),
    );
    body.position.y = 0.19;
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.088, 0.088, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e2420, roughness: 0.5 }),
    );
    lid.position.y = 0.38;
    visualGroup.add(body, lid);
  } else if (kind === 'book') {
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.08, 0.42),
      new THREE.MeshStandardMaterial({ color: 0x2b6270, roughness: 0.7 }),
    );
    cover.position.y = 0.07;
    const pages = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.06, 0.38),
      new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.85 }),
    );
    pages.position.set(0.02, 0.07, 0);
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.02, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xb4552d, roughness: 0.6 }),
    );
    ribbon.position.set(0.04, 0.06, 0.24);
    visualGroup.add(cover, pages, ribbon);
  } else if (kind === 'hat') {
    const capMat = new THREE.MeshStandardMaterial({ color: 0x2b6270, roughness: 0.72 });
    const brimMat = new THREE.MeshStandardMaterial({ color: 0x1e2420, roughness: 0.65 });
    const badgeMat = new THREE.MeshStandardMaterial({ color: 0xe8d27c, roughness: 0.45 });
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      capMat,
    );
    crown.position.y = 0.06;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.195, 0.06, 12), capMat);
    band.position.y = 0.07;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.18), brimMat);
    brim.position.set(0, 0.055, 0.18);
    brim.rotation.x = 0.12;
    const button = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), badgeMat);
    button.position.y = 0.25;
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.02), badgeMat);
    patch.position.set(0, 0.13, 0.18);
    visualGroup.add(crown, band, brim, button, patch);
  } else {
    const brick = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.09, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x2a2f2d, roughness: 0.55 }),
    );
    brick.position.y = 0.07;
    const cord = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.018, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0x1e2420, roughness: 0.65 }),
    );
    cord.rotation.x = Math.PI / 2;
    cord.position.set(0.12, 0.05, 0.06);
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.03, 0.03),
      new THREE.MeshBasicMaterial({ color: 0x73c46b }),
    );
    led.position.set(-0.07, 0.12, 0);
    visualGroup.add(brick, cord, led);
  }

  return { group, visualGroup, ring };
}

export function createTrashMesh(item: TrashItemSpec): {
  group: THREE.Group;
  visualGroup: THREE.Group;
  ring: THREE.Mesh;
} {
  const group = new THREE.Group();
  const visualGroup = new THREE.Group();
  group.add(visualGroup);

  const ringColor = item.isOthersTrash ? 0xb4552d : 0x2f5d3a;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.4, 18),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  group.add(ring);

  switch (item.kind) {
    case 'food_box': {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.14, 0.3),
        new THREE.MeshStandardMaterial({ color: 0xf0e4c8, roughness: 0.8 }),
      );
      box.position.y = 0.08;
      const food = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 7, 5),
        new THREE.MeshStandardMaterial({ color: 0xc26a32, roughness: 0.85 }),
      );
      food.scale.set(1.2, 0.55, 1);
      food.position.set(0.03, 0.15, 0);
      visualGroup.add(box, food);
      break;
    }
    case 'leaf_pile': {
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x7a5c32, roughness: 0.9 });
      for (let i = 0; i < 4; i++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.05, 5), leafMat);
        leaf.position.set(Math.cos(i * 1.6) * 0.12, 0.05 + i * 0.02, Math.sin(i * 1.6) * 0.12);
        leaf.rotation.z = (i - 1.5) * 0.35;
        visualGroup.add(leaf);
      }
      break;
    }
    case 'food_tissue': {
      const blob = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.15, 0),
        new THREE.MeshStandardMaterial({ color: 0xe3d2b0, roughness: 0.9 }),
      );
      blob.scale.set(1.3, 0.65, 1.1);
      blob.position.y = 0.1;
      visualGroup.add(blob);
      break;
    }
    case 'plastic_cup': {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.075, 0.25, 10),
        new THREE.MeshStandardMaterial({ color: 0xead18e, roughness: 0.35 }),
      );
      cup.position.y = 0.13;
      const straw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.32, 6),
        new THREE.MeshStandardMaterial({ color: 0xb83a32, roughness: 0.4 }),
      );
      straw.position.set(0.03, 0.22, 0);
      straw.rotation.z = -0.25;
      visualGroup.add(cup, straw);
      break;
    }
    case 'plastic_bottle': {
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.3, 10),
        new THREE.MeshStandardMaterial({ color: 0x62a8bd, roughness: 0.25 }),
      );
      body.position.y = 0.16;
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.06, 8),
        new THREE.MeshStandardMaterial({ color: 0x2b6270, roughness: 0.4 }),
      );
      cap.position.y = 0.34;
      visualGroup.add(body, cap);
      break;
    }
    case 'plastic_wrapper': {
      const wrap = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.07, 0.22),
        new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.45 }),
      );
      wrap.position.y = 0.07;
      wrap.rotation.y = 0.4;
      visualGroup.add(wrap);
      break;
    }
    case 'soda_can': {
      const can = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.22, 10),
        new THREE.MeshStandardMaterial({ color: 0xc2493e, roughness: 0.3, metalness: 0.35 }),
      );
      can.rotation.z = Math.PI / 2;
      can.position.y = 0.09;
      visualGroup.add(can);
      break;
    }
    case 'dirty_tissue': {
      const t1 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.95 }),
      );
      t1.scale.set(1.2, 0.65, 1.0);
      t1.position.y = 0.09;
      visualGroup.add(t1);
      break;
    }
    case 'cigarette_butt': {
      const filter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.14, 7),
        new THREE.MeshStandardMaterial({ color: 0xd98a3c, roughness: 0.85 }),
      );
      filter.rotation.z = Math.PI / 2;
      filter.position.set(-0.07, 0.06, 0);
      const paper = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 0.14, 7),
        new THREE.MeshStandardMaterial({ color: 0xe6e3dc, roughness: 0.9 }),
      );
      paper.rotation.z = Math.PI / 2;
      paper.position.set(0.07, 0.06, 0);
      visualGroup.add(filter, paper);
      break;
    }
    case 'used_mask': {
      const mask = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.04, 0.2),
        new THREE.MeshStandardMaterial({ color: 0x89b8cc, roughness: 0.8 }),
      );
      mask.position.y = 0.06;
      mask.rotation.y = -0.35;
      visualGroup.add(mask);
      break;
    }
    default: {
      const bag = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.17, 0),
        new THREE.MeshStandardMaterial({ color: 0x5c5b55, roughness: 0.85 }),
      );
      bag.position.y = 0.15;
      visualGroup.add(bag);
      break;
    }
  }

  return { group, visualGroup, ring };
}

export function createCanteenTable(
  umbrellaHex: number,
  castShadow: boolean,
  tableLabel?: string,
): THREE.Group {
  const group = new THREE.Group();
  const woodMat = createPbrStandardMaterial({
    kind: 'warmWood',
    color: 0xf4e3cc,
    repeatX: 1.8,
    repeatY: 1.2,
    normalScale: 1.15,
    roughness: 0.92,
  });
  const darkWoodMat = createPbrStandardMaterial({
    kind: 'darkWood',
    color: 0xdcc7ae,
    repeatX: 1.2,
    repeatY: 1.2,
    normalScale: 1.1,
    roughness: 0.95,
  });

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.12, 1.35), woodMat);
  top.position.y = 0.78;
  top.castShadow = castShadow;
  top.receiveShadow = true;
  group.add(top);

  const legGeo = new THREE.BoxGeometry(0.12, 0.76, 0.12);
  [
    [-0.85, -0.5],
    [0.85, -0.5],
    [-0.85, 0.5],
    [0.85, 0.5],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, darkWoodMat);
    leg.position.set(lx, 0.38, lz);
    leg.castShadow = castShadow;
    group.add(leg);
  });

  const benchGeo = new THREE.BoxGeometry(1.9, 0.1, 0.36);
  [-0.95, 0.95].forEach((bz) => {
    const bench = new THREE.Mesh(benchGeo, woodMat);
    bench.position.set(0, 0.44, bz);
    bench.castShadow = castShadow;
    bench.receiveShadow = true;
    group.add(bench);
  });

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.055, 2.55, 12),
    new THREE.MeshStandardMaterial({ color: 0xd6d3c8, roughness: 0.34, metalness: 0.65 }),
  );
  pole.position.y = 1.28;
  pole.castShadow = castShadow;
  group.add(pole);

  const canopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.68, 0.65, 16),
    createPbrStandardMaterial({
      kind: 'stuccoWhite',
      color: umbrellaHex,
      repeatX: 3,
      repeatY: 2,
      normalScale: 0.45,
      roughness: 0.88,
      side: THREE.DoubleSide,
    }),
  );
  canopy.position.y = 2.56;
  canopy.castShadow = castShadow;
  canopy.receiveShadow = true;
  canopy.userData.isCameraRoof = true;
  group.add(canopy);

  if (tableLabel) {
    const numTex = createSignTexture(tableLabel, 'Kantin Ten', '#B4552D');
    const standGroup = new THREE.Group();
    standGroup.position.set(0.65, 0.96, 0.35);
    standGroup.rotation.y = 0.25;
    const standBacking = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.24, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x1e2420, roughness: 0.55 }),
    );
    const faceMat = new THREE.MeshStandardMaterial({
      map: numTex,
      roughness: 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const faceF = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.21), faceMat);
    faceF.position.z = 0.032;
    faceF.userData.isSignFace = true;
    faceF.userData.signLabel = tableLabel;
    const faceB = new THREE.Mesh(new THREE.PlaneGeometry(0.39, 0.21), faceMat);
    faceB.position.z = -0.032;
    faceB.rotation.y = Math.PI;
    faceB.userData.isSignFace = true;
    faceB.userData.signLabel = tableLabel;
    standGroup.add(standBacking, faceF, faceB);
    group.add(standGroup);
  }

  return group;
}

export function createCanteenStall(castShadow: boolean): THREE.Group {
  const group = new THREE.Group();
  const wallMat = createPbrStandardMaterial({ kind: 'stuccoCream', repeatX: 3, repeatY: 1.5, weatheringHeight: 0.9 });
  const counterMat = createPbrStandardMaterial({ kind: 'warmWood', repeatX: 3, repeatY: 1 });
  const awningA = new THREE.MeshStandardMaterial({ color: 0xb4552d, roughness: 0.78 });
  const awningB = new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.78 });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(11, 3.6, 0.4), wallMat);
  backWall.position.set(0, 1.8, 1.3);
  backWall.castShadow = castShadow;
  backWall.receiveShadow = true;
  group.add(backWall);

  const counter = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.05, 1.1), counterMat);
  counter.position.set(0, 0.52, -0.6);
  counter.castShadow = castShadow;
  counter.receiveShadow = true;
  group.add(counter);

  const pillarGeo = new THREE.BoxGeometry(0.24, 3.4, 0.24);
  [-5.1, 0, 5.1].forEach((px) => {
    const p = new THREE.Mesh(pillarGeo, counterMat);
    p.position.set(px, 1.7, -1.0);
    p.castShadow = castShadow;
    group.add(p);
  });

  for (let i = 0; i < 8; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.14, 3.4),
      i % 2 === 0 ? awningA : awningB,
    );
    stripe.position.set(-4.9 + i * 1.4, 3.45, 0.1);
    stripe.rotation.x = 0.18;
    stripe.castShadow = castShadow;
    group.add(stripe);
  }

  const signTex = createSignTexture('KANTIN BU TINI', 'Geprek · Es Teh · Gorengan', '#2F5D3A');
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 1.15, 0.15),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }),
  );
  signMesh.position.set(0, 4.18, -0.9);
  group.add(signMesh);

  return group;
}

export function createGardenBench(castShadow: boolean): THREE.Group {
  const group = new THREE.Group();
  const woodMat = createPbrStandardMaterial({
    kind: 'warmWood',
    color: 0xeedac0,
    repeatX: 2.2,
    repeatY: 1,
    normalScale: 1.25,
    roughness: 0.9,
  });
  const ironMat = createPbrStandardMaterial({
    kind: 'charcoalConcrete',
    color: 0x3b4440,
    repeatX: 1,
    repeatY: 1,
    normalScale: 0.7,
    roughness: 0.48,
    metalness: 0.55,
  });

  for (let s = -1; s <= 1; s++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.065, 0.18), woodMat);
    slat.position.set(0, 0.5, s * 0.21);
    slat.castShadow = castShadow;
    slat.receiveShadow = true;
    group.add(slat);
  }

  for (let b = 0; b < 2; b++) {
    const backSlat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.19, 0.06), woodMat);
    backSlat.position.set(0, 0.76 + b * 0.23, -0.27 - b * 0.035);
    backSlat.rotation.x = -0.15;
    backSlat.castShadow = castShadow;
    backSlat.receiveShadow = true;
    group.add(backSlat);
  }

  [-0.95, 0.95].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.5, 0.58), ironMat);
    leg.position.set(lx, 0.25, 0);
    leg.castShadow = castShadow;
    leg.receiveShadow = true;
    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.52), ironMat);
    armrest.position.set(lx, 0.7, -0.02);
    const backBrace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.08), ironMat);
    backBrace.position.set(lx, 0.78, -0.29);
    backBrace.rotation.x = -0.15;
    group.add(leg, armrest, backBrace);
  });
  return group;
}

export function createPond(radius: number): THREE.Group {
  const group = new THREE.Group();
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.42, radius + 0.52, 0.34, 22),
    new THREE.MeshStandardMaterial({ color: 0xbcb5a4, roughness: 0.9 }),
  );
  rim.position.y = 0.16;
  rim.receiveShadow = true;
  group.add(rim);

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.22, 22),
    new THREE.MeshStandardMaterial({ color: 0x3b8ea5, roughness: 0.22, metalness: 0.15 }),
  );
  water.position.y = 0.25;
  group.add(water);

  const padMat = new THREE.MeshStandardMaterial({ color: 0x2f7d44, roughness: 0.7 });
  [
    [-1.1, 0.9, 0.45],
    [1.3, -0.7, 0.38],
    [0.2, 1.4, 0.32],
    [-1.5, -1.2, 0.4],
  ].forEach(([px, pz, pr]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr, 0.04, 10), padMat);
    pad.position.set(px, 0.37, pz);
    group.add(pad);
  });
  return group;
}

export function createClassroomBuilding(
  bounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    floorY: number;
    wallHeight: number;
  },
  desks: Array<{ id: string; x: number; z: number }>,
  teacherDesk: { x: number; z: number },
  castShadow: boolean,
): { group: THREE.Group; deskGroups: Map<string, THREE.Group> } {
  const group = new THREE.Group();
  const deskGroups = new Map<string, THREE.Group>();
  const w = bounds.maxX - bounds.minX;
  const d = bounds.maxZ - bounds.minZ;
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.16, d),
    new THREE.MeshStandardMaterial({ color: 0xeee8d8, roughness: 0.85 }),
  );
  floor.position.set(cx, bounds.floorY, cz);
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf7f3e9, roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x2f5d3a, roughness: 0.7 });
  const h = bounds.wallHeight;

  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, h, d), wallMat);
  eastWall.position.set(bounds.maxX, h / 2, cz);
  eastWall.castShadow = castShadow;
  eastWall.receiveShadow = true;
  group.add(eastWall);

  const northWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), wallMat);
  northWall.position.set(cx, h / 2, bounds.minZ);
  northWall.castShadow = castShadow;
  northWall.receiveShadow = true;
  group.add(northWall);

  const southWall = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), wallMat);
  southWall.position.set(cx, h / 2, bounds.maxZ);
  southWall.castShadow = castShadow;
  southWall.receiveShadow = true;
  group.add(southWall);

  [bounds.minZ + 0.3, bounds.maxZ - 0.3].forEach((pz) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, h, 0.45), trimMat);
    col.position.set(bounds.minX, h / 2, pz);
    col.castShadow = castShadow;
    group.add(col);
  });

  const signTex = createSignTexture('RUANG KELAS B', 'Gedung Kuliah', '#2F5D3A');
  const classSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.62, 2.6),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }),
  );
  classSign.position.set(bounds.maxX - 0.24, 3.82, cz);
  group.add(classSign);

  const boardTex = createSignTexture('PAPAN TULIS', 'Ruang Kelas B', '#1F4D36');
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 1.65, 5.2),
    new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.55 }),
  );
  board.position.set(bounds.maxX - 0.25, 2.15, cz);
  group.add(board);

  const deskWood = new THREE.MeshStandardMaterial({ color: 0xc2935c, roughness: 0.78 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x3a4347, roughness: 0.65 });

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

  const tDesk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.82, 2.2), deskWood);
  tDesk.position.set(teacherDesk.x, bounds.floorY + 0.41, teacherDesk.z);
  tDesk.castShadow = castShadow;
  group.add(tDesk);

  return { group, deskGroups };
}

export function createCentralMonument(castShadow: boolean): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d0, roughness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x2f5d3a, roughness: 0.65 });

  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 2.05, 0.45, 8), stoneMat);
  base1.position.y = 0.22;
  base1.receiveShadow = true;
  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.4, 8), stoneMat);
  base2.position.y = 0.62;
  const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 3.3, 0.82), stoneMat);
  pillar.position.y = 2.45;
  pillar.castShadow = castShadow;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.0, 4), accentMat);
  crown.position.y = 4.58;
  crown.rotation.y = Math.PI / 4;
  crown.castShadow = castShadow;

  const plaqueTex = createSignTexture('KAMPUS KITA', 'Tinggalkan yang Baik', '#2F5D3A');
  const plaqueMat = new THREE.MeshBasicMaterial({ map: plaqueTex });
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rot) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.44), plaqueMat);
    p.position.set(Math.sin(rot) * 0.42, 2.75, Math.cos(rot) * 0.42);
    p.rotation.y = rot;
    group.add(p);
  });

  group.add(base1, base2, pillar, crown);
  return group;
}

let treeSeedCounter = 0;

export function createTree(
  variant: 'pine' | 'round',
  scale: number,
  contactShadowTex: THREE.CanvasTexture,
  castShadow: boolean,
): THREE.Group {
  const seed = ++treeSeedCounter * 19 + (variant === 'pine' ? 7 : 3);
  const group = new THREE.Group();

  const barkMat = createPbrStandardMaterial({
    kind: 'barkBanyan',
    color: 0xd8c6b2,
    repeatX: 2,
    repeatY: 3,
    normalScale: 1.85,
    roughness: 0.96,
  });

  // Organic fluted trunk with flared root collar (embedded slightly into ground)
  const trunkH = variant === 'pine' ? 2.55 : 2.35;
  const trunkGeo = new THREE.CylinderGeometry(0.19, 0.38, trunkH, 10, 4);
  const tPos = trunkGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const y = tPos.getY(i);
    const z = tPos.getZ(i);
    const hNorm = (y + trunkH / 2) / trunkH;
    const angle = Math.atan2(z, x);
    const flare = hNorm < 0.25 ? 1.0 + (0.25 - hNorm) * 1.15 * (0.6 + 0.4 * Math.sin(angle * 4 + seed)) : 1.0;
    const bendX = Math.sin(hNorm * 1.8 + seed) * 0.08 * hNorm;
    const bendZ = Math.cos(hNorm * 1.5 - seed) * 0.06 * hNorm;
    tPos.setXYZ(i, x * flare + bendX, y, z * flare + bendZ);
  }
  trunkGeo.computeVertexNormals();
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.position.y = trunkH / 2 - 0.04;
  trunk.castShadow = castShadow;
  trunk.receiveShadow = true;
  group.add(trunk);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 3.8),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  shadow.userData.noGtao = true;
  group.add(shadow);

  if (variant === 'pine') {
    const foliageDark = createRealisticFoliageMaterial(0x285f36, 4, {
      swayAmp: 0.055,
      swayFreq: 1.5,
      sssStrength: 0.34,
      repeat: 2.4,
    });
    const foliageLight = createRealisticFoliageMaterial(0x3a7a46, 4, {
      swayAmp: 0.068,
      swayFreq: 1.65,
      sssStrength: 0.4,
      repeat: 2.2,
    });

    const tiers: Array<[number, number, number, number]> = [
      [1.72, 1.35, 2.2, 0.14],
      [1.45, 1.25, 3.05, 0.15],
      [1.16, 1.15, 3.85, 0.16],
      [0.86, 1.0, 4.55, 0.16],
      [0.52, 0.85, 5.15, 0.14],
    ];
    tiers.forEach(([r, h, y, roughAmp], idx) => {
      const geo = new THREE.ConeGeometry(r, h, 14, 3);
      const pos = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const py = pos.getY(i);
        const pz = pos.getZ(i);
        const ang = Math.atan2(pz, px);
        const rad = Math.hypot(px, pz);
        if (rad > 0.05) {
          const boughWave = 1.0 + Math.sin(ang * 5.0 + idx * 1.4 + seed) * roughAmp + Math.cos(ang * 8.0 - seed) * (roughAmp * 0.45);
          const droop = py < 0 ? -0.1 * Math.abs(Math.sin(ang * 5.0 + idx)) : 0;
          pos.setXYZ(i, px * boughWave, py + droop, pz * boughWave);
        }
      }
      geo.computeVertexNormals();
      const tierMesh = new THREE.Mesh(geo, idx % 2 === 0 ? foliageDark : foliageLight);
      tierMesh.position.set(Math.sin(seed + idx) * 0.05, y, Math.cos(seed + idx) * 0.05);
      tierMesh.rotation.y = idx * 0.72 + (seed % 5) * 0.3;
      tierMesh.castShadow = castShadow;
      tierMesh.receiveShadow = true;
      group.add(tierMesh);
    });
  } else {
    for (let b = 0; b < 3; b++) {
      const ba = (b / 3) * Math.PI * 2 + (seed % 7) * 0.45;
      const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 1.35, 7), barkMat);
      branch.position.set(Math.cos(ba) * 0.34, 2.3, Math.sin(ba) * 0.34);
      branch.rotation.z = -Math.cos(ba) * 0.56;
      branch.rotation.x = Math.sin(ba) * 0.56;
      branch.castShadow = castShadow;
      group.add(branch);
    }

    const foliageDeep = createRealisticFoliageMaterial(0x2f6839, 4, {
      swayAmp: 0.065,
      swayFreq: 1.35,
      sssStrength: 0.36,
      repeat: 2.3,
    });
    const foliageMid = createRealisticFoliageMaterial(0x417e45, 4, {
      swayAmp: 0.075,
      swayFreq: 1.45,
      sssStrength: 0.42,
      repeat: 2.1,
    });
    const foliageSun = createRealisticFoliageMaterial(0x55924d, 4, {
      swayAmp: 0.085,
      swayFreq: 1.55,
      sssStrength: 0.48,
      repeat: 2.0,
    });

    const crownSpecs: Array<[number, number, number, number, number, number]> = [
      [0.0, 3.25, 0.0, 1.38, 0.88, 1],
      [0.88, 2.72, 0.42, 0.96, 0.84, 0],
      [-0.86, 2.8, -0.38, 0.94, 0.85, 0],
      [0.28, 2.75, -0.85, 0.9, 0.82, 1],
      [-0.36, 2.78, 0.84, 0.88, 0.82, 1],
      [0.12, 3.92, -0.1, 0.92, 0.78, 2],
    ];
    crownSpecs.forEach(([cx, cy, cz, r, sy, matIdx], idx) => {
      const geo = createOrganicCanopyGeometry(r, 2, seed + idx * 13, 0.19);
      const mat = matIdx === 0 ? foliageDeep : matIdx === 1 ? foliageMid : foliageSun;
      const puff = new THREE.Mesh(geo, mat);
      puff.position.set(cx, cy, cz);
      puff.scale.set(1.08, sy, 1.04);
      puff.rotation.y = (seed + idx * 1.3) % (Math.PI * 2);
      puff.castShadow = castShadow;
      puff.receiveShadow = true;
      group.add(puff);
    });
  }

  group.rotation.y = (seed * 1.618) % (Math.PI * 2);
  group.scale.setScalar(scale);
  return group;
}

export function createLampPost(castShadow: boolean): THREE.Group {
  const group = new THREE.Group();
  const baseMat = createPbrStandardMaterial({ kind: 'stoneSlab', color: 0xb0b5b8, repeatX: 1.5, repeatY: 1, roughness: 0.9 });
  const poleMat = createPbrStandardMaterial({
    kind: 'charcoalConcrete',
    color: 0x353f3a,
    repeatX: 1,
    repeatY: 3,
    normalScale: 0.65,
    roughness: 0.42,
    metalness: 0.62,
  });

  // Grounded octagonal concrete pedestal + iron collar flange (embedded to Y=-0.02)
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 12), baseMat);
  pedestal.position.y = 0.15;
  pedestal.castShadow = castShadow;
  pedestal.receiveShadow = true;

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.14, 12), poleMat);
  collar.position.y = 0.36;
  collar.castShadow = castShadow;

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.1, 3.4, 12), poleMat);
  pole.position.y = 2.02;
  pole.castShadow = castShadow;

  const capNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, 0.1, 12), poleMat);
  capNeck.position.y = 3.64;
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfff8de,
      emissive: 0xffd57a,
      emissiveIntensity: 1.15,
      roughness: 0.18,
      metalness: 0.05,
    }),
  );
  globe.position.y = 3.84;
  const capTop = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.14, 12), poleMat);
  capTop.position.y = 4.07;

  group.add(pedestal, collar, pole, capNeck, globe, capTop);
  return group;
}

export function createFlowerCluster(colorHex: number): THREE.Group {
  const group = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x2c6e3d, roughness: 0.78 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x387a42, roughness: 0.72, side: THREE.DoubleSide });
  const petalMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.52, side: THREE.DoubleSide });
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xf4cf4e, roughness: 0.55 });

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const r = 0.16 + (i % 2) * 0.16;
    const h = 0.28 + (i % 3) * 0.06;
    const sx = Math.cos(a) * r;
    const sz = Math.sin(a) * r;

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, h, 6), stemMat);
    stem.position.set(sx, h * 0.5, sz);
    stem.rotation.z = -Math.cos(a) * 0.12;
    stem.rotation.x = Math.sin(a) * 0.12;

    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 4), leafMat);
    leaf.position.set(sx * 1.15, 0.08, sz * 1.15);
    leaf.rotation.z = -Math.cos(a) * 0.9;
    leaf.rotation.x = Math.sin(a) * 0.9;

    const blossom = new THREE.Group();
    blossom.position.set(sx * 1.1, h + 0.03, sz * 1.1);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), centerMat);
    blossom.add(core);
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), petalMat);
      petal.scale.set(1.25, 0.42, 0.85);
      petal.position.set(Math.cos(pa) * 0.062, 0.008, Math.sin(pa) * 0.062);
      petal.rotation.y = -pa;
      blossom.add(petal);
    }
    group.add(stem, leaf, blossom);
  }
  return group;
}

export function createBird(cfg: {
  orbitRadius: number;
  orbitSpeed: number;
  baseHeight: number;
  phase: number;
  centerX: number;
  centerZ: number;
}): BirdRig {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xf7f3e9, roughness: 0.7 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.42), mat);
  group.add(body);

  const leftWing = new THREE.Group();
  const lwMesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.2), mat);
  lwMesh.position.x = -0.22;
  leftWing.add(lwMesh);

  const rightWing = new THREE.Group();
  const rwMesh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 0.2), mat);
  rwMesh.position.x = 0.22;
  rightWing.add(rwMesh);

  group.add(leftWing, rightWing);
  return { group, leftWing, rightWing, ...cfg };
}

export function createButterfly(cfg: {
  centerX: number;
  centerZ: number;
  radius: number;
  phase: number;
  speed: number;
  colorHex: number;
}): ButterflyRig {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: cfg.colorHex,
    side: THREE.DoubleSide,
  });
  const leftWing = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.14), mat);
  leftWing.position.x = -0.09;
  const rightWing = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.14), mat);
  rightWing.position.x = 0.09;
  group.add(leftWing, rightWing);
  return {
    group,
    leftWing,
    rightWing,
    centerX: cfg.centerX,
    centerZ: cfg.centerZ,
    radius: cfg.radius,
    phase: cfg.phase,
    speed: cfg.speed,
  };
}
