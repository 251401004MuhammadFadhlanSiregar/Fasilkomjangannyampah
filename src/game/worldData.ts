import type {
  BoxObstacle,
  CircleObstacle,
  DropTargetSpec,
  GeneralBinSpec,
  ReturnItemSpec,
  SpotSpec,
  TidyTaskSpec,
  TrashItemSpec,
  WipeTaskSpec,
} from './types';

// Uniform campus architectural scale factor (1.75x of original base layout -> 203m x 203m)
// so 4-story buildings, doors, windows, canopies, roads, plaza, pendopo, and parking lots
// feel genuinely human-scaled (~1.65m characters).
export const WORLD_SCALE = 1.75;

// Deterministic coordinate scaler (2 decimal precision to avoid floating-point noise in maps/tests)
export function S(v: number): number {
  return Math.round(v * WORLD_SCALE * 100) / 100;
}

// Playable campus bounds: X and Z span [-101.5, +101.5] (203m x 203m)
// True Satellite Orientation of Fasilkom-TI USU (South = +Z Jl. Universitas, North = -Z Kantin Ten, West = -X, East = +X Jl. Alumni):
//   SOUTH (+Z)        : Jl. Universitas, GATE AWAL (portal parkir + dinding bata merah "Fasilkom-TI"),
//                       Gedung B (barat daya), Musholla (tepat utara Gedung B),
//                       Gedung A (tenggara-tengah), Plaza Keramik Gedung A + Tiang Bendera (depan Gedung A)
//                       + Plaza Checker Utama + Pohon Beringin (tengah plaza) + Pendopo + Podium (timur)
//   CENTRAL BLOCK     : Kolom Barat = Gedung Ditsintek (selatan) + Gedung E (utara)
//                       Kolom Timur = Gedung C (selatan, utara Gedung A) + Gedung D (utara Gedung C, Ruang Kelas Bab 3)
//   WEST PERIMETER    : Direktorat Sistem Informasi (barat Ditsintek), Kolam Kura-Kura (barat Gedung E), USU Press / Fotokopi (barat laut)
//   EAST OUTER EDGE   : Jl. Alumni (visual outer street outside playable eastern edge)
//   NORTH (-Z)        : Oktagon (utara Gedung D), Wifi Corner (sisi barat Parkiran), Parkiran Mahasiswa (utara Oktagon),
//                       Kantin Ten / Ten Coffee by Talenta (paling utara, Bab 1)
//   ROAD NETWORK      : 5a Jalan Utama (X=-15.75, dengan Palang Ditsintek di Z=34.4..35.15), 5b Melintang Selatan (Z=+42.0),
//                       5c Jalan Tengah (X=+11.38), 5d Jalan Sisi Timur (X=+45.5), 5e Melintang Utara (Z=-38.5)
export const WORLD_BOUND = S(58); // 101.5m -> 203m x 203m campus

export interface TablePlacement {
  id: string;
  x: number;
  z: number;
  umbrellaColor: number;
}

export interface BenchPlacement {
  id: string;
  x: number;
  z: number;
  rotationY: number;
}

export interface DeskPlacement {
  id: string;
  x: number;
  z: number;
}

export interface TreePlacement {
  id: string;
  x: number;
  z: number;
  scale: number;
  variant: 'pine' | 'round' | 'palm';
}

export interface LampPlacement {
  id: string;
  x: number;
  z: number;
}

