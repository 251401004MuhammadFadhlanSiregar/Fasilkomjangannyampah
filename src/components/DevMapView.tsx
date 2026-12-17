import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DevCameraMode, DevCameraTelemetry } from '../game/CampusEngine';
import {
  DEV_MAP_LEGEND,
  buildCampusDevMapData,
  buildDevMapExportJson,
  type DevMapFeature,
  type DevMapPointItem,
} from '../game/devMapData';
import { getZoneLabelAt } from '../game/rules';
import { CLASSROOM_BOUNDS, S, WORLD_BOUND } from '../game/worldData';

export type DevViewMode = 'map2d' | 'freecam' | 'topdown';

interface SelectedMapEntity {
  id: string;
  name: string;
  categoryLabel: string;
  centerX: number;
  centerZ: number;
  minX?: number;
  maxX?: number;
  minZ?: number;
  maxZ?: number;
  width?: number;
  depth?: number;
  radius?: number;
  note?: string;
}

interface DevMapViewProps {
  mode: DevViewMode;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  onChangeMode: (mode: DevViewMode) => void;
  onClose: () => void;
  onTeleportTo: (x: number, z: number) => void;
  getCameraTelemetry: () => DevCameraTelemetry | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  academic: 'Gedung Akademik',
  facility: 'Fasilitas Kampus',
  canteen_parking: 'Kantin & Parkiran',
  plaza_nature: 'Plaza & Ruang Terbuka',
  gate_landmark: 'Gerbang & Penanda',
  road: 'Jalan & Koridor',
  parit: 'Parit Drainase Terbuka',
  front_hedge: 'Pagar Tanaman Depan',
  paving_strip: 'Strip Paving Rute',
  hedge: 'Pagar Tanaman / Semak',
  bin: 'Tong Sampah Hijau',
  signpost: 'Papan Penunjuk Arah',
  spawn: 'Titik Spawn Bab',
  npc: 'Karakter NPC',
  spot: 'Spot Tugas Bab',
};

function clampWorld(v: number): number {
  const max = WORLD_BOUND - 1.5;
  return Math.max(-max, Math.min(max, v));
}

function hitTestFeature(f: DevMapFeature, wx: number, wz: number): boolean {
  if (f.shape === 'rect') {
    return wx >= f.minX && wx <= f.maxX && wz >= f.minZ && wz <= f.maxZ;
  }
  return Math.hypot(wx - f.centerX, wz - f.centerZ) <= f.radius + 0.4;
}

function featureToSelected(f: DevMapFeature): SelectedMapEntity {
  return {
    id: f.id,
    name: f.name,
    categoryLabel: CATEGORY_LABELS[f.category] ?? f.category,
    centerX: f.centerX,
    centerZ: f.centerZ,
    minX: f.minX,
    maxX: f.maxX,
    minZ: f.minZ,
    maxZ: f.maxZ,
    width: f.width,
    depth: f.depth,
    radius: f.shape !== 'rect' ? f.radius : undefined,
    note: f.note,
  };
}

function pointToSelected(p: DevMapPointItem): SelectedMapEntity {
  return {
    id: p.id,
    name: p.name,
    categoryLabel: CATEGORY_LABELS[p.category] ?? p.category,
    centerX: Number(p.x.toFixed(2)),
    centerZ: Number(p.z.toFixed(2)),
    radius: p.radius,
    note: p.note,
  };
}

