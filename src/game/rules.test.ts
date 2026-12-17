import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { DEV_MAP_LEGEND, buildCampusDevMapData, buildDevMapExportJson } from './devMapData';
import { shouldOpenDevMapFromHash, shouldOpenDevMapFromLocation } from './devMapGate';
import {
  createCanteenTable,
  createGeneralBin,
  createLostFoundBox,
  createTrayRack,
} from './campusModels';
import {
  CHECKER_TILE_PAIR_METERS,
  createCheckerPlazaTexture,
  createDitsintekBarrierGate,
  createGedungAB,
  createGedungCE,
  createGedungDWithClassroom,
  createGuardPost,
  createKantin10KV,
  createLabPsiComplex,
  createLabPsiSeatingPavilion,
  createMusala,
  createPedestrianBlockTexture,
  createPendopo,
  createPisdBuilding,
  createShrub,
  createSouthFrontHedgeWall,
  createUsuPressKiosk,
  createWayfindingSignpost,
  createWifiCornerOctagon,
  createWorldAlignedCheckerBoxGeometry,
  createWorldScaledHedgeBoxGeometry,
  HEDGE_FOLIAGE_TILE_METERS,
} from './fasilkomModels';
import {
  SKY_CLOUD_DRIFT_SPEED,
  SKY_DOME_RADIUS,
  SKY_LIGHTING_PRESETS,
  advanceSkyCloudTime,
  applySkyLightingPreset,
  computeSunFacingGlowStrength,
  createNaturalSkyRig,
  updateNaturalSkyRig,
} from './skySystem';
import {
  CAMERA_DEFAULT_DISTANCE,
  CAMERA_HARD_MIN_DISTANCE,
  CAMERA_MAX_DISTANCE,
  CAMERA_MAX_LIFT_PITCH,
  CAMERA_MIN_DISTANCE,
  CAMERA_MIN_FLOOR_Y,
  CAMERA_MOBILE_DISTANCE,
  CAMERA_SPHERE_RADIUS,
  CHAPTER_SPAWNS,
  DITCH_WATER_FLOW_DIRECTION,
  DITCH_WATER_FLOW_SPEED,
  DITCH_WATER_TILE_WORLD_LENGTH,
  MAX_ACTION_POINTS,
  PLAYER_RADIUS,
  PLAYER_SPRINT_SPEED,
  PLAYER_WALK_SPEED,
  POINTS_PICKUP,
  POINTS_RETURN_LOST,
  POINTS_RETURN_TRAY,
  POINTS_SPOT_STREAK_BONUS,
  POINTS_THROW_BIN,
  POINTS_TIDY,
  POINTS_WIPE,
  WAYPOINT_ADVANCE_RADIUS,
  advanceDitchWaterTime,
  calculateCleanliness,
  calculateGeneralBinPoints,
  calculatePickupPoints,
  calculateResponsibilityScore,
  calculateReturnPoints,
  clampVolume,
  computeDitchWaterWorldU,
  computeEffectiveVolume,
  computeGrade,
  computePlayerProximityOpacity,
  computeSpotProgress,
  findNearestDropTarget,
  findNearestGeneralBin,
  findNearestReturnItem,
  findNearestSpot,
  findNearestTidyTask,
  findNearestTrash,
  findNearestWipeTask,
  findPenetratedCameraVolume,
  formatReflectionReport,
  formatTimer,
  getZoneLabelAt,
  hasClearPathToPoint,
  isOnCampusRoadNetwork,
  percentToVolume,
  resolveCameraPositionOutsideBoxes,
  resolvePlayerMovement,
  resolveRouteWaypoint,
  resolveThirdPersonCamera,
  stepOrbitalCamera,
  stepThirdPersonCameraPosition,
  updateInterruptedSpotsOnAction,
  volumeToPercent,
} from './rules';
import {
  BERINGIN_SPEC,
  CAMPUS_LAMPS,
  CAMPUS_SHRUBS,
  CAMPUS_SPOTS,
  CAMPUS_TREES,
  CANTEEN_STALL,
  CENTRAL_SOUTH_HEDGES,
  CHECKER_PLAZA_RECT,
  CLASSROOM_BOUNDS,
  CLASSROOM_DESKS,
  DIREKTORAT_SI_BUILDING,
  DITSINTEK_BARRIER_SPEC,
  DROP_TARGETS,
  FASILKOM_SIGN_WALL,
  FLAGPOLE_SPEC,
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
  INITIAL_RETURN_ITEMS,
  INITIAL_TIDY_TASKS,
  INITIAL_TRASH_ITEMS,
  INITIAL_WIPE_TASKS,
  LAB_PSI_ANNEX_BUILDING,
  LAB_PSI_BUILDING,
  LAB_PSI_SEATING_SPEC,
  MOTORCYCLE_ROWS,
  MUSALA_BUILDING,
  OCTAGON_SPEC,
  PEDESTRIAN_ACCESS_WAYS,
  PENDOPO_NADIA_GOAL,
  PENDOPO_SPEC,
  PODIUM_SPEC,
  PROLOGUE_GOAL,
  S,
  SOLID_CAMERA_BOXES,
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
  WORLD_SCALE,
  buildAllCameraSolidVolumes,
  buildWorldObstacles,
} from './worldData';
import type {
  ReturnItemState,
  TidyTaskState,
  TrashItemState,
  WipeTaskState,
} from './types';

function makeFreshState(): {
  trash: TrashItemState[];
  wipes: WipeTaskState[];
  tidies: TidyTaskState[];
  returns: ReturnItemState[];
} {
  return {
    trash: INITIAL_TRASH_ITEMS.map((t) => ({ ...t, status: 'world' })),
    wipes: INITIAL_WIPE_TASKS.map((w) => ({ ...w, done: false })),
    tidies: INITIAL_TIDY_TASKS.map((t) => ({ ...t, done: false })),
    returns: INITIAL_RETURN_ITEMS.map((r) => ({ ...r, status: 'world' })),
  };
}

test('rebalanced scoring: best choices + all 6 spots + streak reaches 95-100 Responsibility & 95-100 Cleanliness', () => {
  const { trash, wipes, tidies, returns } = makeFreshState();
  // Sum exact raw points from all 26 trash, 3 wipes, 8 tidies, 4 returns, 6 streak bonuses
  const trashPts = trash.reduce(
    (sum, item) => sum + calculatePickupPoints(item) + calculateGeneralBinPoints([item]),
    0,
  );
  const wipePts = wipes.length * POINTS_WIPE;
  const tidyPts = tidies.length * POINTS_TIDY;
  const returnPts = returns.reduce((sum, r) => sum + calculateReturnPoints(r), 0);
  const streakPts = CAMPUS_SPOTS.length * POINTS_SPOT_STREAK_BONUS;
  const totalRaw = trashPts + wipePts + tidyPts + returnPts + streakPts;

  assert.equal(totalRaw, MAX_ACTION_POINTS);

  // Best choices: Ch1 (+10) + Ch2 (+10) + Ch3 (+10) = +30
  const resp = calculateResponsibilityScore({
    actionPointsEarned: totalRaw,
    choiceScoreDeltaSum: 30,
  });
  const clean = calculateCleanliness({
    disposedTrash: trash.length,
    totalTrash: trash.length,
    completedWipes: wipes.length,
    totalWipes: wipes.length,
    completedTidies: tidies.length,
    totalTidies: tidies.length,
    completedReturns: returns.length,
    totalReturns: returns.length,
    completedSpots: CAMPUS_SPOTS.length,
    totalSpots: CAMPUS_SPOTS.length,
    cleanlinessPenalty: 0,
  });

  assert.ok(resp >= 95 && resp <= 100, `Expected 95-100 Responsibility, got ${resp}`);
  assert.ok(clean >= 95 && clean <= 100, `Expected 95-100 Cleanliness, got ${clean}`);
  assert.equal(computeGrade(resp).grade, 'S');
});

test('rebalanced scoring: throwing all trash ONLY (skipping wipes, tidies, returns) caps Cleanliness <= 70', () => {
  const { trash, wipes, tidies, returns } = makeFreshState();
  const clean = calculateCleanliness({
    disposedTrash: trash.length,
    totalTrash: trash.length,
    completedWipes: 0,
    totalWipes: wipes.length,
    completedTidies: 0,
    totalTidies: tidies.length,
    completedReturns: 0,
    totalReturns: returns.length,
    completedSpots: 0,
    totalSpots: CAMPUS_SPOTS.length,
    cleanlinessPenalty: 0,
  });

  assert.ok(clean <= 70, `Expected trash-only Cleanliness <= 70, got ${clean}`);
  assert.equal(clean, 62);
});

test('rebalanced scoring: worst moral choices keep Responsibility < 50 even when all spots are completed', () => {
  // Worst choices: Ch1 (-12) + Ch2 (-12) + Ch3 (-16) = -40
  const resp = calculateResponsibilityScore({
    actionPointsEarned: MAX_ACTION_POINTS,
    choiceScoreDeltaSum: -40,
  });

  assert.ok(resp < 50, `Expected worst-choices Responsibility < 50, got ${resp}`);
  assert.equal(resp, 30);
});

test('action point helpers: Chapter 2 others trash awards 2x points; tray vs lost item points differ', () => {
  const normalTrash = INITIAL_TRASH_ITEMS.find((t) => t.missionIndex === 0)!;
  const ch2Others = INITIAL_TRASH_ITEMS.find(
    (t) => t.missionIndex === 1 && t.isOthersTrash,
  )!;
  assert.equal(calculatePickupPoints(normalTrash), POINTS_PICKUP);
  assert.equal(calculateGeneralBinPoints([normalTrash]), POINTS_THROW_BIN);
  assert.equal(calculatePickupPoints(ch2Others), POINTS_PICKUP * 2);
  assert.equal(calculateGeneralBinPoints([ch2Others]), POINTS_THROW_BIN * 2);

  assert.equal(calculateReturnPoints({ isTray: true }), POINTS_RETURN_TRAY);
  assert.equal(calculateReturnPoints({ isTray: false }), POINTS_RETURN_LOST);
});

test('Spot checklist & Beres Sekaligus streak bonus vs interruption tracking', () => {
  const { trash, wipes, tidies, returns } = makeFreshState();
  const spotK1 = CAMPUS_SPOTS.find((s) => s.id === 'spot_k1')!;
  const spotK2 = CAMPUS_SPOTS.find((s) => s.id === 'spot_k2')!;

  const p1Initial = computeSpotProgress({
    spot: spotK1,
    trashItems: trash,
    wipeTasks: wipes,
    tidyTasks: tidies,
    returnItems: returns,
    streakBonusSpotIds: new Set(),
  });
  // Meja 4 has 4 trash + 1 wipe + 2 chairs + 1 tray = 8 actions across 4 checklist rows
  assert.equal(p1Initial.rows.length, 4);
  assert.equal(p1Initial.totalActions, 8);
  assert.equal(p1Initial.completed, false);

  // Start working on spot_k1 (dispose 1 item)
  trash.find((t) => t.spotId === 'spot_k1')!.status = 'disposed';
  const p1Mid = computeSpotProgress({
    spot: spotK1,
    trashItems: trash,
    wipeTasks: wipes,
    tidyTasks: tidies,
    returnItems: returns,
    streakBonusSpotIds: new Set(),
  });
  const p2Initial = computeSpotProgress({
    spot: spotK2,
    trashItems: trash,
    wipeTasks: wipes,
    tidyTasks: tidies,
    returnItems: returns,
    streakBonusSpotIds: new Set(),
  });

  // Switching to spot_k2 while spot_k1 is half-done marks spot_k1 interrupted!
  const interrupted = updateInterruptedSpotsOnAction({
    actedSpotId: 'spot_k2',
    chapterSpotsProgress: [p1Mid, p2Initial],
    interruptedSpotIds: new Set(),
  });
  assert.equal(interrupted.has('spot_k1'), true);
  assert.equal(interrupted.has('spot_k2'), false);

  // Complete everything in spot_k1
  trash.forEach((t) => {
    if (t.spotId === 'spot_k1') t.status = 'disposed';
  });
  wipes.forEach((w) => {
    if (w.spotId === 'spot_k1') w.done = true;
  });
  tidies.forEach((t) => {
    if (t.spotId === 'spot_k1') t.done = true;
  });
  returns.forEach((r) => {
    if (r.spotId === 'spot_k1') r.status = 'returned';
  });

  const p1Done = computeSpotProgress({
    spot: spotK1,
    trashItems: trash,
    wipeTasks: wipes,
    tidyTasks: tidies,
    returnItems: returns,
    streakBonusSpotIds: new Set(['spot_k1']),
  });
  assert.equal(p1Done.completed, true);
  assert.equal(p1Done.remainingActions, 0);
  assert.equal(p1Done.earnedStreakBonus, true);
});

test('proximity finders detect nearest Spot, GeneralBin, Trash, Wipe, Tidy, ReturnItem, and DropTarget', () => {
  const { trash, wipes, tidies, returns } = makeFreshState();

  const spotK1 = CAMPUS_SPOTS.find((s) => s.id === 'spot_k1')!;
  const nearSpot = findNearestSpot(spotK1.x, spotK1.z, CAMPUS_SPOTS, 0);
  assert.equal(nearSpot?.id, 'spot_k1');

  const binK1 = GENERAL_BINS.find((b) => b.id === 'bin_kantin_1')!;
  const { nearestInRange: nearBin } = findNearestGeneralBin(binK1.x, binK1.z + 0.9, GENERAL_BINS);
  assert.equal(nearBin?.id, 'bin_kantin_1');

  const wipeK1 = wipes.find((w) => w.id === 'wipe_k1')!;
  const nearWipe = findNearestWipeTask(wipeK1.interactX, wipeK1.interactZ, wipes, 0);
  assert.equal(nearWipe?.id, 'wipe_k1');

  const tidyChair = tidies.find((t) => t.id === 'tidy_k1_chair1')!;
  const nearTidy = findNearestTidyTask(tidyChair.x, tidyChair.z, tidies, 0);
  assert.equal(nearTidy?.id, 'tidy_k1_chair1');

  const retTray = returns.find((r) => r.id === 'ret_k1_tray')!;
  const nearRet = findNearestReturnItem(retTray.x, retTray.z, returns, 0);
  assert.equal(nearRet?.id, 'ret_k1_tray');

  const trayRack = DROP_TARGETS.find((d) => d.id === 'drop_tray_rack')!;
  const carriedTray: ReturnItemState = { ...retTray, status: 'carried' };
  const nearDrop = findNearestDropTarget(trayRack.x, trayRack.z + 0.5, carriedTray, DROP_TARGETS);
  assert.equal(nearDrop?.id, 'drop_tray_rack');

  // Verify every Chapter 3 trash item is pickable
  const ch3Items = trash.filter((t) => t.missionIndex === 2);
  assert.equal(ch3Items.length, 8);
  for (const item of ch3Items) {
    const { nearestInRange } = findNearestTrash(item.x - 1.0, item.z, trash, 2);
    assert.ok(nearestInRange !== null, `Ch3 item ${item.id} must be pickable`);
  }
});

test('all Fasilkom-TI chapter spawns are obstacle-free and inside world bounds', () => {
  const { circles, boxes } = buildWorldObstacles();
  for (const [chapter, sp] of Object.entries(CHAPTER_SPAWNS)) {
    const res = resolvePlayerMovement(
      sp.x,
      sp.z,
      0,
      0,
      PLAYER_RADIUS,
      circles,
      boxes,
      WORLD_BOUND,
    );
    const drift = Math.hypot(res.x - sp.x, res.z - sp.z);
    assert.ok(
      drift < 0.01,
      `Spawn for ${chapter} (${sp.x}, ${sp.z}) overlaps an obstacle (pushed by ${drift.toFixed(2)}m)`,
    );
  }
});

test('Chapter 3 teacher desk aisle allows clean walking behind teacher desk to wipe whiteboard', () => {
  const { circles, boxes } = buildWorldObstacles();
  let px = TEACHER_DESK.x + 1.3;
  let pz = TEACHER_DESK.z - 2.0;

  for (let step = 0; step < 24; step++) {
    const res = resolvePlayerMovement(
      px,
      pz,
      0,
      0.2,
      PLAYER_RADIUS,
      circles,
      boxes,
      WORLD_BOUND,
    );
    px = res.x;
    pz = res.z;
  }
  assert.ok(pz > TEACHER_DESK.z + 1.5, `Player must pass behind teacher desk cleanly (pz=${pz})`);
});

test('reflection report & timer formatting contain zero sorting/category wording', () => {
  assert.equal(formatTimer(125), '02:05');
  const report = formatReflectionReport({
    responsibilityScore: 98,
    cleanlinessScore: 100,
    grade: computeGrade(98),
    completedSpots: 6,
    totalSpots: 6,
    streakBonuses: 6,
    choices: [],
    preSurvey: 'kadang',
    postSurvey: 'ya_selalu',
    reflections: {
      feelingOthersTrash: 'Lega saat tempatnya rapi',
      habitToChange: 'Selalu balikin nampan dan lap meja',
      whyUserResponsibility: 'Karena kampus ruang bersama',
    },
  });
  assert.match(report, /Spot Beres Tuntas\s*:\s*6\/6/);
  assert.doesNotMatch(report, /pilah|organik|anorganik|residu|kategori/i);
});

test('audio volume helpers clamp and mute accurately', () => {
  assert.equal(clampVolume(-0.4), 0);
  assert.equal(clampVolume(1.5), 1);
  assert.equal(computeEffectiveVolume(0.75, false), 0.75);
  assert.equal(computeEffectiveVolume(0.75, true), 0);
  assert.equal(volumeToPercent(0.65), 65);
  assert.equal(percentToVolume(80), 0.8);
});

