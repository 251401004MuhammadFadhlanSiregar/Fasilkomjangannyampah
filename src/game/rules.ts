import type {
  BoxObstacle,
  ChapterChoiceRecord,
  CharacterId,
  CircleObstacle,
  DropTargetSpec,
  GeneralBinSpec,
  GradeInfo,
  ReflectionAnswers,
  ReturnItemState,
  SpotChecklistRow,
  SpotProgressInfo,
  SpotSpec,
  SurveyAnswer,
  TidyTaskState,
  TrashItemSpec,
  TrashItemState,
  WipeTaskState,
} from './types';
import {
  CLASSROOM_BOUNDS,
  GEDUNG_A_CERAMIC_PLAZA,
  GEDUNG_DITSINTEK,
  GEDUNG_D_CLASS_GOAL,
  LAB_PSI_ANNEX_BUILDING,
  LAB_PSI_BUILDING,
  LAB_PSI_SEATING_SPEC,
  PEDESTRIAN_ACCESS_WAYS,
  S,
} from './worldData';

export const MAX_CARRY = 3;
export const INITIAL_RESPONSIBILITY = 30;
export const INITIAL_CLEANLINESS = 30;
export const MISSION_2_DURATION_SEC = 180;
export const PLAYER_RADIUS = 0.48;
// Comfortable walking & sprinting speeds tuned for the 1.75x scaled 203m x 203m campus
export const PLAYER_WALK_SPEED = 8.2;
export const PLAYER_SPRINT_SPEED = 11.5;
export const WAYPOINT_ADVANCE_RADIUS = 5.2;
export const BIN_INTERACT_RADIUS = 2.75;
export const TRASH_PICKUP_RADIUS = 2.25;
export const TIDY_INTERACT_RADIUS = 2.2;
export const RETURN_INTERACT_RADIUS = 2.25;
export const DROP_TARGET_RADIUS = 2.75;
export const WIPE_HOLD_DURATION_SEC = 1.9;
export const DEFAULT_MUSIC_VOLUME = 0.65;
export const DEFAULT_SFX_VOLUME = 0.8;

// Exact raw action point values displayed to player
export const POINTS_PICKUP = 2;
export const POINTS_THROW_BIN = 5;
export const POINTS_WIPE = 10;
export const POINTS_TIDY = 5;
export const POINTS_RETURN_TRAY = 10;
export const POINTS_RETURN_LOST = 15;
export const POINTS_SPOT_STREAK_BONUS = 10;

// Maximum possible raw action points across all 3 chapters:
// 26 trash * (2+5) + 3 double Ch2 * (2+5) = 203
// 3 wipes * 10 = 30
// 8 tidies * 5 = 40
// 1 tray * 10 + 3 lost items * 15 = 55
// 6 Beres Sekaligus bonuses * 10 = 60
// Total = 388
export const MAX_ACTION_POINTS = 388;

export function clampVolume(value: number, fallback = 0.5): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(1, value));
}

export function computeEffectiveVolume(volume: number, muted: boolean): number {
  if (muted) return 0;
  return clampVolume(volume, 0);
}

export function volumeToPercent(volume: number): number {
  return Math.round(clampVolume(volume, 0) * 100);
}

export function percentToVolume(percent: number): number {
  return clampVolume(percent / 100, 0);
}

export const REAL_WORLD_CHALLENGE_TEXT =
  'Tantangan Nyata: Setelah memakai meja Kantin Ten, bangku taman pendopo, atau ruang kelas Gedung D hari ini, bereskan sampai tuntas — buang sampah, rapikan kursi, balikin nampan, dan cek apakah ada barang tertinggal sebelum pergi.';

export const CHARACTER_STYLES: Record<
  CharacterId,
  { name: string; labelBg: string; labelText: string }
> = {
  raka: { name: 'Raka', labelBg: '#2F5D3A', labelText: '#FFFDF5' },
  raka_inner: { name: 'Raka (batin)', labelBg: '#4A5D4E', labelText: '#FFFDF5' },
  bima: { name: 'Bima', labelBg: '#B4552D', labelText: '#FFFDF5' },
  bu_tini: { name: 'Bu Tini', labelBg: '#8C5327', labelText: '#FFFDF5' },
  nadia: { name: 'Nadia', labelBg: '#2B6270', labelText: '#FFFDF5' },
  pak_darman: { name: 'Pak Darman', labelBg: '#4B5E6B', labelText: '#FFFDF5' },
  oren: { name: 'Oren', labelBg: '#C4681E', labelText: '#FFFDF5' },
  mahasiswa_1: { name: 'Mahasiswa', labelBg: '#5C5B55', labelText: '#FFFDF5' },
  mahasiswa_2: { name: 'Mahasiswi', labelBg: '#6B5A4E', labelText: '#FFFDF5' },
  narator: { name: 'Catatan', labelBg: '#1E2420', labelText: '#F7F3E9' },
};

export const CHAPTER_SPAWNS = {
  prologue: { x: S(-9.0), z: S(49.5), yaw: Math.PI },
  chapter1: { x: S(9.6), z: S(-43.0), yaw: Math.PI * 0.78 },
  chapter2: { x: S(25.0), z: S(37.5), yaw: Math.PI * 0.5 },
  chapter3: { x: S(11.4), z: -9.8, yaw: Math.PI * 0.5 },
  epilogue: { x: S(-9.0), z: S(42.5), yaw: 0 },
} as const;

export const CHAPTER_ETHICS_NOTES: Record<
  number,
  { title: string; note: string; marginNote: string }
> = {
  0: {
    title: 'Catatan Bab 1 — Meja 4 Kantin Ten',
    note: 'Membereskan tempat makan bukan cuma soal membuang bungkusnya, tapi memastikan nampan kembali ke rak, tumpahan dilap, kursi rapi, dan barang tertinggal kembali ke pemiliknya. Begitu satu spot tuntas, orang berikutnya bisa langsung duduk dengan nyaman.',
    marginNote: 'meja 4 akhirnya lega...',
  },
  1: {
    title: 'Catatan Bab 2 — Bangku Taman Pendopo Jam Siang',
    note: 'Merapikan satu bangku taman pendopo sampai selesai — buang sampah, lap dudukannya, tegakkan pot, dan jaga buku yang tertinggal — cuma butuh satu menit. Kalau kita tinggalkan tempat seperti kita ingin menemukannya, area diskusi kampus selalu siap dipakai.',
    marginNote: 'cuma butuh 1 menit!',
  },
  2: {
    title: 'Catatan Bab 3 — Ruang Kelas Gedung D Kosong',
    note: 'Merapikan meja, menghapus papan tulis, dan mengantar charger yang tertinggal ke kotak barang saat ruangan kosong adalah bentuk kepedulian paling jujur. Tidak ada yang melihat selain Oren, tapi kelas sore langsung siap dipakai.',
    marginNote: 'cuma Oren yang lihat.',
  },
};

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function isDoublePointTrash(item: TrashItemSpec): boolean {
  return item.missionIndex === 1 && Boolean(item.isOthersTrash);
}

export function calculatePickupPoints(item: TrashItemSpec): number {
  return isDoublePointTrash(item) ? POINTS_PICKUP * 2 : POINTS_PICKUP;
}

export function calculateGeneralBinPoints(items: readonly TrashItemSpec[]): number {
  return items.reduce(
    (sum, item) =>
      sum + (isDoublePointTrash(item) ? POINTS_THROW_BIN * 2 : POINTS_THROW_BIN),
    0,
  );
}

export function calculateReturnPoints(item: { isTray?: boolean }): number {
  return item.isTray ? POINTS_RETURN_TRAY : POINTS_RETURN_LOST;
}

// Rebalanced Responsibility Score (0..100):
// - Base 30
// - Action points scaled to 0..40 (388 raw points = +40)
// - Moral choice deltas summed directly:
//     Best (A+A+A): +10 + 10 + 10 = +30 -> 30 + 40 + 30 = 100
//     Worst (C+C+C): -12 - 12 - 16 = -40 -> 30 + 40 - 40 = 30 (< 50 even with all spots!)
export function calculateResponsibilityScore(params: {
  actionPointsEarned: number;
  choiceScoreDeltaSum: number;
}): number {
  const actionRatio = Math.max(
    0,
    Math.min(1, params.actionPointsEarned / MAX_ACTION_POINTS),
  );
  const scaledActions = actionRatio * 40;
  return clampScore(
    INITIAL_RESPONSIBILITY + scaledActions + params.choiceScoreDeltaSum,
  );
}

// Rebalanced Campus Cleanliness (30..100):
// Weights across all 3 chapters sum to 70:
// - All 26 trash disposed: 32 pts (so trash-only maxes at 30 + 32 = 62% <= 70%)
// - All 3 wipes done: 7 pts
// - All 8 tidies done: 8 pts
// - All 4 returns done: 8 pts
// - All 6 Spots completed: 15 pts (biggest weight per completed Spot!)
export function calculateCleanliness(params: {
  disposedTrash: number;
  totalTrash: number;
  completedWipes: number;
  totalWipes: number;
  completedTidies: number;
  totalTidies: number;
  completedReturns: number;
  totalReturns: number;
  completedSpots: number;
  totalSpots: number;
  cleanlinessPenalty?: number;
}): number {
  const trashGain =
    params.totalTrash > 0
      ? (Math.min(params.disposedTrash, params.totalTrash) / params.totalTrash) * 32
      : 0;
  const wipeGain =
    params.totalWipes > 0
      ? (Math.min(params.completedWipes, params.totalWipes) / params.totalWipes) * 7
      : 0;
  const tidyGain =
    params.totalTidies > 0
      ? (Math.min(params.completedTidies, params.totalTidies) / params.totalTidies) * 8
      : 0;
  const returnGain =
    params.totalReturns > 0
      ? (Math.min(params.completedReturns, params.totalReturns) / params.totalReturns) * 8
      : 0;
  const spotGain =
    params.totalSpots > 0
      ? (Math.min(params.completedSpots, params.totalSpots) / params.totalSpots) * 15
      : 0;

  const raw =
    INITIAL_CLEANLINESS +
    trashGain +
    wipeGain +
    tidyGain +
    returnGain +
    spotGain -
    (params.cleanlinessPenalty ?? 0);

  return clampScore(raw);
}

export function computeSpotProgress(params: {
  spot: SpotSpec;
  trashItems: readonly TrashItemState[];
  wipeTasks: readonly WipeTaskState[];
  tidyTasks: readonly TidyTaskState[];
  returnItems: readonly ReturnItemState[];
  streakBonusSpotIds: ReadonlySet<string>;
}): SpotProgressInfo {
  const { spot } = params;
  const rows: SpotChecklistRow[] = [];
  let doneActions = 0;
  let totalActions = 0;

  // 1. Trash row
  const spotTrash = params.trashItems.filter((t) => t.spotId === spot.id);
  if (spotTrash.length > 0) {
    const disposed = spotTrash.filter((t) => t.status === 'disposed').length;
    rows.push({
      key: `${spot.id}_trash`,
      label: 'Angkat sampah',
      doneCount: disposed,
      totalCount: spotTrash.length,
      completed: disposed === spotTrash.length,
    });
    doneActions += disposed;
    totalActions += spotTrash.length;
  }

  // 2. Wipe rows
  const spotWipes = params.wipeTasks.filter((w) => w.spotId === spot.id);
  for (const w of spotWipes) {
    const done = w.done ? 1 : 0;
    rows.push({
      key: w.id,
      label: w.checklistLabel,
      doneCount: done,
      totalCount: 1,
      completed: w.done,
    });
    doneActions += done;
    totalActions += 1;
  }

  // 3. Tidy rows (grouped by checklistGroup so e.g. 2 chairs -> "Rapikan kursi (0/2)")
  const spotTidies = params.tidyTasks.filter((t) => t.spotId === spot.id);
  const tidyGroups = new Map<string, { done: number; total: number }>();
  for (const t of spotTidies) {
    const cur = tidyGroups.get(t.checklistGroup) ?? { done: 0, total: 0 };
    cur.total += 1;
    if (t.done) cur.done += 1;
    tidyGroups.set(t.checklistGroup, cur);
  }
  tidyGroups.forEach((counts, groupLabel) => {
    rows.push({
      key: `${spot.id}_tidy_${groupLabel}`,
      label: groupLabel,
      doneCount: counts.done,
      totalCount: counts.total,
      completed: counts.done === counts.total,
    });
    doneActions += counts.done;
    totalActions += counts.total;
  });

  // 4. Return rows
  const spotReturns = params.returnItems.filter((r) => r.spotId === spot.id);
  for (const r of spotReturns) {
    const done = r.status === 'returned' ? 1 : 0;
    rows.push({
      key: r.id,
      label: r.checklistLabel,
      doneCount: done,
      totalCount: 1,
      completed: r.status === 'returned',
    });
    doneActions += done;
    totalActions += 1;
  }

  const remainingActions = Math.max(0, totalActions - doneActions);
  const completed = totalActions > 0 && remainingActions === 0;

  return {
    spotId: spot.id,
    spotName: spot.name,
    missionIndex: spot.missionIndex,
    rows,
    doneActions,
    totalActions,
    remainingActions,
    completed,
    earnedStreakBonus: params.streakBonusSpotIds.has(spot.id),
  };
}

