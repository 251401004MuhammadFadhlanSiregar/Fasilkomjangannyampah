import { CHAPTER_SPAWNS } from './rules';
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
  DIREKTORAT_SI_BUILDING,
  DITSINTEK_BARRIER_SPEC,
  FASILKOM_SIGN_WALL,
  FLAGPOLE_SPEC,
  GARDEN_BENCHES,
  GARDEN_POND,
  GAZEBO_SPEC,
  GEDUNG_A,
  GEDUNG_A_CERAMIC_PLAZA,
  GEDUNG_B,
  GEDUNG_C,
  GEDUNG_D_BACK_WING,
  GEDUNG_D_EAST_WING,
  GEDUNG_DITSINTEK,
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
  PENDOPO_SPEC,
  PLAZA_NORTH_APRON_RECT,
  PODIUM_SPEC,
  S,
  SOUTH_DITCH_BRIDGES,
  SOUTH_DITCH_SEGMENTS,
  SOUTH_FRONT_HEDGES,
  STORY_ROUTE_WAYPOINTS,
  USU_PRESS_BUILDING,
  WAYFINDING_SIGNPOSTS,
  WHITE_PLANTERS,
  WIFI_CORNER_SPEC,
  WORLD_BOUND,
  WORLD_SCALE,
  type StoryRouteKey,
} from './worldData';

export type DevMapCategory =
  | 'academic'
  | 'facility'
  | 'canteen_parking'
  | 'plaza_nature'
  | 'gate_landmark'
  | 'road'
  | 'paving_strip'
  | 'parit'
  | 'front_hedge'
  | 'hedge'
  | 'bin'
  | 'signpost'
  | 'spawn'
  | 'npc'
  | 'spot';

export interface DevMapRectItem {
  id: string;
  name: string;
  shortLabel?: string;
  category: DevMapCategory;
  shape: 'rect';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  centerX: number;
  centerZ: number;
  width: number;
  depth: number;
  color: string;
  stroke: string;
  note?: string;
}

export interface DevMapCircleItem {
  id: string;
  name: string;
  shortLabel?: string;
  category: DevMapCategory;
  shape: 'circle' | 'octagon';
  centerX: number;
  centerZ: number;
  radius: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  width: number;
  depth: number;
  color: string;
  stroke: string;
  note?: string;
}

export type DevMapFeature = DevMapRectItem | DevMapCircleItem;

export interface DevMapPointItem {
  id: string;
  name: string;
  shortLabel?: string;
  category: 'bin' | 'signpost' | 'spawn' | 'npc' | 'spot';
  x: number;
  z: number;
  radius?: number;
  missionIndex?: number;
  color: string;
  note?: string;
}

export interface DevMapRouteSpec {
  key: StoryRouteKey;
  label: string;
  color: string;
  waypoints: Array<{ id: string; x: number; z: number; label: string }>;
}

export interface CampusDevMapSnapshot {
  meta: {
    campus: string;
    coordinateSystem: string;
    worldBound: number;
    worldScale: number;
    worldSizeMeters: number;
    generatedAt: string;
  };
  roads: DevMapRectItem[];
  paritAndBridges: DevMapRectItem[];
  frontHedges: DevMapRectItem[];
  pavingStrips: DevMapRectItem[];
  plazasAndLots: DevMapRectItem[];
  buildingsAndLandmarks: DevMapFeature[];
  hedgesAndShrubs: DevMapFeature[];
  bins: DevMapPointItem[];
  signposts: DevMapPointItem[];
  spawns: DevMapPointItem[];
  npcs: DevMapPointItem[];
  spots: DevMapPointItem[];
  routes: DevMapRouteSpec[];
  smallProps: {
    treesCount: number;
    lampsCount: number;
    plantersCount: number;
    benchesCount: number;
    canteenTablesCount: number;
    motorcycleRows: typeof MOTORCYCLE_ROWS;
  };
}

function makeRect(
  id: string,
  name: string,
  category: DevMapCategory,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  color: string,
  stroke: string,
  shortLabel?: string,
  note?: string,
): DevMapRectItem {
  const width = Number((maxX - minX).toFixed(2));
  const depth = Number((maxZ - minZ).toFixed(2));
  const centerX = Number(((minX + maxX) / 2).toFixed(2));
  const centerZ = Number(((minZ + maxZ) / 2).toFixed(2));
  return {
    id,
    name,
    shortLabel,
    category,
    shape: 'rect',
    minX: Number(minX.toFixed(2)),
    maxX: Number(maxX.toFixed(2)),
    minZ: Number(minZ.toFixed(2)),
    maxZ: Number(maxZ.toFixed(2)),
    centerX,
    centerZ,
    width,
    depth,
    color,
    stroke,
    note,
  };
}

function makeCenteredRect(
  id: string,
  name: string,
  category: DevMapCategory,
  x: number,
  z: number,
  width: number,
  depth: number,
  color: string,
  stroke: string,
  shortLabel?: string,
  note?: string,
): DevMapRectItem {
  return makeRect(
    id,
    name,
    category,
    x - width / 2,
    x + width / 2,
    z - depth / 2,
    z + depth / 2,
    color,
    stroke,
    shortLabel,
    note,
  );
}