test('sliding collision glides smoothly along walls, motorcycle rows, and circular pillars', () => {
  const { circles, boxes } = buildWorldObstacles();
  const mr3 = MOTORCYCLE_ROWS.find((r) => r.id === 'mr3')!;
  // Slide diagonally into moto_mr3 south edge (player slides East along +X)
  let px = mr3.minX - 0.35;
  let pz = mr3.maxZ + 0.7;
  for (let i = 0; i < 28; i++) {
    const res = resolvePlayerMovement(px, pz, 0.22, -0.16, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    px = res.x;
    pz = res.z;
  }
  assert.ok(px > mr3.minX + 3.2, `Expected player to glide cleanly along motorcycle row (+X), got px=${px.toFixed(2)}`);

  // Slide diagonally around the giant Beringin circular bench without snagging
  let cx = BERINGIN_SPEC.x - (BERINGIN_SPEC.benchRadius + 1.0);
  let cz = BERINGIN_SPEC.z + (BERINGIN_SPEC.benchRadius + 1.0);
  for (let i = 0; i < 36; i++) {
    const res = resolvePlayerMovement(cx, cz, 0.14, -0.24, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    cx = res.x;
    cz = res.z;
  }
  assert.ok(cz < BERINGIN_SPEC.z + 0.8, `Expected player to glide past Beringin bench cleanly (-Z), got cz=${cz.toFixed(2)}`);
});

test('wide parking aisles, USU Press gap, 5-road satellite walkability, and Kantin Ten signposts', () => {
  const { circles, boxes } = buildWorldObstacles();

  // Motorcycle rows leave generous Z aisle, X aisle, and wide eastern road (X=S(26.0))
  const mr1 = MOTORCYCLE_ROWS.find((r) => r.id === 'mr1')!;
  const mr2 = MOTORCYCLE_ROWS.find((r) => r.id === 'mr2')!;
  const mr3 = MOTORCYCLE_ROWS.find((r) => r.id === 'mr3')!;
  assert.ok(mr1.minZ - mr2.maxZ >= S(4.0), 'Motorcycle rows must have wide Z aisle');
  assert.ok(mr3.minX - mr1.maxX >= S(3.5), 'Motorcycle blocks must have wide X aisle');
  assert.ok(S(26.0) - mr3.maxX >= S(4.0), 'Motorcycle parking must keep Jalan Sisi Timur wide open');

  // USU Press (fotokopi) has generous gap to Gedung E (contains Jalan Utama 5a)
  const usuGap = GEDUNG_E.minX - USU_PRESS_BUILDING.maxX;
  assert.ok(usuGap >= S(10.0), `Expected USU Press <-> Gedung E gap >= ${S(10.0)}m, got ${usuGap.toFixed(2)}m`);

  // Fasilkom sign wall behind podium has >= 1.5m walkway
  const signGap = (FASILKOM_SIGN_WALL.z - FASILKOM_SIGN_WALL.depth / 2) - PODIUM_SPEC.maxZ;
  assert.ok(signGap >= 1.5, `Expected Fasilkom sign wall <-> Podium gap >= 1.5m, got ${signGap.toFixed(2)}m`);

  // Full satellite 5-road walkability check:
  // GATE AWAL -> 5a Jalan Utama -> 5e Melintang Utara -> 5d Jalan Sisi Timur -> Kantin Ten (Bab 1)
  // -> 5d Jalan Sisi Timur -> Pendopo Nadia (Bab 2) -> 5b Melintang Selatan -> 5c Jalan Tengah
  // -> Ruang Kelas Gedung D (Bab 3) -> C/D walkway -> 5d Jalan Sisi Timur
  const waypoints: Array<[number, number]> = [
    [CHAPTER_SPAWNS.prologue.x, CHAPTER_SPAWNS.prologue.z],
    [S(-9.0), S(42.0)],
    [S(-9.0), S(24.0)],
    [DITSINTEK_BARRIER_SPEC.pedestrianGaps.west.centerX, 37.8],
    [DITSINTEK_BARRIER_SPEC.pedestrianGaps.west.centerX, 31.8],
    [S(-9.0), S(-22.0)],
    [S(26.0), S(-22.0)],
    [S(26.0), S(-43.5)],
    [PROLOGUE_GOAL.x, PROLOGUE_GOAL.z + 2.6],
    [S(26.0), S(-43.5)],
    [S(26.0), S(24.0)],
    [S(26.0), S(37.5)],
    [PENDOPO_NADIA_GOAL.x, PENDOPO_NADIA_GOAL.z],
    [S(26.0), S(24.0)],
    [S(6.5), S(24.0)],
    [S(6.5), S(-2.0)],
    [GEDUNG_D_CLASS_GOAL.x, GEDUNG_D_CLASS_GOAL.z],
    [S(11.4), S(0.4)],
    [S(26.0), S(0.4)],
  ];
  let wx = waypoints[0][0];
  let wz = waypoints[0][1];
  for (let i = 1; i < waypoints.length; i++) {
    const [tx, tz] = waypoints[i];
    for (let step = 0; step < 720; step++) {
      const dx = tx - wx;
      const dz = tz - wz;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.45) break;
      const move = Math.min(0.32, dist);
      const next = resolvePlayerMovement(
        wx,
        wz,
        (dx / dist) * move,
        (dz / dist) * move,
        PLAYER_RADIUS,
        circles,
        boxes,
        WORLD_BOUND,
      );
      wx = next.x;
      wz = next.z;
    }
    assert.ok(
      Math.hypot(tx - wx, tz - wz) < 1.1,
      `Failed unobstructed walk to waypoint #${i} (${tx}, ${tz}), stopped at (${wx.toFixed(2)}, ${wz.toFixed(2)})`,
    );
  }

  // Intersection signposts exist and cover Pendopo, Kantin Ten, Gedung D, Parkiran, Gerbang
  assert.ok(WAYFINDING_SIGNPOSTS.length >= 5);
  const allLabels = new Set(WAYFINDING_SIGNPOSTS.flatMap((s) => s.blades.map((b) => b.label)));
  assert.ok(allLabels.has('Pendopo'));
  assert.ok(allLabels.has('Kantin Ten'));
  assert.ok(allLabels.has('Gedung D'));
  assert.ok(allLabels.has('Parkiran'));
  assert.ok(allLabels.has('Gerbang'));

  // Solid camera anti-clipping boxes cover all key satellite buildings
  const camIds = new Set(SOLID_CAMERA_BOXES.map((b) => b.id));
  assert.ok(camIds.has('cam_usu_press'));
  assert.ok(camIds.has('cam_gedung_d_back'));
  assert.ok(camIds.has('cam_gedung_d_east'));
  assert.ok(camIds.has('cam_gedung_ditsintek'));
  assert.ok(camIds.has('cam_direktorat_si'));
  assert.ok(camIds.has('cam_kantin_ten'));
  assert.ok(camIds.has('cam_b_musala_link'));
});

test('Blocker fixes: Gate Awal straight exit, solid Gedung B/Musholla east face, and Z=+24 Plaza loop', () => {
  const { circles, boxes } = buildWorldObstacles();

  // 1) Gate Awal straight north walk from center and east lane with zero X snag
  for (const [startX, startZ] of [
    [S(-9.0), S(49.5)],
    [S(-7.2), S(47.5)],
  ] as Array<[number, number]>) {
    let px = startX;
    let pz = startZ;
    for (let step = 0; step < 140; step++) {
      const next = resolvePlayerMovement(px, pz, 0, -0.25, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
      px = next.x;
      pz = next.z;
    }
    assert.ok(
      pz <= S(34.5) && Math.abs(px - startX) < 0.05,
      `Gate Awal path from (${startX}, ${startZ}) snagged at (${px.toFixed(2)}, ${pz.toFixed(2)})`,
    );
  }

  // 2) Gedung B east face, Musholla east face, and sealed gap between them block west intrusion & slide cleanly north
  for (const testZ of [S(40.0), S(35.0), S(31.5), S(28.0)]) {
    let px = S(-11.5);
    let pz = testZ;
    for (let step = 0; step < 60; step++) {
      const next = resolvePlayerMovement(px, pz, -0.25, 0, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
      px = next.x;
      pz = next.z;
    }
    const minAllowedX = testZ >= S(30.6) ? GEDUNG_B.maxX + 0.3 : MUSALA_BUILDING.maxX + 0.3;
    assert.ok(
      px >= minAllowedX,
      `Player intruded into Gedung B/Musholla east face at Z=${testZ}: px=${px.toFixed(2)} < ${minAllowedX.toFixed(2)}`,
    );
  }
  // Sliding diagonally NW along Gedung B -> Musholla east wall glides north without getting stuck
  let sx = S(-12.5);
  let sz = S(42.0);
  for (let step = 0; step < 180; step++) {
    const next = resolvePlayerMovement(sx, sz, -0.12, -0.24, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    sx = next.x;
    sz = next.z;
    if (sz >= GEDUNG_B.minZ - 0.1 && sz <= GEDUNG_B.maxZ + 0.1) {
      assert.ok(
        sx > GEDUNG_B.maxX + 0.3,
        `Player intruded into Gedung B during NW glide at Z=${sz.toFixed(2)}: X=${sx.toFixed(2)}`,
      );
    } else if (sz >= MUSALA_BUILDING.minZ - 0.1 && sz <= GEDUNG_B.minZ) {
      assert.ok(
        sx > MUSALA_BUILDING.maxX + 0.3,
        `Player intruded into Musholla/gap during NW glide at Z=${sz.toFixed(2)}: X=${sx.toFixed(2)}`,
      );
    }
  }
  assert.ok(sz <= S(24.5), `Expected clean north glide along Gedung B/Musholla east face, stopped at Z=${sz.toFixed(2)}`);

  // 3) South corridor between Gedung B and Gedung A has wide clear width
  assert.ok(
    GEDUNG_A.minX - GEDUNG_B.maxX >= S(11.0),
    `Expected >= ${S(11.0)}m corridor between Gedung B and Gedung A, got ${(GEDUNG_A.minX - GEDUNG_B.maxX).toFixed(2)}m`,
  );

  // 4) Persimpangan Melintang Selatan x Plaza Gedung A: walking from Plaza around north of Gedung A back onto Jalan Utama is completely open
  const plazaLoop: Array<[number, number]> = [
    [S(13.5), S(32.0)],
    [S(13.5), S(26.8)],
    [S(3.0), S(26.8)],
    [S(-9.0), S(24.0)],
    [DITSINTEK_BARRIER_SPEC.pedestrianGaps.west.centerX, 37.8],
    [DITSINTEK_BARRIER_SPEC.pedestrianGaps.west.centerX, 31.8],
    [S(-9.0), S(10.0)],
  ];
  let lx = plazaLoop[0][0];
  let lz = plazaLoop[0][1];
  for (let i = 1; i < plazaLoop.length; i++) {
    const [tx, tz] = plazaLoop[i];
    for (let step = 0; step < 360; step++) {
      const dx = tx - lx;
      const dz = tz - lz;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.35) break;
      const move = Math.min(0.28, dist);
      const next = resolvePlayerMovement(
        lx,
        lz,
        (dx / dist) * move,
        (dz / dist) * move,
        PLAYER_RADIUS,
        circles,
        boxes,
        WORLD_BOUND,
      );
      lx = next.x;
      lz = next.z;
    }
    assert.ok(
      Math.hypot(tx - lx, tz - lz) < 0.6,
      `Plaza -> Jalan Melintang -> Jalan Utama loop blocked near (${tx}, ${tz}), stopped at (${lx.toFixed(2)}, ${lz.toFixed(2)})`,
    );
  }
});

test('Blocker fixes: camera anti-clipping never enters any building wall or roof across all campus corridors', () => {
  const samplePoints: Array<{ label: string; x: number; z: number }> = [];
  // Jalan Utama
  for (let z = 48; z >= -34; z -= 4) {
    samplePoints.push({ label: `Jalan Utama center Z=${S(z)}`, x: S(-9.0), z: S(z) });
    if (z >= 24 && z <= 44) {
      samplePoints.push({ label: `Jalan Utama west edge Z=${S(z)}`, x: S(-12.0), z: S(z) });
      samplePoints.push({ label: `Jalan Utama east edge Z=${S(z)}`, x: S(-6.0), z: S(z) });
    }
  }
  // Jalan Tengah Blok
  for (let z = 22; z >= -20; z -= 4) {
    samplePoints.push({ label: `Jalan Tengah Z=${S(z)}`, x: S(6.5), z: S(z) });
  }
  // Jalan Sisi Timur
  for (let z = 36; z >= -42; z -= 4) {
    samplePoints.push({ label: `Jalan Sisi Timur Z=${S(z)}`, x: S(26.0), z: S(z) });
  }
  // Jalan Melintang Selatan & Utara
  for (let x = -9; x <= 26; x += 5) {
    samplePoints.push({ label: `Melintang Selatan X=${S(x)}`, x: S(x), z: S(24.0) });
    samplePoints.push({ label: `Melintang Utara X=${S(x)}`, x: S(x), z: S(-22.0) });
  }

  const camDist = CAMERA_DEFAULT_DISTANCE;
  const camHeight = 5.0;
  const headY = 1.65;

  for (const pt of samplePoints) {
    for (let k = 0; k < 8; k++) {
      const yaw = (k * Math.PI) / 4;
      const head = { x: pt.x, y: headY, z: pt.z };
      const desired = {
        x: pt.x - Math.sin(yaw) * camDist,
        y: camHeight,
        z: pt.z + Math.cos(yaw) * camDist,
      };
      const resolved = resolveCameraPositionOutsideBoxes(
        head,
        desired,
        SOLID_CAMERA_BOXES,
        WORLD_BOUND,
        0.42,
        0.38,
      );

      for (const box of SOLID_CAMERA_BOXES) {
        const inside =
          resolved.x > box.minX - 0.3 &&
          resolved.x < box.maxX + 0.3 &&
          resolved.z > box.minZ - 0.3 &&
          resolved.z < box.maxZ + 0.3 &&
          resolved.y < box.maxY + 0.25;
        assert.ok(
          !inside,
          `Camera clipped inside ${box.id} at ${pt.label} (yaw=${yaw.toFixed(2)}): cam=(${resolved.x.toFixed(2)}, ${resolved.y.toFixed(2)}, ${resolved.z.toFixed(2)})`,
        );
      }
    }
  }
});

test('Central-south hedge gaps: strictly confined to Gedung Ditsintek & Gedung C fronts with full road-width openings', () => {
  const { circles, boxes } = buildWorldObstacles();

  // 1) Hedge segments never encroach onto any of the three north-south roads
  const roadSpans: Array<{ name: string; minX: number; maxX: number }> = [
    { name: 'Jalan Utama (5a)', minX: S(-12.8), maxX: S(-5.2) },
    { name: 'Jalan Tengah Blok (5c)', minX: S(4.0), maxX: S(9.0) },
    { name: 'Jalan Sisi Timur (5d)', minX: S(23.4), maxX: S(28.6) },
  ];
  for (const h of CENTRAL_SOUTH_HEDGES) {
    for (const r of roadSpans) {
      const overlaps = h.maxX > r.minX && h.minX < r.maxX;
      assert.equal(overlaps, false, `Hedge ${h.id} overlaps ${r.name}`);
    }
    const insideDitsintek = h.minX >= GEDUNG_DITSINTEK.minX && h.maxX <= GEDUNG_DITSINTEK.maxX;
    const insideGedungC = h.minX >= GEDUNG_C.minX && h.maxX <= GEDUNG_C.maxX;
    assert.ok(
      insideDitsintek || insideGedungC,
      `Hedge ${h.id} (${h.minX}..${h.maxX}) must stay strictly along Gedung Ditsintek or Gedung C south face`,
    );
  }

  // 2) Full unobstructed north walks from Plaza Gedung A / Jalan Melintang Selatan to Parkiran Mahasiswa & Kantin Ten Meja 4
  const routes: Array<{ name: string; path: Array<[number, number]> }> = [
    {
      name: 'Via Jalan Tengah Blok',
      path: [
        [S(14.0), S(26.5)],
        [S(6.5), S(24.0)],
        [S(6.5), S(18.0)],
        [S(6.5), S(-22.0)],
        [S(26.0), S(-22.0)],
        [S(26.0), S(-43.5)],
        [PROLOGUE_GOAL.x, PROLOGUE_GOAL.z + 2.6],
      ],
    },
    {
      name: 'Via Jalan Sisi Timur',
      path: [
        [S(22.0), S(26.5)],
        [S(26.0), S(24.0)],
        [S(26.0), S(18.0)],
        [S(26.0), S(-22.0)],
        [S(26.0), S(-43.5)],
        [PROLOGUE_GOAL.x, PROLOGUE_GOAL.z + 2.6],
      ],
    },
    {
      name: 'Via Jalan Utama',
      path: [
        [S(4.0), S(26.5)],
        [S(-9.0), S(24.0)],
        [DITSINTEK_BARRIER_SPEC.pedestrianGaps.west.centerX, 37.8],
        [DITSINTEK_BARRIER_SPEC.pedestrianGaps.west.centerX, 31.8],
        [S(-9.0), S(14.0)],
        [S(-9.0), S(-22.0)],
        [S(26.0), S(-22.0)],
        [S(26.0), S(-43.5)],
        [PROLOGUE_GOAL.x, PROLOGUE_GOAL.z + 2.6],
      ],
    },
  ];

  for (const route of routes) {
    let wx = route.path[0][0];
    let wz = route.path[0][1];
    for (let i = 1; i < route.path.length; i++) {
      const [tx, tz] = route.path[i];
      for (let step = 0; step < 720; step++) {
        const dx = tx - wx;
        const dz = tz - wz;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) break;
        const move = Math.min(0.32, dist);
        const next = resolvePlayerMovement(
          wx,
          wz,
          (dx / dist) * move,
          (dz / dist) * move,
          PLAYER_RADIUS,
          circles,
          boxes,
          WORLD_BOUND,
        );
        wx = next.x;
        wz = next.z;
      }
      assert.ok(
        Math.hypot(tx - wx, tz - wz) < 0.8,
        `${route.name} blocked near (${tx}, ${tz}), stopped at (${wx.toFixed(2)}, ${wz.toFixed(2)})`,
      );
    }
  }

  // 3) Camera anti-clipping sweep through all 3 hedge-gap intersections
  for (const roadX of [S(-9.0), S(6.5), S(26.0)]) {
    for (let z = 26; z >= 16; z -= 1) {
      const wz = S(z);
      for (let k = 0; k < 8; k++) {
        const yaw = (k * Math.PI) / 4;
        const head = { x: roadX, y: 1.65, z: wz };
        const desired = {
          x: roadX - Math.sin(yaw) * CAMERA_DEFAULT_DISTANCE,
          y: 5.0,
          z: wz + Math.cos(yaw) * CAMERA_DEFAULT_DISTANCE,
        };
        const resolved = resolveCameraPositionOutsideBoxes(
          head,
          desired,
          SOLID_CAMERA_BOXES,
          WORLD_BOUND,
          0.42,
          0.38,
        );
        for (const box of SOLID_CAMERA_BOXES) {
          const inside =
            resolved.x > box.minX - 0.3 &&
            resolved.x < box.maxX + 0.3 &&
            resolved.z > box.minZ - 0.3 &&
            resolved.z < box.maxZ + 0.3 &&
            resolved.y < box.maxY + 0.25;
          assert.ok(
            !inside,
            `Camera clipped inside ${box.id} at hedge-gap X=${roadX}, Z=${wz}, yaw=${yaw.toFixed(2)}`,
          );
        }
      }
    }
  }
});

test('Road-following waypoint navigation: all 3 chapter routes auto-advance cleanly without hitting buildings or grass pockets', () => {
  const { circles, boxes } = buildWorldObstacles();

  // 1) Every waypoint in all 3 routes sits in open, obstacle-free walkable space (except final goal which may be right by a table/desk)
  for (const [routeKey, waypoints] of Object.entries(STORY_ROUTE_WAYPOINTS)) {
    assert.ok(waypoints.length >= 5, `Route ${routeKey} should have a multi-step road waypoint chain`);
    for (let i = 0; i < waypoints.length - 1; i++) {
      const wp = waypoints[i];
      const res = resolvePlayerMovement(wp.x, wp.z, 0, 0, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
      const drift = Math.hypot(res.x - wp.x, res.z - wp.z);
      assert.ok(
        drift < 0.05,
        `Waypoint ${routeKey}[${i}] (${wp.label} @ ${wp.x}, ${wp.z}) overlaps obstacle by ${drift.toFixed(2)}m`,
      );
    }
  }

  // 2) Simulated autonomous player following ONLY resolveRouteWaypoint completes every inter-chapter transit
  const sims: Array<{
    routeKey: 'prologue' | 'chapter2' | 'chapter3';
    startX: number;
    startZ: number;
    goalX: number;
    goalZ: number;
    arriveDist: number;
  }> = [
    {
      routeKey: 'prologue',
      startX: CHAPTER_SPAWNS.prologue.x,
      startZ: CHAPTER_SPAWNS.prologue.z,
      goalX: PROLOGUE_GOAL.x,
      goalZ: PROLOGUE_GOAL.z,
      arriveDist: 4.2,
    },
    {
      routeKey: 'chapter2',
      startX: PROLOGUE_GOAL.x,
      startZ: PROLOGUE_GOAL.z + 2.8,
      goalX: PENDOPO_NADIA_GOAL.x,
      goalZ: PENDOPO_NADIA_GOAL.z,
      arriveDist: 4.2,
    },
    {
      routeKey: 'chapter3',
      startX: PENDOPO_NADIA_GOAL.x,
      startZ: PENDOPO_NADIA_GOAL.z,
      goalX: GEDUNG_D_CLASS_GOAL.x,
      goalZ: GEDUNG_D_CLASS_GOAL.z,
      arriveDist: 3.6,
    },
  ];

  for (const sim of sims) {
    let px = sim.startX;
    let pz = sim.startZ;
    let wpIdx = 0;
    const route = STORY_ROUTE_WAYPOINTS[sim.routeKey];

    for (let step = 0; step < 2400; step++) {
      if (Math.hypot(sim.goalX - px, sim.goalZ - pz) <= sim.arriveDist) break;
      const resolved = resolveRouteWaypoint(sim.routeKey, route, px, pz, wpIdx, WAYPOINT_ADVANCE_RADIUS);
      wpIdx = resolved.nextIndex;
      const dx = resolved.target.x - px;
      const dz = resolved.target.z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.05) continue;
      const move = Math.min(0.32, dist);
      const next = resolvePlayerMovement(
        px,
        pz,
        (dx / dist) * move,
        (dz / dist) * move,
        PLAYER_RADIUS,
        circles,
        boxes,
        WORLD_BOUND,
      );
      px = next.x;
      pz = next.z;
    }

    const finalDist = Math.hypot(sim.goalX - px, sim.goalZ - pz);
    assert.ok(
      finalDist <= sim.arriveDist,
      `Following ${sim.routeKey} waypoints failed to reach goal: stopped at (${px.toFixed(2)}, ${pz.toFixed(2)}), dist=${finalDist.toFixed(2)}m`,
    );
  }

  // 3) Strict sequential rule: deviating east into Jalan Sisi Timur while at idx=0 or idx=1
  // MUST NOT skip unvisited waypoints (nextIndex stays unchanged, never jumps to "Akses Parkiran Mahasiswa")!
  const eastDeviation0 = resolveRouteWaypoint(
    'prologue',
    STORY_ROUTE_WAYPOINTS.prologue,
    S(26.0),
    S(32.0),
    0,
    WAYPOINT_ADVANCE_RADIUS,
    boxes,
    circles,
  );
  assert.equal(eastDeviation0.nextIndex, 0, 'Deviating east at south corridor must NOT skip wp_p1 (idx 0)');
  assert.doesNotMatch(eastDeviation0.target.label, /Parkiran/i, 'Must NEVER jump to Parkiran while still in south corridor');

  const eastDeviation1 = resolveRouteWaypoint(
    'prologue',
    STORY_ROUTE_WAYPOINTS.prologue,
    S(26.0),
    S(8.0),
    1,
    WAYPOINT_ADVANCE_RADIUS,
    boxes,
    circles,
  );
  assert.equal(eastDeviation1.nextIndex, 1, 'Deviating into parallel corridor must NOT skip unvisited wp_p2 (idx 1)');
  assert.doesNotMatch(eastDeviation1.target.label, /Parkiran/i);

  // 4) Contrasting pedestrian guide paving strips cover the main story road network
  assert.ok(GUIDE_PAVING_STRIPS.length >= 6);
  const stripIds = new Set(GUIDE_PAVING_STRIPS.map((s) => s.id));
  assert.ok(stripIds.has('gp_gate_main'));
  assert.ok(stripIds.has('gp_south_cross'));
  assert.ok(stripIds.has('gp_mid_road'));
  assert.ok(stripIds.has('gp_north_cross'));
  assert.ok(stripIds.has('gp_east_road'));
});

test('Non-enclosing hedges: east north-south hedge fence removed, short building-front patches only, and open grass exits in all directions', () => {
  const { circles, boxes } = buildWorldObstacles();

  // 1) No enclosing interior hedge/fence obstacle box exists (front perimeter hedges strictly sit along southern edge Z >= S(45.0))
  const interiorHedgeBoxes = boxes.filter(
    (b) => /hedge|fence|pagar/i.test(b.id) && b.minZ < S(44.8),
  );
  assert.equal(
    interiorHedgeBoxes.length,
    0,
    `Expected zero interior enclosing hedge/fence boxes, found: ${interiorHedgeBoxes.map((b) => b.id).join(', ')}`,
  );

  // 2) CENTRAL_SOUTH_HEDGES are short decorative patches strictly flush against building faces
  for (const h of CENTRAL_SOUTH_HEDGES) {
    assert.ok(h.maxX - h.minX <= S(5.5), `Hedge patch ${h.id} should be a short patch <= ${S(5.5)}m, got ${(h.maxX - h.minX).toFixed(2)}m`);
    assert.ok(h.height <= 0.7, `Hedge patch ${h.id} height should be <= 0.7m`);
  }

  // 3) Walking straight from eastern grass directly back to Jalan Sisi Timur is 100% unobstructed
  const grassStarts: Array<[number, number, number, number]> = [
    [S(48.0), S(36.0), S(26.0), S(36.0)],
    [S(48.0), S(12.0), S(26.0), S(12.0)],
    [S(48.0), S(-12.0), S(26.0), S(-12.0)],
    [S(36.0), S(28.5), S(26.0), S(24.0)],
    [S(16.0), S(38.0), S(14.0), S(24.0)],
  ];
  for (const [sx, sz, tx, tz] of grassStarts) {
    let px = sx;
    let pz = sz;
    for (let step = 0; step < 500; step++) {
      const dx = tx - px;
      const dz = tz - pz;
      const d = Math.hypot(dx, dz);
      if (d < 0.4) break;
      const m = Math.min(0.3, d);
      const next = resolvePlayerMovement(px, pz, (dx / d) * m, (dz / d) * m, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
      px = next.x;
      pz = next.z;
    }
    assert.ok(
      Math.hypot(tx - px, tz - pz) < 0.8,
      `Grass exit from (${sx}, ${sz}) to (${tx}, ${tz}) blocked, stopped at (${px.toFixed(2)}, ${pz.toFixed(2)})`,
    );
  }
});

test('Off-road waypoint re-entry: deviating into grass/plaza guides to nearest clear road entry without pointing through buildings, then completes chapter route', () => {
  const { circles, boxes } = buildWorldObstacles();

  const offRoadCases: Array<{
    name: string;
    routeKey: 'prologue' | 'chapter2' | 'chapter3';
    startX: number;
    startZ: number;
    goalX: number;
    goalZ: number;
    arriveDist: number;
  }> = [
    {
      name: 'Prologue deviated into plaza/grass EAST of Gedung A',
      routeKey: 'prologue',
      startX: S(16.0),
      startZ: S(38.0),
      goalX: PROLOGUE_GOAL.x,
      goalZ: PROLOGUE_GOAL.z,
      arriveDist: 4.2,
    },
    {
      name: 'Prologue deviated into far-east grass EAST of Pendopo',
      routeKey: 'prologue',
      startX: S(46.0),
      startZ: S(34.0),
      goalX: PROLOGUE_GOAL.x,
      goalZ: PROLOGUE_GOAL.z,
      arriveDist: 4.2,
    },
    {
      name: 'Prologue deviated SOUTH of Gedung A',
      routeKey: 'prologue',
      startX: S(3.0),
      startZ: S(46.5),
      goalX: PROLOGUE_GOAL.x,
      goalZ: PROLOGUE_GOAL.z,
      arriveDist: 4.2,
    },
    {
      name: 'Prologue deviated WEST of Gedung B',
      routeKey: 'prologue',
      startX: S(-27.9),
      startZ: S(38.0),
      goalX: PROLOGUE_GOAL.x,
      goalZ: PROLOGUE_GOAL.z,
      arriveDist: 4.2,
    },
    {
      name: 'Prologue deviated far-west grass beyond Car Parking Canopy',
      routeKey: 'prologue',
      startX: S(-43.0),
      startZ: S(36.0),
      goalX: PROLOGUE_GOAL.x,
      goalZ: PROLOGUE_GOAL.z,
      arriveDist: 4.2,
    },
    {
      name: 'Chapter 2 deviated EAST of Gedung C into open grass',
      routeKey: 'chapter2',
      startX: S(40.0),
      startZ: S(10.0),
      goalX: PENDOPO_NADIA_GOAL.x,
      goalZ: PENDOPO_NADIA_GOAL.z,
      arriveDist: 4.2,
    },
    {
      name: 'Chapter 3 deviated EAST of Pendopo into open grass',
      routeKey: 'chapter3',
      startX: S(42.0),
      startZ: S(36.0),
      goalX: GEDUNG_D_CLASS_GOAL.x,
      goalZ: GEDUNG_D_CLASS_GOAL.z,
      arriveDist: 3.6,
    },
  ];

  for (const c of offRoadCases) {
    assert.equal(
      isOnCampusRoadNetwork(c.startX, c.startZ),
      false,
      `${c.name} start point must be off-road`,
    );

    const route = STORY_ROUTE_WAYPOINTS[c.routeKey];
    const firstStep = resolveRouteWaypoint(c.routeKey, route, c.startX, c.startZ, 0, WAYPOINT_ADVANCE_RADIUS, boxes, circles);
    assert.equal(firstStep.nextIndex, 0, `${c.name} must NOT skip idx 0 on deviation`);
    assert.equal(
      hasClearPathToPoint(c.startX, c.startZ, firstStep.target.x, firstStep.target.z, boxes, circles),
      true,
      `${c.name} initial waypoint (${firstStep.target.x}, ${firstStep.target.z}) must have 100% clear LOS`,
    );

    // Follow resolveRouteWaypoint autonomously from the off-road spot all the way to the chapter goal
    // Verify nextIndex only ever advances by +1 at a time (strictly sequential!)
    let px = c.startX;
    let pz = c.startZ;
    let wpIdx = 0;
    for (let step = 0; step < 4500; step++) {
      if (Math.hypot(c.goalX - px, c.goalZ - pz) <= c.arriveDist) break;
      const res = resolveRouteWaypoint(c.routeKey, route, px, pz, wpIdx, WAYPOINT_ADVANCE_RADIUS, boxes, circles);
      assert.ok(
        res.nextIndex === wpIdx || res.nextIndex === wpIdx + 1,
        `${c.name} jumped waypoint index illegally from ${wpIdx} to ${res.nextIndex}`,
      );
      wpIdx = res.nextIndex;
      const dx = res.target.x - px;
      const dz = res.target.z - pz;
      const d = Math.hypot(dx, dz);
      if (d < 0.05) continue;
      const m = Math.min(0.32, d);
      const next = resolvePlayerMovement(px, pz, (dx / d) * m, (dz / d) * m, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
      px = next.x;
      pz = next.z;
    }

    const finalDist = Math.hypot(c.goalX - px, c.goalZ - pz);
    assert.ok(
      finalDist <= c.arriveDist,
      `${c.name} failed to return to road and reach goal: stopped at (${px.toFixed(2)}, ${pz.toFixed(2)}), dist=${finalDist.toFixed(2)}m`,
    );
  }
});

test('Responsive tangential sliding: steep diagonal contact against walls glides smoothly without sticking', () => {
  const { circles, boxes } = buildWorldObstacles();

  // Steep diagonal into Gedung A east wall: pushing mostly west (-0.19) with slight north (-0.05)
  let px = GEDUNG_A.maxX + 0.75;
  let pz = GEDUNG_A.maxZ - 3.5;
  const startPz = pz;
  for (let i = 0; i < 40; i++) {
    const next = resolvePlayerMovement(px, pz, -0.19, -0.05, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    px = next.x;
    pz = next.z;
  }
  assert.ok(
    pz < startPz - 3.6,
    `Expected smooth north glide along Gedung A east wall on steep diagonal input, got pz=${pz.toFixed(2)}`,
  );

  // Steep diagonal into Gedung C south wall: pushing mostly north (-0.19) with slight east (+0.05)
  let cx = S(12.0);
  let cz = GEDUNG_C.maxZ + 0.7;
  const startCx = cx;
  for (let i = 0; i < 40; i++) {
    const next = resolvePlayerMovement(cx, cz, 0.05, -0.19, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    cx = next.x;
    cz = next.z;
  }
  assert.ok(
    cx > startCx + 3.6,
    `Expected smooth east glide along Gedung C south wall on steep diagonal input, got cx=${cx.toFixed(2)}`,
  );

  // Steep diagonal into world east boundary slides smoothly north without sticking
  let bx = WORLD_BOUND - PLAYER_RADIUS - 0.1;
  let bz = S(20.0);
  const startBz = bz;
  for (let i = 0; i < 30; i++) {
    const next = resolvePlayerMovement(bx, bz, 0.19, -0.05, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    bx = next.x;
    bz = next.z;
  }
  assert.ok(
    bz < startBz - 2.8,
    `Expected smooth north glide along world boundary on steep diagonal input, got bz=${bz.toFixed(2)}`,
  );
});

test('Gedung B-A east-lane camera clearance and obstacle-free Gate spawn corridor', () => {
  const { circles, boxes } = buildWorldObstacles();

  // 1) Camera hugging Gedung A west face in B-A east lane across 16 yaw angles NEVER enters Gedung A
  const gedungABox = SOLID_CAMERA_BOXES.find((b) => b.id === 'cam_gedung_a')!;
  for (const px of [S(-5.2), S(-4.6), S(-4.3)]) {
    for (let pzRaw = 32; pzRaw <= 43; pzRaw += 2) {
      const pz = S(pzRaw);
      for (let k = 0; k < 16; k++) {
        const yaw = (k * Math.PI) / 8;
        const head = { x: px, y: 1.55, z: pz };
        const desired = {
          x: px - Math.sin(yaw) * CAMERA_DEFAULT_DISTANCE,
          y: 5.4,
          z: pz - Math.cos(yaw) * CAMERA_DEFAULT_DISTANCE,
        };
        const resolved = resolveCameraPositionOutsideBoxes(head, desired, SOLID_CAMERA_BOXES, WORLD_BOUND);
        const insideGedungA =
          resolved.x > gedungABox.minX - 0.7 &&
          resolved.x < gedungABox.maxX + 0.7 &&
          resolved.z > gedungABox.minZ - 0.7 &&
          resolved.z < gedungABox.maxZ + 0.7 &&
          resolved.y < gedungABox.maxY;
        assert.equal(
          insideGedungA,
          false,
          `Camera penetrated Gedung A wall margin at east-lane (${px}, ${pz}) yaw=${yaw.toFixed(2)}: cam=(${resolved.x.toFixed(2)}, ${resolved.y.toFixed(2)}, ${resolved.z.toFixed(2)})`,
        );
        // Camera must stay on the WEST (player's) side of Gedung A when player is in the B-A corridor!
        assert.ok(
          resolved.x <= gedungABox.minX - 0.5 || resolved.z <= gedungABox.minZ - 0.5 || resolved.z >= gedungABox.maxZ + 0.5,
          `Camera jumped to wrong side of Gedung A at (${px}, ${pz}): cam=(${resolved.x.toFixed(2)}, ${resolved.z.toFixed(2)})`,
        );
      }
    }
  }

  // 2) Gate spawn-to-corridor zone has ZERO circle or box colliders
  const gateCircles = circles.filter((c) => c.x >= S(-14.5) && c.x <= S(-3.9) && c.z >= S(27.0) && c.z <= S(52.0));
  assert.equal(
    gateCircles.length,
    0,
    `Expected zero small circle obstacles in Gate spawn corridor, found: ${gateCircles.map((c) => c.id).join(', ')}`,
  );
  const gateBoxes = boxes.filter(
    (b) => b.maxX > S(-14.5) && b.minX < S(-3.9) && b.maxZ > S(27.0) && b.minZ < S(52.0),
  );
  assert.equal(
    gateBoxes.length,
    0,
    `Expected zero box obstacles inside Gate spawn corridor lane, found: ${gateBoxes.map((b) => b.id).join(', ')}`,
  );

  // 3) Gate lamps, gate signpost, and front planters sit well outside the spawn road & sidewalk
  for (const id of ['lp1', 'lp2']) {
    const lp = CAMPUS_LAMPS.find((l) => l.id === id)!;
    assert.ok(lp.x <= S(-15.2) || lp.x >= S(-2.6), `Lamp ${id} too close to gate walkway: x=${lp.x}`);
  }
  const signGate = WAYFINDING_SIGNPOSTS.find((s) => s.id === 'sign_gate')!;
  assert.ok(signGate.x >= S(-2.6), `sign_gate too close to gate walkway: x=${signGate.x}`);
  for (const p of WHITE_PLANTERS) {
    if (p.z >= S(42.0) && p.x > S(-15.2) && p.x < S(-2.6)) {
      assert.fail(`Planter at (${p.x}, ${p.z}) intrudes on gate walkway`);
    }
  }
});

test('Dev Map dataset & JSON export accurately cover all Fasilkom-TI buildings, roads, NPCs, spawns, spots, and chapter routes', () => {
  const data = buildCampusDevMapData();

  const buildingIds = new Set(data.buildingsAndLandmarks.map((b) => b.id));
  for (const requiredId of [
    'gerbang_awal',
    'gedung_b',
    'musala',
    'gedung_a',
    'pendopo',
    'gedung_ditsintek',
    'gedung_e',
    'gedung_c',
    'gedung_d',
    'direktorat_si',
    'usu_press',
    'kolam_kura_kura',
    'oktagon',
    'wifi_corner',
    'kantin_ten',
    'dinding_fasilkom',
    'pohon_beringin',
  ]) {
    assert.ok(buildingIds.has(requiredId), `Missing building/landmark in Dev Map: ${requiredId}`);
  }

  const plazaIds = new Set(data.plazasAndLots.map((p) => p.id));
  assert.ok(plazaIds.has('plaza_checker'), 'Missing Plaza in Dev Map');
  assert.ok(plazaIds.has('lot_parkiran_mahasiswa'), 'Missing Parkiran Mahasiswa in Dev Map');

  const roadIds = new Set(data.roads.map((r) => r.id));
  for (const reqRoad of [
    'road_utama',
    'road_melintang_selatan',
    'road_tengah_blok',
    'road_sisi_timur',
    'road_melintang_utara',
    'road_jl_universitas',
    'road_jl_alumni',
  ]) {
    assert.ok(roadIds.has(reqRoad), `Missing road in Dev Map: ${reqRoad}`);
  }

  assert.ok(data.pavingStrips.length >= 9, 'Expected all story guide paving strips');
  assert.ok(data.hedgesAndShrubs.length >= 2, 'Expected hedges & shrubs');
  assert.equal(data.bins.length, 8, 'Expected all 8 green trash bins');
  assert.equal(data.signposts.length, 5, 'Expected all 5 wayfinding signposts');
  assert.equal(data.spawns.length, 5, 'Expected all 5 chapter spawns');

  const npcNames = data.npcs.map((n) => n.shortLabel);
  for (const reqNpc of ['Bima', 'Bu Tini', 'Nadia', 'Pak Darman', 'Oren']) {
    assert.ok(npcNames.includes(reqNpc), `Missing NPC in Dev Map: ${reqNpc}`);
  }
  assert.equal(data.spots.length, 6, 'Expected all 6 task spots');
  assert.equal(data.routes.length, 3, 'Expected all 3 chapter waypoint routes');

  const json = buildDevMapExportJson(data);
  const parsed = JSON.parse(json) as { meta: { campus: string }; buildingsAndLandmarks: unknown[] };
  assert.equal(parsed.meta.campus, 'Fasilkom-TI USU');
  assert.equal(parsed.buildingsAndLandmarks.length, data.buildingsAndLandmarks.length);
});

test('Southern edge Parit & Front Foliage Hedge: continuous ditch/hedge across former Plaza bridge, sliding collision blocks X=15.2, Gate culvert stays walkable, and Dev Map has no Plaza bridge', () => {
  const { circles, boxes } = buildWorldObstacles();

  // 1) Verify continuous left & right Parit segments and Front Hedge segments exist as sliding BoxObstacles
  assert.equal(SOUTH_DITCH_SEGMENTS.length, 2, 'Expected 2 continuous Parit segments (parit_kiri & parit_kanan)');
  assert.equal(SOUTH_FRONT_HEDGES.length, 2, 'Expected 2 continuous Front Hedge segments (front_hedge_kiri & front_hedge_kanan)');
  assert.equal(SOUTH_DITCH_BRIDGES.length, 1, 'Expected ONLY gorong_gorong_gerbang in SOUTH_DITCH_BRIDGES');
  assert.equal(SOUTH_DITCH_BRIDGES[0].id, 'gorong_gorong_gerbang');
  assert.ok(!SOUTH_DITCH_BRIDGES.some((b) => b.id === 'jembatan_plaza'), 'jembatan_plaza must be removed');

  const paritKanan = SOUTH_DITCH_SEGMENTS.find((s) => s.id === 'parit_kanan');
  const hedgeKanan = SOUTH_FRONT_HEDGES.find((h) => h.id === 'front_hedge_kanan');
  assert.ok(paritKanan && paritKanan.minX === S(-3.6) && paritKanan.maxX === S(45.5), 'parit_kanan must span continuously');
  assert.ok(hedgeKanan && hedgeKanan.minX === S(-3.4) && hedgeKanan.maxX === S(44.5), 'front_hedge_kanan must span continuously');

  for (const ditch of SOUTH_DITCH_SEGMENTS) {
    assert.ok(boxes.some((b) => b.id === ditch.id), `Missing ditch collider: ${ditch.id}`);
  }
  for (const hedge of SOUTH_FRONT_HEDGES) {
    assert.ok(boxes.some((b) => b.id === hedge.id), `Missing front hedge collider: ${hedge.id}`);
  }

  // 2) Player CANNOT enter Parit from Jl. Universitas, and slides cleanly along its rim
  let dx = S(4.0);
  let dz = S(49.0) + 0.8;
  for (let i = 0; i < 35; i++) {
    const next = resolvePlayerMovement(dx, dz, 0.14, -0.18, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    dx = next.x;
    dz = next.z;
  }
  assert.ok(dz >= S(49.0) + PLAYER_RADIUS - 0.05, `Player penetrated southern Parit rim: dz=${dz.toFixed(2)}`);
  assert.ok(dx > S(4.0) + 3.5, `Expected smooth east sliding along Parit rim, got dx=${dx.toFixed(2)}`);

  // 3) Player CANNOT walk straight through Front Foliage Hedge, and slides cleanly along it
  let hx = S(-25.0);
  let hz = S(45.85) + 0.8;
  for (let i = 0; i < 35; i++) {
    const next = resolvePlayerMovement(hx, hz, 0.16, -0.18, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    hx = next.x;
    hz = next.z;
  }
  assert.ok(hz >= S(45.85) + PLAYER_RADIUS - 0.05, `Player penetrated Front Hedge: hz=${hz.toFixed(2)}`);
  assert.ok(hx > S(-25.0) + 4.0, `Expected smooth east sliding along Front Hedge, got hx=${hx.toFixed(2)}`);

  // 4) Former Plaza bridge location is CONTINUOUSLY BLOCKED by both Parit Kanan and Front Hedge Kanan!
  let bx = S(15.2);
  let bz = S(49.0) + 1.5;
  for (let i = 0; i < 60; i++) {
    const next = resolvePlayerMovement(bx, bz, 0, -0.2, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    bx = next.x;
    bz = next.z;
  }
  assert.ok(
    bz >= S(49.0) + PLAYER_RADIUS - 0.05,
    `Player crossed removed Plaza bridge! Expected stop at parit_kanan rim (Z>=${(S(49.0) + PLAYER_RADIUS).toFixed(2)}), got (${bx.toFixed(2)}, ${bz.toFixed(2)})`,
  );

  let fx = S(15.2);
  let fz = S(45.85) + 0.8;
  for (let i = 0; i < 40; i++) {
    const next = resolvePlayerMovement(fx, fz, 0, -0.2, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    fx = next.x;
    fz = next.z;
  }
  assert.ok(
    fz >= S(45.85) + PLAYER_RADIUS - 0.05,
    `Player penetrated continuous front_hedge_kanan! Got (${fx.toFixed(2)}, ${fz.toFixed(2)})`,
  );

  // 5) Off-road waypoint from Jl. Universitas at former bridge location guides WEST toward Zebra Cross & Gate
  const wpFromJlUniv = resolveRouteWaypoint(
    'prologue',
    STORY_ROUTE_WAYPOINTS.prologue,
    S(15.2),
    S(51.0),
    0,
    WAYPOINT_ADVANCE_RADIUS,
    boxes,
    circles,
  );
  assert.ok(
    wpFromJlUniv.target.x < 0,
    `Expected waypoint from Jl. Universitas to route west toward Main Gate, got (${wpFromJlUniv.target.x}, ${wpFromJlUniv.target.z}) "${wpFromJlUniv.target.label}"`,
  );
  assert.ok(
    hasClearPathToPoint(S(15.2), S(51.0), wpFromJlUniv.target.x, wpFromJlUniv.target.z, boxes, circles),
    `Expected clear LOS from Jl. Universitas to waypoint (${wpFromJlUniv.target.x}, ${wpFromJlUniv.target.z})`,
  );

  // 6) Red brick "Fasilkom-TI" sign wall stays cleanly between front_hedge_kanan and parit_kanan
  const signMinZ = FASILKOM_SIGN_WALL.z - FASILKOM_SIGN_WALL.depth / 2;
  const signMaxZ = FASILKOM_SIGN_WALL.z + FASILKOM_SIGN_WALL.depth / 2;
  assert.ok(signMinZ > S(45.85) && signMaxZ < S(47.5), `FASILKOM_SIGN_WALL Z (${signMinZ}..${signMaxZ}) must sit cleanly between front hedge and parit`);

  // 7) Dev Map snapshot & legend include continuous Parit, Gate Culvert (no jembatan_plaza), and Pagar Tanaman Depan
  const devData = buildCampusDevMapData();
  const paritIds = new Set(devData.paritAndBridges.map((p) => p.id));
  assert.ok(!paritIds.has('jembatan_plaza'), 'Dev Map must not include removed jembatan_plaza');
  for (const seg of SOUTH_DITCH_SEGMENTS) {
    assert.ok(paritIds.has(seg.id), `Missing Parit segment in Dev Map: ${seg.id}`);
  }
  for (const br of SOUTH_DITCH_BRIDGES) {
    assert.ok(paritIds.has(br.id), `Missing Parit culvert in Dev Map: ${br.id}`);
  }
  assert.equal(devData.frontHedges.length, SOUTH_FRONT_HEDGES.length);
  const legendIds = new Set(DEV_MAP_LEGEND.map((l) => l.id));
  assert.ok(legendIds.has('parit'), 'Missing Parit in Dev Map legend');
  assert.ok(legendIds.has('front_hedge'), 'Missing Pagar Tanaman Depan in Dev Map legend');
});

test('Systemic third-person camera anti-clipping, elevation escape, smooth self-recovery, and player proximity fade across ALL campus buildings & objects', () => {
  const volumes = buildAllCameraSolidVolumes();
  const { circles, boxes } = buildWorldObstacles();

  // Verify systemic coverage of ALL required collider categories across the campus
  const categories = new Set(volumes.map((v) => v.category));
  for (const reqCat of ['building', 'roof', 'hedge', 'ditch', 'pillar', 'vehicle', 'tree', 'sign', 'bin', 'prop'] as const) {
    assert.ok(categories.has(reqCat), `Missing systemic camera collider category: ${reqCat}`);
  }
  assert.ok(volumes.length >= 90, `Expected comprehensive campus-wide camera collider list, got ${volumes.length}`);

  // All 10 required test zones from the user specification (sampled across realistic player standing positions)
  const testLocations: Array<{ name: string; points: Array<[number, number]>; basePitch?: number; baseDist?: number }> = [
    {
      name: 'Musholla dan pagarnya',
      points: [
        [MUSALA_BUILDING.maxX + 1.1, (MUSALA_BUILDING.minZ + MUSALA_BUILDING.maxZ) / 2],
        [(MUSALA_BUILDING.minX + MUSALA_BUILDING.maxX) / 2, MUSALA_BUILDING.minZ - 1.2],
        [S(-24.0), S(44.4)],
        [S(-17.0), S(46.65)],
      ],
    },
    {
      name: 'Koridor Gedung B-A',
      points: [
        [S(-9.0), S(42.0)],
        [S(-9.0), S(36.5)],
        [S(-5.2), S(38.0)],
        [S(-12.6), S(38.0)],
      ],
    },
    {
      name: 'Dinding bata Fasilkom-TI dan parit di depannya',
      points: [
        [FASILKOM_SIGN_WALL.x, S(44.3)],
        [FASILKOM_SIGN_WALL.x, S(50.4)],
        [FASILKOM_SIGN_WALL.x - S(7.5), S(46.65)],
        [S(15.2), S(50.2)],
      ],
    },
    {
      name: 'Bawah Pendopo',
      points: [
        [PENDOPO_SPEC.x, PENDOPO_SPEC.z],
        [PENDOPO_SPEC.x - 3.6, PENDOPO_SPEC.z + 3.2],
        [PENDOPO_SPEC.x + 3.6, PENDOPO_SPEC.z - 3.2],
        [PODIUM_SPEC.minX - 1.0, (PODIUM_SPEC.minZ + PODIUM_SPEC.maxZ) / 2],
      ],
      basePitch: 0.34,
      baseDist: 7.4,
    },
    {
      name: 'Barisan motor parkir',
      points: [
        [MOTORCYCLE_ROWS[0].minX - 1.2, (MOTORCYCLE_ROWS[0].minZ + MOTORCYCLE_ROWS[0].maxZ) / 2],
        [(MOTORCYCLE_ROWS[0].minX + MOTORCYCLE_ROWS[0].maxX) / 2, MOTORCYCLE_ROWS[0].maxZ + 1.1],
        [(MOTORCYCLE_ROWS[2].minX + MOTORCYCLE_ROWS[2].maxX) / 2, MOTORCYCLE_ROWS[2].minZ - 1.1],
      ],
    },
    {
      name: 'Pilar gerbang',
      points: [
        [S(-13.5), S(46.85)],
        [S(-4.5), S(46.85)],
        [S(-9.0), S(49.6)],
      ],
    },
    {
      name: 'Dinding Gedung A dan Gedung B',
      points: [
        [S(2.5), S(44.35)],
        [GEDUNG_A.maxX + 1.1, S(37.0)],
        [GEDUNG_A.minX - 1.1, S(37.0)],
        [GEDUNG_B.minX - 1.1, S(38.0)],
        [GEDUNG_B.maxX + 1.1, S(38.0)],
      ],
    },
    {
      name: 'Pohon (Beringin & Pohon Kampus)',
      points: [
        [BERINGIN_SPEC.x - (BERINGIN_SPEC.benchRadius + 0.9), BERINGIN_SPEC.z],
        [CAMPUS_TREES[0].x + 1.3, CAMPUS_TREES[0].z],
        [CAMPUS_TREES[Math.floor(CAMPUS_TREES.length / 2)].x - 1.3, CAMPUS_TREES[Math.floor(CAMPUS_TREES.length / 2)].z],
      ],
    },
    {
      name: 'Papan nama/pengumuman',
      points: WAYFINDING_SIGNPOSTS.map((s) => [s.x - 1.2, s.z] as [number, number]),
    },
    {
      name: 'Tong sampah',
      points: GENERAL_BINS.slice(0, 4).map((b) => [b.x + 1.1, b.z] as [number, number]),
    },
  ];

  // Sweep 16 yaw angles x 2 pitches across EVERY point in ALL 10 test locations
  const testPitches = [0.24, 0.42];
  for (const loc of testLocations) {
    for (const [rawX, rawZ] of loc.points) {
      // Snap sample point slightly if needed so test player starts in valid walkable space
      const validPlayer = resolvePlayerMovement(rawX, rawZ, 0, 0, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
      const head = { x: validPlayer.x, y: 1.55, z: validPlayer.z };

      for (const pitch of loc.basePitch ? [loc.basePitch] : testPitches) {
        const dist = loc.baseDist ?? CAMERA_DEFAULT_DISTANCE;
        for (let k = 0; k < 16; k++) {
          const yaw = (k * Math.PI) / 8;
          const res = resolveThirdPersonCamera(
            head,
            yaw,
            pitch,
            dist,
            volumes,
            WORLD_BOUND,
            CAMERA_SPHERE_RADIUS,
          );

          // 1) Camera stays above minimum floor height & within world bounds
          assert.ok(
            res.y >= CAMERA_MIN_FLOOR_Y - 1e-4,
            `[${loc.name}] Camera dipped below floor at (${head.x.toFixed(1)}, ${head.z.toFixed(1)}) yaw=${yaw.toFixed(2)}: y=${res.y.toFixed(2)}`,
          );

          // 2) Camera NEVER penetrates ANY solid volume interior (with solid surface clearance >= 0.30m)
          const penetrated = findPenetratedCameraVolume(res.x, res.y, res.z, volumes, 0.3);
          assert.equal(
            penetrated,
            null,
            `[${loc.name}] Camera penetrated ${penetrated?.id} at player=(${head.x.toFixed(2)}, ${head.z.toFixed(2)}) yaw=${yaw.toFixed(2)} -> cam=(${res.x.toFixed(2)}, ${res.y.toFixed(2)}, ${res.z.toFixed(2)})`,
          );
        }
      }
    }
  }

  // Verify gentle elevation escape works when squeezed between Gedung A & front_hedge_kanan
  const squeezeHead = { x: S(2.5), y: 1.55, z: S(44.35) };
  const squeezeCam = resolveThirdPersonCamera(squeezeHead, 0.0, 0.25, CAMERA_DEFAULT_DISTANCE, volumes, WORLD_BOUND, CAMERA_SPHERE_RADIUS);
  assert.equal(
    findPenetratedCameraVolume(squeezeCam.x, squeezeCam.y, squeezeCam.z, volumes, 0.3),
    null,
    'Camera at Gedung A–front hedge squeeze must never penetrate wall or hedge',
  );

  // Verify player model NEVER disappears from viewport under any camera distance (always visible, gentle floor >= 0.55)
  assert.deepEqual(computePlayerProximityOpacity(4.0), { opacity: 1.0, visible: true });
  assert.deepEqual(computePlayerProximityOpacity(1.65), { opacity: 1.0, visible: true });
  const closeFade = computePlayerProximityOpacity(1.25);
  assert.ok(closeFade.visible && closeFade.opacity >= 0.55 && closeFade.opacity < 1.0, `Expected gentle always-visible opacity at 1.25m, got ${closeFade.opacity}`);
  const ultraClose = computePlayerProximityOpacity(0.55);
  assert.equal(ultraClose.visible, true, 'Player model must NEVER vanish from the frame under any circumstance');
  assert.ok(ultraClose.opacity >= 0.55, `Expected minimum visible opacity >= 0.55, got ${ultraClose.opacity}`);

  // Verify smooth spring-arm pull-in & automatic self-recovery (zero snap, zero jitter, zero trapping, zero reload)
  let px = GEDUNG_A.maxX + 9.0;
  let pz = S(36.0); // open Plaza center (clear of Gedung A east balconies)
  const camYaw = Math.PI * 0.5; // camera sits west of player (toward Gedung A!)
  const openTarget = resolveThirdPersonCamera({ x: px, y: 1.48, z: pz }, camYaw, 0.42, CAMERA_DEFAULT_DISTANCE, volumes, WORLD_BOUND);
  let camPos = { x: openTarget.x, y: openTarget.y, z: openTarget.z };
  const initialOpenDist = Math.hypot(camPos.x - px, camPos.y - 1.48, camPos.z - pz);
  assert.ok(initialOpenDist > 6.5, `Expected open plaza start distance > 6.5m, got ${initialOpenDist.toFixed(2)}m`);

  // Phase 1: Walk west right up against Gedung A east wall (camera gets squeezed behind player!)
  let minTightDist = Infinity;
  for (let frame = 0; frame < 95; frame++) {
    px = Math.max(GEDUNG_A.maxX + 0.9, px - 0.11);
    const head = { x: px, y: 1.55, z: pz };
    const tgt = resolveThirdPersonCamera(head, camYaw, 0.42, CAMERA_DEFAULT_DISTANCE, volumes, WORLD_BOUND);
    camPos = stepThirdPersonCameraPosition(camPos, tgt, head, volumes, WORLD_BOUND, 1 / 60);
    const pen = findPenetratedCameraVolume(camPos.x, camPos.y, camPos.z, volumes, 0.3);
    assert.equal(pen, null, `Camera penetrated ${pen?.id} on frame ${frame} while walking into Gedung A wall`);
    minTightDist = Math.min(minTightDist, Math.hypot(camPos.x - px, camPos.y - 1.55, camPos.z - pz));
  }
  assert.ok(minTightDist < 4.5, `Expected camera to pull in close near Gedung A wall, got minDist=${minTightDist.toFixed(2)}m`);

  // Phase 2: Walk back into open Plaza (east) and hold steady -> camera MUST self-recover smoothly to full distance!
  for (let frame = 0; frame < 150; frame++) {
    px = Math.min(GEDUNG_A.maxX + 14.5, px + 0.14);
    const head = { x: px, y: 1.55, z: pz };
    const tgt = resolveThirdPersonCamera(head, camYaw, 0.42, CAMERA_DEFAULT_DISTANCE, volumes, WORLD_BOUND);
    camPos = stepThirdPersonCameraPosition(camPos, tgt, head, volumes, WORLD_BOUND, 1 / 60);
    const pen = findPenetratedCameraVolume(camPos.x, camPos.y, camPos.z, volumes, 0.3);
    assert.equal(pen, null, `Camera penetrated ${pen?.id} during open-space recovery frame ${frame}`);
  }
  const recoveredDist = Math.hypot(camPos.x - px, camPos.y - 1.55, camPos.z - pz);
  assert.ok(
    recoveredDist > 9.2,
    `Expected camera to self-recover smoothly to normal distance (>9.2m) in open space without reload, got ${recoveredDist.toFixed(2)}m`,
  );
  assert.equal(computePlayerProximityOpacity(recoveredDist).opacity, 1.0);
});

test('Drainage ditch (Parit) water flow: calm West->East current, seamless phase across Gate culvert, and prefers-reduced-motion support', () => {
  // 1) Unidirectional calm natural flow West -> East (+X)
  assert.equal(DITCH_WATER_FLOW_DIRECTION, 1, 'Ditch water must flow consistently West -> East (+X)');
  assert.ok(
    DITCH_WATER_FLOW_SPEED >= 0.25 && DITCH_WATER_FLOW_SPEED <= 0.75,
    `Expected calm natural drainage speed (0.25..0.75 m/s), got ${DITCH_WATER_FLOW_SPEED} m/s`,
  );
  assert.ok(DITCH_WATER_TILE_WORLD_LENGTH > 2.0, 'World-space tile length must stay positive and well-proportioned');

  // 2) Confirm both parit segments and gate culvert align on the same Z channel
  const paritKiri = SOUTH_DITCH_SEGMENTS.find((s) => s.id === 'parit_kiri');
  const paritKanan = SOUTH_DITCH_SEGMENTS.find((s) => s.id === 'parit_kanan');
  const culvert = SOUTH_DITCH_BRIDGES.find((b) => b.id === 'gorong_gorong_gerbang');
  assert.ok(paritKiri && paritKanan && culvert, 'Missing parit_kiri, parit_kanan, or gorong_gorong_gerbang');
  assert.equal(paritKiri.maxX, culvert.minX, 'parit_kiri east mouth must meet culvert west edge');
  assert.equal(paritKanan.minX, culvert.maxX, 'parit_kanan west mouth must meet culvert east edge');
  assert.equal(paritKiri.minZ, paritKanan.minZ);
  assert.equal(paritKiri.maxZ, paritKanan.maxZ);

  // 3) Seamless world-space phase continuity across the 11.0m Gate culvert:
  // A ripple crest entering the culvert at parit_kiri.maxX (t=t0) emerges at parit_kanan.minX at t = t0 + culvertSpan / speed
  const culvertSpan = paritKanan.minX - paritKiri.maxX;
  const transitTime = culvertSpan / DITCH_WATER_FLOW_SPEED;
  for (const t0 of [0, 3.5, 17.25, 120.8]) {
    const uEnter = computeDitchWaterWorldU(paritKiri.maxX, t0);
    const uExit = computeDitchWaterWorldU(paritKanan.minX, t0 + transitTime);
    assert.ok(
      Math.abs(uEnter - uExit) < 1e-10,
      `Phase jump across gate culvert at t0=${t0}: uEnter=${uEnter}, uExit=${uExit}`,
    );
  }

  // 4) Unidirectional advection check inside both parit_kiri and parit_kanan:
  // Moving +dx = speed * dt eastward over +dt preserves the exact same wave coordinate (flows strictly +X)
  for (const seg of SOUTH_DITCH_SEGMENTS) {
    const sampleX = (seg.minX + seg.maxX) / 2;
    const dt = 1.6;
    const dx = DITCH_WATER_FLOW_SPEED * dt;
    const uBefore = computeDitchWaterWorldU(sampleX, 5.0);
    const uDownstream = computeDitchWaterWorldU(sampleX + dx, 5.0 + dt);
    assert.ok(
      Math.abs(uBefore - uDownstream) < 1e-10,
      `Wave failed to advect cleanly eastward inside ${seg.id}`,
    );
    // At fixed world X, u decreases as time increases so features travel toward +X
    assert.ok(
      computeDitchWaterWorldU(sampleX, 6.0) < computeDitchWaterWorldU(sampleX, 5.0),
      `Flow direction inverted inside ${seg.id}`,
    );
  }

  // 5) prefers-reduced-motion freezes flow time cleanly; normal mode advances & clamps huge dt spikes
  assert.equal(advanceDitchWaterTime(12.5, 1 / 60, true), 12.5, 'prefers-reduced-motion must pause ditch water animation');
  const nextNormal = advanceDitchWaterTime(12.5, 0.016, false);
  assert.ok(Math.abs(nextNormal - 12.516) < 1e-9);
  const clampedSpike = advanceDitchWaterTime(12.5, 5.0, false);
  assert.ok(Math.abs(clampedSpike - 12.6) < 1e-9, 'dt spikes must be clamped to <= 0.1s');
});

test('All campus hedges: zero protruding bush spheres/icosahedrons while solid trimmed hedge walls preserve exact dimensions, RepeatWrapping, and 1:1 foliage UVs', () => {
  // 1) Verify createWorldScaledHedgeBoxGeometry produces exact 1:1 world-meter UV density across ALL 6 faces on both long and short walls
  const longBox = createWorldScaledHedgeBoxGeometry(47.9, 1.29, 0.731, HEDGE_FOLIAGE_TILE_METERS);
  const shortBox = createWorldScaledHedgeBoxGeometry(1.55, 0.16, 0.82, HEDGE_FOLIAGE_TILE_METERS);
  assert.equal(longBox.type, 'BoxGeometry');
  const uv = longBox.attributes.uv as THREE.BufferAttribute;
  const expectedFacesLong: Array<[number, number]> = [
    [0.731, 1.29], // +X end
    [0.731, 1.29], // -X end
    [47.9, 0.731], // +Y top
    [47.9, 0.731], // -Y bottom
    [47.9, 1.29],  // +Z front
    [47.9, 1.29],  // -Z back
  ];
  for (let f = 0; f < 6; f++) {
    let maxU = 0;
    let maxV = 0;
    for (let v = 0; v < 4; v++) {
      maxU = Math.max(maxU, uv.getX(f * 4 + v));
      maxV = Math.max(maxV, uv.getY(f * 4 + v));
    }
    const [fw, fh] = expectedFacesLong[f];
    assert.ok(
      Math.abs(maxU - fw / HEDGE_FOLIAGE_TILE_METERS) < 0.01,
      `Long hedge face ${f} U mismatch: got ${maxU}, expected ${fw / HEDGE_FOLIAGE_TILE_METERS}`,
    );
    assert.ok(
      Math.abs(maxV - fh / HEDGE_FOLIAGE_TILE_METERS) < 0.01,
      `Long hedge face ${f} V mismatch: got ${maxV}, expected ${fh / HEDGE_FOLIAGE_TILE_METERS}`,
    );
  }
  // Short bevel wall height (0.16m) must NOT be clamped to 0.25 (exact 1:1 texel density!)
  const shortUv = shortBox.attributes.uv as THREE.BufferAttribute;
  let shortFrontMaxV = 0;
  for (let v = 0; v < 4; v++) shortFrontMaxV = Math.max(shortFrontMaxV, shortUv.getY(16 + v));
  assert.ok(
    Math.abs(shortFrontMaxV - 0.16 / HEDGE_FOLIAGE_TILE_METERS) < 0.005,
    `Short hedge bevel V must stay 1:1 (${0.16 / HEDGE_FOLIAGE_TILE_METERS}), got ${shortFrontMaxV}`,
  );

  // 2) Construct actual createSouthFrontHedgeWall and hedge-kind createShrub using a lightweight offscreen canvas stub
  const prevDocument = (globalThis as Record<string, unknown>).document;
  const noop = () => {};
  let pointedLeafDraws = 0;
  const createdCanvases: Array<{ width: number; height: number }> = [];
  const mockCtx = {
    fillStyle: '',
    globalAlpha: 1,
    fillRect: noop,
    save: noop,
    restore: noop,
    translate: noop,
    rotate: noop,
    beginPath: noop,
    moveTo: noop,
    quadraticCurveTo: () => {
      pointedLeafDraws++;
    },
    ellipse: noop,
    fill: noop,
  };
  (globalThis as Record<string, unknown>).document = {
    createElement: () => {
      const c = {
        width: 256,
        height: 256,
        getContext: () => mockCtx,
      };
      createdCanvases.push(c);
      return c;
    },
  };

  try {
    const frontHedgeGroup = createSouthFrontHedgeWall(SOUTH_FRONT_HEDGES, false, 4);
    const meshes: THREE.Mesh[] = [];
    frontHedgeGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) meshes.push(child);
      assert.equal(
        child instanceof THREE.InstancedMesh,
        false,
        'Front hedge must NOT contain any InstancedMesh bush spheres/balls',
      );
    });

    // Exactly 2 crisp box meshes per segment: concrete baseCurb + solid foliage core wall
    assert.equal(
      meshes.length,
      SOUTH_FRONT_HEDGES.length * 2,
      `Expected exactly ${SOUTH_FRONT_HEDGES.length * 2} solid box meshes (baseCurb + core per segment), got ${meshes.length}`,
    );

    // Procedural foliage canvases are high-res 512x512 with thousands of crisp pointed leaves
    assert.ok(
      createdCanvases.some((c) => c.width === 512 && c.height === 512),
      'Expected 512x512 seamless hedge foliage textures',
    );
    assert.ok(pointedLeafDraws > 3000, `Expected dense multi-layer pointed leaves, got ${pointedLeafDraws}`);

    for (let i = 0; i < SOUTH_FRONT_HEDGES.length; i++) {
      const seg = SOUTH_FRONT_HEDGES[i];
      const baseCurb = meshes[i * 2];
      const core = meshes[i * 2 + 1];

      assert.equal(baseCurb.geometry.type, 'BoxGeometry');
      assert.equal(core.geometry.type, 'BoxGeometry');
      assert.ok(
        core.material instanceof THREE.MeshStandardMaterial && core.material.map !== null,
        `Solid hedge core for ${seg.id} must use a textured MeshStandardMaterial`,
      );
      // CRITICAL: RepeatWrapping MUST be enabled on both map and bumpMap so long walls NEVER streak via ClampToEdgeWrapping!
      assert.equal(core.material.map.wrapS, THREE.RepeatWrapping, `${seg.id} albedo wrapS must be RepeatWrapping`);
      assert.equal(core.material.map.wrapT, THREE.RepeatWrapping, `${seg.id} albedo wrapT must be RepeatWrapping`);
      assert.equal(core.material.map.colorSpace, THREE.SRGBColorSpace, `${seg.id} albedo must use SRGBColorSpace`);
      assert.ok(core.material.bumpMap !== null, `${seg.id} must include a seamless foliage bumpMap`);
      assert.equal(core.material.bumpMap.wrapS, THREE.RepeatWrapping, `${seg.id} bumpMap wrapS must be RepeatWrapping`);
      assert.equal(core.material.bumpMap.wrapT, THREE.RepeatWrapping, `${seg.id} bumpMap wrapT must be RepeatWrapping`);
      assert.equal(core.material.bumpMap.colorSpace, THREE.NoColorSpace, `${seg.id} bumpMap must stay linear NoColorSpace`);

      // Verify exact preserved height (top reaches seg.height) and footprint
      const coreBox = new THREE.Box3().setFromObject(core);
      assert.ok(
        Math.abs(coreBox.max.y - seg.height) < 0.01,
        `Hedge ${seg.id} top Y (${coreBox.max.y.toFixed(3)}) must preserve exact height ${seg.height}`,
      );
      assert.ok(
        Math.abs(coreBox.min.x - seg.minX) < 0.01 && Math.abs(coreBox.max.x - seg.maxX) < 0.01,
        `Hedge ${seg.id} X span must remain ${seg.minX}..${seg.maxX}`,
      );
    }

    // 3) Trimmed hedge shrub also uses crisp BoxGeometry + RepeatWrapping foliage material (zero bush balls)
    const trimmedHedgeShrub = createShrub('hedge', 1.0, false, 4);
    trimmedHedgeShrub.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        assert.equal(
          child.geometry.type,
          'BoxGeometry',
          `Trimmed hedge shrub must only use crisp BoxGeometry, found ${child.geometry.type}`,
        );
        assert.ok(child.material instanceof THREE.MeshStandardMaterial && child.material.map !== null);
        assert.equal(child.material.map.wrapS, THREE.RepeatWrapping);
        assert.equal(child.material.map.wrapT, THREE.RepeatWrapping);
      }
    });
  } finally {
    (globalThis as Record<string, unknown>).document = prevDocument;
  }
});

test('All building, facility, and small prop signboards: auto-fitted full names, zero geometry clipping, and unobstructed clearance', () => {
  const prevDocument = (globalThis as Record<string, unknown>).document;
  const drawnTexts: Array<{ text: string; fontSize: number; measuredW: number; maxW: number; canvasW: number }> = [];
  const noop = () => {};

  const parseFontPx = (font: string): number => {
    const m = /(\d+(?:\.\d+)?)px/.exec(font);
    return m ? Number(m[1]) : 40;
  };

  (globalThis as Record<string, unknown>).document = {
    createElement: () => {
      const canvasObj = {
        width: 512,
        height: 192,
        getContext: () => {
          const ctx = {
            fillStyle: '',
            strokeStyle: '',
            lineWidth: 1,
            font: '700 40px sans-serif',
            textAlign: 'center',
            textBaseline: 'middle',
            globalAlpha: 1,
            fillRect: noop,
            strokeRect: noop,
            save: noop,
            restore: noop,
            translate: noop,
            rotate: noop,
            beginPath: noop,
            moveTo: noop,
            lineTo: noop,
            closePath: noop,
            arc: noop,
            ellipse: noop,
            fill: noop,
            stroke: noop,
            measureText: (text: string) => {
              const px = parseFontPx(ctx.font);
              return { width: text.length * px * 0.62 };
            },
            fillText: (text: string, _x: number, _y: number, maxW?: number) => {
              const px = parseFontPx(ctx.font);
              const measuredW = text.length * px * 0.62;
              drawnTexts.push({
                text,
                fontSize: px,
                measuredW,
                maxW: maxW ?? canvasObj.width,
                canvasW: canvasObj.width,
              });
            },
          };
          return ctx;
        },
      };
      return canvasObj;
    },
  };

  const boxesOverlap3D = (a: THREE.Box3, b: THREE.Box3, eps = 0.008): boolean =>
    a.min.x < b.max.x - eps &&
    a.max.x > b.min.x + eps &&
    a.min.y < b.max.y - eps &&
    a.max.y > b.min.y + eps &&
    a.min.z < b.max.z - eps &&
    a.max.z > b.min.z + eps;

  const isInsideSignGroup = (obj: THREE.Object3D): boolean => {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (cur.userData?.isBuildingSign) return true;
      cur = cur.parent;
    }
    return false;
  };

  try {
    // 1) Construct ALL 13 required buildings/facilities + Pos Satpam
    const buildingCases: Array<{
      name: string;
      group: THREE.Group;
      expectedLabels: string[];
      minSignFaces: number;
    }> = [
      { name: 'Gedung A', group: createGedungAB(GEDUNG_A, 'west', false, 1), expectedLabels: ['GEDUNG A'], minSignFaces: 4 },
      { name: 'Gedung B', group: createGedungAB(GEDUNG_B, 'east', false, 1), expectedLabels: ['GEDUNG B'], minSignFaces: 4 },
      { name: 'Gedung C', group: createGedungCE(GEDUNG_C, 'west', false, 1), expectedLabels: ['GEDUNG C'], minSignFaces: 4 },
      {
        name: 'Gedung D',
        group: createGedungDWithClassroom(
          CLASSROOM_BOUNDS,
          GEDUNG_D_BACK_WING,
          GEDUNG_D_EAST_WING,
          CLASSROOM_DESKS,
          TEACHER_DESK,
          false,
          1,
        ).group,
        expectedLabels: ['GEDUNG D', 'RUANG KELAS D-101'],
        minSignFaces: 6,
      },
      { name: 'Gedung E', group: createGedungCE(GEDUNG_E, 'west', false, 1), expectedLabels: ['GEDUNG E'], minSignFaces: 4 },
      {
        name: 'Gedung Ditsintek',
        group: createGedungCE(GEDUNG_DITSINTEK, 'west', false, 1),
        expectedLabels: ['GEDUNG DITSINTEK'],
        minSignFaces: 4,
      },
      {
        name: 'Direktorat Sistem Informasi',
        group: createGedungCE(DIREKTORAT_SI_BUILDING, 'east', false, 1),
        expectedLabels: ['DIREKTORAT SISTEM INFORMASI'],
        minSignFaces: 4,
      },
      { name: 'Musholla', group: createMusala(MUSALA_BUILDING, false, 1), expectedLabels: ['MUSHOLLA'], minSignFaces: 3 },
      { name: 'USU Press', group: createUsuPressKiosk(USU_PRESS_BUILDING, false, 1), expectedLabels: ['USU PRESS'], minSignFaces: 3 },
      {
        name: 'Wifi Corner & Oktagon',
        group: createWifiCornerOctagon(WIFI_CORNER_SPEC, OCTAGON_SPEC, false, 1),
        expectedLabels: ['WIFI CORNER', 'OKTAGON'],
        minSignFaces: 7,
      },
      { name: 'Kantin Ten', group: createKantin10KV(CANTEEN_STALL, false, 1), expectedLabels: ['KANTIN TEN'], minSignFaces: 3 },
      { name: 'Pendopo', group: createPendopo(PENDOPO_SPEC, false, 1), expectedLabels: ['PENDOPO'], minSignFaces: 3 },
      { name: 'Pos Satpam', group: createGuardPost(GUARD_POST, false, 1), expectedLabels: ['POS SATPAM'], minSignFaces: 2 },
    ];

    for (const bc of buildingCases) {
      bc.group.updateMatrixWorld(true);
      const signFaces: THREE.Mesh[] = [];
      const structureMeshes: THREE.Mesh[] = [];

      bc.group.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        if (obj.userData?.isSignFace) {
          signFaces.push(obj);
        } else if (!isInsideSignGroup(obj)) {
          structureMeshes.push(obj);
        }
      });

      assert.ok(
        signFaces.length >= bc.minSignFaces,
        `${bc.name}: expected at least ${bc.minSignFaces} outward sign faces, got ${signFaces.length}`,
      );

      for (const expected of bc.expectedLabels) {
        assert.ok(
          signFaces.some((f) => f.userData.signLabel === expected),
          `${bc.name}: missing signboard face with label "${expected}"`,
        );
      }

      // Every single sign face MUST NOT intersect any building wall, balcony rail, floor slab, window, beam, or roof mesh!
      for (const face of signFaces) {
        assert.equal(face.geometry.type, 'PlaneGeometry', `${bc.name}: sign face must be PlaneGeometry`);
        const faceBox = new THREE.Box3().setFromObject(face);
        for (const arch of structureMeshes) {
          const archBox = new THREE.Box3().setFromObject(arch);
          assert.equal(
            boxesOverlap3D(faceBox, archBox, 0.008),
            false,
            `${bc.name} sign "${face.userData.signLabel}" clips structure mesh (${arch.geometry.type}): faceY=[${faceBox.min.y.toFixed(2)}..${faceBox.max.y.toFixed(2)}] vs archY=[${archBox.min.y.toFixed(2)}..${archBox.max.y.toFixed(2)}]`,
          );
        }
      }
    }

    // 2) Verify Gedung D corridor entrance sign is strictly clear of nearby palm trees (palm_d1 at X=15.2, Z=-1.1)
    const gedungD = createGedungDWithClassroom(
      CLASSROOM_BOUNDS,
      GEDUNG_D_BACK_WING,
      GEDUNG_D_EAST_WING,
      CLASSROOM_DESKS,
      TEACHER_DESK,
      false,
      1,
    ).group;
    gedungD.updateMatrixWorld(true);
    const corridorSign = gedungD.children.find(
      (c) => c.userData?.isBuildingSign && c.position.z > CLASSROOM_BOUNDS.maxZ + 2.5,
    );
    assert.ok(corridorSign, 'Gedung D corridor entrance signboard must exist');
    const corridorBox = new THREE.Box3().setFromObject(corridorSign);
    for (const palm of CAMPUS_TREES.filter((t) => t.id === 'palm_d1' || t.id === 'palm_d2')) {
      assert.ok(
        palm.x > corridorBox.max.x + 0.8 || palm.x < corridorBox.min.x - 0.8,
        `Gedung D corridor sign X=[${corridorBox.min.x.toFixed(2)}..${corridorBox.max.x.toFixed(2)}] occluded by ${palm.id} at X=${palm.x}`,
      );
    }

    // 3) Audit ALL small campus prop signs (Tong Sampah, Rak Nampan, Barang Tertinggal, Meja 4)
    const smallProps: Array<{ name: string; group: THREE.Group; expectedLabel: string }> = [
      { name: 'Tong Sampah', group: createGeneralBin(false).group, expectedLabel: 'TONG SAMPAH' },
      { name: 'Rak Nampan', group: createTrayRack(false).group, expectedLabel: 'RAK NAMPAN' },
      { name: 'Barang Tertinggal', group: createLostFoundBox(false).group, expectedLabel: 'BARANG TERTINGGAL' },
      { name: 'Meja 4', group: createCanteenTable(0x23272b, false, 'MEJA 4'), expectedLabel: 'MEJA 4' },
    ];
    for (const sp of smallProps) {
      sp.group.updateMatrixWorld(true);
      const faces: THREE.Mesh[] = [];
      const stems: THREE.Mesh[] = [];
      sp.group.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        if (obj.userData?.isSignFace) faces.push(obj);
        if (obj.userData?.isSignStem) stems.push(obj);
      });
      assert.ok(faces.length >= 2, `${sp.name}: expected front & back sign faces`);
      assert.ok(faces.every((f) => f.userData.signLabel === sp.expectedLabel));
      for (const face of faces) {
        const fBox = new THREE.Box3().setFromObject(face);
        for (const stem of stems) {
          const sBox = new THREE.Box3().setFromObject(stem);
          assert.equal(
            boxesOverlap3D(fBox, sBox, 0.004),
            false,
            `${sp.name}: mounting stem penetrates sign face text plane!`,
          );
        }
      }
    }

    // 4) Audit ALL campus directional wayfinding signposts (zero pole overlap, distinct non-overlapping blade tiers)
    for (const wp of WAYFINDING_SIGNPOSTS) {
      const post = createWayfindingSignpost(
        wp.blades.map((b) => ({
          label: b.label,
          angleY: Math.atan2(-(b.targetZ - wp.z), b.targetX - wp.x),
          colorHex: b.colorHex,
        })),
        false,
        1,
      );
      post.updateMatrixWorld(true);
      const bladeYs: number[] = [];
      const poleMesh = post.children.find((c) => c.userData?.isSignPostPole) as THREE.Mesh | undefined;
      assert.ok(poleMesh, `Wayfinding post ${wp.id} missing pole`);
      const poleBox = new THREE.Box3().setFromObject(poleMesh);

      for (const child of post.children) {
        if (!child.userData?.isWayfindingBlade) continue;
        bladeYs.push(child.position.y);
        child.traverse((m) => {
          if (m instanceof THREE.Mesh && m.userData?.isSignFace) {
            const fBox = new THREE.Box3().setFromObject(m);
            assert.equal(
              boxesOverlap3D(fBox, poleBox, 0.002),
              false,
              `Wayfinding post ${wp.id} blade "${m.userData.signLabel}" overlaps center pole`,
            );
          }
        });
      }
      assert.equal(bladeYs.length, wp.blades.length);
      for (let i = 0; i < bladeYs.length; i++) {
        for (let j = i + 1; j < bladeYs.length; j++) {
          assert.ok(
            Math.abs(bladeYs[i] - bladeYs[j]) >= 0.34,
            `Wayfinding post ${wp.id} blades ${i} & ${j} overlap vertically at Y=${bladeYs[i]} and ${bladeYs[j]}`,
          );
        }
      }
    }

    // 5) Every single rendered signboard text MUST fit cleanly inside its horizontal margin (zero edge clipping!)
    assert.ok(drawnTexts.length >= 25, `Expected at least 25 drawn signboard strings, got ${drawnTexts.length}`);
    for (const d of drawnTexts) {
      assert.ok(
        d.measuredW <= d.maxW + 1,
        `Signboard text "${d.text}" overflows canvas margin: measured=${d.measuredW.toFixed(1)}px > max=${d.maxW}px (font=${d.fontSize}px)`,
      );
    }
  } finally {
    (globalThis as Record<string, unknown>).document = prevDocument;
  }
});

test('Natural sky, chapter-synced sun, aligned directional soft shadows, subtle camera-facing god rays, and reduced-motion clouds', () => {
  // 1) Chapter sun arc: Morning East (+X) -> High Noon -> Afternoon West (-X) -> Low Golden West (-X)
  const morning = SKY_LIGHTING_PRESETS.morning;
  const noon = SKY_LIGHTING_PRESETS.noon;
  const afternoon = SKY_LIGHTING_PRESETS.afternoon;
  const golden = SKY_LIGHTING_PRESETS.golden;

  assert.ok(morning.sunDirection.x > 0.5, 'Morning sun (Bab 1) must rise in the East (+X)');
  assert.ok(noon.sunDirection.y > 0.85, 'Noon sun (Bab 2) must sit high overhead');
  assert.ok(noon.sunDirection.y > morning.sunDirection.y && noon.sunDirection.y > afternoon.sunDirection.y);
  assert.ok(afternoon.sunDirection.x < -0.5, 'Afternoon sun (Bab 3) must move to the West (-X)');
  assert.ok(golden.sunDirection.x < -0.7, 'Golden hour sun (Epilog) must sit in the West (-X)');
  assert.ok(golden.sunDirection.y > 0.15 && golden.sunDirection.y < afternoon.sunDirection.y);

  // 2) Visible sky sun, god-ray billboard, and DirectionalLight stay strictly aligned across all 4 chapters
  const rig = createNaturalSkyRig('morning');
  const scene = new THREE.Scene();
  const sunLight = new THREE.DirectionalLight();
  const hemiLight = new THREE.HemisphereLight();
  scene.add(sunLight, sunLight.target, hemiLight, rig.group);

  assert.equal(rig.group.userData.isCameraIgnored, true, 'Sky rig must be ignored by camera collision/occlusion');
  assert.equal(rig.skyDome.userData.isCameraIgnored, true);
  assert.equal(rig.godRaysMesh.userData.isCameraIgnored, true);

  for (const mood of ['morning', 'noon', 'afternoon', 'golden'] as const) {
    const preset = applySkyLightingPreset(rig, mood, scene, sunLight, hemiLight);
    const sunUniform = (rig.skyMat.uniforms.uSunDir.value as THREE.Vector3).clone().normalize();
    const lightDir = sunLight.position.clone().normalize();
    const godRayDir = rig.godRaysMesh.position.clone().normalize();

    assert.ok(
      sunUniform.dot(lightDir) > 0.99999,
      `${mood}: DirectionalLight direction must match visible sky sun exactly`,
    );
    assert.ok(
      sunUniform.dot(godRayDir) > 0.99999,
      `${mood}: God-ray billboard direction must match visible sky sun exactly`,
    );
    assert.ok(
      preset.maxGodRayStrength > 0 && preset.maxGodRayStrength <= 0.26,
      `${mood}: God-ray cap must stay ultra-subtle (<= 0.26), got ${preset.maxGodRayStrength}`,
    );
    assert.ok(
      hemiLight.intensity >= 0.7 && sunLight.intensity <= 1.55,
      `${mood}: Lighting balance must keep shadows soft and never wash out colors`,
    );
  }

  // 3) Subtle god rays ONLY activate when camera faces toward the sun, never when facing away or in top-down view
  const sunDir = morning.sunDirection;
  const facingSun = computeSunFacingGlowStrength(sunDir, sunDir, morning.maxGodRayStrength);
  const facingAway = computeSunFacingGlowStrength(
    { x: -sunDir.x, y: 0.1, z: -sunDir.z },
    sunDir,
    morning.maxGodRayStrength,
  );
  const topDown = computeSunFacingGlowStrength(
    { x: 0, y: -0.98, z: -0.1 },
    sunDir,
    morning.maxGodRayStrength,
  );
  assert.ok(facingSun > 0.08 && facingSun <= morning.maxGodRayStrength);
  assert.equal(facingAway, 0, 'God rays must be 0 when camera looks away from sun');
  assert.equal(topDown, 0, 'God rays must be 0 in Top-Down view');

  // 4) Per-frame sky update anchors dome to camera and modulates visibility cleanly
  const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.08, 220);
  cam.position.set(14, 5, -22);
  cam.lookAt(14 + sunDir.x * 50, 5 + sunDir.y * 50, -22 + sunDir.z * 50);
  cam.updateMatrixWorld(true);

  applySkyLightingPreset(rig, 'morning', scene, sunLight, hemiLight);
  updateNaturalSkyRig(rig, cam, 0.016, false);
  assert.ok(rig.group.position.distanceTo(cam.position) < 1e-6, 'Sky dome must follow camera position');
  assert.equal(rig.godRaysMesh.visible, true, 'Subtle sun glow should activate when looking toward sun');
  assert.ok(rig.lastGlowStrength > 0.08 && rig.lastGlowStrength <= 0.26);

  // Turn camera away -> god rays automatically hide
  cam.lookAt(14 - sunDir.x * 50, 5, -22 - sunDir.z * 50);
  cam.updateMatrixWorld(true);
  updateNaturalSkyRig(rig, cam, 0.016, false);
  assert.equal(rig.godRaysMesh.visible, false, 'Sun glow must turn off when looking away from sun');

  // 5) Calm cloud drift speed + prefers-reduced-motion pause
  assert.ok(SKY_CLOUD_DRIFT_SPEED > 0 && SKY_CLOUD_DRIFT_SPEED <= 0.015, 'Cloud drift must stay very slow and natural');
  assert.equal(advanceSkyCloudTime(4.2, 0.016, true), 4.2, 'prefers-reduced-motion must pause cloud drift');
  assert.ok(Math.abs(advanceSkyCloudTime(4.2, 0.016, false) - 4.216) < 1e-9);
  assert.ok(Math.abs(advanceSkyCloudTime(4.2, 3.0, false) - 4.3) < 1e-9, 'Cloud dt spikes must clamp to <= 0.1s');
});