// Track "Beres Sekaligus": if another Spot in the same chapter was started (>0 actions, not completed)
// and player works on a different Spot, the abandoned Spot is marked interrupted and loses its streak bonus.
export function updateInterruptedSpotsOnAction(params: {
  actedSpotId: string;
  chapterSpotsProgress: readonly SpotProgressInfo[];
  interruptedSpotIds: ReadonlySet<string>;
}): Set<string> {
  const next = new Set(params.interruptedSpotIds);
  for (const sp of params.chapterSpotsProgress) {
    if (
      sp.spotId !== params.actedSpotId &&
      sp.doneActions > 0 &&
      !sp.completed
    ) {
      next.add(sp.spotId);
    }
  }
  return next;
}

export function findNearestSpot(
  playerX: number,
  playerZ: number,
  spots: readonly SpotSpec[],
  missionIndex: number,
): SpotSpec | null {
  let best: SpotSpec | null = null;
  let bestDistSq = Infinity;
  for (const sp of spots) {
    if (sp.missionIndex !== missionIndex) continue;
    const dx = sp.x - playerX;
    const dz = sp.z - playerZ;
    const distSq = dx * dx + dz * dz;
    if (distSq <= sp.radius * sp.radius && distSq < bestDistSq) {
      bestDistSq = distSq;
      best = sp;
    }
  }
  return best;
}

export function findNearestGeneralBin(
  playerX: number,
  playerZ: number,
  bins: readonly GeneralBinSpec[],
  maxRange = BIN_INTERACT_RADIUS,
): {
  nearestInRange: GeneralBinSpec | null;
  nearestAny: GeneralBinSpec | null;
  distance: number;
} {
  let nearestAny: GeneralBinSpec | null = null;
  let minDistSq = Infinity;

  for (let i = 0; i < bins.length; i++) {
    const bin = bins[i];
    const dx = bin.x - playerX;
    const dz = bin.z - playerZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDistSq) {
      minDistSq = distSq;
      nearestAny = bin;
    }
  }

  const distance = Number.isFinite(minDistSq) ? Math.sqrt(minDistSq) : Infinity;
  const nearestInRange =
    nearestAny !== null && distance <= maxRange ? nearestAny : null;

  return { nearestInRange, nearestAny, distance };
}

export function findNearestTrash(
  playerX: number,
  playerZ: number,
  items: Iterable<TrashItemState>,
  missionIndex: number,
  maxRange = TRASH_PICKUP_RADIUS,
): {
  nearestInRange: TrashItemState | null;
  nearestAny: TrashItemState | null;
  distance: number;
} {
  let nearestAny: TrashItemState | null = null;
  let minDistSq = Infinity;

  for (const item of items) {
    if (item.status !== 'world' || item.missionIndex !== missionIndex) {
      continue;
    }
    const dx = item.x - playerX;
    const dz = item.z - playerZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDistSq) {
      minDistSq = distSq;
      nearestAny = item;
    }
  }

  const distance = Number.isFinite(minDistSq) ? Math.sqrt(minDistSq) : Infinity;
  const nearestInRange =
    nearestAny !== null && distance <= maxRange ? nearestAny : null;

  return { nearestInRange, nearestAny, distance };
}

export function findNearestWipeTask(
  playerX: number,
  playerZ: number,
  tasks: Iterable<WipeTaskState>,
  missionIndex: number,
): WipeTaskState | null {
  let best: WipeTaskState | null = null;
  let minDistSq = Infinity;
  for (const task of tasks) {
    if (task.done || task.missionIndex !== missionIndex) continue;
    const dx = task.interactX - playerX;
    const dz = task.interactZ - playerZ;
    const distSq = dx * dx + dz * dz;
    if (distSq <= task.interactRadius * task.interactRadius && distSq < minDistSq) {
      minDistSq = distSq;
      best = task;
    }
  }
  return best;
}

export function findNearestTidyTask(
  playerX: number,
  playerZ: number,
  tasks: Iterable<TidyTaskState>,
  missionIndex: number,
  maxRange = TIDY_INTERACT_RADIUS,
): TidyTaskState | null {
  let best: TidyTaskState | null = null;
  let minDistSq = Infinity;
  for (const task of tasks) {
    if (task.done || task.missionIndex !== missionIndex) continue;
    const dx = task.x - playerX;
    const dz = task.z - playerZ;
    const distSq = dx * dx + dz * dz;
    if (distSq <= maxRange * maxRange && distSq < minDistSq) {
      minDistSq = distSq;
      best = task;
    }
  }
  return best;
}

export function findNearestReturnItem(
  playerX: number,
  playerZ: number,
  items: Iterable<ReturnItemState>,
  missionIndex: number,
  maxRange = RETURN_INTERACT_RADIUS,
): ReturnItemState | null {
  let best: ReturnItemState | null = null;
  let minDistSq = Infinity;
  for (const item of items) {
    if (item.status !== 'world' || item.missionIndex !== missionIndex) continue;
    const dx = item.x - playerX;
    const dz = item.z - playerZ;
    const distSq = dx * dx + dz * dz;
    if (distSq <= maxRange * maxRange && distSq < minDistSq) {
      minDistSq = distSq;
      best = item;
    }
  }
  return best;
}

export function findNearestDropTarget(
  playerX: number,
  playerZ: number,
  carriedReturn: ReturnItemState | null,
  targets: readonly DropTargetSpec[],
  maxRange = DROP_TARGET_RADIUS,
): DropTargetSpec | null {
  if (!carriedReturn) return null;
  let best: DropTargetSpec | null = null;
  let minDistSq = Infinity;
  for (const target of targets) {
    if (!carriedReturn.acceptedTargetIds.includes(target.id)) continue;
    const dx = target.x - playerX;
    const dz = target.z - playerZ;
    const distSq = dx * dx + dz * dz;
    if (distSq <= maxRange * maxRange && distSq < minDistSq) {
      minDistSq = distSq;
      best = target;
    }
  }
  return best;
}

export function computeGrade(responsibilityScore: number): GradeInfo {
  const s = clampScore(responsibilityScore);
  if (s >= 90) {
    return {
      grade: 'S',
      title: 'Penjaga Kampus',
      description:
        'Dari Meja 4 Kantin Ten sampai ruang kelas Gedung D sore, kamu konsisten membereskan setiap spot sampai tuntas — bahkan waktu nggak ada yang lihat.',
    };
  }
  if (s >= 80) {
    return {
      grade: 'A',
      title: 'Penjaga Kampus',
      description:
        'Mantap! Kebiasaan kecilmu merapikan meja, mengelap noda, dan menjaga barang tertinggal bikin kampus nyaman buat mahasiswa berikutnya.',
    };
  }
  if (s >= 65) {
    return {
      grade: 'B',
      title: 'Sudah di Jalur yang Benar',
      description:
        'Sudah mulai peka dan peduli pada ruang bersama. Tinggal jaga konsistensi membereskan satu spot sampai selesai meski sedang buru-buru.',
    };
  }
  if (s >= 50) {
    return {
      grade: 'C',
      title: 'Masih Bisa Lebih Peka',
      description:
        'Ada momen kamu peduli, ada juga momen yang terlewat. Padahal satu menit membereskan spot dampaknya terasa seharian.',
    };
  }
  return {
    grade: 'D',
    title: 'Masih Bisa Lebih Peka',
    description:
      'Hari Senin ini jadi pengingat kecil: perubahan di kampus selalu mulai dari bagaimana kita meninggalkan tempat yang baru kita pakai.',
  };
}

export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function depenetrateOnce(
  nx: number,
  nz: number,
  radius: number,
  circles: CircleObstacle[],
  boxes: BoxObstacle[],
  worldBound: number,
): { x: number; z: number } {
  let px = nx;
  let pz = nz;
  const limit = worldBound - radius;

  for (let pass = 0; pass < 6; pass++) {
    let moved = false;

    if (px < -limit) {
      px = -limit;
      moved = true;
    } else if (px > limit) {
      px = limit;
      moved = true;
    }
    if (pz < -limit) {
      pz = -limit;
      moved = true;
    } else if (pz > limit) {
      pz = limit;
      moved = true;
    }

    for (let i = 0; i < circles.length; i++) {
      const c = circles[i];
      const ox = px - c.x;
      const oz = pz - c.z;
      const minDist = radius + c.r;
      const distSq = ox * ox + oz * oz;
      if (distSq < minDist * minDist) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = minDist - dist;
          px += (ox / dist) * push;
          pz += (oz / dist) * push;
        } else {
          px += minDist;
        }
        moved = true;
      }
    }

    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const closestX = Math.max(b.minX, Math.min(px, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(pz, b.maxZ));
      const ox = px - closestX;
      const oz = pz - closestZ;
      const distSq = ox * ox + oz * oz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          px += (ox / dist) * push;
          pz += (oz / dist) * push;
        } else {
          const dLeft = Math.abs(px - b.minX);
          const dRight = Math.abs(b.maxX - px);
          const dTop = Math.abs(pz - b.minZ);
          const dBottom = Math.abs(b.maxZ - pz);
          const minEdge = Math.min(dLeft, dRight, dTop, dBottom);
          if (minEdge === dLeft) px = b.minX - radius;
          else if (minEdge === dRight) px = b.maxX + radius;
          else if (minEdge === dTop) pz = b.minZ - radius;
          else pz = b.maxZ + radius;
        }
        moved = true;
      }
    }

    if (!moved) break;
  }

  return { x: px, z: pz };
}

export function resolvePlayerMovement(
  x: number,
  z: number,
  dx: number,
  dz: number,
  radius: number,
  circles: CircleObstacle[],
  boxes: BoxObstacle[],
  worldBound: number,
): { x: number; z: number } {
  const totalDist = Math.hypot(dx, dz);
  if (totalDist < 1e-6) {
    return depenetrateOnce(x, z, radius, circles, boxes, worldBound);
  }

  // Sub-step movement in small increments so the player smoothly slides along walls, corners & parked vehicles without snagging
  const steps = Math.max(1, Math.ceil(totalDist / 0.14));
  const stepDx = dx / steps;
  const stepDz = dz / steps;
  const stepLen = totalDist / steps;

  let curX = x;
  let curZ = z;

  for (let s = 0; s < steps; s++) {
    const targetX = curX + stepDx;
    const targetZ = curZ + stepDz;
    const combined = depenetrateOnce(
      targetX,
      targetZ,
      radius,
      circles,
      boxes,
      worldBound,
    );

    const movedX = combined.x - curX;
    const movedZ = combined.z - curZ;
    const movedDist = Math.hypot(movedX, movedZ);

    // Check if the step was pushed back by a wall, fence, corner, circle, or plaza boundary
    const pushX = combined.x - targetX;
    const pushZ = combined.z - targetZ;
    const pushLen = Math.hypot(pushX, pushZ);

    if (pushLen > 1e-4 && movedDist < stepLen * 0.85) {
      // Contact normal points away from the obstacle surface
      const normX = pushX / pushLen;
      const normZ = pushZ / pushLen;
      // Tangent vector along the obstacle surface
      const tangX = -normZ;
      const tangZ = normX;

      const dirX = stepDx / stepLen;
      const dirZ = stepDz / stepLen;
      const tangDot = dirX * tangX + dirZ * tangZ;
      const absTang = Math.abs(tangDot);

      let bestX = combined.x;
      let bestZ = combined.z;
      let bestProgress = movedX * dirX + movedZ * dirZ;

      // Smooth diagonal sliding along surface tangent (zero sideways drift on exact 90° perpendicular impact!)
      if (absTang > 0.04) {
        const sign = tangDot >= 0 ? 1 : -1;
        // Responsive glide speed even at steep diagonal impact angles (e.g. 15° off normal)
        const slideSpeed = Math.min(
          stepLen * 0.92,
          Math.max(stepLen * absTang, stepLen * Math.min(0.84, absTang * 2.15)),
        );
        const tangCand = depenetrateOnce(
          curX + tangX * sign * slideSpeed,
          curZ + tangZ * sign * slideSpeed,
          radius,
          circles,
          boxes,
          worldBound,
        );
        const tangProg = (tangCand.x - curX) * dirX + (tangCand.z - curZ) * dirZ;
        const tangDist = Math.hypot(tangCand.x - curX, tangCand.z - curZ);
        if (tangDist > movedDist + 0.002 && tangProg >= bestProgress - 0.002) {
          bestX = tangCand.x;
          bestZ = tangCand.z;
          bestProgress = tangProg;
        }
      }

      // Also test independent axis slides when moving diagonally into corners/seams
      if (Math.abs(stepDx) > 1e-4 && Math.abs(stepDz) > 1e-4) {
        const slideX = depenetrateOnce(
          curX + stepDx,
          curZ,
          radius,
          circles,
          boxes,
          worldBound,
        );
        const slideZ = depenetrateOnce(
          curX,
          curZ + stepDz,
          radius,
          circles,
          boxes,
          worldBound,
        );
        const distX = Math.hypot(slideX.x - curX, slideX.z - curZ);
        const distZ = Math.hypot(slideZ.x - curX, slideZ.z - curZ);
        const bestDist = Math.hypot(bestX - curX, bestZ - curZ);

        if (distX >= distZ && distX > bestDist + 0.002) {
          bestX = slideX.x;
          bestZ = slideX.z;
        } else if (distZ > distX && distZ > bestDist + 0.002) {
          bestX = slideZ.x;
          bestZ = slideZ.z;
        }
      }

      curX = bestX;
      curZ = bestZ;
      continue;
    }

    curX = combined.x;
    curZ = combined.z;
  }

  return { x: curX, z: curZ };
}