function makeCircle(
  id: string,
  name: string,
  category: DevMapCategory,
  centerX: number,
  centerZ: number,
  radius: number,
  color: string,
  stroke: string,
  shape: 'circle' | 'octagon' = 'circle',
  shortLabel?: string,
  note?: string,
): DevMapCircleItem {
  const diameter = Number((radius * 2).toFixed(2));
  return {
    id,
    name,
    shortLabel,
    category,
    shape,
    centerX: Number(centerX.toFixed(2)),
    centerZ: Number(centerZ.toFixed(2)),
    radius: Number(radius.toFixed(2)),
    minX: Number((centerX - radius).toFixed(2)),
    maxX: Number((centerX + radius).toFixed(2)),
    minZ: Number((centerZ - radius).toFixed(2)),
    maxZ: Number((centerZ + radius).toFixed(2)),
    width: diameter,
    depth: diameter,
    color,
    stroke,
    note,
  };
}

export const DEV_MAP_LEGEND: Array<{
  id: string;
  label: string;
  color: string;
  border?: string;
  group: 'structure' | 'route' | 'marker';
}> = [
  { id: 'academic', label: 'Gedung Akademik (A–E, Ditsintek, Dir. SI, Lab PSI)', color: '#3B82F6', border: '#1D4ED8', group: 'structure' },
  { id: 'facility', label: 'Fasilitas (Musholla, Pendopo, Oktagon, Wifi, USU Press, Bangku Batu PSI)', color: '#14B8A6', border: '#0F766E', group: 'structure' },
  { id: 'canteen_parking', label: 'Kantin Ten & Parkiran Mahasiswa / Mobil', color: '#F59E0B', border: '#B45309', group: 'structure' },
  { id: 'gate_landmark', label: 'Gerbang, Palang Ditsintek & Dinding Bata Fasilkom-TI', color: '#EF4444', border: '#B91C1C', group: 'structure' },
  { id: 'plaza_nature', label: 'Plaza Keramik, Beringin, Kolam Kura-Kura & Jalan Akses Paving', color: '#22C55E', border: '#15803D', group: 'structure' },
  { id: 'road', label: 'Jalan Aspal (5 Jalur Kampus, Jl. Universitas, Jl. Alumni)', color: '#475569', border: '#334155', group: 'structure' },
  { id: 'parit', label: 'Parit Drainase Terbuka (Air + Bibir Beton)', color: '#0E7490', border: '#67E8F9', group: 'structure' },
  { id: 'front_hedge', label: 'Pagar Tanaman Depan (Dinding Daun)', color: '#166534', border: '#86EFAC', group: 'structure' },
  { id: 'paving_strip', label: 'Strip Paving Rute Cerita', color: '#C2593F', border: '#9A3412', group: 'structure' },
  { id: 'route_prologue', label: 'Rute Prolog → Kantin Ten', color: '#38BDF8', group: 'route' },
  { id: 'route_chapter2', label: 'Rute Bab 1 → Pendopo (Nadia)', color: '#34D399', group: 'route' },
  { id: 'route_chapter3', label: 'Rute Bab 2 → Ruang Kelas Gedung D', color: '#FB923C', group: 'route' },
  { id: 'marker_spawn', label: 'Posisi Spawn Bab', color: '#A855F7', group: 'marker' },
  { id: 'marker_npc', label: 'NPC (Bima, Bu Tini, Nadia, Pak Darman, Oren)', color: '#EC4899', group: 'marker' },
  { id: 'marker_spot', label: 'Spot Tugas Tiap Bab (6 Spot)', color: '#FACC15', group: 'marker' },
  { id: 'marker_bin', label: 'Tong Sampah Hijau (8)', color: '#16A34A', group: 'marker' },
  { id: 'marker_sign', label: 'Papan Penunjuk Arah (5)', color: '#94A3B8', group: 'marker' },
  { id: 'marker_hedge', label: 'Semak & Pagar Tanaman Pendek', color: '#4D7C0F', group: 'marker' },
];