test('Rewritten orbital sphere-cast camera: video route & 10 campus audit zones (zero building fade, zero penetration, always-visible player, smooth damping)', () => {
  const volumes = buildAllCameraSolidVolumes();
  const { circles, boxes } = buildWorldObstacles();

  // 1) Engine invariant: whole-building fading is completely removed, near=0.16, far=400, player always visible
  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/CampusEngine.ts'), 'utf8');
  assert.ok(!engineSrc.includes('cameraBuildings'), 'Whole-building fading (cameraBuildings) must be completely removed');
  assert.ok(!engineSrc.includes('cameraBuildingMeshes'), 'Whole-building fade meshes must be completely removed');
  assert.ok(engineSrc.includes('new THREE.PerspectiveCamera(50, width / height, 0.16, 400)'), 'Camera near/far must be 0.16 / 400');
  assert.ok(engineSrc.includes('this.playerRig.bodyGroup.visible = true;'), 'Player model must remain visible in all circumstances');

  // 2) Confirm all major solid buildings have thinProp !== true while slender poles/trees/signposts/bins have thinProp === true
  const buildingVols = volumes.filter((v) => v.category === 'building');
  assert.ok(buildingVols.length >= 13, 'All major campus buildings must have solid camera volumes');
  for (const bv of buildingVols) {
    assert.ok(!bv.thinProp, `Solid building ${bv.id} must NEVER be classified as thinProp`);
  }
  const thinVols = volumes.filter((v) => v.thinProp);
  assert.ok(thinVols.some((v) => v.id.startsWith('cam_lamp_')), 'Lamp poles should be thinProp (lens-protected, no backpack slam)');
  assert.ok(thinVols.some((v) => v.id.startsWith('cam_tree_')), 'Campus trees should be thinProp (lens-protected, no backpack slam)');
  assert.ok(thinVols.some((v) => v.id.startsWith('cam_bin_')), 'Trash bins should be thinProp (lens-protected, no backpack slam)');

  // 3) Simulate continuous walking along the exact video route + all 10 required audit locations
  interface WalkAuditRoute {
    name: string;
    waypoints: Array<[number, number]>;
    yaws: number[];
    basePitch?: number;
    baseDist?: number;
    expectNoBackpackSlam?: boolean;
  }

  const auditRoutes: WalkAuditRoute[] = [
    {
      name: 'Jalan Utama (Tengah) dekat tiang & pohon (Gedung Ditsintek–Gedung C–Gedung D)',
      waypoints: [
        [S(6.5), S(22.0)],
        [S(6.5), S(12.0)],
        [S(6.5), S(2.0)],
        [S(6.5), S(-8.0)],
        [S(6.5), S(-16.0)],
      ],
      yaws: [Math.PI, Math.PI + 0.35, Math.PI - 0.35, 0],
      expectNoBackpackSlam: true,
    },
    {
      name: 'Persimpangan Melintang Selatan',
      waypoints: [
        [S(-9.0), S(24.0)],
        [0.0, S(24.0)],
        [S(6.5), S(24.0)],
        [S(15.0), S(24.0)],
        [S(25.0), S(24.0)],
      ],
      yaws: [Math.PI * 0.5, -Math.PI * 0.5, 0, Math.PI],
      expectNoBackpackSlam: true,
    },
    {
      name: 'Muka Gedung A & papan namanya',
      waypoints: [
        [S(-3.5), 45.2],
        [S(3.0), 45.2],
        [19.65, 45.2],
        [19.65, 58.6],
        [19.65, 75.6],
        [4.15, 75.6],
        [-5.0, 75.6],
      ],
      yaws: [0, Math.PI * 0.25, Math.PI * 0.5, Math.PI, -Math.PI * 0.5],
    },
    {
      name: 'Koridor Gedung B–A',
      waypoints: [
        [S(-9.0), S(44.0)],
        [S(-9.0), S(38.0)],
        [S(-9.0), S(30.0)],
        [S(-5.6), S(36.0)],
        [S(-12.4), S(36.0)],
      ],
      yaws: [0, Math.PI, Math.PI * 0.5, -Math.PI * 0.5],
    },
    {
      name: 'Muka Musholla & pagar depan',
      waypoints: [
        [S(-18.0), S(24.4)],
        [S(-12.8), S(24.4)],
        [S(-12.8), S(30.0)],
        [S(-12.8), S(44.6)],
        [S(-18.0), S(44.6)],
      ],
      yaws: [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5],
    },
    {
      name: 'Dinding bata Fasilkom-TI (sisi dalam kampus)',
      waypoints: [
        [FASILKOM_SIGN_WALL.x - S(6.0), S(44.5)],
        [FASILKOM_SIGN_WALL.x, S(44.5)],
        [PODIUM_SPEC.minX - 0.75, S(44.5)],
      ],
      yaws: [0, Math.PI, Math.PI * 0.5, -Math.PI * 0.5],
    },
    {
      name: 'Dinding bata Fasilkom-TI & parit (sisi Jl. Universitas)',
      waypoints: [
        [S(12.0), S(50.3)],
        [FASILKOM_SIGN_WALL.x, S(50.3)],
        [FASILKOM_SIGN_WALL.x + S(5.0), S(50.3)],
      ],
      yaws: [0, Math.PI, Math.PI * 0.5, -Math.PI * 0.5],
    },
    {
      name: 'Bawah Pendopo',
      waypoints: [
        [PENDOPO_SPEC.x - 3.2, PENDOPO_SPEC.z + 3.0],
        [PENDOPO_SPEC.x, PENDOPO_SPEC.z],
        [PENDOPO_SPEC.x + 3.2, PENDOPO_SPEC.z - 3.0],
      ],
      yaws: [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5],
      basePitch: 0.32,
      baseDist: 7.4,
    },
    {
      name: 'Barisan motor parkiran',
      waypoints: [
        [MOTORCYCLE_ROWS[0].minX - 1.5, MOTORCYCLE_ROWS[0].maxZ + 1.2],
        [MOTORCYCLE_ROWS[0].maxX + 2.0, MOTORCYCLE_ROWS[0].maxZ + 1.2],
        [MOTORCYCLE_ROWS[0].maxX + 2.0, S(-37.8)],
        [MOTORCYCLE_ROWS[2].maxX + 1.4, S(-37.8)],
        [MOTORCYCLE_ROWS[2].maxX + 1.4, MOTORCYCLE_ROWS[2].maxZ + 1.2],
      ],
      yaws: [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5],
    },
    ...WAYFINDING_SIGNPOSTS.map((s) => ({
      name: `Dekat papan penunjuk arah (${s.id})`,
      waypoints: [
        [s.x - 1.2, s.z + 0.9] as [number, number],
        [s.x - 1.2, s.z - 0.9] as [number, number],
      ],
      yaws: [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5],
    })),
    ...GENERAL_BINS.slice(0, 6).map((b) => ({
      name: `Dekat tong sampah (${b.id})`,
      waypoints: [
        [b.x + 1.1, b.z + 0.8] as [number, number],
        [b.x + 1.1, b.z - 0.8] as [number, number],
      ],
      yaws: [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5],
    })),
  ];

  const dt = 1 / 60;
  for (const route of auditRoutes) {
    const basePitch = route.basePitch ?? 0.42;
    const baseDist = route.baseDist ?? CAMERA_DEFAULT_DISTANCE;

    for (const yaw of route.yaws) {
      const startPt = resolvePlayerMovement(
        route.waypoints[0][0],
        route.waypoints[0][1],
        0,
        0,
        PLAYER_RADIUS,
        circles,
        boxes,
        WORLD_BOUND,
      );
      const startHead = { x: startPt.x, y: 1.48, z: startPt.z };
      const initTarget = resolveThirdPersonCamera(
        startHead,
        yaw,
        basePitch,
        baseDist,
        volumes,
        WORLD_BOUND,
        CAMERA_SPHERE_RADIUS,
      );
      const armState = { distance: initTarget.distance, pitch: initTarget.pitch, yawOffset: 0 };
      let prevX = initTarget.x;
      let prevY = initTarget.y;
      let prevZ = initTarget.z;

      for (let wi = 0; wi < route.waypoints.length; wi++) {
        const [wx0, wz0] = route.waypoints[wi];
        const [wx1, wz1] = route.waypoints[Math.min(wi + 1, route.waypoints.length - 1)];
        const segLen = Math.hypot(wx1 - wx0, wz1 - wz0);
        // Realistic sprint cadence (~0.20m per 1/60s frame = 12.0 m/s, faster than Raka's 11.5 m/s sprint)
        const steps = wi < route.waypoints.length - 1 ? Math.max(12, Math.ceil(segLen / 0.2)) : 6;
        for (let s = 0; s < steps; s++) {
          const frac = steps > 1 ? s / (steps - 1) : 0;
          const rx = wx0 + (wx1 - wx0) * frac;
          const rz = wz0 + (wz1 - wz0) * frac;
          const valid = resolvePlayerMovement(rx, rz, 0, 0, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
          const head = { x: valid.x, y: 1.48, z: valid.z };
          const tgt = resolveThirdPersonCamera(
            head,
            yaw,
            basePitch,
            baseDist,
            volumes,
            WORLD_BOUND,
            CAMERA_SPHERE_RADIUS,
          );
          const stepped = stepOrbitalCamera(
            armState,
            tgt,
            head,
            yaw,
            volumes,
            WORLD_BOUND,
            dt,
            CAMERA_SPHERE_RADIUS,
          );
          armState.distance = stepped.distance;
          armState.pitch = stepped.pitch;
          armState.yawOffset = stepped.yawOffset;

          // Zero penetration into ANY volume (buildings, hedges, poles, trees, signs, bins, vehicles, roofs)
          const penetrated = findPenetratedCameraVolume(
            stepped.x,
            stepped.y,
            stepped.z,
            volumes,
            0.36,
          );
          assert.equal(
            penetrated,
            null,
            `[${route.name}] Camera penetrated ${penetrated?.id} at player=(${head.x.toFixed(2)}, ${head.z.toFixed(2)}) yaw=${yaw.toFixed(2)} -> cam=(${stepped.x.toFixed(2)}, ${stepped.y.toFixed(2)}, ${stepped.z.toFixed(2)})`,
          );

          // Pitch stays comfortably bounded (never straight-down overhead flip!)
          assert.ok(
            stepped.pitch <= CAMERA_MAX_LIFT_PITCH + 1e-4,
            `[${route.name}] Camera pitch flipped too steep: ${stepped.pitch.toFixed(2)} rad`,
          );

          // Floor height respected
          assert.ok(stepped.y >= CAMERA_MIN_FLOOR_Y - 1e-4);

          // Player ALWAYS remains visible in frame
          const prox = computePlayerProximityOpacity(stepped.distance);
          assert.equal(prox.visible, true, `[${route.name}] Player vanished!`);
          assert.ok(prox.opacity >= 0.55, `[${route.name}] Player opacity dropped too low: ${prox.opacity}`);

          // Along main roads, passing lamp poles/palms must NEVER violently slam the camera into Raka's backpack!
          if (route.expectNoBackpackSlam) {
            assert.ok(
              stepped.distance >= CAMERA_MIN_DISTANCE,
              `[${route.name}] Camera slammed too close (${stepped.distance.toFixed(2)}m < ${CAMERA_MIN_DISTANCE}m) at (${head.x.toFixed(1)}, ${head.z.toFixed(1)}) yaw=${yaw.toFixed(2)}`,
            );
          } else {
            assert.ok(
              stepped.distance >= CAMERA_HARD_MIN_DISTANCE - 0.35,
              `[${route.name}] Camera collapsed inside player (${stepped.distance.toFixed(2)}m) at (${head.x.toFixed(1)}, ${head.z.toFixed(1)})`,
            );
          }

          // Track smooth continuity: strict damping on clear frames, bounded emergency pull-in at sharp perpendicular wall corners
          const jump = Math.hypot(stepped.x - prevX, stepped.y - prevY, stepped.z - prevZ);
          const maxAllowedStep = tgt.clamped ? 8.5 : 2.1;
          assert.ok(
            jump < maxAllowedStep,
            `[${route.name}] Unexpected camera jump (${jump.toFixed(2)}m, clamped=${tgt.clamped}) at (${head.x.toFixed(1)}, ${head.z.toFixed(1)})`,
          );
          prevX = stepped.x;
          prevY = stepped.y;
          prevZ = stepped.z;
        }
      }
    }
  }

  // 4) Verify orbital damping around Gedung C corner recovers smoothly to full distance
  const cornerArm = { distance: CAMERA_DEFAULT_DISTANCE, pitch: 0.42, yawOffset: 0 };
  for (let frame = 0; frame < 140; frame++) {
    const t = frame / 139;
    const px = S(6.5) + t * S(5.5);
    const pz = S(18.0) + t * S(6.0);
    const yaw = Math.PI - t * Math.PI * 0.5;
    const head = { x: px, y: 1.48, z: pz };
    const tgt = resolveThirdPersonCamera(head, yaw, 0.42, CAMERA_DEFAULT_DISTANCE, volumes, WORLD_BOUND, CAMERA_SPHERE_RADIUS);
    const stepped = stepOrbitalCamera(cornerArm, tgt, head, yaw, volumes, WORLD_BOUND, dt, CAMERA_SPHERE_RADIUS);
    cornerArm.distance = stepped.distance;
    cornerArm.pitch = stepped.pitch;
    cornerArm.yawOffset = stepped.yawOffset;
    assert.equal(
      findPenetratedCameraVolume(stepped.x, stepped.y, stepped.z, volumes, 0.36),
      null,
      `Corner turn frame ${frame} penetrated a solid volume`,
    );
  }
  // Hold in open intersection and confirm full smooth self-recovery without reload
  for (let frame = 0; frame < 110; frame++) {
    const head = { x: S(12.0), y: 1.48, z: S(24.0) };
    const tgt = resolveThirdPersonCamera(head, Math.PI * 0.5, 0.42, CAMERA_DEFAULT_DISTANCE, volumes, WORLD_BOUND, CAMERA_SPHERE_RADIUS);
    const stepped = stepOrbitalCamera(cornerArm, tgt, head, Math.PI * 0.5, volumes, WORLD_BOUND, dt, CAMERA_SPHERE_RADIUS);
    cornerArm.distance = stepped.distance;
    cornerArm.pitch = stepped.pitch;
    cornerArm.yawOffset = stepped.yawOffset;
  }
  assert.ok(
    cornerArm.distance > 9.4,
    `Camera must self-recover smoothly to full distance (>9.4m) in open Persimpangan without reload, got ${cornerArm.distance.toFixed(2)}m`,
  );
});

test('Campus 1.75x scale-up invariants: true multi-story building heights, tuned player speed, scaled camera/sky, and Dev Map metadata', () => {
  assert.equal(WORLD_SCALE, 1.75, 'Campus world scale factor must be 1.75x');
  assert.equal(WORLD_BOUND, 101.5, 'Scaled world bound must be 101.5m (203m x 203m campus)');

  // 4-story Gedung A & B tower at >= 17m (>= 10x human player height ~1.65m), 3-story blocks >= 12m
  const camA = SOLID_CAMERA_BOXES.find((b) => b.id === 'cam_gedung_a')!;
  const camB = SOLID_CAMERA_BOXES.find((b) => b.id === 'cam_gedung_b')!;
  const camC = SOLID_CAMERA_BOXES.find((b) => b.id === 'cam_gedung_c')!;
  const camE = SOLID_CAMERA_BOXES.find((b) => b.id === 'cam_gedung_e')!;
  const camDits = SOLID_CAMERA_BOXES.find((b) => b.id === 'cam_gedung_ditsintek')!;
  const camDir = SOLID_CAMERA_BOXES.find((b) => b.id === 'cam_direktorat_si')!;
  assert.ok(camA.maxY >= 17.0 && camB.maxY >= 17.0, `4-story Gedung A/B must reach >= 17m (got ${camA.maxY}, ${camB.maxY})`);
  assert.ok(
    camC.maxY >= 12.0 && camE.maxY >= 12.0 && camDits.maxY >= 12.0 && camDir.maxY >= 12.0,
    '3-story Gedung C/E/Ditsintek/Direktorat SI must reach >= 12m',
  );

  // Tuned player walk/sprint speeds, third-person camera distances, and sky dome scale
  assert.equal(PLAYER_WALK_SPEED, 8.2);
  assert.equal(PLAYER_SPRINT_SPEED, 11.5);
  assert.equal(CAMERA_DEFAULT_DISTANCE, 10.6);
  assert.equal(CAMERA_MOBILE_DISTANCE, 12.2);
  assert.equal(CAMERA_MAX_DISTANCE, 13.8);
  assert.equal(SKY_DOME_RADIUS, 295);

  // Dev Map export metadata reflects the exact scaled dimensions
  const devData = buildCampusDevMapData();
  assert.equal(devData.meta.worldBound, 101.5);
  assert.equal(devData.meta.worldScale, 1.75);
  assert.equal(devData.meta.worldSizeMeters, 203);
});

test('Gedung A seamless ceramic plaza, centered front Flagpole, and Beringin in Checker Plaza center', () => {
  const { circles, boxes } = buildWorldObstacles();
  const sw = GEDUNG_A_CERAMIC_PLAZA.southWing;
  const ew = GEDUNG_A_CERAMIC_PLAZA.eastWing;
  const cp = CHECKER_PLAZA_RECT;
  const frontHedgeRight = SOUTH_FRONT_HEDGES.find((h) => h.id === 'front_hedge_kanan')!;

  // 1. Wide open ceramic plaza space on BOTH south & east faces of Gedung A, seamlessly abutting main Checker Plaza
  assert.ok(
    sw.minZ - GEDUNG_A.maxZ >= 2.2,
    `Expected >= 2.2m south sidewalk along Gedung A, got ${(sw.minZ - GEDUNG_A.maxZ).toFixed(2)}m`,
  );
  assert.ok(
    sw.maxZ - sw.minZ >= 8.0,
    `Expected >= 8.0m open ceramic plaza depth in front of Gedung A, got ${(sw.maxZ - sw.minZ).toFixed(2)}m`,
  );
  assert.ok(
    frontHedgeRight.minZ - sw.maxZ >= 0.5,
    `Expected neat border strip between ceramic plaza and front hedge, got ${(frontHedgeRight.minZ - sw.maxZ).toFixed(2)}m`,
  );
  assert.ok(
    ew.minX - GEDUNG_A.maxX >= 2.0,
    `Expected >= 2.0m east sidewalk along Gedung A, got ${(ew.minX - GEDUNG_A.maxX).toFixed(2)}m`,
  );
  assert.ok(
    ew.maxX - ew.minX >= 6.5,
    `Expected >= 6.5m east ceramic wing width, got ${(ew.maxX - ew.minX).toFixed(2)}m`,
  );
  // Zero gap and zero overlap between southWing, eastWing, and CHECKER_PLAZA_RECT
  assert.equal(sw.maxX, cp.minX, 'South ceramic wing must abut main Checker Plaza cleanly at X=23.2');
  assert.equal(ew.maxX, cp.minX, 'East ceramic wing must abut main Checker Plaza cleanly at X=23.2');
  assert.equal(ew.maxZ, sw.minZ, 'East ceramic wing must abut south ceramic wing cleanly at Z=70.0');
  assert.equal(sw.maxZ, cp.maxZ, 'South ceramic wing must align flush with main Checker Plaza south edge');

  const southArea = (sw.maxX - sw.minX) * (sw.maxZ - sw.minZ);
  const eastArea = (ew.maxX - ew.minX) * (ew.maxZ - ew.minZ);
  assert.ok(Math.abs(southArea + eastArea - 422.135) < 0.05, 'Replacement ceramic area should be ~422.14 m^2');

  // 2. World-aligned checkerboard UVs match identically along shared seams + texture uses RepeatWrapping
  assert.equal(CHECKER_TILE_PAIR_METERS, 2.2);
  const sampleTopUvAt = (
    geo: THREE.BoxGeometry,
    cx: number,
    cz: number,
    targetX: number,
    targetZ: number,
  ): [number, number] | null => {
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      if (norm.getY(i) < 0.5) continue;
      const wx = cx + pos.getX(i);
      const wz = cz + pos.getZ(i);
      if (Math.abs(wx - targetX) < 1e-4 && Math.abs(wz - targetZ) < 1e-4) {
        return [uv.getX(i), uv.getY(i)];
      }
    }
    return null;
  };
  const swGeo = createWorldAlignedCheckerBoxGeometry(sw.minX, sw.maxX, sw.minZ, sw.maxZ, 0.064);
  const ewGeo = createWorldAlignedCheckerBoxGeometry(ew.minX, ew.maxX, ew.minZ, ew.maxZ, 0.064);
  const cpGeo = createWorldAlignedCheckerBoxGeometry(cp.minX, cp.maxX, cp.minZ, cp.maxZ, 0.064);

  const uvSouthAtSeam = sampleTopUvAt(swGeo, (sw.minX + sw.maxX) / 2, (sw.minZ + sw.maxZ) / 2, 23.2, 78.2);
  const uvMainAtSeam = sampleTopUvAt(cpGeo, (cp.minX + cp.maxX) / 2, (cp.minZ + cp.maxZ) / 2, 23.2, 78.2);
  assert.ok(uvSouthAtSeam && uvMainAtSeam, 'Seam vertices must exist on top face at (23.2, 78.2)');
  assert.ok(
    Math.abs(uvSouthAtSeam![0] - uvMainAtSeam![0]) < 1e-6 &&
      Math.abs(uvSouthAtSeam![1] - uvMainAtSeam![1]) < 1e-6,
    'South ceramic wing and Main Checker Plaza UVs must match identically along shared seam',
  );

  const uvEastAtCorner = sampleTopUvAt(ewGeo, (ew.minX + ew.maxX) / 2, (ew.minZ + ew.maxZ) / 2, 23.2, 70.0);
  const uvSouthAtCorner = sampleTopUvAt(swGeo, (sw.minX + sw.maxX) / 2, (sw.minZ + sw.maxZ) / 2, 23.2, 70.0);
  assert.ok(uvEastAtCorner && uvSouthAtCorner, 'Corner vertices must exist on top face at (23.2, 70.0)');
  assert.ok(
    Math.abs(uvEastAtCorner![0] - uvSouthAtCorner![0]) < 1e-6 &&
      Math.abs(uvEastAtCorner![1] - uvSouthAtCorner![1]) < 1e-6,
    'East ceramic wing and South ceramic wing UVs must match identically along shared seam',
  );

  const prevDocument = (globalThis as Record<string, unknown>).document;
  try {
    (globalThis as Record<string, unknown>).document = {
      createElement: () => ({
        width: 128,
        height: 128,
        getContext: () => ({
          fillStyle: '',
          strokeStyle: '',
          lineWidth: 1,
          fillRect: () => {},
          strokeRect: () => {},
          beginPath: () => {},
          moveTo: () => {},
          lineTo: () => {},
          stroke: () => {},
        }),
      }),
    };
    const tex = createCheckerPlazaTexture(4, 1, 1);
    assert.equal(tex.wrapS, THREE.RepeatWrapping, 'Checker texture wrapS must be RepeatWrapping');
    assert.equal(tex.wrapT, THREE.RepeatWrapping, 'Checker texture wrapT must be RepeatWrapping');
  } finally {
    (globalThis as Record<string, unknown>).document = prevDocument;
  }

  // Verify CampusEngine has no leftover Gedung A asphalt road or zebra crossing meshes
  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/CampusEngine.ts'), 'utf8');
  assert.equal(engineSrc.includes('gedungASouthRoad'), false, 'No asphalt south road mesh in front of Gedung A');
  assert.equal(engineSrc.includes('gedungAEastRoad'), false, 'No asphalt east road mesh beside Gedung A');
  assert.equal(engineSrc.includes('southLobbyZebra'), false, 'No south zebra crossing on Gedung A ceramic plaza');
  assert.equal(engineSrc.includes('eastPlazaZebra'), false, 'No east plaza zebra crossing on Gedung A ceramic plaza');
  assert.equal(engineSrc.includes('eastLobbyZebra'), false, 'No east lobby zebra crossing on Gedung A ceramic plaza');
  assert.equal(engineSrc.includes('plazaCurbSegs'), false, 'No dividing curb between Gedung A east ceramic wing and main plaza');

  // 3. Flagpole stands directly in front of Gedung A, centered on Gedung A's south lobby axis on ceramic tiles
  const gedungACenterX = Number(((GEDUNG_A.minX + GEDUNG_A.maxX) / 2).toFixed(2));
  assert.equal(FLAGPOLE_SPEC.x, 4.15, 'Flagpole X must be 4.15');
  assert.equal(FLAGPOLE_SPEC.z, 73.1, 'Flagpole Z must be 73.1');
  assert.equal(
    FLAGPOLE_SPEC.x,
    gedungACenterX,
    `Flagpole x=${FLAGPOLE_SPEC.x} must align with Gedung A facade axis (${gedungACenterX})`,
  );
  assert.ok(
    FLAGPOLE_SPEC.z >= sw.minZ + 2.0 && FLAGPOLE_SPEC.z <= sw.maxZ - 2.0,
    `Flagpole z=${FLAGPOLE_SPEC.z} must sit cleanly inside front ceramic plaza (${sw.minZ}..${sw.maxZ})`,
  );

  // Zero bins, planters, or shrubs overlapping Flagpole podium or center walkway of ceramic wings
  for (const bin of GENERAL_BINS) {
    assert.ok(
      Math.hypot(bin.x - FLAGPOLE_SPEC.x, bin.z - FLAGPOLE_SPEC.z) >= 4.0,
      `Bin ${bin.id} must stay well clear of Flagpole podium`,
    );
  }
  for (const p of WHITE_PLANTERS) {
    assert.ok(
      Math.hypot(p.x - FLAGPOLE_SPEC.x, p.z - FLAGPOLE_SPEC.z) >= 4.0,
      `Planter (${p.x}, ${p.z}) must stay well clear of Flagpole podium`,
    );
  }
  for (const sh of CAMPUS_SHRUBS) {
    assert.ok(
      Math.hypot(sh.x - FLAGPOLE_SPEC.x, sh.z - FLAGPOLE_SPEC.z) >= 4.0,
      `Shrub (${sh.x}, ${sh.z}) must stay well clear of Flagpole podium`,
    );
  }

  // Clear unobstructed sightline straight from Jalan Utama / Gerbang toward Flagpole
  assert.equal(
    hasClearPathToPoint(S(-9.0), 73.1, FLAGPOLE_SPEC.x - 1.5, FLAGPOLE_SPEC.z, boxes, circles),
    true,
    'Flagpole must be clearly visible straight from Jalan Utama & Gerbang',
  );

  // 4. Beringin remains in the center of Checker Plaza (34.4, 65.2), well clear of Gedung C, Flagpole & Pendopo
  assert.equal(BERINGIN_SPEC.x, 34.4);
  assert.equal(BERINGIN_SPEC.z, 65.2);
  const plazaCenterX = (cp.minX + cp.maxX) / 2;
  const plazaCenterZ = (cp.minZ + cp.maxZ) / 2;
  assert.ok(
    Math.hypot(BERINGIN_SPEC.x - plazaCenterX, BERINGIN_SPEC.z - plazaCenterZ) < 2.0,
    `Beringin (${BERINGIN_SPEC.x}, ${BERINGIN_SPEC.z}) must be centered in Checker Plaza (${plazaCenterX.toFixed(1)}, ${plazaCenterZ.toFixed(1)})`,
  );
  assert.ok(
    Math.hypot(BERINGIN_SPEC.x - FLAGPOLE_SPEC.x, BERINGIN_SPEC.z - FLAGPOLE_SPEC.z) >= 25.0,
    'Flagpole and Beringin must have generous separation across the ceramic plaza',
  );
  assert.ok(
    BERINGIN_SPEC.z - GEDUNG_C.maxZ >= 25.0,
    'Beringin must sit south in Checker Plaza well clear of Gedung C',
  );

  // 5. Walkability: Gerbang -> Muka Gedung A -> Pendopo without snagging, plus 360-deg rings around Flagpole & Beringin
  const walkToTarget = (startX: number, startZ: number, waypoints: Array<[number, number]>) => {
    let x = startX;
    let z = startZ;
    for (const [tx, tz] of waypoints) {
      for (let step = 0; step < 300; step++) {
        const dx = tx - x;
        const dz = tz - z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 0.35) break;
        const stepLen = Math.min(0.25, dist);
        const next = resolvePlayerMovement(
          x,
          z,
          (dx / dist) * stepLen,
          (dz / dist) * stepLen,
          PLAYER_RADIUS,
          circles,
          boxes,
          WORLD_BOUND,
        );
        x = next.x;
        z = next.z;
      }
      assert.ok(
        Math.hypot(tx - x, tz - z) <= 0.6,
        `Walkability failed reaching (${tx}, ${tz}), stopped at (${x.toFixed(2)}, ${z.toFixed(2)})`,
      );
    }
  };

  walkToTarget(S(-9.0), 80.0, [
    [S(-9.0), 75.6],
    [4.15, 75.6],
    [25.0, 75.6],
    [41.0, 75.6],
    [PENDOPO_SPEC.x - 4.8, PENDOPO_SPEC.z],
  ]);

  const flagLoopRadius = 1.22 + 1.1;
  for (let deg = 0; deg < 360; deg += 30) {
    const rad = (deg * Math.PI) / 180;
    const lx = FLAGPOLE_SPEC.x + Math.cos(rad) * flagLoopRadius;
    const lz = FLAGPOLE_SPEC.z + Math.sin(rad) * flagLoopRadius;
    const resolved = resolvePlayerMovement(lx, lz, 0, 0, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    assert.ok(
      Math.hypot(resolved.x - lx, resolved.z - lz) < 0.15,
      `Expected clear 360-deg walking ring around Flagpole podium at angle ${deg}°`,
    );
  }

  const beringinLoopRadius = BERINGIN_SPEC.benchRadius + 1.2;
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const lx = BERINGIN_SPEC.x + Math.cos(rad) * beringinLoopRadius;
    const lz = BERINGIN_SPEC.z + Math.sin(rad) * beringinLoopRadius;
    const resolved = resolvePlayerMovement(lx, lz, 0, 0, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    assert.ok(
      Math.hypot(resolved.x - lx, resolved.z - lz) < 0.15,
      `Expected clear 360-deg walking ring around Beringin at angle ${deg}° (${lx.toFixed(1)}, ${lz.toFixed(1)})`,
    );
  }

  // 6. Road/walkable network, zone label, and Dev Map stay in sync
  assert.equal(isOnCampusRoadNetwork(4.15, 75.6), true);
  assert.equal(isOnCampusRoadNetwork(19.65, 58.6), true);
  assert.equal(getZoneLabelAt(4.15, 75.6), 'Plaza Keramik Gedung A');
  assert.equal(getZoneLabelAt(19.65, 58.6), 'Plaza Keramik Gedung A');

  const devData = buildCampusDevMapData();
  const roadIds = new Set(devData.roads.map((r) => r.id));
  assert.equal(roadIds.has('road_depan_gedung_a_selatan'), false, 'Dev Map must not list asphalt south road for Gedung A');
  assert.equal(roadIds.has('road_depan_gedung_a_timur'), false, 'Dev Map must not list asphalt east road for Gedung A');
  const plazaIds = new Set(devData.plazasAndLots.map((p) => p.id));
  assert.ok(plazaIds.has('plaza_keramik_gedung_a_selatan'), 'Dev Map must include Plaza Keramik Depan Gedung A');
  assert.ok(plazaIds.has('plaza_keramik_gedung_a_timur'), 'Dev Map must include Plaza Keramik Samping Gedung A');
  assert.ok(plazaIds.has('plaza_checker'), 'Dev Map must include main Plaza Checker');
  const devFlag = devData.buildingsAndLandmarks.find((f) => f.id === 'tiang_bendera');
  const devBeringin = devData.buildingsAndLandmarks.find((f) => f.id === 'pohon_beringin');
  assert.equal(devFlag?.centerX, FLAGPOLE_SPEC.x);
  assert.equal(devFlag?.centerZ, FLAGPOLE_SPEC.z);
  assert.equal(devBeringin?.centerX, BERINGIN_SPEC.x);
  assert.equal(devBeringin?.centerZ, BERINGIN_SPEC.z);
});