export interface CameraSolidVolume {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
  minY?: number;
  category?: string;
  /** Slender/localized prop: camera lens still NEVER enters it, but mid-sightline hits fade that single prop instead of slamming the camera into the player. */
  thinProp?: boolean;
}

export const CAMERA_SPHERE_RADIUS = 0.44;
export const CAMERA_MIN_FLOOR_Y = 1.15;
export const CAMERA_MIN_DISTANCE = 2.0;
export const CAMERA_HARD_MIN_DISTANCE = 1.35;
export const CAMERA_DEFAULT_DISTANCE = 10.6;
export const CAMERA_MOBILE_DISTANCE = 12.2;
export const CAMERA_MAX_DISTANCE = 13.8;
export const CAMERA_MAX_LIFT_PITCH = 0.72;

function intersectSegmentAABB(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  minZ: number,
  maxZ: number,
): number | null {
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-6) {
    if (ox < minX || ox > maxX) return null;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - ox) * inv;
    let t2 = (maxX - ox) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dy) < 1e-6) {
    if (oy < minY || oy > maxY) return null;
  } else {
    const inv = 1 / dy;
    let t1 = (minY - oy) * inv;
    let t2 = (maxY - oy) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dz) < 1e-6) {
    if (oz < minZ || oz > maxZ) return null;
  } else {
    const inv = 1 / dz;
    let t1 = (minZ - oz) * inv;
    let t2 = (maxZ - oz) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (tMin <= 1 && tMax >= 0) {
    return tMin;
  }
  return null;
}

// 5-whisker frustum spring-arm + strict player-side depenetration guaranteeing the camera NEVER clips inside any building wall or roof
export function resolveCameraPositionOutsideBoxes(
  head: { x: number; y: number; z: number },
  desired: { x: number; y: number; z: number },
  boxes: readonly CameraSolidVolume[],
  worldBound: number,
  padXZ = 0.78,
  padY = 0.55,
): { x: number; y: number; z: number; clamped: boolean } {
  const dx = desired.x - head.x;
  const dy = desired.y - head.y;
  const dz = desired.z - head.z;
  const dist = Math.hypot(dx, dy, dz);

  let bestT = 1.0;
  let clamped = false;

  if (dist > 0.05) {
    const dirX = dx / dist;
    const dirY = dy / dist;
    const dirZ = dz / dist;

    // Right vector = normalize(dir x up)
    let rx = -dirZ;
    let rz = dirX;
    const rLen = Math.hypot(rx, rz);
    if (rLen > 1e-4) {
      rx /= rLen;
      rz /= rLen;
    } else {
      rx = 1;
      rz = 0;
    }
    // Camera-local up = right x dir
    const ux = -rz * dirY;
    const uy = rz * dirX - rx * dirZ;
    const uz = rx * dirY;

    const whiskers: Array<[number, number]> = [
      [0, 0],
      [0.52, 0],
      [-0.52, 0],
      [0, 0.34],
      [0, -0.28],
    ];

    for (const box of boxes) {
      const rawMinY = box.minY ?? -0.5;
      // Only skip if the player's actual head is strictly inside the unpadded box
      if (
        head.x > box.minX &&
        head.x < box.maxX &&
        head.z > box.minZ &&
        head.z < box.maxZ &&
        head.y >= rawMinY &&
        head.y < box.maxY
      ) {
        continue;
      }

      const bMinX = box.minX - padXZ;
      const bMaxX = box.maxX + padXZ;
      const bMinZ = box.minZ - padXZ;
      const bMaxZ = box.maxZ + padXZ;
      const bMinY = box.minY !== undefined && box.minY > 0 ? box.minY - padY : -0.5;
      const bMaxY = box.maxY + padY;

      for (const [wx, wy] of whiskers) {
        const ox = head.x + rx * wx + ux * wy;
        const oy = head.y + uy * wy;
        const oz = head.z + rz * wx + uz * wy;

        const startInside =
          ox >= bMinX && ox <= bMaxX && oz >= bMinZ && oz <= bMaxZ && oy >= bMinY && oy <= bMaxY;
        const hitT = startInside
          ? intersectSegmentAABB(
              head.x,
              head.y,
              head.z,
              desired.x + rx * wx + ux * wy - head.x,
              desired.y + uy * wy - head.y,
              desired.z + rz * wx + uz * wy - head.z,
              bMinX,
              bMaxX,
              bMinY,
              bMaxY,
              bMinZ,
              bMaxZ,
            )
          : intersectSegmentAABB(
              ox,
              oy,
              oz,
              dx,
              dy,
              dz,
              bMinX,
              bMaxX,
              bMinY,
              bMaxY,
              bMinZ,
              bMaxZ,
            );

        if (hitT !== null && hitT >= 0 && hitT < bestT) {
          // Strictly stay in front of hitT (NEVER push past the wall!)
          bestT = Math.max(0.02, hitT - Math.min(0.06, hitT * 0.35));
          clamped = true;
        }
      }
    }
  }

  let cx = head.x + dx * bestT;
  let cy = head.y + dy * bestT;
  let cz = head.z + dz * bestT;

  // Post-check: guarantee final camera point is strictly outside EVERY padded solid box
  // AND stays on the player's side of the wall (never pushed onto the far side behind a building!)
  for (let pass = 0; pass < 5; pass++) {
    let pushed = false;
    for (const box of boxes) {
      const bMinX = box.minX - padXZ;
      const bMaxX = box.maxX + padXZ;
      const bMinZ = box.minZ - padXZ;
      const bMaxZ = box.maxZ + padXZ;
      const bMinY = box.minY !== undefined && box.minY > 0 ? box.minY - padY : -0.5;
      const bMaxY = box.maxY + padY;
      if (cx > bMinX && cx < bMaxX && cz > bMinZ && cz < bMaxZ && cy > bMinY && cy < bMaxY) {
        // First try pulling straight back toward player head so camera stays on player's side
        const headOutside =
          head.x <= bMinX || head.x >= bMaxX || head.z <= bMinZ || head.z >= bMaxZ || head.y <= bMinY || head.y >= bMaxY;
        if (headOutside) {
          const hitBack = intersectSegmentAABB(
            head.x,
            head.y,
            head.z,
            cx - head.x,
            cy - head.y,
            cz - head.z,
            bMinX,
            bMaxX,
            bMinY,
            bMaxY,
            bMinZ,
            bMaxZ,
          );
          if (hitBack !== null && hitBack > 0) {
            const safeT = Math.max(0.02, hitBack - 0.04);
            cx = head.x + (cx - head.x) * safeT;
            cy = head.y + (cy - head.y) * safeT;
            cz = head.z + (cz - head.z) * safeT;
            clamped = true;
            pushed = true;
            continue;
          }
        }
        // Fallback: push to the face closest to the PLAYER (never the far wall!)
        const dLeft = Math.abs(head.x - bMinX);
        const dRight = Math.abs(bMaxX - head.x);
        const dTop = Math.abs(head.z - bMinZ);
        const dBottom = Math.abs(bMaxZ - head.z);
        const minEdge = Math.min(dLeft, dRight, dTop, dBottom);
        if (minEdge === dLeft) cx = bMinX - 0.05;
        else if (minEdge === dRight) cx = bMaxX + 0.05;
        else if (minEdge === dTop) cz = bMinZ - 0.05;
        else cz = bMaxZ + 0.05;
        clamped = true;
        pushed = true;
      }
    }
    if (!pushed) break;
  }

  // Final sightline verification: if any building STILL intersects head -> (cx, cy, cz), pull in front of it
  const fdx = cx - head.x;
  const fdy = cy - head.y;
  const fdz = cz - head.z;
  if (Math.hypot(fdx, fdy, fdz) > 0.15) {
    let sightT = 1.0;
    for (const box of boxes) {
      const rawMinY = box.minY ?? -0.5;
      if (
        head.x > box.minX &&
        head.x < box.maxX &&
        head.z > box.minZ &&
        head.z < box.maxZ &&
        head.y >= rawMinY &&
        head.y < box.maxY
      ) {
        continue;
      }
      const bMinY = box.minY !== undefined && box.minY > 0 ? box.minY - 0.25 : -0.5;
      const hit = intersectSegmentAABB(
        head.x,
        head.y,
        head.z,
        fdx,
        fdy,
        fdz,
        box.minX - 0.35,
        box.maxX + 0.35,
        bMinY,
        box.maxY + 0.25,
        box.minZ - 0.35,
        box.maxZ + 0.35,
      );
      if (hit !== null && hit > 0.02 && hit < sightT) {
        sightT = Math.max(0.02, hit - 0.05);
      }
    }
    if (sightT < 1.0) {
      cx = head.x + fdx * sightT;
      cy = head.y + fdy * sightT;
      cz = head.z + fdz * sightT;
      clamped = true;
    }
  }

  const maxCam = worldBound - 0.5;
  cx = Math.max(-maxCam, Math.min(maxCam, cx));
  cz = Math.max(-maxCam, Math.min(maxCam, cz));
  cy = Math.max(1.3, cy);

  return { x: cx, y: cy, z: cz, clamped };
}

/**
 * Checks whether a 3D point (with camera sphere radius R) intersects any solid volume.
 */
export function findPenetratedCameraVolume(
  px: number,
  py: number,
  pz: number,
  volumes: readonly CameraSolidVolume[],
  sphereRadius = CAMERA_SPHERE_RADIUS,
): CameraSolidVolume | null {
  for (let i = 0; i < volumes.length; i++) {
    const v = volumes[i];
    const vMinY = v.minY !== undefined && v.minY > 0 ? v.minY - sphereRadius : -1.0;
    if (
      px > v.minX - sphereRadius &&
      px < v.maxX + sphereRadius &&
      pz > v.minZ - sphereRadius &&
      pz < v.maxZ + sphereRadius &&
      py > vMinY &&
      py < v.maxY + sphereRadius
    ) {
      return v;
    }
  }
  return null;
}

/**
 * Swept-sphere cast from player head to desired camera point against ALL 3D solid volumes.
 * Returns normalized hit fraction t in [0, 1] and the hit volume id (or null if clear).
 */
function sphereCastCameraRay(
  head: { x: number; y: number; z: number },
  target: { x: number; y: number; z: number },
  volumes: readonly CameraSolidVolume[],
  sphereRadius: number,
  allowExteriorGrazing = true,
): { bestT: number; hitId: string | null } {
  const dx = target.x - head.x;
  const dy = target.y - head.y;
  const dz = target.z - head.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 1e-4) return { bestT: 1.0, hitId: null };

  let bestT = 1.0;
  let hitId: string | null = null;

  for (let i = 0; i < volumes.length; i++) {
    const v = volumes[i];
    const rawMinY = v.minY ?? -0.5;
    // Only skip if player head itself is strictly inside the unpadded solid volume
    if (
      head.x > v.minX &&
      head.x < v.maxX &&
      head.z > v.minZ &&
      head.z < v.maxZ &&
      head.y >= rawMinY &&
      head.y < v.maxY
    ) {
      continue;
    }

    // If the entire ray segment lies strictly in the exterior half-space of an unpadded face of `v`
    // (e.g., player walking along a corridor parallel to a building wall, never crossing into `v`),
    // do not slam the arm backward at the Minkowski pad corner — final camera position is still strictly
    // depenetrated outside `sphereRadius` by depenetrateCameraPoint (a smooth sideways slide instead of an 8m snap).
    // Note: soft pre-compression feelers set allowExteriorGrazing = false so they DO pre-compress gently before 90-deg turns!
    if (allowExteriorGrazing) {
      const strictlyExteriorGrazing =
        (head.x <= v.minX - 0.02 && dx <= 0.01) ||
        (head.x >= v.maxX + 0.02 && dx >= -0.01) ||
        (head.z <= v.minZ - 0.02 && dz <= 0.01) ||
        (head.z >= v.maxZ + 0.02 && dz >= -0.01) ||
        (head.y >= v.maxY + 0.02 && dy >= -0.01);
      if (strictlyExteriorGrazing) {
        continue;
      }
    }

    const bMinX = v.minX - sphereRadius;
    const bMaxX = v.maxX + sphereRadius;
    const bMinZ = v.minZ - sphereRadius;
    const bMaxZ = v.maxZ + sphereRadius;
    const bMinY = v.minY !== undefined && v.minY > 0 ? v.minY - sphereRadius : -1.0;
    const bMaxY = v.maxY + sphereRadius;

    // If head sits right inside the Minkowski margin (e.g., player hugging a wall or hedge),
    // only block rays moving INTO the volume (away from the closest exterior face), never rays moving AWAY!
    const headInPad =
      head.x >= bMinX &&
      head.x <= bMaxX &&
      head.z >= bMinZ &&
      head.z <= bMaxZ &&
      head.y >= bMinY &&
      head.y <= bMaxY;

    if (headInPad) {
      // Exact outward normal from the closest point on the unpadded AABB to `head`
      const clampedX = Math.max(v.minX, Math.min(v.maxX, head.x));
      const clampedY = Math.max(rawMinY, Math.min(v.maxY, head.y));
      const clampedZ = Math.max(v.minZ, Math.min(v.maxZ, head.z));
      const nx = head.x - clampedX;
      const ny = head.y - clampedY;
      const nz = head.z - clampedZ;
      const nLen = Math.hypot(nx, ny, nz);
      const outwardDot = nLen > 1e-5 ? (dx * nx + dy * ny + dz * nz) / (dist * nLen) : 0;

      // If ray moves away from or parallel to the wall/hedge surface (e.g. rising vertically along a wall or over a low hedge),
      // only block if it actually intersects the unpadded solid interior! (Final camera endpoint is still strictly depenetrated outside sphereRadius.)
      if (outwardDot >= -0.02) {
        const rawHit = intersectSegmentAABB(
          head.x,
          head.y,
          head.z,
          dx,
          dy,
          dz,
          v.minX,
          v.maxX,
          rawMinY,
          v.maxY,
          v.minZ,
          v.maxZ,
        );
        if (rawHit === null) continue;
        if (rawHit < bestT) {
          bestT = Math.max(0.02, rawHit - 0.03);
          hitId = v.id;
        }
        continue;
      }
    }

    const hitT = intersectSegmentAABB(
      head.x,
      head.y,
      head.z,
      dx,
      dy,
      dz,
      bMinX,
      bMaxX,
      bMinY,
      bMaxY,
      bMinZ,
      bMaxZ,
    );
    if (hitT !== null && hitT >= 0 && hitT < bestT) {
      const marginT = Math.min(0.035, (0.04 / dist));
      bestT = Math.max(0.02, hitT - marginT);
      hitId = v.id;
    }
  }

  return { bestT, hitId };
}

