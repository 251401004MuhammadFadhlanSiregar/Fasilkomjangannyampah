import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TopRightUtilityBar } from './components/AudioSettingsPanel';
import { ChapterCard, TitleRevealCard } from './components/ChapterCard';
import { DevMapView, type DevViewMode } from './components/DevMapView';
import { DialogueBox } from './components/DialogueBox';
import { EndScreen } from './components/EndScreen';
import { HudOverlay } from './components/HudOverlay';
import { MobileControls } from './components/MobileControls';
import { NotebookFeedback, PauseModal } from './components/NotebookFeedback';
import { StartScreen } from './components/StartScreen';
import { AccountOverlay } from './components/account/AccountOverlay';
import { isBackendEnabled, useAuth } from './backend';
import { gameSync, useGameSyncState } from './backend';
import type {
  AccountView,
  CompletionStats,
  GameSaveState,
} from './backend/types';
import { CampusEngine } from './game/CampusEngine';
import {
  getStoredGraphicsQuality,
  type GraphicsQuality,
} from './game/worldEnhancements';
import { soundEngine } from './game/audio';
import { shouldOpenDevMapFromLocation } from './game/devMapGate';
import {
  CHAPTER_ETHICS_NOTES,
  CHAPTER_SPAWNS,
  MAX_CARRY,
  MISSION_2_DURATION_SEC,
  POINTS_SPOT_STREAK_BONUS,
  POINTS_TIDY,
  POINTS_WIPE,
  calculateCleanliness,
  calculateGeneralBinPoints,
  calculatePickupPoints,
  calculateResponsibilityScore,
  calculateReturnPoints,
  computeSpotProgress,
  updateInterruptedSpotsOnAction,
} from './game/rules';
import {
  CHAPTER_CARDS,
  getChapter1BuTiniSpotTip,
  getChapter1IntroLines,
  getChapter1PayoffLines,
  getChapter2IntroLines,
  getChapter2PakDarmanLines,
  getChapter2PayoffLines,
  getChapter3IntroLines,
  getChapter3PayoffLines,
  getEpilogueLines,
  getPrologueLines,
} from './game/storyData';
import type {
  ChapterChoiceRecord,
  ChapterId,
  DialogueChoiceOption,
  DialogueLine,
  GamePhase,
  HudSnapshot,
  ReflectionAnswers,
  ReturnItemState,
  SurveyAnswer,
  TidyTaskState,
  TimeOfDay,
  ToastMessage,
  TrashItemState,
  WipeTaskState,
} from './game/types';
import {
  CAMPUS_SPOTS,
  CLASSROOM_DESKS,
  INITIAL_RETURN_ITEMS,
  INITIAL_TIDY_TASKS,
  INITIAL_TRASH_ITEMS,
  INITIAL_WIPE_TASKS,
} from './game/worldData';

type StorySceneId =
  | 'prologue_intro'
  | 'ch1_intro'
  | 'ch1_payoff'
  | 'ch2_intro'
  | 'ch2_darman'
  | 'ch2_payoff'
  | 'ch3_intro'
  | 'ch3_payoff'
  | 'epilogue';

function createInitialTrashState(): TrashItemState[] {
  return INITIAL_TRASH_ITEMS.map((item) => ({ ...item, status: 'world' }));
}

function createInitialWipeState(): WipeTaskState[] {
  return INITIAL_WIPE_TASKS.map((task) => ({ ...task, done: false }));
}

function createInitialTidyState(): TidyTaskState[] {
  return INITIAL_TIDY_TASKS.map((task) => ({ ...task, done: false }));
}

function createInitialReturnState(): ReturnItemState[] {
  return INITIAL_RETURN_ITEMS.map((item) => ({ ...item, status: 'world' }));
}

const INITIAL_HUD: HudSnapshot = {
  playerX: CHAPTER_SPAWNS.prologue.x,
  playerZ: CHAPTER_SPAWNS.prologue.z,
  playerYaw: CHAPTER_SPAWNS.prologue.yaw,
  nearbyPrompt: null,
  nearGeneralBin: false,
  nearestSpotId: null,
  holdProgress: null,
  canInteract: false,
  interactVerb: 'AMBIL',
  interactIsHold: false,
  activeDots: [],
  currentZoneLabel: 'Gerbang Fasilkom-TI',
  reachedPrologueGoal: false,
  reachedTransitGoal: false,
};

const INITIAL_REFLECTIONS: ReflectionAnswers = {
  feelingOthersTrash: '',
  habitToChange: '',
  whyUserResponsibility: '',
};

const CHAPTER_TO_MISSION: Record<ChapterId, number> = {
  prologue: 0,
  chapter1: 0,
  chapter2: 1,
  chapter3: 2,
  epilogue: 2,
};

function shouldOpenDevMapFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  return shouldOpenDevMapFromLocation(window.location);
}