test('PROMPT A #1: Dev Map is strictly restricted to #/dev; HUD button, /dev, #/admin, ?dev=map, and KeyM are disabled', () => {
  // 1) Pure route/hash gate accepts ONLY #/dev (and #/dev/...)
  assert.equal(shouldOpenDevMapFromHash('#/dev'), true);
  assert.equal(shouldOpenDevMapFromHash('#/dev/'), true);
  assert.equal(shouldOpenDevMapFromHash('#/DEV'), true);
  assert.equal(shouldOpenDevMapFromHash('#/dev/inspect'), true);

  // Disabled hash/route/query combinations
  assert.equal(shouldOpenDevMapFromHash(''), false);
  assert.equal(shouldOpenDevMapFromHash('#/'), false);
  assert.equal(shouldOpenDevMapFromHash('#/admin'), false);
  assert.equal(shouldOpenDevMapFromHash('#/admin/'), false);
  assert.equal(shouldOpenDevMapFromHash('#/devmap'), false);

  assert.equal(
    shouldOpenDevMapFromLocation({ hash: '', pathname: '/dev', search: '' }),
    false,
    '/dev pathname must NOT open Dev Map',
  );
  assert.equal(
    shouldOpenDevMapFromLocation({ hash: '#/admin', pathname: '/', search: '' }),
    false,
    '#/admin hash must NOT open Dev Map',
  );
  assert.equal(
    shouldOpenDevMapFromLocation({ hash: '', pathname: '/', search: '?dev=map' }),
    false,
    '?dev=map query must NOT open Dev Map',
  );
  assert.equal(
    shouldOpenDevMapFromLocation({ hash: '', pathname: '/dev', search: '?dev=map' }),
    false,
    '/dev?dev=map without #/dev hash must NOT open Dev Map',
  );
  assert.equal(
    shouldOpenDevMapFromLocation({ hash: '#/dev', pathname: '/', search: '' }),
    true,
    '#/dev hash MUST open Dev Map',
  );

  // 2) Public HUD & App source audit: zero Dev Map HUD button, zero KeyM shortcut, zero #/admin or ?dev=map
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  const utilityBarSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/AudioSettingsPanel.tsx'),
    'utf8',
  );
  const devMapSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/DevMapView.tsx'),
    'utf8',
  );

  assert.equal(utilityBarSrc.includes('Dev Map'), false, 'Public TopRightUtilityBar must NOT contain Dev Map button');
  assert.equal(utilityBarSrc.includes('onOpenDevMap'), false, 'Public TopRightUtilityBar must NOT expose onOpenDevMap');
  assert.equal(appSrc.includes('onOpenDevMap'), false, 'App.tsx must NOT wire onOpenDevMap to public HUD');
  assert.equal(appSrc.includes('KeyM'), false, 'App.tsx must NOT bind keyboard M to Dev Map');
  assert.equal(appSrc.includes('#/admin'), false, 'App.tsx must NOT allow #/admin');
  assert.equal(appSrc.includes("dev')?.toLowerCase() === 'map'"), false, 'App.tsx must NOT allow ?dev=map');
  assert.equal(devMapSrc.includes('(M)'), false, 'DevMapView close buttons must NOT advertise disabled (M) shortcut');
});