export interface ResolvedThirdPersonCamera {
  x: number;
  y: number;
  z: number;
  distance: number;
  pitch: number;
  clamped: boolean;
  lifted: boolean;
  hitId: string | null;
}

/**
 * Computes an exact spherical third-person orbit point around `head` at `(camYaw, pitch, dist)`.
 */
export function computeOrbitCameraPoint(
  head: { x: number; y: number; z: number },
  camYaw: number,
  pitch: number,
  dist: number,
): { x: number; y: number; z: number } {
  const horiz = Math.cos(pitch) * dist;
  const vert = Math.sin(pitch) * dist;
  return {
    x: head.x - Math.sin(camYaw) * horiz,
    y: Math.max(CAMERA_MIN_FLOOR_Y, head.y + vert),
    z: head.z - Math.cos(camYaw) * horiz,
  };
}

/**
 * Systemic third-person camera solver with:
 * 1) Swept sphere-cast (radius R = 0.44m) from player focus anchor to ideal orbit position against ALL solid structures
 * 2) Bounded min/max distance and gentle capped elevation escape (max 0.72 rad) so Raka ALWAYS stays clearly framed in lower-center
 * 3) Thin-prop lens protection (lamp posts, trees, signposts, bins never let the camera enter or hover against them, without slamming the arm from mid-range)
 * 4) Strict multi-pass depenetration against ALL volumes guaranteeing ZERO frames inside any geometry
 */
function isSightlineFadeableVolume(v: CameraSolidVolume): boolean {
  // Overhead canopies/roofs, slender thin props, and low hedges/vehicles/ditch/furniture (<= 2.15m)
  // NEVER slam the elevated third-person camera ray into Raka — the camera looks cleanly over them
  // or fades overhead canopies, while depenetrateCameraPoint STILL strictly prevents lens penetration!
  return (
    Boolean(v.thinProp) ||
    v.category === 'roof' ||
    (v.category !== 'building' && v.maxY <= 2.15)
  );
}

export function resolveThirdPersonCamera(
  head: { x: number; y: number; z: number },
  camYaw: number,
  basePitch: number,
  baseDist: number,
  volumes: readonly CameraSolidVolume[],
  worldBound: number,
  sphereRadius = CAMERA_SPHERE_RADIUS,
  preferredYawOffset = 0,
): ResolvedThirdPersonCamera {
  const clampedBaseDist = Math.max(CAMERA_MIN_DISTANCE, Math.min(CAMERA_MAX_DISTANCE, baseDist));
  const clampedBasePitch = Math.max(0.14, Math.min(CAMERA_MAX_LIFT_PITCH, basePitch));

  // Separate solid structural blockers (buildings, walls, hedges, vehicles, solid trunks)
  // from fadeable overhead canopies/roofs & slender localized props (umbrellas, lamps, trees, signposts, bins, tables).
  const structuralVolumes: CameraSolidVolume[] = [];
  const thinVolumes: CameraSolidVolume[] = [];
  for (let i = 0; i < volumes.length; i++) {
    if (isSightlineFadeableVolume(volumes[i])) {
      thinVolumes.push(volumes[i]);
    } else {
      structuralVolumes.push(volumes[i]);
    }
  }

  const baseDesired = computeOrbitCameraPoint(head, camYaw, clampedBasePitch, clampedBaseDist);
  const baseCast = sphereCastCameraRay(head, baseDesired, structuralVolumes, sphereRadius);
  let chosenPitch = clampedBasePitch;
  let chosenDesired = baseDesired;
  let chosenT = baseCast.bestT;
  let chosenHitId = baseCast.hitId;
  let lifted = false;

  const baseFullLen = Math.hypot(
    baseDesired.x - head.x,
    baseDesired.y - head.y,
    baseDesired.z - head.z,
  );
  const baseClearDist = baseFullLen * baseCast.bestT;

  // In tight spaces (< 3.8m), try gentle capped pitch lifts strictly along user's exact camYaw (<= 0.72 rad)
  // so camera glides cleanly over low/medium obstacles (hedges, parit, motorcycles) with 0-deg yaw flip!
  if (baseCast.bestT < 0.99 && baseClearDist < 3.8) {
    let bestScore = baseClearDist;
    const liftSteps = [0.08, 0.16, 0.24, 0.30];
    for (const liftRad of liftSteps) {
      const candPitch = Math.min(CAMERA_MAX_LIFT_PITCH, clampedBasePitch + liftRad);
      if (candPitch <= clampedBasePitch + 0.01) continue;
      const candDesired = computeOrbitCameraPoint(head, camYaw, candPitch, clampedBaseDist);
      const candCast = sphereCastCameraRay(head, candDesired, structuralVolumes, sphereRadius);
      const candFullLen = Math.hypot(
        candDesired.x - head.x,
        candDesired.y - head.y,
        candDesired.z - head.z,
      );
      const candClearDist = candFullLen * candCast.bestT;
      const score = candClearDist - liftRad * 0.65;
      const meaningfulGain =
        candClearDist > baseClearDist + 0.52 ||
        (baseClearDist < CAMERA_MIN_DISTANCE && candClearDist > baseClearDist + 0.25);
      if (meaningfulGain && score > bestScore) {
        bestScore = score;
        chosenPitch = candPitch;
        chosenDesired = candDesired;
        chosenT = candCast.bestT;
        chosenHitId = candCast.hitId;
        lifted = true;
      }
    }
  }

  // Smooth multi-probe corner pre-compression STRICTLY against tall solid structures (maxY >= 3.0m)
  // so approaching a sharp building/pillar/trunk corner eases the camera arm inward smoothly instead of snapping!
  let softPrecompressed = false;
  if (chosenT >= 0.99) {
    const chosenFullLen = Math.hypot(
      chosenDesired.x - head.x,
      chosenDesired.y - head.y,
      chosenDesired.z - head.z,
    );
    const feelerTallVols = structuralVolumes.filter((v) => v.maxY >= 3.0);
    if (feelerTallVols.length > 0) {
      const probeSpecs: Array<{ pad: number; blend: number }> = [
        { pad: 0.28, blend: 0.86 },
        { pad: 0.54, blend: 0.68 },
        { pad: 0.80, blend: 0.48 },
        { pad: 1.06, blend: 0.28 },
        { pad: 1.32, blend: 0.14 },
      ];
      for (const probe of probeSpecs) {
        const feeler = sphereCastCameraRay(
          head,
          chosenDesired,
          feelerTallVols,
          sphereRadius + probe.pad,
          false,
        );
        if (feeler.bestT < 0.99) {
          const targetT = Math.max(feeler.bestT, CAMERA_MIN_DISTANCE / Math.max(0.1, chosenFullLen));
          chosenT = 1.0 - (1.0 - targetT) * probe.blend;
          softPrecompressed = true;
          break;
        }
      }
    }
  }

  let cx = head.x + (chosenDesired.x - head.x) * chosenT;
  let cy = head.y + (chosenDesired.y - head.y) * chosenT;
  let cz = head.z + (chosenDesired.z - head.z) * chosenT;
  let clamped = !softPrecompressed && chosenT < 0.999;

  // Near-lens thin-prop guard: if a slender vertical thin prop (bin, signpost, lamp, narrow trunk) sits right at the lens,
  // pull cleanly just in front of it (<= 1.6m). Overhead roof slabs & wide canopies nudge gently vertically via depenetration!
  if (thinVolumes.length > 0) {
    const curLen = Math.hypot(cx - head.x, cy - head.y, cz - head.z);
    if (curLen > CAMERA_HARD_MIN_DISTANCE + 0.1) {
      const thinHit = findPenetratedCameraVolume(cx, cy, cz, thinVolumes, sphereRadius + 0.06);
      if (thinHit && thinHit.category !== 'roof') {
        const thinSpan = Math.max(thinHit.maxX - thinHit.minX, thinHit.maxZ - thinHit.minZ);
        if (thinSpan <= 2.2) {
          const thinRay = sphereCastCameraRay(
            head,
            { x: cx, y: cy, z: cz },
            [thinHit],
            sphereRadius,
          );
          const pullDist = curLen * thinRay.bestT;
          if (pullDist >= CAMERA_HARD_MIN_DISTANCE && curLen - pullDist <= 1.6) {
            cx = head.x + (cx - head.x) * thinRay.bestT;
            cy = head.y + (cy - head.y) * thinRay.bestT;
            cz = head.z + (cz - head.z) * thinRay.bestT;
          }
        }
      }
    }
  }

  // Clamp to playable world bounds & minimum floor clearance before depenetration
  const maxCam = worldBound - 0.5;
  cx = Math.max(-maxCam, Math.min(maxCam, cx));
  cz = Math.max(-maxCam, Math.min(maxCam, cz));
  cy = Math.max(CAMERA_MIN_FLOOR_Y, cy);

  // Strict multi-pass depenetration: guarantee final lens sphere NEVER intersects ANY volume (structural, roof, OR thinProp!)
  const depen = depenetrateCameraPoint(head, cx, cy, cz, volumes, worldBound, sphereRadius);
  cx = depen.x;
  cy = depen.y;
  cz = depen.z;
  if (depen.clamped) clamped = true;

  // Tight-pinch anti-collapse guard (when Raka stands flush with his back against a solid wall/obstacle):
  // NEVER flip 180 deg in front of Raka's face and NEVER flip 90 deg straight top-down overhead!
  // 1) First try exact-camYaw elevated points (0 deg yaw flip) to glide over low hedges/vehicles/walls.
  // 2) If pinned against a tall wall, try gentle progressive shoulder-slide angles (preferring previous side to prevent flicker).
  let finalDist = Math.hypot(cx - head.x, cy - head.y, cz - head.z);
  if (finalDist < CAMERA_HARD_MIN_DISTANCE) {
    const preferRight = preferredYawOffset >= 0 ? 1 : -1;
    const escapeCandidates: Array<{ x: number; y: number; z: number; pitch: number }> = [];

    // Tier 1: Exact user camYaw (0 deg yaw flip!) at gently lifted pitches <= CAMERA_MAX_LIFT_PITCH
    for (const [d, p] of [
      [2.6, 0.58],
      [2.1, 0.66],
      [1.75, CAMERA_MAX_LIFT_PITCH],
      [1.45, CAMERA_MAX_LIFT_PITCH],
    ] as const) {
      const pt = computeOrbitCameraPoint(head, camYaw, p, d);
      escapeCandidates.push({ ...pt, pitch: p });
    }

    // Tier 2: Gentle shoulder-slide angles around camYaw (strictly <= 72 deg; NEVER 180 deg front-flip!)
    const shoulderAngles = [0.32, 0.58, 0.85, 1.12, 1.32];
    for (const ang of shoulderAngles) {
      for (const sign of [preferRight, -preferRight]) {
        const pt = computeOrbitCameraPoint(head, camYaw + sign * ang, 0.52, 1.55);
        escapeCandidates.push({ ...pt, pitch: 0.52 });
      }
    }

    // Tier 3: Extreme wall-margin tangent slide (only if player head sits inside a building's padded camera margin,
    // staying strictly sideways along the wall face at comfortable eye/shoulder pitch — NEVER 180 deg front face or 90 deg top-down!)
    for (const [ang, distCand] of [
      [1.57, 1.6],
      [1.75, 1.8],
      [1.92, 2.0],
    ] as const) {
      for (const sign of [preferRight, -preferRight]) {
        for (const pitch of [0.42, 0.58]) {
          const pt = computeOrbitCameraPoint(head, camYaw + sign * ang, pitch, distCand);
          escapeCandidates.push({ ...pt, pitch });
        }
      }
    }

    for (const esc of escapeCandidates) {
      const escClamped = {
        x: Math.max(-maxCam, Math.min(maxCam, esc.x)),
        y: Math.max(CAMERA_MIN_FLOOR_Y, esc.y),
        z: Math.max(-maxCam, Math.min(maxCam, esc.z)),
      };
      if (findPenetratedCameraVolume(escClamped.x, escClamped.y, escClamped.z, volumes, sphereRadius) !== null) {
        continue;
      }
      const sightCheck = sphereCastCameraRay(head, escClamped, structuralVolumes, sphereRadius);
      if (sightCheck.bestT >= 0.99) {
        const d = Math.hypot(escClamped.x - head.x, escClamped.y - head.y, escClamped.z - head.z);
        if (d >= CAMERA_HARD_MIN_DISTANCE) {
          cx = escClamped.x;
          cy = escClamped.y;
          cz = escClamped.z;
          finalDist = d;
          chosenPitch = Math.min(CAMERA_MAX_LIFT_PITCH, esc.pitch);
          lifted = true;
          clamped = true;
          break;
        }
      }
    }
  }

  const finalHoriz = Math.hypot(cx - head.x, cz - head.z);
  const resolvedPitch = Math.max(
    0.14,
    Math.min(CAMERA_MAX_LIFT_PITCH, Math.atan2(Math.max(0.1, cy - head.y), Math.max(0.25, finalHoriz))),
  );

  return {
    x: cx,
    y: cy,
    z: cz,
    distance: finalDist,
    pitch: lifted ? Math.min(CAMERA_MAX_LIFT_PITCH, Math.max(chosenPitch, resolvedPitch)) : resolvedPitch,
    clamped,
    lifted,
    hitId: chosenHitId,
  };
}

