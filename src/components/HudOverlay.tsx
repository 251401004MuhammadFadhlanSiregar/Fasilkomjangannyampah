import { useEffect, useState } from 'react';
import { MAX_CARRY, formatTimer } from '../game/rules';
import type {
  ChapterId,
  GamePhase,
  HudSnapshot,
  ReturnItemState,
  SpotProgressInfo,
  ToastMessage,
  TrashItemState,
} from '../game/types';
import {
  BERINGIN_SPEC,
  CANTEEN_STALL,
  CHECKER_PLAZA_RECT,
  CLASSROOM_BOUNDS,
  DIREKTORAT_SI_BUILDING,
  DITSINTEK_BARRIER_SPEC,
  FASILKOM_SIGN_WALL,
  FLAGPOLE_SPEC,
  GARDEN_POND,
  GEDUNG_A,
  GEDUNG_A_CERAMIC_PLAZA,
  GEDUNG_B,
  GEDUNG_C,
  GEDUNG_D_BACK_WING,
  GEDUNG_D_CLASS_GOAL,
  GEDUNG_D_EAST_WING,
  GEDUNG_DITSINTEK,
  GEDUNG_E,
  GENERAL_BINS,
  GUIDE_PAVING_STRIPS,
  LAB_PSI_ANNEX_BUILDING,
  LAB_PSI_BUILDING,
  LAB_PSI_SEATING_SPEC,
  MUSALA_BUILDING,
  OCTAGON_SPEC,
  PEDESTRIAN_ACCESS_WAYS,
  PENDOPO_NADIA_GOAL,
  PENDOPO_SPEC,
  PLAZA_NORTH_APRON_RECT,
  PROLOGUE_GOAL,
  S,
  SOUTH_DITCH_SEGMENTS,
  SOUTH_FRONT_HEDGES,
  USU_PRESS_BUILDING,
  WIFI_CORNER_SPEC,
  WORLD_BOUND,
} from '../game/worldData';
import { SpotChecklistNote } from './SpotChecklistNote';

interface HudOverlayProps {
  phase: GamePhase;
  chapterId: ChapterId;
  missionIndex: number;
  responsibilityScore: number;
  cleanlinessScore: number;
  completedSpotsInChapter: number;
  totalSpotsInChapter: number;
  remainingActionsInChapter: number;
  carriedItems: TrashItemState[];
  carriedReturnItem: ReturnItemState | null;
  visibleSpot: SpotProgressInfo | null;
  timerSeconds: number | null;
  hud: HudSnapshot;
  toast: ToastMessage | null;
  scoreFlash: { delta: number; label: string } | null;
  transitTarget?: 'chapter2' | 'chapter3' | null;
  onThrowGeneralBin: () => void;
}

const CHAPTER_SHORT_LABEL: Record<ChapterId, string> = {
  prologue: 'Prolog · Pagi',
  chapter1: 'Bab 1 · Kantin Ten',
  chapter2: 'Bab 2 · Pendopo',
  chapter3: 'Bab 3 · Ruang Kelas Gedung D',
  epilogue: 'Epilog · Senja',
};

const CHAPTER_COMPACT_LABEL: Record<ChapterId, string> = {
  prologue: 'Prolog',
  chapter1: 'Bab 1 · Kantin',
  chapter2: 'Bab 2 · Pendopo',
  chapter3: 'Bab 3 · Kelas D',
  epilogue: 'Epilog',
};