test('PROMPT A #2: All building doors have solid opaque non-flickering materials and zero coplanar depth overlap', () => {
  const prevDocument = (globalThis as Record<string, unknown>).document;
  (globalThis as Record<string, unknown>).document = {
    createElement: () => ({
      width: 512,
      height: 128,
      getContext: () => ({
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        font: '',
        textAlign: 'center',
        textBaseline: 'middle',
        fillRect() {},
        strokeRect() {},
        beginPath() {},
        moveTo() {},
        lineTo() {},
        stroke() {},
        arc() {},
        fill() {},
        measureText: (txt: string) => ({ width: txt.length * 10 }),
        fillText() {},
      }),
    }),
  };

  try {
    const buildings: Array<{ name: string; group: THREE.Group }> = [
      { name: 'Gedung A', group: createGedungAB(GEDUNG_A, 'west', false, 1) },
      { name: 'Gedung B', group: createGedungAB(GEDUNG_B, 'east', false, 1) },
      { name: 'Gedung C', group: createGedungCE(GEDUNG_C, 'west', false, 1) },
      { name: 'Gedung E', group: createGedungCE(GEDUNG_E, 'east', false, 1) },
      { name: 'Gedung Ditsintek', group: createGedungCE(GEDUNG_DITSINTEK, 'east', false, 1) },
      { name: 'Direktorat SI', group: createGedungCE(DIREKTORAT_SI_BUILDING, 'east', false, 1) },
      {
        name: 'Gedung D',
        group: createGedungDWithClassroom(
          CLASSROOM_BOUNDS,
          GEDUNG_D_BACK_WING,
          GEDUNG_D_EAST_WING,
          CLASSROOM_DESKS,
          TEACHER_DESK,
          false,
          1,
        ).group,
      },
      { name: 'PISD', group: createPisdBuilding({ id: 'pisd', label: 'PISD', minX: -4, maxX: 4, minZ: -3, maxZ: 3 }, false, 1) },
      { name: 'Kantin Ten', group: createKantin10KV(CANTEEN_STALL, false, 1) },
      { name: 'Pos Satpam', group: createGuardPost(GUARD_POST, false, 1) },
      { name: 'Musholla', group: createMusala(MUSALA_BUILDING, false, 1) },
      { name: 'USU Press', group: createUsuPressKiosk(USU_PRESS_BUILDING, false, 1) },
      { name: 'Lab PSI Complex', group: createLabPsiComplex(LAB_PSI_BUILDING, LAB_PSI_ANNEX_BUILDING, false, 1) },
    ];

    let auditedDoorPanels = 0;

    for (const { name, group } of buildings) {
      group.updateMatrixWorld(true);
      const doorMeshes: THREE.Mesh[] = [];
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.userData?.isBuildingDoor) {
          doorMeshes.push(obj);
        }
      });
      assert.ok(doorMeshes.length > 0, `${name} must expose tagged building door meshes`);

      for (const dm of doorMeshes) {
        if (dm.userData.doorRole === 'panel') {
          auditedDoorPanels++;
          const mat = dm.material as THREE.MeshStandardMaterial;
          assert.equal(mat.transparent, false, `${name} door panel must be opaque (transparent=false)`);
          assert.equal(mat.opacity, 1.0, `${name} door panel must have opacity=1.0`);
          assert.equal(mat.depthWrite, true, `${name} door panel must write depth`);
          assert.equal(mat.metalness, 0.0, `${name} door panel must have metalness=0 for stable color across angles`);
          assert.ok(mat.roughness >= 0.7, `${name} door panel must have high matte roughness (>= 0.7)`);
        }
      }

      // Check zero coplanar face overlap between door frames, panels, and mullions within the same entrance
      const boxes = doorMeshes.map((m) => ({
        role: String(m.userData.doorRole ?? ''),
        box: new THREE.Box3().setFromObject(m),
      }));
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          // Only compare meshes belonging to the same doorway cluster
          const overlapX = Math.min(a.box.max.x, b.box.max.x) - Math.max(a.box.min.x, b.box.min.x);
          const overlapY = Math.min(a.box.max.y, b.box.max.y) - Math.max(a.box.min.y, b.box.min.y);
          const overlapZ = Math.min(a.box.max.z, b.box.max.z) - Math.max(a.box.min.z, b.box.min.z);
          if (overlapX > 0.01 && overlapY > 0.01 && overlapZ > 0.01) {
            const coplanarEps = 0.008;
            const coplanarMaxX = Math.abs(a.box.max.x - b.box.max.x) < coplanarEps;
            const coplanarMinX = Math.abs(a.box.min.x - b.box.min.x) < coplanarEps;
            const coplanarMaxZ = Math.abs(a.box.max.z - b.box.max.z) < coplanarEps;
            const coplanarMinZ = Math.abs(a.box.min.z - b.box.min.z) < coplanarEps;
            assert.equal(
              coplanarMaxX || coplanarMinX || coplanarMaxZ || coplanarMinZ,
              false,
              `${name}: coplanar z-fighting face detected between door ${a.role} and ${b.role}`,
            );
          }
        }
      }
    }

    // Specific verification for Gedung A & B blue lobby doors (3 doors on A, 2 doors on B)
    assert.ok(auditedDoorPanels >= 15, `Expected at least 15 audited door panels across campus, got ${auditedDoorPanels}`);

    // Kantin Ten glassBay must sit cleanly proud (+Z) of backBody front face
    const kantinGroup = buildings.find((b) => b.name === 'Kantin Ten')!.group;
    const kantinGlass = kantinGroup.children.find(
      (c) => c instanceof THREE.Mesh && c.userData?.isBuildingDoor,
    ) as THREE.Mesh;
    const kantinBack = kantinGroup.children[0] as THREE.Mesh;
    const glassBox = new THREE.Box3().setFromObject(kantinGlass);
    const backBox = new THREE.Box3().setFromObject(kantinBack);
    assert.ok(
      glassBox.max.z - backBox.max.z >= 0.08,
      `Kantin Ten glass storefront must protrude cleanly in front of backBody (got ${(glassBox.max.z - backBox.max.z).toFixed(3)}m)`,
    );
  } finally {
    (globalThis as Record<string, unknown>).document = prevDocument;
  }
});