/**
 * Guarantees an arbitrary (e.g., damped/interpolated) camera position stays strictly
 * outside EVERY Minkowski-expanded solid volume (structural, roof, AND thin props) and never crosses behind a solid wall.
 */
export function depenetrateCameraPoint(
  head: { x: number; y: number; z: number },
  startX: number,
  startY: number,
  startZ: number,
  volumes: readonly CameraSolidVolume[],
  worldBound: number,
  sphereRadius = CAMERA_SPHERE_RADIUS,
): { x: number; y: number; z: number; clamped: boolean } {
  let cx = startX;
  let cy = startY;
  let cz = startZ;
  let clamped = false;

  // 1. Ensure ray from head -> (cx, cy, cz) does NOT cross through any SOLID structural volume
  // (overhead roofs/canopies & slender thin props fade individually instead of yanking the camera!)
  const structuralOnly = volumes.filter((v) => !isSightlineFadeableVolume(v));
  const rayCheck = sphereCastCameraRay(head, { x: cx, y: cy, z: cz }, structuralOnly, sphereRadius);
  if (rayCheck.bestT < 0.999) {
    cx = head.x + (cx - head.x) * rayCheck.bestT;
    cy = head.y + (cy - head.y) * rayCheck.bestT;
    cz = head.z + (cz - head.z) * rayCheck.bestT;
    clamped = true;
  }

  // 2. Iterative point-vs-padded-volume depenetration against ALL volumes (structural + roof + thin props)
  for (let pass = 0; pass < 8; pass++) {
    const hit = findPenetratedCameraVolume(cx, cy, cz, volumes, sphereRadius);
    if (!hit) break;

    const bMinX = hit.minX - sphereRadius;
    const bMaxX = hit.maxX + sphereRadius;
    const bMinZ = hit.minZ - sphereRadius;
    const bMaxZ = hit.maxZ + sphereRadius;
    const bMinY = hit.minY !== undefined && hit.minY > 0 ? hit.minY - sphereRadius : -1.0;
    const bMaxY = hit.maxY + sphereRadius;

    // For horizontal overhead roofs/canopies/umbrellas, gently nudge vertically just below or above the slab
    // instead of yanking the arm horizontally or slamming toward Raka!
    if (hit.category === 'roof') {
      const verticalCands: Array<{ dist: number; free: boolean; sightClear: boolean; x: number; y: number; z: number }> = [];
      if (bMinY > CAMERA_MIN_FLOOR_Y + 0.08) {
        const belowY = Math.max(CAMERA_MIN_FLOOR_Y, bMinY - 0.04);
        verticalCands.push({ dist: Math.abs(cy - belowY), free: false, sightClear: false, x: cx, y: belowY, z: cz });
      }
      const aboveY = bMaxY + 0.04;
      const aboveHoriz = Math.hypot(cx - head.x, cz - head.z);
      const abovePitch = Math.atan2(aboveY - head.y, Math.max(0.25, aboveHoriz));
      if (abovePitch <= CAMERA_MAX_LIFT_PITCH + 0.04) {
        verticalCands.push({ dist: Math.abs(aboveY - cy), free: false, sightClear: false, x: cx, y: aboveY, z: cz });
      }
      for (const vc of verticalCands) {
        vc.free = findPenetratedCameraVolume(vc.x, vc.y, vc.z, volumes, sphereRadius) === null;
        vc.sightClear = sphereCastCameraRay(head, vc, structuralOnly, sphereRadius).bestT >= 0.99;
      }
      verticalCands.sort((a, b) => {
        if (a.free !== b.free) return a.free ? -1 : 1;
        if (a.sightClear !== b.sightClear) return a.sightClear ? -1 : 1;
        return a.dist - b.dist;
      });
      if (verticalCands.length > 0 && verticalCands[0].free) {
        cx = verticalCands[0].x;
        cy = verticalCands[0].y;
        cz = verticalCands[0].z;
        clamped = true;
        continue;
      }
    }

    // Try pulling back toward player head along the arm ray (for structural walls, or thin props keeping >= hard min distance)
    const headOutside =
      head.x <= bMinX ||
      head.x >= bMaxX ||
      head.z <= bMinZ ||
      head.z >= bMaxZ ||
      head.y <= bMinY ||
      head.y >= bMaxY;
    if (headOutside) {
      const backHit = intersectSegmentAABB(
        head.x,
        head.y,
        head.z,
        cx - head.x,
        cy - head.y,
        cz - head.z,
        bMinX,
        bMaxX,
        bMinY,
        bMaxY,
        bMinZ,
        bMaxZ,
      );
      if (backHit !== null && backHit > 0.01) {
        const safeT = Math.max(0.01, backHit - 0.03);
        const candX = head.x + (cx - head.x) * safeT;
        const candY = Math.max(CAMERA_MIN_FLOOR_Y, head.y + (cy - head.y) * safeT);
        const candZ = head.z + (cz - head.z) * safeT;
        const candDist = Math.hypot(candX - head.x, candY - head.y, candZ - head.z);
        const curPointDist = Math.hypot(cx - head.x, cy - head.y, cz - head.z);
        if (!isSightlineFadeableVolume(hit) || (candDist >= CAMERA_HARD_MIN_DISTANCE && curPointDist - candDist <= 1.8)) {
          cx = candX;
          cy = candY;
          cz = candZ;
          clamped = true;
          continue;
        }
      }
    }

    // Fallback: push smoothly to the nearest clear exterior face within reasonable push distance (<= 2.4m & <= CAMERA_MAX_DISTANCE),
    // never teleporting straight overhead (90 deg top-down) or out the far end of a wide building!
    const rawCandidates: Array<{ dist: number; free: boolean; sightClear: boolean; x: number; y: number; z: number }> = [
      { dist: Math.abs(cx - bMinX), free: false, sightClear: false, x: bMinX - 0.04, y: cy, z: cz },
      { dist: Math.abs(bMaxX - cx), free: false, sightClear: false, x: bMaxX + 0.04, y: cy, z: cz },
      { dist: Math.abs(cz - bMinZ), free: false, sightClear: false, x: cx, y: cy, z: bMinZ - 0.04 },
      { dist: Math.abs(bMaxZ - cz), free: false, sightClear: false, x: cx, y: cy, z: bMaxZ + 0.04 },
    ];
    // Also try elevated exterior faces (y >= 2.35m) to cleanly clear adjacent low hedges/fences in narrow wall-hedge alleys
    const elevY = Math.max(cy, 2.35);
    if (elevY > cy + 0.05) {
      rawCandidates.push(
        { dist: Math.abs(cx - bMinX) + 0.35, free: false, sightClear: false, x: bMinX - 0.04, y: elevY, z: cz },
        { dist: Math.abs(bMaxX - cx) + 0.35, free: false, sightClear: false, x: bMaxX + 0.04, y: elevY, z: cz },
        { dist: Math.abs(cz - bMinZ) + 0.35, free: false, sightClear: false, x: cx, y: elevY, z: bMinZ - 0.04 },
        { dist: Math.abs(bMaxZ - cz) + 0.35, free: false, sightClear: false, x: cx, y: elevY, z: bMaxZ + 0.04 },
      );
    }
    if (bMaxY <= 4.2) {
      rawCandidates.push({ dist: Math.abs(bMaxY - cy) * 0.85, free: false, sightClear: false, x: cx, y: bMaxY + 0.05, z: cz });
    }
    if (bMinY > CAMERA_MIN_FLOOR_Y + 0.2) {
      rawCandidates.push({ dist: Math.abs(cy - bMinY) * 0.85, free: false, sightClear: false, x: cx, y: bMinY - 0.05, z: cz });
    }
    const candidates = rawCandidates.filter((c) => {
      if (c.dist > 2.4) return false;
      const dHead = Math.hypot(c.x - head.x, Math.max(CAMERA_MIN_FLOOR_Y, c.y) - head.y, c.z - head.z);
      return dHead <= CAMERA_MAX_DISTANCE;
    });
    // Safe pull-toward-head fallback preserving ray direction (NEVER straight top-down 90 deg overhead!)
    const pullMidX = head.x + (cx - head.x) * 0.45;
    const pullMidY = Math.max(CAMERA_MIN_FLOOR_Y, head.y + (cy - head.y) * 0.45);
    const pullMidZ = head.z + (cz - head.z) * 0.45;
    candidates.push(
      { dist: 2.5, free: false, sightClear: false, x: pullMidX, y: pullMidY, z: pullMidZ },
    );
    for (const c of candidates) {
      c.y = Math.max(CAMERA_MIN_FLOOR_Y, c.y);
      c.free = findPenetratedCameraVolume(c.x, c.y, c.z, volumes, sphereRadius) === null;
      c.sightClear = sphereCastCameraRay(head, c, structuralOnly, sphereRadius).bestT >= 0.99;
    }
    candidates.sort((a, b) => {
      if (a.free !== b.free) return a.free ? -1 : 1;
      if (a.sightClear !== b.sightClear) return a.sightClear ? -1 : 1;
      return a.dist - b.dist;
    });
    cx = candidates[0].x;
    cy = candidates[0].y;
    cz = candidates[0].z;
    clamped = true;
  }

  const maxCam = worldBound - 0.5;
  cx = Math.max(-maxCam, Math.min(maxCam, cx));
  cz = Math.max(-maxCam, Math.min(maxCam, cz));
  cy = Math.max(CAMERA_MIN_FLOOR_Y, cy);

  return { x: cx, y: cy, z: cz, clamped };
}

export interface OrbitalCameraArmState {
  distance: number;
  pitch: number;
  yawOffset?: number;
}

function wrapSignedAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Orbital polar spring-arm damper (eliminates Cartesian corner-cutting, 180-deg front-flips, and 90-deg overhead snaps!):
 * - Damps arm distance, pitch, and gentle shoulder yawOffset smoothly along the active orbit around `head`.
 * - Enforces strict zero-penetration through depenetrateCameraPoint without violent 1-frame teleport snaps.
 * - Open-space recovery glides smoothly back to normal distance & exact camYaw with zero jitter or reload.
 */