function clearDevMapHashIfPresent(): void {
  if (typeof window === 'undefined') return;
  if (shouldOpenDevMapFromLocation(window.location)) {
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${window.location.search}`,
    );
  }
}

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CampusEngine | null>(null);

  // Backend / akun (all hooks are unconditional; the backend modules no-op
  // internally when the Supabase environment is not configured).
  const { enabled: authEnabled, user: authUser, profile } = useAuth();
  const backendEnabled = isBackendEnabled && authEnabled;
  const saveSync = useGameSyncState();
  const [accountView, setAccountView] = useState<AccountView | null>(null);
  const [publicProfileId, setPublicProfileId] = useState<string | null>(null);

  const [devMapMode, setDevMapMode] = useState<DevViewMode | null>(() =>
    shouldOpenDevMapFromUrl() ? 'map2d' : null,
  );
  const [phase, setPhase] = useState<GamePhase>('title');
  const [chapterId, setChapterId] = useState<ChapterId>('prologue');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('morning');

  const [trashItems, setTrashItems] = useState<TrashItemState[]>(() =>
    createInitialTrashState(),
  );
  const [wipeTasks, setWipeTasks] = useState<WipeTaskState[]>(() =>
    createInitialWipeState(),
  );
  const [tidyTasks, setTidyTasks] = useState<TidyTaskState[]>(() =>
    createInitialTidyState(),
  );
  const [returnItems, setReturnItems] = useState<ReturnItemState[]>(() =>
    createInitialReturnState(),
  );

  const [actionPointsEarned, setActionPointsEarned] = useState(0);
  const [cleanlinessPenalty, setCleanlinessPenalty] = useState(0);
  const [choices, setChoices] = useState<ChapterChoiceRecord[]>([]);
  const [interruptedSpotIds, setInterruptedSpotIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [streakBonusSpotIds, setStreakBonusSpotIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [pinnedCompletedSpotId, setPinnedCompletedSpotId] = useState<
    string | null
  >(null);

  const [storySceneId, setStorySceneId] =
    useState<StorySceneId>('prologue_intro');
  const [dialogueQueue, setDialogueQueue] = useState<DialogueLine[]>([]);
  const [dialogueIdx, setDialogueIdx] = useState(0);
  const [feedbackChapterIdx, setFeedbackChapterIdx] = useState(0);

  const [mission2Timer, setMission2Timer] = useState<number | null>(null);
  const timerOverNotifiedRef = useRef(false);

  const [transitTarget, setTransitTarget] = useState<'chapter2' | 'chapter3' | null>(null);
  const transitCompletedRef = useRef<Set<'chapter2' | 'chapter3'>>(new Set());
  const prologueCompletedRef = useRef(false);
  const pakDarmanMetRef = useRef(false);
  const ch1PayoffStartedRef = useRef(false);
  const ch2PayoffStartedRef = useRef(false);
  const ch3PayoffStartedRef = useRef(false);
  const pendingTeleportRef = useRef(false);
  const completedSpotIdsRef = useRef<Set<string>>(new Set());
  const pinnedSpotTimerRef = useRef<number | null>(null);
  const payoffTimerRef = useRef<number | null>(null);
  const completionSentRef = useRef(false);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [musicVolume, setMusicVolume] = useState(() =>
    soundEngine.getMusicVolume(),
  );
  const [sfxVolume, setSfxVolume] = useState(() => soundEngine.getSfxVolume());
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() =>
    getStoredGraphicsQuality(),
  );
  const handleChangeGraphicsQuality = useCallback((quality: GraphicsQuality) => {
    setGraphicsQuality(quality);
    engineRef.current?.setGraphicsQuality(quality);
  }, []);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [scoreFlash, setScoreFlash] = useState<{
    delta: number;
    label: string;
  } | null>(null);
  const scoreFlashTimerRef = useRef<number | null>(null);

  const [preSurvey, setPreSurvey] = useState<SurveyAnswer>(null);
  const [postSurvey, setPostSurvey] = useState<SurveyAnswer>(null);
  const [reflections, setReflections] =
    useState<ReflectionAnswers>(INITIAL_REFLECTIONS);

  const missionIndex = CHAPTER_TO_MISSION[chapterId];

  const allSpotProgress = useMemo(
    () =>
      CAMPUS_SPOTS.map((spot) =>
        computeSpotProgress({
          spot,
          trashItems,
          wipeTasks,
          tidyTasks,
          returnItems,
          streakBonusSpotIds,
        }),
      ),
    [trashItems, wipeTasks, tidyTasks, returnItems, streakBonusSpotIds],
  );

  const chapterSpotsProgress = useMemo(
    () => allSpotProgress.filter((s) => s.missionIndex === missionIndex),
    [allSpotProgress, missionIndex],
  );

  const completedSpotsTotal = useMemo(
    () => allSpotProgress.filter((s) => s.completed).length,
    [allSpotProgress],
  );

  const completedSpotsInChapter = useMemo(
    () => chapterSpotsProgress.filter((s) => s.completed).length,
    [chapterSpotsProgress],
  );

  const remainingActionsInChapter = useMemo(
    () => chapterSpotsProgress.reduce((sum, s) => sum + s.remainingActions, 0),
    [chapterSpotsProgress],
  );

  const choiceScoreDeltaSum = useMemo(
    () => choices.reduce((sum, c) => sum + c.scoreDelta, 0),
    [choices],
  );

  const responsibilityScore = useMemo(
    () =>
      calculateResponsibilityScore({
        actionPointsEarned,
        choiceScoreDeltaSum,
      }),
    [actionPointsEarned, choiceScoreDeltaSum],
  );

  const cleanlinessScore = useMemo(() => {
    const disposedTrash = trashItems.filter((t) => t.status === 'disposed').length;
    const completedWipes = wipeTasks.filter((w) => w.done).length;
    const completedTidies = tidyTasks.filter((t) => t.done).length;
    const completedReturns = returnItems.filter(
      (r) => r.status === 'returned',
    ).length;
    return calculateCleanliness({
      disposedTrash,
      totalTrash: trashItems.length,
      completedWipes,
      totalWipes: wipeTasks.length,
      completedTidies,
      totalTidies: tidyTasks.length,
      completedReturns,
      totalReturns: returnItems.length,
      completedSpots: completedSpotsTotal,
      totalSpots: CAMPUS_SPOTS.length,
      cleanlinessPenalty,
    });
  }, [
    trashItems,
    wipeTasks,
    tidyTasks,
    returnItems,
    completedSpotsTotal,
    cleanlinessPenalty,
  ]);

  const carriedItems = useMemo(
    () => trashItems.filter((t) => t.status === 'carried'),
    [trashItems],
  );

  const carriedReturnItem = useMemo(
    () => returnItems.find((r) => r.status === 'carried') ?? null,
    [returnItems],
  );

  const visibleSpot = useMemo(() => {
    if (pinnedCompletedSpotId) {
      const pinned = chapterSpotsProgress.find(
        (s) => s.spotId === pinnedCompletedSpotId,
      );
      if (pinned) return pinned;
    }
    if (hud.nearestSpotId) {
      return (
        chapterSpotsProgress.find((s) => s.spotId === hud.nearestSpotId) ?? null
      );
    }
    return null;
  }, [pinnedCompletedSpotId, hud.nearestSpotId, chapterSpotsProgress]);

  // Refs for stable engine callbacks & test bridge
  const trashRef = useRef(trashItems);
  trashRef.current = trashItems;
  const wipeRef = useRef(wipeTasks);
  wipeRef.current = wipeTasks;
  const tidyRef = useRef(tidyTasks);
  tidyRef.current = tidyTasks;
  const returnRef = useRef(returnItems);
  returnRef.current = returnItems;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const choicesRef = useRef(choices);
  choicesRef.current = choices;
  const cleanlinessRef = useRef(cleanlinessScore);
  cleanlinessRef.current = cleanlinessScore;
  const responsibilityRef = useRef(responsibilityScore);
  responsibilityRef.current = responsibilityScore;
  const chapterSpotsRef = useRef(chapterSpotsProgress);
  chapterSpotsRef.current = chapterSpotsProgress;
  const allSpotsRef = useRef(allSpotProgress);
  allSpotsRef.current = allSpotProgress;
  const interruptedRef = useRef(interruptedSpotIds);
  interruptedRef.current = interruptedSpotIds;
  const streakRef = useRef(streakBonusSpotIds);
  streakRef.current = streakBonusSpotIds;

  const showToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info', durationMs = 3400) => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToast({ id: Date.now(), text, tone });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, durationMs);
    },
    [],
  );

  const triggerScoreFlash = useCallback((delta: number, label: string) => {
    if (scoreFlashTimerRef.current) {
      window.clearTimeout(scoreFlashTimerRef.current);
    }
    setScoreFlash({ delta, label });
    scoreFlashTimerRef.current = window.setTimeout(() => {
      setScoreFlash(null);
    }, 2800);
  }, []);

  const markSpotActionStarted = useCallback((spotId: string) => {
    setInterruptedSpotIds((prev) =>
      updateInterruptedSpotsOnAction({
        actedSpotId: spotId,
        chapterSpotsProgress: chapterSpotsRef.current,
        interruptedSpotIds: prev,
      }),
    );
  }, []);

  const startStoryScene = useCallback(
    (sceneId: StorySceneId, lines: DialogueLine[]) => {
      setStorySceneId(sceneId);
      setDialogueQueue(lines);
      setDialogueIdx(0);
      setPhase('story');
    },
    [],
  );

  const enterChapterCard = useCallback((nextChapter: ChapterId, teleport = true) => {
    soundEngine.playPageTurn();
    pendingTeleportRef.current = teleport;
    setTransitTarget(null);
    setPinnedCompletedSpotId(null);
    setChapterId(nextChapter);
    setTimeOfDay(CHAPTER_CARDS[nextChapter].timeOfDay);
    setPhase('chapter_card');
  }, []);

  const handleInteractTrash = useCallback(
    (itemId: string) => {
      const current = trashRef.current;
      const carriedCount = current.filter((t) => t.status === 'carried').length;
      if (carriedCount >= MAX_CARRY) {
        showToast(
          'Tangan penuh (maks 3 sampah). Buang dulu ke tong sampah terdekat.',
          'warning',
          2600,
        );
        return;
      }
      const target = current.find((t) => t.id === itemId && t.status === 'world');
      if (!target) return;

      markSpotActionStarted(target.spotId);
      const pts = calculatePickupPoints(target);
      soundEngine.playPickup();
      setTrashItems((prev) =>
        prev.map((t) => (t.id === itemId ? { ...t, status: 'carried' } : t)),
      );
      setActionPointsEarned((prev) => prev + pts);

      if (target.missionIndex === 1 && target.isOthersTrash) {
        showToast(
          `Angkat ${target.name} (Sampah orang lain · 2x poin!)`,
          'success',
          2400,
        );
      } else {
        showToast(`Angkat ${target.name}`, 'info', 1800);
      }
    },
    [markSpotActionStarted, showToast],
  );

  const handleInteractGeneralBin = useCallback(() => {
    const carried = trashRef.current.filter((t) => t.status === 'carried');
    if (carried.length === 0) {
      showToast('Belum membawa sampah. Angkat sampah dulu pakai E.', 'info', 2200);
      return;
    }

    const pts = calculateGeneralBinPoints(carried);
    soundEngine.playCorrectBin();
    setTrashItems((prev) =>
      prev.map((t) =>
        t.status === 'carried' ? { ...t, status: 'disposed' } : t,
      ),
    );
    setActionPointsEarned((prev) => prev + pts);

    const hasDouble = carried.some(
      (t) => t.missionIndex === 1 && Boolean(t.isOthersTrash),
    );
    showToast(
      hasDouble
        ? `Sampah dibuang ✓ (${carried.length} item · bonus 2x!)`
        : `Sampah dibuang ✓ (${carried.length} item)`,
      'success',
      2400,
    );
  }, [showToast]);

  const handleCompleteWipe = useCallback(
    (taskId: string) => {
      const target = wipeRef.current.find((w) => w.id === taskId && !w.done);
      if (!target) return;

      markSpotActionStarted(target.spotId);
      soundEngine.playCorrectBin();
      setWipeTasks((prev) =>
        prev.map((w) => (w.id === taskId ? { ...w, done: true } : w)),
      );
      setActionPointsEarned((prev) => prev + POINTS_WIPE);
      showToast(
        target.actionVerb === 'HAPUS'
          ? 'Papan tulis bersih ✓'
          : `${target.name} bersih dilap ✓`,
        'success',
        2600,
      );
    },
    [markSpotActionStarted, showToast],
  );

  const handleInteractTidy = useCallback(
    (taskId: string) => {
      const target = tidyRef.current.find((t) => t.id === taskId && !t.done);
      if (!target) return;

      markSpotActionStarted(target.spotId);
      soundEngine.playTidyClick();
      setTidyTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, done: true } : t)),
      );
      setActionPointsEarned((prev) => prev + POINTS_TIDY);
      showToast(`${target.name} dirapikan ✓`, 'success', 2200);
    },
    [markSpotActionStarted, showToast],
  );

  const handlePickupReturnItem = useCallback(
    (itemId: string) => {
      const alreadyCarrying = returnRef.current.some(
        (r) => r.status === 'carried',
      );
      if (alreadyCarrying) {
        showToast('Antar barang yang sedang kamu bawa dulu ya.', 'warning', 2400);
        return;
      }
      const target = returnRef.current.find(
        (r) => r.id === itemId && r.status === 'world',
      );
      if (!target) return;

      markSpotActionStarted(target.spotId);
      soundEngine.playPickup();
      setReturnItems((prev) =>
        prev.map((r) => (r.id === itemId ? { ...r, status: 'carried' } : r)),
      );
      showToast(
        `Bawa ${target.name} → ${target.ownerLabel}`,
        'info',
        3000,
      );
    },
    [markSpotActionStarted, showToast],
  );

  const handleDeliverReturnItem = useCallback(
    (itemId: string, _targetId: string) => {
      const target = returnRef.current.find(
        (r) => r.id === itemId && r.status === 'carried',
      );
      if (!target) return;

      const pts = calculateReturnPoints(target);
      soundEngine.playReturnChime();
      setReturnItems((prev) =>
        prev.map((r) => (r.id === itemId ? { ...r, status: 'returned' } : r)),
      );
      setActionPointsEarned((prev) => prev + pts);
      showToast(
        target.isTray
          ? 'Nampan dikembalikan ke rak ✓'
          : `${target.name} dikembalikan dengan aman ✓`,
        'success',
        2800,
      );
    },
    [showToast],
  );

  const handleWipeTickSound = useCallback(() => {
    soundEngine.playWipeTick();
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleChangeMusicVolume = useCallback((volume: number) => {
    soundEngine.setMusicVolume(volume);
    setMusicVolume(soundEngine.getMusicVolume());
  }, []);

  const handleChangeSfxVolume = useCallback((volume: number) => {
    soundEngine.setSfxVolume(volume);
    setSfxVolume(soundEngine.getSfxVolume());
  }, []);

  const handlePreviewSfx = useCallback(() => {
    soundEngine.playSfxPreview();
  }, []);

  const handleTogglePause = useCallback(() => {
    setPhase((prev) => {
      if (prev === 'playing') return 'paused';
      if (prev === 'paused') return 'playing';
      return prev;
    });
  }, []);

  // Mount Three.js CampusEngine ONCE
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const engine = new CampusEngine(
      container,
      {
        trashItems: trashRef.current,
        wipeTasks: wipeRef.current,
        tidyTasks: tidyRef.current,
        returnItems: returnRef.current,
      },
      {
        onInteractTrash: (id) => handleInteractTrash(id),
        onInteractGeneralBin: () => handleInteractGeneralBin(),
        onCompleteWipe: (id) => handleCompleteWipe(id),
        onInteractTidy: (id) => handleInteractTidy(id),
        onPickupReturnItem: (id) => handlePickupReturnItem(id),
        onDeliverReturnItem: (itemId, targetId) =>
          handleDeliverReturnItem(itemId, targetId),
        onWipeTickSound: () => handleWipeTickSound(),
        onHudUpdate: (snapshot) => setHud(snapshot),
        onTogglePause: () => handleTogglePause(),
        onToggleMute: () => handleToggleMute(),
      },
    );
    engineRef.current = engine;

    return () => {
      if (payoffTimerRef.current) window.clearTimeout(payoffTimerRef.current);
      if (pinnedSpotTimerRef.current) window.clearTimeout(pinnedSpotTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (scoreFlashTimerRef.current) window.clearTimeout(scoreFlashTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [
    handleInteractTrash,
    handleInteractGeneralBin,
    handleCompleteWipe,
    handleInteractTidy,
    handlePickupReturnItem,
    handleDeliverReturnItem,
    handleWipeTickSound,
    handleTogglePause,
    handleToggleMute,
  ]);

  // Support ?autostart=1 for fast automated verification of Chapter 1 gameplay
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      prologueCompletedRef.current = true;
      pendingTeleportRef.current = true;
      setChapterId('chapter1');
      setTimeOfDay('morning');
      setPhase('playing');
    }
  }, []);

  // Sync Dev Map overlay & 3D Free Cam / Top-Down 3D mode with CampusEngine
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setDevMapOverlayOpen(devMapMode === 'map2d');
    engine.setDevCameraMode(
      devMapMode === 'freecam'
        ? 'freecam'
        : devMapMode === 'topdown'
          ? 'topdown'
          : 'off',
    );
  }, [devMapMode]);

  // Listen strictly for #/dev URL hash changes (and Escape to close when Dev Map is open)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleHashChange = () => {
      if (shouldOpenDevMapFromUrl()) {
        setDevMapMode((prev) => prev ?? 'map2d');
      } else {
        setDevMapMode(null);
      }
    };

    const handleDevEscape = (e: KeyboardEvent) => {
      if (devMapMode === null) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        clearDevMapHashIfPresent();
        setDevMapMode(null);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('keydown', handleDevEscape, true);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('keydown', handleDevEscape, true);
    };
  }, [devMapMode]);

  // Optional non-visible test bridge ONLY when ?test=1 is present
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('test') !== '1') return;

    const api = {
      teleport: (x: number, z: number, yaw = 0) => {
        engineRef.current?.teleportPlayerTo(x, z, yaw);
      },
      interact: () => engineRef.current?.triggerInteract(),
      setActionHeld: (held: boolean) => engineRef.current?.setActionHeld(held),
      pickupItem: (id: string) => handleInteractTrash(id),
      throwGeneralBin: () => engineRef.current?.throwAllToGeneralBin(),
      completeWipe: (id: string) => handleCompleteWipe(id),
      completeTidy: (id: string) => handleInteractTidy(id),
      pickupReturn: (id: string) => handlePickupReturnItem(id),
      deliverReturn: (id: string, targetId: string) =>
        handleDeliverReturnItem(id, targetId),
      startChapter: (cid: ChapterId) => {
        prologueCompletedRef.current = true;
        enterChapterCard(cid);
      },
      getAudioState: () => soundEngine.getDebugState(),
      getState: () => ({
        phase: phaseRef.current,
        responsibilityScore: responsibilityRef.current,
        cleanliness: cleanlinessRef.current,
        spots: allSpotsRef.current,
        streakBonuses: streakRef.current.size,
        choices: choicesRef.current,
      }),
    };

    (window as unknown as Record<string, unknown>).__storyTest = api;
    return () => {
      delete (window as unknown as Record<string, unknown>).__storyTest;
    };
  }, [
    handleInteractTrash,
    handleCompleteWipe,
    handleInteractTidy,
    handlePickupReturnItem,
    handleDeliverReturnItem,
    enterChapterCard,
  ]);

  const activeDialogueLine =
    phase === 'story' ? dialogueQueue[dialogueIdx] ?? null : null;

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;

    const shouldTeleport = pendingTeleportRef.current;
    pendingTeleportRef.current = false;

    engine.setGameState({
      phase,
      chapterId,
      transitTarget,
      missionIndex,
      timeOfDay,
      cleanliness: cleanlinessScore,
      trashItems,
      wipeTasks,
      tidyTasks,
      returnItems,
      storyCameraPreset: activeDialogueLine?.cameraPreset,
      teleportToChapterSpawn: shouldTeleport,
    });
  }, [
    phase,
    chapterId,
    transitTarget,
    missionIndex,
    timeOfDay,
    cleanlinessScore,
    trashItems,
    wipeTasks,
    tidyTasks,
    returnItems,
    activeDialogueLine?.cameraPreset,
  ]);

  useEffect(() => {
    if (phase === 'story' && activeDialogueLine?.worldCue) {
      engineRef.current?.triggerWorldCue(activeDialogueLine.worldCue);
    }
  }, [phase, dialogueIdx, storySceneId, activeDialogueLine?.worldCue]);

  useEffect(() => {
    soundEngine.setMusicMood(timeOfDay, true);
  }, [timeOfDay, phase]);

  useEffect(() => {
    const bodyState =
      phase === 'title'
        ? 'title'
        : phase === 'ended'
          ? 'ended'
          : phase === 'paused'
            ? 'paused'
            : 'playing';
    document.body.dataset.state = bodyState;
  }, [phase]);

  // Detect Spot completion -> Stamp BERES + Beres Sekaligus bonus!
  useEffect(() => {
    if (phase !== 'playing') return;
    for (const sp of allSpotProgress) {
      if (sp.completed && !completedSpotIdsRef.current.has(sp.spotId)) {
        completedSpotIdsRef.current.add(sp.spotId);
        const earnedBonus = !interruptedRef.current.has(sp.spotId);
        if (earnedBonus) {
          setStreakBonusSpotIds((prev) => {
            const next = new Set(prev);
            next.add(sp.spotId);
            return next;
          });
          setActionPointsEarned((prev) => prev + POINTS_SPOT_STREAK_BONUS);
        }
        soundEngine.playStampThud();
        setPinnedCompletedSpotId(sp.spotId);
        if (pinnedSpotTimerRef.current) {
          window.clearTimeout(pinnedSpotTimerRef.current);
        }
        pinnedSpotTimerRef.current = window.setTimeout(() => {
          setPinnedCompletedSpotId(null);
        }, 2800);
        showToast(
          earnedBonus
            ? `${sp.spotName} BERES ✓ — Beres Sekaligus (+${POINTS_SPOT_STREAK_BONUS})`
            : `${sp.spotName} BERES ✓`,
          'success',
          3200,
        );
      }
    }
  }, [phase, allSpotProgress, showToast]);

  // Prologue walk goal -> Chapter 1 Kantin
  useEffect(() => {
    if (
      phase === 'playing' &&
      chapterId === 'prologue' &&
      hud.reachedPrologueGoal &&
      !prologueCompletedRef.current
    ) {
      prologueCompletedRef.current = true;
      enterChapterCard('chapter1');
    }
  }, [phase, chapterId, hud.reachedPrologueGoal, enterChapterCard]);

  // Transit arrival goal -> Chapter 2 (Nadia at Pendopo) or Chapter 3 (Gedung D Classroom)
  useEffect(() => {
    if (
      phase === 'playing' &&
      transitTarget !== null &&
      hud.reachedTransitGoal &&
      !transitCompletedRef.current.has(transitTarget)
    ) {
      transitCompletedRef.current.add(transitTarget);
      enterChapterCard(transitTarget, false);
    }
  }, [phase, transitTarget, hud.reachedTransitGoal, enterChapterCard]);

  // Chapter 1, 2, 3 gameplay milestone watchers (completes when ALL Spots in chapter are BERES)
  useEffect(() => {
    if (phase !== 'playing' || transitTarget !== null) return;

    const doneInChapter = chapterSpotsProgress.reduce(
      (sum, s) => sum + s.doneActions,
      0,
    );
    const totalInChapter = chapterSpotsProgress.reduce(
      (sum, s) => sum + s.totalActions,
      0,
    );
    const remaining = totalInChapter - doneInChapter;

    if (chapterId === 'chapter1' && !ch1PayoffStartedRef.current) {
      if (remaining === 0 && totalInChapter > 0) {
        ch1PayoffStartedRef.current = true;
        if (payoffTimerRef.current) window.clearTimeout(payoffTimerRef.current);
        payoffTimerRef.current = window.setTimeout(() => {
          payoffTimerRef.current = null;
          const ch1Choice = choicesRef.current.find((c) => c.chapterIndex === 0);
          startStoryScene(
            'ch1_payoff',
            getChapter1PayoffLines(ch1Choice?.choiceId ?? 'A'),
          );
        }, 1100);
      }
      return;
    }

    if (chapterId === 'chapter2') {
      if (doneInChapter >= 5 && remaining > 0 && !pakDarmanMetRef.current) {
        pakDarmanMetRef.current = true;
        const ch1Choice = choicesRef.current.find((c) => c.chapterIndex === 0);
        startStoryScene('ch2_darman', getChapter2PakDarmanLines(ch1Choice));
        return;
      }

      if (remaining === 0 && totalInChapter > 0 && !ch2PayoffStartedRef.current) {
        ch2PayoffStartedRef.current = true;
        if (payoffTimerRef.current) window.clearTimeout(payoffTimerRef.current);
        payoffTimerRef.current = window.setTimeout(() => {
          payoffTimerRef.current = null;
          startStoryScene('ch2_payoff', getChapter2PayoffLines());
        }, 1100);
      }
      return;
    }

    if (chapterId === 'chapter3' && !ch3PayoffStartedRef.current) {
      if (remaining === 0 && totalInChapter > 0) {
        ch3PayoffStartedRef.current = true;
        if (payoffTimerRef.current) window.clearTimeout(payoffTimerRef.current);
        payoffTimerRef.current = window.setTimeout(() => {
          payoffTimerRef.current = null;
          const ch3Choice = choicesRef.current.find((c) => c.chapterIndex === 2);
          startStoryScene(
            'ch3_payoff',
            getChapter3PayoffLines(ch3Choice?.choiceId ?? 'A'),
          );
        }, 1100);
      }
    }
  }, [phase, chapterId, transitTarget, chapterSpotsProgress, startStoryScene]);

  // Mission 2 soft class timer (no game-over)
  useEffect(() => {
    if (phase !== 'playing' || chapterId !== 'chapter2') return;
    if (mission2Timer === null) return;

    const timerId = window.setInterval(() => {
      setMission2Timer((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          if (!timerOverNotifiedRef.current) {
            timerOverNotifiedRef.current = true;
            showToast(
              'Bel kelas Bu Ratna bunyi — nggak apa-apa, selesaikan dulu beresin taman pendoponya.',
              'info',
              4200,
            );
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [phase, chapterId, mission2Timer, showToast]);

  // Kirim hasil sekali ke backend saat cerita selesai (phase === 'ended').
  useEffect(() => {
    if (phase !== 'ended' || completionSentRef.current) return;
    completionSentRef.current = true;
    const stats: CompletionStats = {
      action_points: actionPointsEarned,
      disposed_trash: trashItems.filter((t) => t.status === 'disposed').length,
      completed_wipes: wipeTasks.filter((w) => w.done).length,
      completed_tidies: tidyTasks.filter((t) => t.done).length,
      completed_returns: returnItems.filter((r) => r.status === 'returned')
        .length,
      completed_spots: completedSpotsTotal,
    };
    void gameSync.onGameFinished(stats);
    // State is final at 'ended'; the ref guard prevents a second submission.
  }, [phase]);

  const resetProgressState = useCallback(() => {
    if (payoffTimerRef.current) {
      window.clearTimeout(payoffTimerRef.current);
      payoffTimerRef.current = null;
    }
    if (pinnedSpotTimerRef.current) {
      window.clearTimeout(pinnedSpotTimerRef.current);
      pinnedSpotTimerRef.current = null;
    }
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    if (scoreFlashTimerRef.current) {
      window.clearTimeout(scoreFlashTimerRef.current);
      scoreFlashTimerRef.current = null;
    }

    engineRef.current?.resetWorldEffects();
    setTrashItems(createInitialTrashState());
    setWipeTasks(createInitialWipeState());
    setTidyTasks(createInitialTidyState());
    setReturnItems(createInitialReturnState());
    setActionPointsEarned(0);
    setCleanlinessPenalty(0);
    setChoices([]);
    setInterruptedSpotIds(new Set());
    setStreakBonusSpotIds(new Set());
    setPinnedCompletedSpotId(null);
    setTransitTarget(null);
    setPostSurvey(null);
    setReflections(INITIAL_REFLECTIONS);
    setMission2Timer(null);
    setToast(null);
    setScoreFlash(null);
    setHud(INITIAL_HUD);

    completedSpotIdsRef.current = new Set();
    transitCompletedRef.current = new Set();
    completionSentRef.current = false;
    prologueCompletedRef.current = false;
    pakDarmanMetRef.current = false;
    ch1PayoffStartedRef.current = false;
    ch2PayoffStartedRef.current = false;
    ch3PayoffStartedRef.current = false;
    timerOverNotifiedRef.current = false;
  }, []);

  const resetAndStartStory = useCallback(() => {
    soundEngine.unlock();
    resetProgressState();
    gameSync.onGameStart(preSurvey);
    enterChapterCard('prologue');
  }, [resetProgressState, enterChapterCard, preSurvey]);

  const handleReturnTitle = useCallback(() => {
    resetProgressState();
    gameSync.onReturnToTitle();
    setPreSurvey(null);
    setChapterId('prologue');
    setTimeOfDay('morning');
    setPhase('title');
    engineRef.current?.teleportPlayerTo(
      CHAPTER_SPAWNS.prologue.x,
      CHAPTER_SPAWNS.prologue.z,
      CHAPTER_SPAWNS.prologue.yaw,
    );
  }, [resetProgressState]);

  const handleChapterCardContinue = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playPageTurn();
    if (chapterId === 'prologue') {
      startStoryScene('prologue_intro', getPrologueLines());
    } else if (chapterId === 'chapter1') {
      startStoryScene('ch1_intro', getChapter1IntroLines());
    } else if (chapterId === 'chapter2') {
      const ch1Choice = choicesRef.current.find((c) => c.chapterIndex === 0);
      setMission2Timer(MISSION_2_DURATION_SEC);
      timerOverNotifiedRef.current = false;
      startStoryScene('ch2_intro', getChapter2IntroLines(ch1Choice));
    } else if (chapterId === 'chapter3') {
      startStoryScene('ch3_intro', getChapter3IntroLines());
    } else if (chapterId === 'epilogue') {
      startStoryScene(
        'epilogue',
        getEpilogueLines({
          cleanliness: cleanlinessRef.current,
          choices: choicesRef.current,
        }),
      );
    }
  }, [chapterId, startStoryScene]);

  const handleSelectDialogueChoice = useCallback(
    (opt: DialogueChoiceOption) => {
      const cIdx =
        storySceneId === 'ch1_intro'
          ? 0
          : storySceneId === 'ch2_intro'
            ? 1
            : 2;

      const metaByChapter = [
        { title: 'Bab 1: Kantin Ten', zone: 'Meja Nomor 4' },
        { title: 'Bab 2: Pendopo', zone: 'Bangku Dekat Pendopo' },
        { title: 'Bab 3: Ruang Kelas Gedung D', zone: 'Ruang Kelas Gedung D Sore' },
      ][cIdx];

      const record: ChapterChoiceRecord = {
        chapterIndex: cIdx,
        chapterTitle: metaByChapter.title,
        zoneLabel: metaByChapter.zone,
        choiceId: opt.id,
        choiceText: opt.text,
        quality: opt.quality,
        scoreDelta: opt.scoreDelta,
        reflectionNote: opt.reflectionNote,
        ethicsNote: CHAPTER_ETHICS_NOTES[cIdx].note,
      };

      setChoices((prev) => [
        ...prev.filter((c) => c.chapterIndex !== cIdx),
        record,
      ]);
      gameSync.onChoiceSelected(cIdx, opt.id, opt.scoreDelta);

      if (opt.cleanlinessPenalty) {
        setCleanlinessPenalty((prev) => prev + opt.cleanlinessPenalty!);
      }

      triggerScoreFlash(opt.scoreDelta, metaByChapter.title);
      if (opt.scoreDelta >= 0) {
        soundEngine.playCorrectBin();
      } else {
        soundEngine.playWrongBin();
      }

      engineRef.current?.applyDecisionWorldEffect(opt.worldEffect);

      // For Choice 3C, physically move the real pickable m3_8 item to neighboring desk cd3
      if (storySceneId === 'ch3_intro' && opt.worldEffect === 'move_trash_other_desk') {
        const cd3 = CLASSROOM_DESKS.find((d) => d.id === 'cd3');
        setTrashItems((prev) =>
          prev.map((t) =>
            t.id === 'm3_8'
              ? {
                  ...t,
                  x: (cd3?.x ?? 9.4) + 0.25,
                  y: 0.92,
                  z: (cd3?.z ?? -9.4) + 0.35,
                }
              : t,
          ),
        );
      }

      const extraLines: DialogueLine[] = [
        ...opt.followupLines,
        ...(storySceneId === 'ch1_intro' ? getChapter1BuTiniSpotTip() : []),
      ];

      setDialogueQueue(extraLines);
      setDialogueIdx(0);
    },
    [storySceneId, triggerScoreFlash],
  );

  const handleAdvanceDialogue = useCallback(() => {
    soundEngine.unlock();
    if (dialogueIdx + 1 < dialogueQueue.length) {
      setDialogueIdx((prev) => prev + 1);
      return;
    }

    if (
      storySceneId === 'prologue_intro' ||
      storySceneId === 'ch1_intro' ||
      storySceneId === 'ch2_intro' ||
      storySceneId === 'ch2_darman' ||
      storySceneId === 'ch3_intro'
    ) {
      setPhase('playing');
      return;
    }

    if (storySceneId === 'ch1_payoff') {
      setFeedbackChapterIdx(0);
      setPhase('notebook_feedback');
      soundEngine.playPageTurn();
      return;
    }

    if (storySceneId === 'ch2_payoff') {
      setFeedbackChapterIdx(1);
      setPhase('notebook_feedback');
      soundEngine.playPageTurn();
      return;
    }

    if (storySceneId === 'ch3_payoff') {
      setFeedbackChapterIdx(2);
      setPhase('notebook_feedback');
      soundEngine.playPageTurn();
      return;
    }

    if (storySceneId === 'epilogue') {
      soundEngine.playPageTurn();
      setPhase('title_reveal');
    }
  }, [dialogueIdx, dialogueQueue.length, storySceneId]);

  const handleNotebookContinue = useCallback(() => {
    if (feedbackChapterIdx === 0) {
      soundEngine.playPageTurn();
      setPinnedCompletedSpotId(null);
      setHud((prev) => ({ ...prev, reachedTransitGoal: false, nearbyPrompt: null }));
      setTransitTarget('chapter2');
      setTimeOfDay('noon');
      setPhase('playing');
      showToast(
        'Bab 1 tuntas! Ikuti panah menuju Pendopo untuk menemui Nadia.',
        'info',
        4200,
      );
    } else if (feedbackChapterIdx === 1) {
      soundEngine.playPageTurn();
      setPinnedCompletedSpotId(null);
      setHud((prev) => ({ ...prev, reachedTransitGoal: false, nearbyPrompt: null }));
      setTransitTarget('chapter3');
      setTimeOfDay('afternoon');
      setPhase('playing');
      showToast(
        'Bab 2 tuntas! Ikuti panah menuju Ruang Kelas Gedung D.',
        'info',
        4200,
      );
    } else {
      enterChapterCard('epilogue', true);
    }
  }, [feedbackChapterIdx, enterChapterCard, showToast]);

  const handleThrowGeneralBin = useCallback(() => {
    engineRef.current?.throwAllToGeneralBin();
  }, []);

  const handleJoystickMove = useCallback((x: number, y: number) => {
    engineRef.current?.setJoystickInput(x, y);
  }, []);

  const handleMobileActionHoldChange = useCallback((held: boolean) => {
    engineRef.current?.setActionHeld(held);
  }, []);

  const currentFeedbackChoice = useMemo(
    () => choices.find((c) => c.chapterIndex === feedbackChapterIdx),
    [choices, feedbackChapterIdx],
  );

  const handleCloseDevMap = useCallback(() => {
    clearDevMapHashIfPresent();
    setDevMapMode(null);
  }, []);

  const handleDevTeleportTo = useCallback(
    (x: number, z: number) => {
      engineRef.current?.teleportPlayerTo(x, z, hud.playerYaw);
      clearDevMapHashIfPresent();
      setDevMapMode(null);
      if (phaseRef.current === 'title') {
        setPhase('playing');
      }
      showToast(`Teleport pemain ke (${x.toFixed(1)}, ${z.toFixed(1)})`, 'info', 2800);
    },
    [hud.playerYaw, showToast],
  );

  const getDevCameraTelemetry = useCallback(() => {
    return engineRef.current?.getDevCameraTelemetry() ?? null;
  }, []);

  const isDevOpen = devMapMode !== null;

  const saveState: GameSaveState = backendEnabled
    ? saveSync.status === 'completed'
      ? 'saved'
      : saveSync.status === 'guest' || !authUser
        ? 'guest'
        : saveSync.status === 'error'
          ? 'error'
          : 'saving'
    : 'disabled';

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#E5DEC9] text-[#1E2420]">
      <div
        ref={containerRef}
        className="w-full h-full"
        aria-label="Dunia Kampus 3D Tinggalkan yang Baik"
      />

      {!isDevOpen && phase === 'title' && (
        <StartScreen
          preSurvey={preSurvey}
          onChangePreSurvey={setPreSurvey}
          onStart={resetAndStartStory}
          backendEnabled={backendEnabled}
          accountLabel={
            authUser ? profile?.display_name ?? 'Profil' : 'Masuk'
          }
          isSignedIn={Boolean(authUser)}
          onOpenAccount={(v) => {
            setPublicProfileId(null);
            setAccountView(v);
          }}
        />
      )}

      {!isDevOpen && phase === 'chapter_card' && (
        <ChapterCard
          spec={CHAPTER_CARDS[chapterId]}
          onContinue={handleChapterCardContinue}
        />
      )}

      {!isDevOpen && phase !== 'paused' && phase !== 'ended' && (
        <TopRightUtilityBar
          musicVolume={musicVolume}
          sfxVolume={sfxVolume}
          muted={muted}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeSfxVolume={handleChangeSfxVolume}
          onToggleMute={handleToggleMute}
          onPreviewSfx={handlePreviewSfx}
          graphicsQuality={graphicsQuality}
          onChangeGraphicsQuality={handleChangeGraphicsQuality}
          showPauseButton={phase === 'playing'}
          onTogglePause={handleTogglePause}
        />
      )}

      {!isDevOpen && (phase === 'playing' || phase === 'story') && (
        <HudOverlay
          phase={phase}
          chapterId={chapterId}
          transitTarget={transitTarget}
          missionIndex={missionIndex}
          responsibilityScore={responsibilityScore}
          cleanlinessScore={cleanlinessScore}
          completedSpotsInChapter={completedSpotsInChapter}
          totalSpotsInChapter={chapterSpotsProgress.length}
          remainingActionsInChapter={remainingActionsInChapter}
          carriedItems={carriedItems}
          carriedReturnItem={carriedReturnItem}
          visibleSpot={visibleSpot}
          timerSeconds={
            chapterId === 'chapter2' && transitTarget === null
              ? mission2Timer
              : null
          }
          hud={hud}
          toast={toast}
          scoreFlash={scoreFlash}
          onThrowGeneralBin={handleThrowGeneralBin}
        />
      )}

      {!isDevOpen && phase === 'story' && activeDialogueLine && (
        <DialogueBox
          line={activeDialogueLine}
          lineIndex={dialogueIdx}
          totalLines={dialogueQueue.length}
          onAdvance={handleAdvanceDialogue}
          onSelectChoice={handleSelectDialogueChoice}
        />
      )}

      <MobileControls
        visible={!isDevOpen && phase === 'playing'}
        canInteract={hud.canInteract}
        interactVerb={hud.interactVerb}
        interactIsHold={hud.interactIsHold}
        hideActionButton={chapterId === 'prologue' || transitTarget !== null}
        onJoystickMove={handleJoystickMove}
        onActionHoldChange={handleMobileActionHoldChange}
      />

      {!isDevOpen && phase === 'notebook_feedback' && (
        <NotebookFeedback
          chapterIndex={feedbackChapterIdx}
          choiceRecord={currentFeedbackChoice}
          responsibilityScore={responsibilityScore}
          cleanlinessScore={cleanlinessScore}
          onContinue={handleNotebookContinue}
        />
      )}

      {!isDevOpen && phase === 'paused' && (
        <PauseModal
          musicVolume={musicVolume}
          sfxVolume={sfxVolume}
          muted={muted}
          onChangeMusicVolume={handleChangeMusicVolume}
          onChangeSfxVolume={handleChangeSfxVolume}
          onToggleMute={handleToggleMute}
          onPreviewSfx={handlePreviewSfx}
          graphicsQuality={graphicsQuality}
          onChangeGraphicsQuality={handleChangeGraphicsQuality}
          onResume={handleTogglePause}
          onRestart={resetAndStartStory}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {!isDevOpen && phase === 'title_reveal' && (
        <TitleRevealCard onShowResults={() => setPhase('ended')} />
      )}

      {!isDevOpen && phase === 'ended' && (
        <EndScreen
          responsibilityScore={responsibilityScore}
          cleanlinessScore={cleanlinessScore}
          completedSpots={completedSpotsTotal}
          totalSpots={CAMPUS_SPOTS.length}
          streakBonuses={streakBonusSpotIds.size}
          choices={choices}
          preSurvey={preSurvey}
          postSurvey={postSurvey}
          reflections={reflections}
          onChangePostSurvey={(a) => {
            setPostSurvey(a);
            gameSync.onSurveyChanged('post', a);
          }}
          onChangeReflections={(r) => {
            setReflections(r);
            gameSync.onReflectionsChanged(r);
          }}
          onPlayAgain={handleReturnTitle}
          saveState={saveState}
          pendingGuestSave={saveSync.pendingGuestSave}
          onOpenAccount={(v) => {
            setPublicProfileId(null);
            setAccountView(v);
          }}
        />
      )}

      {backendEnabled && accountView !== null && (
        <AccountOverlay
          view={accountView}
          publicUserId={publicProfileId}
          onClose={() => {
            setAccountView(null);
            setPublicProfileId(null);
          }}
          onOpenPublicProfile={(id) => setPublicProfileId(id)}
        />
      )}

      {devMapMode !== null && (
        <DevMapView
          mode={devMapMode}
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          playerYaw={hud.playerYaw}
          onChangeMode={setDevMapMode}
          onClose={handleCloseDevMap}
          onTeleportTo={handleDevTeleportTo}
          getCameraTelemetry={getDevCameraTelemetry}
        />
      )}
    </div>
  );
}