test('PROMPT A #3: Upgraded natural sky has smooth pale-blue horizon, 2-layer slow clouds, thin sun-facing glow, and lightweight 2 draw calls', () => {
  const rig = createNaturalSkyRig('morning');
  assert.equal(rig.group.children.length, 2, 'Sky rig must remain ultra-lightweight (exactly 2 draw calls: dome + sun glow)');
  assert.ok(SKY_CLOUD_DRIFT_SPEED > 0 && SKY_CLOUD_DRIFT_SPEED <= 0.006, 'Cloud drift must be very slow and calm');

  // Verify 2-layer natural clouds + smooth gradient in fragment shader
  const frag = rig.skyMat.fragmentShader;
  assert.ok(frag.includes('highWisps') && frag.includes('cumulusMask'), 'Sky shader must render 2 lightweight cloud layers');
  assert.ok(frag.includes('horizonMist'), 'Sky shader must blend seamlessly into pale horizon mist');

  // Verify pale luminous horizon in daytime presets (morning & noon, sRGB channels 0..255)
  for (const mood of ['morning', 'noon'] as const) {
    const p = SKY_LIGHTING_PRESETS[mood];
    const hr = (p.horizonColor >> 16) & 0xff;
    const hg = (p.horizonColor >> 8) & 0xff;
    const hb = p.horizonColor & 0xff;
    const zr = (p.zenithColor >> 16) & 0xff;
    const zb = p.zenithColor & 0xff;
    assert.ok(
      hr >= 225 && hg >= 240 && hb >= 248 && hb >= hr,
      `${mood}: horizon must be very pale blue (got rgb(${hr},${hg},${hb}))`,
    );
    assert.ok(
      zb > zr && zb >= 195 && zr >= 70,
      `${mood}: zenith must be soft natural blue without oversaturation (got r=${zr}, b=${zb})`,
    );
    assert.ok(p.maxGodRayStrength <= 0.18, `${mood}: sun glow must remain ultra-thin`);
  }

  // Verify single shadow-casting directional light in CampusEngine
  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/CampusEngine.ts'), 'utf8');
  const dirLightMatches = engineSrc.match(/new THREE\.DirectionalLight\(/g) ?? [];
  assert.equal(dirLightMatches.length, 1, 'CampusEngine must use exactly 1 DirectionalLight (zero colliding double shadows)');
});

test('PROMPT B: Gedung A ceramic/flagpole/beringin lock & Palang Ditsintek (yellow cabinet, closed red-white boom, 4 yellow bollards + sagging chains, collisions, pedestrian gaps, minimap/Dev Map) at 1.75x scale', () => {
  // 1) Confirm 1.75x scale is strictly preserved
  assert.equal(WORLD_SCALE, 1.75, 'WORLD_SCALE must remain 1.75');
  assert.equal(WORLD_BOUND, 101.5, 'WORLD_BOUND must remain 101.5');

  // 2) Build Palang Ditsintek 3D assembly and audit every physical sub-element
  const gate = createDitsintekBarrierGate(DITSINTEK_BARRIER_SPEC, false);
  gate.updateMatrixWorld(true);
  assert.equal(gate.name, 'palang_ditsintek');
  assert.equal(gate.userData.isPalangDitsintek, true);

  let housingMesh: THREE.Mesh | null = null;
  let boomBarMesh: THREE.Mesh | null = null;
  const bollardMeshes: THREE.Mesh[] = [];
  const chainMeshes: THREE.Mesh[] = [];

  gate.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (obj.userData?.isBarrierHousing) housingMesh = obj;
    if (obj.userData?.isBarrierArm && obj.userData?.isClosedHorizontal) boomBarMesh = obj;
    if (obj.userData?.isBollard) bollardMeshes.push(obj);
    if (obj.userData?.isSaggingChain) chainMeshes.push(obj);
  });

  assert.ok(housingMesh, 'Palang Ditsintek must contain yellow motor cabinet housing');
  assert.ok(boomBarMesh, 'Palang Ditsintek must contain closed horizontal boom arm');
  assert.equal(bollardMeshes.length, 4, 'Palang Ditsintek must contain 4 small yellow bollards');
  assert.equal(chainMeshes.length, 3, 'Palang Ditsintek must contain 3 sagging chains linking the 4 bollards');

  // Verify closed horizontal boom spans across Jalan Utama at human waist height
  const armBox = new THREE.Box3().setFromObject(boomBarMesh!);
  const armWidth = armBox.max.x - armBox.min.x;
  const armHeight = armBox.max.y - armBox.min.y;
  assert.ok(armWidth >= 4.5, `Closed horizontal boom arm must span >= 4.5m (got ${armWidth.toFixed(2)}m)`);
  assert.ok(armHeight <= 0.16, `Boom arm must be horizontal (not raised vertical), height=${armHeight.toFixed(2)}m`);
  assert.ok(
    armBox.min.y >= 0.85 && armBox.max.y <= 1.1,
    `Boom arm must sit at ~0.96m height, got [${armBox.min.y.toFixed(2)}, ${armBox.max.y.toFixed(2)}]`,
  );

  // Verify every chain truly sags downward (catenary curve dipping ~0.38m, NOT straight horizontal)
  for (const chain of chainMeshes) {
    const cBox = new THREE.Box3().setFromObject(chain);
    const sagDrop = cBox.max.y - cBox.min.y;
    assert.ok(
      sagDrop >= 0.3,
      `Chain ${chain.name} must visibly sag downward >= 0.30m (got ${sagDrop.toFixed(3)}m)`,
    );
    assert.ok(
      cBox.min.y <= DITSINTEK_BARRIER_SPEC.chainSagY + 0.05,
      `Chain ${chain.name} lowest point must reach ~${DITSINTEK_BARRIER_SPEC.chainSagY}m (got ${cBox.min.y.toFixed(3)}m)`,
    );
  }

  // 3) Collision tests: player CANNOT walk through closed boom arm or chained bollards
  const { circles, boxes } = buildWorldObstacles();
  const walkStraight = (startX: number, startZ: number, endZ: number) => {
    let x = startX;
    let z = startZ;
    const dir = Math.sign(endZ - startZ);
    for (let step = 0; step < 120; step++) {
      if ((dir < 0 && z <= endZ) || (dir > 0 && z >= endZ)) break;
      const next = resolvePlayerMovement(
        x,
        z,
        0,
        dir * 0.12,
        PLAYER_RADIUS,
        circles,
        boxes,
        WORLD_BOUND,
      );
      x = next.x;
      z = next.z;
    }
    return { x, z };
  };

  // Blocked by closed boom arm (X = -14.2)
  const hitArm = walkStraight(-14.2, 38.0, 30.0);
  assert.ok(
    hitArm.z >= DITSINTEK_BARRIER_SPEC.armCollision.maxZ,
    `Player must be blocked by closed boom arm, stopped at z=${hitArm.z.toFixed(2)}`,
  );

  // Blocked by chained bollards (X = -18.5)
  const hitChain = walkStraight(-18.5, 38.0, 30.0);
  assert.ok(
    hitChain.z >= DITSINTEK_BARRIER_SPEC.chainCollision.maxZ,
    `Player must be blocked by chained bollards, stopped at z=${hitChain.z.toFixed(2)}`,
  );

  // Unobstructed pass BOTH ways through West pedestrian gap (X = -21.52)
  const westX = DITSINTEK_BARRIER_SPEC.pedestrianGaps.west.centerX;
  const passWestNorth = walkStraight(westX, 39.0, 30.0);
  assert.ok(passWestNorth.z <= 30.2, `Player must pass cleanly north through West gap (reached z=${passWestNorth.z.toFixed(2)})`);
  const passWestSouth = walkStraight(westX, 30.0, 39.0);
  assert.ok(passWestSouth.z >= 38.8, `Player must pass cleanly south through West gap (reached z=${passWestSouth.z.toFixed(2)})`);

  // Unobstructed pass BOTH ways through East pedestrian gap (X = -10.26)
  const eastX = DITSINTEK_BARRIER_SPEC.pedestrianGaps.east.centerX;
  const passEastNorth = walkStraight(eastX, 39.0, 30.0);
  assert.ok(passEastNorth.z <= 30.2, `Player must pass cleanly north through East gap (reached z=${passEastNorth.z.toFixed(2)})`);
  const passEastSouth = walkStraight(eastX, 30.0, 39.0);
  assert.ok(passEastSouth.z >= 38.8, `Player must pass cleanly south through East gap (reached z=${passEastSouth.z.toFixed(2)})`);

  // 4) Waypoint routing along Jalan Utama guides cleanly through the pedestrian gap (never straight through closed boom)
  const routeRes = resolveRouteWaypoint(
    'prologue',
    [{ x: -15.75, z: -10.0, label: 'Gedung E' }],
    -15.75,
    42.0,
    0,
    WAYPOINT_ADVANCE_RADIUS,
    boxes,
    circles,
  );
  assert.ok(
    Math.abs(routeRes.target.x - westX) < 1.0 &&
      routeRes.target.z >= 35.0 &&
      routeRes.target.z <= 40.0,
    `Jalan Utama route from south must guide through Palang Ditsintek West pedestrian gap (got ${routeRes.target.x.toFixed(2)}, ${routeRes.target.z.toFixed(2)})`,
  );

  // 5) Dev Map & Minimap both include Palang Ditsintek with accurate label & coordinates
  const devData = buildCampusDevMapData();
  const devBarrier = devData.buildingsAndLandmarks.find((f) => f.id === 'palang_ditsintek');
  assert.ok(devBarrier, 'Dev Map must expose palang_ditsintek feature');
  assert.equal(devBarrier!.shortLabel, 'Palang Ditsintek');
  assert.equal(devBarrier!.minX, DITSINTEK_BARRIER_SPEC.chainCollision.minX);
  assert.equal(devBarrier!.maxX, DITSINTEK_BARRIER_SPEC.armCollision.maxX);

  const hudSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/HudOverlay.tsx'), 'utf8');
  assert.ok(hudSrc.includes('PALANG DITSINTEK'), 'Minimap in HudOverlay.tsx must render PALANG DITSINTEK label');
  assert.ok(hudSrc.includes('DITSINTEK_BARRIER_SPEC'), 'Minimap in HudOverlay.tsx must draw Palang Ditsintek from DITSINTEK_BARRIER_SPEC');
});