export function stepOrbitalCamera(
  armState: OrbitalCameraArmState,
  target: ResolvedThirdPersonCamera,
  head: { x: number; y: number; z: number },
  camYaw: number,
  volumes: readonly CameraSolidVolume[],
  worldBound: number,
  dt: number,
  sphereRadius = CAMERA_SPHERE_RADIUS,
): { x: number; y: number; z: number; distance: number; pitch: number; yawOffset: number } {
  const safeDt = Math.max(0.001, Math.min(0.1, dt));
  const pullingIn = target.distance < armState.distance - 0.02;
  const distLambda = pullingIn ? 18.0 : 5.5;
  const pitchLambda = target.lifted && target.pitch > armState.pitch ? 14.0 : 7.5;
  const yawLambda = 8.0;

  let nextDist =
    armState.distance + (target.distance - armState.distance) * (1 - Math.exp(-distLambda * safeDt));
  nextDist = Math.max(0.75, Math.min(CAMERA_MAX_DISTANCE, nextDist));

  const targetPitch = Math.max(0.14, Math.min(CAMERA_MAX_LIFT_PITCH, target.pitch));
  let nextPitch = Math.max(
    0.14,
    Math.min(
      CAMERA_MAX_LIFT_PITCH,
      armState.pitch + (targetPitch - armState.pitch) * (1 - Math.exp(-pitchLambda * safeDt)),
    ),
  );

  // Derive target's orbital yaw offset (0 on normal orbit ray; bounded gentle shoulder-slide when pinned flush to a wall)
  const targetHoriz = Math.hypot(target.x - head.x, target.z - head.z);
  const rawTargetYawOffset =
    targetHoriz > 0.28
      ? wrapSignedAngle(Math.atan2(-(target.x - head.x), -(target.z - head.z)) - camYaw)
      : 0;
  // Hard invariant: never allow automatic yawOffset to flip 180 deg in front of Raka's face!
  const targetYawOffset = Math.max(-1.98, Math.min(1.98, rawTargetYawOffset));
  const prevYawOffset = armState.yawOffset ?? 0;
  const desiredYawDelta = wrapSignedAngle(targetYawOffset - prevYawOffset) * (1 - Math.exp(-yawLambda * safeDt));
  const maxYawStep = 4.5 * safeDt;
  let nextYawOffset = wrapSignedAngle(
    prevYawOffset + Math.max(-maxYawStep, Math.min(maxYawStep, desiredYawDelta)),
  );

  let orbitPt = computeOrbitCameraPoint(head, camYaw + nextYawOffset, nextPitch, nextDist);
  let safe = depenetrateCameraPoint(
    head,
    orbitPt.x,
    orbitPt.y,
    orbitPt.z,
    volumes,
    worldBound,
    sphereRadius,
  );
  let actualDist = Math.hypot(safe.x - head.x, safe.y - head.y, safe.z - head.z);

  // If pitch damping lagged slightly below a lifted target that already cleared a low hedge/obstacle,
  // adopt targetPitch smoothly to eliminate 1-frame snag-and-bounce.
  if (
    target.lifted &&
    targetPitch > nextPitch + 0.01 &&
    actualDist < Math.min(nextDist, target.distance) - 0.35
  ) {
    nextPitch = targetPitch;
    orbitPt = computeOrbitCameraPoint(head, camYaw + nextYawOffset, nextPitch, nextDist);
    safe = depenetrateCameraPoint(
      head,
      orbitPt.x,
      orbitPt.y,
      orbitPt.z,
      volumes,
      worldBound,
      sphereRadius,
    );
    actualDist = Math.hypot(safe.x - head.x, safe.y - head.y, safe.z - head.z);
  }

  // Tight-pinch anti-collapse fallback: if swinging yawOffset back toward target clipped a sharp building corner,
  // first try holding prevYawOffset so camera glides smoothly past the corner instead of snapping.
  if (
    actualDist < CAMERA_HARD_MIN_DISTANCE &&
    Math.abs(wrapSignedAngle(nextYawOffset - prevYawOffset)) > 0.01
  ) {
    const holdDist = Math.min(nextDist, Math.max(CAMERA_HARD_MIN_DISTANCE, armState.distance));
    const holdPt = computeOrbitCameraPoint(head, camYaw + prevYawOffset, nextPitch, holdDist);
    const holdSafe = depenetrateCameraPoint(
      head,
      holdPt.x,
      holdPt.y,
      holdPt.z,
      volumes,
      worldBound,
      sphereRadius,
    );
    const holdActualDist = Math.hypot(holdSafe.x - head.x, holdSafe.y - head.y, holdSafe.z - head.z);
    if (holdActualDist >= CAMERA_HARD_MIN_DISTANCE) {
      safe = holdSafe;
      actualDist = holdActualDist;
      nextYawOffset = prevYawOffset;
    }
  }

  // If still collapsed below CAMERA_HARD_MIN_DISTANCE while target already found a safe shoulder point,
  // glide to a compact distance along target's direction (never teleporting > 2.2m away from head!)
  if (actualDist < CAMERA_HARD_MIN_DISTANCE && target.distance >= CAMERA_HARD_MIN_DISTANCE) {
    const tdx = target.x - head.x;
    const tdy = target.y - head.y;
    const tdz = target.z - head.z;
    const tLen = Math.max(0.001, Math.hypot(tdx, tdy, tdz));
    const clampedEscapeDist = Math.min(target.distance, CAMERA_HARD_MIN_DISTANCE + 0.12);
    const escScale = clampedEscapeDist / tLen;
    const candX = head.x + tdx * escScale;
    const candY = Math.max(CAMERA_MIN_FLOOR_Y, head.y + tdy * escScale);
    const candZ = head.z + tdz * escScale;
    const escSafe = depenetrateCameraPoint(head, candX, candY, candZ, volumes, worldBound, sphereRadius);
    const escDist = Math.hypot(escSafe.x - head.x, escSafe.y - head.y, escSafe.z - head.z);
    if (escDist >= CAMERA_HARD_MIN_DISTANCE) {
      safe = escSafe;
      actualDist = escDist;
    } else if (findPenetratedCameraVolume(target.x, target.y, target.z, volumes, sphereRadius) === null) {
      safe = { x: target.x, y: target.y, z: target.z, clamped: true };
      actualDist = Math.hypot(safe.x - head.x, safe.y - head.y, safe.z - head.z);
    }
  }

  const finalHoriz = Math.hypot(safe.x - head.x, safe.z - head.z);
  const resolvedYawOffset =
    finalHoriz > 0.28
      ? Math.max(-1.98, Math.min(1.98, wrapSignedAngle(Math.atan2(-(safe.x - head.x), -(safe.z - head.z)) - camYaw)))
      : nextYawOffset;

  const resolvedPitch = Math.max(
    0.14,
    Math.min(CAMERA_MAX_LIFT_PITCH, Math.atan2(Math.max(0.05, safe.y - head.y), Math.max(0.25, finalHoriz))),
  );

  return {
    x: safe.x,
    y: safe.y,
    z: safe.z,
    distance: actualDist,
    pitch: resolvedPitch,
    yawOffset: resolvedYawOffset,
  };
}

/**
 * Asymmetric frame-rate independent smooth spring-arm damper (polar-interpolated relative to head):
 * - Pulling closer to avoid obstacles: fast & smooth (no sudden snap, yet strictly depenetrated every frame)
 * - Recovering back to normal distance in open space: gentle smooth glide (zero jitter, zero reload needed)
 */
export function stepThirdPersonCameraPosition(
  current: { x: number; y: number; z: number },
  target: { x: number; y: number; z: number },
  head: { x: number; y: number; z: number },
  volumes: readonly CameraSolidVolume[],
  worldBound: number,
  dt: number,
  sphereRadius = CAMERA_SPHERE_RADIUS,
): { x: number; y: number; z: number } {
  const safeDt = Math.max(0.001, Math.min(0.1, dt));
  const curDx = current.x - head.x;
  const curDy = current.y - head.y;
  const curDz = current.z - head.z;
  const tgtDx = target.x - head.x;
  const tgtDy = target.y - head.y;
  const tgtDz = target.z - head.z;

  const curDist = Math.hypot(curDx, curDy, curDz);
  const tgtDist = Math.hypot(tgtDx, tgtDy, tgtDz);

  // Subtle deadband prevents micro-jitter at grazing angles
  const posDelta = Math.hypot(target.x - current.x, target.y - current.y, target.z - current.z);
  if (posDelta < 0.012) {
    return depenetrateCameraPoint(head, current.x, current.y, current.z, volumes, worldBound, sphereRadius);
  }

  const pullingIn = tgtDist < curDist - 0.03;
  const distAlpha = 1 - Math.exp(-(pullingIn ? 20.0 : 5.8) * safeDt);
  const dirAlpha = 1 - Math.exp(-12.0 * safeDt);

  const nextDist = curDist + (tgtDist - curDist) * distAlpha;

  // Interpolate unit direction around head so camera follows an orbital arc instead of cutting chords into corners
  const curDirX = curDist > 1e-4 ? curDx / curDist : 0;
  const curDirY = curDist > 1e-4 ? curDy / curDist : 0.35;
  const curDirZ = curDist > 1e-4 ? curDz / curDist : -0.93;
  const tgtDirX = tgtDist > 1e-4 ? tgtDx / tgtDist : curDirX;
  const tgtDirY = tgtDist > 1e-4 ? tgtDy / tgtDist : curDirY;
  const tgtDirZ = tgtDist > 1e-4 ? tgtDz / tgtDist : curDirZ;

  let dirX = curDirX + (tgtDirX - curDirX) * dirAlpha;
  let dirY = curDirY + (tgtDirY - curDirY) * dirAlpha;
  let dirZ = curDirZ + (tgtDirZ - curDirZ) * dirAlpha;
  const dirLen = Math.hypot(dirX, dirY, dirZ);
  if (dirLen > 1e-4) {
    dirX /= dirLen;
    dirY /= dirLen;
    dirZ /= dirLen;
  } else {
    dirX = tgtDirX;
    dirY = tgtDirY;
    dirZ = tgtDirZ;
  }

  const nx = head.x + dirX * nextDist;
  const ny = Math.max(CAMERA_MIN_FLOOR_Y, head.y + dirY * nextDist);
  const nz = head.z + dirZ * nextDist;

  // Hard safety invariant: even mid-interpolation, the camera NEVER enters any solid volume
  const safe = depenetrateCameraPoint(head, nx, ny, nz, volumes, worldBound, sphereRadius);
  return { x: safe.x, y: safe.y, z: safe.z };
}

/**
 * Computes gentle player proximity opacity when the camera is physically pinched close.
 * INVARIANT: The player character NEVER disappears from the viewport (`visible` is ALWAYS true,
 * opacity stays >= 0.55 even at tightest pinch and is 1.0 at all normal distances >= 1.65m).
 */
export function computePlayerProximityOpacity(camDistToHead: number): {
  opacity: number;
  visible: boolean;
} {
  if (camDistToHead >= 1.65) {
    return { opacity: 1.0, visible: true };
  }
  if (camDistToHead <= 0.85) {
    return { opacity: 0.55, visible: true };
  }
  const t = Math.max(0, Math.min(1, (camDistToHead - 0.85) / (1.65 - 0.85)));
  const smooth = t * t * (3 - 2 * t);
  const opacity = 0.55 + smooth * 0.45;
  return { opacity, visible: true };
}

export function getZoneLabelAt(x: number, z: number): string {
  if (z <= S(-43.0) && x >= S(4.0)) return 'Kantin Ten';
  if (z <= S(-30.5) && x >= S(-4.0)) return 'Parkiran Mahasiswa';
  if (z <= S(-24.0) && x >= S(10.0) && x <= S(23.0)) return 'Oktagon';
  if (
    (x >= GEDUNG_A_CERAMIC_PLAZA.southWing.minX &&
      x <= GEDUNG_A_CERAMIC_PLAZA.southWing.maxX &&
      z >= GEDUNG_A_CERAMIC_PLAZA.southSidewalk.minZ &&
      z <= GEDUNG_A_CERAMIC_PLAZA.southWing.maxZ) ||
    (x >= GEDUNG_A_CERAMIC_PLAZA.eastSidewalk.minX &&
      x <= GEDUNG_A_CERAMIC_PLAZA.eastWing.maxX &&
      z >= GEDUNG_A_CERAMIC_PLAZA.eastWing.minZ &&
      z <= GEDUNG_A_CERAMIC_PLAZA.eastWing.maxZ)
  ) {
    return 'Plaza Keramik Gedung A';
  }
  if (x >= S(13.2) && z >= S(26.6) && z <= S(45.1)) return 'Pendopo & Taman';
  if (
    x >= CLASSROOM_BOUNDS.minX - 0.5 &&
    x <= CLASSROOM_BOUNDS.maxX + 0.5 &&
    z >= CLASSROOM_BOUNDS.minZ - 0.5 &&
    z <= CLASSROOM_BOUNDS.maxZ + 4.4
  ) {
    return 'Gedung D · Ruang Kelas';
  }
  if (x >= S(8.5) && x <= S(23.5) && z >= S(1.5) && z <= S(20.5)) return 'Gedung C';
  if (x >= S(-6.0) && x <= S(4.5) && z >= S(-19.5) && z <= S(-0.5)) return 'Gedung E';
  if (
    x >= LAB_PSI_SEATING_SPEC.minX - 1.0 &&
    x <= LAB_PSI_SEATING_SPEC.maxX + 1.0 &&
    z >= LAB_PSI_SEATING_SPEC.minZ - 1.0 &&
    z <= LAB_PSI_SEATING_SPEC.maxZ + 1.0
  ) {
    return 'Bangku Batu PSI';
  }
  if (
    (x >= LAB_PSI_BUILDING.minX - 3.5 &&
      x <= LAB_PSI_BUILDING.maxX + 4.8 &&
      z >= LAB_PSI_BUILDING.minZ - 1.5 &&
      z <= LAB_PSI_BUILDING.maxZ + 2.5) ||
    (x >= LAB_PSI_ANNEX_BUILDING.minX - 2.5 &&
      x <= LAB_PSI_ANNEX_BUILDING.maxX + 3.5 &&
      z >= LAB_PSI_ANNEX_BUILDING.minZ - 1.5 &&
      z <= LAB_PSI_ANNEX_BUILDING.maxZ + 1.0)
  ) {
    return 'Lab PSI — Pusat Sistem Informasi';
  }
  if (
    x >= GEDUNG_DITSINTEK.minX - 1.5 &&
    x <= GEDUNG_DITSINTEK.maxX + 1.5 &&
    z >= GEDUNG_DITSINTEK.minZ - 1.5 &&
    z <= GEDUNG_DITSINTEK.maxZ + 1.5
  ) {
    return 'Gedung Ditsintek';
  }
  if (z >= S(44.0)) return 'Gerbang Fasilkom-TI';
  return 'Jalan Kampus';
}

