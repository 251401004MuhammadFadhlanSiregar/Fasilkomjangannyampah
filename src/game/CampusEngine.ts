import * as THREE from 'three';
import {
  SHARED_REALISM_UNIFORMS,
  applyFoliageRealismShader,
  applyWorldGroundMacroShader,
  createPbrStandardMaterial,
  getPbrTextureSet,
} from './pbrMaterials';
import {
  CampusGrassRig,
  CampusPostProcessor,
  GraphicsQuality,
  SunlitDustRig,
  VolumetricSunbeamsRig,
  createCampusGrassField,
  createDistantTreeline,
  createOutdoorSkyEnvironment,
  createSunlitDustMotes,
  createVolumetricSunbeams,
  getStoredGraphicsQuality,
  qualityToNumericLevel,
  saveGraphicsQuality,
} from './worldEnhancements';
import {
  BirdRig,
  ButterflyRig,
  CatRig,
  CharacterRig,
  createBird,
  createButterfly,
  createCanteenTable,
  createContactShadowTexture,
  createFlowerCluster,
  createGardenBench,
  createGeneralBin,
  createLampPost,
  createLostFoundBox,
  createOrangeCat,
  createReturnItemMesh,
  createStudentCharacter,
  createTidyProp,
  createTrashMesh,
  createTrayRack,
  createTree,
  createWipeVisual,
} from './campusModels';
import {
  NaturalSkyRig,
  applySkyLightingPreset,
  createNaturalSkyRig,
  updateNaturalSkyRig,
} from './skySystem';
import {
  PALETTE,
  TurtleRig,
  createCarParkingCanopy,
  createCoveredWalkway,
  createDenseHedgeMaterial,
  createDitsintekBarrierGate,
  createFasilkomEntrySignWall,
  createFlagpole,
  createGazeboPondWithTurtles,
  createGedungAB,
  createGedungCE,
  createGedungDWithClassroom,
  createGiantBanyanTree,
  createGuardPost,
  createGuidePavingTexture,
  createKanstinTexture,
  createKantin10KV,
  createLabPsiComplex,
  createLabPsiSeatingPavilion,
  createMotorcycleLot,
  createMusala,
  createOutMarkaTexture,
  createPalmTree,
  createParkingPortal,
  createPedestrianBlockTexture,
  createPendopo,
  createShrub,
  createSouthDrainageDitch,
  createSouthFrontHedgeWall,
  createTieredPodium,
  createUsuPressKiosk,
  createWayfindingSignpost,
  createWhitePlanter,
  createWifiCornerOctagon,
  createWorldAlignedCheckerBoxGeometry,
  createWorldScaledHedgeBoxGeometry,
  createZebraCrossTexture,
  HEDGE_FOLIAGE_TILE_METERS,
  updateSouthDitchWaterFlow,
} from './fasilkomModels';
import {
  CAMERA_DEFAULT_DISTANCE,
  CAMERA_HARD_MIN_DISTANCE,
  CAMERA_MAX_LIFT_PITCH,
  CAMERA_MIN_FLOOR_Y,
  CAMERA_MOBILE_DISTANCE,
  CAMERA_SPHERE_RADIUS,
  CHAPTER_SPAWNS,
  MAX_CARRY,
  PLAYER_RADIUS,
  PLAYER_SPRINT_SPEED,
  PLAYER_WALK_SPEED,
  WAYPOINT_ADVANCE_RADIUS,
  WIPE_HOLD_DURATION_SEC,
  advanceDitchWaterTime,
  computePlayerProximityOpacity,
  depenetrateCameraPoint,
  findNearestDropTarget,
  findNearestGeneralBin,
  findNearestReturnItem,
  findNearestSpot,
  findNearestTidyTask,
  findNearestTrash,
  findNearestWipeTask,
  getZoneLabelAt,
  resolvePlayerMovement,
  resolveRouteWaypoint,
  resolveThirdPersonCamera,
  stepOrbitalCamera,
} from './rules';
import type {
  ActiveHoldProgress,
  BoxObstacle,
  ChapterId,
  CircleObstacle,
  DialogueLine,
  DropTargetSpec,
  GamePhase,
  GeneralBinSpec,
  HudSnapshot,
  InteractVerb,
  MinimapEntity,
  NearbyPrompt,
  PromptActionType,
  ReturnItemSpec,
  ReturnItemState,
  TidyTaskSpec,
  TidyTaskState,
  TimeOfDay,
  TrashItemSpec,
  TrashItemState,
  WipeTaskSpec,
  WipeTaskState,
} from './types';
import {
  BERINGIN_SPEC,
  CAMPUS_LAMPS,
  CAMPUS_SHRUBS,
  CAMPUS_SPOTS,
  CAMPUS_TREES,
  CANTEEN_STALL,
  CANTEEN_TABLES,
  CAR_PARKING_CANOPY,
  CENTRAL_SOUTH_HEDGES,
  CHECKER_PLAZA_RECT,
  CLASSROOM_BOUNDS,
  CLASSROOM_DESKS,
  DIREKTORAT_SI_BUILDING,
  DITSINTEK_BARRIER_SPEC,
  DROP_TARGETS,
  FASILKOM_SIGN_WALL,
  FLAGPOLE_SPEC,
  GARDEN_BENCHES,
  GARDEN_POND,
  GAZEBO_SPEC,
  GEDUNG_A,
  GEDUNG_A_CERAMIC_PLAZA,
  GEDUNG_B,
  GEDUNG_C,
  GEDUNG_DITSINTEK,
  GEDUNG_D_BACK_WING,
  GEDUNG_D_CLASS_GOAL,
  GEDUNG_D_EAST_WING,
  GEDUNG_E,
  GENERAL_BINS,
  GUARD_POST,
  GUIDE_PAVING_STRIPS,
  LAB_PSI_ANNEX_BUILDING,
  LAB_PSI_BUILDING,
  LAB_PSI_SEATING_SPEC,
  MOTORCYCLE_ROWS,
  MUSALA_BUILDING,
  OCTAGON_SPEC,
  PEDESTRIAN_ACCESS_WAYS,
  PENDOPO_NADIA_GOAL,
  PENDOPO_SPEC,
  PLAZA_NORTH_APRON_RECT,
  PODIUM_SPEC,
  PROLOGUE_GOAL,
  S,
  SOUTH_DITCH_BRIDGES,
  SOUTH_DITCH_SEGMENTS,
  SOUTH_FRONT_HEDGES,
  STORY_ROUTE_WAYPOINTS,
  TEACHER_DESK,
  USU_PRESS_BUILDING,
  WAYFINDING_SIGNPOSTS,
  WHITE_PLANTERS,
  WIFI_CORNER_SPEC,
  WORLD_BOUND,
  buildAllCameraSolidVolumes,
  buildWorldObstacles,
  type SolidCameraBox,
} from './worldData';

interface ParticleSlot {
  active: boolean;
  life: number;
  maxLife: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  color: THREE.Color;
}

interface FlySlot {
  mesh: THREE.Mesh;
  trashId: string;
  angle: number;
  speed: number;
  radius: number;
  heightOffset: number;
}

interface LeafSlot {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotSpeed: number;
}

interface ResolvedAction {
  type: PromptActionType;
  id: string;
  targetId?: string;
  x: number;
  y: number;
  z: number;
  label: string;
  sublabel: string;
  keyBadge: string;
  isHold: boolean;
  verb: InteractVerb;
  canInteract: boolean;
  isOthersTrash?: boolean;
  wipeActionVerb?: 'LAP' | 'HAPUS';
}

export type DevCameraMode = 'off' | 'freecam' | 'topdown';

export interface DevCameraTelemetry {
  mode: DevCameraMode;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  speed: number;
}

export interface EngineCallbacks {
  onInteractTrash: (itemId: string) => void;
  onInteractGeneralBin: () => void;
  onCompleteWipe: (taskId: string) => void;
  onInteractTidy: (taskId: string) => void;
  onPickupReturnItem: (itemId: string) => void;
  onDeliverReturnItem: (itemId: string, targetId: string) => void;
  onWipeTickSound?: () => void;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _vec3D = new THREE.Vector3();
const _vec3E = new THREE.Vector3();
const _vec3F = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scaleVec = new THREE.Vector3();
const _colorDullGrass = new THREE.Color(0x6e8c58);
const _colorNormalGrass = new THREE.Color(0x528246);
const _colorLushGrass = new THREE.Color(0x3e7539);
const _colorTemp = new THREE.Color();
const _freeForward = new THREE.Vector3();
const _freeRight = new THREE.Vector3();
const _freeMove = new THREE.Vector3();
const _freeLookTarget = new THREE.Vector3();

export class CampusEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private isMobile: boolean;
  private castShadow: boolean;

  private rafId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private hudThrottleAcc = 0;

  // Dynamic natural sky & chapter-synced sunlight (morning -> noon -> afternoon -> golden hour)
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private skyRig!: NaturalSkyRig;
  private currentTimeOfDay: TimeOfDay = 'morning';
  private shadowFrustumHalfSize = 76;
  private shadowMapRes = 2048;
  private lastShadowSnapX = Number.NaN;
  private lastShadowSnapZ = Number.NaN;

  // State mirror from React
  private phase: GamePhase = 'title';
  private chapterId: ChapterId = 'prologue';
  private transitTarget: 'chapter2' | 'chapter3' | null = null;
  private activeMissionIndex = 0;
  private cleanliness = 30;
  private carriedItems: TrashItemState[] = [];
  private carriedReturnItem: ReturnItemState | null = null;
  private trashStates: Map<string, TrashItemState> = new Map();
  private wipeStates: Map<string, WipeTaskState> = new Map();
  private tidyStates: Map<string, TidyTaskState> = new Map();
  private returnStates: Map<string, ReturnItemState> = new Map();
  private storyCameraPreset: DialogueLine['cameraPreset'] = undefined;

  // Obstacles
  private circles: CircleObstacle[];
  private boxes: BoxObstacle[];

  // Player (Raka)
  private playerRig: CharacterRig;
  private playerX: number = CHAPTER_SPAWNS.prologue.x;
  private playerZ: number = CHAPTER_SPAWNS.prologue.z;
  private playerYaw: number = CHAPTER_SPAWNS.prologue.yaw;
  private walkDistance = 0;
  private guideArrow: THREE.Group;
  private waypointBeacon: THREE.Group;
  private waypointBeaconRing!: THREE.Mesh;
  private waypointBeaconBeam!: THREE.Mesh;
  private waypointBeaconGem!: THREE.Mesh;
  private routeWaypointIdx = 0;
  private activeWaypoint: { x: number; z: number; label: string } | null = null;
  private activeGoal: { x: number; z: number; label: string } | null = null;

  // Named Story Characters
  private bimaRig!: CharacterRig;
  private buTiniRig!: CharacterRig;
  private nadiaRig!: CharacterRig;
  private pakDarmanRig!: CharacterRig;
  private kantinOwnerRig!: CharacterRig;
  private orenRig!: CatRig;
  private orenMode: 'table4' | 'bench' | 'door' | 'follow' | 'hidden' = 'table4';
  private kantinStudents: CharacterRig[] = [];
  private tamanStudents: CharacterRig[] = [];
  private kelasStudents: CharacterRig[] = [];
  private bimaEpilogueAnim = 0;