test('PROMPT C: Elongated Gedung Ditsintek, SINGLE Lab PSI complex + attached support wing behind Kolam Kura-Kura, heavy stone seating canopy, pedestrian paving access & 360-degree walkability at 1.75x scale', () => {
  const prevDocument = (globalThis as Record<string, unknown>).document;
  (globalThis as Record<string, unknown>).document = {
    createElement: () => ({
      width: 512,
      height: 128,
      getContext: () => ({
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        font: '',
        textAlign: 'center',
        textBaseline: 'middle',
        fillRect() {},
        strokeRect() {},
        beginPath() {},
        moveTo() {},
        lineTo() {},
        stroke() {},
        arc() {},
        fill() {},
        fillText() {},
        save() {},
        restore() {},
        measureText: (txt: string) => ({ width: txt.length * 16 }),
      }),
    }),
  };

  try {
    // (e) Confirm 1.75x scale strictly preserved
    assert.equal(WORLD_SCALE, 1.75, 'WORLD_SCALE must remain 1.75');
    assert.equal(WORLD_BOUND, 101.5, 'WORLD_BOUND must remain 101.5');

    // (a) Gedung Ditsintek is clearly elongated East-West rectangle (NOT near-square), readable signboard, exact collision, zero ghost collision behind it
    const ditW = GEDUNG_DITSINTEK.maxX - GEDUNG_DITSINTEK.minX;
    const ditD = GEDUNG_DITSINTEK.maxZ - GEDUNG_DITSINTEK.minZ;
    const ditRatio = ditW / ditD;
    assert.ok(
      ditRatio >= 1.8,
      `Gedung Ditsintek must be unmistakably elongated East-West (ratio >= 1.8, got ${ditW.toFixed(2)}m x ${ditD.toFixed(2)}m = ${ditRatio.toFixed(2)}:1)`,
    );
    assert.equal(GEDUNG_DITSINTEK.minX, S(-5.4), 'Ditsintek minX must stay aligned with Jalan Utama & Palang Ditsintek East gap');
    assert.ok(GEDUNG_DITSINTEK.maxX < S(4.0), 'Ditsintek maxX must leave Jalan Tengah Blok completely open');

    const { circles, boxes } = buildWorldObstacles();
    const ditCollider = boxes.find((b) => b.id === 'b_gedung_ditsintek');
    assert.ok(ditCollider, 'b_gedung_ditsintek collider must exist');
    assert.equal(ditCollider!.minX, GEDUNG_DITSINTEK.minX);
    assert.equal(ditCollider!.maxX, GEDUNG_DITSINTEK.maxX);
    assert.equal(ditCollider!.minZ, GEDUNG_DITSINTEK.minZ);
    assert.equal(ditCollider!.maxZ, GEDUNG_DITSINTEK.maxZ);

    // Zero ghost collisions in the newly opened space behind Ditsintek (Z = 22..25, along paving_belakang_ditsintek)
    assert.equal(
      hasClearPathToPoint(-9.0, 23.6, 6.5, 23.6, boxes, circles),
      true,
      'Pedestrian paving behind elongated Gedung Ditsintek (Jalan Utama <-> Jalan Tengah Blok) must be 100% unobstructed',
    );

    // Check elongated Gedung Ditsintek 3D signboards do not clip or extend beyond the narrow depth
    const ditGroup = createGedungCE(GEDUNG_DITSINTEK, 'west', false, 1);
    ditGroup.updateMatrixWorld(true);
    const ditSigns: THREE.Group[] = [];
    ditGroup.traverse((obj) => {
      if (obj instanceof THREE.Group && obj.userData?.isBuildingSign) {
        ditSigns.push(obj);
      }
    });
    assert.equal(ditSigns.length, 4, 'Gedung Ditsintek must expose 4 mounted architectural signboards');
    for (const s of ditSigns) {
      assert.equal(s.userData.signLabel, 'GEDUNG DITSINTEK');
      const sb = new THREE.Box3().setFromObject(s);
      if (s.userData.signFacing === '-x' || s.userData.signFacing === '+x') {
        assert.ok(
          sb.min.z >= GEDUNG_DITSINTEK.minZ && sb.max.z <= GEDUNG_DITSINTEK.maxZ,
          `Side signboard (${s.userData.signFacing}) must fit cleanly inside Ditsintek Z span [${GEDUNG_DITSINTEK.minZ}, ${GEDUNG_DITSINTEK.maxZ}]`,
        );
      }
    }

    // (b) STRICTLY ONE Lab PSI complex behind Kolam Kura-Kura & Gazebo + physically attached support building
    assert.ok(
      LAB_PSI_BUILDING.maxX < GAZEBO_SPEC.x - GAZEBO_SPEC.size / 2 - 2.0,
      'Lab PSI must sit cleanly behind (West of) Gazebo & Kolam Kura-Kura with walkable paving clearance',
    );
    assert.ok(
      LAB_PSI_BUILDING.maxZ < DIREKTORAT_SI_BUILDING.minZ - 2.0,
      'Lab PSI must sit cleanly north of Direktorat SI with walkable clearance',
    );
    assert.equal(
      LAB_PSI_ANNEX_BUILDING.maxZ,
      LAB_PSI_BUILDING.minZ,
      'Bangunan Pendukung Lab PSI must be physically attached flush to north wall of Lab PSI (annex.maxZ === lab.minZ)',
    );
    assert.equal(
      LAB_PSI_ANNEX_BUILDING.minX,
      LAB_PSI_BUILDING.minX,
      'Bangunan Pendukung Lab PSI must align flush with Lab PSI west wall as one continuous institutional complex',
    );
    assert.ok(
      LAB_PSI_ANNEX_BUILDING.maxX < USU_PRESS_BUILDING.minX - 2.0,
      'Bangunan Pendukung Lab PSI must leave >= 2.0m walkable gap to USU Press',
    );

    // Verify strictly ONE Lab PSI across Dev Map, CampusEngine, and Minimap (zero duplicates)
    const devData = buildCampusDevMapData();
    const devLabPsiMatches = devData.buildingsAndLandmarks.filter(
      (f) => f.id === 'lab_psi' || (f.name.toLowerCase().includes('lab psi') && !f.id.includes('annex') && !f.id.includes('bangku')),
    );
    assert.equal(devLabPsiMatches.length, 1, `Dev Map must contain STRICTLY ONE Lab PSI building (got ${devLabPsiMatches.length})`);
    const devAnnex = devData.buildingsAndLandmarks.find((f) => f.id === 'lab_psi_annex');
    assert.ok(devAnnex, 'Dev Map must expose attached Bangunan Pendukung Lab PSI');
    const devSeating = devData.buildingsAndLandmarks.find((f) => f.id === 'bangku_batu_psi');
    assert.ok(devSeating, 'Dev Map must expose Bangku Batu PSI');

    const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/CampusEngine.ts'), 'utf8');
    const labMountMatches = engineSrc.match(/createLabPsiComplex\(/g) ?? [];
    assert.equal(labMountMatches.length, 1, 'CampusEngine must mount createLabPsiComplex exactly ONCE (zero duplicate Lab PSI)');

    // Verify Lab PSI 3D complex signboard & zero clipping
    const labComplex = createLabPsiComplex(LAB_PSI_BUILDING, LAB_PSI_ANNEX_BUILDING, false, 1);
    labComplex.updateMatrixWorld(true);
    const labSigns: THREE.Group[] = [];
    labComplex.traverse((obj) => {
      if (obj instanceof THREE.Group && obj.userData?.isBuildingSign) {
        labSigns.push(obj);
      }
    });
    assert.ok(labSigns.length >= 2, 'Lab PSI must have readable mounted signboards facing East & South');
    assert.ok(
      labSigns.some((s) => s.userData.signFacing === '+x' && String(s.userData.signLabel).includes('LAB PSI')),
      'Lab PSI must have prominent LAB PSI signboard facing East (+X) toward Kolam Kura-Kura & paving path',
    );

    // (c) Heavy stone benches + stone tables under tent canopy & non-asphalt pedestrian paving block access ways
    const seatingGroup = createLabPsiSeatingPavilion(LAB_PSI_SEATING_SPEC, false);
    seatingGroup.updateMatrixWorld(true);
    let stoneTableCount = 0;
    let stoneBenchCount = 0;
    let tentRoofCount = 0;
    seatingGroup.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const mat = obj.material as THREE.MeshStandardMaterial;
      if (obj.userData?.isStoneTable) {
        stoneTableCount++;
        assert.ok(mat.roughness >= 0.85 && mat.metalness === 0, 'Stone table must use heavy matte stone material');
      }
      if (obj.userData?.isStoneBench) {
        stoneBenchCount++;
        assert.ok(mat.roughness >= 0.85 && mat.metalness === 0, 'Stone bench must use heavy matte stone material');
      }
      if (obj.userData?.isTentCanopy) {
        tentRoofCount++;
        assert.equal(obj.userData.isCameraRoof, true, 'Tent canopy must be tagged isCameraRoof');
      }
    });
    assert.ok(stoneTableCount >= 2, 'Bangku Batu PSI must build heavy stone tables');
    assert.ok(stoneBenchCount >= 4, 'Bangku Batu PSI must build heavy stone benches');
    assert.ok(tentRoofCount >= 1, 'Bangku Batu PSI must have a peaked tent canopy roof');

    const pavingTex = createPedestrianBlockTexture(1, 2, 2);
    assert.equal(pavingTex.wrapS, THREE.RepeatWrapping);
    assert.equal(pavingTex.wrapT, THREE.RepeatWrapping);
    assert.equal(PEDESTRIAN_ACCESS_WAYS.length, 4, 'Must define all 4 connected pedestrian paving block access segments');
    for (const way of PEDESTRIAN_ACCESS_WAYS) {
      assert.ok(
        devData.plazasAndLots.some((p) => p.id === way.id),
        `Dev Map must include pedestrian paving access way ${way.id}`,
      );
    }

    // (d) 360-degree walkability around Kolam Kura-Kura, Lab PSI complex, and Bangku Batu PSI + solid collisions
    const assertWalkableChain = (label: string, pts: Array<[number, number]>) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, z1] = pts[i];
        const [x2, z2] = pts[i + 1];
        assert.equal(
          hasClearPathToPoint(x1, z1, x2, z2, boxes, circles),
          true,
          `${label}: segment ${i + 1} (${x1},${z1}) -> (${x2},${z2}) must be 100% walkable without getting stuck`,
        );
      }
    };

    // Full 360-degree loop around Lab PSI + Bangunan Pendukung Lab PSI
    assertWalkableChain('360° Lab PSI complex loop', [
      [-52.3, 3.5],    // SE corner (on paving_depan_lab_psi / paving_hub)
      [-52.3, -20.0],  // East front of Lab PSI (on paving_depan_lab_psi)
      [-56.5, -20.0],  // NE corner beside annex
      [-56.5, -35.5],  // East corridor between annex & USU Press
      [-66.5, -35.5],  // NW corner behind annex
      [-66.5, 3.5],    // SW corner behind Lab PSI (trees tr9/tr10 cleared to X=-72)
      [-52.3, 3.5],    // Close loop south of Lab PSI
    ]);

    // Full 360-degree loop around Kolam Kura-Kura + Gazebo + Bangku Batu PSI
    assertWalkableChain('360° Kolam Kura-Kura & Bangku Batu loop', [
      [-25.0, 3.5],    // Jalan Utama junction south of pond
      [-52.3, 3.5],    // Along paving_hub_kolam_ditsintek south of Bangku Batu PSI
      [-52.3, -20.0],  // Along paving_depan_lab_psi west of Bangku Batu & Gazebo
      [-25.0, -20.0],  // Along paving_lingkar_kolam_utara north of Gazebo & Kolam
      [-25.0, 3.5],    // Back south along east edge of Kolam Kura-Kura
    ]);

    // Direct walk around Bangku Batu PSI (including central aisle between the 2 stone table/bench sets!)
    assertWalkableChain('Bangku Batu PSI perimeter & central aisle', [
      [-51.2, -1.3],   // West of seating (on paving_depan_lab_psi)
      [-51.2, -5.8],   // NW corner
      [-45.5, -5.8],   // North of central aisle
      [-45.5, 3.2],    // Straight south THROUGH central aisle between stone set 1 & set 2!
      [-40.2, 3.2],    // SE corner
      [-40.2, -5.8],   // East side
    ]);

    // Solid collision check: player CANNOT walk into Lab PSI, Annex, or heavy stone sets
    const hitLabPsi = resolvePlayerMovement(-54.4, -8.8, -2.5, 0, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    assert.ok(hitLabPsi.x >= LAB_PSI_BUILDING.maxX + PLAYER_RADIUS - 0.05, 'Lab PSI east wall must solidly block player');
    const hitAnnex = resolvePlayerMovement(-57.2, -26.0, -2.5, 0, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    assert.ok(hitAnnex.x >= LAB_PSI_ANNEX_BUILDING.maxX + PLAYER_RADIUS - 0.05, 'Bangunan Pendukung Lab PSI must solidly block player');
    const set1 = LAB_PSI_SEATING_SPEC.sets[0];
    const hitStoneTable = resolvePlayerMovement(set1.x, set1.z - 2.0, 0, 2.0, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    assert.ok(
      hitStoneTable.z <= set1.z - set1.benchSpanZ / 2 - PLAYER_RADIUS + 0.06,
      'Heavy stone bench/table set must solidly block player',
    );

    // Minimap labels & zone labels check
    assert.equal(getZoneLabelAt(-52.3, -8.8), 'Lab PSI — Pusat Sistem Informasi');
    assert.equal(getZoneLabelAt(LAB_PSI_SEATING_SPEC.centerX, LAB_PSI_SEATING_SPEC.centerZ), 'Bangku Batu PSI');
    const hudSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/HudOverlay.tsx'), 'utf8');
    assert.ok(hudSrc.includes('LAB PSI'), 'Minimap must render LAB PSI label');
    assert.ok(hudSrc.includes('BANGKU BATU'), 'Minimap must render BANGKU BATU label');
    assert.ok(hudSrc.includes('PEDESTRIAN_ACCESS_WAYS'), 'Minimap must render pedestrian paving access ways');
  } finally {
    (globalThis as Record<string, unknown>).document = prevDocument;
  }
});