export function HudOverlay({
  phase,
  chapterId,
  missionIndex,
  responsibilityScore,
  cleanlinessScore,
  completedSpotsInChapter,
  totalSpotsInChapter,
  remainingActionsInChapter,
  carriedItems,
  carriedReturnItem,
  visibleSpot,
  timerSeconds,
  hud,
  toast,
  scoreFlash,
  transitTarget = null,
  onThrowGeneralBin,
}: HudOverlayProps) {
  const [mobileMapOpen, setMobileMapOpen] = useState(false);

  useEffect(() => {
    if (phase !== 'playing') {
      setMobileMapOpen(false);
    }
  }, [phase]);

  const isStory = phase === 'story';
  const isPrologue = chapterId === 'prologue';
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
  const isCompactViewport = vw < 1024;
  const showGeneralBinPrompt =
    phase === 'playing' &&
    !isPrologue &&
    hud.nearGeneralBin &&
    carriedItems.length > 0 &&
    hud.nearbyPrompt?.type === 'bin';

  const mapSize = 180;
  const toMapX = (wx: number) => ((wx + WORLD_BOUND) / (WORLD_BOUND * 2)) * mapSize;
  const toMapY = (wz: number) => ((wz + WORLD_BOUND) / (WORLD_BOUND * 2)) * mapSize;
  const toMapRect = (minX: number, maxX: number, minZ: number, maxZ: number) => ({
    x: toMapX(minX),
    y: toMapY(minZ),
    width: Math.max(2, toMapX(maxX) - toMapX(minX)),
    height: Math.max(2, toMapY(maxZ) - toMapY(minZ)),
  });

  // Active chapter target coordinate for minimap marker (always shows where the player needs to go)
  const minimapTarget = hud.activeGoal
    ? hud.activeGoal
    : isPrologue
      ? { x: PROLOGUE_GOAL.x, z: PROLOGUE_GOAL.z, label: 'Kantin Ten' }
      : transitTarget === 'chapter2'
        ? { x: PENDOPO_NADIA_GOAL.x, z: PENDOPO_NADIA_GOAL.z, label: 'Pendopo' }
        : transitTarget === 'chapter3'
          ? { x: GEDUNG_D_CLASS_GOAL.x, z: GEDUNG_D_CLASS_GOAL.z, label: 'Gedung D' }
          : chapterId === 'chapter1'
            ? { x: PROLOGUE_GOAL.x, z: PROLOGUE_GOAL.z, label: 'Kantin Ten' }
            : chapterId === 'chapter2'
              ? { x: PENDOPO_NADIA_GOAL.x, z: PENDOPO_NADIA_GOAL.z, label: 'Pendopo' }
              : chapterId === 'chapter3'
                ? { x: GEDUNG_D_CLASS_GOAL.x, z: GEDUNG_D_CLASS_GOAL.z, label: 'Gedung D' }
                : null;

  const holdPct = hud.holdProgress
    ? Math.round(hud.holdProgress.progress * 100)
    : 0;
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - (hud.holdProgress?.progress ?? 0));

  const minimapSvg = (
      <svg
        width={mapSize}
        height={mapSize}
        viewBox={`0 0 ${mapSize} ${mapSize}`}
        className="w-full h-auto bg-[#E8E4D3] border border-[#1E2420] block"
        aria-label="Denah lokasi kampus Fasilkom-TI USU"
      >
        {/* Outer visual roads: Jl. Universitas (south) & Jl. Alumni (east) */}
        <rect {...toMapRect(-WORLD_BOUND, WORLD_BOUND, S(49.2), S(56.6))} fill="#C7C0AC" />
        <rect {...toMapRect(S(46.2), S(53.8), -WORLD_BOUND, S(56.6))} fill="#C7C0AC" />

        {/* Open paved south-central plaza & north/southeast aprons */}
        <rect {...toMapRect(S(-13.0), S(29.8), S(19.8), S(30.8))} fill="#DDD7C5" />
        <rect {...toMapRect(S(-4.0), S(29.0), S(-52.0), S(-31.0))} fill="#D4CEBC" />
        <rect {...toMapRect(PLAZA_NORTH_APRON_RECT.minX, PLAZA_NORTH_APRON_RECT.maxX, PLAZA_NORTH_APRON_RECT.minZ, PLAZA_NORTH_APRON_RECT.maxZ)} fill="#D4CEBC" />
        {/* Unified Checkerboard Ceramic Plaza (Gedung A Front & East Wings + Main Checker Plaza) */}
        <rect
          {...toMapRect(
            GEDUNG_A_CERAMIC_PLAZA.southWing.minX,
            GEDUNG_A_CERAMIC_PLAZA.southWing.maxX,
            GEDUNG_A_CERAMIC_PLAZA.southWing.minZ,
            GEDUNG_A_CERAMIC_PLAZA.southWing.maxZ,
          )}
          fill="#CEC8B4"
        />
        <rect
          {...toMapRect(
            GEDUNG_A_CERAMIC_PLAZA.eastWing.minX,
            GEDUNG_A_CERAMIC_PLAZA.eastWing.maxX,
            GEDUNG_A_CERAMIC_PLAZA.eastWing.minZ,
            GEDUNG_A_CERAMIC_PLAZA.eastWing.maxZ,
          )}
          fill="#CEC8B4"
        />
        <rect
          {...toMapRect(
            CHECKER_PLAZA_RECT.minX,
            CHECKER_PLAZA_RECT.maxX,
            CHECKER_PLAZA_RECT.minZ,
            CHECKER_PLAZA_RECT.maxZ,
          )}
          fill="#CEC8B4"
        />

        {/* Walkable Campus Roads */}
        <rect {...toMapRect(S(-12.8), S(-5.2), S(-36.0), S(50.0))} fill="#B6CEE0" />
        <rect {...toMapRect(S(-12.8), S(29.6), S(21.3), S(26.7))} fill="#B6CEE0" />
        <rect {...toMapRect(S(4.0), S(9.0), S(-24.5), S(26.5))} fill="#B6CEE0" />
        <rect {...toMapRect(S(23.4), S(28.6), S(-42.5), S(29.5))} fill="#B6CEE0" />
        <rect {...toMapRect(S(-12.4), S(29.2), S(-24.6), S(-19.4))} fill="#B6CEE0" />

        {/* Contrasting Terracotta Guide Paving Route */}
        {GUIDE_PAVING_STRIPS.map((strip) => (
          <rect
            key={strip.id}
            {...toMapRect(
              strip.x - strip.width / 2,
              strip.x + strip.width / 2,
              strip.z - strip.length / 2,
              strip.z + strip.length / 2,
            )}
            fill="#D4846E"
            opacity="0.85"
          />
        ))}

        {/* Pedestrian Paving Block Access Ways (Belakang Ditsintek, Depan Lab PSI & Lingkar Kolam Kura-Kura — non-asphalt) */}
        <g data-testid="minimap-paving-access">
          {PEDESTRIAN_ACCESS_WAYS.map((way) => (
            <rect
              key={way.id}
              {...toMapRect(way.minX, way.maxX, way.minZ, way.maxZ)}
              fill="#C7BFB0"
              stroke="#8B8477"
              strokeWidth="0.45"
            />
          ))}
        </g>

        {/* Southern Edge: Open Drainage Ditch (Parit) + Front Foliage Hedge + Red Brick Sign Wall */}
        {SOUTH_DITCH_SEGMENTS.map((ditch) => (
          <rect
            key={ditch.id}
            {...toMapRect(ditch.minX, ditch.maxX, ditch.minZ, ditch.maxZ)}
            fill="#3B7F84"
            stroke="#5F6B72"
            strokeWidth="0.6"
          />
        ))}
        {SOUTH_FRONT_HEDGES.map((fh) => (
          <rect
            key={fh.id}
            {...toMapRect(fh.minX, fh.maxX, fh.minZ, fh.maxZ)}
            fill="#285B2E"
            stroke="#16381C"
            strokeWidth="0.5"
          />
        ))}
        <rect
          {...toMapRect(
            FASILKOM_SIGN_WALL.x - FASILKOM_SIGN_WALL.width / 2,
            FASILKOM_SIGN_WALL.x + FASILKOM_SIGN_WALL.width / 2,
            FASILKOM_SIGN_WALL.z - FASILKOM_SIGN_WALL.depth / 2,
            FASILKOM_SIGN_WALL.z + FASILKOM_SIGN_WALL.depth / 2,
          )}
          fill="#A6533C"
          stroke="#5A281D"
          strokeWidth="0.5"
        />

        {/* Buildings */}
        <rect {...toMapRect(GEDUNG_B.minX, GEDUNG_B.maxX, GEDUNG_B.minZ, GEDUNG_B.maxZ)} fill="#D6CBB4" stroke="#5A5344" strokeWidth="0.7" />
        <rect {...toMapRect(MUSALA_BUILDING.minX, MUSALA_BUILDING.maxX, MUSALA_BUILDING.minZ, MUSALA_BUILDING.maxZ)} fill="#C9D6C3" stroke="#475A46" strokeWidth="0.7" />
        <rect {...toMapRect(GEDUNG_A.minX, GEDUNG_A.maxX, GEDUNG_A.minZ, GEDUNG_A.maxZ)} fill="#D6CBB4" stroke="#5A5344" strokeWidth="0.7" />
        <rect
          {...toMapRect(
            PENDOPO_SPEC.x - PENDOPO_SPEC.width / 2,
            PENDOPO_SPEC.x + PENDOPO_SPEC.width / 2,
            PENDOPO_SPEC.z - PENDOPO_SPEC.depth / 2,
            PENDOPO_SPEC.z + PENDOPO_SPEC.depth / 2,
          )}
          fill="#C8A28B"
          stroke="#5A3929"
          strokeWidth="0.8"
        />
        <rect {...toMapRect(GEDUNG_DITSINTEK.minX, GEDUNG_DITSINTEK.maxX, GEDUNG_DITSINTEK.minZ, GEDUNG_DITSINTEK.maxZ)} fill="#D9D4C5" stroke="#5E5B50" strokeWidth="0.7" />
        <rect {...toMapRect(GEDUNG_E.minX, GEDUNG_E.maxX, GEDUNG_E.minZ, GEDUNG_E.maxZ)} fill="#D9D4C5" stroke="#5E5B50" strokeWidth="0.7" />
        <rect {...toMapRect(GEDUNG_C.minX, GEDUNG_C.maxX, GEDUNG_C.minZ, GEDUNG_C.maxZ)} fill="#D9D4C5" stroke="#5E5B50" strokeWidth="0.7" />
        <rect
          {...toMapRect(
            GEDUNG_D_BACK_WING.minX,
            GEDUNG_D_BACK_WING.maxX,
            GEDUNG_D_BACK_WING.minZ,
            GEDUNG_D_BACK_WING.maxZ,
          )}
          fill="#D4DEC9"
          stroke="#2F5D3A"
          strokeWidth="0.8"
        />
        <rect
          {...toMapRect(
            GEDUNG_D_EAST_WING.minX,
            GEDUNG_D_EAST_WING.maxX,
            GEDUNG_D_EAST_WING.minZ,
            GEDUNG_D_EAST_WING.maxZ,
          )}
          fill="#D4DEC9"
          stroke="#2F5D3A"
          strokeWidth="0.7"
        />
        <rect
          {...toMapRect(
            CLASSROOM_BOUNDS.minX,
            CLASSROOM_BOUNDS.maxX,
            CLASSROOM_BOUNDS.minZ,
            CLASSROOM_BOUNDS.maxZ,
          )}
          fill="#C2D5B3"
          stroke="#2F5D3A"
          strokeWidth="0.6"
        />
        <rect {...toMapRect(DIREKTORAT_SI_BUILDING.minX, DIREKTORAT_SI_BUILDING.maxX, DIREKTORAT_SI_BUILDING.minZ, DIREKTORAT_SI_BUILDING.maxZ)} fill="#CFC9B8" stroke="#6E685C" strokeWidth="0.6" />
        {/* SATU Kompleks Lab PSI + Bangunan Pendukung Menempel & Bangku Batu Beratap Tenda */}
        <g data-testid="minimap-lab-psi-complex">
          <rect
            {...toMapRect(LAB_PSI_BUILDING.minX, LAB_PSI_BUILDING.maxX, LAB_PSI_BUILDING.minZ, LAB_PSI_BUILDING.maxZ)}
            fill="#BFD0DF"
            stroke="#2B4861"
            strokeWidth="0.7"
          />
          <rect
            {...toMapRect(LAB_PSI_ANNEX_BUILDING.minX, LAB_PSI_ANNEX_BUILDING.maxX, LAB_PSI_ANNEX_BUILDING.minZ, LAB_PSI_ANNEX_BUILDING.maxZ)}
            fill="#CBD7DC"
            stroke="#365564"
            strokeWidth="0.6"
          />
          <rect
            {...toMapRect(LAB_PSI_SEATING_SPEC.minX, LAB_PSI_SEATING_SPEC.maxX, LAB_PSI_SEATING_SPEC.minZ, LAB_PSI_SEATING_SPEC.maxZ)}
            fill="#DFD6BE"
            stroke="#2F5D3A"
            strokeWidth="0.6"
          />
        </g>
        <circle cx={toMapX(GARDEN_POND.x)} cy={toMapY(GARDEN_POND.z)} r="4.0" fill="#89B5B0" stroke="#456B67" strokeWidth="0.6" />
        <rect {...toMapRect(USU_PRESS_BUILDING.minX, USU_PRESS_BUILDING.maxX, USU_PRESS_BUILDING.minZ, USU_PRESS_BUILDING.maxZ)} fill="#CFC9B8" stroke="#6E685C" strokeWidth="0.6" />
        <circle cx={toMapX(OCTAGON_SPEC.x)} cy={toMapY(OCTAGON_SPEC.z)} r="4.4" fill="#D4C7AE" stroke="#5E5341" strokeWidth="0.7" />
        <rect
          {...toMapRect(
            WIFI_CORNER_SPEC.x - WIFI_CORNER_SPEC.width / 2,
            WIFI_CORNER_SPEC.x + WIFI_CORNER_SPEC.width / 2,
            WIFI_CORNER_SPEC.z - WIFI_CORNER_SPEC.depth / 2,
            WIFI_CORNER_SPEC.z + WIFI_CORNER_SPEC.depth / 2,
          )}
          fill="#D4C7AE"
          stroke="#5E5341"
          strokeWidth="0.6"
        />
        <rect
          {...toMapRect(
            CANTEEN_STALL.x - CANTEEN_STALL.width / 2,
            CANTEEN_STALL.x + CANTEEN_STALL.width / 2,
            CANTEEN_STALL.z - CANTEEN_STALL.depth / 2,
            CANTEEN_STALL.z + CANTEEN_STALL.depth / 2,
          )}
          fill="#C79F84"
          stroke="#5A3929"
          strokeWidth="0.8"
        />

        {/* Required Full Building & Landmark Labels */}
        <text x={toMapX(S(15.0))} y={toMapY(S(-51.6))} textAnchor="middle" fontSize="6.4" fontWeight="800" fill="#1E2420">
          KANTIN TEN
        </text>
        <text x={toMapX(S(13.0))} y={toMapY(S(-36.8))} textAnchor="middle" fontSize="5.8" fontWeight="700" fill="#3C443E">
          PARKIRAN
        </text>
        <text x={toMapX(S(16.2))} y={toMapY(S(-9.6))} textAnchor="middle" fontSize="5.6" fontWeight="800" fill="#1E2420">
          GEDUNG D
        </text>
        <text x={toMapX(S(16.0))} y={toMapY(S(11.6))} textAnchor="middle" fontSize="5.6" fontWeight="800" fill="#1E2420">
          GEDUNG C
        </text>
        <text x={toMapX(S(-0.8))} y={toMapY(S(-9.0))} textAnchor="middle" fontSize="5.0" fontWeight="800" fill="#1E2420">
          GEDUNG E
        </text>
        <text
          x={toMapX((GEDUNG_DITSINTEK.minX + GEDUNG_DITSINTEK.maxX) / 2)}
          y={toMapY((GEDUNG_DITSINTEK.minZ + GEDUNG_DITSINTEK.maxZ) / 2) + 1.4}
          textAnchor="middle"
          fontSize="4.6"
          fontWeight="800"
          fill="#1E2420"
        >
          DITSINTEK
        </text>
        <text
          x={toMapX((LAB_PSI_BUILDING.minX + LAB_PSI_BUILDING.maxX) / 2)}
          y={toMapY((LAB_PSI_BUILDING.minZ + LAB_PSI_BUILDING.maxZ) / 2) + 1.2}
          textAnchor="middle"
          fontSize="4.2"
          fontWeight="800"
          fill="#1A3348"
          stroke="#FFFDF8"
          strokeWidth="0.55"
          paintOrder="stroke"
        >
          LAB PSI
        </text>
        <text
          x={toMapX(LAB_PSI_SEATING_SPEC.centerX)}
          y={toMapY(LAB_PSI_SEATING_SPEC.centerZ) + 1.2}
          textAnchor="middle"
          fontSize="3.4"
          fontWeight="800"
          fill="#22462B"
          stroke="#FFFDF8"
          strokeWidth="0.5"
          paintOrder="stroke"
        >
          BANGKU BATU
        </text>
        {/* Palang Ditsintek: closed horizontal boom barrier + 4 yellow chained bollards */}
        <g data-testid="minimap-palang-ditsintek">
          {/* Red & white striped horizontal boom arm */}
          <line
            x1={toMapX(DITSINTEK_BARRIER_SPEC.arm.endX)}
            y1={toMapY(DITSINTEK_BARRIER_SPEC.arm.z)}
            x2={toMapX(DITSINTEK_BARRIER_SPEC.arm.startX)}
            y2={toMapY(DITSINTEK_BARRIER_SPEC.arm.z)}
            stroke="#FFFDF8"
            strokeWidth="2.1"
            strokeLinecap="butt"
          />
          <line
            x1={toMapX(DITSINTEK_BARRIER_SPEC.arm.endX)}
            y1={toMapY(DITSINTEK_BARRIER_SPEC.arm.z)}
            x2={toMapX(DITSINTEK_BARRIER_SPEC.arm.startX)}
            y2={toMapY(DITSINTEK_BARRIER_SPEC.arm.z)}
            stroke="#D92D20"
            strokeWidth="2.1"
            strokeDasharray="1.8 1.6"
            strokeLinecap="butt"
          />
          {/* Orange-yellow barrier cabinet box */}
          <rect
            x={toMapX(DITSINTEK_BARRIER_SPEC.housing.x) - 1.5}
            y={toMapY(DITSINTEK_BARRIER_SPEC.housing.z) - 1.5}
            width="3.0"
            height="3.0"
            fill="#F49D1A"
            stroke="#6B2B06"
            strokeWidth="0.6"
          />
          {/* Connecting chain line + 5 yellow bollards */}
          <line
            x1={toMapX(DITSINTEK_BARRIER_SPEC.bollards[0].x)}
            y1={toMapY(DITSINTEK_BARRIER_SPEC.bollardsZ)}
            x2={toMapX(DITSINTEK_BARRIER_SPEC.bollards[DITSINTEK_BARRIER_SPEC.bollards.length - 1].x)}
            y2={toMapY(DITSINTEK_BARRIER_SPEC.bollardsZ)}
            stroke="#334155"
            strokeWidth="0.9"
          />
          {DITSINTEK_BARRIER_SPEC.bollards.map((b) => (
            <circle
              key={b.id}
              cx={toMapX(b.x)}
              cy={toMapY(b.z)}
              r="1.15"
              fill="#FACC15"
              stroke="#1E2420"
              strokeWidth="0.45"
            />
          ))}
          <text
            x={toMapX((DITSINTEK_BARRIER_SPEC.chainCollision.minX + DITSINTEK_BARRIER_SPEC.armCollision.maxX) / 2)}
            y={toMapY(DITSINTEK_BARRIER_SPEC.bollardsZ) - 3.0}
            textAnchor="middle"
            fontSize="3.8"
            fontWeight="800"
            fill="#9A3412"
            stroke="#FFFDF8"
            strokeWidth="0.6"
            paintOrder="stroke"
          >
            PALANG DITSINTEK
          </text>
        </g>
        <text x={toMapX(S(-21.0))} y={toMapY(S(39.0))} textAnchor="middle" fontSize="5.4" fontWeight="800" fill="#1E2420">
          GEDUNG B
        </text>
        {/* Plaza Landmarks: Giant Beringin (center of plaza) & Flagpole (centered directly in front of Gedung A) */}
        <circle
          cx={toMapX(BERINGIN_SPEC.x)}
          cy={toMapY(BERINGIN_SPEC.z)}
          r="5.2"
          fill="#4E8C4A"
          stroke="#1E3F20"
          strokeWidth="0.7"
        />
        <circle
          cx={toMapX(FLAGPOLE_SPEC.x)}
          cy={toMapY(FLAGPOLE_SPEC.z)}
          r="2.1"
          fill="#D93829"
          stroke="#FFFDF5"
          strokeWidth="0.7"
        />

        <text
          x={toMapX((GEDUNG_A.minX + GEDUNG_A.maxX) / 2)}
          y={toMapY((GEDUNG_A.minZ + GEDUNG_A.maxZ) / 2) + 1.5}
          textAnchor="middle"
          fontSize="5.2"
          fontWeight="800"
          fill="#1E2420"
        >
          GEDUNG A
        </text>
        <text x={toMapX(S(30.6))} y={toMapY(S(38.2))} textAnchor="middle" fontSize="5.2" fontWeight="800" fill="#1E2420">
          PENDOPO
        </text>
        <text x={toMapX(S(-9.0))} y={toMapY(S(54.8))} textAnchor="middle" fontSize="6.0" fontWeight="800" fill="#1E2420">
          GERBANG
        </text>
        <text x={mapSize - 8} y="10" textAnchor="middle" fontSize="7.2" fontWeight="800" fill="#2F5D3A">
          U
        </text>

        {GENERAL_BINS.map((b) => (
          <rect
            key={b.id}
            x={toMapX(b.x) - 1.8}
            y={toMapY(b.z) - 1.8}
            width="3.6"
            height="3.6"
            fill="#23472C"
            stroke="#1E2420"
            strokeWidth="0.5"
          />
        ))}

        {hud.activeDots.map((dot) => {
          const cx = toMapX(dot.x);
          const cy = toMapY(dot.z);
          if (dot.kind === 'dropoff') {
            return (
              <circle
                key={dot.id}
                cx={cx}
                cy={cy}
                r="4"
                fill="#D99B26"
                stroke="#1E2420"
                strokeWidth="1"
              />
            );
          }
          if (dot.kind === 'return') {
            return (
              <circle
                key={dot.id}
                cx={cx}
                cy={cy}
                r="3.2"
                fill="#D99B26"
                stroke="#1E2420"
                strokeWidth="0.7"
              />
            );
          }
          if (dot.kind === 'wipe') {
            return (
              <rect
                key={dot.id}
                x={cx - 2.5}
                y={cy - 2.5}
                width="5"
                height="5"
                fill="#B4552D"
                transform={`rotate(45 ${cx} ${cy})`}
              />
            );
          }
          if (dot.kind === 'tidy') {
            return (
              <rect
                key={dot.id}
                x={cx - 2.2}
                y={cy - 2.2}
                width="4.4"
                height="4.4"
                fill="#8C5327"
              />
            );
          }
          return (
            <circle
              key={dot.id}
              cx={cx}
              cy={cy}
              r={dot.isOthersTrash ? 3.2 : 2.4}
              fill={dot.isOthersTrash ? '#B4552D' : '#1E2420'}
            />
          );
        })}

        {/* Next road waypoint guide line & amber diamond during inter-chapter transit */}
        {hud.activeWaypoint && (
          <>
            <line
              x1={toMapX(hud.playerX)}
              y1={toMapY(hud.playerZ)}
              x2={toMapX(hud.activeWaypoint.x)}
              y2={toMapY(hud.activeWaypoint.z)}
              stroke="#D99B26"
              strokeWidth="1.6"
              strokeDasharray="3 2"
            />
            <rect
              x={toMapX(hud.activeWaypoint.x) - 3}
              y={toMapY(hud.activeWaypoint.z) - 3}
              width="6"
              height="6"
              fill="#F2B84B"
              stroke="#1E2420"
              strokeWidth="0.9"
              transform={`rotate(45 ${toMapX(hud.activeWaypoint.x)} ${toMapY(hud.activeWaypoint.z)})`}
            />
          </>
        )}

        {/* Active Chapter Target Marker */}
        {minimapTarget && (
          <g>
            <circle
              cx={toMapX(minimapTarget.x)}
              cy={toMapY(minimapTarget.z)}
              r="6.2"
              fill="none"
              stroke="#B4552D"
              strokeWidth="1.6"
            />
            <circle
              cx={toMapX(minimapTarget.x)}
              cy={toMapY(minimapTarget.z)}
              r="3.2"
              fill="#B4552D"
              stroke="#FFFDF5"
              strokeWidth="1"
            />
          </g>
        )}

        {/* Moving Player Dot */}
        <circle
          cx={toMapX(hud.playerX)}
          cy={toMapY(hud.playerZ)}
          r="4.2"
          fill="#2F5D3A"
          stroke="#FFFDF5"
          strokeWidth="1.6"
        />
      </svg>
  );

  const desktopMinimapPanel = (
    <div
      className="bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] p-2 hard-shadow-sm w-[192px]"
      data-testid="campus-minimap"
    >
      <div className="flex items-center justify-between gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#525B54] mb-1">
        <span className="shrink-0">Denah</span>
        <span className="text-[#2F5D3A] truncate">{hud.currentZoneLabel}</span>
      </div>
      {minimapSvg}
      {hud.activeWaypoint && (
        <div className="mt-1 text-[9px] font-bold text-[#7A3B2E] truncate">
          Arah: {hud.activeWaypoint.label}
        </div>
      )}
    </div>
  );

  const mobileMinimapPopover = mobileMapOpen ? (
    <div
      className="pointer-events-auto bg-[#F7F3E9]/98 border-2 border-[#1E2420] rounded-[4px] p-1.5 hard-shadow-sm w-[152px] [@media(max-height:480px)]:w-[126px]"
      data-testid="campus-minimap-mobile"
    >
      <div className="flex items-center justify-between gap-1 text-[9px] font-extrabold uppercase tracking-wider text-[#525B54] mb-1">
        <span>Denah Kampus</span>
        <button
          type="button"
          onClick={(e) => {
            (e.currentTarget as HTMLButtonElement).blur();
            setMobileMapOpen(false);
          }}
          aria-label="Tutup denah"
          className="w-4 h-4 rounded-[2px] border border-[#1E2420] bg-[#FFFDF5] text-[#1E2420] flex items-center justify-center leading-none text-[10px] font-bold cursor-pointer"
        >
          ×
        </button>
      </div>
      {minimapSvg}
      <div className="mt-1 text-[9px] font-bold text-[#2F5D3A] truncate">
        {hud.currentZoneLabel}
      </div>
      {hud.activeWaypoint && (
        <div className="text-[9px] font-bold text-[#7A3B2E] truncate">
          → {hud.activeWaypoint.label}
        </div>
      )}
    </div>
  ) : null;

  const mobileMapToggleButton = (
    <button
      type="button"
      data-testid="mobile-minimap-toggle"
      aria-expanded={mobileMapOpen}
      onClick={(e) => {
        (e.currentTarget as HTMLButtonElement).blur();
        setMobileMapOpen((prev) => !prev);
      }}
      className={`pointer-events-auto h-7 px-2 border-2 border-[#1E2420] rounded-[4px] hard-shadow-sm text-[10px] font-extrabold tracking-wide flex items-center gap-1 active:translate-x-[1px] active:translate-y-[1px] transition-colors cursor-pointer ${
        mobileMapOpen
          ? 'bg-[#2F5D3A] text-[#FFFDF5]'
          : 'bg-[#F7F3E9]/95 text-[#1E2420]'
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-3 h-3 shrink-0"
        aria-hidden="true"
      >
        <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
        <line x1="9" y1="3" x2="9" y2="18" />
        <line x1="15" y1="6" x2="15" y2="21" />
      </svg>
      <span>{mobileMapOpen ? 'Tutup' : 'Denah'}</span>
    </button>
  );

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* TOP-CENTER TRANSIT OBJECTIVE BANNER ON DESKTOP */}
      {phase === 'playing' && (isPrologue || transitTarget !== null) && (
        <div className="hidden lg:flex absolute top-4 left-1/2 -translate-x-1/2 px-4 max-w-md w-full justify-center z-20">
          <div className="relative bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] px-4 py-2.5 hard-shadow-sm text-center">
            <div
              className="tape-strip absolute -top-2.5 left-1/2 -translate-x-1/2 w-12 h-4 -rotate-1"
              aria-hidden="true"
            />
            <p className="text-sm font-bold text-[#1E2420]">
              {transitTarget === 'chapter2'
                ? 'Jalan ke Pendopo untuk menemui Nadia'
                : transitTarget === 'chapter3'
                  ? 'Jalan ke Ruang Kelas Gedung D'
                  : 'Jalan ke Kantin Ten — Meja 4 untuk menemui Bima'}
            </p>
            <p className="text-[11px] text-[#525B54] mt-0.5">
              {transitTarget === 'chapter2'
                ? 'Ikuti panah & jalur paving bata menuju Pendopo di sisi kanan Gedung A'
                : transitTarget === 'chapter3'
                  ? 'Ikuti panah & jalur paving bata menuju pintu masuk Ruang Kelas Gedung D'
                  : 'Gerak pakai WASD / Panah · Ikuti panah waypoint & jalur paving bata'}
            </p>
          </div>
        </div>
      )}

      {/* PROLOGUE HUD — COMPACT MOBILE (< lg) */}
      {phase === 'playing' && isPrologue && (
        <div className="lg:hidden absolute top-[max(0.5rem,env(safe-area-inset-top))] left-[max(0.5rem,env(safe-area-inset-left))] flex flex-col items-start gap-1.5 max-w-[calc(100vw-142px)] sm:max-w-[252px]">
          <div className="bg-[#F7F3E9]/95 border-2 border-[#1E2420] rounded-[4px] px-2.5 py-1.5 hard-shadow-sm w-full">
            <div className="flex items-center justify-between gap-2 text-[9px] font-extrabold uppercase tracking-wider text-[#2F5D3A]">
              <span>Prolog · Objektif</span>
            </div>
            <p className="mt-0.5 text-[11px] font-bold text-[#1E2420] leading-tight">
              Ke Kantin Ten — Meja 4 (Bima)
            </p>
            {hud.activeWaypoint && (
              <p className="mt-0.5 text-[10px] font-semibold text-[#7A3B2E] truncate">
                → {hud.activeWaypoint.label}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {mobileMapToggleButton}
          </div>
          {mobileMinimapPopover}
        </div>
      )}

      {/* PROLOGUE HUD — FULL DESKTOP (lg+) */}
      {phase === 'playing' && isPrologue && (
        <div className="hidden lg:flex absolute top-4 left-4 flex-col gap-2 max-w-[230px]">
          <div className="relative bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] px-2.5 py-2 hard-shadow-sm -rotate-[0.4deg]">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#2F5D3A] border-b border-dashed border-[#C8BC9D] pb-0.5">
              Prolog · Objektif
            </div>
            <p className="mt-1 text-xs font-bold text-[#1E2420] leading-snug">
              Jalan ke Kantin Ten — Meja 4 untuk menemui Bima
            </p>
          </div>
          {desktopMinimapPanel}
        </div>
      )}

      {/* MINIMAL STORY SCORE FLASH (only fades in when score changes during story) */}
      {isStory && scoreFlash && (
        <div className="absolute top-5 lg:top-12 left-2.5 lg:left-5">
          <div className="relative bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] px-2.5 py-1.5 lg:px-3.5 lg:py-2 hard-shadow-sm lg:-rotate-1">
            <div className="text-[9px] lg:text-[10px] font-bold uppercase tracking-wider text-[#525B54]">
              {scoreFlash.label}
            </div>
            <div className="flex items-baseline gap-1.5 lg:gap-2">
              <span className="font-hand text-2xl lg:text-3xl font-bold text-[#1E2420] tabular-nums leading-none">
                {responsibilityScore}
              </span>
              <span
                className={`text-[11px] lg:text-xs font-extrabold tabular-nums ${
                  scoreFlash.delta >= 0 ? 'text-[#2F5D3A]' : 'text-[#B4552D]'
                }`}
              >
                {scoreFlash.delta >= 0 ? '+' : ''}
                {scoreFlash.delta}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* CHAPTERS 1-3 ACTIVE GAMEPLAY HUD — COMPACT MOBILE (< lg) */}
      {phase === 'playing' && !isPrologue && (
        <div className="lg:hidden absolute top-[max(0.5rem,env(safe-area-inset-top))] left-[max(0.5rem,env(safe-area-inset-left))] flex flex-col items-start gap-1.5 max-w-[calc(100vw-142px)] sm:max-w-[252px]">
          <div className="bg-[#F7F3E9]/95 border-2 border-[#1E2420] rounded-[4px] px-2.5 py-1.5 hard-shadow-sm w-full">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#2F5D3A] truncate">
                {CHAPTER_COMPACT_LABEL[chapterId]}
              </span>
              <span
                data-spot-counter="true"
                className="text-[10px] font-extrabold text-[#1E2420] tabular-nums shrink-0"
              >
                Spot {completedSpotsInChapter}/{totalSpotsInChapter}
              </span>
            </div>

            <div className="mt-1 flex items-center gap-1.5">
              <div className="flex items-baseline gap-0.5 shrink-0">
                <span className="text-[9px] font-bold uppercase text-[#525B54]">
                  Skor
                </span>
                <span className="font-hand text-lg font-bold text-[#1E2420] tabular-nums leading-none">
                  {responsibilityScore}
                </span>
              </div>

              <div className="h-3 w-[1.5px] bg-[#C8BC9D] shrink-0" />

              <div
                className="flex items-center gap-1 flex-1 min-w-0"
                aria-label={`Kebersihan Kampus ${cleanlinessScore} persen`}
              >
                <span className="text-[10px] font-extrabold text-[#2F5D3A] tabular-nums shrink-0">
                  {cleanlinessScore}%
                </span>
                <div className="flex-1 min-w-[28px] h-2 bg-[#FFFDF5] border border-[#1E2420] p-[0.5px]">
                  <div
                    style={{ width: `${Math.max(4, cleanlinessScore)}%` }}
                    className="h-full bg-[#2F5D3A] transition-[width] duration-300"
                  />
                </div>
              </div>

              <span className="text-[10px] font-bold text-[#525B54] tabular-nums shrink-0">
                Sisa {remainingActionsInChapter}
              </span>
            </div>
          </div>

          {/* COMPACT TRANSIT CUE ON MOBILE */}
          {transitTarget !== null && (
            <div className="bg-[#F7F3E9]/95 border-2 border-[#1E2420] rounded-[4px] px-2 py-1 hard-shadow-sm max-w-full">
              <p className="text-[10px] font-bold text-[#1E2420] leading-tight truncate">
                Tujuan:{' '}
                {transitTarget === 'chapter2'
                  ? 'Pendopo (Nadia)'
                  : 'Ruang Kelas Gedung D'}
              </p>
              {hud.activeWaypoint && (
                <p className="text-[9px] font-semibold text-[#7A3B2E] truncate">
                  → {hud.activeWaypoint.label}
                </p>
              )}
            </div>
          )}

          {/* COMPACT MICRO-CHIPS: DENAH TOGGLE + CARRIED BADGE + TIMER */}
          <div className="flex flex-wrap items-center gap-1.5">
            {mobileMapToggleButton}

            {transitTarget === null && (
              <div
                className={`h-7 px-2 border-2 border-[#1E2420] rounded-[4px] hard-shadow-sm text-[10px] font-extrabold tabular-nums flex items-center gap-1 ${
                  carriedItems.length >= MAX_CARRY
                    ? 'bg-[#FAECE5] text-[#B4552D]'
                    : carriedItems.length > 0
                      ? 'bg-[#EAF3EC] text-[#1E2420]'
                      : 'bg-[#FFFDF5]/95 text-[#525B54]'
                }`}
              >
                <span
                  className={`w-2 h-2 border border-[#1E2420] shrink-0 ${
                    carriedItems.length > 0 ? 'bg-[#2F5D3A]' : 'bg-[#E5DEC9]'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {carriedItems.length >= MAX_CARRY
                    ? `Penuh ${carriedItems.length}/${MAX_CARRY}`
                    : `Bawa ${carriedItems.length}/${MAX_CARRY}`}
                </span>
              </div>
            )}

            {transitTarget === null && carriedReturnItem && (
              <div className="h-7 px-2 border-2 border-[#1E2420] rounded-[4px] hard-shadow-sm bg-[#FAECE5] text-[#B4552D] text-[10px] font-extrabold flex items-center max-w-[156px] truncate">
                <span className="truncate">Antar: {carriedReturnItem.name}</span>
              </div>
            )}

            {missionIndex === 1 && timerSeconds !== null && (
              <div
                className={`h-7 px-2 border-2 border-[#1E2420] rounded-[4px] hard-shadow-sm bg-[#FFFDF5]/95 text-[10px] font-extrabold tabular-nums flex items-center gap-1 ${
                  timerSeconds <= 30 ? 'text-[#B4552D]' : 'text-[#1E2420]'
                }`}
              >
                <span>
                  {timerSeconds > 0 ? formatTimer(timerSeconds) : 'Lewat'}
                </span>
              </div>
            )}
          </div>

          {mobileMinimapPopover}
        </div>
      )}

      {/* CHAPTERS 1-3 ACTIVE GAMEPLAY HUD — FULL DESKTOP (lg+) */}
      {phase === 'playing' && !isPrologue && (
        <div className="hidden lg:flex absolute top-4 left-4 flex-col gap-2 max-w-[264px]">
          <div className="relative bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] px-3.5 py-2.5 hard-shadow-sm -rotate-[0.6deg]">
            <div
              className="tape-strip absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-4 rotate-1"
              aria-hidden="true"
            />

            <div className="flex items-center justify-between gap-2 border-b border-dashed border-[#C8BC9D] pb-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#2F5D3A]">
                {CHAPTER_SHORT_LABEL[chapterId]}
              </span>
              <span
                data-spot-counter="true"
                className="text-[11px] font-bold text-[#1E2420] tabular-nums"
              >
                Spot beres: {completedSpotsInChapter}/{totalSpotsInChapter}
              </span>
            </div>

            <div className="mt-1.5 flex items-baseline justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#525B54]">
                  Tanggung Jawab
                </div>
                <div className="font-hand text-3xl font-bold text-[#1E2420] tabular-nums leading-none">
                  {responsibilityScore}
                  <span className="text-base text-[#525B54] font-sans font-semibold">
                    /100
                  </span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#525B54]">
                  Kebersihan
                </div>
                <div className="font-hand text-3xl font-bold text-[#2F5D3A] tabular-nums leading-none">
                  {cleanlinessScore}%
                </div>
              </div>
            </div>

            <div
              className="mt-1.5 h-2.5 w-full bg-[#FFFDF5] border-2 border-[#1E2420] p-[1px]"
              aria-label={`Kebersihan Kampus ${cleanlinessScore} persen`}
            >
              <div
                style={{ width: `${Math.max(4, cleanlinessScore)}%` }}
                className="h-full bg-[#2F5D3A] transition-[width] duration-300"
              />
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#525B54]">
              <span>Tugas tersisa di bab ini</span>
              <span className="font-bold text-[#1E2420] tabular-nums">
                {remainingActionsInChapter}
              </span>
            </div>

            {missionIndex === 1 && timerSeconds !== null && (
              <div className="mt-1.5 pt-1.5 border-t border-dashed border-[#C8BC9D] flex items-center justify-between text-xs">
                <span className="font-semibold text-[#525B54]">
                  Kelas Bu Ratna
                </span>
                <span
                  className={`font-bold tabular-nums ${
                    timerSeconds <= 30 ? 'text-[#B4552D]' : 'text-[#1E2420]'
                  }`}
                >
                  {timerSeconds > 0 ? formatTimer(timerSeconds) : 'Lewat waktu'}
                </span>
              </div>
            )}
          </div>

          {desktopMinimapPanel}
        </div>
      )}

      {/* FEEDBACK TOAST */}
      {toast && phase === 'playing' && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 px-3 w-full max-w-[calc(100vw-20px)] lg:max-w-md flex justify-center z-30 ${
            transitTarget !== null
              ? 'top-[132px] lg:top-24'
              : isPrologue
                ? 'top-[104px] lg:top-24'
                : 'top-[96px] lg:top-5'
          }`}
        >
          <div
            className={`px-3 py-1.5 lg:px-4 lg:py-2.5 border-2 border-[#1E2420] rounded-[4px] hard-shadow-sm text-[11px] lg:text-sm font-semibold leading-snug text-center max-w-[280px] sm:max-w-[340px] lg:max-w-md ${
              toast.tone === 'success'
                ? 'bg-[#EAF3EC] text-[#1E2420]'
                : toast.tone === 'warning'
                  ? 'bg-[#FAECE5] text-[#1E2420]'
                  : 'bg-[#FFFDF5] text-[#1E2420]'
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}

      {/* HAND-DRAWN CIRCULAR HOLD-E PROGRESS RING (for LAP / HAPUS) */}
      {phase === 'playing' && !isPrologue && hud.holdProgress && (
        <div
          data-hold-progress="true"
          style={{
            left: `${Math.min(Math.max(hud.holdProgress.screenX, isCompactViewport ? 68 : 90), vw - (isCompactViewport ? 68 : 90))}px`,
            top: `${Math.min(Math.max(hud.holdProgress.screenY - 24, isCompactViewport ? 114 : 96), vh - (isCompactViewport ? 120 : 160))}px`,
          }}
          className="absolute -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none"
        >
          <div className="bg-[#F7F3E9] border-2 border-[#1E2420] rounded-[4px] px-2.5 py-1.5 lg:px-3 lg:py-2 hard-shadow-sm flex flex-col items-center">
            <div className="relative w-12 h-12 lg:w-16 lg:h-16 flex items-center justify-center">
              <svg viewBox="0 0 64 64" className="w-12 h-12 lg:w-16 lg:h-16 -rotate-90">
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="#FFFDF5"
                  stroke="#D6CEBA"
                  strokeWidth="5"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={ringRadius}
                  fill="none"
                  stroke="#2F5D3A"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <span className="absolute font-hand text-base lg:text-xl font-bold text-[#1E2420] tabular-nums">
                {holdPct}%
              </span>
            </div>
            <span className="mt-0.5 lg:mt-1 text-[10px] lg:text-[11px] font-extrabold uppercase tracking-wider text-[#2F5D3A]">
              {hud.holdProgress.actionVerb === 'HAPUS' ? 'Menghapus...' : 'Mengelap...'}
            </span>
          </div>
        </div>
      )}

      {/* PROJECTED NEARBY ACTION PROMPT (hidden while hold ring or general bin prompt is shown) */}
      {phase === 'playing' &&
        !isPrologue &&
        hud.nearbyPrompt &&
        hud.nearbyPrompt.visible &&
        !showGeneralBinPrompt &&
        !hud.holdProgress && (
          <div
            style={{
              left: `${Math.min(Math.max(hud.nearbyPrompt.screenX, isCompactViewport ? 96 : 110), vw - (isCompactViewport ? 96 : 110))}px`,
              top: `${Math.min(Math.max(hud.nearbyPrompt.screenY - (isCompactViewport ? 42 : 56), isCompactViewport ? 128 : 78), vh - (isCompactViewport ? 122 : 170))}px`,
            }}
            className="absolute -translate-x-1/2 -translate-y-full pointer-events-none"
          >
            <div className="bg-[#FFFDF5]/95 lg:bg-[#FFFDF5] border-2 border-[#1E2420] rounded-[4px] px-2 py-1 lg:px-3 lg:py-1.5 hard-shadow-sm max-w-[184px] lg:max-w-none lg:whitespace-nowrap">
              <div className="flex items-center gap-1.5 lg:gap-2">
                <span
                  className={`hidden lg:inline-block px-1.5 py-0.5 text-[#FFFDF5] text-[10px] font-extrabold border border-[#1E2420] shrink-0 ${
                    hud.nearbyPrompt.isHold
                      ? 'bg-[#B4552D]'
                      : hud.nearbyPrompt.type === 'return_drop' ||
                          hud.nearbyPrompt.type === 'return_pickup'
                        ? 'bg-[#8C5327]'
                        : 'bg-[#2F5D3A]'
                  }`}
                >
                  {hud.nearbyPrompt.keyBadge}
                </span>
                <span
                  className={`lg:hidden w-2 h-2 rounded-full border border-[#1E2420] shrink-0 ${
                    hud.nearbyPrompt.isHold
                      ? 'bg-[#B4552D]'
                      : hud.nearbyPrompt.type === 'return_drop' ||
                          hud.nearbyPrompt.type === 'return_pickup'
                        ? 'bg-[#8C5327]'
                        : 'bg-[#2F5D3A]'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-[11px] lg:text-xs font-bold text-[#1E2420] truncate">
                  {hud.nearbyPrompt.label}
                </span>
              </div>
              <div className="text-[10px] lg:text-[11px] text-[#525B54] mt-0.5 truncate">
                {hud.nearbyPrompt.sublabel}
                {hud.nearbyPrompt.isOthersTrash ? ' · 2x Skor' : ''}
              </div>
            </div>
          </div>
        )}

      {/* SIMPLE SINGLE GENERAL-BIN PAPER PROMPT (NO category picker) */}
      {showGeneralBinPrompt && (
        <div
          className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] lg:bottom-20 left-1/2 -translate-x-1/2 px-2 pointer-events-auto max-w-[calc(100vw-192px)] lg:max-w-none z-25"
          data-general-bin-prompt="true"
        >
          <button
            type="button"
            onClick={(e) => {
              (e.currentTarget as HTMLButtonElement).blur();
              onThrowGeneralBin();
            }}
            className="bg-[#F7F3E9] hover:bg-[#EAF3EC] border-2 border-[#1E2420] rounded-[4px] px-3 py-2 lg:px-4 lg:py-2.5 hard-shadow-sm flex items-center gap-2 lg:gap-2.5 cursor-pointer active:translate-y-[1px]"
          >
            <span className="hidden lg:inline-block px-2 py-0.5 bg-[#2F5D3A] text-[#FFFDF5] text-xs font-extrabold border border-[#1E2420]">
              E
            </span>
            <span className="text-[11px] lg:text-sm font-bold text-[#1E2420] whitespace-nowrap">
              Buang {carriedItems.length} sampah?
            </span>
          </button>
        </div>
      )}

      {/* SPOT CHECKLIST PAPER NOTE (only appears when near a Spot or briefly on completion) */}
      {phase === 'playing' && !isPrologue && transitTarget === null && visibleSpot && (
        <SpotChecklistNote spot={visibleSpot} />
      )}

      {/* DESKTOP CARRIED TRAY */}
      {phase === 'playing' && !isPrologue && (
        <div className="hidden lg:flex absolute bottom-4 left-1/2 -translate-x-1/2 items-center gap-3">
          <div className="bg-[#FFFDF5] border-2 border-[#1E2420] rounded-[4px] px-4 py-2 hard-shadow-sm flex items-center gap-3">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#525B54]">
              Sampah{' '}
              <span className="text-[#1E2420] tabular-nums">
                {carriedItems.length}/{MAX_CARRY}
              </span>
            </div>

            <div className="h-5 w-[1.5px] bg-[#C8BC9D]" />

            {carriedReturnItem && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#FAECE5] border border-[#1E2420] text-xs font-bold text-[#B4552D]">
                <span>Antar: {carriedReturnItem.name}</span>
                <span className="text-[#525B54] font-semibold">
                  &rarr; {carriedReturnItem.ownerLabel}
                </span>
              </div>
            )}

            {carriedItems.length === 0 ? (
              !carriedReturnItem && (
                <span className="text-xs text-[#525B54]">
                  Dekati spot lalu tekan <strong className="text-[#1E2420]">E</strong> (tahan/ketuk E untuk lap/hapus)
                </span>
              )
            ) : (
              <div className="flex items-center gap-2">
                {carriedItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-1.5 px-2 py-1 border border-[#1E2420] bg-[#F7F3E9] text-xs font-semibold text-[#1E2420]"
                  >
                    <span
                      className="w-2.5 h-2.5 bg-[#2F5D3A] border border-[#1E2420] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="max-w-[130px] truncate">{item.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Minimap is now always rendered top-left below the objective panel on both desktop & mobile */}
    </div>
  );
}