export function buildCampusDevMapData(): CampusDevMapSnapshot {
  // Exact 3D road meshes from CampusEngine.ts (scaled 1.75x)
  const roads: DevMapRectItem[] = [
    makeCenteredRect(
      'road_jl_universitas',
      'Jl. Universitas',
      'road',
      0,
      S(52.9),
      S(116.0),
      S(7.4),
      '#334155',
      '#64748B',
      'Jl. Universitas',
      'Jalan utama selatan di depan gerbang Fasilkom-TI',
    ),
    makeCenteredRect(
      'road_jl_alumni',
      'Jl. Alumni',
      'road',
      S(50.0),
      S(-4.0),
      S(7.6),
      S(118.0),
      '#334155',
      '#64748B',
      'Jl. Alumni',
      'Jalan luar di sisi timur kampus',
    ),
    makeCenteredRect(
      'road_utama',
      'Jalan Utama',
      'road',
      S(-9.0),
      S(7.0),
      S(7.6),
      S(86.0),
      '#475569',
      '#94A3B8',
      'Jl. Utama (5a)',
      'Koridor utara-selatan dari Gerbang melewati B–A, Ditsintek, Gedung E',
    ),
    makeCenteredRect(
      'road_melintang_selatan',
      'Jalan Melintang Selatan',
      'road',
      S(8.4),
      S(24.0),
      S(42.4),
      S(5.4),
      '#475569',
      '#94A3B8',
      'Jl. Melintang Selatan (5b)',
      'Penghubung barat-timur selatan blok tengah',
    ),
    makeCenteredRect(
      'road_tengah_blok',
      'Jalan Tengah Blok',
      'road',
      S(6.5),
      S(1.0),
      S(5.0),
      S(51.0),
      '#475569',
      '#94A3B8',
      'Jl. Tengah Blok (5c)',
      'Antara kolom Ditsintek/E dan Gedung C/D',
    ),
    makeCenteredRect(
      'road_sisi_timur',
      'Jalan Sisi Timur',
      'road',
      S(26.0),
      S(-6.5),
      S(5.2),
      S(72.0),
      '#475569',
      '#94A3B8',
      'Jl. Sisi Timur (5d)',
      'Sisi timur Gedung C, D, dan Oktagon menuju Parkiran Mahasiswa',
    ),
    makeCenteredRect(
      'road_melintang_utara',
      'Jalan Melintang Utara',
      'road',
      S(8.4),
      S(-22.0),
      S(41.5),
      S(5.2),
      '#475569',
      '#94A3B8',
      'Jl. Melintang Utara (5e)',
      'Penghubung barat-timur utara Gedung E dan Gedung D',
    ),
    makeCenteredRect(
      'road_koridor_cd',
      'Koridor Penghubung C–D',
      'road',
      S(16.2),
      S(0.4),
      S(19.5),
      S(3.6),
      '#64748B',
      '#94A3B8',
      'Koridor C–D',
    ),
    makeCenteredRect(
      'road_koridor_de',
      'Koridor Ditsintek–E',
      'road',
      S(-0.8),
      S(0.4),
      S(12.0),
      S(3.2),
      '#64748B',
      '#94A3B8',
      'Koridor Ditsintek–E',
    ),
    makeCenteredRect(
      'road_trotoar_depan',
      'Apron Trotoar Depan (Antara Pagar & Parit)',
      'road',
      0,
      S(46.675),
      S(116.0),
      S(1.65),
      '#525B6B',
      '#64748B',
      'Trotoar Selatan',
    ),
    makeRect(
      'road_promenade_depan',
      'Tepian Selatan Plaza Keramik',
      'road',
      GEDUNG_A_CERAMIC_PLAZA.southBorder.minX,
      GEDUNG_A_CERAMIC_PLAZA.southBorder.maxX,
      GEDUNG_A_CERAMIC_PLAZA.southBorder.minZ,
      GEDUNG_A_CERAMIC_PLAZA.southBorder.maxZ,
      '#5A6577',
      '#94A3B8',
      'Tepian Plaza',
    ),
  ];

  // Open drainage ditch (Parit) along north side of Jl. Universitas + Gate Culvert
  const paritAndBridges: DevMapRectItem[] = [
    ...SOUTH_DITCH_SEGMENTS.map((seg) =>
      makeRect(
        seg.id,
        seg.label,
        'parit',
        seg.minX,
        seg.maxX,
        seg.minZ,
        seg.maxZ,
        '#0E7490',
        '#94A3B8',
        'Parit',
        'Saluran drainase terbuka dengan bibir beton abu-abu dan air biru kehijauan keruh',
      ),
    ),
    ...SOUTH_DITCH_BRIDGES.map((br) =>
      makeRect(
        br.id,
        br.label,
        'road',
        br.minX,
        br.maxX,
        br.minZ,
        br.maxZ,
        '#475569',
        '#E2E8F0',
        'Gorong-Gorong',
        'Penutup gorong-gorong di mulut gerbang & zebra crossing (bebas hambatan)',
      ),
    ),
  ];

  // Dense front foliage hedge wall (Pagar Tanaman Depan) north of the parit
  const frontHedgeLabels: Record<string, string> = {
    front_hedge_kiri: 'Pagar Tanaman Depan Kiri (Depan Parkiran Mobil & Gedung B)',
    front_hedge_kanan: 'Pagar Tanaman Depan Kanan (Depan Gedung A, Plaza, Dinding Fasilkom-TI & Pendopo)',
  };
  const frontHedges: DevMapRectItem[] = SOUTH_FRONT_HEDGES.map((h) =>
    makeRect(
      h.id,
      frontHedgeLabels[h.id] ?? 'Pagar Tanaman Depan',
      'front_hedge',
      h.minX,
      h.maxX,
      h.minZ,
      h.maxZ,
      '#166534',
      '#86EFAC',
      'Pagar Tanaman Depan',
      `Dinding pagar daun rapat tinggi ~${h.height.toFixed(2)}m di utara parit`,
    ),
  );

  const pavingStrips: DevMapRectItem[] = GUIDE_PAVING_STRIPS.map((strip) =>
    makeCenteredRect(
      strip.id,
      `Strip Paving (${strip.id})`,
      'paving_strip',
      strip.x,
      strip.z,
      strip.width,
      strip.length,
      '#C2593F',
      '#EA580C',
    ),
  );

  // Paved plazas & open lots
  const plazasAndLots: DevMapRectItem[] = [
    makeRect(
      'plaza_keramik_gedung_a_selatan',
      'Plaza Keramik Depan Gedung A',
      'plaza_nature',
      GEDUNG_A_CERAMIC_PLAZA.southWing.minX,
      GEDUNG_A_CERAMIC_PLAZA.southWing.maxX,
      GEDUNG_A_CERAMIC_PLAZA.southWing.minZ,
      GEDUNG_A_CERAMIC_PLAZA.southWing.maxZ,
      '#334E42',
      '#4ADE80',
      'Plaza Keramik Depan A',
      'Pelataran ubin keramik kotak-kotak abu-putih di muka selatan Gedung A & lokasi Tiang Bendera (menyambung mulus ke Plaza Checker)',
    ),
    makeRect(
      'plaza_keramik_gedung_a_timur',
      'Plaza Keramik Samping Gedung A',
      'plaza_nature',
      GEDUNG_A_CERAMIC_PLAZA.eastWing.minX,
      GEDUNG_A_CERAMIC_PLAZA.eastWing.maxX,
      GEDUNG_A_CERAMIC_PLAZA.eastWing.minZ,
      GEDUNG_A_CERAMIC_PLAZA.eastWing.maxZ,
      '#334E42',
      '#4ADE80',
      'Plaza Keramik Samping A',
      'Pelataran ubin keramik kotak-kotak abu-putih di sisi timur Gedung A menyambung mulus dengan Plaza Checker',
    ),
    makeRect(
      'plaza_checker',
      'Plaza Ubin Kotak-Kotak (Plaza Beringin)',
      'plaza_nature',
      CHECKER_PLAZA_RECT.minX,
      CHECKER_PLAZA_RECT.maxX,
      CHECKER_PLAZA_RECT.minZ,
      CHECKER_PLAZA_RECT.maxZ,
      '#334E42',
      '#4ADE80',
      'Plaza',
      'Plaza ubin catur utama menyatu dengan Plaza Keramik Gedung A — Pohon Beringin & bangku melingkar di tengah',
    ),
    makeCenteredRect(
      'plaza_selatan_blok_tengah',
      'Plaza Terbuka Selatan Blok Tengah',
      'plaza_nature',
      S(8.4),
      S(25.3),
      S(42.8),
      S(11.0),
      '#2B3D38',
      '#475569',
      'Apron Selatan',
    ),
    makeRect(
      'plaza_beringin',
      'Apron Utara Plaza Checker',
      'plaza_nature',
      PLAZA_NORTH_APRON_RECT.minX,
      PLAZA_NORTH_APRON_RECT.maxX,
      PLAZA_NORTH_APRON_RECT.minZ,
      PLAZA_NORTH_APRON_RECT.maxZ,
      '#2F4A3E',
      '#4ADE80',
      'Apron Utara Plaza',
    ),
    makeCenteredRect(
      'lot_parkiran_mahasiswa',
      'Parkiran Mahasiswa',
      'canteen_parking',
      S(14.2),
      S(-37.8),
      S(20.6),
      S(10.6),
      '#453520',
      '#F59E0B',
      'Parkiran Mahasiswa',
      'Area parkir motor mahasiswa (4 deret motor + lorong lebar menuju Kantin Ten)',
    ),
    makeCenteredRect(
      'lot_teras_kantin',
      'Teras Kantin Ten',
      'canteen_parking',
      S(15.0),
      S(-47.2),
      S(22.0),
      S(10.5),
      '#574021',
      '#FBBF24',
      'Teras Kantin Ten',
      'Area makan terbuka Kantin Ten (5 meja payung)',
    ),
    ...PEDESTRIAN_ACCESS_WAYS.map((way) =>
      makeRect(
        way.id,
        way.label,
        'plaza_nature',
        way.minX,
        way.maxX,
        way.minZ,
        way.maxZ,
        '#6B675E',
        '#D6D1C4',
        'Jalan Akses Paving',
        `${way.note} (paving blok pejalan kaki, non-aspal tanpa marka)`,
      ),
    ),
  ];

  // All major buildings & landmarks
  const buildingsAndLandmarks: DevMapFeature[] = [
    // Academic Buildings
    makeRect(
      GEDUNG_B.id,
      'Gedung B',
      'academic',
      GEDUNG_B.minX,
      GEDUNG_B.maxX,
      GEDUNG_B.minZ,
      GEDUNG_B.maxZ,
      '#2563EB',
      '#93C5FD',
      'Gedung B',
      'Sisi barat daya gerbang masuk',
    ),
    makeRect(
      GEDUNG_A.id,
      'Gedung A',
      'academic',
      GEDUNG_A.minX,
      GEDUNG_A.maxX,
      GEDUNG_A.minZ,
      GEDUNG_A.maxZ,
      '#2563EB',
      '#93C5FD',
      'Gedung A',
      'Sisi timur gerbang masuk, barat Plaza & Pendopo',
    ),
    makeRect(
      GEDUNG_DITSINTEK.id,
      'Gedung Ditsintek',
      'academic',
      GEDUNG_DITSINTEK.minX,
      GEDUNG_DITSINTEK.maxX,
      GEDUNG_DITSINTEK.minZ,
      GEDUNG_DITSINTEK.maxZ,
      '#2563EB',
      '#93C5FD',
      'Gedung Ditsintek',
      'Gedung persegi panjang memanjang timur-barat (16.30m × 8.45m, rasio 1.93:1) di blok tengah barat selatan; sela belakang terbuka untuk Jalan Akses Paving; palang barrier di sisi barat daya',
    ),
    makeRect(
      GEDUNG_E.id,
      'Gedung E',
      'academic',
      GEDUNG_E.minX,
      GEDUNG_E.maxX,
      GEDUNG_E.minZ,
      GEDUNG_E.maxZ,
      '#2563EB',
      '#93C5FD',
      'Gedung E',
      'Blok tengah kolom barat bagian utara',
    ),
    makeRect(
      GEDUNG_C.id,
      'Gedung C',
      'academic',
      GEDUNG_C.minX,
      GEDUNG_C.maxX,
      GEDUNG_C.minZ,
      GEDUNG_C.maxZ,
      '#2563EB',
      '#93C5FD',
      'Gedung C',
      'Blok tengah kolom timur bagian selatan',
    ),
    makeRect(
      'gedung_d',
      'Gedung D (Sayap Belakang)',
      'academic',
      GEDUNG_D_BACK_WING.minX,
      GEDUNG_D_BACK_WING.maxX,
      GEDUNG_D_BACK_WING.minZ,
      GEDUNG_D_BACK_WING.maxZ,
      '#1D4ED8',
      '#93C5FD',
      'Gedung D',
      'Blok tengah kolom timur bagian utara (sayap utara)',
    ),
    makeRect(
      'gedung_d_east',
      'Gedung D (Sayap Timur)',
      'academic',
      GEDUNG_D_EAST_WING.minX,
      GEDUNG_D_EAST_WING.maxX,
      GEDUNG_D_EAST_WING.minZ,
      GEDUNG_D_EAST_WING.maxZ,
      '#1D4ED8',
      '#93C5FD',
      'Gedung D Timur',
    ),
    makeRect(
      'ruang_kelas_d101',
      'Ruang Kelas Gedung D (Bab 3)',
      'academic',
      CLASSROOM_BOUNDS.minX,
      CLASSROOM_BOUNDS.maxX,
      CLASSROOM_BOUNDS.minZ,
      CLASSROOM_BOUNDS.maxZ,
      '#2563EB',
      '#FDE047',
      'Ruang Kelas D',
      'Ruang kelas dapat dimasuki lewat koridor selatan — lokasi Bab 3',
    ),
    makeRect(
      DIREKTORAT_SI_BUILDING.id,
      'Direktorat SI',
      'academic',
      DIREKTORAT_SI_BUILDING.minX,
      DIREKTORAT_SI_BUILDING.maxX,
      DIREKTORAT_SI_BUILDING.minZ,
      DIREKTORAT_SI_BUILDING.maxZ,
      '#3B82F6',
      '#BFDBFE',
      'Direktorat SI',
      'Sisi barat Jalan Utama, barat Gedung Ditsintek',
    ),
    makeRect(
      LAB_PSI_BUILDING.id,
      'Lab PSI — Pusat Sistem Informasi',
      'academic',
      LAB_PSI_BUILDING.minX,
      LAB_PSI_BUILDING.maxX,
      LAB_PSI_BUILDING.minZ,
      LAB_PSI_BUILDING.maxZ,
      '#1D4ED8',
      '#93C5FD',
      'Lab PSI',
      'Satu kompleks Lab PSI (Pusat Sistem Informasi) di belakang Kolam Kura-Kura & Gazebo, menghadap timur ke jalan akses paving & Bangku Batu PSI',
    ),
    makeRect(
      LAB_PSI_ANNEX_BUILDING.id,
      'Bangunan Pendukung Lab PSI',
      'facility',
      LAB_PSI_ANNEX_BUILDING.minX,
      LAB_PSI_ANNEX_BUILDING.maxX,
      LAB_PSI_ANNEX_BUILDING.minZ,
      LAB_PSI_ANNEX_BUILDING.maxZ,
      '#0F766E',
      '#5EEAD4',
      'Pendukung PSI',
      'Sayap pendukung institusional yang menempel menyatu langsung di sisi utara Lab PSI (Z=-19.2), satu kompleks dengan Lab PSI',
    ),
    makeRect(
      LAB_PSI_SEATING_SPEC.id,
      'Bangku Batu PSI (Beratap Tenda)',
      'facility',
      LAB_PSI_SEATING_SPEC.minX,
      LAB_PSI_SEATING_SPEC.maxX,
      LAB_PSI_SEATING_SPEC.minZ,
      LAB_PSI_SEATING_SPEC.maxZ,
      '#0D9488',
      '#A7F3D0',
      'Bangku Batu PSI',
      'Area duduk 2 set meja batu + bangku batu berat beratap tenda di depan Lab PSI & selatan Kolam Kura-Kura',
    ),

    // Facilities & Pavilions
    makeRect(
      MUSALA_BUILDING.id,
      'Musholla',
      'facility',
      MUSALA_BUILDING.minX,
      MUSALA_BUILDING.maxX,
      MUSALA_BUILDING.minZ,
      MUSALA_BUILDING.maxZ,
      '#0D9488',
      '#5EEAD4',
      'Musholla',
      'Tepat di utara Gedung B',
    ),
    makeCenteredRect(
      'pendopo',
      'Pendopo',
      'facility',
      PENDOPO_SPEC.x,
      PENDOPO_SPEC.z,
      PENDOPO_SPEC.width,
      PENDOPO_SPEC.depth,
      '#0D9488',
      '#5EEAD4',
      'Pendopo',
      'Pendopo terbuka (dapat dimasuki) di timur Gedung A & Plaza — Bab 2',
    ),
    makeRect(
      'podium_pendopo',
      'Podium Pendopo',
      'facility',
      PODIUM_SPEC.minX,
      PODIUM_SPEC.maxX,
      PODIUM_SPEC.minZ,
      PODIUM_SPEC.maxZ,
      '#0F766E',
      '#99F6E4',
      'Podium',
    ),
    makeRect(
      USU_PRESS_BUILDING.id,
      'USU Press',
      'facility',
      USU_PRESS_BUILDING.minX,
      USU_PRESS_BUILDING.maxX,
      USU_PRESS_BUILDING.minZ,
      USU_PRESS_BUILDING.maxZ,
      '#0D9488',
      '#5EEAD4',
      'USU Press',
      'Fotokopi / USU Press di barat laut',
    ),
    makeCircle(
      'oktagon',
      'Oktagon',
      'facility',
      OCTAGON_SPEC.x,
      OCTAGON_SPEC.z,
      OCTAGON_SPEC.radius,
      '#0D9488',
      '#5EEAD4',
      'octagon',
      'Oktagon',
      'Tepat di utara Gedung D, selatan Parkiran Mahasiswa',
    ),
    makeCenteredRect(
      'wifi_corner',
      'Wifi Corner',
      'facility',
      WIFI_CORNER_SPEC.x,
      WIFI_CORNER_SPEC.z,
      WIFI_CORNER_SPEC.width,
      WIFI_CORNER_SPEC.depth,
      '#0D9488',
      '#5EEAD4',
      'Wifi Corner',
      'Sisi barat Parkiran Mahasiswa',
    ),
    makeRect(
      GUARD_POST.id,
      'Pos Satpam',
      'facility',
      GUARD_POST.minX,
      GUARD_POST.maxX,
      GUARD_POST.minZ,
      GUARD_POST.maxZ,
      '#0F766E',
      '#99F6E4',
      'Pos Satpam',
    ),

    // Canteen & Parking
    makeCenteredRect(
      'kantin_ten',
      'Kantin Ten',
      'canteen_parking',
      CANTEEN_STALL.x,
      CANTEEN_STALL.z,
      CANTEEN_STALL.width,
      CANTEEN_STALL.depth,
      '#D97706',
      '#FDE68A',
      'Kantin Ten',
      'Ten Coffee by Talenta — lokasi Bab 1 (paling utara)',
    ),
    makeRect(
      'parkiran_mobil',
      'Parkiran Mobil',
      'canteen_parking',
      CAR_PARKING_CANOPY.minX,
      CAR_PARKING_CANOPY.maxX,
      CAR_PARKING_CANOPY.minZ,
      CAR_PARKING_CANOPY.maxZ,
      '#B45309',
      '#FCD34D',
      'Parkiran Mobil',
      'Kanopi parkir mobil sisi barat Gedung B',
    ),
    ...MOTORCYCLE_ROWS.map((row, i) =>
      makeRect(
        `moto_${row.id}`,
        `Deret Motor ${i + 1} (Parkiran Mahasiswa)`,
        'canteen_parking',
        row.minX,
        row.maxX,
        row.minZ,
        row.maxZ,
        '#92400E',
        '#FBBF24',
        `Motor ${i + 1}`,
      ),
    ),

    // Gate & Brick Sign Wall
    makeRect(
      'gerbang_awal',
      'Gerbang Masuk (GATE AWAL)',
      'gate_landmark',
      S(-14.2),
      S(-3.8),
      S(45.6),
      S(49.0),
      '#DC2626',
      '#FCA5A5',
      'Gerbang',
      `Portal masuk hitam-putih miring di X=${S(-9.0)} menuju Jl. Utama`,
    ),
    makeCenteredRect(
      'dinding_fasilkom',
      'Dinding Bata Fasilkom-TI',
      'gate_landmark',
      FASILKOM_SIGN_WALL.x,
      FASILKOM_SIGN_WALL.z,
      FASILKOM_SIGN_WALL.width,
      FASILKOM_SIGN_WALL.depth,
      '#B91C1C',
      '#FCA5A5',
      'Dinding Bata Fasilkom-TI',
      'Dinding bata merah bertuliskan Fasilkom-TI menghadap Jl. Universitas',
    ),

    // Nature Landmarks (Beringin, Kolam Kura-Kura, Gazebo, Tiang Bendera)
    makeCircle(
      'kolam_kura_kura',
      'Kolam Kura-Kura',
      'plaza_nature',
      GARDEN_POND.x,
      GARDEN_POND.z,
      GARDEN_POND.radius,
      '#0284C7',
      '#7DD3FC',
      'circle',
      'Kolam Kura-Kura',
      'Barat Gedung E, antara Direktorat SI dan USU Press',
    ),
    makeCenteredRect(
      'gazebo_kolam',
      'Gazebo Kolam',
      'facility',
      GAZEBO_SPEC.x,
      GAZEBO_SPEC.z,
      GAZEBO_SPEC.size,
      GAZEBO_SPEC.size,
      '#0F766E',
      '#99F6E4',
      'Gazebo',
    ),
    makeCircle(
      'pohon_beringin',
      'Pohon Beringin & Bangku Melingkar',
      'plaza_nature',
      BERINGIN_SPEC.x,
      BERINGIN_SPEC.z,
      BERINGIN_SPEC.benchRadius,
      '#15803D',
      '#86EFAC',
      'circle',
      'Beringin',
      `Tengah Plaza Checker — radius batang ${BERINGIN_SPEC.trunkRadius}m, bangku melingkar ${BERINGIN_SPEC.benchRadius}m`,
    ),
    makeCircle(
      'tiang_bendera',
      'Tiang Bendera (Depan Gedung A)',
      'gate_landmark',
      FLAGPOLE_SPEC.x,
      FLAGPOLE_SPEC.z,
      1.22,
      '#EF4444',
      '#FECACA',
      'circle',
      'Tiang Bendera',
      'Tepat di muka selatan Gedung A sejajar sumbu pintu lobi di atas plaza keramik',
    ),
    makeRect(
      'palang_ditsintek',
      'Palang Ditsintek (Barrier & Tiang Berantai)',
      'gate_landmark',
      DITSINTEK_BARRIER_SPEC.chainCollision.minX,
      DITSINTEK_BARRIER_SPEC.armCollision.maxX,
      DITSINTEK_BARRIER_SPEC.armCollision.minZ,
      DITSINTEK_BARRIER_SPEC.chainCollision.maxZ,
      '#F59E0B',
      '#DC2626',
      'Palang Ditsintek',
      `Kotak mesin kuning X:${DITSINTEK_BARRIER_SPEC.housing.x} Z:${DITSINTEK_BARRIER_SPEC.housing.z}, palang putih-merah horizontal tertutup X:${DITSINTEK_BARRIER_SPEC.arm.endX}..${DITSINTEK_BARRIER_SPEC.arm.startX}, ${DITSINTEK_BARRIER_SPEC.bollards.length} tiang bollard kuning berantai melengkung Z:${DITSINTEK_BARRIER_SPEC.bollardsZ} (X:${DITSINTEK_BARRIER_SPEC.bollards[0].x}..${DITSINTEK_BARRIER_SPEC.bollards[DITSINTEK_BARRIER_SPEC.bollards.length - 1].x}). Celah pejalan kaki barat X:${DITSINTEK_BARRIER_SPEC.pedestrianGaps.west.minX}..${DITSINTEK_BARRIER_SPEC.pedestrianGaps.west.maxX}, timur X:${DITSINTEK_BARRIER_SPEC.pedestrianGaps.east.minX}..${DITSINTEK_BARRIER_SPEC.pedestrianGaps.east.maxX}.`,
    ),
  ];

  // Hedges & decorative shrubs
  const hedgesAndShrubs: DevMapFeature[] = [
    ...CENTRAL_SOUTH_HEDGES.map((h) =>
      makeRect(
        h.id,
        h.id === 'hedge_south_ditsintek'
          ? 'Pagar Tanaman Muka Ditsintek'
          : 'Pagar Tanaman Muka Gedung C',
        'hedge',
        h.minX,
        h.maxX,
        h.minZ,
        h.maxZ,
        '#4D7C0F',
        '#A3E635',
        'Pagar Tanaman',
      ),
    ),
    ...CAMPUS_SHRUBS.map((s, idx) =>
      makeCircle(
        `shrub_${idx + 1}`,
        `Semak Hias #${idx + 1}`,
        'hedge',
        s.x,
        s.z,
        0.55 * s.scale,
        s.kind === 'purple' ? '#7E22CE' : '#4D7C0F',
        s.kind === 'purple' ? '#D8B4FE' : '#BEF264',
        'circle',
      ),
    ),
  ];

  const bins: DevMapPointItem[] = GENERAL_BINS.map((b) => ({
    id: b.id,
    name: `Tong Sampah (${b.id})`,
    shortLabel: 'Tong',
    category: 'bin',
    x: b.x,
    z: b.z,
    radius: 0.42,
    color: '#16A34A',
    note: `Zona: ${b.zone}`,
  }));

  const signposts: DevMapPointItem[] = WAYFINDING_SIGNPOSTS.map((s) => ({
    id: s.id,
    name: `Papan Penunjuk (${s.id})`,
    shortLabel: 'Papan',
    category: 'signpost',
    x: s.x,
    z: s.z,
    radius: 0.5,
    color: '#CBD5E1',
    note: `Arah: ${s.blades.map((b) => b.label).join(', ')}`,
  }));

  const spawns: DevMapPointItem[] = [
    {
      id: 'spawn_prologue',
      name: 'Spawn Prolog (Gerbang Awal)',
      shortLabel: 'Spawn Prolog',
      category: 'spawn',
      x: CHAPTER_SPAWNS.prologue.x,
      z: CHAPTER_SPAWNS.prologue.z,
      color: '#A855F7',
    },
    {
      id: 'spawn_chapter1',
      name: 'Spawn Bab 1 (Kantin Ten)',
      shortLabel: 'Spawn Bab 1',
      category: 'spawn',
      x: CHAPTER_SPAWNS.chapter1.x,
      z: CHAPTER_SPAWNS.chapter1.z,
      color: '#A855F7',
    },
    {
      id: 'spawn_chapter2',
      name: 'Spawn Bab 2 (Pendopo)',
      shortLabel: 'Spawn Bab 2',
      category: 'spawn',
      x: CHAPTER_SPAWNS.chapter2.x,
      z: CHAPTER_SPAWNS.chapter2.z,
      color: '#A855F7',
    },
    {
      id: 'spawn_chapter3',
      name: 'Spawn Bab 3 (Ruang Kelas Gedung D)',
      shortLabel: 'Spawn Bab 3',
      category: 'spawn',
      x: CHAPTER_SPAWNS.chapter3.x,
      z: CHAPTER_SPAWNS.chapter3.z,
      color: '#A855F7',
    },
    {
      id: 'spawn_epilogue',
      name: 'Spawn Epilog (Gerbang)',
      shortLabel: 'Spawn Epilog',
      category: 'spawn',
      x: CHAPTER_SPAWNS.epilogue.x,
      z: CHAPTER_SPAWNS.epilogue.z,
      color: '#A855F7',
    },
  ];

  // Exact NPC positions from CampusEngine.ts
  const meja4 = CANTEEN_TABLES[0];
  const bench1 = GARDEN_BENCHES[0];
  const npcs: DevMapPointItem[] = [
    {
      id: 'npc_bima',
      name: 'NPC Bima (Kantin Ten · Meja 4)',
      shortLabel: 'Bima',
      category: 'npc',
      x: meja4.x,
      z: Number((meja4.z + 1.65).toFixed(2)),
      color: '#EC4899',
      note: `Epilog berpindah ke Gerbang (${S(-8.0)}, ${S(43.2)})`,
    },
    {
      id: 'npc_bu_tini',
      name: 'NPC Bu Tini (Kantin Ten)',
      shortLabel: 'Bu Tini',
      category: 'npc',
      x: Number((CANTEEN_STALL.x - 1.4).toFixed(2)),
      z: Number((CANTEEN_STALL.z + CANTEEN_STALL.depth * 0.5 + 0.95).toFixed(2)),
      color: '#EC4899',
    },
    {
      id: 'npc_nadia',
      name: 'NPC Nadia (Dalam Pendopo)',
      shortLabel: 'Nadia',
      category: 'npc',
      x: PENDOPO_SPEC.x,
      z: PENDOPO_SPEC.z,
      color: '#EC4899',
      note: 'Memicu Bab 2 saat didekati',
    },
    {
      id: 'npc_pak_darman',
      name: 'NPC Pak Darman (Dekat Beringin & Pendopo)',
      shortLabel: 'Pak Darman',
      category: 'npc',
      x: Number((BERINGIN_SPEC.x + 5.2).toFixed(2)),
      z: Number((BERINGIN_SPEC.z + 2.0).toFixed(2)),
      color: '#EC4899',
    },
    {
      id: 'npc_oren',
      name: 'NPC Oren (Kucing Kampus)',
      shortLabel: 'Oren',
      category: 'npc',
      x: Number((meja4.x - 0.65).toFixed(2)),
      z: meja4.z,
      color: '#F97316',
      note: `Awal di Meja 4; Bab 2 di Pendopo (${(bench1.x - 1.2).toFixed(1)}, ${(bench1.z + 1.4).toFixed(1)}); Bab 3 di pintu Ruang Kelas Gedung D (${(S(11.4) - 1.2).toFixed(1)}, ${(CLASSROOM_BOUNDS.maxZ + 0.4).toFixed(1)})`,
    },
  ];

  const spotColors = ['#FACC15', '#4ADE80', '#FB923C'];
  const spots: DevMapPointItem[] = CAMPUS_SPOTS.map((sp) => ({
    id: sp.id,
    name: `Spot Bab ${sp.missionIndex + 1}: ${sp.name}`,
    shortLabel: `B${sp.missionIndex + 1} · ${sp.name.split('(')[0].trim()}`,
    category: 'spot',
    x: sp.x,
    z: sp.z,
    radius: sp.radius,
    missionIndex: sp.missionIndex,
    color: spotColors[sp.missionIndex] ?? '#FACC15',
    note: `Radius spot ${sp.radius}m · Zona ${sp.zone}`,
  }));

  const routes: DevMapRouteSpec[] = [
    {
      key: 'prologue',
      label: 'Prolog: Gerbang → Kantin Ten',
      color: '#38BDF8',
      waypoints: STORY_ROUTE_WAYPOINTS.prologue.map((w) => ({ ...w })),
    },
    {
      key: 'chapter2',
      label: 'Bab 1 → Bab 2: Kantin Ten → Pendopo',
      color: '#34D399',
      waypoints: STORY_ROUTE_WAYPOINTS.chapter2.map((w) => ({ ...w })),
    },
    {
      key: 'chapter3',
      label: 'Bab 2 → Bab 3: Pendopo → Ruang Kelas Gedung D',
      color: '#FB923C',
      waypoints: STORY_ROUTE_WAYPOINTS.chapter3.map((w) => ({ ...w })),
    },
  ];

  return {
    meta: {
      campus: 'Fasilkom-TI USU',
      coordinateSystem: 'X: Barat(-)..Timur(+), Z: Utara(-)..Selatan(+), 1 unit = 1 meter',
      worldBound: WORLD_BOUND,
      worldScale: WORLD_SCALE,
      worldSizeMeters: Number((WORLD_BOUND * 2).toFixed(2)),
      generatedAt: new Date().toISOString(),
    },
    roads,
    paritAndBridges,
    frontHedges,
    pavingStrips,
    plazasAndLots,
    buildingsAndLandmarks,
    hedgesAndShrubs,
    bins,
    signposts,
    spawns,
    npcs,
    spots,
    routes,
    smallProps: {
      treesCount: CAMPUS_TREES.length,
      lampsCount: CAMPUS_LAMPS.length,
      plantersCount: WHITE_PLANTERS.length,
      benchesCount: GARDEN_BENCHES.length,
      canteenTablesCount: CANTEEN_TABLES.length,
      motorcycleRows: MOTORCYCLE_ROWS,
    },
  };
}

export function buildDevMapExportJson(data: CampusDevMapSnapshot): string {
  return JSON.stringify(data, null, 2);
}