test('Camera stability regression: Kantin Ten umbrellas/tables, canopies, parking, hedges & walls NEVER flip 180° in front of Raka or 90° straight overhead', () => {
  const volumes = buildAllCameraSolidVolumes();
  const { circles, boxes } = buildWorldObstacles();
  const dt = 1 / 60;

  // 1) Canteen table umbrella mesh is marked isCameraRoof so it fades cleanly instead of slamming camera
  const prevDocument = (globalThis as Record<string, unknown>).document;
  (globalThis as Record<string, unknown>).document = {
    createElement: () => ({
      width: 640,
      height: 220,
      getContext: () => ({
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        font: '',
        textAlign: 'center',
        textBaseline: 'middle',
        fillRect() {},
        strokeRect() {},
        fillText() {},
        measureText: (txt: string) => ({ width: txt.length * 10 }),
      }),
    }),
  };
  try {
    const meja4Group = createCanteenTable(0x23272b, false, 'MEJA 4');
    let umbrellaRoofCount = 0;
    meja4Group.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.userData?.isCameraRoof) {
        umbrellaRoofCount++;
      }
    });
    assert.ok(umbrellaRoofCount >= 1, 'Canteen table umbrella must be tagged isCameraRoof');
  } finally {
    (globalThis as Record<string, unknown>).document = prevDocument;
  }

  // 2) Walking around Kantin Ten Meja 4 & Meja Sebelah at BOTH desktop and mobile camera distances
  //    must stay rock-steady: 0° yaw flip, zero overhead snap, zero penetration, smooth < 1.5m/frame motion
  const openFurnitureZones: Array<{ name: string; cx: number; cz: number; r: number; dist: number; pitch?: number }> = [
    { name: 'Kantin Meja 4 (mobile)', cx: S(12.5), cz: S(-45.5), r: 2.0, dist: CAMERA_MOBILE_DISTANCE },
    { name: 'Kantin Meja 4 (desktop)', cx: S(12.5), cz: S(-45.5), r: 2.0, dist: CAMERA_DEFAULT_DISTANCE },
    { name: 'Kantin Meja Sebelah (mobile)', cx: S(18.2), cz: S(-45.5), r: 2.0, dist: CAMERA_MOBILE_DISTANCE },
    { name: 'Kantin Meja 3 (mobile)', cx: S(12.5), cz: S(-49.5), r: 2.0, dist: CAMERA_MOBILE_DISTANCE },
    { name: 'Pendopo Center', cx: PENDOPO_SPEC.x, cz: PENDOPO_SPEC.z, r: 3.2, dist: 8.2, pitch: 0.34 },
    { name: 'Wifi Corner', cx: WIFI_CORNER_SPEC.x, cz: WIFI_CORNER_SPEC.z, r: 2.0, dist: CAMERA_DEFAULT_DISTANCE },
    { name: 'Oktagon', cx: OCTAGON_SPEC.x, cz: OCTAGON_SPEC.z, r: 2.6, dist: CAMERA_DEFAULT_DISTANCE },
    { name: 'Motor Parking Aisle', cx: MOTORCYCLE_ROWS[0].maxX + 1.0, cz: (MOTORCYCLE_ROWS[0].minZ + MOTORCYCLE_ROWS[0].maxZ) / 2, r: 1.5, dist: CAMERA_DEFAULT_DISTANCE },
    { name: 'Front Hedge Squeeze', cx: S(2.5), cz: S(44.35), r: 1.5, dist: CAMERA_DEFAULT_DISTANCE },
  ];

  for (const z of openFurnitureZones) {
    const basePitch = z.pitch ?? 0.42;
    const steps = Math.max(48, Math.ceil((2 * Math.PI * z.r) / 0.19));
    for (const yaw of [0, Math.PI * 0.5, Math.PI * 0.78, Math.PI, -Math.PI * 0.5]) {
      let arm = { distance: z.dist, pitch: basePitch, yawOffset: 0 };
      let prev: { x: number; y: number; z: number } | null = null;
      for (let i = 0; i < steps; i++) {
        const ang = (i / steps) * Math.PI * 2;
        const valid = resolvePlayerMovement(
          z.cx + Math.cos(ang) * z.r,
          z.cz + Math.sin(ang) * z.r,
          0,
          0,
          PLAYER_RADIUS,
          circles,
          boxes,
          WORLD_BOUND,
        );
        const head = { x: valid.x, y: 1.48, z: valid.z };
        const tgt = resolveThirdPersonCamera(head, yaw, basePitch, z.dist, volumes, WORLD_BOUND, CAMERA_SPHERE_RADIUS, arm.yawOffset);
        const st = stepOrbitalCamera(arm, tgt, head, yaw, volumes, WORLD_BOUND, dt, CAMERA_SPHERE_RADIUS);
        arm = { distance: st.distance, pitch: st.pitch, yawOffset: st.yawOffset };

        assert.equal(
          findPenetratedCameraVolume(st.x, st.y, st.z, volumes, 0.36),
          null,
          `[${z.name}] Camera penetrated solid volume`,
        );
        const yawDeg = Math.abs((st.yawOffset * 180) / Math.PI);
        assert.ok(
          yawDeg <= 20,
          `[${z.name}] Camera unexpectedly flipped yaw by ${yawDeg.toFixed(1)}° (yaw=${yaw.toFixed(2)})`,
        );
        const geomPitchDeg = (Math.atan2(st.y - head.y, Math.hypot(st.x - head.x, st.z - head.z)) * 180) / Math.PI;
        assert.ok(
          geomPitchDeg <= 46,
          `[${z.name}] Camera flipped overhead to ${geomPitchDeg.toFixed(1)}°`,
        );
        if (prev) {
          const jump = Math.hypot(st.x - prev.x, st.y - prev.y, st.z - prev.z);
          assert.ok(
            jump < 2.8,
            `[${z.name}] Camera jumped ${jump.toFixed(2)}m in 1 frame`,
          );
        }
        prev = { x: st.x, y: st.y, z: st.z };
      }
    }
  }

  // 3) Even when pressed flush against tall solid walls (Kantin Counter, Gedung A/B/C, Musholla),
  //    camera NEVER flips 180° in front of Raka's face or 90° straight top-down overhead
  const wallPoints: Array<[string, number, number]> = [
    ['Kantin Counter Front', CANTEEN_STALL.x, CANTEEN_STALL.z + CANTEEN_STALL.depth / 2 + 0.55],
    ['Gedung A Front Wall', (GEDUNG_A.minX + GEDUNG_A.maxX) / 2, GEDUNG_A.maxZ + 0.92],
    ['Gedung B East Wall', GEDUNG_B.maxX + 0.92, (GEDUNG_B.minZ + GEDUNG_B.maxZ) / 2],
    ['Gedung C West Wall', GEDUNG_C.minX - 0.55, (GEDUNG_C.minZ + GEDUNG_C.maxZ) / 2],
    ['Musholla East Wall', MUSALA_BUILDING.maxX + 0.85, (MUSALA_BUILDING.minZ + MUSALA_BUILDING.maxZ) / 2],
  ];
  for (const [label, wx, wz] of wallPoints) {
    const valid = resolvePlayerMovement(wx, wz, 0, 0, PLAYER_RADIUS, circles, boxes, WORLD_BOUND);
    const head = { x: valid.x, y: 1.48, z: valid.z };
    for (let k = 0; k < 16; k++) {
      const yaw = (k * Math.PI) / 8;
      const res = resolveThirdPersonCamera(head, yaw, 0.42, CAMERA_DEFAULT_DISTANCE, volumes, WORLD_BOUND, CAMERA_SPHERE_RADIUS);
      const horiz = Math.hypot(res.x - head.x, res.z - head.z);
      const geomPitchDeg = (Math.atan2(res.y - head.y, Math.max(0.01, horiz)) * 180) / Math.PI;
      assert.ok(
        geomPitchDeg <= 48,
        `[${label}] Camera flipped steep overhead (${geomPitchDeg.toFixed(1)}°) at yaw=${yaw.toFixed(2)}`,
      );
      if (horiz > 0.25) {
        let yawOff = Math.atan2(-(res.x - head.x), -(res.z - head.z)) - yaw;
        while (yawOff > Math.PI) yawOff -= Math.PI * 2;
        while (yawOff < -Math.PI) yawOff += Math.PI * 2;
        const yawOffDeg = Math.abs((yawOff * 180) / Math.PI);
        assert.ok(
          yawOffDeg < 130,
          `[${label}] Camera flipped 180° in front of Raka (${yawOffDeg.toFixed(1)}°) at yaw=${yaw.toFixed(2)}`,
        );
      }
      assert.equal(
        findPenetratedCameraVolume(res.x, res.y, res.z, volumes, 0.36),
        null,
        `[${label}] Camera penetrated solid volume`,
      );
    }
  }

  // 4) CampusEngine tracks active pointerId & handles pointercancel so multi-touch (joystick + camera drag) never conflicts
  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/game/CampusEngine.ts'), 'utf8');
  assert.ok(engineSrc.includes('cameraPointerId'), 'CampusEngine must track cameraPointerId for multi-touch safety');
  assert.ok(engineSrc.includes('pointercancel'), 'CampusEngine must listen to pointercancel to release camera drag');
});