export function DevMapView({
  mode,
  playerX,
  playerZ,
  playerYaw,
  onChangeMode,
  onClose,
  onTeleportTo,
  getCameraTelemetry,
}: DevMapViewProps) {
  const mapData = useMemo(() => buildCampusDevMapData(), []);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);

  // Layer toggles
  const [showLabels, setShowLabels] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showSmallObjects, setShowSmallObjects] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Selection, hover, export feedback
  const [selected, setSelected] = useState<SelectedMapEntity | null>(null);
  const [hoverCoord, setHoverCoord] = useState<{
    x: number;
    z: number;
    zone: string;
  } | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  // 2D orthographic view transform: world -> screen
  // screenX = width/2 + (wx - panX) * scale
  // screenY = height/2 + (wz - panZ) * scale  (North = -Z at TOP!)
  const [view, setView] = useState({ panX: S(4), panZ: 0, scale: 3.6 });
  const viewRef = useRef(view);
  viewRef.current = view;

  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanZ: number;
    pinchDist: number | null;
    pinchScale: number;
  }>({
    active: false,
    moved: false,
    startClientX: 0,
    startClientY: 0,
    startPanX: 0,
    startPanZ: 0,
    pinchDist: null,
    pinchScale: 3.6,
  });

  // Live 3D camera telemetry while in Free Cam or Top-Down 3D
  const [telemetry, setTelemetry] = useState<DevCameraTelemetry>({
    mode: 'off',
    x: 0,
    y: 34,
    z: 68,
    yaw: 0,
    pitch: -30,
    speed: 38,
  });

  useEffect(() => {
    if (mode === 'map2d') return;
    let raf = 0;
    let lastTick = 0;
    const poll = (now: number) => {
      if (now - lastTick >= 65) {
        lastTick = now;
        const next = getCameraTelemetry();
        if (next) setTelemetry(next);
      }
      raf = requestAnimationFrame(poll);
    };
    raf = requestAnimationFrame(poll);
    return () => cancelAnimationFrame(raf);
  }, [mode, getCameraTelemetry]);

  const computeFitView = useCallback(() => {
    const wrap = canvasWrapRef.current;
    const w = wrap ? wrap.clientWidth : window.innerWidth - 320;
    const h = wrap ? wrap.clientHeight : window.innerHeight - 56;
    const spanX = WORLD_BOUND * 2 + 12; // -101.5..+101.5 + Jl. Alumni & margins
    const spanZ = WORLD_BOUND * 2 + 14;
    const scale = Math.max(
      1.4,
      Math.min(18, Math.min((w - 72) / spanX, (h - 72) / spanZ)),
    );
    return { panX: S(4), panZ: 0, scale };
  }, []);

  const handleResetView = useCallback(() => {
    setView(computeFitView());
  }, [computeFitView]);

  // Fit entire campus on initial mount when opening 2D map
  useEffect(() => {
    if (mode !== 'map2d') return;
    const id = requestAnimationFrame(() => {
      setView(computeFitView());
    });
    return () => cancelAnimationFrame(id);
  }, [mode, computeFitView]);

  const screenToWorld = useCallback(
    (clientX: number, clientY: number): { wx: number; wz: number } | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const v = viewRef.current;
      const wx = v.panX + (sx - rect.width / 2) / v.scale;
      const wz = v.panZ + (sy - rect.height / 2) / v.scale;
      return { wx, wz };
    },
    [],
  );

  // Hit-testing priority: NPC/Spawn/Spot/Bin/Signpost (if small objects visible) -> Buildings/Landmarks -> Plazas -> Roads
  const pickEntityAt = useCallback(
    (wx: number, wz: number): SelectedMapEntity | null => {
      const pointHitRadius = Math.max(1.3, 12 / viewRef.current.scale);

      if (showSmallObjects) {
        const pointGroups = [
          mapData.npcs,
          mapData.spawns,
          mapData.signposts,
          mapData.bins,
        ];
        for (const group of pointGroups) {
          for (let i = group.length - 1; i >= 0; i--) {
            const p = group[i];
            if (Math.hypot(wx - p.x, wz - p.z) <= pointHitRadius) {
              return pointToSelected(p);
            }
          }
        }
      }

      for (let i = mapData.buildingsAndLandmarks.length - 1; i >= 0; i--) {
        const f = mapData.buildingsAndLandmarks[i];
        if (hitTestFeature(f, wx, wz)) {
          return featureToSelected(f);
        }
      }

      for (let i = mapData.frontHedges.length - 1; i >= 0; i--) {
        const fh = mapData.frontHedges[i];
        if (hitTestFeature(fh, wx, wz)) {
          return featureToSelected(fh);
        }
      }

      for (let i = mapData.paritAndBridges.length - 1; i >= 0; i--) {
        const pb = mapData.paritAndBridges[i];
        if (hitTestFeature(pb, wx, wz)) {
          return featureToSelected(pb);
        }
      }

      if (showSmallObjects) {
        for (let i = mapData.hedgesAndShrubs.length - 1; i >= 0; i--) {
          const h = mapData.hedgesAndShrubs[i];
          if (hitTestFeature(h, wx, wz)) {
            return featureToSelected(h);
          }
        }
        for (let i = mapData.spots.length - 1; i >= 0; i--) {
          const sp = mapData.spots[i];
          if (Math.hypot(wx - sp.x, wz - sp.z) <= Math.max(2.0, pointHitRadius)) {
            return pointToSelected(sp);
          }
        }
      }

      for (let i = mapData.plazasAndLots.length - 1; i >= 0; i--) {
        const p = mapData.plazasAndLots[i];
        if (hitTestFeature(p, wx, wz)) {
          return featureToSelected(p);
        }
      }

      for (let i = mapData.roads.length - 1; i >= 0; i--) {
        const r = mapData.roads[i];
        if (hitTestFeature(r, wx, wz)) {
          return featureToSelected(r);
        }
      }

      return null;
    },
    [mapData, showSmallObjects],
  );

  // Render crisp orthographic top-down campus map on 2D canvas
  useEffect(() => {
    if (mode !== 'map2d') return;
    const canvas = canvasRef.current;
    const wrap = canvasWrapRef.current;
    if (!canvas || !wrap) return;

    const draw = () => {
      const width = Math.max(300, wrap.clientWidth);
      const height = Math.max(240, wrap.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      const { panX, panZ, scale } = view;
      const toSX = (wx: number) => width / 2 + (wx - panX) * scale;
      const toSY = (wz: number) => height / 2 + (wz - panZ) * scale;

      // 1. Deep slate GIS background
      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, width, height);

      // Playable campus ground grass bounds (-58..+58)
      const gLeft = toSX(-WORLD_BOUND);
      const gTop = toSY(-WORLD_BOUND);
      const gSize = WORLD_BOUND * 2 * scale;
      ctx.fillStyle = '#14241C';
      ctx.fillRect(gLeft, gTop, gSize, gSize);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(gLeft, gTop, gSize, gSize);
      ctx.setLineDash([]);

      // 2. Plazas & Paved Lots
      for (const lot of mapData.plazasAndLots) {
        const x = toSX(lot.minX);
        const y = toSY(lot.minZ);
        const w = lot.width * scale;
        const h = lot.depth * scale;
        ctx.fillStyle = lot.color;
        ctx.fillRect(x, y, w, h);

        // Checkerboard detail for Plaza Gedung A
        if (lot.id === 'plaza_checker' && scale >= 4) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y, w, h);
          ctx.clip();
          const tile = 1.8 * scale;
          ctx.fillStyle = 'rgba(255,255,255,0.06)';
          for (let tx = x; tx < x + w; tx += tile) {
            for (let ty = y; ty < y + h; ty += tile) {
              if ((Math.floor((tx - x) / tile) + Math.floor((ty - y) / tile)) % 2 === 0) {
                ctx.fillRect(tx, ty, tile, tile);
              }
            }
          }
          ctx.restore();
        }

        ctx.strokeStyle = selected?.id === lot.id ? '#38BDF8' : lot.stroke;
        ctx.lineWidth = selected?.id === lot.id ? 2.5 : 1;
        ctx.strokeRect(x, y, w, h);
      }

      // 3. Roads (asphalt & corridors)
      for (const road of mapData.roads) {
        const x = toSX(road.minX);
        const y = toSY(road.minZ);
        const w = road.width * scale;
        const h = road.depth * scale;
        ctx.fillStyle = road.color;
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = selected?.id === road.id ? '#38BDF8' : road.stroke;
        ctx.lineWidth = selected?.id === road.id ? 2.2 : 0.85;
        ctx.strokeRect(x, y, w, h);
      }

      // 3b. Open Drainage Ditch (Parit) + Gate Culvert & Plaza Concrete Bridge
      for (const item of mapData.paritAndBridges) {
        const x = toSX(item.minX);
        const y = toSY(item.minZ);
        const w = Math.max(3, item.width * scale);
        const h = Math.max(3, item.depth * scale);
        const isSel = selected?.id === item.id;
        if (item.category === 'parit') {
          // Outer grey concrete lip walls
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(x, y, w, h);
          // Inner murky blue-green water channel
          const rim = Math.max(1.2, h * 0.16);
          ctx.fillStyle = '#0E7490';
          ctx.fillRect(x + 0.5, y + rim, Math.max(1, w - 1), Math.max(1.5, h - rim * 2));
          // Subtle cyan-teal water ripple centerline & West -> East flow chevrons
          ctx.strokeStyle = '#67E8F9';
          ctx.lineWidth = 0.8;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(x + 2, y + h / 2);
          ctx.lineTo(x + w - 2, y + h / 2);
          ctx.stroke();
          ctx.setLineDash([]);
          if (scale >= 4.5 && w >= 28) {
            const stepPx = Math.max(18, 4.2 * scale);
            const cy = y + h * 0.5;
            const ch = Math.min(2.6, Math.max(1.4, (h - rim * 2) * 0.34));
            ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            for (let fx = x + stepPx * 0.5; fx < x + w - 8; fx += stepPx) {
              ctx.moveTo(fx - ch, cy - ch);
              ctx.lineTo(fx + ch * 0.6, cy);
              ctx.lineTo(fx - ch, cy + ch);
            }
            ctx.stroke();
          }
          ctx.strokeStyle = isSel ? '#FFFFFF' : '#CBD5E1';
          ctx.lineWidth = isSel ? 2.2 : 0.9;
          ctx.strokeRect(x, y, w, h);
        } else {
          // Culvert or concrete pedestrian bridge
          ctx.fillStyle = item.color;
          ctx.fillRect(x, y, w, h);
          ctx.strokeStyle = isSel ? '#FFFFFF' : '#E2E8F0';
          ctx.lineWidth = isSel ? 2.2 : 1.2;
          ctx.strokeRect(x, y, w, h);
        }
      }

      // 3c. Dense Front Foliage Hedge Wall (Pagar Tanaman Depan)
      for (const fh of mapData.frontHedges) {
        const x = toSX(fh.minX);
        const y = toSY(fh.minZ);
        const w = Math.max(3, fh.width * scale);
        const h = Math.max(3.5, fh.depth * scale);
        const isSel = selected?.id === fh.id;
        ctx.fillStyle = fh.color;
        ctx.fillRect(x, y, w, h);
        // Subtle foliage texture pips along hedge top
        if (scale >= 5) {
          ctx.fillStyle = '#22C55E';
          const step = Math.max(4, 1.4 * scale);
          for (let px = x + 3; px < x + w - 2; px += step) {
            ctx.beginPath();
            ctx.arc(px, y + h * 0.5, Math.min(2.2, h * 0.34), 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.strokeStyle = isSel ? '#FFFFFF' : fh.stroke;
        ctx.lineWidth = isSel ? 2.2 : 1.1;
        ctx.strokeRect(x, y, w, h);
      }

      // 4. Contrasting terracotta story-route guide paving strips
      for (const strip of mapData.pavingStrips) {
        const x = toSX(strip.minX);
        const y = toSY(strip.minZ);
        const w = Math.max(2, strip.width * scale);
        const h = Math.max(2, strip.depth * scale);
        ctx.fillStyle = strip.color;
        ctx.fillRect(x, y, w, h);
      }

      // 5. Coordinate Grid (adaptive 10 m / 20 m) & X=0 / Z=0 axes
      const gridStep = scale < 4.5 ? 20 : 10;
      if (showGrid) {
        const minGrid = -120;
        const maxGrid = 120;
        ctx.lineWidth = 1;

        for (let g = minGrid; g <= maxGrid; g += gridStep) {
          const isAxis = g === 0;
          const sx = toSX(g);
          const sy = toSY(g);

          ctx.strokeStyle = isAxis ? 'rgba(56, 189, 248, 0.55)' : 'rgba(148, 163, 184, 0.16)';
          ctx.lineWidth = isAxis ? 1.5 : 1;

          // Vertical line X = g
          if (sx >= 0 && sx <= width) {
            ctx.beginPath();
            ctx.moveTo(sx, 0);
            ctx.lineTo(sx, height);
            ctx.stroke();
          }
          // Horizontal line Z = g
          if (sy >= 0 && sy <= height) {
            ctx.beginPath();
            ctx.moveTo(0, sy);
            ctx.lineTo(width, sy);
            ctx.stroke();
          }
        }

        // Origin (0,0) crosshair marker
        const ox = toSX(0);
        const oy = toSY(0);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ox, oy, 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#E0F2FE';
        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText('(0,0)', ox + 7, oy - 4);
      }

      // 6. Buildings & Landmarks
      for (const f of mapData.buildingsAndLandmarks) {
        const isSel = selected?.id === f.id;
        ctx.fillStyle = f.color;
        ctx.strokeStyle = isSel ? '#FFFFFF' : f.stroke;
        ctx.lineWidth = isSel ? 2.8 : 1.4;

        if (f.shape === 'rect') {
          const x = toSX(f.minX);
          const y = toSY(f.minZ);
          const w = f.width * scale;
          const h = f.depth * scale;
          ctx.globalAlpha = f.id === 'gerbang_awal' ? 0.52 : 0.88;
          ctx.fillRect(x, y, w, h);
          ctx.globalAlpha = 1;
          ctx.strokeRect(x, y, w, h);

          // Highlight active enterable Classroom footprint inside Gedung D
          if (f.id === 'gedung_d') {
            ctx.strokeStyle = '#FDE047';
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 3]);
            ctx.strokeRect(
              toSX(CLASSROOM_BOUNDS.minX),
              toSY(CLASSROOM_BOUNDS.minZ),
              (CLASSROOM_BOUNDS.maxX - CLASSROOM_BOUNDS.minX) * scale,
              (CLASSROOM_BOUNDS.maxZ - CLASSROOM_BOUNDS.minZ) * scale,
            );
            ctx.setLineDash([]);
          }
        } else if (f.shape === 'octagon') {
          const cx = toSX(f.centerX);
          const cy = toSY(f.centerZ);
          const r = f.radius * scale;
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const ang = (Math.PI / 8) + (i * Math.PI) / 4;
            const px = cx + Math.cos(ang) * r;
            const py = cy + Math.sin(ang) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.globalAlpha = 0.88;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.stroke();
        } else {
          const cx = toSX(f.centerX);
          const cy = toSY(f.centerZ);
          const r = Math.max(3, f.radius * scale);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.globalAlpha = 0.88;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.stroke();
        }
      }

      // 7. Small Objects Layer (Hedges, Task Spots, Bins, Signposts, Spawns, NPCs)
      if (showSmallObjects) {
        // Hedges & shrubs
        for (const h of mapData.hedgesAndShrubs) {
          const isSel = selected?.id === h.id;
          ctx.fillStyle = h.color;
          ctx.strokeStyle = isSel ? '#FFFFFF' : h.stroke;
          ctx.lineWidth = isSel ? 2 : 1;
          if (h.shape === 'rect') {
            ctx.fillRect(
              toSX(h.minX),
              toSY(h.minZ),
              Math.max(2, h.width * scale),
              Math.max(2, h.depth * scale),
            );
            ctx.strokeRect(
              toSX(h.minX),
              toSY(h.minZ),
              Math.max(2, h.width * scale),
              Math.max(2, h.depth * scale),
            );
          } else {
            ctx.beginPath();
            ctx.arc(toSX(h.centerX), toSY(h.centerZ), Math.max(2.5, h.radius * scale), 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }

        // Chapter task spot radius circles
        for (const sp of mapData.spots) {
          const cx = toSX(sp.x);
          const cy = toSY(sp.z);
          const r = (sp.radius ?? 4) * scale;
          ctx.save();
          ctx.strokeStyle = selected?.id === sp.id ? '#FFFFFF' : sp.color;
          ctx.fillStyle = `${sp.color}1C`;
          ctx.lineWidth = selected?.id === sp.id ? 2.4 : 1.3;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([]);
          // Center diamond
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 4);
          ctx.lineTo(cx + 4, cy);
          ctx.lineTo(cx, cy + 4);
          ctx.lineTo(cx - 4, cy);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Green Trash Bins (squares)
        for (const b of mapData.bins) {
          const cx = toSX(b.x);
          const cy = toSY(b.z);
          const sz = Math.max(5, 0.75 * scale);
          ctx.fillStyle = b.color;
          ctx.strokeStyle = selected?.id === b.id ? '#FFFFFF' : '#052E16';
          ctx.lineWidth = selected?.id === b.id ? 2 : 1.1;
          ctx.fillRect(cx - sz / 2, cy - sz / 2, sz, sz);
          ctx.strokeRect(cx - sz / 2, cy - sz / 2, sz, sz);
        }

        // Wayfinding Signposts (triangles)
        for (const sg of mapData.signposts) {
          const cx = toSX(sg.x);
          const cy = toSY(sg.z);
          ctx.fillStyle = '#E2E8F0';
          ctx.strokeStyle = selected?.id === sg.id ? '#38BDF8' : '#0F172A';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 5);
          ctx.lineTo(cx + 4.5, cy + 4);
          ctx.lineTo(cx - 4.5, cy + 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Chapter Spawns (purple ring + crosshair)
        for (const spw of mapData.spawns) {
          const cx = toSX(spw.x);
          const cy = toSY(spw.z);
          ctx.fillStyle = spw.color;
          ctx.strokeStyle = selected?.id === spw.id ? '#FFFFFF' : '#FAF5FF';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(cx, cy, 4.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        // NPCs (magenta circles)
        for (const npc of mapData.npcs) {
          const cx = toSX(npc.x);
          const cy = toSY(npc.z);
          ctx.fillStyle = npc.color;
          ctx.strokeStyle = selected?.id === npc.id ? '#FFFFFF' : '#FDF2F8';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // 8. Chapter Waypoint Routes (color-coded polylines + arrows + nodes)
      if (showRoutes) {
        const offsets: Record<string, { dx: number; dy: number }> = {
          prologue: { dx: -0.45, dy: -0.45 },
          chapter2: { dx: 0.45, dy: 0 },
          chapter3: { dx: 0, dy: 0.45 },
        };

        for (const route of mapData.routes) {
          const off = offsets[route.key] ?? { dx: 0, dy: 0 };
          ctx.save();
          ctx.strokeStyle = route.color;
          ctx.lineWidth = 2.4;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.beginPath();
          route.waypoints.forEach((wp, idx) => {
            const sx = toSX(wp.x + off.dx);
            const sy = toSY(wp.z + off.dy);
            if (idx === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          });
          ctx.stroke();

          // Segment arrowheads + numbered nodes
          for (let i = 0; i < route.waypoints.length; i++) {
            const wp = route.waypoints[i];
            const sx = toSX(wp.x + off.dx);
            const sy = toSY(wp.z + off.dy);

            if (i + 1 < route.waypoints.length) {
              const nxt = route.waypoints[i + 1];
              const nx = toSX(nxt.x + off.dx);
              const ny = toSY(nxt.z + off.dy);
              const mx = (sx + nx) / 2;
              const my = (sy + ny) / 2;
              const ang = Math.atan2(ny - sy, nx - sx);
              ctx.fillStyle = route.color;
              ctx.beginPath();
              ctx.moveTo(mx + Math.cos(ang) * 5, my + Math.sin(ang) * 5);
              ctx.lineTo(mx + Math.cos(ang + 2.45) * 4.5, my + Math.sin(ang + 2.45) * 4.5);
              ctx.lineTo(mx + Math.cos(ang - 2.45) * 4.5, my + Math.sin(ang - 2.45) * 4.5);
              ctx.closePath();
              ctx.fill();
            }

            ctx.fillStyle = '#0B1220';
            ctx.strokeStyle = route.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(sx, sy, 3.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // 9. Live Player (Raka) Position Marker
      {
        const px = toSX(playerX);
        const py = toSY(playerZ);
        ctx.save();
        ctx.translate(px, py);
        // playerYaw: 0 faces +Z (down on map), PI faces -Z (up on map), +PI/2 faces +X (right)
        const dirX = Math.sin(playerYaw);
        const dirY = Math.cos(playerYaw);
        const ang = Math.atan2(dirY, dirX);
        ctx.rotate(ang);
        ctx.fillStyle = '#F8FAFC';
        ctx.strokeStyle = '#0EA5E9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(-6, -5.5);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-6, 5.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 10. Crisp Readable Labels
      if (showLabels) {
        const drawLabel = (
          text: string,
          x: number,
          y: number,
          color = '#F8FAFC',
          fontSize = 11,
          bg = 'rgba(11, 18, 32, 0.78)',
        ) => {
          ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
          const metrics = ctx.measureText(text);
          const padX = 4;
          const padY = 2;
          const tw = metrics.width + padX * 2;
          const th = fontSize + padY * 2;
          ctx.fillStyle = bg;
          ctx.fillRect(x - tw / 2, y - th / 2, tw, th);
          ctx.fillStyle = color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, x, y + 0.5);
        };

        // Road names (major streets)
        const labeledRoads = new Set([
          'road_jl_universitas',
          'road_jl_alumni',
          'road_utama',
          'road_melintang_selatan',
          'road_tengah_blok',
          'road_sisi_timur',
          'road_melintang_utara',
        ]);
        for (const r of mapData.roads) {
          if (!labeledRoads.has(r.id)) continue;
          const label = r.shortLabel ?? r.name;
          const cx = toSX(r.centerX);
          const cy = toSY(r.centerZ);
          if (r.depth > r.width * 2 && scale >= 4) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(-Math.PI / 2);
            drawLabel(label, 0, 0, '#CBD5E1', 10, 'rgba(15, 23, 42, 0.72)');
            ctx.restore();
          } else {
            drawLabel(label, cx, cy, '#CBD5E1', 10, 'rgba(15, 23, 42, 0.72)');
          }
        }

        // Plaza & Parkiran labels
        for (const lot of mapData.plazasAndLots) {
          if (lot.id === 'plaza_checker' || lot.id === 'lot_parkiran_mahasiswa') {
            drawLabel(
              lot.shortLabel ?? lot.name,
              toSX(lot.centerX),
              toSY(lot.centerZ),
              '#E2E8F0',
              10,
              'rgba(15, 23, 42, 0.75)',
            );
          }
        }

        // Parit & Pagar Tanaman Depan labels (left & right southern edge)
        for (const item of mapData.paritAndBridges) {
          if (item.category === 'parit') {
            drawLabel(
              'Parit',
              toSX(item.centerX),
              toSY(item.centerZ) + (scale >= 8 ? 0 : 9),
              '#67E8F9',
              scale >= 7 ? 9.5 : 8.5,
              'rgba(11, 18, 32, 0.84)',
            );
          }
        }
        for (const fh of mapData.frontHedges) {
          drawLabel(
            'Pagar Tanaman Depan',
            toSX(fh.centerX),
            toSY(fh.centerZ) - (scale >= 8 ? 0 : 9),
            '#86EFAC',
            scale >= 7 ? 9.5 : 8.5,
            'rgba(11, 18, 32, 0.86)',
          );
        }

        // Building & Landmark labels
        for (const f of mapData.buildingsAndLandmarks) {
          if (f.id.startsWith('moto_') && scale < 8) continue;
          if (f.id === 'tiang_bendera' && scale < 8.5) continue;
          if (f.id === 'podium_pendopo' && scale < 7) continue;
          const label = f.shortLabel ?? f.name;
          drawLabel(
            label,
            toSX(f.centerX),
            toSY(f.centerZ),
            '#FFFFFF',
            scale >= 7 ? 11 : 10,
            'rgba(11, 18, 32, 0.82)',
          );
        }

        // NPC & Spawn labels when small objects shown
        if (showSmallObjects) {
          for (const npc of mapData.npcs) {
            drawLabel(
              npc.shortLabel ?? npc.name,
              toSX(npc.x),
              toSY(npc.z) - 12,
              '#F9A8D4',
              9.5,
              'rgba(11, 18, 32, 0.86)',
            );
          }
          if (scale >= 5.2) {
            for (const spw of mapData.spawns) {
              drawLabel(
                spw.shortLabel ?? spw.name,
                toSX(spw.x),
                toSY(spw.z) + 12,
                '#D8B4FE',
                9,
                'rgba(11, 18, 32, 0.86)',
              );
            }
          }
          if (scale >= 6.5) {
            for (const sp of mapData.spots) {
              drawLabel(
                sp.shortLabel ?? sp.name,
                toSX(sp.x),
                toSY(sp.z) - (sp.radius ?? 4) * scale - 7,
                '#FEF08A',
                9,
                'rgba(11, 18, 32, 0.85)',
              );
            }
          }
        }
      }

      // 11. Coordinate Ruler Ticks along Top (X) and Left (Z) Edges
      if (showGrid) {
        const rulerBg = 'rgba(11, 18, 32, 0.92)';
        ctx.fillStyle = rulerBg;
        ctx.fillRect(0, 0, width, 22);
        ctx.fillRect(0, 0, 38, height);
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, 22);
        ctx.lineTo(width, 22);
        ctx.moveTo(38, 0);
        ctx.lineTo(38, height);
        ctx.stroke();

        ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        for (let g = -120; g <= 120; g += gridStep) {
          const sx = toSX(g);
          if (sx >= 44 && sx <= width - 14) {
            ctx.fillStyle = g === 0 ? '#38BDF8' : '#94A3B8';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${g}`, sx, 11);
          }
          const sy = toSY(g);
          if (sy >= 28 && sy <= height - 14) {
            ctx.fillStyle = g === 0 ? '#38BDF8' : '#94A3B8';
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(`${g}`, 33, sy);
          }
        }
        ctx.fillStyle = '#38BDF8';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('X/Z', 19, 11);
      }

      ctx.restore();
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [
    mode,
    view,
    mapData,
    showLabels,
    showGrid,
    showRoutes,
    showSmallObjects,
    selected,
    playerX,
    playerZ,
    playerYaw,
  ]);

  // Native wheel listener with passive: false for crisp cursor-centered zoom
  useEffect(() => {
    if (mode !== 'map2d') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.15 : 0.87;

      setView((prev) => {
        const nextScale = Math.max(1.4, Math.min(28, prev.scale * factor));
        const wxBefore = prev.panX + (sx - rect.width / 2) / prev.scale;
        const wzBefore = prev.panZ + (sy - rect.height / 2) / prev.scale;
        const nextPanX = wxBefore - (sx - rect.width / 2) / nextScale;
        const nextPanZ = wzBefore - (sy - rect.height / 2) / nextScale;
        return { panX: nextPanX, panZ: nextPanZ, scale: nextScale };
      });
    };

    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [mode]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      moved: false,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: viewRef.current.panX,
      startPanZ: viewRef.current.panZ,
      pinchDist: null,
      pinchScale: viewRef.current.scale,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const world = screenToWorld(e.clientX, e.clientY);
    if (world) {
      setHoverCoord({
        x: Number(world.wx.toFixed(1)),
        z: Number(world.wz.toFixed(1)),
        zone: getZoneLabelAt(world.wx, world.wz),
      });
    }

    const ds = dragStateRef.current;
    if (!ds.active) return;

    const dx = e.clientX - ds.startClientX;
    const dy = e.clientY - ds.startClientY;
    if (Math.hypot(dx, dy) > 4) {
      ds.moved = true;
    }
    if (ds.moved) {
      setView((prev) => ({
        ...prev,
        panX: ds.startPanX - dx / prev.scale,
        panZ: ds.startPanZ - dy / prev.scale,
      }));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ds = dragStateRef.current;
    const wasMoved = ds.moved;
    ds.active = false;
    ds.moved = false;

    if (!wasMoved) {
      const world = screenToWorld(e.clientX, e.clientY);
      if (world) {
        setSelected(pickEntityAt(world.wx, world.wz));
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2) {
      const t0 = e.touches[0];
      const t1 = e.touches[1];
      const dist = Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
      const ds = dragStateRef.current;
      if (ds.pinchDist === null) {
        ds.pinchDist = dist;
        ds.pinchScale = viewRef.current.scale;
      } else if (ds.pinchDist > 10) {
        const nextScale = Math.max(
          1.4,
          Math.min(28, ds.pinchScale * (dist / ds.pinchDist)),
        );
        setView((prev) => ({ ...prev, scale: nextScale }));
      }
    }
  };

  const handleTouchEnd = () => {
    dragStateRef.current.pinchDist = null;
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const world = screenToWorld(e.clientX, e.clientY);
    if (!world) return;
    onTeleportTo(clampWorld(world.wx), clampWorld(world.wz));
  };

  const handleZoomStep = (factor: number) => {
    setView((prev) => ({
      ...prev,
      scale: Math.max(1.4, Math.min(28, prev.scale * factor)),
    }));
  };

  const handleCopyJson = async () => {
    const json = buildDevMapExportJson(mapData);
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(json);
      } else {
        const ta = document.createElement('textarea');
        ta.value = json;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopyFeedback('JSON denah disalin ke clipboard');
    } catch {
      setCopyFeedback('Gagal menyalin otomatis — gunakan tombol Unduh JSON');
    }
    window.setTimeout(() => setCopyFeedback(null), 2600);
  };

  const handleDownloadJson = () => {
    const json = buildDevMapExportJson(mapData);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'denah-fasilkom-ti.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setCopyFeedback('File denah-fasilkom-ti.json diunduh');
    window.setTimeout(() => setCopyFeedback(null), 2600);
  };

  // === MODE 2 & 3: FREE CAM 3D / TOP-DOWN 3D OVERLAY (unobstructed 3D viewport + compact bottom dock) ===
  if (mode === 'freecam' || mode === 'topdown') {
    const camModeLabel: Record<DevCameraMode, string> = {
      off: 'Game',
      freecam: 'Free Cam 3D',
      topdown: 'Top-Down 3D',
    };

    return (
      <div className="fixed inset-0 z-[70] pointer-events-none select-none flex flex-col justify-between p-3 sm:p-4">
        {/* Top-left compact camera telemetry bar */}
        <div className="flex items-start justify-between gap-3">
          <div className="pointer-events-auto bg-[#0F172A]/92 border border-[#334155] rounded-md px-3.5 py-2 text-[#F8FAFC] shadow-lg">
            <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
              <span className="font-semibold text-[#F8FAFC]">
                {camModeLabel[mode]}
              </span>
              <span aria-hidden="true">·</span>
              <span>Utara (-Z)</span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-xs tabular-nums text-[#E2E8F0]">
              <span>X: {telemetry.x.toFixed(1)}</span>
              <span>Y: {telemetry.y.toFixed(1)}</span>
              <span>Z: {telemetry.z.toFixed(1)}</span>
              <span className="text-[#94A3B8]">·</span>
              <span className="text-[#38BDF8]">
                {mode === 'topdown'
                  ? `Tinggi ${telemetry.y.toFixed(0)}m`
                  : `Kecepatan ${telemetry.speed.toFixed(0)} m/s`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="pointer-events-auto px-3.5 py-2 text-xs font-semibold bg-[#0F172A]/92 hover:bg-[#1E293B] text-[#F8FAFC] border border-[#334155] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Kembali ke Game
          </button>
        </div>

        {/* Bottom consolidated dock */}
        <div className="flex flex-col items-center gap-2">
          <div className="pointer-events-auto bg-[#0F172A]/94 border border-[#334155] rounded-lg px-3 py-2 flex flex-wrap items-center justify-center gap-2 text-xs text-[#E2E8F0] shadow-xl">
            <div className="flex items-center gap-1 bg-[#1E293B] p-0.5 rounded-md">
              <button
                type="button"
                onClick={() => onChangeMode('map2d')}
                className="px-3 py-1.5 rounded text-xs font-medium text-[#CBD5E1] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Map 2D
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('freecam')}
                className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  mode === 'freecam'
                    ? 'bg-[#0284C7] text-white'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                Free Cam
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('topdown')}
                className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  mode === 'topdown'
                    ? 'bg-[#0284C7] text-white'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                Top-Down 3D
              </button>
            </div>

            <span className="hidden md:inline text-[#475569]" aria-hidden="true">
              |
            </span>

            <span className="text-[11px] text-[#94A3B8] font-mono">
              WASD: gerak · Q/E: turun/naik · Drag: lihat · Scroll:{' '}
              {mode === 'topdown' ? 'zoom tinggi' : 'kecepatan'} · Shift: cepat
            </span>
          </div>
        </div>
      </div>
    );
  }

  // === MODE 1: FULL-SCREEN ORTHOGRAPHIC 2D DEV MAP + INSPECTOR SIDEBAR ===
  return (
    <div
      role="dialog"
      aria-label="Halaman Dev Inspektor Denah Fasilkom-TI"
      className="fixed inset-0 z-[70] bg-[#0B1220] text-[#F8FAFC] flex flex-col select-none"
    >
      {/* Top Bar (3-zone clean header) */}
      <header className="h-12 px-4 bg-[#111827] border-b border-[#1E293B] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0">
            Dev Map Fasilkom-TI
          </span>
          <span className="hidden sm:inline text-[#475569]" aria-hidden="true">
            ·
          </span>
          <div
            data-testid="devmap-cursor-coords"
            className="hidden sm:flex items-center gap-2 font-mono text-xs tabular-nums text-[#CBD5E1] truncate"
          >
            {hoverCoord ? (
              <>
                <span className="text-[#38BDF8]">
                  X: {hoverCoord.x.toFixed(1)} m
                </span>
                <span className="text-[#38BDF8]">
                  Z: {hoverCoord.z.toFixed(1)} m
                </span>
                <span className="text-[#64748B]" aria-hidden="true">
                  /
                </span>
                <span className="text-[#94A3B8] truncate">{hoverCoord.zone}</span>
              </>
            ) : (
              <span className="text-[#64748B]">
                Arahkan kursor ke denah untuk membaca koordinat X/Z
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-[#1E293B] p-0.5 rounded-md">
            <button
              type="button"
              onClick={() => onChangeMode('map2d')}
              className="px-2.5 py-1 rounded text-xs font-semibold bg-[#0284C7] text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Map 2D
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('freecam')}
              className="px-2.5 py-1 rounded text-xs font-medium text-[#CBD5E1] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Free Cam
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('topdown')}
              className="px-2.5 py-1 rounded text-xs font-medium text-[#CBD5E1] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Top-Down 3D
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            className="lg:hidden px-2.5 py-1.5 text-xs font-medium bg-[#1E293B] hover:bg-[#334155] text-[#E2E8F0] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            {sidebarOpen ? 'Sembunyi Panel' : 'Panel'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-semibold bg-[#1E293B] hover:bg-[#334155] text-[#F8FAFC] border border-[#334155] rounded-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </header>

      {/* Main Workspace: Full Orthographic Canvas + Right Inspector Sidebar */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Canvas Container */}
        <div
          ref={canvasWrapRef}
          className="flex-1 min-w-0 relative overflow-hidden bg-[#0B1220]"
        >
          <canvas
            ref={canvasRef}
            data-testid="devmap-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              dragStateRef.current.active = false;
              setHoverCoord(null);
            }}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onDoubleClick={handleDoubleClick}
            className="block w-full h-full cursor-grab active:cursor-grabbing touch-none"
          />

          {/* Compass & Orientation indicator (top-left inside canvas margin) */}
          <div className="pointer-events-none absolute top-8 left-12 bg-[#0F172A]/88 border border-[#1E293B] rounded px-2 py-1 text-[11px] font-mono text-[#CBD5E1]">
            <span className="text-[#38BDF8] font-bold">↑ U (-Z)</span>
            <span className="mx-1.5 text-[#475569]">·</span>
            <span>Skala {view.scale.toFixed(1)} px/m</span>
          </div>

          {/* Mobile coordinate readout + bottom interaction hint */}
          <div className="pointer-events-none absolute bottom-3 left-12 right-3 flex flex-wrap items-center justify-between gap-2">
            <div className="bg-[#0F172A]/90 border border-[#1E293B] rounded px-2.5 py-1 text-[11px] text-[#94A3B8]">
              Drag: geser · Scroll/Pinch: zoom · Klik: ukur bangunan ·{' '}
              <span className="text-[#38BDF8]">
                Klik 2×: teleport pemain ke titik ini
              </span>
            </div>
            <div className="bg-[#0F172A]/90 border border-[#1E293B] rounded px-2.5 py-1 font-mono text-[11px] tabular-nums text-[#E2E8F0]">
              Pemain: ({playerX.toFixed(1)}, {playerZ.toFixed(1)})
            </div>
          </div>

          {/* Quick Zoom Controls bottom-right of canvas */}
          <div className="absolute top-8 right-3 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleZoomStep(1.25)}
              aria-label="Perbesar map"
              className="w-8 h-8 bg-[#111827]/95 hover:bg-[#1E293B] border border-[#334155] rounded text-sm font-bold text-[#F8FAFC] cursor-pointer"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => handleZoomStep(0.8)}
              aria-label="Perkecil map"
              className="w-8 h-8 bg-[#111827]/95 hover:bg-[#1E293B] border border-[#334155] rounded text-sm font-bold text-[#F8FAFC] cursor-pointer"
            >
              −
            </button>
            <button
              type="button"
              onClick={handleResetView}
              aria-label="Reset tampilan map"
              title="Reset tampilan seluruh kampus"
              className="w-8 h-8 bg-[#111827]/95 hover:bg-[#1E293B] border border-[#334155] rounded text-[10px] font-semibold text-[#CBD5E1] cursor-pointer"
            >
              Fit
            </button>
          </div>
        </div>

        {/* Right Inspector & Controls Sidebar */}
        {sidebarOpen && (
          <aside className="w-[300px] sm:w-[320px] max-w-[88vw] bg-[#111827] border-l border-[#1E293B] flex flex-col overflow-y-auto shrink-0 absolute lg:static right-0 top-0 bottom-0 z-10">
            {/* Section 1: Selected Object Measurement Inspector */}
            <section className="p-4 border-b border-[#1E293B]">
              <h2 className="text-xs font-semibold text-[#94A3B8] mb-2">
                Inspektor Objek
              </h2>
              {selected ? (
                <div className="space-y-2" data-testid="devmap-inspector">
                  <div>
                    <div className="text-sm font-bold text-[#F8FAFC] leading-snug">
                      {selected.name}
                    </div>
                    <div className="text-xs text-[#94A3B8]">
                      {selected.categoryLabel} · {selected.id}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-2 border-t border-[#1E293B] font-mono text-xs tabular-nums">
                    <div>
                      <span className="text-[#64748B] block text-[10px]">
                        Tengah (X, Z)
                      </span>
                      <span className="text-[#38BDF8]">
                        {selected.centerX}, {selected.centerZ}
                      </span>
                    </div>

                    {selected.width !== undefined && selected.depth !== undefined ? (
                      <div>
                        <span className="text-[#64748B] block text-[10px]">
                          Ukuran (L × P)
                        </span>
                        <span className="text-[#E2E8F0]">
                          {selected.width}m × {selected.depth}m
                        </span>
                      </div>
                    ) : selected.radius !== undefined ? (
                      <div>
                        <span className="text-[#64748B] block text-[10px]">
                          Radius
                        </span>
                        <span className="text-[#E2E8F0]">
                          {selected.radius}m
                        </span>
                      </div>
                    ) : null}

                    {selected.minX !== undefined && selected.maxX !== undefined && (
                      <div>
                        <span className="text-[#64748B] block text-[10px]">
                          Rentang X
                        </span>
                        <span className="text-[#E2E8F0]">
                          {selected.minX} .. {selected.maxX}
                        </span>
                      </div>
                    )}

                    {selected.minZ !== undefined && selected.maxZ !== undefined && (
                      <div>
                        <span className="text-[#64748B] block text-[10px]">
                          Rentang Z
                        </span>
                        <span className="text-[#E2E8F0]">
                          {selected.minZ} .. {selected.maxZ}
                        </span>
                      </div>
                    )}
                  </div>

                  {selected.note && (
                    <p className="text-xs text-[#94A3B8] leading-relaxed pt-1">
                      {selected.note}
                    </p>
                  )}

                  <div className="pt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onTeleportTo(
                          clampWorld(selected.centerX),
                          clampWorld(selected.centerZ),
                        )
                      }
                      className="px-2.5 py-1.5 text-xs font-semibold bg-[#0284C7] hover:bg-[#0369A1] text-white rounded cursor-pointer whitespace-nowrap"
                    >
                      Teleport ke Titik Ini
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelected(null)}
                      className="px-2.5 py-1.5 text-xs font-medium bg-[#1E293B] hover:bg-[#334155] text-[#CBD5E1] rounded cursor-pointer whitespace-nowrap"
                    >
                      Bersihkan
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#64748B] leading-relaxed">
                  Klik bangunan, jalan, plaza, NPC, atau spot di peta untuk
                  melihat koordinat tengah dan ukuran footprint (X min–max, Z
                  min–max).
                </p>
              )}
            </section>

            {/* Section 2: Layer & View Toggles */}
            <section className="p-4 border-b border-[#1E293B] space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[#94A3B8]">
                  Kontrol Tampilan
                </h2>
                <button
                  type="button"
                  onClick={handleResetView}
                  className="text-xs font-medium text-[#38BDF8] hover:text-[#7DD3FC] cursor-pointer"
                >
                  Reset View
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {[
                  {
                    label: 'Label Nama',
                    active: showLabels,
                    toggle: () => setShowLabels((v) => !v),
                  },
                  {
                    label: 'Grid 10 m',
                    active: showGrid,
                    toggle: () => setShowGrid((v) => !v),
                  },
                  {
                    label: 'Rute Waypoint',
                    active: showRoutes,
                    toggle: () => setShowRoutes((v) => !v),
                  },
                  {
                    label: 'Objek Kecil',
                    active: showSmallObjects,
                    toggle: () => setShowSmallObjects((v) => !v),
                  },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    aria-pressed={item.active}
                    onClick={item.toggle}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded border text-left transition-colors cursor-pointer whitespace-nowrap ${
                      item.active
                        ? 'bg-[#0C4A6E]/55 border-[#0284C7] text-[#E0F2FE]'
                        : 'bg-[#0F172A] border-[#1E293B] text-[#64748B] hover:text-[#CBD5E1]'
                    }`}
                  >
                    {item.active ? '✓ ' : '○ '}
                    {item.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Section 3: JSON Export */}
            <section className="p-4 border-b border-[#1E293B] space-y-2">
              <h2 className="text-xs font-semibold text-[#94A3B8]">
                Ekspor Denah
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="flex-1 px-3 py-2 text-xs font-semibold bg-[#1E293B] hover:bg-[#334155] text-[#F8FAFC] border border-[#334155] rounded cursor-pointer whitespace-nowrap"
                >
                  Salin JSON Denah
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="px-3 py-2 text-xs font-semibold bg-[#0284C7] hover:bg-[#0369A1] text-white rounded cursor-pointer whitespace-nowrap"
                >
                  Unduh JSON
                </button>
              </div>
              {copyFeedback && (
                <p className="text-xs text-[#34D399]" role="status">
                  {copyFeedback}
                </p>
              )}
            </section>

            {/* Section 4: Color Legend */}
            <section className="p-4 space-y-3">
              <h2 className="text-xs font-semibold text-[#94A3B8]">
                Legenda Warna
              </h2>

              <div className="space-y-1.5">
                {DEV_MAP_LEGEND.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2.5 text-xs text-[#CBD5E1]"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-[2px] shrink-0"
                      style={{
                        backgroundColor: item.color,
                        border: item.border
                          ? `1px solid ${item.border}`
                          : undefined,
                      }}
                      aria-hidden="true"
                    />
                    <span className="leading-snug">{item.label}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-[#1E293B] text-[11px] font-mono text-[#64748B] tabular-nums">
                {mapData.buildingsAndLandmarks.length} bangunan/landmark ·{' '}
                {mapData.roads.length} jalan · {mapData.routes.length} rute bab
                · {mapData.npcs.length} NPC · {mapData.spots.length} spot
              </div>
            </section>
          </aside>
        )}
      </div>
    </div>
  );
}