export interface BuildingRect {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface ShrubPlacement {
  x: number;
  z: number;
  scale: number;
  kind: 'purple' | 'hedge';
}

export interface PlanterPlacement {
  x: number;
  z: number;
}

// Prologue target: Meja 4 di teras Kantin Ten paling utara (menghadap Parkiran Mahasiswa)
export const PROLOGUE_GOAL = { x: S(12.5), z: S(-45.5) };

// Post-Bab 1 transit target: NPC Nadia di dalam Pendopo (tenggara, timur Gedung A)
export const PENDOPO_NADIA_GOAL = { x: S(30.2), z: S(37.5) };

// Post-Bab 2 transit target: Koridor & Pintu Masuk Ruang Kelas D-101 Gedung D
export const GEDUNG_D_CLASS_GOAL = { x: S(11.4), z: S(-3.6) };

export type StoryRouteKey = 'prologue' | 'chapter2' | 'chapter3';

export interface RouteWaypoint {
  id: string;
  x: number;
  z: number;
  label: string;
}

// Road-following waypoint chains for every inter-chapter journey (never cutting through buildings, hedges, or closed barrier arm!)
export const STORY_ROUTE_WAYPOINTS: Record<StoryRouteKey, RouteWaypoint[]> = {
  prologue: [
    { id: 'wp_p1', x: S(-9.0), z: S(36.0), label: 'Jalan Utama (Koridor B–A)' },
    { id: 'wp_p2', x: S(-9.0), z: S(24.0), label: 'Persimpangan Melintang Selatan' },
    { id: 'wp_p3', x: S(6.5), z: S(24.0), label: 'Masuk Jalan Tengah Blok' },
    { id: 'wp_p4', x: S(6.5), z: S(0.4), label: 'Jalan Tengah Blok' },
    { id: 'wp_p5', x: S(6.5), z: S(-22.0), label: 'Persimpangan Melintang Utara' },
    { id: 'wp_p6', x: S(26.0), z: S(-22.0), label: 'Persimpangan Jalan Sisi Timur' },
    { id: 'wp_p7', x: S(26.0), z: S(-37.5), label: 'Parkiran Mahasiswa' },
    { id: 'wp_p8', x: S(26.0), z: S(-43.5), label: 'Akses Teras Kantin Ten' },
    { id: 'wp_p9', x: PROLOGUE_GOAL.x, z: PROLOGUE_GOAL.z, label: 'Teras Kantin Ten · Meja 4' },
  ],
  chapter2: [
    { id: 'wp_c2_1', x: S(26.0), z: S(-43.5), label: 'Keluar Teras Kantin Ten' },
    { id: 'wp_c2_2', x: S(26.0), z: S(-37.5), label: 'Parkiran Mahasiswa' },
    { id: 'wp_c2_3', x: S(26.0), z: S(-22.0), label: 'Persimpangan Melintang Utara' },
    { id: 'wp_c2_4', x: S(26.0), z: S(0.4), label: 'Jalan Sisi Timur' },
    { id: 'wp_c2_5', x: S(26.0), z: S(24.0), label: 'Persimpangan Melintang Selatan' },
    { id: 'wp_c2_6', x: S(26.0), z: S(32.0), label: 'Masuk Taman Pendopo' },
    { id: 'wp_c2_7', x: PENDOPO_NADIA_GOAL.x, z: PENDOPO_NADIA_GOAL.z, label: 'Pendopo · Temui Nadia' },
  ],
  chapter3: [
    { id: 'wp_c3_1', x: S(26.0), z: S(32.0), label: 'Keluar Pendopo ke Jalan Timur' },
    { id: 'wp_c3_2', x: S(26.0), z: S(24.0), label: 'Persimpangan Melintang Selatan' },
    { id: 'wp_c3_3', x: S(6.5), z: S(24.0), label: 'Masuk Jalan Tengah Blok' },
    { id: 'wp_c3_4', x: S(6.5), z: S(0.4), label: 'Jalan Tengah Blok (Koridor C–D)' },
    { id: 'wp_c3_5', x: S(11.4), z: S(0.4), label: 'Koridor Penghubung Gedung C–D' },
    { id: 'wp_c3_6', x: GEDUNG_D_CLASS_GOAL.x, z: GEDUNG_D_CLASS_GOAL.z, label: 'Pintu Ruang Kelas D-101' },
  ],
};

export interface GuidePavingStrip {
  id: string;
  x: number;
  z: number;
  width: number;
  length: number;
}

const GUIDE_STRIP_BREADTH = 1.75;

// Contrasting terracotta brick pedestrian guide strips laid along the main story route:
// Gerbang -> Jalan Utama -> Melintang Selatan -> Jalan Tengah & Jalan Sisi Timur -> Melintang Utara -> Parkiran -> Kantin Ten -> Pendopo -> Gedung D
export const GUIDE_PAVING_STRIPS: GuidePavingStrip[] = [
  // Gerbang -> Jalan Utama -> Persimpangan Melintang Selatan
  { id: 'gp_gate_main', x: S(-9.0), z: S(36.5), width: GUIDE_STRIP_BREADTH, length: S(26.0) },
  // Jalan Melintang Selatan: Jalan Utama <-> Jalan Tengah <-> Jalan Sisi Timur
  { id: 'gp_south_cross', x: S(8.5), z: S(24.0), width: S(36.2), length: GUIDE_STRIP_BREADTH },
  // Jalan Tengah Blok: Melintang Selatan <-> Melintang Utara
  { id: 'gp_mid_road', x: S(6.5), z: S(1.0), width: GUIDE_STRIP_BREADTH, length: S(47.2) },
  // Spur masuk Koridor C–D -> Pintu Ruang Kelas D-101 Gedung D
  { id: 'gp_gedung_d_cd', x: S(9.0), z: S(0.4), width: S(6.0), length: GUIDE_STRIP_BREADTH },
  { id: 'gp_gedung_d_entry', x: S(11.4), z: S(-1.6), width: GUIDE_STRIP_BREADTH, length: S(4.8) },
  // Jalan Melintang Utara: Jalan Tengah <-> Jalan Sisi Timur
  { id: 'gp_north_cross', x: S(16.25), z: S(-22.0), width: S(20.7), length: GUIDE_STRIP_BREADTH },
  // Jalan Sisi Timur: Pendopo/Plaza <-> Melintang Selatan <-> Melintang Utara <-> Parkiran
  { id: 'gp_east_road', x: S(26.0), z: S(-3.0), width: GUIDE_STRIP_BREADTH, length: S(82.2) },
  // Spur masuk Pendopo
  { id: 'gp_pendopo_entry', x: S(28.1), z: S(37.5), width: S(5.4), length: GUIDE_STRIP_BREADTH },
  // Spur masuk Teras Kantin Ten dari Parkiran Timur ke Meja 4
  { id: 'gp_kantin_east_west', x: S(19.25), z: S(-43.5), width: S(14.7), length: GUIDE_STRIP_BREADTH },
  { id: 'gp_kantin_meja4', x: S(12.5), z: S(-44.5), width: GUIDE_STRIP_BREADTH, length: S(3.2) },
];

// === MAJOR FASILKOM-TI BUILDING FOOTPRINTS (SATELLITE ACCURATE, SCALED 1.75x) ===

// 1. BARIS SELATAN (dekat GATE AWAL & Jl. Universitas — koridor Jalan Utama lebar & lega!)
export const GEDUNG_B: BuildingRect = {
  id: 'gedung_b',
  label: 'GEDUNG B',
  minX: S(-26.5),
  maxX: S(-15.0),
  minZ: S(32.5),
  maxZ: S(44.0),
};

export const MUSALA_BUILDING: BuildingRect = {
  id: 'musala',
  label: 'MUSHOLLA',
  minX: S(-25.2),
  maxX: S(-15.5),
  minZ: S(24.8),
  maxZ: S(30.6),
};

export const GEDUNG_A: BuildingRect = {
  id: 'gedung_a',
  label: 'GEDUNG A',
  minX: S(-3.4),   // -5.95
  maxX: S(8.15),   // +14.26 (center X = +4.155 -> 4.15, width = 20.21m)
  minZ: S(28.35),  // +49.61
  maxZ: S(38.65),  // +67.64 (depth = 18.03m)
};

// Area Plaza Keramik Depan & Samping Gedung A (ubin keramik checker abu-putih menyambung mulus dengan Plaza Checker Utama — bukan jalan aspal)
export const GEDUNG_A_CERAMIC_PLAZA = {
  southWing: { minX: -9.1, maxX: 23.2, minZ: 70.0, maxZ: 78.2 },       // 32.3m x 8.2m = 264.86 m^2
  eastWing: { minX: 16.45, maxX: 23.2, minZ: 46.7, maxZ: 70.0 },       // 6.75m x 23.3m = 157.275 m^2 (total 422.135 m^2)
  southSidewalk: { minX: -5.95, maxX: 16.45, minZ: 67.64, maxZ: 70.0 },
  eastSidewalk: { minX: 14.26, maxX: 16.45, minZ: 49.61, maxZ: 70.0 },
  southBorder: { minX: -9.1, maxX: 45.24, minZ: 78.2, maxZ: 78.75 },
} as const;

export const CHECKER_PLAZA_RECT = {
  minX: 23.2,
  maxX: 45.24,
  minZ: 52.85,
  maxZ: 78.2,
} as const;

export const PLAZA_NORTH_APRON_RECT = {
  minX: 23.2,
  maxX: 45.24,
  minZ: 46.7,
  maxZ: 52.85,
} as const;

// 2. BLOK TENGAH — KOLOM BARAT (Gedung Ditsintek memanjang persegi panjang selatan, Gedung E utara)
export const GEDUNG_DITSINTEK: BuildingRect = {
  id: 'gedung_ditsintek',
  label: 'GEDUNG DITSINTEK',
  minX: S(-5.4),  // -9.45 (sejajar koridor Jalan Utama & celah timur Palang Ditsintek)
  maxX: 6.85,     // +6.85 (lebar barat-timur 16.30m; menyisakan Jalan Tengah Blok terbuka lebar)
  minZ: 26.2,     // +26.20 (kedalaman utara-selatan 8.45m -> rasio memanjang 1.93:1; sela belakang terbuka untuk jalan akses paving)
  maxZ: S(19.8),  // +34.65 (muka selatan sejajar Gedung C & pagar tanaman muka)
};

export const GEDUNG_E: BuildingRect = {
  id: 'gedung_e',
  label: 'GEDUNG E',
  minX: S(-5.4),
  maxX: S(3.8),
  minZ: S(-18.8),
  maxZ: S(-1.2),
};

// 2b. BLOK TENGAH — KOLOM TIMUR (Gedung C selatan di utara Gedung A, Gedung D utara Gedung C)
export const GEDUNG_C: BuildingRect = {
  id: 'gedung_c',
  label: 'GEDUNG C',
  minX: S(9.2),
  maxX: S(22.8),
  minZ: S(2.0),
  maxZ: S(19.8),
};

// 3. SISI BARAT (Direktorat Sistem Informasi barat Ditsintek, Kolam Kura-Kura barat Gedung E, USU Press barat laut)
export const DIREKTORAT_SI_BUILDING: BuildingRect = {
  id: 'direktorat_si',
  label: 'DIREKTORAT SI',
  minX: S(-32.0),
  maxX: S(-16.5),
  minZ: S(3.0),
  maxZ: S(16.5),
};

export const USU_PRESS_BUILDING: BuildingRect = {
  id: 'usu_press',
  label: 'USU Press',
  minX: S(-31.5),
  maxX: S(-19.5),
  minZ: S(-21.5),
  maxZ: S(-13.5),
};

// SATU Kompleks Lab PSI (Pusat Sistem Informasi) di belakang Kolam Kura-Kura & Gazebo (sisi barat)
export const LAB_PSI_BUILDING: BuildingRect = {
  id: 'lab_psi',
  label: 'LAB PSI — PUSAT SISTEM INFORMASI',
  minX: -63.6,
  maxX: -55.2, // lebar 8.40m, muka timur menghadap jalan akses paving & Kolam Kura-Kura
  minZ: -19.2,
  maxZ: 1.6,   // panjang utara-selatan 20.80m, celah selatan 3.65m ke Direktorat SI
};

// Bangunan Pendukung Lab PSI menempel menyatu langsung di ujung utara Lab PSI (satu kompleks institusional, bukan rumah tinggal)
export const LAB_PSI_ANNEX_BUILDING: BuildingRect = {
  id: 'lab_psi_annex',
  label: 'BANGUNAN PENDUKUNG LAB PSI',
  minX: -63.6,
  maxX: -58.0, // lebar 5.60m (celah 2.88m ke USU Press di timur)
  minZ: -33.2,
  maxZ: -19.2, // menempel rapat (flush) ke dinding utara Lab PSI di Z = -19.2
};

// Tempat Duduk Bangku Batu + Meja Batu Beratap Tenda di depan Lab PSI & sisi selatan Kolam Kura-Kura
export interface StoneSeatingSetSpec {
  id: string;
  x: number;
  z: number;
  tableWidth: number;
  tableDepth: number;
  benchSpanZ: number;
}

export const LAB_PSI_SEATING_SPEC = {
  id: 'bangku_batu_psi',
  label: 'Bangku Batu PSI',
  minX: -49.4,
  maxX: -41.6, // lebar 7.80m
  minZ: -4.4,
  maxZ: 1.8,   // kedalaman 6.20m (jarak aman ke Gazebo utara 4.53m, Kolam NE 2.45m, Direktorat SI selatan 3.45m)
  centerX: -45.5,
  centerZ: -1.3,
  canopyHeight: 3.15,
  roofPeakHeight: 4.35,
  sets: [
    { id: 'psi_stone_set_1', x: -47.2, z: -1.3, tableWidth: 1.75, tableDepth: 1.05, benchSpanZ: 2.35 },
    { id: 'psi_stone_set_2', x: -43.8, z: -1.3, tableWidth: 1.75, tableDepth: 1.05, benchSpanZ: 2.35 },
  ] as readonly StoneSeatingSetSpec[],
  poles: [
    { id: 'psi_tent_pole_nw', x: -49.05, z: -4.05 },
    { id: 'psi_tent_pole_ne', x: -41.95, z: -4.05 },
    { id: 'psi_tent_pole_sw', x: -49.05, z: 1.45 },
    { id: 'psi_tent_pole_se', x: -41.95, z: 1.45 },
  ] as readonly { id: string; x: number; z: number }[],
} as const;

// Jalan Akses Paving Blok Pejalan Kaki (NON-ASPAL, tanpa marka jalan/zebra crossing/garis parkir)
export interface PedestrianAccessWay {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  note: string;
}

export const PEDESTRIAN_ACCESS_WAYS: readonly PedestrianAccessWay[] = [
  {
    id: 'paving_belakang_ditsintek',
    label: 'Jalan Akses Paving Belakang Ditsintek',
    minX: -9.45,
    maxX: 7.0,
    minZ: 21.8,
    maxZ: 25.4,
    note: 'Sela pejalan kaki paving blok di belakang (utara) Gedung Ditsintek menghubungkan Jalan Utama <-> Jalan Tengah Blok',
  },
  {
    id: 'paving_depan_lab_psi',
    label: 'Jalan Akses Paving Depan Lab PSI',
    minX: -54.0,
    maxX: -50.6,
    minZ: -21.5,
    maxZ: 4.8,
    note: 'Jalur paving blok pejalan kaki di depan muka Lab PSI & Bangunan Pendukung menuju Bangku Batu PSI & Gazebo',
  },
  {
    id: 'paving_hub_kolam_ditsintek',
    label: 'Jalan Akses Paving Lab PSI – Jalan Utama',
    minX: -50.6,
    maxX: -22.4,
    minZ: 2.2,
    maxZ: 4.8,
    note: 'Jalur paving blok penghubung selatan Bangku Batu PSI & Kolam Kura-Kura menuju Jalan Utama (seberang Ditsintek)',
  },
  {
    id: 'paving_lingkar_kolam_utara',
    label: 'Jalan Akses Paving Utara Kolam Kura-Kura',
    minX: -54.0,
    maxX: -22.4,
    minZ: -21.5,
    maxZ: -18.8,
    note: 'Jalur paving blok lingkar utara Kolam Kura-Kura & Gazebo (selatan USU Press) menyambung kembali ke Jalan Utama',
  },
] as const;

// Pos Satpam di barat Parkiran Mahasiswa (tidak menghalangi jalan utama)
export const GUARD_POST: BuildingRect = {
  id: 'pos_satpam',
  label: 'POS SATPAM',
  minX: S(-17.5),
  maxX: S(-14.0),
  minZ: S(-34.2),
  maxZ: S(-31.2),
};

// === PALING UTARA: KANTIN TEN (Ten Coffee by Talenta — Bab 1) ===
export const CANTEEN_STALL = {
  x: S(15.0),
  z: S(-53.8),
  width: S(17.0),
  depth: S(4.2),
};

export const CANTEEN_TABLES: TablePlacement[] = [
  { id: 'ct2', x: S(12.5), z: S(-45.5), umbrellaColor: 0x23272b }, // MEJA 4 (langsung terlihat dari Parkiran Mahasiswa!)
  { id: 'ct1', x: S(18.2), z: S(-45.5), umbrellaColor: 0x7a3b2e }, // Meja Sebelah
  { id: 'ct3', x: S(12.5), z: S(-49.5), umbrellaColor: 0x3e6b34 },
  { id: 'ct4', x: S(18.2), z: S(-49.5), umbrellaColor: 0x5e93b8 },
  { id: 'ct5', x: S(23.2), z: S(-47.5), umbrellaColor: 0xa6533c },
];

const MEJA_4 = CANTEEN_TABLES[0];
const MEJA_SEBELAH = CANTEEN_TABLES[1];

// === TENGGARA (TIMUR GEDUNG A): PLAZA, TIANG BENDERA, PENDOPO, PODIUM, TAMAN LEMPENG BATU & BERINGIN (Bab 2) ===
export const PENDOPO_SPEC = {
  x: S(30.2),
  z: S(37.5),
  width: S(8.4),
  depth: S(7.6),
};

// Tiang Bendera tepat di depan Gedung A (sejajar sumbu lobi/pintu Gedung A X=4.15) di atas plaza keramik
export const FLAGPOLE_SPEC = {
  x: 4.15,
  z: 73.1,
};

export const PODIUM_SPEC = {
  minX: S(26.2),
  maxX: S(34.2),
  minZ: S(42.0),
  maxZ: S(44.5),
};

// Pohon Beringin di tengah Plaza Checker (area eks tiang bendera) dengan bangku melingkar
export const BERINGIN_SPEC = {
  x: 34.4,
  z: 65.2,
  trunkRadius: 2.1,
  benchRadius: 3.8,
};

// Front red brick "Fasilkom-TI" sign wall facing Jl. Universitas in front of Plaza & Pendopo
export const FASILKOM_SIGN_WALL = {
  x: S(24.8),
  z: S(46.8),
  width: S(9.6),
  depth: S(1.2),
};

// Kolam Kura-Kura + Gazebo on WEST side of Gedung E (exact satellite position between Direktorat SI & USU Press)
export const GARDEN_POND = {
  x: S(-20.5),
  z: S(-6.5),
  radius: S(3.4),
};

export const GAZEBO_SPEC = {
  x: S(-26.2),
  z: S(-6.5),
  size: S(2.8),
};

// Oktagon tepat di UTARA Gedung D, Wifi Corner di sisi BARAT Parkiran Mahasiswa!
export const OCTAGON_SPEC = {
  x: S(16.0),
  z: S(-28.0),
  radius: S(3.0),
};

export const WIFI_CORNER_SPEC = {
  x: S(1.2),
  z: S(-32.8),
  width: S(6.4),
  depth: S(4.4),
};

// Car Parking Canopy on WEST side beside Gedung B
export const CAR_PARKING_CANOPY = {
  minX: S(-40.5),
  maxX: S(-28.5),
  minZ: S(33.0),
  maxZ: S(43.0),
};

// Parkiran Mahasiswa (utara Oktagon, selatan Kantin Ten — lorong jalan kaki lebar menuju Kantin Ten)
export const MOTORCYCLE_ROWS: Array<{
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  count: number;
  facingZ: 1 | -1;
}> = [
  { id: 'mr1', minX: S(7.0), maxX: S(12.2), minZ: S(-35.6), maxZ: S(-34.0), count: 8, facingZ: 1 },
  { id: 'mr2', minX: S(7.0), maxX: S(12.2), minZ: S(-41.6), maxZ: S(-40.0), count: 8, facingZ: -1 },
  { id: 'mr3', minX: S(16.2), maxX: S(21.4), minZ: S(-35.6), maxZ: S(-34.0), count: 8, facingZ: 1 },
  { id: 'mr4', minX: S(16.2), maxX: S(21.4), minZ: S(-41.6), maxZ: S(-40.0), count: 8, facingZ: -1 },
];

// Benches in Taman Lempeng Batu right north of Pendopo (Bab 2 Spot 1)
export const GARDEN_BENCHES: BenchPlacement[] = [
  { id: 'gb1', x: S(31.2), z: S(30.0), rotationY: Math.PI * 0.12 },
  { id: 'gb2', x: S(36.2), z: S(30.8), rotationY: -Math.PI * 0.18 },
];

const BENCH_1 = GARDEN_BENCHES[0];
const BENCH_2 = GARDEN_BENCHES[1];

// === ZONE 3: GEDUNG D (Kolom Timur Utara — 3-Story L-Wings + Enterable Ground-Floor Ruang Kelas D-101) ===
export const CLASSROOM_BOUNDS = {
  minX: S(9.4),    // 16.45
  maxX: S(19.4),   // 33.95 (width 17.5m)
  minZ: S(-13.8),  // -24.15
  maxZ: S(-4.6),   // -8.05 (depth 16.1m)
  floorY: 0.08,
  wallHeight: 4.15,
};

export const GEDUNG_D_BACK_WING: BuildingRect = {
  id: 'gedung_d_back',
  label: 'GEDUNG D',
  minX: S(9.4),
  maxX: S(22.8),
  minZ: S(-18.8),
  maxZ: S(-13.8),
};

export const GEDUNG_D_EAST_WING: BuildingRect = {
  id: 'gedung_d_east',
  label: 'GEDUNG D',
  minX: S(19.4),
  maxX: S(22.8),
  minZ: S(-13.8),
  maxZ: S(-4.6),
};

// Spacious student desks inside Ruang Kelas D-101 (facing East whiteboard wall at X = CLASSROOM_BOUNDS.maxX)
export const CLASSROOM_DESKS: DeskPlacement[] = [
  { id: 'cd1', x: 21.4, z: -20.2 },
  { id: 'cd2', x: 21.4, z: -16.1 },
  { id: 'cd3', x: 21.4, z: -12.0 },
  { id: 'cd4', x: 26.0, z: -20.2 },
  { id: 'cd5', x: 26.0, z: -16.1 },
  { id: 'cd6', x: 26.0, z: -12.0 },
];

// Lecturer desk near East whiteboard wall (generous walkable aisle at X = TEACHER_DESK.x + 1.3 = 32.4 to reach whiteboard at 33.7)
export const TEACHER_DESK = { x: 31.1, z: -16.1 };

// === 6 CAMPUS SPOTS (2 per chapter, mechanics/IDs/scoring unchanged) ===
export const CAMPUS_SPOTS: SpotSpec[] = [
  {
    id: 'spot_k1',
    missionIndex: 0,
    zone: 'kantin',
    name: 'Meja 4 (Kantin Ten)',
    x: MEJA_4.x,
    z: MEJA_4.z,
    radius: 6.2,
  },
  {
    id: 'spot_k2',
    missionIndex: 0,
    zone: 'kantin',
    name: 'Meja Sebelah (Kantin Ten)',
    x: MEJA_SEBELAH.x,
    z: MEJA_SEBELAH.z,
    radius: 6.2,
  },
  {
    id: 'spot_t1',
    missionIndex: 1,
    zone: 'taman',
    name: 'Pendopo & Taman Lempeng Batu',
    x: PENDOPO_SPEC.x,
    z: S(34.0),
    radius: 16.0,
  },
  {
    id: 'spot_t2',
    missionIndex: 1,
    zone: 'taman',
    name: 'Bangku Melingkar Beringin',
    x: BERINGIN_SPEC.x,
    z: BERINGIN_SPEC.z,
    radius: 10.5,
  },
  {
    id: 'spot_c1',
    missionIndex: 2,
    zone: 'kelas',
    name: 'Deret Meja Belakang (Ruang D-101)',
    x: 23.7,
    z: -16.1,
    radius: 8.6,
  },
  {
    id: 'spot_c2',
    missionIndex: 2,
    zone: 'kelas',
    name: 'Meja Dosen & Papan Tulis (D-101)',
    x: TEACHER_DESK.x,
    z: TEACHER_DESK.z,
    radius: 6.8,
  },
];

// === 8 GENERAL GREEN TRASH BINS (Kantin Ten, Pendopo/Taman, Gedung D, Gate/Jalan Utama) ===
export const GENERAL_BINS: GeneralBinSpec[] = [
  { id: 'bin_kantin_1', zone: 'kantin', x: MEJA_4.x - 3.8, z: MEJA_4.z, rotationY: Math.PI * 0.5 },
  { id: 'bin_kantin_2', zone: 'kantin', x: MEJA_SEBELAH.x + 3.8, z: MEJA_SEBELAH.z, rotationY: -Math.PI * 0.5 },
  { id: 'bin_taman_1', zone: 'taman', x: S(23.6), z: S(33.2), rotationY: Math.PI * 0.3 },
  { id: 'bin_taman_2', zone: 'taman', x: S(15.2), z: S(32.8), rotationY: Math.PI * 0.15 },
  { id: 'bin_kelas_1', zone: 'kelas', x: 18.2, z: -19.8, rotationY: Math.PI * 0.5 },
  { id: 'bin_kelas_2', zone: 'kelas', x: 24.8, z: -6.8, rotationY: 0 },
  { id: 'bin_gate_1', zone: 'taman', x: S(5.25), z: S(44.3), rotationY: 0 },
  { id: 'bin_gate_2', zone: 'taman', x: S(-18.5), z: S(44.55), rotationY: 0 },
];

// === 5 DROP TARGETS (Tray Rack at Kantin Ten + Lost-Found Boxes & Owner) ===
export const DROP_TARGETS: DropTargetSpec[] = [
  {
    id: 'drop_tray_rack',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'tray_rack',
    name: 'Rak Nampan Kantin Ten',
    x: MEJA_4.x - 2.6,
    z: S(-50.2),
    rotationY: Math.PI * 0.2,
  },
  {
    id: 'drop_kantin_owner',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'owner_npc',
    name: 'Pemilik Tumbler',
    x: MEJA_SEBELAH.x + 2.8,
    z: S(-48.2),
    rotationY: -Math.PI * 0.5,
  },
  {
    id: 'drop_kantin_box',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'lost_found_box',
    name: 'Kotak Barang Kantin Ten',
    x: CANTEEN_STALL.x,
    z: S(-51.0),
    rotationY: 0,
  },
  {
    id: 'drop_taman_box',
    missionIndex: 1,
    zone: 'taman',
    kind: 'lost_found_box',
    name: 'Kotak Barang Pendopo',
    x: S(24.4),
    z: S(36.2),
    rotationY: Math.PI * 0.5,
  },
  {
    id: 'drop_kelas_box',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'lost_found_box',
    name: 'Kotak Barang Kelas',
    x: TEACHER_DESK.x - 0.2,
    z: TEACHER_DESK.z + 2.8,
    rotationY: 0,
  },
];

// === 26 TRASH ITEMS (8 Bab 1 + 10 Bab 2 + 8 Bab 3 — exact count & IDs preserved) ===
export const INITIAL_TRASH_ITEMS: TrashItemSpec[] = [
  // Chapter 1: Kantin Ten — Spot K1 (Meja 4, 4 items)
  {
    id: 'm1_1',
    spotId: 'spot_k1',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'food_tissue',
    name: 'Tisu Berminyak',
    x: MEJA_4.x + 0.45,
    y: 0.85,
    z: MEJA_4.z + 0.35,
  },
  {
    id: 'm1_2',
    spotId: 'spot_k1',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'plastic_cup',
    name: 'Gelas Es Teh Bima',
    x: MEJA_4.x - 0.4,
    y: 0.88,
    z: MEJA_4.z - 0.25,
  },
  {
    id: 'm1_3',
    spotId: 'spot_k1',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'plastic_wrapper',
    name: 'Kertas Bungkus Gorengan',
    x: MEJA_4.x + 0.45,
    y: 0.86,
    z: MEJA_4.z - 0.35,
  },
  {
    id: 'm1_4',
    spotId: 'spot_k1',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'dirty_tissue',
    name: 'Tisu & Sedotan Bekas',
    x: MEJA_4.x + 1.45,
    y: 0.14,
    z: MEJA_4.z + 1.3,
  },

  // Chapter 1: Kantin Ten — Spot K2 (Meja Sebelah, 4 items)
  {
    id: 'm1_5',
    spotId: 'spot_k2',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'plastic_bottle',
    name: 'Botol Air Mineral',
    x: MEJA_SEBELAH.x + 0.4,
    y: 0.9,
    z: MEJA_SEBELAH.z + 0.35,
  },
  {
    id: 'm1_6',
    spotId: 'spot_k2',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'food_box',
    name: 'Kotak Makan Kertas',
    x: MEJA_SEBELAH.x - 0.45,
    y: 0.86,
    z: MEJA_SEBELAH.z - 0.25,
  },
  {
    id: 'm1_7',
    spotId: 'spot_k2',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'plastic_cup',
    name: 'Gelas Kopi Kosong',
    x: MEJA_SEBELAH.x + 0.4,
    y: 0.88,
    z: MEJA_SEBELAH.z - 0.35,
  },
  {
    id: 'm1_8',
    spotId: 'spot_k2',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'plastic_wrapper',
    name: 'Bungkus Keripik',
    x: MEJA_SEBELAH.x + 1.35,
    y: 0.16,
    z: MEJA_SEBELAH.z + 1.3,
  },

  // Chapter 2: Pendopo & Taman Lempeng Batu — Spot T1 (5 items)
  {
    id: 'm2_1',
    spotId: 'spot_t1',
    missionIndex: 1,
    zone: 'taman',
    kind: 'plastic_cup',
    name: 'Gelas Kopi (Di Dalam Pendopo)',
    x: PENDOPO_SPEC.x,
    y: 0.28,
    z: PENDOPO_SPEC.z - 2.1,
  },
  {
    id: 'm2_2',
    spotId: 'spot_t1',
    missionIndex: 1,
    zone: 'taman',
    kind: 'plastic_wrapper',
    name: 'Bungkus Snack di Bangku Taman Pendopo',
    x: BENCH_1.x + 0.2,
    y: 0.56,
    z: BENCH_1.z,
    isOthersTrash: true,
  },
  {
    id: 'm2_3',
    spotId: 'spot_t1',
    missionIndex: 1,
    zone: 'taman',
    kind: 'plastic_bottle',
    name: 'Botol Plastik Bekas',
    x: S(33.4),
    y: 0.16,
    z: S(32.0),
    isOthersTrash: true,
  },
  {
    id: 'm2_8',
    spotId: 'spot_t1',
    missionIndex: 1,
    zone: 'taman',
    kind: 'leaf_pile',
    name: 'Kertas & Daun Kering',
    x: BENCH_2.x - 0.35,
    y: 0.56,
    z: BENCH_2.z,
  },
  {
    id: 'm2_9',
    spotId: 'spot_t1',
    missionIndex: 1,
    zone: 'taman',
    kind: 'dirty_tissue',
    name: 'Tisu Bekas di Pendopo',
    x: PENDOPO_SPEC.x + 2.2,
    y: 0.28,
    z: PENDOPO_SPEC.z - 2.4,
  },

  // Chapter 2: Bangku Melingkar Pohon Beringin — Spot T2 (5 items)
  {
    id: 'm2_4',
    spotId: 'spot_t2',
    missionIndex: 1,
    zone: 'taman',
    kind: 'soda_can',
    name: 'Kaleng Soda di Bangku Beringin',
    x: BERINGIN_SPEC.x + BERINGIN_SPEC.benchRadius,
    y: 0.55,
    z: BERINGIN_SPEC.z,
    isOthersTrash: true,
  },
  {
    id: 'm2_5',
    spotId: 'spot_t2',
    missionIndex: 1,
    zone: 'taman',
    kind: 'dirty_tissue',
    name: 'Tisu Bekas',
    x: BERINGIN_SPEC.x,
    y: 0.55,
    z: BERINGIN_SPEC.z + BERINGIN_SPEC.benchRadius,
  },
  {
    id: 'm2_6',
    spotId: 'spot_t2',
    missionIndex: 1,
    zone: 'taman',
    kind: 'plastic_wrapper',
    name: 'Bungkus Roti',
    x: BERINGIN_SPEC.x - BERINGIN_SPEC.benchRadius,
    y: 0.55,
    z: BERINGIN_SPEC.z,
  },
  {
    id: 'm2_7',
    spotId: 'spot_t2',
    missionIndex: 1,
    zone: 'taman',
    kind: 'plastic_cup',
    name: 'Gelas Minuman Dingin',
    x: BERINGIN_SPEC.x,
    y: 0.55,
    z: BERINGIN_SPEC.z - BERINGIN_SPEC.benchRadius,
  },
  {
    id: 'm2_10',
    spotId: 'spot_t2',
    missionIndex: 1,
    zone: 'taman',
    kind: 'mixed_trash',
    name: 'Sampah Sisa Camilan',
    x: BERINGIN_SPEC.x + 3.8,
    y: 0.14,
    z: BERINGIN_SPEC.z + 3.8,
  },

  // Chapter 3: Gedung D Ruang Kelas D-101 — Spot C1 (Deret Meja Belakang, 5 items)
  {
    id: 'm3_1',
    spotId: 'spot_c1',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'dirty_tissue',
    name: 'Kertas Coretan Kuis',
    x: CLASSROOM_DESKS[0].x + 0.12,
    y: 0.9,
    z: CLASSROOM_DESKS[0].z - 0.12,
  },
  {
    id: 'm3_2',
    spotId: 'spot_c1',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'mixed_trash',
    name: 'Kertas Tugas Remuk',
    x: 23.7,
    y: 0.2,
    z: -14.1,
  },
  {
    id: 'm3_3',
    spotId: 'spot_c1',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'plastic_bottle',
    name: 'Botol Air di Meja Tengah',
    x: CLASSROOM_DESKS[1].x + 0.12,
    y: 0.92,
    z: CLASSROOM_DESKS[1].z - 0.12,
  },
  {
    id: 'm3_4',
    spotId: 'spot_c1',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'plastic_wrapper',
    name: 'Bungkus Permen',
    x: CLASSROOM_DESKS[3].x + 0.12,
    y: 0.9,
    z: CLASSROOM_DESKS[3].z - 0.12,
  },
  {
    id: 'm3_8',
    spotId: 'spot_c1',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'plastic_wrapper',
    name: 'Bungkus Snack di Meja Raka',
    x: CLASSROOM_DESKS[5].x + 0.12,
    y: 0.9,
    z: CLASSROOM_DESKS[5].z - 0.1,
  },

  // Chapter 3: Gedung D Ruang Kelas D-101 — Spot C2 (Meja Dosen & Papan Tulis, 3 items)
  {
    id: 'm3_5',
    spotId: 'spot_c2',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'plastic_cup',
    name: 'Gelas Kopi Kemasan',
    x: TEACHER_DESK.x - 0.1,
    y: 0.96,
    z: TEACHER_DESK.z + 0.55,
  },
  {
    id: 'm3_6',
    spotId: 'spot_c2',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'dirty_tissue',
    name: 'Tisu Kotor Dekat Papan',
    x: TEACHER_DESK.x + 1.35,
    y: 0.2,
    z: TEACHER_DESK.z - 1.5,
  },
  {
    id: 'm3_7',
    spotId: 'spot_c2',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'used_mask',
    name: 'Kertas Catatan Sobek',
    x: TEACHER_DESK.x + 1.35,
    y: 0.2,
    z: TEACHER_DESK.z + 1.5,
  },
];

// === 3 WIPE / CLEAN TASKS (1 per chapter) ===
export const INITIAL_WIPE_TASKS: WipeTaskSpec[] = [
  {
    id: 'wipe_k1',
    spotId: 'spot_k1',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'table_stain',
    name: 'Tumpahan Es Teh di Meja 4',
    checklistLabel: 'Lap tumpahan meja',
    actionVerb: 'LAP',
    x: MEJA_4.x,
    y: 0.85,
    z: MEJA_4.z,
    interactX: MEJA_4.x,
    interactZ: MEJA_4.z,
    interactRadius: 2.6,
  },
  {
    id: 'wipe_t1',
    spotId: 'spot_t1',
    missionIndex: 1,
    zone: 'taman',
    kind: 'bench_dirt',
    name: 'Noda Tanah di Bangku Taman Pendopo',
    checklistLabel: 'Lap dudukan bangku',
    actionVerb: 'LAP',
    x: BENCH_1.x,
    y: 0.56,
    z: BENCH_1.z,
    interactX: BENCH_1.x,
    interactZ: BENCH_1.z,
    interactRadius: 2.6,
  },
  {
    id: 'wipe_c2',
    spotId: 'spot_c2',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'whiteboard_chalk',
    name: 'Coretan Kapur di Papan Tulis',
    checklistLabel: 'Hapus papan tulis',
    actionVerb: 'HAPUS',
    x: CLASSROOM_BOUNDS.maxX - 0.34,
    y: 2.15,
    z: (CLASSROOM_BOUNDS.minZ + CLASSROOM_BOUNDS.maxZ) / 2,
    interactX: TEACHER_DESK.x + 1.3,
    interactZ: TEACHER_DESK.z,
    interactRadius: 2.8,
  },
];

// === 8 TIDY / STRAIGHTEN TASKS (2 Ch1 + 2 Ch2 + 4 Ch3) ===
export const INITIAL_TIDY_TASKS: TidyTaskSpec[] = [
  // Ch1: 2 crooked chairs around Meja 4
  {
    id: 'tidy_k1_chair1',
    spotId: 'spot_k1',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'canteen_chair',
    name: 'Kursi Meja 4 Miring',
    checklistGroup: 'Rapikan kursi',
    x: MEJA_4.x - 1.1,
    y: 0,
    z: MEJA_4.z + 1.2,
    targetX: MEJA_4.x,
    targetY: 0,
    targetZ: MEJA_4.z + 1.05,
    messyRotY: 0.72,
    tidyRotY: Math.PI,
  },
  {
    id: 'tidy_k1_chair2',
    spotId: 'spot_k1',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'canteen_chair',
    name: 'Kursi Bima Terdorong',
    checklistGroup: 'Rapikan kursi',
    x: MEJA_4.x + 1.2,
    y: 0,
    z: MEJA_4.z - 1.2,
    targetX: MEJA_4.x,
    targetY: 0,
    targetZ: MEJA_4.z - 1.05,
    messyRotY: -0.85,
    tidyRotY: 0,
  },

  // Ch2: Toppled plant pot near Pendopo & shifted bench near Beringin
  {
    id: 'tidy_t1_pot',
    spotId: 'spot_t1',
    missionIndex: 1,
    zone: 'taman',
    kind: 'flower_pot',
    name: 'Pot Tanaman Terguling',
    checklistGroup: 'Tegakkan pot',
    x: S(28.4),
    y: 0,
    z: S(31.6),
    targetX: S(28.4),
    targetY: 0,
    targetZ: S(31.6),
    messyRotY: 0.35,
    tidyRotY: 0,
    messyTiltZ: 1.35,
  },
  {
    id: 'tidy_t2_bench',
    spotId: 'spot_t2',
    missionIndex: 1,
    zone: 'taman',
    kind: 'garden_bench',
    name: 'Bangku Taman Pendopo Geser',
    checklistGroup: 'Luruskan bangku',
    x: BERINGIN_SPEC.x - 5.1,
    y: 0,
    z: BERINGIN_SPEC.z - 5.1,
    targetX: BERINGIN_SPEC.x - 4.9,
    targetY: 0,
    targetZ: BERINGIN_SPEC.z - 5.3,
    messyRotY: -0.68,
    tidyRotY: -0.25,
  },

  // Ch3: 3 crooked student desks + scattered whiteboard markers inside Ruang D-101
  {
    id: 'tidy_c1_desk1',
    spotId: 'spot_c1',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'classroom_desk',
    name: 'Meja Mahasiswa Baris 1 Miring',
    checklistGroup: 'Luruskan meja',
    deskId: 'cd2',
    x: CLASSROOM_DESKS[1].x,
    y: 0.08,
    z: CLASSROOM_DESKS[1].z,
    targetX: CLASSROOM_DESKS[1].x,
    targetY: 0.08,
    targetZ: CLASSROOM_DESKS[1].z,
    messyRotY: 0.28,
    tidyRotY: 0,
  },
  {
    id: 'tidy_c1_desk2',
    spotId: 'spot_c1',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'classroom_desk',
    name: 'Meja Mahasiswa Baris 2 Geser',
    checklistGroup: 'Luruskan meja',
    deskId: 'cd5',
    x: CLASSROOM_DESKS[4].x,
    y: 0.08,
    z: CLASSROOM_DESKS[4].z,
    targetX: CLASSROOM_DESKS[4].x,
    targetY: 0.08,
    targetZ: CLASSROOM_DESKS[4].z,
    messyRotY: -0.32,
    tidyRotY: 0,
  },
  {
    id: 'tidy_c1_desk3',
    spotId: 'spot_c1',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'classroom_desk',
    name: 'Meja Pojok Kelas Miring',
    checklistGroup: 'Luruskan meja',
    deskId: 'cd6',
    x: CLASSROOM_DESKS[5].x,
    y: 0.08,
    z: CLASSROOM_DESKS[5].z,
    targetX: CLASSROOM_DESKS[5].x,
    targetY: 0.08,
    targetZ: CLASSROOM_DESKS[5].z,
    messyRotY: 0.26,
    tidyRotY: 0,
  },
  {
    id: 'tidy_c2_markers',
    spotId: 'spot_c2',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'teacher_markers',
    name: 'Spidol & Penghapus Berserakan',
    checklistGroup: 'Rapikan spidol',
    x: TEACHER_DESK.x,
    y: 0.88,
    z: TEACHER_DESK.z - 0.55,
    targetX: TEACHER_DESK.x,
    targetY: 0.88,
    targetZ: TEACHER_DESK.z - 0.55,
    messyRotY: 0.45,
    tidyRotY: 0,
  },
];

// === 4 RETURNABLE / LOST ITEMS ===
export const INITIAL_RETURN_ITEMS: ReturnItemSpec[] = [
  {
    id: 'ret_k1_tray',
    spotId: 'spot_k1',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'tray',
    name: 'Nampan Makan Meja 4',
    checklistLabel: 'Balikin nampan',
    ownerLabel: 'Rak Nampan Kantin Ten',
    isTray: true,
    x: MEJA_4.x - 0.35,
    y: 0.86,
    z: MEJA_4.z + 0.35,
    acceptedTargetIds: ['drop_tray_rack'],
  },
  {
    id: 'ret_k2_tumbler',
    spotId: 'spot_k2',
    missionIndex: 0,
    zone: 'kantin',
    kind: 'tumbler',
    name: 'Tumbler Biru Tertinggal',
    checklistLabel: 'Antar tumbler tertinggal',
    ownerLabel: 'Pemilik Tumbler / Kotak Barang',
    isTray: false,
    x: MEJA_SEBELAH.x - 0.45,
    y: 0.89,
    z: MEJA_SEBELAH.z + 0.35,
    acceptedTargetIds: ['drop_kantin_owner', 'drop_kantin_box'],
  },
  {
    id: 'ret_t2_book',
    spotId: 'spot_t1',
    missionIndex: 1,
    zone: 'taman',
    kind: 'hat',
    name: 'Topi Tertinggal di Plaza',
    checklistLabel: 'Amankan topi tertinggal',
    ownerLabel: 'Kotak Barang Pendopo',
    isTray: false,
    x: S(24.4),
    y: 0.12,
    z: S(39.2),
    acceptedTargetIds: ['drop_taman_box'],
  },
  {
    id: 'ret_c2_charger',
    spotId: 'spot_c2',
    missionIndex: 2,
    zone: 'kelas',
    kind: 'charger',
    name: 'Charger Laptop Tertinggal',
    checklistLabel: 'Antar charger tertinggal',
    ownerLabel: 'Kotak Barang Kelas',
    isTray: false,
    x: TEACHER_DESK.x - 0.15,
    y: 0.9,
    z: TEACHER_DESK.z - 0.35,
    acceptedTargetIds: ['drop_kelas_box'],
  },
];

// === TREES: Tall Palms along Gedung D & East Road + Tropical Campus Perimeter ===
export const CAMPUS_TREES: TreePlacement[] = [
  // Iconic tall palms lining Gedung D corridor & east edge (strictly clear of corridor sign & walkways!)
  { id: 'palm_d1', x: S(15.2), z: S(-1.1), scale: 1.48, variant: 'palm' },
  { id: 'palm_d2', x: S(19.6), z: S(-1.1), scale: 1.54, variant: 'palm' },
  { id: 'palm_d3', x: S(29.8), z: S(-4.0), scale: 1.5, variant: 'palm' },
  { id: 'palm_d4', x: S(29.8), z: S(-10.5), scale: 1.55, variant: 'palm' },
  { id: 'palm_d5', x: S(29.8), z: S(-17.0), scale: 1.45, variant: 'palm' },
  { id: 'palm_d6', x: S(29.8), z: S(6.5), scale: 1.48, variant: 'palm' },

  // Southeast Pendopo & Taman Lempeng Batu shade perimeter
  { id: 'tr1', x: S(39.5), z: S(41.0), scale: 1.62, variant: 'round' },
  { id: 'tr2', x: S(40.0), z: S(33.0), scale: 1.52, variant: 'round' },
  { id: 'tr3', x: S(39.5), z: S(25.0), scale: 1.55, variant: 'round' },
  { id: 'tr4', x: S(34.5), z: S(16.0), scale: 1.48, variant: 'pine' },
  { id: 'tr5', x: S(34.5), z: S(-26.0), scale: 1.48, variant: 'round' },

  // West campus shade trees (Gedung B, Musholla, Direktorat SI, Lab PSI, Kolam, USU Press)
  { id: 'tr6', x: S(-41.5), z: S(42.5), scale: 1.58, variant: 'round' },
  { id: 'tr7', x: S(-39.0), z: S(26.5), scale: 1.48, variant: 'round' },
  { id: 'tr8', x: S(-37.5), z: S(8.5), scale: 1.55, variant: 'round' },
  { id: 'tr9', x: -72.0, z: -14.0, scale: 1.52, variant: 'round' },
  { id: 'tr10', x: -72.0, z: -37.0, scale: 1.48, variant: 'pine' },

  // North perimeter shade trees around Parkiran Mahasiswa & Kantin Ten
  { id: 'tr11', x: S(31.0), z: S(-48.0), scale: 1.52, variant: 'round' },
  { id: 'tr12', x: S(-16.0), z: S(-46.0), scale: 1.55, variant: 'round' },
  { id: 'tr13', x: S(31.5), z: S(-36.0), scale: 1.45, variant: 'palm' },
];

// === PURPLE SHRUBS (#6E2A4A) ===
export const CAMPUS_SHRUBS: ShrubPlacement[] = [
  // South promenade & plaza perimeter edges (completely outside Gate & Gedung A plaza walkways!)
  { x: S(-0.45), z: S(44.4), scale: 1.12, kind: 'purple' },
  { x: S(14.4), z: S(44.35), scale: 1.12, kind: 'purple' },
  { x: S(17.4), z: S(44.35), scale: 1.08, kind: 'purple' },
  { x: S(36.2), z: S(42.2), scale: 1.15, kind: 'purple' },
  { x: S(36.8), z: S(35.5), scale: 1.1, kind: 'purple' },
  // West curb near Gedung B & Musholla (outside road & sidewalk)
  { x: S(-15.8), z: S(44.4), scale: 1.12, kind: 'purple' },
  { x: S(-15.2), z: S(-6.5), scale: 1.08, kind: 'purple' },
];

// === SHORT DECORATIVE HEDGE PATCHES FLUSH AGAINST BUILDING FACES ONLY ===
export interface TrimmedHedgeSegment {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export const CENTRAL_SOUTH_HEDGES: TrimmedHedgeSegment[] = [
  {
    id: 'hedge_south_ditsintek',
    minX: S(-2.4),
    maxX: S(1.0),
    minZ: GEDUNG_DITSINTEK.maxZ + 0.12,
    maxZ: GEDUNG_DITSINTEK.maxZ + 0.95,
    height: 0.62,
  },
  {
    id: 'hedge_south_gedung_c',
    minX: S(13.5),
    maxX: S(18.5),
    minZ: GEDUNG_C.maxZ + 0.12,
    maxZ: GEDUNG_C.maxZ + 0.95,
    height: 0.62,
  },
];

// === SOUTHERN EDGE: OPEN DRAINAGE DITCH (PARIT) ALONG NORTH SIDE OF JL. UNIVERSITAS ===
export interface SouthDitchSegment {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const SOUTH_DITCH_SEGMENTS: SouthDitchSegment[] = [
  {
    id: 'parit_kiri',
    label: 'Parit Kiri (Depan Parkiran Mobil & Gedung B)',
    minX: S(-48.0),
    maxX: S(-14.6),
    minZ: S(47.5),
    maxZ: S(49.0),
  },
  {
    id: 'parit_kanan',
    label: 'Parit Kanan (Depan Gedung A, Plaza, Dinding Fasilkom-TI & Pendopo)',
    minX: S(-3.6),
    maxX: S(45.5),
    minZ: S(47.5),
    maxZ: S(49.0),
  },
];

// Culvert crossing over the southern ditch at Gate Awal
export interface SouthDitchBridge {
  id: string;
  label: string;
  kind: 'culvert' | 'pedestrian_bridge';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const SOUTH_DITCH_BRIDGES: SouthDitchBridge[] = [
  {
    id: 'gorong_gorong_gerbang',
    label: 'Gorong-Gorong Gerbang Masuk',
    kind: 'culvert',
    minX: S(-14.6),
    maxX: S(-3.6),
    minZ: S(47.4),
    maxZ: S(49.2),
  },
];

// === SOUTHERN EDGE: DENSE FRONT FOLIAGE HEDGE WALL (PAGAR TANAMAN DEPAN) ===
export const SOUTH_FRONT_HEDGES: TrimmedHedgeSegment[] = [
  {
    id: 'front_hedge_kiri',
    minX: S(-46.5),
    maxX: S(-14.8),
    minZ: S(45.0),
    maxZ: S(45.85),
    height: 1.55,
  },
  {
    id: 'front_hedge_kanan',
    minX: S(-3.4),
    maxX: S(44.5),
    minZ: S(45.0),
    maxZ: S(45.85),
    height: 1.55,
  },
];

// === WHITE PLANTER POTS ===
export const WHITE_PLANTERS: PlanterPlacement[] = [
  { x: S(-1.35), z: S(44.3) },
  { x: S(-15.6), z: S(44.1) },
  { x: S(13.95), z: S(43.9) },
  { x: S(13.95), z: S(31.0) },
  { x: S(9.45), z: S(20.15) },
  { x: S(3.55), z: S(20.15) },
  { x: S(9.6), z: S(-19.2) },
  { x: S(7.2), z: S(-51.0) },
  { x: S(22.8), z: S(-51.0) },
];

export const CAMPUS_LAMPS: LampPlacement[] = [
  { id: 'lp1', x: S(-2.0), z: S(46.65) },
  { id: 'lp2', x: S(-16.2), z: S(46.65) },
  { id: 'lp3', x: S(-13.8), z: S(26.8) },
  { id: 'lp4', x: S(-13.6), z: S(18.0) },
  { id: 'lp5', x: S(-13.6), z: S(-4.0) },
  { id: 'lp6', x: S(9.0), z: S(10.5) },
  { id: 'lp7', x: S(29.0), z: S(12.0) },
  { id: 'lp8', x: S(29.0), z: S(-12.0) },
  { id: 'lp9', x: S(22.0), z: S(43.6) },
  { id: 'lp10', x: S(5.2), z: S(-42.6) },
  { id: 'lp11', x: S(24.8), z: S(-42.6) },
];

export interface WayfindingBladeSpec {
  label: string;
  targetX: number;
  targetZ: number;
  colorHex?: string;
}

export interface WayfindingSignpostSpec {
  id: string;
  x: number;
  z: number;
  blades: WayfindingBladeSpec[];
}

// Readable directional campus signposts at every major road intersection
export const WAYFINDING_SIGNPOSTS: WayfindingSignpostSpec[] = [
  {
    id: 'sign_gate',
    x: S(-2.4),
    z: S(44.45),
    blades: [
      { label: 'Kantin Ten', targetX: S(-9.0), targetZ: S(-45.0), colorHex: '#7A3B2E' },
      { label: 'Pendopo', targetX: PENDOPO_SPEC.x, targetZ: PENDOPO_SPEC.z, colorHex: '#2F5D3A' },
      { label: 'Gedung D', targetX: GEDUNG_D_CLASS_GOAL.x, targetZ: GEDUNG_D_CLASS_GOAL.z, colorHex: '#23272B' },
    ],
  },
  {
    id: 'sign_south_cross',
    x: S(-4.0),
    z: S(29.8),
    blades: [
      { label: 'Pendopo', targetX: PENDOPO_SPEC.x, targetZ: S(27.0), colorHex: '#2F5D3A' },
      { label: 'Gedung D', targetX: GEDUNG_D_CLASS_GOAL.x, targetZ: GEDUNG_D_CLASS_GOAL.z, colorHex: '#23272B' },
      { label: 'Kantin Ten', targetX: S(-9.0), targetZ: S(-45.0), colorHex: '#7A3B2E' },
      { label: 'Gerbang', targetX: S(-9.0), targetZ: S(48.0), colorHex: '#4B5E6B' },
    ],
  },
  {
    id: 'sign_mid_south',
    x: S(9.2),
    z: S(21.0),
    blades: [
      { label: 'Gedung D', targetX: GEDUNG_D_CLASS_GOAL.x, targetZ: GEDUNG_D_CLASS_GOAL.z, colorHex: '#23272B' },
      { label: 'Pendopo', targetX: PENDOPO_SPEC.x, targetZ: PENDOPO_SPEC.z, colorHex: '#2F5D3A' },
      { label: 'Parkiran', targetX: S(26.0), targetZ: S(-38.0), colorHex: '#4B5E6B' },
    ],
  },
  {
    id: 'sign_north_cross',
    x: S(9.2),
    z: S(-24.8),
    blades: [
      { label: 'Kantin Ten', targetX: CANTEEN_STALL.x, targetZ: S(-46.0), colorHex: '#7A3B2E' },
      { label: 'Parkiran', targetX: S(15.0), targetZ: S(-38.0), colorHex: '#4B5E6B' },
      { label: 'Gedung D', targetX: GEDUNG_D_CLASS_GOAL.x, targetZ: GEDUNG_D_CLASS_GOAL.z, colorHex: '#23272B' },
      { label: 'Pendopo', targetX: S(26.0), targetZ: S(34.0), colorHex: '#2F5D3A' },
    ],
  },
  {
    id: 'sign_east_parkiran',
    x: S(23.2),
    z: S(-24.8),
    blades: [
      { label: 'Kantin Ten', targetX: CANTEEN_STALL.x, targetZ: S(-46.0), colorHex: '#7A3B2E' },
      { label: 'Parkiran', targetX: S(18.0), targetZ: S(-37.0), colorHex: '#4B5E6B' },
      { label: 'Pendopo', targetX: S(26.0), targetZ: S(34.0), colorHex: '#2F5D3A' },
      { label: 'Gerbang', targetX: S(-9.0), targetZ: S(48.0), colorHex: '#23272B' },
    ],
  },
];

// === PALANG PINTU & DERETAN TIANG BESI BERANTAI GEDUNG DITSINTEK (Jalan Utama 5a, sisi barat daya Ditsintek — Skala 1.75x) ===
export interface DitsintekBollardSpec {
  id: string;
  x: number;
  z: number;
}

export const DITSINTEK_BARRIER_SPEC = {
  id: 'palang_ditsintek',
  label: 'Palang Ditsintek',
  housing: {
    x: -11.4,
    z: 34.4,
    width: 0.56,
    depth: 0.48,
    height: 1.18,
  },
  arm: {
    startX: -11.68,
    endX: -16.58,
    z: 34.4,
    heightY: 0.96,
    length: 4.9,
  },
  armCollision: {
    id: 'ditsintek_barrier_arm',
    minX: -16.65,
    maxX: -11.08,
    minZ: 34.14,
    maxZ: 34.66,
  },
  bollardsZ: 35.15,
  bollardHeight: 0.94,
  bollardRadius: 0.075,
  chainTopY: 0.8,
  chainSagY: 0.42,
  bollards: [
    { id: 'ditsintek_bollard_1', x: -20.45, z: 35.15 },
    { id: 'ditsintek_bollard_2', x: -19.15, z: 35.15 },
    { id: 'ditsintek_bollard_3', x: -17.85, z: 35.15 },
    { id: 'ditsintek_bollard_4', x: -16.55, z: 35.15 },
  ] as readonly DitsintekBollardSpec[],
  chainCollision: {
    id: 'ditsintek_bollard_chains',
    minX: -20.65,
    maxX: -16.4,
    minZ: 34.94,
    maxZ: 35.36,
  },
  pedestrianGaps: {
    west: { minX: -22.4, maxX: -20.65, centerX: -21.52, width: 1.75 },
    east: { minX: -11.08, maxX: -9.45, centerX: -10.26, width: 1.63 },
  },
} as const;

export type CameraColliderCategory =
  | 'building'
  | 'roof'
  | 'hedge'
  | 'ditch'
  | 'pillar'
  | 'vehicle'
  | 'tree'
  | 'sign'
  | 'bin'
  | 'prop';

export interface SolidCameraBox {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
  minY?: number;
  category?: CameraColliderCategory;
  /** Slender/localized prop: camera lens still NEVER penetrates it, but mid-sightline hits fade that single prop instead of slamming the spring-arm into Raka. */
  thinProp?: boolean;
}

// Analytic solid-building camera volumes (including balcony/roof overhangs) so camera NEVER clips inside walls or roofs
export const SOLID_CAMERA_BOXES: SolidCameraBox[] = [
  { id: 'cam_gedung_a', minX: GEDUNG_A.minX - 0.85, maxX: GEDUNG_A.maxX + 0.85, minZ: GEDUNG_A.minZ - 0.85, maxZ: GEDUNG_A.maxZ + 0.72, maxY: 18.6, category: 'building' },
  { id: 'cam_gedung_b', minX: GEDUNG_B.minX - 0.85, maxX: GEDUNG_B.maxX + 0.85, minZ: GEDUNG_B.minZ - 0.85, maxZ: GEDUNG_B.maxZ + 0.72, maxY: 18.6, category: 'building' },
  { id: 'cam_musala', minX: MUSALA_BUILDING.minX - 0.55, maxX: MUSALA_BUILDING.maxX + 0.55, minZ: MUSALA_BUILDING.minZ - 0.55, maxZ: MUSALA_BUILDING.maxZ + 0.55, maxY: 8.2, category: 'building' },
  { id: 'cam_b_musala_link', minX: S(-25.2), maxX: S(-15.0), minZ: S(30.4), maxZ: S(32.7), maxY: 4.8, category: 'building' },
  { id: 'cam_gedung_c', minX: GEDUNG_C.minX - 0.62, maxX: GEDUNG_C.maxX + 0.62, minZ: GEDUNG_C.minZ - 0.62, maxZ: GEDUNG_C.maxZ + 0.62, maxY: 13.4, category: 'building' },
  { id: 'cam_gedung_e', minX: GEDUNG_E.minX - 0.62, maxX: GEDUNG_E.maxX + 0.62, minZ: GEDUNG_E.minZ - 0.62, maxZ: GEDUNG_E.maxZ + 0.62, maxY: 13.4, category: 'building' },
  { id: 'cam_gedung_ditsintek', minX: GEDUNG_DITSINTEK.minX - 0.62, maxX: GEDUNG_DITSINTEK.maxX + 0.62, minZ: GEDUNG_DITSINTEK.minZ - 0.62, maxZ: GEDUNG_DITSINTEK.maxZ + 0.62, maxY: 13.4, category: 'building' },
  { id: 'cam_direktorat_si', minX: DIREKTORAT_SI_BUILDING.minX - 0.62, maxX: DIREKTORAT_SI_BUILDING.maxX + 0.62, minZ: DIREKTORAT_SI_BUILDING.minZ - 0.62, maxZ: DIREKTORAT_SI_BUILDING.maxZ + 0.62, maxY: 13.4, category: 'building' },
  { id: 'cam_gedung_d_back', minX: GEDUNG_D_BACK_WING.minX - 0.62, maxX: GEDUNG_D_BACK_WING.maxX + 0.62, minZ: GEDUNG_D_BACK_WING.minZ - 0.62, maxZ: GEDUNG_D_BACK_WING.maxZ + 0.62, maxY: 13.4, category: 'building' },
  { id: 'cam_gedung_d_east', minX: GEDUNG_D_EAST_WING.minX - 0.62, maxX: GEDUNG_D_EAST_WING.maxX + 0.62, minZ: GEDUNG_D_EAST_WING.minZ - 0.62, maxZ: GEDUNG_D_EAST_WING.maxZ + 0.62, maxY: 13.4, category: 'building' },
  { id: 'cam_usu_press', minX: USU_PRESS_BUILDING.minX - 0.45, maxX: USU_PRESS_BUILDING.maxX + 0.45, minZ: USU_PRESS_BUILDING.minZ - 0.45, maxZ: USU_PRESS_BUILDING.maxZ + 0.45, maxY: 4.8, category: 'building' },
  { id: 'cam_lab_psi', minX: LAB_PSI_BUILDING.minX - 0.52, maxX: LAB_PSI_BUILDING.maxX + 0.52, minZ: LAB_PSI_BUILDING.minZ - 0.45, maxZ: LAB_PSI_BUILDING.maxZ + 0.52, maxY: 9.2, category: 'building' },
  { id: 'cam_lab_psi_annex', minX: LAB_PSI_ANNEX_BUILDING.minX - 0.45, maxX: LAB_PSI_ANNEX_BUILDING.maxX + 0.45, minZ: LAB_PSI_ANNEX_BUILDING.minZ - 0.45, maxZ: LAB_PSI_ANNEX_BUILDING.maxZ + 0.2, maxY: 5.4, category: 'building' },
  { id: 'cam_guard_post', minX: GUARD_POST.minX - 0.4, maxX: GUARD_POST.maxX + 0.4, minZ: GUARD_POST.minZ - 0.4, maxZ: GUARD_POST.maxZ + 0.4, maxY: 4.8, category: 'building' },
  {
    id: 'cam_kantin_ten',
    minX: CANTEEN_STALL.x - CANTEEN_STALL.width / 2 - 0.45,
    maxX: CANTEEN_STALL.x + CANTEEN_STALL.width / 2 + 0.45,
    minZ: CANTEEN_STALL.z - CANTEEN_STALL.depth / 2 - 0.45,
    maxZ: CANTEEN_STALL.z + CANTEEN_STALL.depth / 2 + 0.45,
    maxY: 5.4,
    category: 'building',
  },
  {
    id: 'cam_fasilkom_wall',
    minX: FASILKOM_SIGN_WALL.x - FASILKOM_SIGN_WALL.width / 2 - 0.4,
    maxX: FASILKOM_SIGN_WALL.x + FASILKOM_SIGN_WALL.width / 2 + 0.4,
    minZ: FASILKOM_SIGN_WALL.z - FASILKOM_SIGN_WALL.depth / 2 - 0.5,
    maxZ: FASILKOM_SIGN_WALL.z + FASILKOM_SIGN_WALL.depth / 2 + 0.5,
    maxY: 4.2,
    category: 'building',
  },
];

/**
 * Comprehensive 3D solid camera collision volumes covering EVERY building, wall, roof,
 * pillar, hedge/fence, ditch rim, motorcycle row, car canopy, tree/banyan, signpost,
 * lamp post, flagpole, Palang Ditsintek, trash bin, planter, bench, canteen table,
 * podium, gazebo, oktagon, wifi corner, classroom wall, and gate structure across the 1.75x campus.
 */
export function buildAllCameraSolidVolumes(): SolidCameraBox[] {
  const wifiOffX = WIFI_CORNER_SPEC.width / 2 - 0.85;
  const wifiOffZ = WIFI_CORNER_SPEC.depth / 2 - 0.75;

  const vols: SolidCameraBox[] = [
    // 1. All Major Solid Buildings
    { id: 'cam_gedung_a', minX: GEDUNG_A.minX - 0.85, maxX: GEDUNG_A.maxX + 0.85, minZ: GEDUNG_A.minZ - 0.85, maxZ: GEDUNG_A.maxZ + 0.55, minY: 0, maxY: 18.6, category: 'building' },
    { id: 'cam_gedung_b', minX: GEDUNG_B.minX - 0.85, maxX: GEDUNG_B.maxX + 0.85, minZ: GEDUNG_B.minZ - 0.85, maxZ: GEDUNG_B.maxZ + 0.55, minY: 0, maxY: 18.6, category: 'building' },
    { id: 'cam_musala', minX: MUSALA_BUILDING.minX - 0.55, maxX: MUSALA_BUILDING.maxX + 0.55, minZ: MUSALA_BUILDING.minZ - 0.55, maxZ: MUSALA_BUILDING.maxZ + 0.55, minY: 0, maxY: 8.2, category: 'building' },
    { id: 'cam_b_musala_link', minX: S(-25.2), maxX: S(-15.0), minZ: S(30.4), maxZ: S(32.7), minY: 0, maxY: 4.8, category: 'building' },
    { id: 'cam_gedung_c', minX: GEDUNG_C.minX - 0.65, maxX: GEDUNG_C.maxX + 0.65, minZ: GEDUNG_C.minZ - 0.65, maxZ: GEDUNG_C.maxZ + 0.65, minY: 0, maxY: 13.4, category: 'building' },
    { id: 'cam_gedung_e', minX: GEDUNG_E.minX - 0.65, maxX: GEDUNG_E.maxX + 0.65, minZ: GEDUNG_E.minZ - 0.65, maxZ: GEDUNG_E.maxZ + 0.65, minY: 0, maxY: 13.4, category: 'building' },
    { id: 'cam_gedung_ditsintek', minX: GEDUNG_DITSINTEK.minX - 0.65, maxX: GEDUNG_DITSINTEK.maxX + 0.65, minZ: GEDUNG_DITSINTEK.minZ - 0.65, maxZ: GEDUNG_DITSINTEK.maxZ + 0.65, minY: 0, maxY: 13.4, category: 'building' },
    { id: 'cam_direktorat_si', minX: DIREKTORAT_SI_BUILDING.minX - 0.65, maxX: DIREKTORAT_SI_BUILDING.maxX + 0.65, minZ: DIREKTORAT_SI_BUILDING.minZ - 0.65, maxZ: DIREKTORAT_SI_BUILDING.maxZ + 0.65, minY: 0, maxY: 13.4, category: 'building' },
    { id: 'cam_gedung_d_back', minX: GEDUNG_D_BACK_WING.minX - 0.65, maxX: GEDUNG_D_BACK_WING.maxX + 0.65, minZ: GEDUNG_D_BACK_WING.minZ - 0.65, maxZ: GEDUNG_D_BACK_WING.maxZ + 0.65, minY: 0, maxY: 13.4, category: 'building' },
    { id: 'cam_gedung_d_east', minX: GEDUNG_D_EAST_WING.minX - 0.65, maxX: GEDUNG_D_EAST_WING.maxX + 0.65, minZ: GEDUNG_D_EAST_WING.minZ - 0.65, maxZ: GEDUNG_D_EAST_WING.maxZ + 0.65, minY: 0, maxY: 13.4, category: 'building' },
    { id: 'cam_usu_press', minX: USU_PRESS_BUILDING.minX - 0.45, maxX: USU_PRESS_BUILDING.maxX + 0.45, minZ: USU_PRESS_BUILDING.minZ - 0.45, maxZ: USU_PRESS_BUILDING.maxZ + 0.45, minY: 0, maxY: 4.8, category: 'building' },
    { id: 'cam_lab_psi', minX: LAB_PSI_BUILDING.minX - 0.52, maxX: LAB_PSI_BUILDING.maxX + 0.52, minZ: LAB_PSI_BUILDING.minZ - 0.45, maxZ: LAB_PSI_BUILDING.maxZ + 0.52, minY: 0, maxY: 9.2, category: 'building' },
    { id: 'cam_lab_psi_annex', minX: LAB_PSI_ANNEX_BUILDING.minX - 0.45, maxX: LAB_PSI_ANNEX_BUILDING.maxX + 0.45, minZ: LAB_PSI_ANNEX_BUILDING.minZ - 0.45, maxZ: LAB_PSI_ANNEX_BUILDING.maxZ + 0.2, minY: 0, maxY: 5.4, category: 'building' },
    { id: 'cam_guard_post', minX: GUARD_POST.minX - 0.4, maxX: GUARD_POST.maxX + 0.4, minZ: GUARD_POST.minZ - 0.4, maxZ: GUARD_POST.maxZ + 0.4, minY: 0, maxY: 4.8, category: 'building' },
    {
      id: 'cam_kantin_ten',
      minX: CANTEEN_STALL.x - CANTEEN_STALL.width / 2 - 0.12,
      maxX: CANTEEN_STALL.x + CANTEEN_STALL.width / 2 + 0.12,
      minZ: CANTEEN_STALL.z - CANTEEN_STALL.depth / 2 - 0.12,
      maxZ: CANTEEN_STALL.z + CANTEEN_STALL.depth / 2 + 0.12,
      minY: 0,
      maxY: 5.4,
      category: 'building',
    },
    {
      id: 'cam_kantin_canopy',
      minX: CANTEEN_STALL.x - CANTEEN_STALL.width / 2 - 0.5,
      maxX: CANTEEN_STALL.x + CANTEEN_STALL.width / 2 + 0.5,
      minZ: CANTEEN_STALL.z + CANTEEN_STALL.depth / 2,
      maxZ: CANTEEN_STALL.z + CANTEEN_STALL.depth / 2 + 4.4,
      minY: 3.4,
      maxY: 4.8,
      category: 'roof',
    },
    {
      id: 'cam_fasilkom_wall',
      minX: FASILKOM_SIGN_WALL.x - FASILKOM_SIGN_WALL.width / 2 - 0.35,
      maxX: FASILKOM_SIGN_WALL.x + FASILKOM_SIGN_WALL.width / 2 + 0.35,
      minZ: FASILKOM_SIGN_WALL.z - FASILKOM_SIGN_WALL.depth / 2 - 0.4,
      maxZ: FASILKOM_SIGN_WALL.z + FASILKOM_SIGN_WALL.depth / 2 + 0.4,
      minY: 0,
      maxY: 4.2,
      category: 'building',
    },

    // 2. Front Gate Brick Pillars, Parking Portal Boxes & Intercom Booth
    { id: 'cam_gate_pillar_left', minX: S(-15.2) - 0.9, maxX: S(-15.2) + 0.9, minZ: S(46.85) - 0.9, maxZ: S(46.85) + 0.9, minY: 0, maxY: 3.6, category: 'pillar' },
    { id: 'cam_gate_pillar_right', minX: S(-2.8) - 0.9, maxX: S(-2.8) + 0.9, minZ: S(46.85) - 0.9, maxZ: S(46.85) + 0.9, minY: 0, maxY: 3.6, category: 'pillar' },
    { id: 'cam_portal_left', minX: S(-14.2) - 0.55, maxX: S(-14.2) + 0.55, minZ: S(46.4) - 0.55, maxZ: S(46.4) + 0.55, minY: 0, maxY: 1.9, category: 'pillar', thinProp: true },
    { id: 'cam_portal_right', minX: S(-3.8) - 0.55, maxX: S(-3.8) + 0.55, minZ: S(46.4) - 0.55, maxZ: S(46.4) + 0.55, minY: 0, maxY: 1.9, category: 'pillar', thinProp: true },
    { id: 'cam_intercom_booth', minX: S(-15.4) - 0.5, maxX: S(-15.4) + 0.5, minZ: S(46.45) - 0.5, maxZ: S(46.45) + 0.5, minY: 0, maxY: 1.75, category: 'prop', thinProp: true },

    // 3. Southern Front Foliage Hedges, Central-South Hedges & Outer Perimeter Hedges
    ...SOUTH_FRONT_HEDGES.map((h) => ({
      id: `cam_${h.id}`,
      minX: h.minX - 0.14,
      maxX: h.maxX + 0.14,
      minZ: h.minZ - 0.14,
      maxZ: h.maxZ + 0.14,
      minY: 0,
      maxY: h.height + 0.22,
      category: 'hedge' as const,
    })),
    ...CENTRAL_SOUTH_HEDGES.map((h) => ({
      id: `cam_${h.id}`,
      minX: h.minX,
      maxX: h.maxX,
      minZ: h.minZ,
      maxZ: h.maxZ,
      minY: 0,
      maxY: h.height + 0.12,
      category: 'hedge' as const,
    })),
    { id: 'cam_outer_north_hedge', minX: -(WORLD_BOUND + 2.5), maxX: WORLD_BOUND + 2.5, minZ: -(WORLD_BOUND + 2.2), maxZ: -(WORLD_BOUND + 0.6), minY: 0, maxY: 1.95, category: 'hedge' },
    { id: 'cam_outer_west_hedge', minX: -(WORLD_BOUND + 2.2), maxX: -(WORLD_BOUND + 0.6), minZ: -(WORLD_BOUND + 2.5), maxZ: S(45.0), minY: 0, maxY: 1.95, category: 'hedge' },

    // 4. Southern Drainage Ditch (Parit) recessed channel + concrete rim walls
    ...SOUTH_DITCH_SEGMENTS.map((d) => ({
      id: `cam_${d.id}`,
      minX: d.minX,
      maxX: d.maxX,
      minZ: d.minZ,
      maxZ: d.maxZ,
      minY: -0.75,
      maxY: 0.48,
      category: 'ditch' as const,
    })),

    // 5. Enterable Pendopo (4 corner twin-steel pillars + overhead roof beam & 2-tier hip roof) + Tiered Podium
    ...[
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].map(([sx, sz], idx) => {
      const px = PENDOPO_SPEC.x + sx * (PENDOPO_SPEC.width / 2 - 0.55);
      const pz = PENDOPO_SPEC.z + sz * (PENDOPO_SPEC.depth / 2 - 0.55);
      return {
        id: `cam_pendopo_pillar_${idx + 1}`,
        minX: px - 0.55,
        maxX: px + 0.55,
        minZ: pz - 0.55,
        maxZ: pz + 0.55,
        minY: 0,
        maxY: 5.0,
        category: 'pillar' as const,
        thinProp: true,
      };
    }),
    {
      id: 'cam_pendopo_roof',
      minX: PENDOPO_SPEC.x - PENDOPO_SPEC.width / 2 - 0.45,
      maxX: PENDOPO_SPEC.x + PENDOPO_SPEC.width / 2 + 0.45,
      minZ: PENDOPO_SPEC.z - PENDOPO_SPEC.depth / 2 - 0.45,
      maxZ: PENDOPO_SPEC.z + PENDOPO_SPEC.depth / 2 + 0.45,
      minY: 4.8,
      maxY: 10.2,
      category: 'roof',
    },
    {
      id: 'cam_podium_seating',
      minX: PODIUM_SPEC.minX,
      maxX: PODIUM_SPEC.maxX,
      minZ: PODIUM_SPEC.minZ,
      maxZ: PODIUM_SPEC.maxZ,
      minY: 0,
      maxY: 2.1,
      category: 'prop',
    },

    // 6. Parkiran Mahasiswa Motorcycle Rows & West Car Parking Canopy
    ...MOTORCYCLE_ROWS.map((row) => ({
      id: `cam_moto_${row.id}`,
      minX: row.minX - 0.35,
      maxX: row.maxX + 0.35,
      minZ: row.minZ - 0.16,
      maxZ: row.maxZ + 0.16,
      minY: 0,
      maxY: 1.55,
      category: 'vehicle' as const,
    })),
    {
      id: 'cam_car_parking_cars',
      minX: CAR_PARKING_CANOPY.minX + 0.9,
      maxX: CAR_PARKING_CANOPY.maxX - 0.9,
      minZ: CAR_PARKING_CANOPY.minZ + 1.5,
      maxZ: CAR_PARKING_CANOPY.maxZ - 1.5,
      minY: 0,
      maxY: 2.0,
      category: 'vehicle',
    },
    {
      id: 'cam_car_parking_roof',
      minX: CAR_PARKING_CANOPY.minX - 0.55,
      maxX: CAR_PARKING_CANOPY.maxX + 0.55,
      minZ: CAR_PARKING_CANOPY.minZ - 0.55,
      maxZ: CAR_PARKING_CANOPY.maxZ + 0.55,
      minY: 3.6,
      maxY: 5.8,
      category: 'roof',
    },

    // 7. Giant Banyan Tree (Pohon Beringin trunk + circular bench + overhead foliage crown) & ALL Campus Trees
    {
      id: 'cam_beringin_trunk',
      minX: BERINGIN_SPEC.x - 2.35,
      maxX: BERINGIN_SPEC.x + 2.35,
      minZ: BERINGIN_SPEC.z - 2.35,
      maxZ: BERINGIN_SPEC.z + 2.35,
      minY: 0,
      maxY: 5.2,
      category: 'tree',
    },
    {
      id: 'cam_beringin_bench',
      minX: BERINGIN_SPEC.x - 3.3,
      maxX: BERINGIN_SPEC.x + 3.3,
      minZ: BERINGIN_SPEC.z - 3.3,
      maxZ: BERINGIN_SPEC.z + 3.3,
      minY: 0,
      maxY: 0.8,
      category: 'prop',
      thinProp: true,
    },
    {
      id: 'cam_beringin_canopy',
      minX: BERINGIN_SPEC.x - 8.2,
      maxX: BERINGIN_SPEC.x + 8.2,
      minZ: BERINGIN_SPEC.z - 8.2,
      maxZ: BERINGIN_SPEC.z + 8.2,
      minY: 5.0,
      maxY: 14.2,
      category: 'tree',
      thinProp: true,
    },
    ...CAMPUS_TREES.flatMap((tr) => {
      if (tr.variant === 'palm') {
        return [
          {
            id: `cam_tree_${tr.id}_trunk`,
            minX: tr.x - 0.42,
            maxX: tr.x + 0.42,
            minZ: tr.z - 0.42,
            maxZ: tr.z + 0.42,
            minY: 0,
            maxY: 5.2 * tr.scale,
            category: 'tree' as const,
            thinProp: true,
          },
          {
            id: `cam_tree_${tr.id}_crown`,
            minX: tr.x - 1.65 * tr.scale,
            maxX: tr.x + 1.65 * tr.scale,
            minZ: tr.z - 1.65 * tr.scale,
            maxZ: tr.z + 1.65 * tr.scale,
            minY: 4.6 * tr.scale,
            maxY: 6.7 * tr.scale,
            category: 'tree' as const,
            thinProp: true,
          },
        ];
      }
      return [
        {
          id: `cam_tree_${tr.id}_trunk`,
          minX: tr.x - 0.52,
          maxX: tr.x + 0.52,
          minZ: tr.z - 0.52,
          maxZ: tr.z + 0.52,
          minY: 0,
          maxY: 2.6 * tr.scale,
          category: 'tree' as const,
          thinProp: true,
        },
        {
          id: `cam_tree_${tr.id}_crown`,
          minX: tr.x - 1.45 * tr.scale,
          maxX: tr.x + 1.45 * tr.scale,
          minZ: tr.z - 1.45 * tr.scale,
          maxZ: tr.z + 1.45 * tr.scale,
          minY: 2.25 * tr.scale,
          maxY: 5.3 * tr.scale,
          category: 'tree' as const,
          thinProp: true,
        },
      ];
    }),

    // 8. Wayfinding Signposts, Campus Lamps & Flagpole (thin localized props)
    ...WAYFINDING_SIGNPOSTS.map((s) => ({
      id: `cam_${s.id}`,
      minX: s.x - 0.5,
      maxX: s.x + 0.5,
      minZ: s.z - 0.5,
      maxZ: s.z + 0.5,
      minY: 0,
      maxY: 3.6,
      category: 'sign' as const,
      thinProp: true,
    })),
    ...CAMPUS_LAMPS.map((l) => ({
      id: `cam_lamp_${l.id}`,
      minX: l.x - 0.32,
      maxX: l.x + 0.32,
      minZ: l.z - 0.32,
      maxZ: l.z + 0.32,
      minY: 0,
      maxY: 5.4,
      category: 'pillar' as const,
      thinProp: true,
    })),
    {
      id: 'cam_flagpole_base',
      minX: FLAGPOLE_SPEC.x - 1.25,
      maxX: FLAGPOLE_SPEC.x + 1.25,
      minZ: FLAGPOLE_SPEC.z - 1.25,
      maxZ: FLAGPOLE_SPEC.z + 1.25,
      minY: 0,
      maxY: 0.85,
      category: 'prop',
      thinProp: true,
    },
    {
      id: 'cam_flagpole',
      minX: FLAGPOLE_SPEC.x - 0.45,
      maxX: FLAGPOLE_SPEC.x + 0.45,
      minZ: FLAGPOLE_SPEC.z - 0.45,
      maxZ: FLAGPOLE_SPEC.z + 0.45,
      minY: 0,
      maxY: 12.2,
      category: 'pillar',
      thinProp: true,
    },

    // 9. General Trash Bins, White Planters, Garden Benches, Canteen Tables & Drop Targets
    ...GENERAL_BINS.map((bin) => ({
      id: `cam_bin_${bin.id}`,
      minX: bin.x - 0.42,
      maxX: bin.x + 0.42,
      minZ: bin.z - 0.42,
      maxZ: bin.z + 0.42,
      minY: 0,
      maxY: 1.25,
      category: 'bin' as const,
      thinProp: true,
    })),
    ...WHITE_PLANTERS.map((p, idx) => ({
      id: `cam_planter_${idx + 1}`,
      minX: p.x - 0.5,
      maxX: p.x + 0.5,
      minZ: p.z - 0.5,
      maxZ: p.z + 0.5,
      minY: 0,
      maxY: 1.15,
      category: 'prop' as const,
      thinProp: true,
    })),
    ...GARDEN_BENCHES.map((b) => ({
      id: `cam_bench_${b.id}`,
      minX: b.x - 0.85,
      maxX: b.x + 0.85,
      minZ: b.z - 0.55,
      maxZ: b.z + 0.55,
      minY: 0,
      maxY: 0.98,
      category: 'prop' as const,
      thinProp: true,
    })),
    ...CANTEEN_TABLES.flatMap((t) => [
      {
        id: `cam_table_${t.id}`,
        minX: t.x - 0.9,
        maxX: t.x + 0.9,
        minZ: t.z - 0.9,
        maxZ: t.z + 0.9,
        minY: 0,
        maxY: 0.95,
        category: 'prop' as const,
        thinProp: true,
      },
      {
        id: `cam_table_${t.id}_umbrella`,
        minX: t.x - 1.35,
        maxX: t.x + 1.35,
        minZ: t.z - 1.35,
        maxZ: t.z + 1.35,
        minY: 2.05,
        maxY: 2.8,
        category: 'roof' as const,
        thinProp: true,
      },
    ]),
    ...DROP_TARGETS.map((dt) => ({
      id: `cam_drop_${dt.id}`,
      minX: dt.x - 0.52,
      maxX: dt.x + 0.52,
      minZ: dt.z - 0.52,
      maxZ: dt.z + 0.52,
      minY: 0,
      maxY: dt.kind === 'tray_rack' ? 1.35 : 0.9,
      category: 'prop' as const,
      thinProp: true,
    })),

    // 10. Wifi Corner, Oktagon & Gazebo (pillars + overhead roofs)
    ...[
      [-wifiOffX, -wifiOffZ],
      [wifiOffX, -wifiOffZ],
      [-wifiOffX, wifiOffZ],
      [wifiOffX, wifiOffZ],
    ].map(([ox, oz], idx) => ({
      id: `cam_wifi_pillar_${idx + 1}`,
      minX: WIFI_CORNER_SPEC.x + ox - 0.38,
      maxX: WIFI_CORNER_SPEC.x + ox + 0.38,
      minZ: WIFI_CORNER_SPEC.z + oz - 0.38,
      maxZ: WIFI_CORNER_SPEC.z + oz + 0.38,
      minY: 0,
      maxY: 4.1,
      category: 'pillar' as const,
      thinProp: true,
    })),
    {
      id: 'cam_wifi_roof',
      minX: WIFI_CORNER_SPEC.x - WIFI_CORNER_SPEC.width / 2 - 0.5,
      maxX: WIFI_CORNER_SPEC.x + WIFI_CORNER_SPEC.width / 2 + 0.5,
      minZ: WIFI_CORNER_SPEC.z - WIFI_CORNER_SPEC.depth / 2 - 0.5,
      maxZ: WIFI_CORNER_SPEC.z + WIFI_CORNER_SPEC.depth / 2 + 0.5,
      minY: 3.9,
      maxY: 6.2,
      category: 'roof',
    },
    {
      id: 'cam_octagon_center',
      minX: OCTAGON_SPEC.x - 1.6,
      maxX: OCTAGON_SPEC.x + 1.6,
      minZ: OCTAGON_SPEC.z - 1.6,
      maxZ: OCTAGON_SPEC.z + 1.6,
      minY: 0,
      maxY: 1.15,
      category: 'prop',
      thinProp: true,
    },
    {
      id: 'cam_octagon_roof',
      minX: OCTAGON_SPEC.x - OCTAGON_SPEC.radius - 0.75,
      maxX: OCTAGON_SPEC.x + OCTAGON_SPEC.radius + 0.75,
      minZ: OCTAGON_SPEC.z - OCTAGON_SPEC.radius - 0.75,
      maxZ: OCTAGON_SPEC.z + OCTAGON_SPEC.radius + 0.75,
      minY: 4.1,
      maxY: 7.8,
      category: 'roof',
    },
    {
      id: 'cam_pond_gazebo',
      minX: GAZEBO_SPEC.x - GAZEBO_SPEC.size / 2 - 0.4,
      maxX: GAZEBO_SPEC.x + GAZEBO_SPEC.size / 2 + 0.4,
      minZ: GAZEBO_SPEC.z - GAZEBO_SPEC.size / 2 - 0.4,
      maxZ: GAZEBO_SPEC.z + GAZEBO_SPEC.size / 2 + 0.4,
      minY: 0,
      maxY: 5.4,
      category: 'prop',
    },

    // 11. Palang Ditsintek motor cabinet, closed horizontal boom arm & 4 yellow chained bollards (lens-protected thin props)
    {
      id: 'cam_ditsintek_barrier_housing',
      minX: DITSINTEK_BARRIER_SPEC.housing.x - 0.4,
      maxX: DITSINTEK_BARRIER_SPEC.housing.x + 0.4,
      minZ: DITSINTEK_BARRIER_SPEC.housing.z - 0.38,
      maxZ: DITSINTEK_BARRIER_SPEC.housing.z + 0.38,
      minY: 0,
      maxY: DITSINTEK_BARRIER_SPEC.housing.height + 0.14,
      category: 'prop',
      thinProp: true,
    },
    {
      id: 'cam_ditsintek_barrier_arm',
      minX: DITSINTEK_BARRIER_SPEC.arm.endX - 0.12,
      maxX: DITSINTEK_BARRIER_SPEC.arm.startX + 0.12,
      minZ: DITSINTEK_BARRIER_SPEC.arm.z - 0.16,
      maxZ: DITSINTEK_BARRIER_SPEC.arm.z + 0.16,
      minY: DITSINTEK_BARRIER_SPEC.arm.heightY - 0.14,
      maxY: DITSINTEK_BARRIER_SPEC.arm.heightY + 0.14,
      category: 'prop',
      thinProp: true,
    },
    ...DITSINTEK_BARRIER_SPEC.bollards.map((b) => ({
      id: `cam_${b.id}`,
      minX: b.x - 0.2,
      maxX: b.x + 0.2,
      minZ: b.z - 0.2,
      maxZ: b.z + 0.2,
      minY: 0,
      maxY: DITSINTEK_BARRIER_SPEC.bollardHeight + 0.1,
      category: 'prop' as const,
      thinProp: true,
    })),

    // 12. Bangku Batu + Meja Batu Beratap Tenda Lab PSI (canopy roof + 4 slim steel poles + heavy stone sets)
    {
      id: 'cam_psi_seating_roof',
      minX: LAB_PSI_SEATING_SPEC.minX - 0.35,
      maxX: LAB_PSI_SEATING_SPEC.maxX + 0.35,
      minZ: LAB_PSI_SEATING_SPEC.minZ - 0.35,
      maxZ: LAB_PSI_SEATING_SPEC.maxZ + 0.35,
      minY: LAB_PSI_SEATING_SPEC.canopyHeight - 0.15,
      maxY: LAB_PSI_SEATING_SPEC.roofPeakHeight + 0.15,
      category: 'roof',
    },
    ...LAB_PSI_SEATING_SPEC.poles.map((p) => ({
      id: `cam_${p.id}`,
      minX: p.x - 0.22,
      maxX: p.x + 0.22,
      minZ: p.z - 0.22,
      maxZ: p.z + 0.22,
      minY: 0,
      maxY: LAB_PSI_SEATING_SPEC.canopyHeight + 0.1,
      category: 'pillar' as const,
      thinProp: true,
    })),
    ...LAB_PSI_SEATING_SPEC.sets.map((s) => ({
      id: `cam_${s.id}`,
      minX: s.x - s.tableWidth / 2 - 0.15,
      maxX: s.x + s.tableWidth / 2 + 0.15,
      minZ: s.z - s.benchSpanZ / 2 - 0.12,
      maxZ: s.z + s.benchSpanZ / 2 + 0.12,
      minY: 0,
      maxY: 0.92,
      category: 'prop' as const,
      thinProp: true,
    })),
  ];

  return vols;
}

export function buildWorldObstacles(): {
  circles: CircleObstacle[];
  boxes: BoxObstacle[];
} {
  const circles: CircleObstacle[] = [];
  const boxes: BoxObstacle[] = [];

  // 1. Major solid buildings
  const facadePadBuildings: Array<{ rect: BuildingRect; pad: number }> = [
    { rect: GEDUNG_A, pad: 0.42 },
    { rect: GEDUNG_B, pad: 0.42 },
    { rect: MUSALA_BUILDING, pad: 0.35 },
  ];
  for (const { rect, pad } of facadePadBuildings) {
    boxes.push({
      id: `b_${rect.id}`,
      minX: rect.minX - pad,
      maxX: rect.maxX + pad,
      minZ: rect.minZ - pad,
      maxZ: rect.maxZ + pad,
    });
  }
  // Seal the covered walkway between Musholla & Gedung B so player never slips inside the west facade gap
  boxes.push({
    id: 'b_musala_gedung_b_seal',
    minX: S(-25.2),
    maxX: GEDUNG_B.maxX + 0.25,
    minZ: S(30.4),
    maxZ: S(32.7),
  });

  const solidBuildings: BuildingRect[] = [
    GEDUNG_C,
    GEDUNG_E,
    GEDUNG_DITSINTEK,
    GEDUNG_D_BACK_WING,
    GEDUNG_D_EAST_WING,
    DIREKTORAT_SI_BUILDING,
    USU_PRESS_BUILDING,
    LAB_PSI_BUILDING,
    LAB_PSI_ANNEX_BUILDING,
    GUARD_POST,
  ];
  for (const b of solidBuildings) {
    boxes.push({
      id: `b_${b.id}`,
      minX: b.minX,
      maxX: b.maxX,
      minZ: b.minZ,
      maxZ: b.maxZ,
    });
  }

  // 2. Front Red Brick "Fasilkom-TI" Sign Wall & Tiered Podium behind it
  boxes.push({
    id: 'fasilkom_sign_wall',
    minX: FASILKOM_SIGN_WALL.x - FASILKOM_SIGN_WALL.width / 2,
    maxX: FASILKOM_SIGN_WALL.x + FASILKOM_SIGN_WALL.width / 2,
    minZ: FASILKOM_SIGN_WALL.z - FASILKOM_SIGN_WALL.depth / 2,
    maxZ: FASILKOM_SIGN_WALL.z + FASILKOM_SIGN_WALL.depth / 2,
  });
  boxes.push({
    id: 'podium_seating',
    minX: PODIUM_SPEC.minX,
    maxX: PODIUM_SPEC.maxX,
    minZ: PODIUM_SPEC.minZ,
    maxZ: PODIUM_SPEC.maxZ,
  });

  // 3. Pendopo: 100% ENTERABLE! Only the 4 corner pillars have small collision circles
  const pHalfW = PENDOPO_SPEC.width / 2 - 0.55;
  const pHalfD = PENDOPO_SPEC.depth / 2 - 0.55;
  circles.push(
    { id: 'pendopo_p1', x: PENDOPO_SPEC.x - pHalfW, z: PENDOPO_SPEC.z - pHalfD, r: 0.52 },
    { id: 'pendopo_p2', x: PENDOPO_SPEC.x + pHalfW, z: PENDOPO_SPEC.z - pHalfD, r: 0.52 },
    { id: 'pendopo_p3', x: PENDOPO_SPEC.x - pHalfW, z: PENDOPO_SPEC.z + pHalfD, r: 0.52 },
    { id: 'pendopo_p4', x: PENDOPO_SPEC.x + pHalfW, z: PENDOPO_SPEC.z + pHalfD, r: 0.52 },
  );

  // Flagpole stepped podium base (centered strictly on Gedung A south lobby axis X=4.15, Z=73.1)
  circles.push({ id: 'flagpole', x: FLAGPOLE_SPEC.x, z: FLAGPOLE_SPEC.z, r: 1.22 });

  // 4. Giant Banyan Tree (Pohon Beringin) — circle sits just inside circular bench rim (3.8m)
  circles.push({
    id: 'beringin_bench',
    x: BERINGIN_SPEC.x,
    z: BERINGIN_SPEC.z,
    r: 3.4,
  });

  // 5. Kolam Kura-Kura & Gazebo on WEST side of Gedung E
  circles.push({ id: 'garden_pond', x: GARDEN_POND.x, z: GARDEN_POND.z, r: GARDEN_POND.radius + 0.25 });
  boxes.push({
    id: 'pond_gazebo',
    minX: GAZEBO_SPEC.x - GAZEBO_SPEC.size / 2 - 0.2,
    maxX: GAZEBO_SPEC.x + GAZEBO_SPEC.size / 2 + 0.2,
    minZ: GAZEBO_SPEC.z - GAZEBO_SPEC.size / 2 - 0.2,
    maxZ: GAZEBO_SPEC.z + GAZEBO_SPEC.size / 2 + 0.2,
  });

  // 6. Wifi Corner & Oktagon: open walk-through pavilions, only small pillar/center-table colliders
  const wifiOffX = WIFI_CORNER_SPEC.width / 2 - 0.85;
  const wifiOffZ = WIFI_CORNER_SPEC.depth / 2 - 0.75;
  circles.push(
    { id: 'wifi_p1', x: WIFI_CORNER_SPEC.x - wifiOffX, z: WIFI_CORNER_SPEC.z - wifiOffZ, r: 0.38 },
    { id: 'wifi_p2', x: WIFI_CORNER_SPEC.x + wifiOffX, z: WIFI_CORNER_SPEC.z - wifiOffZ, r: 0.38 },
    { id: 'wifi_p3', x: WIFI_CORNER_SPEC.x - wifiOffX, z: WIFI_CORNER_SPEC.z + wifiOffZ, r: 0.38 },
    { id: 'wifi_p4', x: WIFI_CORNER_SPEC.x + wifiOffX, z: WIFI_CORNER_SPEC.z + wifiOffZ, r: 0.38 },
  );
  circles.push({ id: 'octagon_center', x: OCTAGON_SPEC.x, z: OCTAGON_SPEC.z, r: 1.65 });

  // 7. Car Parking Canopy on WEST side beside Gedung B
  boxes.push({
    id: 'car_parking_bay',
    minX: CAR_PARKING_CANOPY.minX + 0.9,
    maxX: CAR_PARKING_CANOPY.maxX - 0.9,
    minZ: CAR_PARKING_CANOPY.minZ + 1.5,
    maxZ: CAR_PARKING_CANOPY.maxZ - 1.5,
  });

  // 8. Kantin Ten building & dining tables
  boxes.push({
    id: 'kantin_ten',
    minX: CANTEEN_STALL.x - CANTEEN_STALL.width / 2,
    maxX: CANTEEN_STALL.x + CANTEEN_STALL.width / 2,
    minZ: CANTEEN_STALL.z - CANTEEN_STALL.depth / 2,
    maxZ: CANTEEN_STALL.z + CANTEEN_STALL.depth / 2,
  });
  for (const t of CANTEEN_TABLES) {
    circles.push({ id: `table_${t.id}`, x: t.x, z: t.z, r: 0.96 });
  }

  // 9. Parkiran Mahasiswa motorcycle rows (wide aisles around every block)
  for (const row of MOTORCYCLE_ROWS) {
    boxes.push({
      id: `moto_${row.id}`,
      minX: row.minX - 0.35,
      maxX: row.maxX + 0.35,
      minZ: row.minZ,
      maxZ: row.maxZ,
    });
  }

  // 10. Taman Lempeng Batu benches
  for (const b of GARDEN_BENCHES) {
    circles.push({ id: `bench_${b.id}`, x: b.x, z: b.z, r: 0.85 });
  }

  // 11. Gedung D Ground-Floor Enterable Ruang Kelas D-101 walls, desks & lecturer desk
  const doorWidth = S(4.4);
  const partStart = CLASSROOM_BOUNDS.minX + doorWidth;
  boxes.push(
    {
      id: 'classroom_north_wall',
      minX: CLASSROOM_BOUNDS.minX,
      maxX: CLASSROOM_BOUNDS.maxX,
      minZ: CLASSROOM_BOUNDS.minZ - 0.25,
      maxZ: CLASSROOM_BOUNDS.minZ + 0.25,
    },
    {
      id: 'classroom_east_wall',
      minX: CLASSROOM_BOUNDS.maxX - 0.25,
      maxX: CLASSROOM_BOUNDS.maxX + 0.25,
      minZ: CLASSROOM_BOUNDS.minZ,
      maxZ: CLASSROOM_BOUNDS.maxZ,
    },
    {
      id: 'classroom_south_partition',
      minX: partStart,
      maxX: CLASSROOM_BOUNDS.maxX,
      minZ: CLASSROOM_BOUNDS.maxZ - 0.22,
      maxZ: CLASSROOM_BOUNDS.maxZ + 0.22,
    },
  );
  for (const d of CLASSROOM_DESKS) {
    boxes.push({
      id: `desk_${d.id}`,
      minX: d.x - 0.62,
      maxX: d.x + 0.62,
      minZ: d.z - 0.72,
      maxZ: d.z + 0.72,
    });
  }
  boxes.push({
    id: 'teacher_desk',
    minX: TEACHER_DESK.x - 0.55,
    maxX: TEACHER_DESK.x + 0.55,
    minZ: TEACHER_DESK.z - 1.1,
    maxZ: TEACHER_DESK.z + 1.1,
  });

  // 12. General Trash Bins
  for (const bin of GENERAL_BINS) {
    circles.push({ id: `bin_${bin.id}`, x: bin.x, z: bin.z, r: 0.42 });
  }

  // 13. Tree trunks
  for (const tr of CAMPUS_TREES) {
    circles.push({ id: `tree_${tr.id}`, x: tr.x, z: tr.z, r: tr.variant === 'palm' ? 0.48 : 0.72 });
  }

  // 14. Southern Edge Open Drainage Ditch (Parit)
  for (const ditch of SOUTH_DITCH_SEGMENTS) {
    boxes.push({
      id: ditch.id,
      minX: ditch.minX,
      maxX: ditch.maxX,
      minZ: ditch.minZ,
      maxZ: ditch.maxZ,
    });
  }

  // 15. Southern Edge Dense Front Foliage Hedge Wall (Pagar Tanaman Depan)
  for (const hedge of SOUTH_FRONT_HEDGES) {
    boxes.push({
      id: hedge.id,
      minX: hedge.minX,
      maxX: hedge.maxX,
      minZ: hedge.minZ,
      maxZ: hedge.maxZ,
    });
  }

  // 16. Palang Pintu Gedung Ditsintek (kotak mesin kuning + lengan palang horizontal tertutup + 4 bollard kuning & rantai melengkung)
  // Celah pejalan kaki barat (-22.4..-20.65) dan timur (-11.08..-9.45) terbuka lega agar pemain bisa lewat jalan kaki tanpa tersangkut.
  boxes.push({ ...DITSINTEK_BARRIER_SPEC.armCollision });
  boxes.push({ ...DITSINTEK_BARRIER_SPEC.chainCollision });
  for (const b of DITSINTEK_BARRIER_SPEC.bollards) {
    circles.push({ id: b.id, x: b.x, z: b.z, r: 0.18 });
  }

  // 17. Bangku Batu + Meja Batu Beratap Tenda Lab PSI (hanya collider set meja-bangku batu & 4 tiang sudut tenda; lorong sekeliling & tengah lega)
  for (const s of LAB_PSI_SEATING_SPEC.sets) {
    boxes.push({
      id: s.id,
      minX: s.x - s.tableWidth / 2,
      maxX: s.x + s.tableWidth / 2,
      minZ: s.z - s.benchSpanZ / 2,
      maxZ: s.z + s.benchSpanZ / 2,
    });
  }
  for (const p of LAB_PSI_SEATING_SPEC.poles) {
    circles.push({ id: p.id, x: p.x, z: p.z, r: 0.16 });
  }

  return { circles, boxes };
}