  // Camera
  private camYaw: number = CHAPTER_SPAWNS.prologue.yaw;
  private camPitch = 0.42;
  private camArmDist = CAMERA_DEFAULT_DISTANCE;
  private camArmPitch = 0.42;
  private camArmYawOffset = 0;
  private camCurrentPos = new THREE.Vector3(S(10), S(14), S(48));
  private camLookTarget = new THREE.Vector3(S(6), S(3.2), S(22));
  private cameraSnapNext = false;
  private devCamMode: DevCameraMode = 'off';
  private devMapOverlayOpen = false;
  private freeCamPos = new THREE.Vector3(S(2), 48, S(46));
  private freeCamYaw = 0;
  private freeCamPitch = -0.48;
  private freeCamSpeed = 72;
  private isPointerDragging = false;
  private cameraPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private cameraRaycaster = new THREE.Raycaster();
  private allCameraVolumes: SolidCameraBox[] = [];
  /** Solid structural meshes (buildings, balconies, signboards, hedges, gate pillars, vehicles, walls) for hard sphere/whisker camera collision. NEVER faded! */
  private cameraWalls: THREE.Object3D[] = [];
  /** Slender localized props (lamps, trees, signposts, bins, planters, benches, pavilion columns) for short-range lens protection ONLY. */
  private cameraThinWalls: THREE.Object3D[] = [];
  /** Overhead roofs/canopies & classroom corridor glass that fade locally ONLY when strictly between camera & player or directly overhead. */
  private cameraRoofs: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshStandardMaterial;
    box: THREE.Box3;
    currentOpacity: number;
  }> = [];
  private cameraRoofMeshes: THREE.Object3D[] = [];
  /** Small individual props (lamp posts, trees, signposts, trash bins, pavilion columns) that fade per-object ONLY when strictly mid-sightline. */
  private cameraOccluders: Array<{
    group: THREE.Object3D;
    meshes: THREE.Object3D[];
    mats: Array<THREE.MeshStandardMaterial | THREE.MeshBasicMaterial>;
    box: THREE.Box3;
    currentOpacity: number;
  }> = [];
  private cameraOccluderMeshes: THREE.Object3D[] = [];
  private meshToOccluderIdx = new Map<THREE.Object3D, number>();
  private playerBodyMats: Array<THREE.MeshStandardMaterial | THREE.MeshBasicMaterial> = [];
  private guideArrowMat: THREE.MeshStandardMaterial | null = null;
  private playerCurrentOpacity = 1.0;

  // Inputs & hold/tap-to-wipe state
  private keys = new Set<string>();
  private joystickX = 0;
  private joystickY = 0;
  private mobileActionHeld = false;
  private activeWipeTaskId: string | null = null;
  private wipeProgress = 0;
  private wipeDecayCooldown = 0;
  private wipeSoundAcc = 0;

  // World visual elements
  private grassMat!: THREE.MeshStandardMaterial;
  private gardenBenchGroups = new Map<string, THREE.Group>();
  private classroomDeskGroups = new Map<string, THREE.Group>();
  private trashMeshes = new Map<
    string,
    { group: THREE.Group; visualGroup: THREE.Group; ring: THREE.Mesh; spec: TrashItemSpec }
  >();
  private wipeMeshes = new Map<
    string,
    { group: THREE.Group; fadeMaterial: THREE.MeshBasicMaterial; ring: THREE.Mesh; spec: WipeTaskSpec }
  >();
  private tidyVisuals = new Map<
    string,
    {
      group: THREE.Group;
      ring: THREE.Mesh;
      spec: TidyTaskSpec;
      animT: number;
      isWorldFurniture: boolean;
    }
  >();
  private returnMeshes = new Map<
    string,
    { group: THREE.Group; visualGroup: THREE.Group; ring: THREE.Mesh; spec: ReturnItemSpec }
  >();
  private binRings = new Map<string, THREE.Mesh>();
  private dropTargetRings = new Map<string, THREE.Mesh>();
  private flies: FlySlot[] = [];
  private leaves: LeafSlot[] = [];
  private flowers: THREE.Group[] = [];
  private butterflies: ButterflyRig[] = [];
  private birds: BirdRig[] = [];
  private turtles: TurtleRig[] = [];
  private flagGroup: THREE.Group | null = null;
  private southDitchGroup: THREE.Group | null = null;
  private ditchWaterTime = 0;
  private prefersReducedMotion = false;
  private reducedMotionQuery: MediaQueryList | null = null;
  private extraDirtyProps: THREE.Group[] = [];
  private graphicsQuality: GraphicsQuality = getStoredGraphicsQuality();
  private skyEnvRT: THREE.WebGLRenderTarget | null = null;
  private postProcessor: CampusPostProcessor | null = null;
  private grassFieldRig: CampusGrassRig | null = null;
  private sunbeamsRig: VolumetricSunbeamsRig | null = null;
  private dustMotesRig: SunlitDustRig | null = null;

  // Pooled particle InstancedMesh
  private readonly MAX_PARTICLES = 96;
  private particleMesh: THREE.InstancedMesh;
  private particles: ParticleSlot[] = [];
  private particleCursor = 0;

  // Proximity cache
  private activeAction: ResolvedAction | null = null;
  private nearestBin: GeneralBinSpec | null = null;
  private nearestDropTarget: DropTargetSpec | null = null;
  private nearestSpotId: string | null = null;
  private lastEmittedActionKey = '';
  private lastEmittedSpotId: string | null = null;
  private lastEmittedHoldActive = false;

  constructor(
    container: HTMLElement,
    initialData: {
      trashItems: TrashItemState[];
      wipeTasks: WipeTaskState[];
      tidyTasks: TidyTaskState[];
      returnItems: ReturnItemState[];
    },
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth < 900 || 'ontouchstart' in window);

    const castShadow = this.graphicsQuality !== 'low' && !(this.isMobile && this.graphicsQuality === 'medium');
    this.castShadow = castShadow;

    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.prefersReducedMotion = this.reducedMotionQuery.matches;
      this.reducedMotionQuery.addEventListener?.('change', this.handleReducedMotionChange);
    }

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    const maxDpr = this.isSoftwareGl ? 1 : this.isMobile ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.shadowMap.enabled = castShadow;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xd9edf7);
    this.scene.fog = new THREE.Fog(0xe2f0f5, 115, 290);

    // Balanced near plane (0.16) + CAMERA_SPHERE_RADIUS (0.44m) guarantees zero close-surface slicing and crisp depth precision to far=400
    this.camera = new THREE.PerspectiveCamera(50, width / height, 0.16, 400);

    this.hemiLight = new THREE.HemisphereLight(0xc2e2f8, 0x627850, 0.84);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff3d8, 1.42);
    this.sunLight.castShadow = castShadow;
    this.shadowMapRes =
      this.graphicsQuality === 'ultra'
        ? this.isSoftwareGl || this.isMobile
          ? 2048
          : 4096
        : this.isMobile
          ? 1024
          : 2048;
    this.shadowFrustumHalfSize = 76;
    this.sunLight.shadow.mapSize.set(this.shadowMapRes, this.shadowMapRes);
    const d = this.shadowFrustumHalfSize;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 520;
    this.sunLight.shadow.bias = -0.00028;
    this.sunLight.shadow.normalBias = 0.04;
    this.sunLight.shadow.radius = 2.4;
    this.sunLight.target.position.set(0, 0, 0);
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.skyRig = createNaturalSkyRig('morning');
    this.scene.add(this.skyRig.group);
    applySkyLightingPreset(
      this.skyRig,
      'morning',
      this.scene,
      this.sunLight,
      this.hemiLight,
    );
    this.rebuildOutdoorEnvironment();

    const obstacles = buildWorldObstacles();
    this.circles = obstacles.circles;
    this.boxes = obstacles.boxes;
    this.allCameraVolumes = buildAllCameraSolidVolumes();

    const contactShadowTex = createContactShadowTexture();
    // Always tag geometry with castShadow=true so toggling quality live between Low <-> Ultra casts shadows immediately!
    this.buildCampusWorld(contactShadowTex, true);

    this.playerRig = createStudentCharacter({
      shirtHex: 0x3b7a4f,
      pantsHex: 0x2a3b4c,
      hairHex: 0x261d17,
      backpackHex: 0xd99b26,
      contactShadowTex,
      castShadow: true,
    });
    this.playerRig.group.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.group.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.group);

    // Collect unique body materials from Raka so player model fades smoothly if camera is ever forced very close
    const seenPlayerMats = new Set<THREE.Material>();
    this.playerRig.bodyGroup.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      if (
        child.material instanceof THREE.MeshStandardMaterial ||
        child.material instanceof THREE.MeshBasicMaterial
      ) {
        if (!seenPlayerMats.has(child.material)) {
          seenPlayerMats.add(child.material);
          this.playerBodyMats.push(child.material);
        }
      }
    });

    this.guideArrow = this.createGuideArrow();
    this.guideArrow.userData.noGtao = true;
    this.scene.add(this.guideArrow);

    this.waypointBeacon = this.createWaypointBeacon();
    this.waypointBeacon.userData.noGtao = true;
    this.waypointBeacon.visible = false;
    this.scene.add(this.waypointBeacon);

    this.buildStoryCast(contactShadowTex, true);
    this.buildDropTargetRingsForNpcs();
    this.syncWorldTasks(
      initialData.trashItems,
      initialData.wipeTasks,
      initialData.tidyTasks,
      initialData.returnItems,
    );

    const pGeo = new THREE.OctahedronGeometry(0.11, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, this.MAX_PARTICLES);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.userData.noGtao = true;
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        life: 0,
        maxLife: 1,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        scale: 0,
        color: new THREE.Color(0xffffff),
      });
      _mat4.makeTranslation(0, -50, 0);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, new THREE.Color(0xffffff));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.particleMesh);

    this.buildBirds();
    this.buildButterflies();
    this.buildFallingLeaves();

    // Initialize Post-Processing Pipeline (GTAO + Subtle Bloom + Cinematic Grade + ACES OutputPass)
    this.postProcessor = new CampusPostProcessor(
      this.renderer,
      this.scene,
      this.camera,
      width,
      height,
      this.isSoftwareGl,
    );
    this.postProcessor.syncMood('morning');
    this.setGraphicsQuality(this.graphicsQuality, true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('wheel', this.handleWheel, { passive: false });
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private createGuideArrow(): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0xb4552d,
      emissive: 0x8f3d1c,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });
    this.guideArrowMat = mat;
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.44), mat);
    shaft.position.z = -0.1;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.38, 4), mat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.26;
    g.add(shaft, tip);
    g.position.set(0, 2.35, 0);
    return g;
  }

  private createWaypointBeacon(): THREE.Group {
    const g = new THREE.Group();

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf4be49,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.68, 1.12, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.09;
    this.waypointBeaconRing = ring;

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xf6ca64,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.56, 5.2, 12, 1, true), beamMat);
    beam.position.y = 2.68;
    this.waypointBeaconBeam = beam;

    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xe89635,
      emissive: 0xc2651c,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), gemMat);
    gem.position.y = 2.35;
    this.waypointBeaconGem = gem;

    g.add(ring, beam, gem);
    return g;
  }

  private buildCampusWorld(
    contactShadowTex: THREE.CanvasTexture,
    castShadow: boolean,
  ): void {
    const aniso = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);

    // 1. Extended tropical campus lawn & natural perimeter horizon (full PBR grass normal/roughness + macro non-repeating shader)
    this.grassMat = createPbrStandardMaterial({
      kind: 'tropicalLawn',
      color: _colorDullGrass.clone(),
      repeatX: 72,
      repeatY: 72,
      normalScale: 1.4,
      roughness: 0.94,
      anisotropy: aniso,
    });
    applyWorldGroundMacroShader(this.grassMat);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(520, 64), this.grassMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.userData.isCameraIgnored = true;
    this.scene.add(ground);

    // Static merged ground/road/plaza/backdrop group to dramatically cut WebGL draw calls across 464m x 464m campus
    const staticGroundGroup = new THREE.Group();
    staticGroundGroup.userData.isCameraIgnored = true;

    // Distant USU Medan layered organic tropical forest treeline beyond playable perimeter
    this.scene.add(createDistantTreeline());

    // Outer visual perimeter hedges strictly outside playable WORLD_BOUND (North & West backdrop only — NEVER inside playable campus!)
    const hedgeMat = createDenseHedgeMaterial(aniso);
    const bnd = WORLD_BOUND + 1.4;
    const backHedge = new THREE.Mesh(
      createWorldScaledHedgeBoxGeometry(bnd * 2, 1.65, 1.6, HEDGE_FOLIAGE_TILE_METERS),
      hedgeMat,
    );
    backHedge.position.set(0, 0.825, -bnd);
    const westHedge = new THREE.Mesh(
      createWorldScaledHedgeBoxGeometry(1.6, 1.65, bnd * 2 - S(14), HEDGE_FOLIAGE_TILE_METERS),
      hedgeMat,
    );
    westHedge.position.set(-bnd, 0.825, S(-6));
    [backHedge, westHedge].forEach((m) => {
      m.userData.isCameraRoof = true;
    });
    this.scene.add(backHedge, westHedge);

    // Clean solid Front Foliage Hedge Wall (Pagar Tanaman Depan) along north side of the southern ditch
    // Covers front of Car Parking Canopy & Gedung B (left) and Gedung A, Plaza & Pendopo (right), with clean Gate opening
    const southFrontHedgeWall = createSouthFrontHedgeWall(SOUTH_FRONT_HEDGES, castShadow, aniso);
    this.scene.add(southFrontHedgeWall);

    // Short decorative low hedge patches strictly flush against south faces of Gedung Ditsintek & Gedung C
    for (const h of CENTRAL_SOUTH_HEDGES) {
      const hw = h.maxX - h.minX;
      const hd = h.maxZ - h.minZ;
      const mesh = new THREE.Mesh(
        createWorldScaledHedgeBoxGeometry(hw, h.height, hd, HEDGE_FOLIAGE_TILE_METERS),
        hedgeMat,
      );
      mesh.position.set((h.minX + h.maxX) / 2, h.height / 2, (h.minZ + h.maxZ) / 2);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      mesh.userData.isCameraRoof = true;
      this.scene.add(mesh);
    }

    // 2. Satellite-Accurate Roads, Sidewalks, Paving Blocks, Jl. Universitas & outer Jl. Alumni (Full PBR Albedo+Normal+Roughness!)
    const asphaltPbr = getPbrTextureSet('asphalt', aniso);
    const stonePbr = getPbrTextureSet('stoneSlab', aniso);
    const brickPbr = getPbrTextureSet('redBrick', aniso);
    const pedBlockPbr = getPbrTextureSet('pedestrianBlock', aniso);

    const asphaltMat = createPbrStandardMaterial({
      kind: 'asphalt',
      repeatX: 16,
      repeatY: 16,
      normalScale: 1.65,
      roughness: 0.94,
      anisotropy: aniso,
    });
    const pavingMat = createPbrStandardMaterial({
      kind: 'pavingGrey',
      repeatX: 48,
      repeatY: 48,
      normalScale: 1.5,
      roughness: 0.92,
      anisotropy: aniso,
    });
    const checkerMat = createPbrStandardMaterial({
      kind: 'checkerPlaza',
      repeatX: 1,
      repeatY: 1,
      normalScale: 1.25,
      roughness: 0.88,
      envMapIntensity: 1.15,
      anisotropy: aniso,
    });
    const kanstinLongTex = createKanstinTexture(aniso, 96);
    const kanstinMat = new THREE.MeshStandardMaterial({
      map: kanstinLongTex,
      normalMap: stonePbr.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: stonePbr.roughnessMap,
      roughness: 0.86,
    });

    // Front Campus Street — Jl. Universitas (Z: S(49.2)..S(56.6), East-West at very South)
    const frontRoad = new THREE.Mesh(new THREE.BoxGeometry(S(140), 0.05, S(7.4)), asphaltMat);
    frontRoad.position.set(0, 0.025, S(52.9));
    frontRoad.receiveShadow = true;
    staticGroundGroup.add(frontRoad);

    // Outer Eastern Street — Jl. Alumni (visual outer road east of campus hedge X: S(46.2)..S(53.8))
    const jlAlumni = new THREE.Mesh(new THREE.BoxGeometry(S(7.6), 0.05, S(118.0)), asphaltMat);
    jlAlumni.position.set(S(50.0), 0.025, S(-4.0));
    jlAlumni.receiveShadow = true;
    staticGroundGroup.add(jlAlumni);

    // Road center dashed white stripes on Jl. Universitas & Jl. Alumni
    const dashMat = new THREE.MeshStandardMaterial({
      color: 0xeaece9,
      normalMap: asphaltPbr.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.82,
    });
    for (let rx = -54; rx <= 54; rx += 5.5) {
      if (Math.abs(rx - -9.0) < 4.5) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(S(2.8), 0.34), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(S(rx), 0.06, S(52.9));
      dash.receiveShadow = true;
      staticGroundGroup.add(dash);
    }
    for (let rz = -54; rz <= 46; rz += 6.0) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.34, S(2.8)), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(S(50.0), 0.06, S(rz));
      dash.receiveShadow = true;
      staticGroundGroup.add(dash);
    }

    // Zebra Cross right in front of GATE AWAL (X = S(-9.0))
    const zebraMat = new THREE.MeshStandardMaterial({
      map: createZebraCrossTexture(aniso),
      normalMap: asphaltPbr.normalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: asphaltPbr.roughnessMap,
      roughness: 0.88,
    });
    const zebra = new THREE.Mesh(new THREE.PlaneGeometry(S(4.6), S(7.1)), zebraMat);
    zebra.rotation.x = -Math.PI / 2;
    zebra.position.set(S(-9.0), 0.062, S(52.9));
    zebra.receiveShadow = true;
    staticGroundGroup.add(zebra);

    // Front Black-White Kanstin curbs along Jl. Universitas (leaving only Gate Awal open)
    const curbFrontW = new THREE.Mesh(new THREE.BoxGeometry(S(43.4), 0.2, 0.5), kanstinMat);
    curbFrontW.position.set(S(-36.3), 0.1, S(49.15));
    curbFrontW.receiveShadow = true;
    const curbFrontE = new THREE.Mesh(new THREE.BoxGeometry(S(49.6), 0.2, 0.5), kanstinMat);
    curbFrontE.position.set(S(21.2), 0.1, S(49.15));
    curbFrontE.receiveShadow = true;
    const curbFar = new THREE.Mesh(new THREE.BoxGeometry(S(124), 0.2, 0.5), kanstinMat);
    curbFar.position.set(0, 0.1, S(56.65));
    curbFar.receiveShadow = true;
    staticGroundGroup.add(curbFrontW, curbFrontE, curbFar);

    // Front Sidewalk Apron sitting cleanly between Pagar Tanaman Depan & recessed Parit
    const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(S(116), 0.052, S(1.65)), pavingMat);
    sidewalk.position.set(0, 0.026, S(46.675));
    sidewalk.receiveShadow = true;
    staticGroundGroup.add(sidewalk);

    // Recessed Open Drainage Ditch (Parit) along north side of Jl. Universitas + Gate Culvert
    const southDitch = createSouthDrainageDitch(
      SOUTH_DITCH_SEGMENTS,
      SOUTH_DITCH_BRIDGES,
      castShadow,
      aniso,
    );
    this.southDitchGroup = southDitch;
    this.scene.add(southDitch);

    // === 5 BLUE-LINE ROADS FROM SATELLITE MAP (all wide, clear, 100% walkable!) ===
    const road5a = new THREE.Mesh(new THREE.BoxGeometry(S(7.6), 0.054, S(86.0)), asphaltMat);
    road5a.position.set(S(-9.0), 0.027, S(7.0));
    road5a.receiveShadow = true;
    staticGroundGroup.add(road5a);

    const road5b = new THREE.Mesh(new THREE.BoxGeometry(S(42.4), 0.052, S(5.4)), asphaltMat);
    road5b.position.set(S(8.4), 0.026, S(24.0));
    road5b.receiveShadow = true;
    staticGroundGroup.add(road5b);

    const road5c = new THREE.Mesh(new THREE.BoxGeometry(S(5.0), 0.053, S(51.0)), asphaltMat);
    road5c.position.set(S(6.5), 0.0265, S(1.0));
    road5c.receiveShadow = true;
    staticGroundGroup.add(road5c);

    const road5d = new THREE.Mesh(new THREE.BoxGeometry(S(5.2), 0.053, S(72.0)), asphaltMat);
    road5d.position.set(S(26.0), 0.0265, S(-6.5));
    road5d.receiveShadow = true;
    staticGroundGroup.add(road5d);

    const road5e = new THREE.Mesh(new THREE.BoxGeometry(S(41.5), 0.052, S(5.2)), asphaltMat);
    road5e.position.set(S(8.4), 0.026, S(-22.0));
    road5e.receiveShadow = true;
    staticGroundGroup.add(road5e);

    // Open continuous paved plaza south of central block
    const centralSouthOpenPlaza = new THREE.Mesh(
      new THREE.BoxGeometry(S(42.8), 0.044, S(11.0)),
      pavingMat,
    );
    centralSouthOpenPlaza.position.set(S(8.4), 0.022, S(25.3));
    centralSouthOpenPlaza.receiveShadow = true;
    staticGroundGroup.add(centralSouthOpenPlaza);

    // Contrasting light red-brick pedestrian guide paving strips along main story route
    for (const strip of GUIDE_PAVING_STRIPS) {
      const isHorizontal = strip.width > strip.length;
      const majorLen = Math.max(strip.width, strip.length);
      const tex = createGuidePavingTexture(
        aniso,
        isHorizontal ? Math.max(1, Math.round(majorLen / 1.8)) : 1,
        isHorizontal ? 1 : Math.max(1, Math.round(majorLen / 1.8)),
      );
      if (isHorizontal) {
        tex.center.set(0.5, 0.5);
        tex.rotation = Math.PI / 2;
      }
      const stripMat = new THREE.MeshStandardMaterial({
        map: tex,
        normalMap: brickPbr.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: brickPbr.roughnessMap,
        roughness: 0.86,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(strip.width, 0.012, strip.length), stripMat);
      mesh.position.set(strip.x, 0.057, strip.z);
      mesh.receiveShadow = true;
      staticGroundGroup.add(mesh);
    }

    // Walkway connector between Gedung C & Gedung D corridor linking Jalan Tengah (5c) & Jalan Sisi Timur (5d)
    const cdCrossWalk = new THREE.Mesh(new THREE.BoxGeometry(S(19.5), 0.048, S(3.6)), pavingMat);
    cdCrossWalk.position.set(S(16.2), 0.024, S(0.4));
    cdCrossWalk.receiveShadow = true;
    staticGroundGroup.add(cdCrossWalk);

    // Walkway connector between Gedung Ditsintek & Gedung E
    const deCrossWalk = new THREE.Mesh(new THREE.BoxGeometry(S(12.0), 0.046, S(3.2)), pavingMat);
    deCrossWalk.position.set(S(-0.8), 0.023, S(0.4));
    deCrossWalk.receiveShadow = true;
    staticGroundGroup.add(deCrossWalk);

    // Sidewalk kanstin strips lining the widened Gate Entry Driveway (east side cleanly split for Plaza Keramik Gedung A mouth)
    const kanstinVertTex = createKanstinTexture(aniso, 36);
    const kanstinVertMat = new THREE.MeshStandardMaterial({
      map: kanstinVertTex,
      normalMap: stonePbr.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughness: 0.82,
    });
    const kWest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, S(16.5)), kanstinVertMat);
    kWest.position.set(S(-13.0), 0.08, S(38.2));
    kWest.receiveShadow = true;
    const kEastNorthLen = S(39.9) - S(29.95);
    const kEastNorth = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, kEastNorthLen), kanstinVertMat);
    kEastNorth.position.set(S(-5.0), 0.08, S(29.95) + kEastNorthLen / 2);
    kEastNorth.receiveShadow = true;
    const kEastSouthLen = S(46.45) - S(44.75);
    const kEastSouth = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, kEastSouthLen), kanstinVertMat);
    kEastSouth.position.set(S(-5.0), 0.08, S(44.75) + kEastSouthLen / 2);
    kEastSouth.receiveShadow = true;
    staticGroundGroup.add(kWest, kEastNorth, kEastSouth);

    // Human-scale ticket intercom booth seated firmly on concrete pedestal south of left hedge
    const intercomPedestal = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.18, 0.64),
      createPbrStandardMaterial({ kind: 'stoneSlab', color: 0xa6acb0, repeatX: 1, repeatY: 1, anisotropy: aniso }),
    );
    intercomPedestal.position.set(S(-15.4), 0.07, S(46.45));
    intercomPedestal.receiveShadow = true;
    intercomPedestal.castShadow = castShadow;

    const intercomBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 1.24, 0.46),
      new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.36, metalness: 0.35 }),
    );
    intercomBox.position.set(S(-15.4), 0.78, S(46.45));
    intercomBox.castShadow = castShadow;
    const intercomScreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.26, 0.48),
      new THREE.MeshStandardMaterial({ color: PALETTE.charcoal, roughness: 0.2, metalness: 0.2 }),
    );
    intercomScreen.position.set(S(-15.4), 1.08, S(46.45));
    this.scene.add(intercomPedestal, intercomBox, intercomScreen);

    // Marka "OUT" painted on the west exit lane at GATE AWAL
    const outTex = createOutMarkaTexture(aniso);
    const outMarka = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 4.4),
      new THREE.MeshBasicMaterial({ map: outTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }),
    );
    outMarka.rotation.x = -Math.PI / 2;
    outMarka.position.set(S(-10.8), 0.068, S(47.2));
    outMarka.userData.noGtao = true;
    staticGroundGroup.add(outMarka);

    // Inner driveway zebra crossing
    const innerZebra = new THREE.Mesh(new THREE.PlaneGeometry(S(4.2), S(2.0)), zebraMat);
    innerZebra.rotation.x = -Math.PI / 2;
    innerZebra.position.set(S(-9.0), 0.062, S(38.6));
    innerZebra.receiveShadow = true;
    staticGroundGroup.add(innerZebra);

    // === PLAZA KERAMIK DEPAN & SAMPING GEDUNG A (Ubin checker abu-putih menyambung mulus tanpa jahitan ke Plaza Checker Utama — bukan aspal) ===
    const sw = GEDUNG_A_CERAMIC_PLAZA.southWing;
    const ew = GEDUNG_A_CERAMIC_PLAZA.eastWing;
    const ss = GEDUNG_A_CERAMIC_PLAZA.southSidewalk;
    const es = GEDUNG_A_CERAMIC_PLAZA.eastSidewalk;
    const sb = GEDUNG_A_CERAMIC_PLAZA.southBorder;
    const cp = CHECKER_PLAZA_RECT;

    // 1. Seamless world-aligned checkerboard ceramic slabs: Front of Gedung A (southWing), East of Gedung A (eastWing), and Main Checker Plaza
    const gedungASouthCeramic = new THREE.Mesh(
      createWorldAlignedCheckerBoxGeometry(sw.minX, sw.maxX, sw.minZ, sw.maxZ, 0.064),
      checkerMat,
    );
    gedungASouthCeramic.position.set((sw.minX + sw.maxX) / 2, 0.032, (sw.minZ + sw.maxZ) / 2);
    gedungASouthCeramic.receiveShadow = true;
    staticGroundGroup.add(gedungASouthCeramic);

    const gedungAEastCeramic = new THREE.Mesh(
      createWorldAlignedCheckerBoxGeometry(ew.minX, ew.maxX, ew.minZ, ew.maxZ, 0.064),
      checkerMat,
    );
    gedungAEastCeramic.position.set((ew.minX + ew.maxX) / 2, 0.032, (ew.minZ + ew.maxZ) / 2);
    gedungAEastCeramic.receiveShadow = true;
    staticGroundGroup.add(gedungAEastCeramic);

    const checkerPlaza = new THREE.Mesh(
      createWorldAlignedCheckerBoxGeometry(cp.minX, cp.maxX, cp.minZ, cp.maxZ, 0.064),
      checkerMat,
    );
    checkerPlaza.position.set((cp.minX + cp.maxX) / 2, 0.032, (cp.minZ + cp.maxZ) / 2);
    checkerPlaza.receiveShadow = true;
    staticGroundGroup.add(checkerPlaza);

    // 2. Raised pedestrian sidewalks hugging Gedung A south & east lobby faces
    const gedungASouthSidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(ss.maxX - ss.minX, 0.08, ss.maxZ - ss.minZ),
      pavingMat,
    );
    gedungASouthSidewalk.position.set((ss.minX + ss.maxX) / 2, 0.04, (ss.minZ + ss.maxZ) / 2);
    gedungASouthSidewalk.receiveShadow = true;
    staticGroundGroup.add(gedungASouthSidewalk);

    const gedungAEastSidewalk = new THREE.Mesh(
      new THREE.BoxGeometry(es.maxX - es.minX, 0.08, es.maxZ - es.minZ),
      pavingMat,
    );
    gedungAEastSidewalk.position.set((es.minX + es.maxX) / 2, 0.04, (es.minZ + es.maxZ) / 2);
    gedungAEastSidewalk.receiveShadow = true;
    staticGroundGroup.add(gedungAEastSidewalk);

    // 3. Crisp sidewalk curb trims framing Gedung A sidewalks against the ceramic plaza
    const curbTrimMat = createPbrStandardMaterial({ kind: 'stoneSlab', color: 0xd4d9dd, repeatX: 6, repeatY: 1, anisotropy: aniso });
    const swSouthCurb = new THREE.Mesh(
      new THREE.BoxGeometry(ss.maxX - ss.minX, 0.11, 0.28),
      curbTrimMat,
    );
    swSouthCurb.position.set((ss.minX + ss.maxX) / 2, 0.055, ss.maxZ - 0.14);
    swSouthCurb.receiveShadow = true;
    const swEastCurb = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.11, es.maxZ - es.minZ),
      curbTrimMat,
    );
    swEastCurb.position.set(es.maxX - 0.14, 0.055, (es.minZ + es.maxZ) / 2);
    swEastCurb.receiveShadow = true;
    staticGroundGroup.add(swSouthCurb, swEastCurb);

    // 4. Neat southern border strip between ceramic plaza edge and front foliage hedge
    const southBorderStrip = new THREE.Mesh(
      new THREE.BoxGeometry(sb.maxX - sb.minX, 0.06, sb.maxZ - sb.minZ),
      pavingMat,
    );
    southBorderStrip.position.set((sb.minX + sb.maxX) / 2, 0.03, (sb.minZ + sb.maxZ) / 2);
    southBorderStrip.receiveShadow = true;
    staticGroundGroup.add(southBorderStrip);

    // 5. Open paved apron along NORTH side of Gedung A seamlessly linking Jalan Melintang Selatan <-> East Ceramic Plaza
    const northApronDepth = GEDUNG_A.minZ - S(26.7);
    const northGedungAApron = new THREE.Mesh(
      new THREE.BoxGeometry(es.maxX - GEDUNG_A.minX, 0.06, northApronDepth),
      pavingMat,
    );
    northGedungAApron.position.set(
      (GEDUNG_A.minX + es.maxX) / 2,
      0.03,
      S(26.7) + northApronDepth / 2,
    );
    northGedungAApron.receiveShadow = true;
    staticGroundGroup.add(northGedungAApron);

    // West walkway serving Car Parking Canopy, Musholla, Direktorat SI, Lab PSI complex, Bangku Batu PSI, Kolam Kura-Kura & USU Press
    const westPaving = new THREE.Mesh(new THREE.BoxGeometry(47.6, 0.044, S(68.0)), pavingMat);
    westPaving.position.set(-46.1, 0.022, S(10.5));
    westPaving.receiveShadow = true;
    staticGroundGroup.add(westPaving);

    // Interlocking pedestrian paving block access ways (NON-ASPAL, zero road markings / zebra crossings)
    const curbBorderMat = createPbrStandardMaterial({ kind: 'stoneSlab', color: 0xa6a298, repeatX: 4, repeatY: 1, anisotropy: aniso });
    for (const way of PEDESTRIAN_ACCESS_WAYS) {
      const pw = way.maxX - way.minX;
      const pd = way.maxZ - way.minZ;
      const pcx = (way.minX + way.maxX) / 2;
      const pcz = (way.minZ + way.maxZ) / 2;
      const blockTex = createPedestrianBlockTexture(aniso, Math.max(1, pw / 2.2), Math.max(1, pd / 2.2));
      const blockMat = new THREE.MeshStandardMaterial({
        map: blockTex,
        normalMap: pedBlockPbr.normalMap,
        normalScale: new THREE.Vector2(1.2, 1.2),
        roughnessMap: pedBlockPbr.roughnessMap,
        roughness: 0.92,
        metalness: 0.0,
      });
      const blockMesh = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.052, pd), blockMat);
      blockMesh.position.set(pcx, 0.054, pcz);
      blockMesh.receiveShadow = true;
      blockMesh.name = way.id;
      blockMesh.userData.isPedestrianPaving = true;
      blockMesh.userData.pavingId = way.id;
      staticGroundGroup.add(blockMesh);

      // Subtle stone curb edging along the two long sides of each paving walkway
      const isHorizontal = pw >= pd;
      if (isHorizontal) {
        for (const sz of [-1, 1]) {
          const curb = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.064, 0.14), curbBorderMat);
          curb.position.set(pcx, 0.058, pcz + sz * (pd / 2 + 0.05));
          curb.receiveShadow = true;
          staticGroundGroup.add(curb);
        }
      } else {
        for (const sx of [-1, 1]) {
          const curb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.064, pd), curbBorderMat);
          curb.position.set(pcx + sx * (pw / 2 + 0.05), 0.058, pcz);
          curb.receiveShadow = true;
          staticGroundGroup.add(curb);
        }
      }
    }

    // North plaza paving apron connecting Checker Plaza cleanly to Jalan Melintang Selatan & Taman Batu
    const na = PLAZA_NORTH_APRON_RECT;
    const plazaNorthApron = new THREE.Mesh(
      new THREE.BoxGeometry(na.maxX - na.minX, 0.052, na.maxZ - na.minZ),
      pavingMat,
    );
    plazaNorthApron.position.set((na.minX + na.maxX) / 2, 0.026, (na.minZ + na.maxZ) / 2);
    plazaNorthApron.receiveShadow = true;
    staticGroundGroup.add(plazaNorthApron);

    // Stepping stone footpath (jalan setapak lempeng batu) across Taman Rumput north of Pendopo connecting to Beringin & Road 5d
    const stoneMat = createPbrStandardMaterial({
      kind: 'stoneSlab',
      color: 0xd0d4d6,
      repeatX: 1.4,
      repeatY: 1.4,
      normalScale: 1.55,
      anisotropy: aniso,
    });
    const steppingStones: Array<[number, number, number, number]> = [
      [30.2, 33.0, 1.35, 0.72],
      [31.0, 31.9, 1.3, 0.72],
      [31.8, 30.8, 1.25, 0.7],
      [32.5, 29.7, 1.25, 0.72],
      [31.4, 28.8, 1.2, 0.7],
      [29.8, 28.2, 1.2, 0.7],
      [28.2, 27.6, 1.15, 0.7],
      [26.6, 27.2, 1.15, 0.7],
      [24.8, 28.6, 1.15, 0.7],
      [23.2, 29.6, 1.15, 0.7],
      [34.2, 31.2, 1.15, 0.68],
      [35.8, 29.6, 1.15, 0.68],
      [33.8, 27.8, 1.15, 0.7],
    ];
    for (const [sx, sz, swStone, sdStone] of steppingStones) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(swStone * 1.55, 0.06, sdStone * 1.55), stoneMat);
      slab.position.set(S(sx), 0.035, S(sz));
      slab.receiveShadow = true;
      staticGroundGroup.add(slab);
    }

    // Wide North Paving Block Lot (Oktagon Plaza + Wifi Corner + Parkiran Mahasiswa + Kantin Ten)
    const northLot = new THREE.Mesh(new THREE.BoxGeometry(S(48.0), 0.048, S(31.0)), pavingMat);
    northLot.position.set(S(8.0), 0.024, S(-39.8));
    northLot.receiveShadow = true;
    staticGroundGroup.add(northLot);

    // Subtle warm ceramic terrace apron for Kantin Ten dining area (very North, facing South onto Parkiran Mahasiswa!)
    const terraceMat = createPbrStandardMaterial({
      kind: 'checkerPlaza',
      color: 0xf4ecdc,
      repeatX: 16,
      repeatY: 8,
      normalScale: 0.85,
      roughness: 0.76,
      anisotropy: aniso,
    });
    const kantinTerrace = new THREE.Mesh(new THREE.BoxGeometry(S(22.0), 0.056, S(10.5)), terraceMat);
    kantinTerrace.position.set(S(15.0), 0.028, S(-47.2));
    kantinTerrace.receiveShadow = true;
    staticGroundGroup.add(kantinTerrace);

    this.scene.add(staticGroundGroup);

    // 3. Front Brick "Fasilkom-TI" Sign Wall & Gate Parking Portals at GATE AWAL
    const signWall = createFasilkomEntrySignWall(castShadow, aniso);
    signWall.position.set(FASILKOM_SIGN_WALL.x, 0, FASILKOM_SIGN_WALL.z);
    signWall.scale.set(1.0, 1.0, 1.0);
    this.scene.add(signWall);

    const portalLeft = createParkingPortal('left', castShadow);
    portalLeft.position.set(S(-14.2), 0, S(46.4));
    const portalRight = createParkingPortal('right', castShadow);
    portalRight.position.set(S(-3.8), 0, S(46.4));
    this.scene.add(portalLeft, portalRight);

    // Flanking brick/concrete gate pillars grounded on stepped concrete plinths cleanly north of the parit
    const gatePlinthMat = createPbrStandardMaterial({ kind: 'stoneSlab', color: 0xa4aab0, repeatX: 1.5, repeatY: 1, anisotropy: aniso });
    const gateBrickMat = createPbrStandardMaterial({ kind: 'redBrick', repeatX: 1.5, repeatY: 2.5, normalScale: 1.5, anisotropy: aniso, weatheringHeight: 0.9 });
    const gateCapMat = createPbrStandardMaterial({ kind: 'charcoalConcrete', repeatX: 1.5, repeatY: 1, anisotropy: aniso });
    [S(-15.2), S(-2.8)].forEach((px) => {
      const gatePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.3, 1.55), gatePlinthMat);
      gatePlinth.position.set(px, 0.14, S(46.85));
      gatePlinth.castShadow = castShadow;
      gatePlinth.receiveShadow = true;
      gatePlinth.userData.isCameraRoof = true;

      const gatePillar = new THREE.Mesh(new THREE.BoxGeometry(1.35, 3.1, 1.35), gateBrickMat);
      gatePillar.position.set(px, 1.8, S(46.85));
      gatePillar.castShadow = castShadow;
      gatePillar.receiveShadow = true;
      gatePillar.userData.isCameraRoof = true;

      const gateCap = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.32, 1.62), gateCapMat);
      gateCap.position.set(px, 3.48, S(46.85));
      gateCap.userData.isCameraRoof = true;
      this.scene.add(gatePlinth, gatePillar, gateCap);
    });

    // 4. Baris Selatan: Gedung B (barat daya), Musholla (tepat utara Gedung B), Gedung A (tenggara-tengah)
    this.scene.add(createGedungAB(GEDUNG_B, 'east', castShadow, aniso));
    this.scene.add(createMusala(MUSALA_BUILDING, castShadow, aniso));
    this.scene.add(createGedungAB(GEDUNG_A, 'west', castShadow, aniso));
    this.scene.add(createCarParkingCanopy(CAR_PARKING_CANOPY, castShadow));

    // 5. Blok Tengah Kolom Barat (Gedung Ditsintek selatan, Gedung E utara) & Kolom Timur (Gedung C selatan, Gedung D utara)
    this.scene.add(createGedungCE(GEDUNG_DITSINTEK, 'west', castShadow, aniso));
    this.scene.add(createGedungCE(GEDUNG_E, 'west', castShadow, aniso));
    this.scene.add(createGedungCE(GEDUNG_C, 'west', castShadow, aniso));

    // Gedung D (Kolom Timur Utara, behind Gedung C — Enterable Bab 3 classroom with corridor awning)
    const gedungD = createGedungDWithClassroom(
      CLASSROOM_BOUNDS,
      GEDUNG_D_BACK_WING,
      GEDUNG_D_EAST_WING,
      CLASSROOM_DESKS,
      TEACHER_DESK,
      castShadow,
      aniso,
    );
    this.scene.add(gedungD.group);
    this.classroomDeskGroups = gedungD.deskGroups;

    // 6. Sisi Barat Blok Tengah: Direktorat Sistem Informasi, Kolam Kura-Kura + Gazebo, SATU Kompleks Lab PSI + Bangunan Pendukung, Bangku Batu Beratap Tenda & USU Press
    this.scene.add(createGedungCE(DIREKTORAT_SI_BUILDING, 'east', castShadow, aniso));
    const pondBuilt = createGazeboPondWithTurtles(GARDEN_POND, GAZEBO_SPEC, castShadow);
    this.scene.add(pondBuilt.group);
    this.turtles = pondBuilt.turtles;
    this.scene.add(createUsuPressKiosk(USU_PRESS_BUILDING, castShadow, aniso));
    this.scene.add(createLabPsiComplex(LAB_PSI_BUILDING, LAB_PSI_ANNEX_BUILDING, castShadow, aniso));
    this.scene.add(createLabPsiSeatingPavilion(LAB_PSI_SEATING_SPEC, castShadow));

    // 7. Tenggara (timur Gedung A): Tiang Bendera, Enterable Pendopo, Tiered Podium, Giant Banyan Tree + Circular Bench
    const flagBuilt = createFlagpole(FLAGPOLE_SPEC, castShadow);
    this.scene.add(flagBuilt.group);
    this.flagGroup = flagBuilt.flagGroup;

    this.scene.add(createPendopo(PENDOPO_SPEC, castShadow, aniso));
    this.scene.add(createTieredPodium(PODIUM_SPEC, castShadow));
    this.scene.add(createGiantBanyanTree(BERINGIN_SPEC, contactShadowTex, castShadow));

    // 8. Utara Blok Tengah: Oktagon (tepat utara Gedung D), Wifi Corner (sisi barat Parkiran), Pos Satpam, Parkiran Mahasiswa, Kantin Ten!
    this.scene.add(createWifiCornerOctagon(WIFI_CORNER_SPEC, OCTAGON_SPEC, castShadow, aniso));
    this.scene.add(createGuardPost(GUARD_POST, castShadow, aniso));
    this.scene.add(createMotorcycleLot(MOTORCYCLE_ROWS, castShadow));
    this.scene.add(createKantin10KV(CANTEEN_STALL, castShadow, aniso));

    // Subtle covered walkway linking Gedung B <-> Musholla (aligned with building centers)
    this.scene.add(createCoveredWalkway(S(-20.4), S(30.6), S(32.5), S(2.2), castShadow));

    for (const t of CANTEEN_TABLES) {
      const table = createCanteenTable(
        t.umbrellaColor,
        castShadow,
        t.id === 'ct2' ? 'MEJA 4' : undefined,
      );
      table.position.set(t.x, 0, t.z);
      this.scene.add(table);
    }

    // 9. Garden Benches in Taman Lempeng Batu beside Pendopo
    for (const b of GARDEN_BENCHES) {
      const bench = createGardenBench(castShadow);
      bench.position.set(b.x, 0, b.z);
      bench.rotation.y = b.rotationY;
      this.scene.add(bench);
      this.gardenBenchGroups.set(b.id, bench);
    }

    // 10. General Green Trash Bins (Kantin Ten, Pendopo/Taman, Gedung D Corridor, Gate)
    for (const binSpec of GENERAL_BINS) {
      const { group, highlightRing } = createGeneralBin(castShadow);
      group.position.set(binSpec.x, 0, binSpec.z);
      group.rotation.y = binSpec.rotationY;
      this.scene.add(group);
      this.binRings.set(binSpec.id, highlightRing);
    }

    // 11. Drop Targets (Tray Rack at Kantin Ten & Lost-Found Boxes)
    for (const target of DROP_TARGETS) {
      if (target.kind === 'tray_rack') {
        const { group, highlightRing } = createTrayRack(castShadow);
        group.position.set(target.x, 0, target.z);
        group.rotation.y = target.rotationY;
        this.scene.add(group);
        this.dropTargetRings.set(target.id, highlightRing);
      } else if (target.kind === 'lost_found_box') {
        const { group, highlightRing } = createLostFoundBox(castShadow);
        group.position.set(target.x, 0, target.z);
        group.rotation.y = target.rotationY;
        this.scene.add(group);
        this.dropTargetRings.set(target.id, highlightRing);
      }
    }

    // 12. Tall Palm Row near Gedung D + Tropical Campus Trees
    for (const treeSpec of CAMPUS_TREES) {
      const tree =
        treeSpec.variant === 'palm'
          ? createPalmTree(treeSpec.scale, contactShadowTex, castShadow)
          : createTree(treeSpec.variant, treeSpec.scale, contactShadowTex, castShadow);
      tree.position.set(treeSpec.x, 0, treeSpec.z);
      this.scene.add(tree);
    }

    for (const lampSpec of CAMPUS_LAMPS) {
      const lamp = createLampPost(castShadow);
      lamp.position.set(lampSpec.x, 0, lampSpec.z);
      this.scene.add(lamp);
    }

    // Readable intersection directional signposts ("Kantin Ten", "Pendopo", "Gedung D", "Parkiran", "Gerbang")
    for (const signSpec of WAYFINDING_SIGNPOSTS) {
      const blades = signSpec.blades.map((b) => ({
        label: b.label,
        angleY: Math.atan2(-(b.targetZ - signSpec.z), b.targetX - signSpec.x),
        colorHex: b.colorHex,
      }));
      const post = createWayfindingSignpost(blades, castShadow, aniso);
      post.position.set(signSpec.x, 0, signSpec.z);
      this.scene.add(post);
    }

    // Palang Pintu Gedung Ditsintek (kotak mesin kuning/oranye, lengan palang horizontal putih-merah, 5 bollard kuning & rantai melengkung)
    const ditsintekBarrier = createDitsintekBarrierGate(DITSINTEK_BARRIER_SPEC, castShadow);
    this.scene.add(ditsintekBarrier);

    // 13. Purple Leaf Shrubs, Trimmed Hedges & White Planter Pots
    for (const s of CAMPUS_SHRUBS) {
      const shrub = createShrub(s.kind, s.scale, castShadow, aniso);
      shrub.position.set(s.x, 0, s.z);
      this.scene.add(shrub);
    }
    for (const p of WHITE_PLANTERS) {
      const pot = createWhitePlanter(castShadow);
      pot.position.set(p.x, 0, p.z);
      this.scene.add(pot);
    }

    // Reactive campus flower clusters in Taman Lempeng Batu, Kolam Kura-Kura & Kantin Ten border
    const flowerPositions: Array<[number, number, number]> = [
      [35.4, 32.8, 0xd46a52],
      [29.6, 32.6, 0xe0a42c],
      [34.6, 27.6, 0xca6c86],
      [27.4, 28.0, 0xe58d58],
      [24.2, 31.8, 0xe8c44a],
      [18.2, 26.8, 0x62a8bd],
      [-16.4, -3.5, 0xd46a52],
      [-16.4, -9.8, 0xe0a42c],
      [-24.2, -2.6, 0xca6c86],
      [6.4, -44.2, 0xe58d58],
      [6.4, -49.6, 0xe8c44a],
      [24.4, -49.2, 0xd46a52],
    ];
    for (const [fx, fz, hex] of flowerPositions) {
      const cluster = createFlowerCluster(hex);
      cluster.position.set(S(fx), 0, S(fz));
      cluster.scale.setScalar(0.35);
      cluster.userData.isCameraIgnored = true;
      cluster.userData.noGtao = true;
      this.scene.add(cluster);
      this.flowers.push(cluster);
    }

    // 13b. Photorealistic 3D Instanced Tropical Lawn Grass, Canopy Volumetric Sunbeams & Sunlit Dust Motes
    this.grassFieldRig = createCampusGrassField();
    this.grassFieldRig.setCleanlinessTint(this.grassMat.color);
    this.scene.add(this.grassFieldRig.mesh);

    this.sunbeamsRig = createVolumetricSunbeams();
    this.sunbeamsRig.update(
      this.skyRig.currentPreset.sunDirection,
      this.skyRig.currentPreset.sunGlowColor,
      this.currentTimeOfDay,
      0,
    );
    this.scene.add(this.sunbeamsRig.group);

    this.dustMotesRig = createSunlitDustMotes(260);
    this.scene.add(this.dustMotesRig.points);

    // 14. SYSTEMIC registration of ALL static campus geometry for camera sphere-cast collision & strictly localized fading.
    // POLICY: Solid buildings & hedges NEVER fade or turn transparent/white; the camera arm pulls in smoothly instead.
    // ONLY true overhead canopies/classroom corridor glass and individual small/slender props strictly between camera & player fade locally.
    this.scene.updateMatrixWorld(true);
    this.cameraWalls = [];
    this.cameraThinWalls = [];
    this.cameraRoofs = [];
    this.cameraRoofMeshes = [];
    this.cameraOccluders = [];
    this.cameraOccluderMeshes = [];
    this.meshToOccluderIdx.clear();

    const registeredRoofMeshes = new Set<THREE.Object3D>();
    const registeredThinPropMeshes = new Set<THREE.Object3D>();
    const highlightRingSet = new Set<THREE.Object3D>([
      ...this.binRings.values(),
      ...this.dropTargetRings.values(),
    ]);

    const isIgnoredHierarchy = (obj: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur.userData?.isCameraIgnored || highlightRingSet.has(cur)) return true;
        cur = cur.parent;
      }
      return false;
    };

    const hasBuildingAncestor = (obj: THREE.Object3D): boolean => {
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur.userData?.isOccludingBuilding) return true;
        cur = cur.parent;
      }
      return false;
    };

    const tempBox = new THREE.Box3();
    const tempSize = new THREE.Vector3();

    // Pass A: Register ONLY true overhead roofs/canopies (minY >= 2.0) and Gedung D classroom glass/corridor partition.
    this.scene.traverse((obj) => {
      if (isIgnoredHierarchy(obj)) return;
      if (!(obj instanceof THREE.Mesh)) return;
      if (!obj.userData?.isCameraRoof) return;
      if (!(obj.material instanceof THREE.MeshStandardMaterial)) return;

      tempBox.setFromObject(obj);
      if (tempBox.isEmpty()) return;
      tempBox.getSize(tempSize);

      const isOverheadRoof = tempBox.min.y >= 2.0;
      const isClassroomCorridorPartition =
        tempBox.min.x >= CLASSROOM_BOUNDS.minX - 1.0 &&
        tempBox.max.x <= CLASSROOM_BOUNDS.maxX + 1.0 &&
        tempBox.min.z >= CLASSROOM_BOUNDS.minZ - 1.0 &&
        tempBox.max.z <= CLASSROOM_BOUNDS.maxZ + 5.0 &&
        tempBox.max.y >= 1.0;

      if (!isOverheadRoof && !isClassroomCorridorPartition) return;

      const baseRoofMat = obj.material;
      const clonedMat = baseRoofMat.clone();
      if (baseRoofMat.userData?.foliageShaderOpts) {
        applyFoliageRealismShader(clonedMat, baseRoofMat.userData.foliageShaderOpts);
      }
      obj.material = clonedMat;
      this.cameraRoofs.push({
        mesh: obj,
        mat: clonedMat,
        box: tempBox.clone(),
        currentOpacity: 1,
      });
      this.cameraRoofMeshes.push(obj);
      registeredRoofMeshes.add(obj);
    });

    // Pass B: Register ONLY small/localized individual props for strict sightline-only per-object fade
    const registerLocalPropNode = (rootObj: THREE.Object3D) => {
      if (isIgnoredHierarchy(rootObj)) return;
      if (rootObj instanceof THREE.Light) return;
      if (hasBuildingAncestor(rootObj)) return;

      const rootBox = new THREE.Box3().setFromObject(rootObj);
      if (rootBox.isEmpty()) return;
      rootBox.getSize(tempSize);

      const footprint = Math.max(tempSize.x, tempSize.z);
      if (footprint > 7.8 || rootBox.max.y <= 0.34) return;
      if (rootBox.max.y <= 2.15 && footprint > 3.2) return;

      const oIdx = this.cameraOccluders.length;
      const oMeshes: THREE.Object3D[] = [];
      const oMats: Array<THREE.MeshStandardMaterial | THREE.MeshBasicMaterial> = [];
      const matMap = new Map<
        THREE.Material,
        THREE.MeshStandardMaterial | THREE.MeshBasicMaterial
      >();
      const groupBox = new THREE.Box3();

      rootObj.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        if (child instanceof THREE.InstancedMesh) return;
        if (isIgnoredHierarchy(child)) return;
        if (registeredRoofMeshes.has(child) || registeredThinPropMeshes.has(child)) return;

        const baseMat = child.material;
        if (Array.isArray(baseMat)) return;
        if (baseMat.transparent && !baseMat.depthWrite) return;

        tempBox.setFromObject(child);
        if (tempBox.isEmpty()) return;
        tempBox.getSize(tempSize);
        if (tempBox.max.y <= 0.34 && tempSize.y <= 0.32) return;

        if (
          baseMat instanceof THREE.MeshStandardMaterial ||
          baseMat instanceof THREE.MeshBasicMaterial
        ) {
          let cloned = matMap.get(baseMat);
          if (!cloned) {
            cloned = baseMat.clone();
            if (
              cloned instanceof THREE.MeshStandardMaterial &&
              baseMat.userData?.foliageShaderOpts
            ) {
              applyFoliageRealismShader(cloned, baseMat.userData.foliageShaderOpts);
            }
            matMap.set(baseMat, cloned);
            oMats.push(cloned);
          }
          child.material = cloned;
          oMeshes.push(child);
          this.cameraOccluderMeshes.push(child);
          this.meshToOccluderIdx.set(child, oIdx);
          registeredThinPropMeshes.add(child);
          groupBox.union(tempBox);
        }
      });

      if (oMeshes.length > 0 && !groupBox.isEmpty()) {
        this.cameraOccluders.push({
          group: rootObj,
          meshes: oMeshes,
          mats: oMats,
          box: groupBox,
          currentOpacity: 1,
        });
      }
    };

    for (const topChild of this.scene.children) {
      if (isIgnoredHierarchy(topChild) || topChild instanceof THREE.Light) continue;
      if (hasBuildingAncestor(topChild)) continue;

      const topBox = new THREE.Box3().setFromObject(topChild);
      if (!topBox.isEmpty()) {
        topBox.getSize(tempSize);
        if (Math.max(tempSize.x, tempSize.z) > 7.8 && topChild instanceof THREE.Group) {
          topChild.traverse((sub) => {
            if (!(sub instanceof THREE.Mesh)) return;
            if (!sub.userData?.isCameraRoof) return;
            if (registeredRoofMeshes.has(sub) || registeredThinPropMeshes.has(sub)) return;
            tempBox.setFromObject(sub);
            if (tempBox.isEmpty()) return;
            tempBox.getSize(tempSize);
            if (Math.max(tempSize.x, tempSize.z) <= 1.25 && tempBox.max.y > 0.8) {
              registerLocalPropNode(sub);
            }
          });
          continue;
        }
      }
      registerLocalPropNode(topChild);
    }

    // Pass C: Populate camera collision mesh pools
    this.scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (obj instanceof THREE.InstancedMesh) return;
      if (isIgnoredHierarchy(obj)) return;
      const mat = obj.material;
      if (!Array.isArray(mat) && mat.transparent && !mat.depthWrite) return;

      if (registeredRoofMeshes.has(obj)) return;

      if (registeredThinPropMeshes.has(obj)) {
        this.cameraThinWalls.push(obj);
        return;
      }

      if (obj.userData?.isCameraWall || hasBuildingAncestor(obj)) {
        tempBox.setFromObject(obj);
        if (!tempBox.isEmpty() && tempBox.max.y > 0.32) {
          this.cameraWalls.push(obj);
        }
        return;
      }

      // Only large, solid non-prop barriers (e.g. tall hedges/brick walls) enter cameraWalls;
      // smaller props/tables/vehicles/pavilion pillars are handled cleanly by analytic volumes + thin-prop lens guard.
      tempBox.setFromObject(obj);
      if (tempBox.isEmpty()) return;
      tempBox.getSize(tempSize);
      const meshFootprint = Math.max(tempSize.x, tempSize.z);
      if (tempBox.max.y >= 1.2 && tempSize.y >= 0.85 && meshFootprint >= 2.2) {
        this.cameraWalls.push(obj);
      } else if (tempBox.max.y > 0.34 && (tempSize.y > 0.25 || tempBox.min.y > 0.3)) {
        this.cameraThinWalls.push(obj);
      }
    });
  }

  private buildStoryCast(
    contactShadowTex: THREE.CanvasTexture,
    castShadow: boolean,
  ): void {
    const meja4 = CANTEEN_TABLES[0];
    const ownerDrop = DROP_TARGETS[1];
    const bench1 = GARDEN_BENCHES[0];

    // Bima at Kantin Ten Meja 4
    this.bimaRig = createStudentCharacter({
      shirtHex: 0xb4552d,
      pantsHex: 0x2c343b,
      hairHex: 0x1e1916,
      backpackHex: 0x3b4e5c,
      contactShadowTex,
      castShadow,
      prop: 'cup',
    });
    this.bimaRig.group.position.set(meja4.x, 0, meja4.z + 1.65);
    this.bimaRig.group.rotation.y = Math.PI;
    this.scene.add(this.bimaRig.group);

    // Bu Tini at Kantin Ten counter
    this.buTiniRig = createStudentCharacter({
      shirtHex: 0x8c5327,
      pantsHex: 0x3b2f28,
      hairHex: 0x261d17,
      contactShadowTex,
      castShadow,
      prop: 'apron',
    });
    this.buTiniRig.group.position.set(
      CANTEEN_STALL.x - 1.4,
      0,
      CANTEEN_STALL.z + CANTEEN_STALL.depth * 0.5 + 0.95,
    );
    this.buTiniRig.group.rotation.y = 0;
    this.scene.add(this.buTiniRig.group);

    // Nadia inside Pendopo (visible from checkerboard plaza, triggers Bab 2 when approached)
    this.nadiaRig = createStudentCharacter({
      shirtHex: 0x2b6270,
      pantsHex: 0x2d3740,
      hairHex: 0x231a15,
      backpackHex: 0xc2935c,
      contactShadowTex,
      castShadow,
      prop: 'tumbler',
    });
    this.nadiaRig.group.position.set(PENDOPO_NADIA_GOAL.x, 0, PENDOPO_NADIA_GOAL.z);
    this.nadiaRig.group.rotation.y = -Math.PI * 0.5;
    this.scene.add(this.nadiaRig.group);

    // Pak Darman near Giant Banyan & Taman Lempeng Batu
    this.pakDarmanRig = createStudentCharacter({
      shirtHex: 0x4b5e6b,
      pantsHex: 0x2c3338,
      hairHex: 0x474542,
      contactShadowTex,
      castShadow,
      prop: 'broom',
      hasCap: true,
    });
    this.pakDarmanRig.group.position.set(BERINGIN_SPEC.x + 5.2, 0, BERINGIN_SPEC.z + 2.0);
    this.pakDarmanRig.group.rotation.y = -0.85;
    this.scene.add(this.pakDarmanRig.group);

    // Owner NPC in Kantin Ten waiting near Meja Sebelah for left-behind blue tumbler
    this.kantinOwnerRig = createStudentCharacter({
      shirtHex: 0x2b6270,
      pantsHex: 0x2c343b,
      hairHex: 0x261d17,
      backpackHex: 0xd99b26,
      contactShadowTex,
      castShadow,
    });
    this.kantinOwnerRig.group.position.set(ownerDrop.x, 0, ownerDrop.z);
    this.kantinOwnerRig.group.rotation.y = -Math.PI * 0.5;
    this.scene.add(this.kantinOwnerRig.group);

    // Oren the campus orange cat
    this.orenRig = createOrangeCat(contactShadowTex);
    this.orenRig.group.position.set(meja4.x - 0.65, 0.84, meja4.z);
    this.orenRig.group.rotation.y = 0.6;
    this.scene.add(this.orenRig.group);

    // Payoff happy students at Kantin Ten Meja 4
    const k1 = createStudentCharacter({
      shirtHex: 0x5c7c8a,
      pantsHex: 0x2f3740,
      hairHex: 0x1e1916,
      backpackHex: 0x9c6644,
      contactShadowTex,
      castShadow,
    });
    k1.group.position.set(meja4.x - 0.3, -0.18, meja4.z - 0.85);
    k1.leftLeg.rotation.x = -Math.PI * 0.45;
    k1.rightLeg.rotation.x = -Math.PI * 0.45;
    k1.group.visible = false;

    const k2 = createStudentCharacter({
      shirtHex: 0x8f5b6b,
      pantsHex: 0x2a333b,
      hairHex: 0x2c2018,
      backpackHex: 0xd99b26,
      contactShadowTex,
      castShadow,
    });
    k2.group.position.set(meja4.x + 0.3, -0.18, meja4.z + 0.85);
    k2.group.rotation.y = Math.PI;
    k2.leftLeg.rotation.x = -Math.PI * 0.45;
    k2.rightLeg.rotation.x = -Math.PI * 0.45;
    k2.group.visible = false;
    this.kantinStudents = [k1, k2];
    this.scene.add(k1.group, k2.group);

    // Payoff happy students at Pendopo & Beringin
    const t1 = createStudentCharacter({
      shirtHex: 0x567d5b,
      pantsHex: 0x2c343b,
      hairHex: 0x221a15,
      backpackHex: 0xb4552d,
      contactShadowTex,
      castShadow,
    });
    t1.group.position.set(bench1.x, -0.18, bench1.z - 0.35);
    t1.group.rotation.y = -Math.PI * 0.15;
    t1.leftLeg.rotation.x = -Math.PI * 0.45;
    t1.rightLeg.rotation.x = -Math.PI * 0.45;
    t1.group.visible = false;

    const t2 = createStudentCharacter({
      shirtHex: 0xc28a3e,
      pantsHex: 0x2f3740,
      hairHex: 0x1e1916,
      backpackHex: 0x2b6270,
      contactShadowTex,
      castShadow,
    });
    t2.group.position.set(BERINGIN_SPEC.x + 4.0, -0.18, BERINGIN_SPEC.z + 1.5);
    t2.group.rotation.y = Math.PI * 0.28;
    t2.leftLeg.rotation.x = -Math.PI * 0.45;
    t2.rightLeg.rotation.x = -Math.PI * 0.45;
    t2.group.visible = false;
    this.tamanStudents = [t1, t2];
    this.scene.add(t1.group, t2.group);

    // Payoff next-class students entering Gedung D classroom through the south corridor doorway
    const c1 = createStudentCharacter({
      shirtHex: 0x4b6e82,
      pantsHex: 0x2a333b,
      hairHex: 0x1e1916,
      backpackHex: 0x2f5d3a,
      contactShadowTex,
      castShadow,
    });
    c1.group.position.set(S(11.4) - 0.9, 0.12, -10.4);
    c1.group.rotation.y = Math.PI * 0.5;
    c1.group.visible = false;

    const c2 = createStudentCharacter({
      shirtHex: 0x9c6b4e,
      pantsHex: 0x2c343b,
      hairHex: 0x2b1e16,
      backpackHex: 0xd99b26,
      contactShadowTex,
      castShadow,
    });
    c2.group.position.set(S(11.4) + 0.9, 0.12, -10.8);
    c2.group.rotation.y = Math.PI * 0.5;
    c2.group.visible = false;
    this.kelasStudents = [c1, c2];
    this.scene.add(c1.group, c2.group);
  }

  private buildDropTargetRingsForNpcs(): void {
    for (const target of DROP_TARGETS) {
      if (target.kind !== 'owner_npc') continue;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 0.86, 24),
        new THREE.MeshBasicMaterial({
          color: 0xd99b26,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(target.x, 0.04, target.z);
      this.scene.add(ring);
      this.dropTargetRings.set(target.id, ring);
    }
  }

  private buildBirds(): void {
    const configs = [
      { orbitRadius: S(20), orbitSpeed: 0.24, baseHeight: 28.5, phase: 0, centerX: S(12), centerZ: S(14) },
      { orbitRadius: S(23), orbitSpeed: 0.2, baseHeight: 31.0, phase: 2.2, centerX: S(-4), centerZ: S(-18) },
    ];
    for (const cfg of configs) {
      const bird = createBird(cfg);
      this.scene.add(bird.group);
      this.birds.push(bird);
    }
  }

  private buildButterflies(): void {
    const colors = [0xe6a817, 0xd46a52, 0xfffdf5, 0x62a8bd, 0xe8c44a];
    for (let i = 0; i < 5; i++) {
      const bf = createButterfly({
        centerX: S(22 + i * 2.6),
        centerZ: S(28.5 + (i % 3) * 2.2),
        radius: 1.9 + (i % 2) * 1.1,
        phase: i * 1.3,
        speed: 1.1 + (i % 3) * 0.25,
        colorHex: colors[i],
      });
      bf.group.visible = false;
      this.scene.add(bf.group);
      this.butterflies.push(bf);
    }
  }

  private buildFallingLeaves(): void {
    const leafGeo = new THREE.PlaneGeometry(0.22, 0.14);
    const colors = [0x3e6b34, 0x6a9650, 0xd99b26, 0xa6533c];
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(leafGeo, mat);
      const x = S(16) + Math.random() * S(18);
      const y = 4.2 + Math.random() * 8.0;
      const z = S(26) + Math.random() * S(14);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      this.leaves.push({
        mesh,
        x,
        y,
        z,
        vx: (Math.random() - 0.5) * 0.65,
        vy: -0.55 - Math.random() * 0.45,
        vz: (Math.random() - 0.5) * 0.65,
        rotSpeed: 1.2 + Math.random() * 1.6,
      });
    }
  }

  private rebuildOutdoorEnvironment(): void {
    const preset = this.skyRig.currentPreset;
    const prevRT = this.skyEnvRT;
    this.skyEnvRT = createOutdoorSkyEnvironment(this.renderer, preset);
    this.scene.environment = this.skyEnvRT.texture;
    prevRT?.dispose();

    SHARED_REALISM_UNIFORMS.uSunDir.value
      .set(preset.sunDirection.x, preset.sunDirection.y, preset.sunDirection.z)
      .normalize();
    SHARED_REALISM_UNIFORMS.uSunColor.value.setHex(preset.sunLightColor);
    SHARED_REALISM_UNIFORMS.uSkyColor.value.setHex(preset.midSkyColor);
  }

  public getGraphicsQuality(): GraphicsQuality {
    return this.graphicsQuality;
  }

  public setGraphicsQuality(quality: GraphicsQuality, skipPersist = false): void {
    this.graphicsQuality = quality;
    if (!skipPersist) {
      saveGraphicsQuality(quality);
    }
    SHARED_REALISM_UNIFORMS.uRealismLevel.value = qualityToNumericLevel(quality);

    // Pixel ratio scaling per tier
    const maxDpr =
      quality === 'low'
        ? 1.0
        : this.isSoftwareGl
          ? 1.0
          : this.isMobile
            ? quality === 'ultra'
              ? 1.5
              : 1.25
            : quality === 'ultra'
              ? 2.0
              : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.renderer.setPixelRatio(dpr);

    // Dynamic shadow toggle + resolution scaling (Ultra enables sharp sun shadows even in software preview!)
    const enableShadows = quality !== 'low' && !(this.isMobile && quality === 'medium');
    this.castShadow = enableShadows;
    this.renderer.shadowMap.enabled = enableShadows;
    this.sunLight.castShadow = enableShadows;
    if (enableShadows) {
      const targetRes =
        quality === 'ultra'
          ? this.isSoftwareGl || this.isMobile
            ? 2048
            : 4096
          : quality === 'high'
            ? this.isSoftwareGl || this.isMobile
              ? 1024
              : 2048
            : 1024;
      if (this.shadowMapRes !== targetRes || !this.sunLight.shadow.map) {
        this.shadowMapRes = targetRes;
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
        this.sunLight.shadow.mapSize.set(targetRes, targetRes);
      }
      this.sunLight.shadow.needsUpdate = true;
    }

    // 3D Instanced Grass density
    const grassRatio =
      quality === 'ultra' ? 1.0 : quality === 'high' ? 0.65 : quality === 'medium' ? 0.35 : 0.0;
    this.grassFieldRig?.setDensityRatio(grassRatio);

    // Atmospheric volumetric shafts & sunlit dust motes
    const showFx = (quality === 'ultra' || quality === 'high') && this.devCamMode !== 'topdown';
    if (this.sunbeamsRig) this.sunbeamsRig.group.visible = showFx;
    if (this.dustMotesRig) this.dustMotesRig.points.visible = showFx && quality === 'ultra';

    // Post-processing (GTAO + Bloom + Cinematic Grade)
    this.postProcessor?.setQuality(quality);
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.postProcessor?.setSize(width, height, dpr);
  }

  public setTimeOfDay(mood: TimeOfDay, force = false): void {
    if (!force && this.currentTimeOfDay === mood) return;
    this.currentTimeOfDay = mood;
    const preset = applySkyLightingPreset(
      this.skyRig,
      mood,
      this.scene,
      this.sunLight,
      this.hemiLight,
    );
    this.rebuildOutdoorEnvironment();
    this.postProcessor?.syncMood(mood);
    this.sunbeamsRig?.update(preset.sunDirection, preset.sunGlowColor, mood, this.ditchWaterTime);
  }

  public syncWorldTasks(
    trashItems: TrashItemState[],
    wipeTasks: WipeTaskState[],
    tidyTasks: TidyTaskState[],
    returnItems: ReturnItemState[],
  ): void {
    this.trashStates.clear();
    this.wipeStates.clear();
    this.tidyStates.clear();
    this.returnStates.clear();
    this.carriedItems = [];
    this.carriedReturnItem = null;

    const flyGeo = new THREE.SphereGeometry(0.036, 5, 5);
    const flyMat = new THREE.MeshBasicMaterial({ color: 0x1e2420 });

    const showMissionObjects =
      this.transitTarget === null &&
      (this.chapterId === 'chapter1' ||
        this.chapterId === 'chapter2' ||
        this.chapterId === 'chapter3');

    // 1. Trash items
    for (const item of trashItems) {
      this.trashStates.set(item.id, item);
      if (item.status === 'carried') {
        this.carriedItems.push(item);
      }

      let entry = this.trashMeshes.get(item.id);
      if (!entry) {
        const created = createTrashMesh(item);
        created.group.position.set(item.x, item.y, item.z);
        this.scene.add(created.group);
        entry = { ...created, spec: item };
        this.trashMeshes.set(item.id, entry);

        for (let f = 0; f < 2; f++) {
          const flyMesh = new THREE.Mesh(flyGeo, flyMat);
          this.scene.add(flyMesh);
          this.flies.push({
            mesh: flyMesh,
            trashId: item.id,
            angle: Math.random() * Math.PI * 2,
            speed: 3.0 + Math.random() * 2.0,
            radius: 0.22 + f * 0.14,
            heightOffset: 0.28 + f * 0.14,
          });
        }
      } else {
        entry.group.position.set(item.x, item.y, item.z);
        entry.spec = item;
      }

      entry.group.visible =
        showMissionObjects &&
        item.status === 'world' &&
        item.missionIndex === this.activeMissionIndex;
    }

    // 2. Wipe tasks
    for (const task of wipeTasks) {
      this.wipeStates.set(task.id, task);
      let entry = this.wipeMeshes.get(task.id);
      if (!entry) {
        const created = createWipeVisual(task.kind);
        created.group.position.set(task.x, task.y, task.z);
        this.scene.add(created.group);
        entry = { ...created, spec: task };
        this.wipeMeshes.set(task.id, entry);
      } else {
        entry.spec = task;
      }

      const visible =
        showMissionObjects &&
        !task.done &&
        task.missionIndex === this.activeMissionIndex;
      entry.group.visible = visible;
      if (task.done) {
        entry.fadeMaterial.opacity = 0;
        if (this.activeWipeTaskId === task.id) {
          this.activeWipeTaskId = null;
          this.wipeProgress = 0;
        }
      } else if (this.activeWipeTaskId !== task.id) {
        entry.fadeMaterial.opacity = 1;
      }
    }

    // 3. Tidy tasks
    for (const task of tidyTasks) {
      this.tidyStates.set(task.id, task);
      let entry = this.tidyVisuals.get(task.id);
      if (!entry) {
        if (task.benchId && this.gardenBenchGroups.has(task.benchId)) {
          const benchGroup = this.gardenBenchGroups.get(task.benchId)!;
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.95, 1.15, 22),
            new THREE.MeshBasicMaterial({
              color: 0xd99b26,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.72,
            }),
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(task.x, 0.04, task.z);
          this.scene.add(ring);
          entry = {
            group: benchGroup,
            ring,
            spec: task,
            animT: task.done ? 1 : 0,
            isWorldFurniture: true,
          };
        } else if (task.deskId && this.classroomDeskGroups.has(task.deskId)) {
          const deskGroup = this.classroomDeskGroups.get(task.deskId)!;
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.85, 1.05, 22),
            new THREE.MeshBasicMaterial({
              color: 0xd99b26,
              side: THREE.DoubleSide,
              transparent: true,
              opacity: 0.72,
            }),
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(task.x, CLASSROOM_BOUNDS.floorY + 0.1, task.z);
          this.scene.add(ring);
          entry = {
            group: deskGroup,
            ring,
            spec: task,
            animT: task.done ? 1 : 0,
            isWorldFurniture: true,
          };
        } else {
          const created = createTidyProp(task.kind, this.castShadow);
          created.group.position.set(task.x, task.y, task.z);
          created.group.rotation.y = task.messyRotY;
          created.group.rotation.z = task.messyTiltZ ?? 0;
          this.scene.add(created.group);
          entry = {
            group: created.group,
            ring: created.ring,
            spec: task,
            animT: task.done ? 1 : 0,
            isWorldFurniture: false,
          };
        }
        this.tidyVisuals.set(task.id, entry);
      } else {
        entry.spec = task;
        if (!task.done) {
          entry.animT = 0;
        }
      }

      const ringActive =
        showMissionObjects &&
        !task.done &&
        task.missionIndex === this.activeMissionIndex;
      entry.ring.visible = ringActive;
      this.applyTidyTransform(entry);
    }

    // 4. Returnable items
    for (const item of returnItems) {
      this.returnStates.set(item.id, item);
      if (item.status === 'carried') {
        this.carriedReturnItem = item;
      }

      let entry = this.returnMeshes.get(item.id);
      if (!entry) {
        const created = createReturnItemMesh(item.kind);
        created.group.position.set(item.x, item.y, item.z);
        this.scene.add(created.group);
        entry = { ...created, spec: item };
        this.returnMeshes.set(item.id, entry);
      } else {
        entry.group.position.set(item.x, item.y, item.z);
        entry.spec = item;
      }

      entry.group.visible =
        showMissionObjects &&
        item.status === 'world' &&
        item.missionIndex === this.activeMissionIndex;
    }

    // 5. Player held indicator
    const mat = this.playerRig.heldIndicator.material as THREE.MeshStandardMaterial;
    if (this.carriedReturnItem) {
      mat.color.setHex(0xd99b26);
      this.playerRig.heldIndicator.visible = true;
    } else if (this.carriedItems.length > 0) {
      mat.color.setHex(0x2f5d3a);
      this.playerRig.heldIndicator.visible = true;
    } else {
      this.playerRig.heldIndicator.visible = false;
    }
  }

  private applyTidyTransform(entry: {
    group: THREE.Group;
    spec: TidyTaskSpec;
    animT: number;
  }): void {
    const t = entry.animT;
    const smooth = t * t * (3 - 2 * t);
    entry.group.position.set(
      THREE.MathUtils.lerp(entry.spec.x, entry.spec.targetX, smooth),
      THREE.MathUtils.lerp(entry.spec.y, entry.spec.targetY, smooth),
      THREE.MathUtils.lerp(entry.spec.z, entry.spec.targetZ, smooth),
    );
    entry.group.rotation.y = THREE.MathUtils.lerp(
      entry.spec.messyRotY,
      entry.spec.tidyRotY,
      smooth,
    );
    entry.group.rotation.z = THREE.MathUtils.lerp(
      entry.spec.messyTiltZ ?? 0,
      0,
      smooth,
    );
  }

  public teleportPlayerTo(x: number, z: number, yaw = 0): void {
    const bound = WORLD_BOUND - 1.5;
    this.playerX = Math.max(-bound, Math.min(bound, x));
    this.playerZ = Math.max(-bound, Math.min(bound, z));
    this.playerYaw = yaw;
    this.camYaw = yaw;
    this.cameraSnapNext = true;
    this.playerRig.group.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.group.rotation.y = this.playerYaw;
    if (this.phase === 'playing' && this.devCamMode === 'off') {
      this.updateGameplayCamera(0.016);
    }
    this.updateProximityAndGuide();
    this.emitHudSnapshot();
  }

  public setDevMapOverlayOpen(open: boolean): void {
    this.devMapOverlayOpen = open;
    if (open) {
      this.keys.clear();
      this.isPointerDragging = false;
      this.cameraPointerId = null;
      this.mobileActionHeld = false;
    }
  }

  public setDevCameraMode(mode: DevCameraMode): void {
    const prevMode = this.devCamMode;
    this.devCamMode = mode;
    this.keys.clear();
    this.isPointerDragging = false;
    this.cameraPointerId = null;

    if (mode === 'off') {
      this.camera.far = 880;
      this.camera.updateProjectionMatrix();
      this.setTimeOfDay(this.currentTimeOfDay, true);
      this.cameraSnapNext = true;
      return;
    }

    this.camera.far = 1400;
    this.camera.updateProjectionMatrix();
    this.scene.fog = null;
    // Keep all buildings & roofs 100% opaque and visible in Dev 3D camera views
    this.updateCameraRoofFades(1.0, false);

    if (mode === 'topdown') {
      this.freeCamPos.set(S(2), 340, 0);
      this.freeCamYaw = 0;
      this.freeCamPitch = -Math.PI / 2 + 0.002;
    } else if (prevMode === 'off') {
      this.freeCamPos.set(
        THREE.MathUtils.clamp(this.playerX, -220, 220),
        48,
        THREE.MathUtils.clamp(this.playerZ + 46, -210, 240),
      );
      this.freeCamYaw = 0;
      this.freeCamPitch = -0.54;
      this.freeCamSpeed = 72;
    } else if (prevMode === 'topdown') {
      this.freeCamPos.y = Math.min(this.freeCamPos.y, 110);
      this.freeCamPitch = -0.68;
    }

    this.applyDevCameraTransform();
  }

  public getDevCameraTelemetry(): DevCameraTelemetry {
    return {
      mode: this.devCamMode,
      x: Number(this.freeCamPos.x.toFixed(2)),
      y: Number(this.freeCamPos.y.toFixed(2)),
      z: Number(this.freeCamPos.z.toFixed(2)),
      yaw: Number(((this.freeCamYaw * 180) / Math.PI).toFixed(1)),
      pitch: Number(((this.freeCamPitch * 180) / Math.PI).toFixed(1)),
      speed: Number(this.freeCamSpeed.toFixed(1)),
    };
  }

  private applyDevCameraTransform(): void {
    const cosPitch = Math.cos(this.freeCamPitch);
    _freeForward
      .set(
        Math.sin(this.freeCamYaw) * cosPitch,
        Math.sin(this.freeCamPitch),
        -Math.cos(this.freeCamYaw) * cosPitch,
      )
      .normalize();

    this.camera.position.copy(this.freeCamPos);
    _freeLookTarget.copy(this.freeCamPos).add(_freeForward);
    this.camera.lookAt(_freeLookTarget);
  }

  private updateDevCamera(dt: number): void {
    const boost =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 2.6 : 1.0;
    const speed = this.freeCamSpeed * boost;

    const fwd =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const strafe =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const vertical =
      (this.keys.has('KeyE') ? 1 : 0) - (this.keys.has('KeyQ') ? 1 : 0);

    _freeMove.set(0, 0, 0);

    if (this.devCamMode === 'topdown') {
      const panScale = Math.max(1.0, this.freeCamPos.y / 65);
      _freeMove.x += strafe * speed * panScale * dt;
      _freeMove.z -= fwd * speed * panScale * dt;
      _freeMove.y += vertical * speed * 1.6 * dt;
    } else {
      const cosPitch = Math.cos(this.freeCamPitch);
      _freeForward
        .set(
          Math.sin(this.freeCamYaw) * cosPitch,
          Math.sin(this.freeCamPitch),
          -Math.cos(this.freeCamYaw) * cosPitch,
        )
        .normalize();
      _freeRight
        .set(Math.cos(this.freeCamYaw), 0, Math.sin(this.freeCamYaw))
        .normalize();

      if (fwd !== 0) _freeMove.addScaledVector(_freeForward, fwd * speed * dt);
      if (strafe !== 0) _freeMove.addScaledVector(_freeRight, strafe * speed * dt);
      if (vertical !== 0) _freeMove.y += vertical * speed * dt;
    }

    this.freeCamPos.add(_freeMove);
    this.freeCamPos.x = THREE.MathUtils.clamp(this.freeCamPos.x, -265, 265);
    this.freeCamPos.y = THREE.MathUtils.clamp(this.freeCamPos.y, 1.4, 480);
    this.freeCamPos.z = THREE.MathUtils.clamp(this.freeCamPos.z, -265, 265);

    this.updateCameraRoofFades(dt, false);
    this.applyDevCameraTransform();
  }

  public setGameState(state: {
    phase: GamePhase;
    chapterId: ChapterId;
    transitTarget?: 'chapter2' | 'chapter3' | null;
    missionIndex: number;
    timeOfDay: TimeOfDay;
    cleanliness: number;
    trashItems: TrashItemState[];
    wipeTasks: WipeTaskState[];
    tidyTasks: TidyTaskState[];
    returnItems: ReturnItemState[];
    storyCameraPreset?: DialogueLine['cameraPreset'];
    teleportToChapterSpawn?: boolean;
  }): void {
    const prevPhase = this.phase;
    const prevChapterId = this.chapterId;
    const prevTransitTarget = this.transitTarget;
    const prevPreset = this.storyCameraPreset;
    this.phase = state.phase;
    this.chapterId = state.chapterId;
    this.transitTarget = state.transitTarget ?? null;
    this.activeMissionIndex = state.missionIndex;
    this.cleanliness = state.cleanliness;
    this.storyCameraPreset = state.storyCameraPreset;

    if (
      prevChapterId !== state.chapterId ||
      prevTransitTarget !== this.transitTarget ||
      state.teleportToChapterSpawn
    ) {
      this.routeWaypointIdx = 0;
    }
    if (this.phase !== 'playing') {
      this.waypointBeacon.visible = false;
    }

    if (
      state.teleportToChapterSpawn ||
      (state.phase === 'story' && state.storyCameraPreset !== prevPreset) ||
      (state.phase === 'playing' && prevPhase !== 'playing' && prevPhase !== 'paused')
    ) {
      this.cameraSnapNext = true;
    }

    this.setTimeOfDay(state.timeOfDay);
    this.syncWorldTasks(
      state.trashItems,
      state.wipeTasks,
      state.tidyTasks,
      state.returnItems,
    );

    if (state.teleportToChapterSpawn) {
      const sp = CHAPTER_SPAWNS[state.chapterId];
      this.playerX = sp.x;
      this.playerZ = sp.z;
      this.playerYaw = sp.yaw;
      this.camYaw = sp.yaw;
      this.playerRig.group.position.set(this.playerX, 0, this.playerZ);
      this.playerRig.group.rotation.y = this.playerYaw;
    }

    if (prevPhase !== 'playing' && state.phase === 'playing') {
      this.keys.clear();
      this.joystickX = 0;
      this.joystickY = 0;
      this.mobileActionHeld = false;
      this.wipeProgress = 0;
      this.wipeDecayCooldown = 0;
      this.activeWipeTaskId = null;
      if (this.cameraSnapNext) {
        this.updateGameplayCamera(0.016);
      }
    }

    this.bimaRig.group.visible =
      state.chapterId === 'prologue' ||
      state.chapterId === 'chapter1' ||
      state.chapterId === 'epilogue';
    this.buTiniRig.group.visible = state.chapterId !== 'chapter3';
    this.nadiaRig.group.visible =
      state.chapterId === 'chapter2' ||
      state.chapterId === 'epilogue' ||
      this.transitTarget === 'chapter2';
    this.pakDarmanRig.group.visible =
      state.chapterId === 'chapter2' ||
      state.chapterId === 'epilogue' ||
      this.transitTarget === 'chapter2';
    this.kantinOwnerRig.group.visible = state.chapterId === 'chapter1';

    const meja4 = CANTEEN_TABLES[0];
    if (state.chapterId === 'chapter1' || state.chapterId === 'prologue') {
      this.bimaRig.group.position.set(meja4.x, 0, meja4.z + 1.65);
      this.bimaRig.group.rotation.y = Math.PI;
      this.bimaEpilogueAnim = 0;
      if (this.bimaRig.propMesh) this.bimaRig.propMesh.visible = true;
    } else if (state.chapterId === 'epilogue') {
      this.bimaRig.group.position.set(S(-8.0), 0, S(43.2));
      this.bimaRig.group.rotation.y = Math.PI * 0.5;
    }

    if (this.transitTarget === 'chapter2') {
      this.setOrenMode('bench');
    } else if (this.transitTarget === 'chapter3') {
      this.setOrenMode('door');
    } else if (state.chapterId === 'chapter1' || state.chapterId === 'prologue') {
      this.setOrenMode('table4');
    } else if (state.chapterId === 'chapter2') {
      this.setOrenMode('bench');
    } else if (state.chapterId === 'chapter3') {
      this.setOrenMode('door');
    } else if (state.chapterId === 'epilogue') {
      this.setOrenMode(this.cleanliness >= 65 ? 'follow' : 'hidden');
    }

    this.updateEnvironmentReactivity();
    if (this.phase === 'playing') {
      this.updateProximityAndGuide();
      this.emitHudSnapshot();
    }
  }

  public setOrenMode(mode: 'table4' | 'bench' | 'door' | 'follow' | 'hidden'): void {
    const meja4 = CANTEEN_TABLES[0];
    const bench1 = GARDEN_BENCHES[0];
    this.orenMode = mode;
    this.orenRig.group.visible = mode !== 'hidden';
    if (mode === 'table4') {
      this.orenRig.group.position.set(meja4.x - 0.65, 0.84, meja4.z);
      this.orenRig.group.rotation.y = 0.6;
    } else if (mode === 'bench') {
      this.orenRig.group.position.set(bench1.x - 1.2, 0, bench1.z + 1.4);
      this.orenRig.group.rotation.y = -0.8;
    } else if (mode === 'door') {
      this.orenRig.group.position.set(S(11.4) - 1.2, 0.12, CLASSROOM_BOUNDS.maxZ + 0.4);
      this.orenRig.group.rotation.y = Math.PI * 0.25;
    } else if (mode === 'follow') {
      this.orenRig.group.position.set(this.playerX - 1.4, 0, this.playerZ + 1.1);
      this.orenRig.group.rotation.y = this.playerYaw;
    }
  }

  public triggerWorldCue(cue?: DialogueLine['worldCue']): void {
    if (!cue) return;
    const meja4 = CANTEEN_TABLES[0];
    const bench1 = GARDEN_BENCHES[0];
    if (cue === 'oren_table4') this.setOrenMode('table4');
    else if (cue === 'oren_bench') this.setOrenMode('bench');
    else if (cue === 'oren_door') this.setOrenMode('door');
    else if (cue === 'oren_follow') this.setOrenMode('follow');
    else if (cue === 'spawn_happy_kantin') {
      this.kantinStudents.forEach((s) => (s.group.visible = true));
      this.spawnBurst(meja4.x, 1.3, meja4.z, 0x2f7d44, 16);
    } else if (cue === 'spawn_happy_taman') {
      this.tamanStudents.forEach((s) => (s.group.visible = true));
      this.butterflies.forEach((b) => (b.group.visible = true));
      this.spawnBurst(bench1.x, 1.2, bench1.z, 0xe6a817, 18);
    } else if (cue === 'spawn_next_class') {
      this.kelasStudents.forEach((s) => (s.group.visible = true));
    } else if (cue === 'bima_throw_cup') {
      this.bimaEpilogueAnim = 0.01;
      this.bimaRig.group.visible = true;
      if (this.bimaRig.propMesh) this.bimaRig.propMesh.visible = true;
      this.bimaRig.group.position.set(S(-8.0), 0, S(43.2));
      this.bimaRig.group.rotation.y = Math.PI * 0.5;
      this.spawnBurst(S(-5.4), 1.4, S(43.2), 0x2f5d3a, 18);
    }
  }

  public applyDecisionWorldEffect(
    effect:
      | 'bima_helps_clean'
      | 'clean_quietly'
      | 'bima_leaves_dirty'
      | 'nadia_waits_happy'
      | 'only_own_trash'
      | 'abandon_taman'
      | 'throw_last_trash'
      | 'leave_last_trash'
      | 'move_trash_other_desk',
  ): void {
    const meja4 = CANTEEN_TABLES[0];
    if (effect === 'bima_helps_clean') {
      this.spawnBurst(meja4.x, 1.3, meja4.z, 0x2f7d44, 18);
    } else if (effect === 'bima_leaves_dirty') {
      const leftover = createTrashMesh({
        id: 'extra_dirty_table4',
        spotId: 'spot_k1',
        missionIndex: 0,
        zone: 'kantin',
        kind: 'mixed_trash',
        name: 'Sampah Tertinggal',
        x: meja4.x,
        y: 0.88,
        z: meja4.z,
      });
      leftover.group.position.set(meja4.x, 0.88, meja4.z);
      leftover.ring.visible = false;
      this.scene.add(leftover.group);
      this.extraDirtyProps.push(leftover.group);
    } else if (effect === 'move_trash_other_desk') {
      const cd3 = CLASSROOM_DESKS.find((d) => d.id === 'cd3');
      this.spawnBurst((cd3?.x ?? 21.6) + 0.25, 1.2, (cd3?.z ?? -12.8) + 0.35, 0xb83a32, 14);
    } else if (effect === 'throw_last_trash' || effect === 'nadia_waits_happy') {
      this.spawnBurst(this.playerX, 1.4, this.playerZ, 0x2f7d44, 20);
    }
  }

  public resetWorldEffects(): void {
    for (const prop of this.extraDirtyProps) {
      this.scene.remove(prop);
    }
    this.extraDirtyProps = [];
    this.kantinStudents.forEach((s) => (s.group.visible = false));
    this.tamanStudents.forEach((s) => (s.group.visible = false));
    this.kelasStudents.forEach((s) => (s.group.visible = false));
    this.butterflies.forEach((b) => (b.group.visible = false));
    this.bimaEpilogueAnim = 0;
    this.wipeProgress = 0;
    this.wipeDecayCooldown = 0;
    this.activeWipeTaskId = null;
    this.mobileActionHeld = false;
    this.transitTarget = null;
  }

  public spawnBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count = 14,
  ): void {
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.MAX_PARTICLES;
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.1 + Math.random() * 2.4;
      slot.active = true;
      slot.life = 0;
      slot.maxLife = 0.45 + Math.random() * 0.4;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.vx = Math.cos(angle) * speed;
      slot.vy = 1.5 + Math.random() * 2.2;
      slot.vz = Math.sin(angle) * speed;
      slot.scale = 0.7 + Math.random() * 0.65;
      slot.color.setHex(colorHex);
    }
  }

  public setJoystickInput(x: number, y: number): void {
    this.joystickX = x;
    this.joystickY = y;
  }

  public setActionHeld(held: boolean): void {
    const wasHeld = this.mobileActionHeld;
    this.mobileActionHeld = held;
    if (held && !wasHeld && this.phase === 'playing') {
      if (!this.advanceWipeTap()) {
        this.triggerInteract();
      }
    }
  }

  public rotateCameraBy(deltaX: number, deltaY: number): void {
    this.camYaw -= deltaX * 0.0045;
    this.camPitch = THREE.MathUtils.clamp(
      this.camPitch + deltaY * 0.0032,
      0.18,
      CAMERA_MAX_LIFT_PITCH,
    );
  }

  public throwAllToGeneralBin(): void {
    if (this.phase !== 'playing') return;
    this.updateProximityAndGuide();
    if (!this.nearestBin || this.carriedItems.length === 0) return;
    this.spawnBurst(this.nearestBin.x, 1.35, this.nearestBin.z, 0x2f5d3a, 16);
    this.callbacks.onInteractGeneralBin();
  }

  public triggerInteract(): void {
    if (this.phase !== 'playing') return;
    this.updateProximityAndGuide();
    const act = this.activeAction;
    if (!act || !act.canInteract || act.isHold) return;

    if (act.type === 'return_drop' && this.carriedReturnItem && act.targetId) {
      this.spawnBurst(act.x, 1.25, act.z, 0xd99b26, 16);
      this.callbacks.onDeliverReturnItem(this.carriedReturnItem.id, act.targetId);
      return;
    }

    if (act.type === 'bin' && this.carriedItems.length > 0) {
      this.throwAllToGeneralBin();
      return;
    }

    if (act.type === 'return_pickup') {
      this.spawnBurst(act.x, act.y + 0.2, act.z, 0xd99b26, 12);
      this.callbacks.onPickupReturnItem(act.id);
      return;
    }

    if (act.type === 'tidy') {
      this.spawnBurst(act.x, act.y + 0.35, act.z, 0x2f5d3a, 12);
      this.callbacks.onInteractTidy(act.id);
      return;
    }

    if (act.type === 'trash' && this.carriedItems.length < MAX_CARRY) {
      this.spawnBurst(act.x, act.y + 0.2, act.z, 0xd4cfc2, 10);
      this.callbacks.onInteractTrash(act.id);
    }
  }

  private updateEnvironmentReactivity(): void {
    if (this.cleanliness < 40) {
      const t = Math.max(0, this.cleanliness / 40);
      _colorTemp.copy(_colorDullGrass).lerp(_colorNormalGrass, t * 0.45);
    } else if (this.cleanliness < 70) {
      const t = (this.cleanliness - 40) / 30;
      _colorTemp.copy(_colorDullGrass).lerp(_colorNormalGrass, 0.45 + t * 0.55);
    } else {
      const t = Math.min(1, (this.cleanliness - 70) / 30);
      _colorTemp.copy(_colorNormalGrass).lerp(_colorLushGrass, t);
    }
    this.grassMat.color.copy(_colorTemp);
    this.grassFieldRig?.setCleanlinessTint(_colorTemp);

    const flowerScale =
      this.cleanliness >= 65
        ? 1.05 + ((this.cleanliness - 65) / 35) * 0.35
        : this.cleanliness >= 45
          ? 0.55
          : 0.28;
    for (const cluster of this.flowers) {
      cluster.scale.setScalar(flowerScale);
    }

    const showButterflies = this.cleanliness >= 62 || this.chapterId === 'epilogue';
    this.butterflies.forEach((b) => {
      b.group.visible = showButterflies;
    });
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.rafId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.rafId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.rafId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.rafId = window.setTimeout(cb, 80);
      }
    };
    this.rafId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    if (this.devCamMode !== 'off') {
      this.updateDevCamera(dt);
      this.updateAmbientWorld(dt * 0.4);
    } else if (this.devMapOverlayOpen) {
      this.updateAmbientWorld(dt * 0.25);
    } else if (this.phase === 'title' || this.phase === 'title_reveal') {
      this.updateTitleCamera(dt);
      this.updateAmbientWorld(dt);
    } else if (this.phase === 'story') {
      this.updateStoryCamera(dt);
      this.updateAmbientWorld(dt);
    } else if (this.phase === 'playing') {
      this.updatePlayer(dt);
      this.updateGameplayCamera(dt);
      this.updateAmbientWorld(dt);
      this.updateProximityAndGuide();
      this.updateHoldWipe(Math.min(Math.max(rawDt, 0.001), 1.0));
    } else {
      this.updateAmbientWorld(dt * 0.25);
    }

    // Advance calm drainage ditch water flow, pond caustics, foliage wind sway, volumetric shafts & dust motes
    if (!this.devMapOverlayOpen) {
      this.ditchWaterTime = advanceDitchWaterTime(
        this.ditchWaterTime,
        dt,
        this.prefersReducedMotion,
      );
      updateSouthDitchWaterFlow(this.southDitchGroup, this.ditchWaterTime);
      SHARED_REALISM_UNIFORMS.uTime.value = this.ditchWaterTime;
      SHARED_REALISM_UNIFORMS.uWindStrength.value = this.prefersReducedMotion ? 0.0 : 1.0;

      const preset = this.skyRig.currentPreset;
      const showAtmosphericFX =
        (this.graphicsQuality === 'ultra' || this.graphicsQuality === 'high') &&
        this.devCamMode !== 'topdown';
      if (this.sunbeamsRig) {
        this.sunbeamsRig.group.visible = showAtmosphericFX;
        if (showAtmosphericFX) {
          this.sunbeamsRig.update(
            preset.sunDirection,
            preset.sunGlowColor,
            this.currentTimeOfDay,
            this.ditchWaterTime,
          );
        }
      }
      this.dustMotesRig?.update(
        this.ditchWaterTime,
        preset.sunDiscColor,
        showAtmosphericFX && this.graphicsQuality === 'ultra',
      );
    }

    updateNaturalSkyRig(
      this.skyRig,
      this.camera,
      this.devMapOverlayOpen ? 0 : dt,
      this.prefersReducedMotion,
    );

    this.updateSunShadowFrustum();
    this.updateParticles(dt);

    if (this.postProcessor?.isEnabled() && this.devCamMode !== 'topdown') {
      this.postProcessor.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.hudThrottleAcc += dt;
    const actionKey = this.activeAction
      ? `${this.activeAction.type}:${this.activeAction.id}:${this.activeAction.canInteract}`
      : '';
    const holdActive = this.wipeProgress > 0.005;
    const stateChanged =
      actionKey !== this.lastEmittedActionKey ||
      this.nearestSpotId !== this.lastEmittedSpotId ||
      holdActive !== this.lastEmittedHoldActive;

    if (stateChanged || holdActive || this.hudThrottleAcc >= 0.09) {
      this.hudThrottleAcc = 0;
      this.emitHudSnapshot();
    }

    this.scheduleNextFrame();
  }

  private advanceWipeTap(): boolean {
    if (
      this.phase !== 'playing' ||
      this.chapterId === 'prologue' ||
      this.transitTarget !== null
    ) {
      return false;
    }
    this.updateProximityAndGuide();
    if (this.activeAction?.type !== 'wipe') {
      return false;
    }
    const wipeTarget = this.wipeStates.get(this.activeAction.id) ?? null;
    if (!wipeTarget || wipeTarget.done) {
      return false;
    }

    if (this.activeWipeTaskId !== wipeTarget.id) {
      if (this.activeWipeTaskId) {
        const prevMesh = this.wipeMeshes.get(this.activeWipeTaskId);
        if (prevMesh) prevMesh.fadeMaterial.opacity = 1;
      }
      this.activeWipeTaskId = wipeTarget.id;
      this.wipeProgress = 0;
      this.wipeSoundAcc = 0;
    }

    this.wipeProgress = Math.min(1, this.wipeProgress + 0.26);
    this.wipeDecayCooldown = 1.4;
    const meshEntry = this.wipeMeshes.get(wipeTarget.id);
    if (meshEntry) {
      meshEntry.fadeMaterial.opacity = Math.max(0.05, 1 - this.wipeProgress * 0.95);
    }

    this.callbacks.onWipeTickSound?.();
    this.spawnBurst(wipeTarget.x, wipeTarget.y + 0.16, wipeTarget.z, 0xf7f3e9, 6);

    if (this.wipeProgress >= 1) {
      const doneId = wipeTarget.id;
      this.spawnBurst(wipeTarget.x, wipeTarget.y + 0.25, wipeTarget.z, 0x2f5d3a, 18);
      this.wipeProgress = 0;
      this.wipeDecayCooldown = 0;
      this.activeWipeTaskId = null;
      this.callbacks.onCompleteWipe(doneId);
    }
    this.emitHudSnapshot();
    return true;
  }

  private updateHoldWipe(dt: number): void {
    const holdingInput = this.keys.has('KeyE') || this.mobileActionHeld;
    const wipeTarget =
      this.transitTarget !== null
        ? null
        : this.activeAction?.type === 'wipe'
          ? this.wipeStates.get(this.activeAction.id) ?? null
          : holdingInput
            ? findNearestWipeTask(
                this.playerX,
                this.playerZ,
                this.wipeStates.values(),
                this.activeMissionIndex,
              )
            : null;

    if (holdingInput && wipeTarget && !wipeTarget.done) {
      if (this.activeWipeTaskId !== wipeTarget.id) {
        if (this.activeWipeTaskId) {
          const prevMesh = this.wipeMeshes.get(this.activeWipeTaskId);
          if (prevMesh) prevMesh.fadeMaterial.opacity = 1;
        }
        this.activeWipeTaskId = wipeTarget.id;
        this.wipeProgress = 0;
        this.wipeSoundAcc = 0.24;
      }

      this.wipeProgress = Math.min(1, this.wipeProgress + dt / WIPE_HOLD_DURATION_SEC);
      this.wipeDecayCooldown = 1.4;
      const meshEntry = this.wipeMeshes.get(wipeTarget.id);
      if (meshEntry) {
        meshEntry.fadeMaterial.opacity = Math.max(0.05, 1 - this.wipeProgress * 0.95);
      }

      this.wipeSoundAcc += dt;
      if (this.wipeSoundAcc >= 0.3) {
        this.wipeSoundAcc = 0;
        this.callbacks.onWipeTickSound?.();
        this.spawnBurst(wipeTarget.x, wipeTarget.y + 0.15, wipeTarget.z, 0xf7f3e9, 4);
      }

      if (this.wipeProgress >= 1) {
        const doneId = wipeTarget.id;
        this.spawnBurst(wipeTarget.x, wipeTarget.y + 0.25, wipeTarget.z, 0x2f5d3a, 18);
        this.wipeProgress = 0;
        this.wipeDecayCooldown = 0;
        this.activeWipeTaskId = null;
        this.callbacks.onCompleteWipe(doneId);
      }
      return;
    }

    // Hold tap-wipe progress steady during brief grace window between repeated E taps, then decay gently
    if (this.wipeProgress > 0 && this.activeWipeTaskId) {
      const activeTask = this.wipeStates.get(this.activeWipeTaskId);
      const stillNearby =
        activeTask &&
        !activeTask.done &&
        Math.hypot(
          activeTask.interactX - this.playerX,
          activeTask.interactZ - this.playerZ,
        ) <= 3.6;

      if (stillNearby && this.wipeDecayCooldown > 0) {
        this.wipeDecayCooldown = Math.max(0, this.wipeDecayCooldown - dt);
        return;
      }

      this.wipeProgress = Math.max(0, this.wipeProgress - dt * 0.95);
      const meshEntry = this.wipeMeshes.get(this.activeWipeTaskId);
      if (meshEntry) {
        meshEntry.fadeMaterial.opacity = Math.max(0.05, 1 - this.wipeProgress * 0.95);
      }
      if (this.wipeProgress <= 0) {
        this.activeWipeTaskId = null;
        this.wipeDecayCooldown = 0;
      }
    }
  }

  private updateTitleCamera(dt: number): void {
    // Sweeping front-angle showcase: Gedung B (left), Gate Portal (center), Gedung A + Brick "Fasilkom-TI" Wall + Plaza & Pendopo (right)
    const sway = Math.sin(this.elapsed * 0.14) * 0.5;
    const radius = S(32);
    _vec3A.set(Math.sin(sway) * radius + S(6), 24.5, S(30) + Math.cos(sway) * S(19));
    const k = 1 - Math.exp(-2.2 * dt);
    this.camCurrentPos.lerp(_vec3A, k);
    _vec3B.set(S(6), 6.0, S(20));
    this.camLookTarget.lerp(_vec3B, k);
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camLookTarget);
    this.guideArrow.visible = false;
    this.updateCameraRoofFades(dt, false);
  }

  private updateStoryCamera(dt: number): void {
    this.guideArrow.visible = false;
    const preset = this.storyCameraPreset ?? 'player';
    const meja4 = CANTEEN_TABLES[0];
    const trayRack = DROP_TARGETS[0];

    let tx = this.playerX - Math.sin(this.camYaw) * 8.2;
    let ty = 5.4;
    let tz = this.playerZ - Math.cos(this.camYaw) * 8.2;
    let lx = this.playerX;
    let ly = 1.4;
    let lz = this.playerZ;

    if (preset === 'sweep_campus') {
      const a = Math.sin(this.elapsed * 0.16) * 0.5;
      tx = S(2) + Math.sin(a) * S(28);
      ty = 26.0;
      tz = S(48) + Math.cos(a) * S(14);
      lx = S(4);
      ly = 5.8;
      lz = S(30);
    } else if (preset === 'kantin_table4') {
      tx = meja4.x - 5.6;
      ty = 4.2;
      tz = meja4.z + 6.4;
      lx = meja4.x;
      ly = 1.3;
      lz = meja4.z;
    } else if (preset === 'kantin_rack') {
      tx = trayRack.x + 4.4;
      ty = 3.6;
      tz = trayRack.z + 5.2;
      lx = trayRack.x;
      ly = 1.25;
      lz = trayRack.z;
    } else if (preset === 'taman_benches') {
      tx = PENDOPO_NADIA_GOAL.x - 10.5;
      ty = 3.5;
      tz = PENDOPO_NADIA_GOAL.z + 0.4;
      lx = PENDOPO_NADIA_GOAL.x;
      ly = 1.35;
      lz = PENDOPO_NADIA_GOAL.z;
    } else if (preset === 'taman_darman') {
      tx = BERINGIN_SPEC.x + 10.5;
      ty = 3.6;
      tz = BERINGIN_SPEC.z + 5.2;
      lx = BERINGIN_SPEC.x + 5.2;
      ly = 1.25;
      lz = BERINGIN_SPEC.z + 2.0;
    } else if (preset === 'kelas_desk') {
      tx = CLASSROOM_BOUNDS.minX + 3.2;
      ty = 3.4;
      tz = CLASSROOM_BOUNDS.maxZ - 2.6;
      lx = TEACHER_DESK.x;
      ly = 1.15;
      lz = TEACHER_DESK.z;
    } else if (preset === 'kelas_door_oren') {
      tx = S(11.4) + 2.6;
      ty = 2.0;
      tz = CLASSROOM_BOUNDS.maxZ + 3.8;
      lx = S(11.4) - 1.2;
      ly = 0.55;
      lz = CLASSROOM_BOUNDS.maxZ + 0.4;
    } else if (preset === 'epilogue_kantin') {
      tx = CANTEEN_STALL.x - 10.5;
      ty = 6.2;
      tz = meja4.z + 9.2;
      lx = CANTEEN_STALL.x;
      ly = 1.8;
      lz = meja4.z - 2.4;
    } else if (preset === 'epilogue_taman') {
      tx = S(18.0);
      ty = 7.4;
      tz = S(37.0);
      lx = S(29.0);
      ly = 1.6;
      lz = S(31.0);
    } else if (preset === 'epilogue_kelas') {
      tx = CLASSROOM_BOUNDS.minX + 3.6;
      ty = 3.8;
      tz = CLASSROOM_BOUNDS.maxZ - 2.0;
      lx = TEACHER_DESK.x - 0.8;
      ly = 1.35;
      lz = TEACHER_DESK.z;
    } else if (preset === 'epilogue_gate_bima') {
      tx = S(-10.0);
      ty = 4.2;
      tz = S(48.2);
      lx = S(-6.2);
      ly = 1.2;
      lz = S(43.2);
    }

    _vec3A.set(tx, ty, tz);
    _vec3B.set(lx, ly, lz);
    if (this.cameraSnapNext) {
      this.camCurrentPos.copy(_vec3A);
      this.camLookTarget.copy(_vec3B);
      this.cameraSnapNext = false;
    } else {
      const k = 1 - Math.exp(-5.0 * dt);
      this.camCurrentPos.lerp(_vec3A, k);
      this.camLookTarget.lerp(_vec3B, k);
    }
    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camLookTarget);
    this.updateCameraRoofFades(dt, false);
  }

  private updatePlayer(dt: number): void {
    let inputX = this.joystickX;
    let inputY = this.joystickY;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inputY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inputY += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inputX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inputX += 1;

    if (this.keys.has('KeyQ')) this.camYaw += 1.9 * dt;
    if (this.keys.has('KeyR')) this.camYaw -= 1.9 * dt;

    const mag = Math.hypot(inputX, inputY);
    const isRunning =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || mag > 0.85;
    const baseSpeed = isRunning ? PLAYER_SPRINT_SPEED : PLAYER_WALK_SPEED;

    if (mag > 0.06) {
      const nx = inputX / Math.max(1, mag);
      const ny = inputY / Math.max(1, mag);

      // Compute movement basis directly from the actual rendered camera orientation projected on XZ
      // W / ArrowUp / Joystick Up (-ny > 0) ALWAYS moves away from camera (screen UP)
      // S / ArrowDown / Joystick Down (-ny < 0) ALWAYS moves toward camera (screen DOWN)
      // D / ArrowRight / Joystick Right (nx > 0) ALWAYS moves screen RIGHT
      // A / ArrowLeft / Joystick Left (nx < 0) ALWAYS moves screen LEFT
      this.camera.getWorldDirection(_camForward);
      _camForward.y = 0;
      let forwardX: number;
      let forwardZ: number;
      if (_camForward.lengthSq() > 1e-4) {
        _camForward.normalize();
        forwardX = _camForward.x;
        forwardZ = _camForward.z;
      } else {
        forwardX = Math.sin(this.camYaw);
        forwardZ = Math.cos(this.camYaw);
      }
      const rightX = -forwardZ;
      const rightZ = forwardX;

      const moveDirX = forwardX * -ny + rightX * nx;
      const moveDirZ = forwardZ * -ny + rightZ * nx;
      const moveLen = Math.hypot(moveDirX, moveDirZ);

      if (moveLen > 0.001) {
        const dx = (moveDirX / moveLen) * baseSpeed * dt;
        const dz = (moveDirZ / moveLen) * baseSpeed * dt;
        const resolved = resolvePlayerMovement(
          this.playerX,
          this.playerZ,
          dx,
          dz,
          PLAYER_RADIUS,
          this.circles,
          this.boxes,
          WORLD_BOUND,
        );
        const stepDist = Math.hypot(
          resolved.x - this.playerX,
          resolved.z - this.playerZ,
        );
        this.playerX = resolved.x;
        this.playerZ = resolved.z;
        this.walkDistance += stepDist;

        const targetYaw = Math.atan2(moveDirX, moveDirZ);
        let diff = targetYaw - this.playerYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerYaw += diff * (1 - Math.exp(-12 * dt));

        const swing = Math.sin(this.walkDistance * 2.5) * 0.65;
        this.playerRig.leftLeg.rotation.x = swing;
        this.playerRig.rightLeg.rotation.x = -swing;
        this.playerRig.leftArm.rotation.x = -swing * 0.7;
        this.playerRig.rightArm.rotation.x = swing * 0.7;
        this.playerRig.bodyGroup.position.y = Math.abs(Math.sin(this.walkDistance * 2.5)) * 0.06;
      }
    } else {
      const damp = 1 - Math.exp(-10 * dt);
      this.playerRig.leftLeg.rotation.x *= 1 - damp;
      this.playerRig.rightLeg.rotation.x *= 1 - damp;
      this.playerRig.leftArm.rotation.x *= 1 - damp;
      this.playerRig.rightArm.rotation.x *= 1 - damp;
      this.playerRig.bodyGroup.position.y *= 1 - damp;
    }

    this.playerRig.group.position.set(this.playerX, 0, this.playerZ);
    this.playerRig.group.rotation.y = this.playerYaw;
  }

  private updateSunShadowFrustum(): void {
    if (!this.castShadow) return;
    const focusX = this.devCamMode !== 'off' ? this.freeCamPos.x : this.playerX;
    const focusZ = this.devCamMode !== 'off' ? this.freeCamPos.z : this.playerZ;
    const texelWorld = (this.shadowFrustumHalfSize * 2) / this.shadowMapRes;
    const snapX = Math.round(focusX / texelWorld) * texelWorld;
    const snapZ = Math.round(focusZ / texelWorld) * texelWorld;
    if (snapX === this.lastShadowSnapX && snapZ === this.lastShadowSnapZ) {
      return;
    }
    this.lastShadowSnapX = snapX;
    this.lastShadowSnapZ = snapZ;

    const dir = this.skyRig.currentPreset.sunDirection;
    const sunDist = 260;
    this.sunLight.target.position.set(snapX, 0, snapZ);
    this.sunLight.position.set(
      snapX + dir.x * sunDist,
      Math.max(40, dir.y * sunDist),
      snapZ + dir.z * sunDist,
    );
    this.sunLight.target.updateMatrixWorld();
  }

  private updateGameplayCamera(dt: number): void {
    const insidePendopo =
      this.playerX >= PENDOPO_SPEC.x - PENDOPO_SPEC.width * 0.5 - 0.8 &&
      this.playerX <= PENDOPO_SPEC.x + PENDOPO_SPEC.width * 0.5 + 0.8 &&
      this.playerZ >= PENDOPO_SPEC.z - PENDOPO_SPEC.depth * 0.5 - 0.8 &&
      this.playerZ <= PENDOPO_SPEC.z + PENDOPO_SPEC.depth * 0.5 + 0.8;

    const insideClassroom =
      this.playerX >= CLASSROOM_BOUNDS.minX - 0.6 &&
      this.playerX <= CLASSROOM_BOUNDS.maxX + 0.6 &&
      this.playerZ >= CLASSROOM_BOUNDS.minZ - 0.6 &&
      this.playerZ <= CLASSROOM_BOUNDS.maxZ + 4.2;

    const baseDist = this.isMobile ? CAMERA_MOBILE_DISTANCE : CAMERA_DEFAULT_DISTANCE;
    const dist = insideClassroom
      ? Math.min(baseDist, 8.6)
      : insidePendopo
        ? Math.min(baseDist, 8.2)
        : baseDist;
    const effectivePitch = insideClassroom
      ? Math.max(Math.min(this.camPitch, CAMERA_MAX_LIFT_PITCH), 0.42)
      : insidePendopo
        ? Math.min(this.camPitch, 0.34)
        : Math.min(this.camPitch, CAMERA_MAX_LIFT_PITCH);

    const activeCameraVolumes = this.allCameraVolumes;
    const activeCameraWalls = this.cameraWalls;

    // Player shoulder/head focus anchor for sphere-cast & sightline probes
    _vec3B.set(this.playerX, 1.48, this.playerZ);

    // 1. Systemic swept sphere-cast + bounded min/max distance + gentle capped pitch lift + depenetration
    const analyticTarget = resolveThirdPersonCamera(
      _vec3B,
      this.camYaw,
      effectivePitch,
      dist,
      activeCameraVolumes,
      WORLD_BOUND,
      CAMERA_SPHERE_RADIUS,
      this.camArmYawOffset,
    );
    _vec3A.set(analyticTarget.x, analyticTarget.y, analyticTarget.z);

    // 2. Bidirectional tight 5-whisker Three.js mesh raycast against SOLID building walls ONLY
    let refinedTargetDist = analyticTarget.distance;
    let refinedClamped = analyticTarget.clamped;
    _vec3C.subVectors(_vec3A, _vec3B);
    const targetDist = _vec3C.length();
    if (targetDist > 0.25 && activeCameraWalls.length > 0) {
      _vec3C.divideScalar(targetDist);
      _vec3D.crossVectors(_vec3C, _worldUp);
      if (_vec3D.lengthSq() > 1e-4) {
        _vec3D.normalize();
      } else {
        _vec3D.set(1, 0, 0);
      }
      _vec3E.crossVectors(_vec3D, _vec3C).normalize();

      let closestDistFromPlayer = targetDist;
      const whiskerOffsets: Array<[number, number]> = [
        [0, 0],
        [0.22, 0],
        [-0.22, 0],
        [0, 0.18],
        [0, -0.14],
      ];

      for (const [ox, oy] of whiskerOffsets) {
        _vec3F
          .copy(_vec3B)
          .addScaledVector(_vec3D, ox)
          .addScaledVector(_vec3E, oy);

        this.cameraRaycaster.set(_vec3F, _vec3C);
        this.cameraRaycaster.near = 0.16;
        this.cameraRaycaster.far = targetDist;
        const forwardHits = this.cameraRaycaster.intersectObjects(activeCameraWalls, false);
        if (forwardHits.length > 0) {
          closestDistFromPlayer = Math.min(closestDistFromPlayer, forwardHits[0].distance);
        }

        // Reverse whisker (camera -> player) catches single-sided backfaces
        _vec3F.addScaledVector(_vec3C, targetDist);
        this.cameraRaycaster.set(_vec3F, _camForward.copy(_vec3C).negate());
        this.cameraRaycaster.near = 0.02;
        this.cameraRaycaster.far = Math.max(0.05, targetDist - 0.16);
        const reverseHits = this.cameraRaycaster.intersectObjects(activeCameraWalls, false);
        if (reverseHits.length > 0) {
          const distFromPlayer = targetDist - reverseHits[reverseHits.length - 1].distance;
          closestDistFromPlayer = Math.min(closestDistFromPlayer, distFromPlayer);
        }
      }

      if (closestDistFromPlayer < targetDist) {
        const safeDist = Math.min(
          Math.max(0.55, closestDistFromPlayer - 0.18),
          Math.max(0.65, closestDistFromPlayer - CAMERA_SPHERE_RADIUS),
        );
        if (safeDist < refinedTargetDist) {
          refinedTargetDist = safeDist;
          refinedClamped = true;
          _vec3A.copy(_vec3B).addScaledVector(_vec3C, safeDist);
          const postDepen = depenetrateCameraPoint(
            _vec3B,
            _vec3A.x,
            _vec3A.y,
            _vec3A.z,
            activeCameraVolumes,
            WORLD_BOUND,
            CAMERA_SPHERE_RADIUS,
          );
          _vec3A.set(postDepen.x, postDepen.y, postDepen.z);
          refinedTargetDist = _vec3A.distanceTo(_vec3B);
        }
      }
    }

    // Short-range thin-prop lens guard
    if (this.cameraThinWalls.length > 0 && refinedTargetDist > CAMERA_HARD_MIN_DISTANCE + 0.15) {
      _vec3C.subVectors(_vec3A, _vec3B);
      const curLen = _vec3C.length();
      if (curLen > CAMERA_HARD_MIN_DISTANCE + 0.15) {
        _vec3C.divideScalar(curLen);
        const probeStart = Math.max(CAMERA_HARD_MIN_DISTANCE, curLen - 0.62);
        _vec3F.copy(_vec3B).addScaledVector(_vec3C, probeStart);
        this.cameraRaycaster.set(_vec3F, _vec3C);
        this.cameraRaycaster.near = 0.02;
        this.cameraRaycaster.far = curLen - probeStart + 0.22;
        const nearThinHits = this.cameraRaycaster.intersectObjects(this.cameraThinWalls, false);
        if (nearThinHits.length > 0) {
          const hitDistFromPlayer = probeStart + nearThinHits[0].distance;
          const safeThinDist = Math.max(
            CAMERA_HARD_MIN_DISTANCE,
            hitDistFromPlayer - CAMERA_SPHERE_RADIUS,
          );
          if (safeThinDist < refinedTargetDist) {
            refinedTargetDist = safeThinDist;
            refinedClamped = true;
          }
        }
      }
    }

    const resolvedForOrbital = {
      x: _vec3A.x,
      y: Math.max(CAMERA_MIN_FLOOR_Y, _vec3A.y),
      z: _vec3A.z,
      distance: refinedTargetDist,
      pitch: Math.min(CAMERA_MAX_LIFT_PITCH, analyticTarget.pitch),
      clamped: refinedClamped,
      lifted: analyticTarget.lifted,
      hitId: analyticTarget.hitId,
    };

    if (this.cameraSnapNext) {
      this.camArmDist = resolvedForOrbital.distance;
      this.camArmPitch = resolvedForOrbital.pitch;
      this.camArmYawOffset = 0;
      this.camCurrentPos.set(resolvedForOrbital.x, resolvedForOrbital.y, resolvedForOrbital.z);
      this.camLookTarget.set(this.playerX, 1.32, this.playerZ);
      this.cameraSnapNext = false;
    } else {
      // 3. Orbital polar spring-arm damping (eliminates Cartesian corner-cutting into building corners!)
      const stepped = stepOrbitalCamera(
        { distance: this.camArmDist, pitch: this.camArmPitch, yawOffset: this.camArmYawOffset },
        resolvedForOrbital,
        _vec3B,
        this.camYaw,
        activeCameraVolumes,
        WORLD_BOUND,
        dt,
        CAMERA_SPHERE_RADIUS,
      );
      this.camArmDist = stepped.distance;
      this.camArmPitch = stepped.pitch;
      this.camArmYawOffset = stepped.yawOffset;
      this.camCurrentPos.set(stepped.x, stepped.y, stepped.z);

      // Final 3-whisker solid mesh guard on stepped camera position
      if (activeCameraWalls.length > 0) {
        _vec3C.subVectors(this.camCurrentPos, _vec3B);
        const curDist = _vec3C.length();
        if (curDist > 0.25) {
          _vec3C.divideScalar(curDist);
          _vec3D.crossVectors(_vec3C, _worldUp);
          if (_vec3D.lengthSq() > 1e-4) _vec3D.normalize();
          else _vec3D.set(1, 0, 0);

          let minHit = curDist;
          for (const lat of [0, 0.16, -0.16]) {
            _vec3F.copy(_vec3B).addScaledVector(_vec3D, lat);
            this.cameraRaycaster.set(_vec3F, _vec3C);
            this.cameraRaycaster.near = 0.14;
            this.cameraRaycaster.far = curDist;
            const curHits = this.cameraRaycaster.intersectObjects(activeCameraWalls, false);
            if (curHits.length > 0) {
              minHit = Math.min(minHit, curHits[0].distance);
            }
          }
          if (minHit < curDist) {
            const clampedDist = Math.min(
              Math.max(0.55, minHit - 0.18),
              Math.max(0.65, minHit - CAMERA_SPHERE_RADIUS),
            );
            this.camCurrentPos.copy(_vec3B).addScaledVector(_vec3C, clampedDist);
            const finalDepen = depenetrateCameraPoint(
              _vec3B,
              this.camCurrentPos.x,
              this.camCurrentPos.y,
              this.camCurrentPos.z,
              activeCameraVolumes,
              WORLD_BOUND,
              CAMERA_SPHERE_RADIUS,
            );
            this.camCurrentPos.set(finalDepen.x, finalDepen.y, finalDepen.z);
            this.camArmDist = this.camCurrentPos.distanceTo(_vec3B);
          }
        }
      }
      this.camCurrentPos.y = Math.max(CAMERA_MIN_FLOOR_Y, this.camCurrentPos.y);

      // Keep Raka cleanly framed in the lower-center of the screen at every camera distance
      const finalCamDist = this.camCurrentPos.distanceTo(_vec3B);
      const lookY = finalCamDist < 2.6 ? 1.24 : 1.32;
      _vec3F.set(this.playerX, lookY, this.playerZ);
      this.camLookTarget.lerp(_vec3F, 1 - Math.exp(-16.0 * dt));
    }

    this.camera.position.copy(this.camCurrentPos);
    this.camera.lookAt(this.camLookTarget);

    // 4. Strictly localized sightline-only fading
    this.updateCameraRoofFades(dt, true);
  }

  private updateCameraRoofFades(dt: number, allowFade: boolean): void {
    const hitRoofSet = new Set<THREE.Object3D>();
    const hitOccluderIdxSet = new Set<number>();

    if (allowFade) {
      // Strictly test the interior segment from Raka -> camera lens (NEVER overshooting behind the camera!)
      const probeHeights = [1.42, 0.88];
      for (const py of probeHeights) {
        _vec3B.set(this.playerX, py, this.playerZ);
        _vec3C.subVectors(this.camCurrentPos, _vec3B);
        const camDist = _vec3C.length();
        if (camDist <= 0.65) continue;
        _vec3C.divideScalar(camDist);

        // Strictly between player (+0.20m) and camera lens (-0.32m) — zero overshoot behind camera!
        const strictFar = Math.max(0.24, camDist - 0.32);

        // 1. Check overhead roofs/canopies & classroom corridor glass strictly between player and camera
        if (this.cameraRoofMeshes.length > 0) {
          this.cameraRaycaster.set(_vec3B, _vec3C);
          this.cameraRaycaster.near = 0.2;
          this.cameraRaycaster.far = strictFar;
          for (const hit of this.cameraRaycaster.intersectObjects(this.cameraRoofMeshes, false)) {
            hitRoofSet.add(hit.object);
          }

          this.cameraRaycaster.set(this.camCurrentPos, _vec3F.copy(_vec3C).negate());
          this.cameraRaycaster.near = 0.24;
          this.cameraRaycaster.far = Math.max(0.26, camDist - 0.2);
          for (const hit of this.cameraRaycaster.intersectObjects(this.cameraRoofMeshes, false)) {
            hitRoofSet.add(hit.object);
          }
        }

        // 2. Check small individual localized props (lamps, trees, signposts, bins, pavilion columns)
        // strictly between player and camera (zero grazing bubble, zero whole-building fade!)
        if (this.cameraOccluderMeshes.length > 0) {
          this.cameraRaycaster.set(_vec3B, _vec3C);
          this.cameraRaycaster.near = 0.2;
          this.cameraRaycaster.far = strictFar;
          for (const hit of this.cameraRaycaster.intersectObjects(this.cameraOccluderMeshes, false)) {
            const oIdx = this.meshToOccluderIdx.get(hit.object);
            if (oIdx !== undefined) hitOccluderIdxSet.add(oIdx);
          }

          this.cameraRaycaster.set(this.camCurrentPos, _vec3F.copy(_vec3C).negate());
          this.cameraRaycaster.near = 0.28;
          this.cameraRaycaster.far = Math.max(0.3, camDist - 0.2);
          for (const hit of this.cameraRaycaster.intersectObjects(this.cameraOccluderMeshes, false)) {
            const oIdx = this.meshToOccluderIdx.get(hit.object);
            if (oIdx !== undefined) hitOccluderIdxSet.add(oIdx);
          }
        }
      }
    }

    const fadeOutRate = 1 - Math.exp(-20.0 * dt);
    const fadeInRate = 1 - Math.exp(-16.0 * dt);

    // Fade ONLY true overhead canopies/roofs & classroom glass strictly obstructing the sightline or directly overhead
    for (const entry of this.cameraRoofs) {
      let occluded = false;
      if (allowFade) {
        if (hitRoofSet.has(entry.mesh)) {
          occluded = true;
        } else {
          const b = entry.box;
          const isOverheadRoof = b.min.y >= 2.0;
          const playerUnder =
            isOverheadRoof &&
            this.playerX >= b.min.x - 0.5 &&
            this.playerX <= b.max.x + 0.5 &&
            this.playerZ >= b.min.z - 0.5 &&
            this.playerZ <= b.max.z + 0.5 &&
            this.camCurrentPos.y >= b.min.y - 1.15;
          if (playerUnder) {
            occluded = true;
          }
        }
      }

      const targetOpacity = occluded ? 0.16 : 1.0;
      const rate = occluded ? fadeOutRate : fadeInRate;
      if (Math.abs(entry.currentOpacity - targetOpacity) > 0.005) {
        entry.currentOpacity = THREE.MathUtils.lerp(
          entry.currentOpacity,
          targetOpacity,
          rate,
        );
      } else {
        entry.currentOpacity = targetOpacity;
      }
      const isFaded = entry.currentOpacity < 0.985;
      const wasFaded = entry.mat.transparent;
      entry.mat.transparent = isFaded;
      entry.mat.opacity = isFaded ? entry.currentOpacity : 1.0;
      entry.mat.depthWrite = !isFaded;
      if (wasFaded !== isFaded) {
        entry.mat.needsUpdate = true;
      }
    }

    // Fade ONLY individual small/thin props strictly between camera and player (NEVER whole buildings or hedges!)
    for (let i = 0; i < this.cameraOccluders.length; i++) {
      const oEntry = this.cameraOccluders[i];
      const occluded = allowFade && hitOccluderIdxSet.has(i);
      const targetOpacity = occluded ? 0.22 : 1.0;
      const rate = occluded ? fadeOutRate : fadeInRate;

      if (Math.abs(oEntry.currentOpacity - targetOpacity) > 0.005) {
        oEntry.currentOpacity = THREE.MathUtils.lerp(
          oEntry.currentOpacity,
          targetOpacity,
          rate,
        );
      } else {
        oEntry.currentOpacity = targetOpacity;
      }
      const isFaded = oEntry.currentOpacity < 0.985;
      for (const mat of oEntry.mats) {
        const wasFaded = mat.transparent;
        mat.transparent = isFaded;
        mat.opacity = isFaded ? oEntry.currentOpacity : 1.0;
        mat.depthWrite = !isFaded;
        if (wasFaded !== isFaded) {
          mat.needsUpdate = true;
        }
      }
    }

    // Keep player model (Raka) ALWAYS visible in frame; gentle opacity floor (>= 0.55) only if physically pinched ultra-close
    let targetPlayerOpacity = 1.0;
    if (allowFade) {
      _vec3B.set(this.playerX, 1.48, this.playerZ);
      const camDistToHead = this.camCurrentPos.distanceTo(_vec3B);
      const proximity = computePlayerProximityOpacity(camDistToHead);
      targetPlayerOpacity = proximity.opacity;
    }

    const playerFadeRate = 1 - Math.exp(-20.0 * dt);
    if (Math.abs(this.playerCurrentOpacity - targetPlayerOpacity) > 0.004) {
      this.playerCurrentOpacity = THREE.MathUtils.lerp(
        this.playerCurrentOpacity,
        targetPlayerOpacity,
        playerFadeRate,
      );
    } else {
      this.playerCurrentOpacity = targetPlayerOpacity;
    }

    const playerFaded = this.playerCurrentOpacity < 0.985;
    this.playerRig.bodyGroup.visible = true;
    for (const mat of this.playerBodyMats) {
      const wasTransparent = mat.transparent;
      mat.transparent = playerFaded;
      mat.opacity = playerFaded ? this.playerCurrentOpacity : 1.0;
      mat.depthWrite = !playerFaded;
      if (wasTransparent !== playerFaded) {
        mat.needsUpdate = true;
      }
    }
    if (this.guideArrowMat) {
      const arrowOpacity = this.playerCurrentOpacity < 0.85 ? this.playerCurrentOpacity : 1.0;
      const arrowFaded = arrowOpacity < 0.985;
      const wasTransparent = this.guideArrowMat.transparent;
      this.guideArrowMat.transparent = arrowFaded;
      this.guideArrowMat.opacity = arrowFaded ? arrowOpacity : 1.0;
      this.guideArrowMat.depthWrite = !arrowFaded;
      if (wasTransparent !== arrowFaded) {
        this.guideArrowMat.needsUpdate = true;
      }
    }
  }

  private updateAmbientWorld(dt: number): void {
    // Smooth tidy object animations (chairs, pot, bench, desks, markers)
    this.tidyVisuals.forEach((entry, id) => {
      const state = this.tidyStates.get(id);
      const targetT = state?.done ? 1 : 0;
      if (Math.abs(entry.animT - targetT) > 0.002) {
        entry.animT =
          targetT > entry.animT
            ? Math.min(1, entry.animT + dt * 4.5)
            : Math.max(0, entry.animT - dt * 4.5);
        this.applyTidyTransform(entry);
      }
    });

    // Oren gentle tail sway & breathing
    if (this.orenRig.group.visible) {
      this.orenRig.tail.rotation.z = Math.sin(this.elapsed * 2.3) * 0.25;
      if (this.orenMode === 'door') {
        const dx = this.playerX - this.orenRig.group.position.x;
        const dz = this.playerZ - this.orenRig.group.position.z;
        this.orenRig.group.rotation.y = Math.atan2(dx, dz);
      } else if (this.orenMode === 'follow') {
        const tx = this.playerX - Math.sin(this.playerYaw) * 1.6;
        const tz = this.playerZ - Math.cos(this.playerYaw) * 1.6;
        const dx = tx - this.orenRig.group.position.x;
        const dz = tz - this.orenRig.group.position.z;
        if (Math.hypot(dx, dz) > 0.2) {
          this.orenRig.group.position.x += dx * Math.min(1, dt * 2.5);
          this.orenRig.group.position.z += dz * Math.min(1, dt * 2.5);
          this.orenRig.group.rotation.y = Math.atan2(dx, dz);
        }
      }
    }

    // Bima's Epilogue visual arc payoff: walks to front gate green bin and tosses his coffee cup!
    if (this.bimaEpilogueAnim > 0 && this.bimaEpilogueAnim < 1) {
      this.bimaEpilogueAnim = Math.min(1, this.bimaEpilogueAnim + dt * 0.45);
      const t = this.bimaEpilogueAnim;
      this.bimaRig.group.position.x = THREE.MathUtils.lerp(S(-8.0), S(-6.05), Math.min(1, t * 1.4));
      this.bimaRig.group.position.z = S(43.2);
      const walkSwing = t < 0.7 ? Math.sin(t * 22) * 0.5 : 0;
      this.bimaRig.leftLeg.rotation.x = walkSwing;
      this.bimaRig.rightLeg.rotation.x = -walkSwing;
      if (t >= 0.72) {
        this.bimaRig.rightArm.rotation.x = -1.1 * Math.sin(((t - 0.72) / 0.28) * Math.PI);
        if (t > 0.85 && this.bimaRig.propMesh && this.bimaRig.propMesh.visible) {
          this.bimaRig.propMesh.visible = false;
          this.spawnBurst(S(-5.4), 1.35, S(43.2), 0x2f5d3a, 20);
        }
      }
    }

    // Gentle Merah-Putih flagpole breeze sway & swimming pond turtles
    if (this.flagGroup) {
      this.flagGroup.rotation.y = Math.sin(this.elapsed * 2.1) * 0.16;
    }
    for (const turtle of this.turtles) {
      if (!turtle.swims) continue;
      turtle.angle += turtle.speed * dt;
      turtle.group.position.set(
        turtle.centerX + Math.cos(turtle.angle) * turtle.radius,
        0.34 + Math.sin(this.elapsed * 2.5 + turtle.angle) * 0.02,
        turtle.centerZ + Math.sin(turtle.angle) * turtle.radius,
      );
      turtle.group.rotation.y =
        -turtle.angle + (turtle.speed > 0 ? 0 : Math.PI);
    }

    // Trash & returnable item gentle bobbing
    this.trashMeshes.forEach((entry) => {
      if (!entry.group.visible) return;
      entry.visualGroup.rotation.y = this.elapsed * 0.85;
      entry.visualGroup.position.y = Math.sin(this.elapsed * 2.6 + entry.spec.x) * 0.04;
    });
    this.returnMeshes.forEach((entry) => {
      if (!entry.group.visible) return;
      entry.visualGroup.rotation.y = this.elapsed * 0.65;
      entry.visualGroup.position.y = Math.sin(this.elapsed * 2.4 + entry.spec.z) * 0.045;
    });

    // Flies orbiting active world trash
    for (const fly of this.flies) {
      const state = this.trashStates.get(fly.trashId);
      const active =
        Boolean(state) &&
        state!.status === 'world' &&
        state!.missionIndex === this.activeMissionIndex &&
        (this.chapterId === 'chapter1' ||
          this.chapterId === 'chapter2' ||
          this.chapterId === 'chapter3');
      fly.mesh.visible = active;
      if (!active || !state) continue;
      fly.angle += fly.speed * dt;
      fly.mesh.position.set(
        state.x + Math.cos(fly.angle) * fly.radius,
        state.y + fly.heightOffset + Math.sin(fly.angle * 2) * 0.06,
        state.z + Math.sin(fly.angle) * fly.radius,
      );
    }

    // Orbiting birds
    for (const bird of this.birds) {
      const a = this.elapsed * bird.orbitSpeed + bird.phase;
      const nx = bird.centerX + Math.cos(a) * bird.orbitRadius;
      const nz = bird.centerZ + Math.sin(a) * bird.orbitRadius;
      bird.group.position.set(nx, bird.baseHeight + Math.sin(a * 2) * 0.5, nz);
      bird.group.rotation.y = -a;
      const flap = Math.sin(this.elapsed * 7 + bird.phase) * 0.42;
      bird.leftWing.rotation.z = flap;
      bird.rightWing.rotation.z = -flap;
    }

    // Butterflies around Taman / Pendopo flowers
    for (const bf of this.butterflies) {
      if (!bf.group.visible) continue;
      const a = this.elapsed * bf.speed + bf.phase;
      bf.group.position.set(
        bf.centerX + Math.cos(a) * bf.radius,
        1.05 + Math.sin(a * 2.5) * 0.25,
        bf.centerZ + Math.sin(a) * bf.radius,
      );
      bf.group.rotation.y = -a + Math.PI / 2;
      const wingFlap = Math.abs(Math.sin(this.elapsed * 14 + bf.phase)) * 0.9;
      bf.leftWing.rotation.y = wingFlap;
      bf.rightWing.rotation.y = -wingFlap;
    }

    // Gently falling leaves around Giant Banyan & Taman
    for (const leaf of this.leaves) {
      leaf.x += leaf.vx * dt;
      leaf.y += leaf.vy * dt;
      leaf.z += leaf.vz * dt;
      if (leaf.y < 0.05) {
        leaf.y = 8.5 + Math.random() * 4.5;
        leaf.x = S(16) + Math.random() * S(18);
        leaf.z = S(26) + Math.random() * S(14);
      }
      leaf.mesh.position.set(leaf.x, leaf.y, leaf.z);
      leaf.mesh.rotation.x += leaf.rotSpeed * dt;
      leaf.mesh.rotation.z += leaf.rotSpeed * 0.7 * dt;
    }
  }

  private updateProximityAndGuide(): void {
    // 1. Road-following waypoint guidance for Prologue (Gerbang -> Kantin Ten) and inter-chapter transits
    const activeRouteKey =
      this.chapterId === 'prologue'
        ? 'prologue'
        : this.transitTarget === 'chapter2'
          ? 'chapter2'
          : this.transitTarget === 'chapter3'
            ? 'chapter3'
            : null;

    if (activeRouteKey !== null) {
      this.activeAction = null;
      this.nearestBin = null;
      this.nearestDropTarget = null;
      this.nearestSpotId = null;

      if (this.transitTarget !== null) {
        this.binRings.forEach((ring) => {
          (ring.material as THREE.MeshBasicMaterial).opacity = 0.28;
          ring.scale.setScalar(1.0);
        });
        this.dropTargetRings.forEach((ring) => {
          (ring.material as THREE.MeshBasicMaterial).opacity = 0.14;
          ring.scale.setScalar(1.0);
        });
      }

      const route = STORY_ROUTE_WAYPOINTS[activeRouteKey];
      const resolved = resolveRouteWaypoint(
        activeRouteKey,
        route,
        this.playerX,
        this.playerZ,
        this.routeWaypointIdx,
        WAYPOINT_ADVANCE_RADIUS,
        this.boxes,
        this.circles,
      );
      this.routeWaypointIdx = resolved.nextIndex;
      this.activeWaypoint = resolved.target;
      const finalGoal = route[route.length - 1];
      this.activeGoal = { x: finalGoal.x, z: finalGoal.z, label: finalGoal.label };

      this.guideArrow.visible = true;
      this.guideArrow.children.forEach((child) => {
        const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (m) {
          m.color.setHex(0xb4552d);
          m.emissive.setHex(0x7a3418);
        }
      });
      this.guideArrow.position.set(
        this.playerX,
        2.35 + Math.sin(this.elapsed * 4.5) * 0.08,
        this.playerZ,
      );
      this.guideArrow.rotation.y = Math.atan2(
        resolved.target.x - this.playerX,
        resolved.target.z - this.playerZ,
      );

      // Show pulsing vertical light beacon at the active road waypoint so players spot the next turn from afar
      this.waypointBeacon.visible = this.phase === 'playing';
      this.waypointBeacon.position.set(resolved.target.x, 0, resolved.target.z);
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 4.2);
      this.waypointBeaconRing.scale.setScalar(0.92 + pulse * 0.26);
      (this.waypointBeaconRing.material as THREE.MeshBasicMaterial).opacity = 0.52 + pulse * 0.36;
      (this.waypointBeaconBeam.material as THREE.MeshBasicMaterial).opacity = 0.2 + pulse * 0.18;
      this.waypointBeaconGem.position.y = 2.25 + Math.sin(this.elapsed * 3.8) * 0.28;
      this.waypointBeaconGem.rotation.y = this.elapsed * 2.1;
      return;
    }

    this.waypointBeacon.visible = false;
    this.activeWaypoint = null;
    this.activeGoal = null;

    // 2. Active Spot detection (for SpotChecklistNote visibility)
    const spot = findNearestSpot(
      this.playerX,
      this.playerZ,
      CAMPUS_SPOTS,
      this.activeMissionIndex,
    );
    this.nearestSpotId = spot?.id ?? null;

    // 3. Find nearby targets
    const { nearestInRange: bestBin, nearestAny: anyBin } = findNearestGeneralBin(
      this.playerX,
      this.playerZ,
      GENERAL_BINS,
    );
    this.nearestBin = bestBin;

    const bestDrop = findNearestDropTarget(
      this.playerX,
      this.playerZ,
      this.carriedReturnItem,
      DROP_TARGETS,
    );
    this.nearestDropTarget = bestDrop;

    const { nearestInRange: bestTrash } = findNearestTrash(
      this.playerX,
      this.playerZ,
      this.trashStates.values(),
      this.activeMissionIndex,
    );
    const bestWipe = findNearestWipeTask(
      this.playerX,
      this.playerZ,
      this.wipeStates.values(),
      this.activeMissionIndex,
    );
    const bestTidy = findNearestTidyTask(
      this.playerX,
      this.playerZ,
      this.tidyStates.values(),
      this.activeMissionIndex,
    );
    const bestReturn = this.carriedReturnItem
      ? null
      : findNearestReturnItem(
          this.playerX,
          this.playerZ,
          this.returnStates.values(),
          this.activeMissionIndex,
        );

    // Highlight ground rings for bins and accepted drop targets
    this.binRings.forEach((ring, id) => {
      const isHighlighted =
        this.carriedItems.length > 0 && bestBin !== null && bestBin.id === id;
      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.opacity = isHighlighted ? 0.95 : 0.28;
      ring.scale.setScalar(isHighlighted ? 1.24 : 1.0);
    });

    this.dropTargetRings.forEach((ring, id) => {
      const accepted = Boolean(
        this.carriedReturnItem?.acceptedTargetIds.includes(id),
      );
      const isNear = bestDrop?.id === id;
      const mat = ring.material as THREE.MeshBasicMaterial;
      mat.opacity = isNear ? 0.95 : accepted ? 0.65 : 0.14;
      ring.scale.setScalar(isNear ? 1.25 : accepted ? 1.12 : 1.0);
    });

    // 4. Resolve single best action prompt cleanly
    let resolved: ResolvedAction | null = null;
    if (bestDrop && this.carriedReturnItem) {
      resolved = {
        type: 'return_drop',
        id: this.carriedReturnItem.id,
        targetId: bestDrop.id,
        x: bestDrop.x,
        y: 1.55,
        z: bestDrop.z,
        label: `Antar ${this.carriedReturnItem.name}`,
        sublabel: `Ke ${bestDrop.name}`,
        keyBadge: 'E',
        isHold: false,
        verb: 'ANTAR',
        canInteract: true,
      };
    } else if (bestBin && this.carriedItems.length > 0) {
      resolved = {
        type: 'bin',
        id: bestBin.id,
        x: bestBin.x,
        y: 1.85,
        z: bestBin.z,
        label: `Buang ${this.carriedItems.length} sampah?`,
        sublabel: 'TONG SAMPAH',
        keyBadge: 'E',
        isHold: false,
        verb: 'BUANG',
        canInteract: true,
      };
    } else {
      // Compare closest actionable task in range
      const candidates: Array<{ distSq: number; action: ResolvedAction }> = [];
      const trashFull = this.carriedItems.length >= MAX_CARRY;

      if (bestReturn) {
        const dx = bestReturn.x - this.playerX;
        const dz = bestReturn.z - this.playerZ;
        candidates.push({
          distSq: dx * dx + dz * dz,
          action: {
            type: 'return_pickup',
            id: bestReturn.id,
            x: bestReturn.x,
            y: bestReturn.y + 0.65,
            z: bestReturn.z,
            label: bestReturn.name,
            sublabel: `Bawa ke ${bestReturn.ownerLabel}`,
            keyBadge: 'E',
            isHold: false,
            verb: 'AMBIL',
            canInteract: true,
          },
        });
      }

      if (bestTidy) {
        const dx = bestTidy.x - this.playerX;
        const dz = bestTidy.z - this.playerZ;
        candidates.push({
          distSq: dx * dx + dz * dz,
          action: {
            type: 'tidy',
            id: bestTidy.id,
            x: bestTidy.x,
            y: bestTidy.y + 0.9,
            z: bestTidy.z,
            label: bestTidy.name,
            sublabel: 'Rapikan ke tempat semula',
            keyBadge: 'E',
            isHold: false,
            verb: 'RAPIKAN',
            canInteract: true,
          },
        });
      }

      if (bestWipe) {
        const dx = bestWipe.interactX - this.playerX;
        const dz = bestWipe.interactZ - this.playerZ;
        candidates.push({
          distSq: dx * dx + dz * dz,
          action: {
            type: 'wipe',
            id: bestWipe.id,
            x: bestWipe.x,
            y: bestWipe.kind === 'whiteboard_chalk' ? 2.35 : bestWipe.y + 0.55,
            z: bestWipe.z,
            label: bestWipe.name,
            sublabel:
              bestWipe.actionVerb === 'HAPUS'
                ? 'Tahan / ketuk E untuk menghapus papan'
                : 'Tahan / ketuk E untuk mengelap bersih',
            keyBadge: 'TAHAN / KETUK E',
            isHold: true,
            verb: bestWipe.actionVerb,
            canInteract: true,
            wipeActionVerb: bestWipe.actionVerb,
          },
        });
      }

      if (bestTrash && !trashFull) {
        const dx = bestTrash.x - this.playerX;
        const dz = bestTrash.z - this.playerZ;
        candidates.push({
          distSq: dx * dx + dz * dz,
          action: {
            type: 'trash',
            id: bestTrash.id,
            x: bestTrash.x,
            y: bestTrash.y + 0.65,
            z: bestTrash.z,
            label: bestTrash.name,
            sublabel:
              bestTrash.isOthersTrash && bestTrash.missionIndex === 1
                ? 'Sampah orang lain (2x poin!)'
                : 'Angkat ke tangan',
            keyBadge: 'E',
            isHold: false,
            verb: 'AMBIL',
            canInteract: true,
            isOthersTrash: bestTrash.isOthersTrash && bestTrash.missionIndex === 1,
          },
        });
      }

      candidates.sort((a, b) => a.distSq - b.distSq);
      if (candidates.length > 0) {
        resolved = candidates[0].action;
      } else if (bestTrash && trashFull) {
        resolved = {
          type: 'trash',
          id: bestTrash.id,
          x: bestTrash.x,
          y: bestTrash.y + 0.65,
          z: bestTrash.z,
          label: bestTrash.name,
          sublabel: 'Tangan penuh (3/3) — buang ke tong dulu',
          keyBadge: 'PENUH',
          isHold: false,
          verb: 'PENUH',
          canInteract: false,
        };
      }
    }

    this.activeAction = resolved;

    // 5. Floating 3D guide arrow
    let guideX: number | null = null;
    let guideZ: number | null = null;
    let arrowGreen = false;

    if (this.carriedReturnItem) {
      let bestDistSq = Infinity;
      for (const dt of DROP_TARGETS) {
        if (!this.carriedReturnItem.acceptedTargetIds.includes(dt.id)) continue;
        const dSq = (dt.x - this.playerX) ** 2 + (dt.z - this.playerZ) ** 2;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          guideX = dt.x;
          guideZ = dt.z;
        }
      }
    } else {
      // Find nearest remaining world task in active mission
      let nearestTaskDistSq = Infinity;
      let nearestTaskX: number | null = null;
      let nearestTaskZ: number | null = null;
      const consider = (tx: number, tz: number) => {
        const dSq = (tx - this.playerX) ** 2 + (tz - this.playerZ) ** 2;
        if (dSq < nearestTaskDistSq) {
          nearestTaskDistSq = dSq;
          nearestTaskX = tx;
          nearestTaskZ = tz;
        }
      };

      if (this.carriedItems.length < MAX_CARRY) {
        this.trashStates.forEach((item) => {
          if (item.status === 'world' && item.missionIndex === this.activeMissionIndex) {
            consider(item.x, item.z);
          }
        });
      }
      this.wipeStates.forEach((w) => {
        if (!w.done && w.missionIndex === this.activeMissionIndex) {
          consider(w.interactX, w.interactZ);
        }
      });
      this.tidyStates.forEach((t) => {
        if (!t.done && t.missionIndex === this.activeMissionIndex) {
          consider(t.x, t.z);
        }
      });
      this.returnStates.forEach((r) => {
        if (r.status === 'world' && r.missionIndex === this.activeMissionIndex) {
          consider(r.x, r.z);
        }
      });

      const shouldPointBin =
        this.carriedItems.length >= MAX_CARRY ||
        (this.carriedItems.length > 0 && nearestTaskX === null);

      if (shouldPointBin && anyBin) {
        guideX = anyBin.x;
        guideZ = anyBin.z;
        arrowGreen = true;
      } else if (nearestTaskX !== null && nearestTaskZ !== null) {
        guideX = nearestTaskX;
        guideZ = nearestTaskZ;
      }
    }

    if (guideX !== null && guideZ !== null) {
      this.guideArrow.visible = true;
      const arrowColor = arrowGreen ? 0x2f5d3a : 0xb4552d;
      const arrowEmissive = arrowGreen ? 0x1d3d25 : 0x7a3418;
      this.guideArrow.children.forEach((child) => {
        const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (m) {
          m.color.setHex(arrowColor);
          m.emissive.setHex(arrowEmissive);
        }
      });
      this.guideArrow.position.set(
        this.playerX,
        2.32 + Math.sin(this.elapsed * 4.5) * 0.08,
        this.playerZ,
      );
      this.guideArrow.rotation.y = Math.atan2(
        guideX - this.playerX,
        guideZ - this.playerZ,
      );
    } else {
      this.guideArrow.visible = false;
    }
  }

  private updateParticles(dt: number): void {
    let anyUpdated = false;
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyUpdated = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        _mat4.makeTranslation(0, -50, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= 4.8 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.scale * (1 - p.life / p.maxLife);
      _vec3A.set(p.x, p.y, p.z);
      _scaleVec.set(s, s, s);
      _quat.identity();
      _mat4.compose(_vec3A, _quat, _scaleVec);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyUpdated) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) {
        this.particleMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  private projectToScreen(x: number, y: number, z: number): {
    screenX: number;
    screenY: number;
    visible: boolean;
  } {
    _vec3A.set(x, y, z).project(this.camera);
    const visible = _vec3A.z >= -1 && _vec3A.z <= 1;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    return {
      screenX: (_vec3A.x * 0.5 + 0.5) * width,
      screenY: (-_vec3A.y * 0.5 + 0.5) * height,
      visible,
    };
  }

  private emitHudSnapshot(): void {
    const activeDots: MinimapEntity[] = [];
    if (this.transitTarget === 'chapter2') {
      activeDots.push({
        id: 'transit_pendopo',
        x: PENDOPO_NADIA_GOAL.x,
        z: PENDOPO_NADIA_GOAL.z,
        kind: 'dropoff',
      });
    } else if (this.transitTarget === 'chapter3') {
      activeDots.push({
        id: 'transit_kelas',
        x: GEDUNG_D_CLASS_GOAL.x,
        z: GEDUNG_D_CLASS_GOAL.z,
        kind: 'dropoff',
      });
    } else {
      this.trashStates.forEach((item) => {
        if (item.status === 'world' && item.missionIndex === this.activeMissionIndex) {
          activeDots.push({
            id: item.id,
            x: item.x,
            z: item.z,
            kind: 'trash',
            isOthersTrash: item.isOthersTrash,
          });
        }
      });
      this.wipeStates.forEach((w) => {
        if (!w.done && w.missionIndex === this.activeMissionIndex) {
          activeDots.push({ id: w.id, x: w.interactX, z: w.interactZ, kind: 'wipe' });
        }
      });
      this.tidyStates.forEach((t) => {
        if (!t.done && t.missionIndex === this.activeMissionIndex) {
          activeDots.push({ id: t.id, x: t.x, z: t.z, kind: 'tidy' });
        }
      });
      this.returnStates.forEach((r) => {
        if (r.status === 'world' && r.missionIndex === this.activeMissionIndex) {
          activeDots.push({ id: r.id, x: r.x, z: r.z, kind: 'return' });
        }
      });
      if (this.carriedReturnItem) {
        for (const dt of DROP_TARGETS) {
          if (this.carriedReturnItem.acceptedTargetIds.includes(dt.id)) {
            activeDots.push({ id: dt.id, x: dt.x, z: dt.z, kind: 'dropoff' });
          }
        }
      }
    }

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    let nearbyPrompt: NearbyPrompt | null = null;
    let canInteract = false;
    let interactVerb: InteractVerb = 'AMBIL';
    let interactIsHold = false;

    if (
      this.phase === 'playing' &&
      this.chapterId !== 'prologue' &&
      this.transitTarget === null &&
      this.activeAction
    ) {
      const act = this.activeAction;
      const proj = this.projectToScreen(act.x, act.y, act.z);
      nearbyPrompt = {
        type: act.type,
        id: act.id,
        label: act.label,
        sublabel: act.sublabel,
        keyBadge: act.keyBadge,
        isHold: act.isHold,
        isOthersTrash: act.isOthersTrash,
        screenX: proj.visible ? proj.screenX : width * 0.5,
        screenY: proj.visible ? proj.screenY : height * 0.65,
        visible: true,
      };
      canInteract = act.canInteract;
      interactVerb = act.verb;
      interactIsHold = act.isHold;
    }

    let holdProgress: ActiveHoldProgress | null = null;
    if (this.activeWipeTaskId && this.wipeProgress > 0.005) {
      const task = this.wipeStates.get(this.activeWipeTaskId);
      if (task) {
        const proj = this.projectToScreen(
          task.x,
          task.kind === 'whiteboard_chalk' ? 2.15 : task.y + 0.55,
          task.z,
        );
        holdProgress = {
          taskId: task.id,
          label: task.name,
          actionVerb: task.actionVerb,
          progress: this.wipeProgress,
          screenX: proj.visible ? proj.screenX : width * 0.5,
          screenY: proj.visible ? proj.screenY : height * 0.5,
        };
      }
    }

    const reachedPrologueGoal =
      this.chapterId === 'prologue' &&
      Math.hypot(this.playerX - PROLOGUE_GOAL.x, this.playerZ - PROLOGUE_GOAL.z) < 6.5;

    const reachedTransitGoal =
      this.transitTarget === 'chapter2'
        ? Math.hypot(
            this.playerX - PENDOPO_NADIA_GOAL.x,
            this.playerZ - PENDOPO_NADIA_GOAL.z,
          ) < 6.5
        : this.transitTarget === 'chapter3'
          ? Math.hypot(
              this.playerX - GEDUNG_D_CLASS_GOAL.x,
              this.playerZ - GEDUNG_D_CLASS_GOAL.z,
            ) < 6.0 ||
            (this.playerX >= CLASSROOM_BOUNDS.minX - 2.0 &&
              this.playerX <= CLASSROOM_BOUNDS.maxX + 1.0 &&
              this.playerZ >= CLASSROOM_BOUNDS.minZ - 1.0 &&
              this.playerZ <= CLASSROOM_BOUNDS.maxZ + 2.0)
          : false;

    this.lastEmittedActionKey = this.activeAction
      ? `${this.activeAction.type}:${this.activeAction.id}:${this.activeAction.canInteract}`
      : '';
    this.lastEmittedSpotId = this.nearestSpotId;
    this.lastEmittedHoldActive = this.wipeProgress > 0.005;

    this.callbacks.onHudUpdate({
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      nearbyPrompt,
      nearGeneralBin: this.nearestBin !== null,
      nearestSpotId: this.nearestSpotId,
      holdProgress,
      canInteract,
      interactVerb,
      interactIsHold,
      activeDots,
      currentZoneLabel: getZoneLabelAt(this.playerX, this.playerZ),
      reachedPrologueGoal,
      reachedTransitGoal,
      activeWaypoint: this.activeWaypoint,
      activeGoal: this.activeGoal,
    });
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.isMobile = width < 900 || 'ontouchstart' in window;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.postProcessor?.setSize(width, height, this.renderer.getPixelRatio());
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    // When 2D Dev Map modal is open, suspend gameplay key handling (M/Esc handled by React Dev Map)
    if (this.devMapOverlayOpen) return;

    // Free Cam 3D / Top-Down 3D accepts WASD + Arrows + Q/E + Shift regardless of game phase
    if (this.devCamMode !== 'off') {
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      this.keys.add(e.code);
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.phase === 'playing' || this.phase === 'paused') {
        e.preventDefault();
        this.callbacks.onTogglePause();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (e.code === 'KeyE' && !this.keys.has(e.code)) {
      if (!this.advanceWipeTap()) {
        this.triggerInteract();
      }
    }

    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleWindowBlur = (): void => {
    this.keys.clear();
    this.mobileActionHeld = false;
    this.isPointerDragging = false;
    this.cameraPointerId = null;
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.keys.clear();
      this.mobileActionHeld = false;
      this.isPointerDragging = false;
      this.cameraPointerId = null;
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.devMapOverlayOpen) return;
    if (this.cameraPointerId !== null && this.cameraPointerId !== e.pointerId) return;
    if (this.devCamMode !== 'off') {
      this.isPointerDragging = true;
      this.cameraPointerId = e.pointerId;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      return;
    }
    if (this.phase !== 'playing') return;
    if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.45) {
      return;
    }
    this.isPointerDragging = true;
    this.cameraPointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.isPointerDragging || this.devMapOverlayOpen) return;
    if (this.cameraPointerId !== null && e.pointerId !== this.cameraPointerId) return;
    const dx = THREE.MathUtils.clamp(e.clientX - this.lastPointerX, -80, 80);
    const dy = THREE.MathUtils.clamp(e.clientY - this.lastPointerY, -80, 80);
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (this.devCamMode !== 'off') {
      this.freeCamYaw -= dx * 0.0052;
      this.freeCamPitch = THREE.MathUtils.clamp(
        this.freeCamPitch - dy * 0.0048,
        -Math.PI / 2 + 0.002,
        Math.PI / 2 - 0.04,
      );
      return;
    }

    if (this.phase !== 'playing') return;
    const mult = e.pointerType === 'touch' ? 0.65 : 1.0;
    this.rotateCameraBy(dx * mult, dy * mult);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.cameraPointerId !== null && e.pointerId !== this.cameraPointerId) return;
    this.isPointerDragging = false;
    this.cameraPointerId = null;
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.devCamMode === 'off' || this.devMapOverlayOpen) return;
    e.preventDefault();
    const dir = Math.sign(e.deltaY);
    if (this.devCamMode === 'topdown') {
      this.freeCamPos.y = THREE.MathUtils.clamp(
        this.freeCamPos.y * (dir > 0 ? 1.12 : 0.89),
        35,
        440,
      );
    } else {
      this.freeCamSpeed = THREE.MathUtils.clamp(
        this.freeCamSpeed * (dir < 0 ? 1.15 : 0.87),
        16,
        260,
      );
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleReducedMotionChange = (e: MediaQueryListEvent): void => {
    this.prefersReducedMotion = e.matches;
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    clearTimeout(this.rafId);

    this.reducedMotionQuery?.removeEventListener?.('change', this.handleReducedMotionChange);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.postProcessor?.dispose();
    this.postProcessor = null;
    this.skyEnvRT?.dispose();
    this.skyEnvRT = null;

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