export function formatSurveyLabel(answer: SurveyAnswer): string {
  if (answer === 'ya_selalu') return 'Ya, selalu merapikan sebelum pergi';
  if (answer === 'kadang') return 'Kadang-kadang / akan berusaha lebih rutin';
  if (answer === 'belum') return 'Belum terbiasa';
  return 'Tidak diisi';
}

export function formatReflectionReport(params: {
  responsibilityScore: number;
  cleanlinessScore: number;
  grade: GradeInfo;
  completedSpots: number;
  totalSpots: number;
  streakBonuses: number;
  choices: ChapterChoiceRecord[];
  preSurvey: SurveyAnswer;
  postSurvey: SurveyAnswer;
  reflections: ReflectionAnswers;
}): string {
  const {
    responsibilityScore,
    cleanlinessScore,
    grade,
    completedSpots,
    totalSpots,
    streakBonuses,
    choices,
    preSurvey,
    postSurvey,
    reflections,
  } = params;

  const choiceLines = choices.map(
    (c, idx) =>
      `  ${idx + 1}. ${c.chapterTitle} (${c.zoneLabel}): Pilihan ${c.choiceId} (${
        c.scoreDelta >= 0 ? '+' : ''
      }${c.scoreDelta} poin) — ${c.reflectionNote}`,
  );

  return [
    '=== LEMBAR HASIL: TINGGALKAN YANG BAIK (Satu Hari di Kampus Raka) ===',
    'Tagline: "Tinggalkan yang Baik, Bukan Sampah."',
    '',
    `Peringkat Akhir     : Grade ${grade.grade} — ${grade.title}`,
    `Skor Tanggung Jawab : ${responsibilityScore}/100`,
    `Kebersihan Kampus   : ${cleanlinessScore}/100`,
    `Spot Beres Tuntas   : ${completedSpots}/${totalSpots} (${streakBonuses}x Beres Sekaligus)`,
    '',
    '--- Ringkasan Cerita & Pilihan Per Bab ---',
    ...(choiceLines.length > 0 ? choiceLines : ['  Belum ada pilihan tercatat.']),
    '',
    '--- Survei Kesadaran (Sebelum & Sesudah) ---',
    `Sebelum bermain : ${formatSurveyLabel(preSurvey)}`,
    `Setelah bermain : ${formatSurveyLabel(postSurvey)}`,
    '',
    '--- Lembar Refleksi Personal ---',
    '1. Apa yang kamu rasakan saat membereskan tempat yang ditinggalkan orang lain?',
    `   Jawaban: ${reflections.feelingOthersTrash.trim() || '(belum diisi)'}`,
    '2. Apa satu kebiasaan merapikan tempat yang akan kamu ubah?',
    `   Jawaban: ${reflections.habitToChange.trim() || '(belum diisi)'}`,
    '3. Kenapa kebersihan dan kerapian fasilitas bersama adalah tanggung jawab pengguna?',
    `   Jawaban: ${reflections.whyUserResponsibility.trim() || '(belum diisi)'}`,
    '',
    REAL_WORLD_CHALLENGE_TEXT,
  ].join('\n');
}

export interface ResolvedWaypointResult {
  nextIndex: number;
  target: { x: number; z: number; label: string };
  isFinalGoal: boolean;
  isOffRoadReentry?: boolean;
}

interface RoadGraphNode {
  id: string;
  x: number;
  z: number;
  label: string;
}

const CAMPUS_ROAD_NODES: readonly RoadGraphNode[] = [
  // 5a Jalan Utama (X = S(-9.0) = -15.75) — routes cleanly through West pedestrian gap of Palang Ditsintek (X = -21.52)
  { id: 'jl_univ_gate', x: S(-9.0), z: S(51.0), label: 'Zebra Cross Gerbang Masuk' },
  { id: 'gate_south', x: S(-9.0), z: S(46.65), label: 'Gerbang Masuk (Jalan Utama)' },
  { id: 'utama_corridor', x: S(-9.0), z: S(36.0), label: 'Jalan Utama (Koridor B–A)' },
  { id: 'utama_south', x: S(-9.0), z: S(24.0), label: 'Persimpangan Melintang Selatan' },
  { id: 'ditsintek_ped_s', x: -21.52, z: 37.8, label: 'Celah Pejalan Kaki Palang Ditsintek' },
  { id: 'ditsintek_ped_n', x: -21.52, z: 31.8, label: 'Celah Pejalan Kaki Palang Ditsintek' },
  { id: 'utama_mid_s', x: S(-9.0), z: S(12.0), label: 'Jalan Utama (Barat Ditsintek)' },
  { id: 'utama_cd', x: S(-9.0), z: S(0.4), label: 'Jalan Utama (Tengah)' },
  { id: 'utama_mid_n', x: S(-9.0), z: S(-10.5), label: 'Jalan Utama (Barat Gedung E)' },
  { id: 'utama_north', x: S(-9.0), z: S(-22.0), label: 'Ujung Utara Jalan Utama' },
  // 5b Jalan Melintang Selatan (Z = S(24.0) = +42.0)
  { id: 'south_w', x: S(-1.0), z: S(24.0), label: 'Jalan Melintang Selatan' },
  { id: 'mid_south', x: S(6.5), z: S(24.0), label: 'Masuk Jalan Tengah Blok' },
  { id: 'south_e', x: S(16.0), z: S(24.0), label: 'Jalan Melintang Selatan' },
  { id: 'east_south', x: S(26.0), z: S(24.0), label: 'Persimpangan Jalan Sisi Timur' },
  // 5c Jalan Tengah Blok (X = S(6.5) = +11.38)
  { id: 'mid_s', x: S(6.5), z: S(12.0), label: 'Jalan Tengah Blok' },
  { id: 'mid_cd', x: S(6.5), z: S(0.4), label: 'Jalan Tengah Blok (Koridor C–D)' },
  { id: 'mid_n', x: S(6.5), z: S(-12.0), label: 'Jalan Tengah Blok' },
  { id: 'mid_north', x: S(6.5), z: S(-22.0), label: 'Persimpangan Melintang Utara' },
  // 5e Jalan Melintang Utara (Z = S(-22.0))
  { id: 'north_w', x: S(-1.0), z: S(-22.0), label: 'Jalan Melintang Utara' },
  { id: 'north_e', x: S(16.0), z: S(-22.0), label: 'Jalan Melintang Utara' },
  { id: 'east_north', x: S(26.0), z: S(-22.0), label: 'Persimpangan Melintang Utara–Timur' },
  // 5d Jalan Sisi Timur (X = S(26.0))
  { id: 'east_pendopo_s', x: S(26.0), z: S(37.5), label: 'Jalan Sisi Timur (Pendopo)' },
  { id: 'east_pendopo_n', x: S(26.0), z: S(32.0), label: 'Masuk Taman Pendopo' },
  { id: 'east_s', x: S(26.0), z: S(12.0), label: 'Jalan Sisi Timur (Timur Gedung C)' },
  { id: 'east_cd', x: S(26.0), z: S(0.4), label: 'Jalan Sisi Timur (Koridor C–D)' },
  { id: 'east_n', x: S(26.0), z: S(-12.0), label: 'Jalan Sisi Timur (Timur Gedung D)' },
  { id: 'east_park_s', x: S(26.0), z: S(-31.5), label: 'Akses Parkiran Mahasiswa' },
  { id: 'east_park', x: S(26.0), z: S(-37.5), label: 'Parkiran Mahasiswa' },
  { id: 'east_kantin', x: S(26.0), z: S(-43.5), label: 'Akses Teras Kantin Ten' },
  // Plaza Keramik Gedung A & Open plaza connectors (routed cleanly around Flagpole at 4.15, 73.1)
  { id: 'utama_gedung_a', x: S(-9.0), z: S(43.2), label: 'Masuk Plaza Keramik Gedung A' },
  { id: 'gedung_a_plaza_sw', x: S(-0.85), z: S(43.2), label: 'Plaza Keramik Depan Gedung A' },
  { id: 'gedung_a_plaza_se', x: S(6.6), z: S(43.2), label: 'Plaza Keramik Depan Gedung A' },
  { id: 'gedung_a_se_corner', x: S(11.3), z: S(42.6), label: 'Plaza Keramik Sisi Gedung A' },
  { id: 'gedung_a_east_mid', x: S(11.3), z: S(33.5), label: 'Plaza Keramik Samping Gedung A' },
  { id: 'gedung_a_ne_corner', x: S(11.3), z: S(24.0), label: 'Persimpangan Melintang Selatan' },
  { id: 'front_east', x: S(4.0), z: S(46.65), label: 'Trotoar Depan Gedung A' },
  { id: 'front_west', x: S(-20.0), z: S(46.65), label: 'Trotoar Depan Gedung B' },
  { id: 'plaza_north', x: S(17.1), z: S(30.6), label: 'Utara Plaza & Beringin' },
  { id: 'cd_door_approach', x: S(11.4), z: S(0.4), label: 'Koridor Penghubung C–D' },
  { id: 'cd_mid', x: S(18.0), z: S(0.4), label: 'Koridor Penghubung C–D' },
  { id: 'west_south', x: S(-18.0), z: S(22.0), label: 'Akses Barat (Utara Musholla)' },
  { id: 'west_north', x: S(-18.0), z: S(-22.0), label: 'Akses Barat (Utara USU Press)' },
  { id: 'front_far_west', x: S(-49.0), z: S(46.65), label: 'Trotoar Barat Parkiran Mobil' },
  { id: 'west_corridor_s', x: S(-35.5), z: S(22.0), label: 'Akses Barat Selatan' },
  { id: 'west_corridor_n', x: S(-35.5), z: S(-22.0), label: 'Akses Barat Utara' },
  { id: 'west_between_b_car', x: S(-27.9), z: S(22.0), label: 'Akses Barat Gedung B' },
  // Chapter destinations
  { id: 'kantin_meja4', x: S(12.5), z: S(-45.5), label: 'Teras Kantin Ten · Meja 4' },
  { id: 'pendopo_nadia', x: S(30.2), z: S(37.5), label: 'Pendopo · Temui Nadia' },
  { id: 'gedung_d_door', x: GEDUNG_D_CLASS_GOAL.x, z: GEDUNG_D_CLASS_GOAL.z, label: 'Pintu Ruang Kelas D-101' },
];

const CAMPUS_ROAD_EDGES: ReadonlyArray<[string, string]> = [
  ['jl_univ_gate', 'gate_south'],
  ['gate_south', 'utama_gedung_a'],
  ['utama_gedung_a', 'utama_corridor'],
  ['utama_corridor', 'utama_south'],
  ['utama_south', 'ditsintek_ped_s'],
  ['ditsintek_ped_s', 'ditsintek_ped_n'],
  ['ditsintek_ped_n', 'utama_mid_s'],
  ['utama_mid_s', 'utama_cd'],
  ['utama_cd', 'utama_mid_n'],
  ['utama_mid_n', 'utama_north'],
  ['gate_south', 'front_east'],
  ['gate_south', 'front_west'],
  ['front_west', 'front_far_west'],
  ['front_far_west', 'west_corridor_s'],
  ['west_corridor_s', 'west_between_b_car'],
  ['west_between_b_car', 'west_south'],
  ['west_corridor_s', 'west_corridor_n'],
  ['west_corridor_n', 'west_north'],
  // Plaza Keramik Gedung A loop (South & East ceramic plaza around Flagpole & connecting to Checker Plaza)
  ['utama_gedung_a', 'gedung_a_plaza_sw'],
  ['gedung_a_plaza_sw', 'gedung_a_plaza_se'],
  ['gedung_a_plaza_se', 'gedung_a_se_corner'],
  ['gedung_a_se_corner', 'gedung_a_east_mid'],
  ['gedung_a_east_mid', 'gedung_a_ne_corner'],
  ['gedung_a_ne_corner', 'mid_south'],
  ['gedung_a_ne_corner', 'south_e'],
  ['gedung_a_east_mid', 'plaza_north'],
  ['plaza_north', 'south_e'],
  ['plaza_north', 'east_pendopo_n'],
  ['utama_south', 'south_w'],
  ['south_w', 'mid_south'],
  ['mid_south', 'south_e'],
  ['south_e', 'east_south'],
  ['utama_south', 'west_south'],
  ['utama_north', 'west_north'],
  ['mid_south', 'mid_s'],
  ['mid_s', 'mid_cd'],
  ['mid_cd', 'mid_n'],
  ['mid_n', 'mid_north'],
  ['mid_cd', 'cd_door_approach'],
  ['cd_door_approach', 'gedung_d_door'],
  ['cd_door_approach', 'cd_mid'],
  ['cd_mid', 'east_cd'],
  ['utama_north', 'north_w'],
  ['north_w', 'mid_north'],
  ['mid_north', 'north_e'],
  ['north_e', 'east_north'],
  ['east_pendopo_s', 'east_pendopo_n'],
  ['east_pendopo_n', 'east_south'],
  ['east_south', 'east_s'],
  ['east_s', 'east_cd'],
  ['east_cd', 'east_n'],
  ['east_n', 'east_north'],
  ['east_north', 'east_park_s'],
  ['east_park_s', 'east_park'],
  ['east_park', 'east_kantin'],
  ['east_kantin', 'kantin_meja4'],
  ['east_pendopo_n', 'pendopo_nadia'],
  ['east_pendopo_s', 'pendopo_nadia'],
];

const ROAD_NODE_BY_ID = new Map<string, RoadGraphNode>(
  CAMPUS_ROAD_NODES.map((n) => [n.id, n]),
);

const ROAD_ADJ = new Map<string, Array<{ id: string; cost: number }>>();
for (const n of CAMPUS_ROAD_NODES) {
  ROAD_ADJ.set(n.id, []);
}
for (const [aId, bId] of CAMPUS_ROAD_EDGES) {
  const a = ROAD_NODE_BY_ID.get(aId);
  const b = ROAD_NODE_BY_ID.get(bId);
  if (!a || !b) continue;
  const cost = Math.hypot(b.x - a.x, b.z - a.z);
  ROAD_ADJ.get(aId)!.push({ id: bId, cost });
  ROAD_ADJ.get(bId)!.push({ id: aId, cost });
}

function computeRoadDistancesToGoal(goalId: string): Map<string, number> {
  const dist = new Map<string, number>();
  const visited = new Set<string>();
  for (const n of CAMPUS_ROAD_NODES) {
    dist.set(n.id, Infinity);
  }
  dist.set(goalId, 0);

  for (let iter = 0; iter < CAMPUS_ROAD_NODES.length; iter++) {
    let bestId: string | null = null;
    let bestVal = Infinity;
    for (const [id, d] of dist.entries()) {
      if (!visited.has(id) && d < bestVal) {
        bestVal = d;
        bestId = id;
      }
    }
    if (!bestId || bestVal === Infinity) break;
    visited.add(bestId);
    for (const edge of ROAD_ADJ.get(bestId) ?? []) {
      const nd = bestVal + edge.cost;
      if (nd < (dist.get(edge.id) ?? Infinity)) {
        dist.set(edge.id, nd);
      }
    }
  }
  return dist;
}

const NODE_DIST_CACHE = new Map<string, Map<string, number>>();

function getRoadDistancesToNode(targetNodeId: string): Map<string, number> {
  const cached = NODE_DIST_CACHE.get(targetNodeId);
  if (cached) return cached;
  const dist = computeRoadDistancesToGoal(targetNodeId);
  NODE_DIST_CACHE.set(targetNodeId, dist);
  return dist;
}

function findNearestRoadNodeId(x: number, z: number): string {
  let bestId = CAMPUS_ROAD_NODES[0].id;
  let bestDistSq = Infinity;
  for (let i = 0; i < CAMPUS_ROAD_NODES.length; i++) {
    const n = CAMPUS_ROAD_NODES[i];
    const dSq = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestId = n.id;
    }
  }
  return bestId;
}

function segmentIntersectsBox2D(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  box: BoxObstacle,
  margin: number,
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  const minX = box.minX - margin;
  const maxX = box.maxX + margin;
  const minZ = box.minZ - margin;
  const maxZ = box.maxZ + margin;

  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (ax < minX || ax > maxX) return false;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - ax) * inv;
    let t2 = (maxX - ax) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  if (Math.abs(dz) < 1e-8) {
    if (az < minZ || az > maxZ) return false;
  } else {
    const inv = 1 / dz;
    let t1 = (minZ - az) * inv;
    let t2 = (maxZ - az) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }

  // Ignore grazing touch strictly at the very start/end points (e.g. standing near a wall corner)
  return tMax > 0.04 && tMin < 0.96;
}

function segmentIntersectsCircle2D(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  r: number,
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return false;
  const t = Math.max(0.05, Math.min(0.95, ((cx - ax) * dx + (cz - az) * dz) / lenSq));
  const px = ax + dx * t;
  const pz = az + dz * t;
  const distSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
  return distSq < r * r;
}

export function hasClearPathToPoint(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  blockingBoxes?: ReadonlyArray<BoxObstacle>,
  blockingCircles?: ReadonlyArray<CircleObstacle>,
): boolean {
  if (blockingBoxes) {
    for (let i = 0; i < blockingBoxes.length; i++) {
      const b = blockingBoxes[i];
      if (b.id.startsWith('desk_') || b.id === 'teacher_desk') continue;
      if (segmentIntersectsBox2D(ax, az, bx, bz, b, 0.36)) {
        return false;
      }
    }
  }
  if (blockingCircles) {
    for (let i = 0; i < blockingCircles.length; i++) {
      const c = blockingCircles[i];
      // Treat large landmark obstacles (giant Beringin bench, turtle pond) and Pendopo corner pillars as route-blocking
      const isPendopoPillar = c.id.startsWith('pendopo_p');
      if (c.r < 1.5 && !isPendopoPillar) continue;
      if (segmentIntersectsCircle2D(ax, az, bx, bz, c.x, c.z, c.r + (isPendopoPillar ? 0.52 : 0.35))) {
        return false;
      }
    }
  }
  return true;
}

export function isOnCampusRoadNetwork(x: number, z: number): boolean {
  // 5a Jalan Utama
  if (x >= S(-13.2) && x <= S(-4.8) && z >= S(-36.5) && z <= S(50.5)) return true;
  // 5b Jalan Melintang Selatan + open south-central paved plaza
  if (x >= S(-13.2) && x <= S(30.0) && z >= S(20.5) && z <= S(27.5)) return true;
  // 5c Jalan Tengah Blok
  if (x >= S(3.6) && x <= S(9.4) && z >= S(-24.8) && z <= S(26.8)) return true;
  // 5d Jalan Sisi Timur
  if (x >= S(23.0) && x <= S(29.2) && z >= S(-44.8) && z <= S(39.0)) return true;
  // 5e Jalan Melintang Utara
  if (x >= S(-12.8) && x <= S(29.5) && z >= S(-25.2) && z <= S(-19.0)) return true;
  // C-D & Ditsintek-E crosswalk connectors
  if (x >= S(-6.0) && x <= S(29.0) && z >= S(-1.8) && z <= S(2.4)) return true;
  // Kantin Ten terrace aisle
  if (x >= S(8.0) && x <= S(29.0) && z >= S(-46.8) && z <= S(-41.5)) return true;
  // Pendopo entry pad
  if (x >= S(24.5) && x <= S(34.5) && z >= S(31.0) && z <= S(41.5)) return true;
  // Plaza Keramik Gedung A (South & East ceramic courtyard corridors)
  if (
    x >= GEDUNG_A_CERAMIC_PLAZA.southWing.minX - 0.5 &&
    x <= GEDUNG_A_CERAMIC_PLAZA.southWing.maxX + 0.5 &&
    z >= GEDUNG_A_CERAMIC_PLAZA.southWing.minZ - 0.5 &&
    z <= GEDUNG_A_CERAMIC_PLAZA.southWing.maxZ + 0.5
  ) {
    return true;
  }
  if (
    x >= GEDUNG_A_CERAMIC_PLAZA.eastWing.minX - 0.5 &&
    x <= GEDUNG_A_CERAMIC_PLAZA.eastWing.maxX + 0.5 &&
    z >= GEDUNG_A_CERAMIC_PLAZA.eastWing.minZ - 0.5 &&
    z <= GEDUNG_A_CERAMIC_PLAZA.eastWing.maxZ + 0.5
  ) {
    return true;
  }
  // Gedung D front corridor & classroom doorway apron
  if (
    x >= CLASSROOM_BOUNDS.minX - 1.0 &&
    x <= CLASSROOM_BOUNDS.maxX + 1.0 &&
    z >= CLASSROOM_BOUNDS.maxZ - 0.5 &&
    z <= S(2.4)
  ) {
    return true;
  }
  // Jalan Akses Paving Pejalan Kaki (Belakang Ditsintek, Depan Lab PSI & Lingkar Kolam Kura-Kura)
  for (const way of PEDESTRIAN_ACCESS_WAYS) {
    if (x >= way.minX - 0.4 && x <= way.maxX + 0.4 && z >= way.minZ - 0.4 && z <= way.maxZ + 0.4) {
      return true;
    }
  }
  return false;
}

/**
 * Resolves the active road-following waypoint along an inter-chapter route with
 * STRICT SEQUENTIAL (+1) advancement only when the player physically reaches within
 * `advanceRadius` (default WAYPOINT_ADVANCE_RADIUS = 5.2m) of the current active waypoint.
 * Deviating off-road or into a parallel corridor NEVER skips unvisited waypoints;
 * if a building/large obstacle blocks the straight line to the current active waypoint,
 * it guides the player around the obstacle via the nearest unobstructed road node
 * leading back to the current active waypoint.
 */
export function resolveRouteWaypoint(
  _routeKey: 'prologue' | 'chapter2' | 'chapter3',
  route: ReadonlyArray<{ x: number; z: number; label: string }>,
  playerX: number,
  playerZ: number,
  currentIndex: number,
  advanceRadius = WAYPOINT_ADVANCE_RADIUS,
  blockingBoxes?: ReadonlyArray<BoxObstacle>,
  blockingCircles?: ReadonlyArray<CircleObstacle>,
): ResolvedWaypointResult {
  const lastIdx = route.length - 1;
  let idx = Math.max(0, Math.min(currentIndex, lastIdx));

  // STRICT SEQUENTIAL ADVANCEMENT: only advance by +1 when player is genuinely close to the CURRENT active waypoint
  if (idx < lastIdx) {
    const distToActive = Math.hypot(route[idx].x - playerX, route[idx].z - playerZ);
    if (distToActive <= advanceRadius) {
      idx = idx + 1;
    }
  }

  const activeWp = route[idx];
  const isFinalGoal = idx === lastIdx;

  // Obstacle-aware routing back to `activeWp` ONLY (never skipping `idx` to a future waypoint!):
  if (blockingBoxes && blockingBoxes.length > 0) {
    const onRoad = isOnCampusRoadNetwork(playerX, playerZ);
    const clearToActive = hasClearPathToPoint(
      playerX,
      playerZ,
      activeWp.x,
      activeWp.z,
      blockingBoxes,
      blockingCircles,
    );

    if (!clearToActive) {
      const targetNodeId = findNearestRoadNodeId(activeWp.x, activeWp.z);
      const distsToActive = getRoadDistancesToNode(targetNodeId);

      let bestNode: RoadGraphNode | null = null;
      let bestScore = Infinity;

      for (let i = 0; i < CAMPUS_ROAD_NODES.length; i++) {
        const node = CAMPUS_ROAD_NODES[i];
        const dPlayer = Math.hypot(node.x - playerX, node.z - playerZ);
        // Skip nodes only once we are right on top of them (<0.42m) so doorway/gap & building-corner turns finish cleanly before switching
        if (dPlayer < 0.42 && node.id !== targetNodeId) continue;
        if (
          !hasClearPathToPoint(
            playerX,
            playerZ,
            node.x,
            node.z,
            blockingBoxes,
            blockingCircles,
          )
        ) {
          continue;
        }
        const dToActive = distsToActive.get(node.id) ?? 999;
        // Triangle-inequality-preserving shortest path toward the CURRENT active waypoint (zero skipping, zero oscillation)
        const score = dPlayer + dToActive * 1.06;
        if (score < bestScore) {
          bestScore = score;
          bestNode = node;
        }
      }

      if (bestNode) {
        return {
          // NEVER jump nextIndex past current idx!
          nextIndex: idx,
          target: {
            x: bestNode.x,
            z: bestNode.z,
            label: !onRoad ? `Kembali ke Jalan · ${bestNode.label}` : bestNode.label,
          },
          isFinalGoal: false,
          isOffRoadReentry: !onRoad,
        };
      }
    }
  }

  return {
    nextIndex: idx,
    target: activeWp,
    isFinalGoal,
    isOffRoadReentry: false,
  };
}

// === DRAINAGE DITCH (PARIT) CONTINUOUS WATER FLOW HELPERS ===
// Unidirectional calm drainage flow: West -> East (+X), continuous in world-space across
// parit_kiri -> gorong_gorong_gerbang -> parit_kanan.
export const DITCH_WATER_FLOW_DIRECTION = 1 as const; // +1 = Barat -> Timur (+X)
export const DITCH_WATER_FLOW_SPEED = 0.56; // m/s — calm, natural drainage current
export const DITCH_WATER_TILE_WORLD_LENGTH = 5.4; // meters per seamless world-space texture cycle

/**
 * Advances ditch water animation time while respecting prefers-reduced-motion.
 */
export function advanceDitchWaterTime(
  currentFlowTimeSec: number,
  dtSec: number,
  prefersReducedMotion: boolean,
): number {
  if (prefersReducedMotion) return currentFlowTimeSec;
  const clampedDt = Math.max(0, Math.min(dtSec, 0.1));
  return currentFlowTimeSec + clampedDt;
}

/**
 * Computes the world-space flowing U coordinate for any X position along the southern ditch.
 * Using world X guarantees identical ripple scale and continuous phase across all segments
 * including water entering and emerging from the Gate Awal culvert (no jumps or seams).
 */
export function computeDitchWaterWorldU(worldX: number, flowTimeSec: number): number {
  return (
    (worldX - DITCH_WATER_FLOW_DIRECTION * DITCH_WATER_FLOW_SPEED * flowTimeSec) /
    DITCH_WATER_TILE_WORLD_LENGTH
  );
}



