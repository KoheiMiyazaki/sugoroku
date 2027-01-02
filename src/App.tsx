import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Backpack,
  Dices,
  Flag,
  Home,
  Mic,
  MicOff,
  RotateCcw,
  Settings,
  Trophy,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { CharacterAvatar } from './components/CharacterAvatar';
import { Dice3D } from './components/Dice3D';
import { DiceRollOverlay } from './components/DiceRollOverlay';
import { EventModal } from './components/EventModal';
import { GameBoard } from './components/GameBoard';
import {
  GameEffectsOverlay,
  type ActiveGameEffect,
} from './components/GameEffectsOverlay';
import { ItemModal } from './components/ItemModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ResultScreen } from './components/ResultScreen';
import { SetupScreen } from './components/SetupScreen';
import {
  TargetPlayerModal,
  type TargetItemMode,
} from './components/TargetPlayerModal';
import { TurnCutIn } from './components/TurnCutIn';
import {
  BALL_VARIANTS,
  CHARACTER_DATA,
  DEFAULT_ITEM_RATIOS,
  DEFAULT_JAPAN_REQUIRED_PREFECTURES,
  DEFAULT_MAX_WARP_TUNNELS,
  DEFAULT_SQUARE_RATIOS,
  GAME_CONFIG,
  PLAYER_COLORS,
  QUIZ_LIST,
  generateBoard,
  getCharacterById,
  getColorById,
  getItemById,
  pickRandomItemId,
} from './data/gameData';
import {
  JAPAN_PREFECTURE_MAP,
  circularDistance,
  circularForwardDistance,
  generateJapanTourBoard,
  pickJapanQuiz,
} from './data/japanTourData';
import { withInlineKana } from './utils/furigana';
import { RubyText } from './components/RubyText';
import type {
  ActiveBomb,
  ActiveEventModal,
  AppScreen,
  BallAnimState,
  BallHitRecord,
  BoardSquare,
  BombExplosionAffected,
  BombExplosionAnimState,
  GameSettings,
  ItemId,
  PlayerConfig,
  PlayerState,
  Puddle,
  PuddleSelectionState,
  QuizDifficulty,
  Roadblock,
  RoadblockSelectionState,
  RocketAnimState,
  SavedGameState,
  TurnPhase,
  WarpSelectionState,
  WarpTunnel,
  WinRecord,
} from './types/game';
import { commentary } from './utils/commentary';
import { soundFX } from './utils/sound';
import {
  clearActiveGame,
  clearWinRecords,
  loadActiveGame,
  loadPlayers,
  loadSettings,
  loadWinRecords,
  recordGameResults,
  saveActiveGame,
  savePlayers,
  saveSettings,
} from './utils/storage';

const DEFAULT_CHARACTER_ORDER = [
  'animal-dog',
  'dino-trex',
  'girl-sakura',
  'boy-genki',
  'animal-rabbit',
  'dino-brachio',
  'girl-ribbon',
  'boy-ninja',
  'animal-panda',
  'dino-tricera',
];

function createDefaultPlayer(index: number): PlayerConfig {
  const color = PLAYER_COLORS[index % PLAYER_COLORS.length];
  const charId =
    DEFAULT_CHARACTER_ORDER[index % DEFAULT_CHARACTER_ORDER.length] ??
    CHARACTER_DATA[index % CHARACTER_DATA.length].id;
  return {
    id: `player-${index + 1}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: `P${index + 1}`,
    characterId: charId,
    colorId: color.id,
  };
}

function buildInitialPlayers(): PlayerConfig[] {
  const saved = loadPlayers();
  if (saved && saved.length >= GAME_CONFIG.minPlayers) {
    return saved.slice(0, GAME_CONFIG.maxPlayers);
  }
  return Array.from({ length: GAME_CONFIG.defaultPlayerCount }, (_, i) =>
    createDefaultPlayer(i)
  );
}

function findNextPlayableIndex(
  players: PlayerState[],
  fromIndex: number
): { nextIndex: number; wrapped: boolean } {
  const total = players.length;
  for (let step = 1; step <= total; step++) {
    const candidate = (fromIndex + step) % total;
    if (players[candidate].finishedRank === null) {
      return { nextIndex: candidate, wrapped: fromIndex + step >= total };
    }
  }
  return { nextIndex: fromIndex, wrapped: false };
}

function rollCharmCharges(): number {
  return 1 + Math.floor(Math.random() * 3); // 1〜3回（プレイヤーには見せない）
}

function getSyncedCharmCharges(
  player: Pick<PlayerState, 'items' | 'charmCharges'>
): number[] {
  const charmCount = player.items.filter((it) => it === 'charm').length;
  const raw = Array.isArray(player.charmCharges)
    ? player.charmCharges
        .filter((n) => typeof n === 'number' && Number.isFinite(n) && n >= 1)
        .map((n) => Math.max(1, Math.min(3, Math.round(n))))
    : [];
  if (raw.length === charmCount) return raw;
  if (raw.length > charmCount) return raw.slice(0, charmCount);
  return [
    ...raw,
    ...Array.from({ length: charmCount - raw.length }, () => rollCharmCharges()),
  ];
}

function getTotalCharmCharges(
  player: Pick<PlayerState, 'items' | 'charmCharges'>
): number {
  return getSyncedCharmCharges(player).reduce((sum, n) => sum + n, 0);
}

function consumeOneCharmCharge(
  player: PlayerState
): { player: PlayerState; broke: boolean } {
  const charges = getSyncedCharmCharges(player);
  if (charges.length === 0) {
    return { player, broke: false };
  }
  const [first, ...rest] = charges;
  if (first > 1) {
    return {
      player: {
        ...player,
        charmCharges: [first - 1, ...rest],
      },
      broke: false,
    };
  }
  const charmIdx = player.items.indexOf('charm');
  const nextItems =
    charmIdx === -1
      ? player.items
      : [
          ...player.items.slice(0, charmIdx),
          ...player.items.slice(charmIdx + 1),
        ];
  return {
    player: {
      ...player,
      items: nextItems,
      charmCharges: rest,
    },
    broke: true,
  };
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('SETUP');
  const [playerConfigs, setPlayerConfigs] = useState<PlayerConfig[]>(() =>
    buildInitialPlayers()
  );
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [savedGame, setSavedGame] = useState<SavedGameState | null>(() =>
    loadActiveGame()
  );
  const [winRecords, setWinRecords] = useState<WinRecord[]>(() =>
    loadWinRecords()
  );

  // Active gameplay state
  const [board, setBoard] = useState<BoardSquare[]>([]);
  const [japanStartIndex, setJapanStartIndex] = useState<number>(0);
  const [japanGoalIndex, setJapanGoalIndex] = useState<number>(0);
  const [players, setPlayers] = useState<PlayerState[]>([]);
  const [warpTunnels, setWarpTunnels] = useState<WarpTunnel[]>([]);
  const [roadblocks, setRoadblocks] = useState<Roadblock[]>([]);
  const [puddles, setPuddles] = useState<Puddle[]>([]);
  const [activeDiceMultiplier, setActiveDiceMultiplier] = useState<number>(1);
  const [activeGambleDice, setActiveGambleDice] = useState<boolean>(false);
  const [activeStarBonus, setActiveStarBonus] = useState<boolean>(false);
  const [starMovePlayerId, setStarMovePlayerId] = useState<string | null>(null);
  const [knockedPlayerIds, setKnockedPlayerIds] = useState<string[]>([]);
  const [itemUsedThisTurn, setItemUsedThisTurn] = useState<boolean>(false);
  const [showItemModal, setShowItemModal] = useState(false);
  const [warpSelection, setWarpSelection] = useState<WarpSelectionState | null>(
    null
  );
  const [roadblockSelection, setRoadblockSelection] =
    useState<RoadblockSelectionState | null>(null);
  const [puddleSelection, setPuddleSelection] =
    useState<PuddleSelectionState | null>(null);
  const [targetItemMode, setTargetItemMode] = useState<TargetItemMode | null>(
    null
  );
  const [rocketAnim, setRocketAnim] = useState<RocketAnimState | null>(null);
  const rocketAnimTimerRef = useRef<number | null>(null);
  const [bombExplosionAnim, setBombExplosionAnim] =
    useState<BombExplosionAnimState | null>(null);
  const bombAnimTimerRef = useRef<number | null>(null);
  const [ballAnim, setBallAnim] = useState<BallAnimState | null>(null);
  const ballPlayersRef = useRef<PlayerState[]>([]);
  const ballProcessedIdsRef = useRef<Set<string>>(new Set());
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [roundNumber, setRoundNumber] = useState(1);
  const [finishCount, setFinishCount] = useState(0);
  const [diceValue, setDiceValue] = useState<number>(1);
  const [rollId, setRollId] = useState<number>(0);
  const [rollOverlayVisible, setRollOverlayVisible] = useState(false);
  const [rollOverlayLanded, setRollOverlayLanded] = useState(false);
  const [rollOverlayReverse, setRollOverlayReverse] = useState(false);
  const [rollOverlayStar, setRollOverlayStar] = useState(false);
  const [rollOverlayMaster, setRollOverlayMaster] = useState(false);
  const [rollOverlayQuizBonus, setRollOverlayQuizBonus] = useState(0);
  const [isIntroOverview, setIsIntroOverview] = useState(false);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('IDLE');
  const [cutInState, setCutInState] = useState<{
    player: PlayerState;
    id: number;
    isBonus: boolean;
    rank?: number;
    remainingSteps?: number;
  } | null>(null);
  const cutInTimerRef = useRef<number | null>(null);
  const [activeEffect, setActiveEffect] = useState<ActiveGameEffect | null>(null);
  const effectTimerRef = useRef<number | null>(null);
  const [shakeId, setShakeId] = useState(0);
  const [activeEvent, setActiveEvent] = useState<ActiveEventModal | null>(null);
  const [goalModalPlayer, setGoalModalPlayer] = useState<PlayerState | null>(null);
  const [highlightedPlayerId, setHighlightedPlayerId] = useState<string | null>(
    null
  );
  const [selectedSquareInfo, setSelectedSquareInfo] =
    useState<BoardSquare | null>(null);
  const [showPlayersSheet, setShowPlayersSheet] = useState(false);
  const [showQuitConfirm, setShowQuitConfirm] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  const timersRef = useRef<number[]>([]);
  const resultsRecordedRef = useRef(false);
  const prevLeaderIdRef = useRef<string | null>(null);
  const turnTokenRef = useRef(0);

  const clearAllTimers = useCallback(() => {
    turnTokenRef.current += 1;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (cutInTimerRef.current !== null) {
      window.clearTimeout(cutInTimerRef.current);
      cutInTimerRef.current = null;
    }
    if (effectTimerRef.current !== null) {
      window.clearTimeout(effectTimerRef.current);
      effectTimerRef.current = null;
    }
    if (rocketAnimTimerRef.current !== null) {
      window.clearTimeout(rocketAnimTimerRef.current);
      rocketAnimTimerRef.current = null;
    }
    if (bombAnimTimerRef.current !== null) {
      window.clearTimeout(bombAnimTimerRef.current);
      bombAnimTimerRef.current = null;
    }
  }, []);

  const triggerShake = useCallback(() => {
    setShakeId((n) => n + 1);
  }, []);

  const triggerRocketAnim = useCallback(
    (
      mode: 'launch' | 'land',
      squareIndex: number,
      playerId: string,
      durationMs = 1520
    ) => {
      if (rocketAnimTimerRef.current !== null) {
        window.clearTimeout(rocketAnimTimerRef.current);
      }
      setRocketAnim({
        id: Date.now() + Math.random(),
        mode,
        squareIndex,
        playerId,
      });
      rocketAnimTimerRef.current = window.setTimeout(() => {
        setRocketAnim(null);
        rocketAnimTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  const triggerEffect = useCallback(
    (fx: Omit<ActiveGameEffect, 'id'>, durationMs = 1650) => {
      if (effectTimerRef.current !== null) {
        window.clearTimeout(effectTimerRef.current);
      }
      setActiveEffect({ ...fx, id: Date.now() + Math.random() });
      effectTimerRef.current = window.setTimeout(() => {
        setActiveEffect(null);
        effectTimerRef.current = null;
      }, durationMs);
    },
    []
  );

  const showTurnCutIn = useCallback(
    (
      player: PlayerState,
      isBonus = false,
      speakVoice = true,
      rank?: number,
      remainingSteps?: number
    ) => {
      if (cutInTimerRef.current !== null) {
        window.clearTimeout(cutInTimerRef.current);
      }
      soundFX.turnStart(settings.soundEnabled);
      if (speakVoice && !isBonus) {
        commentary.say(settings.commentaryEnabled, 'turnStart', {
          name: player.name,
        });
      }
      setCutInState({
        player,
        id: Date.now() + Math.random(),
        isBonus,
        rank,
        remainingSteps,
      });
      cutInTimerRef.current = window.setTimeout(() => {
        setCutInState(null);
        cutInTimerRef.current = null;
      }, 1150);
    },
    [settings.soundEnabled, settings.commentaryEnabled]
  );

  const dismissCutIn = useCallback(() => {
    if (cutInTimerRef.current !== null) {
      window.clearTimeout(cutInTimerRef.current);
      cutInTimerRef.current = null;
    }
    setCutInState(null);
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  // Online / Offline listener
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Persist players & settings
  useEffect(() => {
    savePlayers(playerConfigs);
  }, [playerConfigs]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Persist active game whenever stable state updates
  useEffect(() => {
    if (screen !== 'PLAYING' || board.length === 0 || players.length === 0) return;
    const state: SavedGameState = {
      screen: 'PLAYING',
      players,
      board,
      warpTunnels,
      roadblocks,
      puddles,
      currentPlayerIndex,
      roundNumber,
      finishCount,
      settings,
      lastDiceValue: diceValue,
      japanStartIndex,
      japanGoalIndex,
      updatedAt: Date.now(),
    };
    saveActiveGame(state);
  }, [
    screen,
    players,
    board,
    warpTunnels,
    roadblocks,
    puddles,
    currentPlayerIndex,
    roundNumber,
    finishCount,
    settings,
    diceValue,
    japanStartIndex,
    japanGoalIndex,
  ]);

  const currentPlayer = players[currentPlayerIndex] ?? null;
  const isJapanTour = useMemo(
    () => board.some((sq) => sq.type === 'prefecture'),
    [board]
  );
  const japanRequiredPrefectures =
    settings.japanRequiredPrefectures ?? DEFAULT_JAPAN_REQUIRED_PREFECTURES;
  const goalIndex = isJapanTour
    ? japanGoalIndex
    : Math.max(0, board.length - 1);

  const sortedForRanking = useMemo(() => {
    return [...players].sort((a, b) => {
      if (a.finishedRank !== null && b.finishedRank !== null) {
        return a.finishedRank - b.finishedRank;
      }
      if (a.finishedRank !== null) return -1;
      if (b.finishedRank !== null) return 1;
      if (isJapanTour) {
        const diff =
          (b.clearedPrefectures?.length ?? 0) -
          (a.clearedPrefectures?.length ?? 0);
        if (diff !== 0) return diff;
        const da = circularForwardDistance(a.position, goalIndex, board.length);
        const db = circularForwardDistance(b.position, goalIndex, board.length);
        return da - db;
      }
      return b.position - a.position;
    });
  }, [players, isJapanTour, goalIndex, board.length]);

  // Setup handlers
  const handleChangePlayerCount = (count: number) => {
    const clamped = Math.min(
      GAME_CONFIG.maxPlayers,
      Math.max(GAME_CONFIG.minPlayers, count)
    );
    soundFX.tap(settings.soundEnabled);
    setPlayerConfigs((prev) => {
      if (clamped === prev.length) return prev;
      if (clamped < prev.length) return prev.slice(0, clamped);
      const next = [...prev];
      const usedColors = new Set(next.map((p) => p.colorId));
      while (next.length < clamped) {
        const idx = next.length;
        const fresh = createDefaultPlayer(idx);
        const freeColor = PLAYER_COLORS.find((c) => !usedColors.has(c.id));
        if (freeColor) {
          fresh.colorId = freeColor.id;
          usedColors.add(freeColor.id);
        }
        next.push(fresh);
      }
      return next;
    });
  };

  const handleUpdatePlayer = (index: number, patch: Partial<PlayerConfig>) => {
    const nextPatch =
      patch.name !== undefined
        ? { ...patch, name: patch.name.slice(0, GAME_CONFIG.maxPlayerNameLength) }
        : patch;
    setPlayerConfigs((prev) =>
      prev.map((p, i) => (i === index ? { ...p, ...nextPatch } : p))
    );
  };

  const handleSelectColorWithSwap = (playerIndex: number, colorId: string) => {
    soundFX.tap(settings.soundEnabled);
    setPlayerConfigs((prev) => {
      const targetColor = prev[playerIndex]?.colorId;
      if (!targetColor || targetColor === colorId) return prev;
      const otherIdx = prev.findIndex(
        (p, i) => i !== playerIndex && p.colorId === colorId
      );
      return prev.map((p, i) => {
        if (i === playerIndex) return { ...p, colorId };
        if (i === otherIdx) return { ...p, colorId: targetColor };
        return p;
      });
    });
  };

  const handleRandomizeAll = () => {
    soundFX.bonus(settings.soundEnabled);
    const shuffledChars = [...CHARACTER_DATA].sort(() => Math.random() - 0.5);
    const shuffledColors = [...PLAYER_COLORS].sort(() => Math.random() - 0.5);
    setPlayerConfigs((prev) =>
      prev.map((p, i) => ({
        ...p,
        characterId: shuffledChars[i % shuffledChars.length].id,
        colorId: shuffledColors[i % shuffledColors.length].id,
      }))
    );
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    commentary.warmup();
    if (patch.soundEnabled !== undefined) {
      soundFX.tap(patch.soundEnabled);
    } else {
      soundFX.tap(settings.soundEnabled);
    }
    if (patch.commentaryEnabled === false) {
      commentary.stop();
    } else if (patch.commentaryEnabled === true) {
      commentary.saySample(true);
    }
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  // Start / Restart game
  const startNewGame = useCallback(
    (configs: PlayerConfig[], courseId: GameSettings['courseId']) => {
      clearAllTimers();
      commentary.warmup();
      resultsRecordedRef.current = false;
      prevLeaderIdRef.current = null;
      const isJapanCourse = courseId === 'japan';
      let freshBoard: BoardSquare[];
      let initialPos = 0;
      let nextJapanStart = 0;
      let nextJapanGoal = 0;
      let startPrefCode: number | null = null;
      if (isJapanCourse) {
        const generated = generateJapanTourBoard(settings.squareRatios);
        freshBoard = generated.board;
        initialPos = generated.startIndex;
        nextJapanStart = generated.startIndex;
        nextJapanGoal = generated.goalIndex;
        startPrefCode = generated.startPrefectureCode;
      } else {
        freshBoard = generateBoard(courseId, settings.squareRatios);
      }
      const freshPlayers: PlayerState[] = configs.map((c, idx) => ({
        ...c,
        name:
          c.name.trim().slice(0, GAME_CONFIG.maxPlayerNameLength) || `P${idx + 1}`,
        position: initialPos,
        skipTurns: 0,
        extraRolls: 0,
        finishedRank: null,
        turnsTaken: 0,
        quizSolved: 0,
        items: [],
        charmCharges: [],
        activeRocket: null,
        reverseDiceTurns: 0,
        activeBombs: [],
        masterDicePending: false,
        clearedPrefectures: startPrefCode !== null ? [startPrefCode] : [],
        nextTurnBonusSteps: 0,
      }));
      setBoard(freshBoard);
      setJapanStartIndex(nextJapanStart);
      setJapanGoalIndex(nextJapanGoal);
      setPlayers(freshPlayers);
      setWarpTunnels([]);
      setRoadblocks([]);
      setPuddles([]);
      setActiveDiceMultiplier(1);
      setActiveGambleDice(false);
      setActiveStarBonus(false);
      setStarMovePlayerId(null);
      setKnockedPlayerIds([]);
      setItemUsedThisTurn(false);
      setShowItemModal(false);
      setTargetItemMode(null);
      setRocketAnim(null);
      setBombExplosionAnim(null);
      setBallAnim(null);
      ballProcessedIdsRef.current.clear();
      setWarpSelection(null);
      setRoadblockSelection(null);
      setPuddleSelection(null);
      setCurrentPlayerIndex(0);
      setRoundNumber(1);
      setFinishCount(0);
      setDiceValue(1);
      setTurnPhase('IDLE');
      setRollOverlayVisible(false);
      setRollOverlayLanded(false);
      setRollOverlayReverse(false);
      setRollOverlayStar(false);
      setRollOverlayMaster(false);
      setRollOverlayQuizBonus(0);
      setActiveEvent(null);
      setActiveEffect(null);
      setGoalModalPlayer(null);
      setHighlightedPlayerId(null);
      setSelectedSquareInfo(null);
      setShowPlayersSheet(false);
      setShowQuitConfirm(false);
      setSavedGame(null);
      setIsIntroOverview(true);
      setCutInState(null);
      setScreen('PLAYING');
      soundFX.forward(settings.soundEnabled);
      const token = ++turnTokenRef.current;
      const introVoiceDone = commentary.say(settings.commentaryEnabled, 'gameStart');
      const goalIdx = isJapanCourse
        ? nextJapanGoal
        : Math.max(0, freshBoard.length - 1);
      schedule(() => {
        setIsIntroOverview(false);
        setFocusTrigger((n) => n + 1);
        Promise.all([
          introVoiceDone,
          new Promise<void>((resolve) => window.setTimeout(resolve, 420)),
        ]).then(() => {
          if (token !== turnTokenRef.current) return;
          showTurnCutIn(freshPlayers[0], false, true, 1, goalIdx);
        });
      }, 2200);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [
      clearAllTimers,
      schedule,
      settings.soundEnabled,
      settings.commentaryEnabled,
      settings.squareRatios,
      showTurnCutIn,
    ]
  );

  const handleResumeSavedGame = () => {
    if (!savedGame) return;
    soundFX.tap(settings.soundEnabled);
    resultsRecordedRef.current = false;
    // 旧バージョンで保存された「おだい」マスがあれば「なぞなぞ」マスへ自動変換
    const migratedBoard = savedGame.board.map((sq) =>
      (sq.type as string) === 'action'
        ? {
            ...sq,
            type: 'quiz' as const,
            title: 'なぞなぞ',
            description: 'かんたん・ふつう・むずかしい から えらんで チャレンジしよう！',
            emoji: '❓',
          }
        : sq
    );
    setBoard(migratedBoard);
    const savedStart =
      typeof savedGame.japanStartIndex === 'number'
        ? savedGame.japanStartIndex
        : migratedBoard.findIndex((s) => s.isJapanStart);
    const savedGoal =
      typeof savedGame.japanGoalIndex === 'number'
        ? savedGame.japanGoalIndex
        : migratedBoard.findIndex((s) => s.isJapanGoal);
    setJapanStartIndex(Math.max(0, savedStart));
    setJapanGoalIndex(Math.max(0, savedGoal));
    setPlayers(
      savedGame.players.map((p, idx) => {
        const safeItems = Array.isArray(p.items) ? p.items : [];
        return {
          ...p,
          name:
            p.name.trim().slice(0, GAME_CONFIG.maxPlayerNameLength) || `P${idx + 1}`,
          items: safeItems,
          charmCharges: getSyncedCharmCharges({
            items: safeItems,
            charmCharges: p.charmCharges,
          }),
          activeRocket: p.activeRocket ?? null,
          reverseDiceTurns:
            typeof p.reverseDiceTurns === 'number' && Number.isFinite(p.reverseDiceTurns)
              ? Math.max(0, Math.round(p.reverseDiceTurns))
              : 0,
          activeBombs: Array.isArray(p.activeBombs) ? p.activeBombs : [],
          masterDicePending: Boolean(p.masterDicePending),
          clearedPrefectures: Array.isArray(p.clearedPrefectures)
            ? p.clearedPrefectures
            : [],
          nextTurnBonusSteps:
            typeof p.nextTurnBonusSteps === 'number' && Number.isFinite(p.nextTurnBonusSteps)
              ? Math.max(0, Math.round(p.nextTurnBonusSteps))
              : 0,
        };
      })
    );
    setWarpTunnels(Array.isArray(savedGame.warpTunnels) ? savedGame.warpTunnels : []);
    setRoadblocks(Array.isArray(savedGame.roadblocks) ? savedGame.roadblocks : []);
    setPuddles(Array.isArray(savedGame.puddles) ? savedGame.puddles : []);
    setActiveDiceMultiplier(1);
    setActiveGambleDice(false);
    setActiveStarBonus(false);
    setStarMovePlayerId(null);
    setKnockedPlayerIds([]);
    setItemUsedThisTurn(false);
    setShowItemModal(false);
    setTargetItemMode(null);
    setRocketAnim(null);
    setBombExplosionAnim(null);
    setBallAnim(null);
    ballProcessedIdsRef.current.clear();
    setWarpSelection(null);
    setRoadblockSelection(null);
    setPuddleSelection(null);
    setCurrentPlayerIndex(savedGame.currentPlayerIndex);
    setRoundNumber(savedGame.roundNumber);
    setFinishCount(savedGame.finishCount);
    setSettings({
      ...savedGame.settings,
      exactGoal:
        typeof savedGame.settings.exactGoal === 'boolean'
          ? savedGame.settings.exactGoal
          : GAME_CONFIG.defaultSettings.exactGoal,
      itemRatios: { ...DEFAULT_ITEM_RATIOS, ...(savedGame.settings.itemRatios ?? {}) },
      squareRatios: {
        ...DEFAULT_SQUARE_RATIOS,
        ...(savedGame.settings.squareRatios ?? {}),
      },
      maxWarpTunnels:
        typeof savedGame.settings.maxWarpTunnels === 'number' &&
        Number.isFinite(savedGame.settings.maxWarpTunnels)
          ? Math.max(1, Math.min(10, Math.round(savedGame.settings.maxWarpTunnels)))
          : DEFAULT_MAX_WARP_TUNNELS,
    });
    setDiceValue(savedGame.lastDiceValue ?? 1);
    setTurnPhase('IDLE');
    setRollOverlayVisible(false);
    setRollOverlayLanded(false);
    setRollOverlayReverse(false);
    setIsIntroOverview(true);
    setScreen('PLAYING');
    schedule(() => {
      setIsIntroOverview(false);
      setFocusTrigger((n) => n + 1);
    }, 1800);
  };

  const handleDiscardSavedGame = () => {
    soundFX.tap(settings.soundEnabled);
    clearActiveGame();
    setSavedGame(null);
  };

  const finishGameAndShowResults = useCallback(
    (finalPlayers: PlayerState[], speakResult = true) => {
      clearAllTimers();
      clearActiveGame();
      setSavedGame(null);
      setGoalModalPlayer(null);
      setActiveEvent(null);
      setActiveEffect(null);
      setActiveDiceMultiplier(1);
      setActiveGambleDice(false);
      setActiveStarBonus(false);
      setStarMovePlayerId(null);
      setKnockedPlayerIds([]);
      setBombExplosionAnim(null);
      setBallAnim(null);
      ballProcessedIdsRef.current.clear();
      setItemUsedThisTurn(false);
      setShowItemModal(false);
      setWarpSelection(null);
      setRoadblockSelection(null);
      setPuddleSelection(null);
      if (!resultsRecordedRef.current) {
        resultsRecordedRef.current = true;
        const updated = recordGameResults(finalPlayers);
        setWinRecords(updated);
      }
      setScreen('RESULT');
      soundFX.goal(settings.soundEnabled);
      if (speakResult) {
        commentary.say(settings.commentaryEnabled, 'result');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [clearAllTimers, settings.soundEnabled, settings.commentaryEnabled]
  );

  // Advance turn logic (waits for active commentary clip to finish before switching turns!)
  const advanceTurn = useCallback(
    (
      updatedPlayers: PlayerState[],
      stayedForBonus = false,
      suppressCutInVoice = false,
      overrideFromIndex?: number
    ) => {
      const remaining = updatedPlayers.filter((p) => p.finishedRank === null);
      if (remaining.length === 0) {
        finishGameAndShowResults(updatedPlayers);
        return;
      }

      const token = ++turnTokenRef.current;
      const fromIndex = overrideFromIndex ?? currentPlayerIndex;

      const executeSwitch = () => {
        if (token !== turnTokenRef.current) return;
        setActiveDiceMultiplier(1);
        setActiveGambleDice(false);
        setActiveStarBonus(false);
        setStarMovePlayerId(null);
        setItemUsedThisTurn(false);
        setShowItemModal(false);
        setTargetItemMode(null);
        setWarpSelection(null);
        setRoadblockSelection(null);
        setPuddleSelection(null);

        const computeRankAndSteps = (list: PlayerState[], player: PlayerState) => {
          const ordered = [...list].sort((a, b) => {
            if (a.finishedRank !== null && b.finishedRank !== null) {
              return a.finishedRank - b.finishedRank;
            }
            if (a.finishedRank !== null) return -1;
            if (b.finishedRank !== null) return 1;
            if (isJapanTour) {
              const diff =
                (b.clearedPrefectures?.length ?? 0) -
                (a.clearedPrefectures?.length ?? 0);
              if (diff !== 0) return diff;
              return (
                circularForwardDistance(a.position, goalIndex, board.length) -
                circularForwardDistance(b.position, goalIndex, board.length)
              );
            }
            return b.position - a.position;
          });
          const rankIdx = ordered.findIndex((p) => p.id === player.id);
          return {
            rank: rankIdx >= 0 ? rankIdx + 1 : undefined,
            remainingSteps: isJapanTour
              ? circularForwardDistance(player.position, goalIndex, board.length)
              : Math.max(0, goalIndex - player.position),
          };
        };

        const active = updatedPlayers[fromIndex];
        if (stayedForBonus && active && active.finishedRank === null) {
          setHighlightedPlayerId(null);
          setFocusTrigger((n) => n + 1);
          setTurnPhase('IDLE');
          const meta = computeRankAndSteps(updatedPlayers, active);
          showTurnCutIn(active, true, false, meta.rank, meta.remainingSteps);
          return;
        }

        let workingPlayers = updatedPlayers;
        let idx = fromIndex;
        let roundsToAdd = 0;
        const skippedNames: string[] = [];
        const skippedMasterNames: string[] = [];
        const charmBlockedSkipNames: string[] = [];
        let charmBlockedSkipBroke = false;

        // Loop to handle rest / skipTurns automatically with clear message
        const maxGuard = Math.max(8, workingPlayers.length * 6);
        for (let guard = 0; guard < maxGuard; guard++) {
          const { nextIndex, wrapped } = findNextPlayableIndex(workingPlayers, idx);
          if (wrapped) roundsToAdd += 1;
          idx = nextIndex;

          if (workingPlayers[idx].skipTurns > 0) {
            if (
              !workingPlayers[idx].masterDicePending &&
              workingPlayers[idx].items.includes('charm')
            ) {
              charmBlockedSkipNames.push(workingPlayers[idx].name);
              const { player: afterCharm, broke } = consumeOneCharmCharge(
                workingPlayers[idx]
              );
              if (broke) charmBlockedSkipBroke = true;
              workingPlayers = workingPlayers.map((p, i) =>
                i === idx ? { ...afterCharm, skipTurns: 0 } : p
              );
              setPlayers(workingPlayers);
              break;
            }
            const skippedName = workingPlayers[idx].name;
            if (!skippedNames.includes(skippedName)) {
              skippedNames.push(skippedName);
            }
            if (workingPlayers[idx].masterDicePending && !skippedMasterNames.includes(skippedName)) {
              skippedMasterNames.push(skippedName);
            }
            workingPlayers = workingPlayers.map((p, i) =>
              i === idx ? { ...p, skipTurns: p.skipTurns - 1 } : p
            );
            setPlayers(workingPlayers);
            continue;
          }
          break;
        }

        const someoneSkipped =
          skippedNames.length > 0 ? skippedNames[skippedNames.length - 1] : null;

        if (roundsToAdd > 0) {
          setRoundNumber((r) => r + roundsToAdd);
        }

        // Check active Rocket countdown on the player whose turn is starting
        const incomingPlayer = workingPlayers[idx];
        const rocket = incomingPlayer?.activeRocket ?? null;

        if (rocket) {
          const nextTurnsLeft = rocket.turnsLeft - 1;
          if (nextTurnsLeft <= 0) {
            const wouldMoveBackward = isJapanTour
              ? circularForwardDistance(
                  incomingPlayer.position,
                  rocket.targetIndex,
                  board.length
                ) >
                board.length / 2
              : rocket.targetIndex < incomingPlayer.position;
            const hasCharm = incomingPlayer.items.includes('charm');

            if (wouldMoveBackward && hasCharm) {
              const { player: afterCharm, broke } = consumeOneCharmCharge(incomingPlayer);
              workingPlayers = workingPlayers.map((p, i) =>
                i === idx ? { ...afterCharm, activeRocket: null } : p
              );
              setPlayers(workingPlayers);
              setCurrentPlayerIndex(idx);
              setHighlightedPlayerId(null);
              setFocusTrigger((n) => n + 1);
              setTurnPhase('IDLE');
              soundFX.charm(settings.soundEnabled);
              triggerShake();
              triggerEffect(
                {
                  kind: 'charm',
                  emoji: '🧿',
                  label: broke ? 'おまもりが こわれた！' : 'おまもり 発動！',
                  sublabel: `${incomingPlayer.name} の ロケットこうたいを ガード！`,
                  confetti: true,
                  speedLines: true,
                  flash: true,
                },
                1600
              );
              const meta = computeRankAndSteps(workingPlayers, workingPlayers[idx]);
              schedule(() => {
                showTurnCutIn(
                  workingPlayers[idx],
                  false,
                  !suppressCutInVoice,
                  meta.rank,
                  meta.remainingSteps
                );
              }, 1150);
              return;
            }

            // Rocket lands straight down at targetIndex — NEVER on goal!
            const totalSquares = board.length;
            const clampedTarget = isJapanTour
              ? (() => {
                  const wrapped =
                    ((rocket.targetIndex % totalSquares) + totalSquares) % totalSquares;
                  return wrapped === goalIndex
                    ? ((wrapped - 1) % totalSquares + totalSquares) % totalSquares
                    : wrapped;
                })()
              : Math.max(0, Math.min(Math.max(0, goalIndex - 1), rocket.targetIndex));
            const landedPlayers = workingPlayers.map((p, i) =>
              i === idx
                ? { ...p, position: clampedTarget, activeRocket: null }
                : p
            );
            setPlayers(landedPlayers);
            setCurrentPlayerIndex(idx);
            setHighlightedPlayerId(null);
            setFocusTrigger((n) => n + 1);
            setTurnPhase('MOVING');
            triggerRocketAnim('land', clampedTarget, incomingPlayer.id, 1480);
            // Touchdown sound, shake & banner timed with descent impact (~818ms = 62% of 1.32s)
            schedule(() => {
              soundFX.rocketLand(settings.soundEnabled);
              triggerShake();
              triggerEffect(
                {
                  kind: 'rocket',
                  emoji: '🚀',
                  label: 'ロケット ちゃくりく！',
                  sublabel: `${incomingPlayer.name} が ${clampedTarget}マスに とうちゃく！`,
                  confetti: true,
                  speedLines: true,
                  flash: true,
                },
                1550
              );
            }, 810);

            schedule(() => {
              if (!isJapanTour && clampedTarget >= goalIndex) {
                const nextRank =
                  landedPlayers.filter((pl) => pl.finishedRank !== null).length + 1;
                const rankedPlayer: PlayerState = {
                  ...landedPlayers[idx],
                  position: goalIndex,
                  finishedRank: nextRank,
                };
                const afterGoal = landedPlayers.map((pl, i) =>
                  i === idx ? rankedPlayer : pl
                );
                setPlayers(afterGoal);
                setFinishCount(nextRank);
                soundFX.goal(settings.soundEnabled);
                triggerShake();
                triggerEffect(
                  {
                    kind: 'goal',
                    emoji: nextRank === 1 ? '👑' : '🎉',
                    label:
                      nextRank === 1
                        ? '1位 ゴールイン！'
                        : `${nextRank}位 ゴールイン！`,
                    sublabel: `${rankedPlayer.name} おめでとう！`,
                    confetti: true,
                    speedLines: true,
                    flash: true,
                  },
                  2100
                );
                const goalVoiceDone = commentary.say(
                  settings.commentaryEnabled,
                  nextRank === 1 ? 'goalFirst' : 'goalOther',
                  { name: rankedPlayer.name, rank: nextRank }
                );
                const stillPlaying = afterGoal.filter((pl) => pl.finishedRank === null);
                if (stillPlaying.length === 0) {
                  const goalToken = ++turnTokenRef.current;
                  Promise.all([
                    goalVoiceDone,
                    new Promise<void>((resolve) => window.setTimeout(resolve, 1400)),
                  ]).then(() => {
                    if (goalToken !== turnTokenRef.current) return;
                    finishGameAndShowResults(afterGoal, false);
                  });
                } else {
                  setGoalModalPlayer(rankedPlayer);
                  setTurnPhase('GOAL_CELEBRATION');
                }
                return;
              }
              setTurnPhase('IDLE');
              const meta = computeRankAndSteps(landedPlayers, landedPlayers[idx]);
              showTurnCutIn(
                landedPlayers[idx],
                false,
                !suppressCutInVoice,
                meta.rank,
                meta.remainingSteps
              );
            }, 1950);
            return;
          }

          // Still in flight: decrement turnsLeft, DO NOT allow rolling dice, auto-advance turn!
          const flyingPlayers = workingPlayers.map((p, i) =>
            i === idx
              ? { ...p, activeRocket: { ...rocket, turnsLeft: nextTurnsLeft } }
              : p
          );
          setPlayers(flyingPlayers);
          setCurrentPlayerIndex(idx);
          setHighlightedPlayerId(null);
          setFocusTrigger((n) => n + 1);
          setTurnPhase('MOVING');
          soundFX.rocketLaunch(settings.soundEnabled);
          triggerEffect(
            {
              kind: 'rocket',
              emoji: '🚀',
              label: `ロケット ひこうちゅう！（あと${nextTurnsLeft}ターン）`,
              sublabel: `${incomingPlayer.name} は ちゃくりくまで おやすみ！`,
              speedLines: true,
            },
            1550
          );
          schedule(() => {
            advanceTurn(flyingPlayers, false, true, idx);
          }, 1650);
          return;
        }

        // Check active Bombs countdown on the player whose turn is starting (only when on the ground, not flying in rocket)
        const holderBombs = incomingPlayer?.activeBombs ?? [];
        if (incomingPlayer && holderBombs.length > 0) {
          const decrementedBombs = holderBombs.map((b) => ({
            ...b,
            turnsLeft: b.turnsLeft - 1,
          }));
          const expiredBombs = decrementedBombs.filter((b) => b.turnsLeft <= 0);
          const remainingBombs = decrementedBombs.filter((b) => b.turnsLeft > 0);

          if (expiredBombs.length > 0) {
            const centerPos = incomingPlayer.position;
            const affected: BombExplosionAffected[] = [];
            let afterBlastPlayers = workingPlayers.map((p, i) =>
              i === idx ? { ...p, activeBombs: remainingBombs } : p
            );

            afterBlastPlayers = afterBlastPlayers.map((p) => {
              if (p.finishedRank !== null || p.activeRocket) return p;
              const inBlast = isJapanTour
                ? circularDistance(p.position, centerPos, board.length) <= 3
                : Math.abs(p.position - centerPos) <= 3;
              if (inBlast) {
                const backSteps = 3 + Math.floor(Math.random() * 6); // 3〜8マス（プレイヤーごとにランダム）
                const canGuard = (isJapanTour || p.position > 0) && p.items.includes('charm');
                if (canGuard) {
                  const { player: afterCharm, broke } = consumeOneCharmCharge(p);
                  affected.push({
                    playerId: p.id,
                    name: p.name,
                    fromPos: p.position,
                    toPos: p.position,
                    backSteps,
                    blockedByCharm: true,
                    charmBroke: broke,
                  });
                  return afterCharm;
                }
                const toPos = isJapanTour
                  ? ((p.position - backSteps) % board.length + board.length) % board.length
                  : Math.max(0, p.position - backSteps);
                affected.push({
                  playerId: p.id,
                  name: p.name,
                  fromPos: p.position,
                  toPos,
                  backSteps,
                  blockedByCharm: false,
                });
                return { ...p, position: toPos };
              }
              return p;
            });

            // First show the pre-blast state with the giant 3-square explosion animation
            const preBlastPlayers = workingPlayers.map((p, i) =>
              i === idx ? { ...p, activeBombs: remainingBombs } : p
            );
            setPlayers(preBlastPlayers);
            setCurrentPlayerIndex(idx);
            setHighlightedPlayerId(null);
            setTurnPhase('MOVING');
            soundFX.bombExplode(settings.soundEnabled);
            triggerShake();
            if (bombAnimTimerRef.current !== null) {
              window.clearTimeout(bombAnimTimerRef.current);
            }
            const expAnim: BombExplosionAnimState = {
              id: Date.now() + Math.random(),
              centerIndex: centerPos,
              affected,
            };
            setBombExplosionAnim(expAnim);
            const victimNames = affected
              .filter((a) => !a.blockedByCharm && a.fromPos !== a.toPos)
              .map((a) => a.name);
            const guardedNames = affected
              .filter((a) => a.blockedByCharm)
              .map((a) => a.name);
            const brokeNames = affected
              .filter((a) => a.blockedByCharm && a.charmBroke)
              .map((a) => a.name);
            const brokeNote =
              brokeNames.length > 0
                ? `（${brokeNames.join('・')} の おまもりが こわれた！）`
                : '';
            const bombSublabel =
              victimNames.length > 0 && guardedNames.length > 0
                ? `${victimNames.join('・')} が ふきとばされた！（${guardedNames.join('・')} は おまもりで ガード！）${brokeNote}`
                : victimNames.length > 0
                ? `${victimNames.join('・')} が ふきとばされた！`
                : guardedNames.length > 0
                ? `${guardedNames.join('・')} が おまもりで ガードした！${brokeNote}`
                : 'なんとか だいじょうぶだった！';
            triggerEffect(
              {
                kind: 'bomb',
                emoji: '💥',
                label: 'ドカーン！バクダンばくはつ！',
                sublabel: bombSublabel,
                confetti: false,
                speedLines: true,
                flash: true,
              },
              1900
            );

            // Apply knockback positions right at peak blast
            schedule(() => {
              const knockedIds = affected
                .filter((a) => !a.blockedByCharm && a.fromPos !== a.toPos)
                .map((a) => a.playerId);
              setPlayers(afterBlastPlayers);
              if (knockedIds.length > 0) {
                setKnockedPlayerIds(knockedIds);
                schedule(() => setKnockedPlayerIds([]), 600);
              }
              if (affected.some((a) => a.blockedByCharm)) {
                soundFX.charm(settings.soundEnabled);
              }
            }, 880);

            // End explosion overlay and start the player's turn from their new position
            bombAnimTimerRef.current = window.setTimeout(() => {
              setBombExplosionAnim(null);
              bombAnimTimerRef.current = null;
            }, 2150);

            schedule(() => {
              setFocusTrigger((n) => n + 1);
              setTurnPhase('IDLE');
              const meta = computeRankAndSteps(afterBlastPlayers, afterBlastPlayers[idx]);
              showTurnCutIn(
                afterBlastPlayers[idx],
                false,
                !suppressCutInVoice,
                meta.rank,
                meta.remainingSteps
              );
            }, 2250);
            return;
          }

          // No explosion yet — save decremented bomb timers
          workingPlayers = workingPlayers.map((p, i) =>
            i === idx ? { ...p, activeBombs: remainingBombs } : p
          );
        }

        setPlayers(workingPlayers);
        setCurrentPlayerIndex(idx);
        setHighlightedPlayerId(null);
        setFocusTrigger((n) => n + 1);
        setTurnPhase('IDLE');
        const meta = computeRankAndSteps(workingPlayers, workingPlayers[idx]);
        if (charmBlockedSkipNames.length > 0) {
          soundFX.charm(settings.soundEnabled);
          triggerShake();
          triggerEffect(
            {
              kind: 'charm',
              emoji: '🧿',
              label: charmBlockedSkipBroke
                ? 'おまもりが こわれた！'
                : 'おまもり 発動！',
              sublabel: `${charmBlockedSkipNames.join('・')} は おやすみを ガード！`,
              confetti: true,
              speedLines: true,
              flash: true,
            },
            1550
          );
        } else if (someoneSkipped) {
          const isMasterWait = skippedMasterNames.length > 0;
          triggerEffect(
            {
              kind: isMasterWait ? 'master' : 'sleep',
              emoji: isMasterWait ? '💎' : '💤',
              label: isMasterWait ? 'マスターさいころ うけとり中！' : 'おやすみ中！',
              sublabel: isMasterWait
                ? `${skippedMasterNames.join('・')} は つぎのターン 5ばい！`
                : `${skippedNames.join('・')} は このターン おやすみ`,
              speedLines: isMasterWait,
            },
            1450
          );
        }
        if (someoneSkipped && !suppressCutInVoice) {
          commentary.say(settings.commentaryEnabled, 'restSkip', {
            name: someoneSkipped,
          });
          showTurnCutIn(workingPlayers[idx], false, false, meta.rank, meta.remainingSteps);
        } else {
          showTurnCutIn(
            workingPlayers[idx],
            false,
            !suppressCutInVoice,
            meta.rank,
            meta.remainingSteps
          );
        }
      };

      // 高優先度（critical）の実況音声が再生中のときだけ、言い終わってから次の人の番へ切替
      if (commentary.isBlocking()) {
        setTurnPhase('MOVING');
        commentary.waitForBlocking().then(executeSwitch);
      } else {
        executeSwitch();
      }
    },
    [
      currentPlayerIndex,
      finishGameAndShowResults,
      goalIndex,
      schedule,
      settings.soundEnabled,
      settings.commentaryEnabled,
      showTurnCutIn,
      triggerEffect,
      triggerRocketAnim,
      triggerShake,
    ]
  );

  // Handle arriving on a square after movement finishes
  const handleLandOnSquare = useCallback(
    (
      updatedPlayers: PlayerState[],
      playerIndex: number,
      isFromEvent = false,
      skipPuddle = false
    ) => {
      let p = updatedPlayers[playerIndex];
      const square = board[p.position];
      if (!square) {
        advanceTurn(updatedPlayers);
        return;
      }

      // 日本いっしゅう：都道府県マス到着（ワープ・ホイッスル・いれかえ含む）でクリア記録
      if (isJapanTour && square.type === 'prefecture' && square.prefectureCode !== undefined) {
        const prevCleared = p.clearedPrefectures ?? [];
        if (!prevCleared.includes(square.prefectureCode)) {
          const nextCleared = [...prevCleared, square.prefectureCode];
          p = { ...p, clearedPrefectures: nextCleared };
          updatedPlayers = updatedPlayers.map((pl, i) => (i === playerIndex ? p : pl));
          setPlayers(updatedPlayers);
        }
      }

      const clearedCount = p.clearedPrefectures?.length ?? 0;
      const isGoalEligible = !isJapanTour || clearedCount >= japanRequiredPrefectures;

      // 現在のトップ（1位）判定（逆転実況用）
      const activeRankings = updatedPlayers
        .filter((pl) => pl.finishedRank === null)
        .sort((a, b) =>
          isJapanTour
            ? (b.clearedPrefectures?.length ?? 0) - (a.clearedPrefectures?.length ?? 0)
            : b.position - a.position
        );
      const currentLeader = activeRankings[0] ?? null;
      const isLeadChange =
        updatedPlayers.length >= 2 &&
        currentLeader !== null &&
        currentLeader.id === p.id &&
        (isJapanTour ? clearedCount > 1 : currentLeader.position > 0) &&
        prevLeaderIdRef.current !== null &&
        prevLeaderIdRef.current !== p.id &&
        !updatedPlayers.some((pl) => pl.finishedRank === 1);
      if (currentLeader && (isJapanTour ? (currentLeader.clearedPrefectures?.length ?? 0) > 1 : currentLeader.position > 0)) {
        prevLeaderIdRef.current = currentLeader.id;
      }

      // Check GOAL
      const reachedGoal = isJapanTour
        ? p.position === goalIndex && isGoalEligible
        : p.position >= goalIndex;
      if (reachedGoal) {
        const nextRank =
          updatedPlayers.filter((pl) => pl.finishedRank !== null).length + 1;
        const rankedPlayer: PlayerState = {
          ...p,
          position: goalIndex,
          finishedRank: nextRank,
        };
        const nextList = updatedPlayers.map((pl, i) =>
          i === playerIndex ? rankedPlayer : pl
        );
        setPlayers(nextList);
        setFinishCount(nextRank);
        soundFX.goal(settings.soundEnabled);
        triggerShake();
        triggerEffect(
          {
            kind: 'goal',
            emoji: nextRank === 1 ? '👑' : '🎉',
            label: nextRank === 1 ? '1位 ゴールイン！' : `${nextRank}位 ゴールイン！`,
            sublabel: `${p.name} おめでとう！`,
            confetti: true,
            speedLines: true,
            flash: true,
          },
          2100
        );
        const goalVoiceDone = commentary.say(
          settings.commentaryEnabled,
          nextRank === 1 ? 'goalFirst' : 'goalOther',
          { name: p.name, rank: nextRank }
        );

        const stillPlaying = nextList.filter((pl) => pl.finishedRank === null);
        if (stillPlaying.length === 0) {
          const token = ++turnTokenRef.current;
          Promise.all([
            goalVoiceDone,
            new Promise<void>((resolve) => window.setTimeout(resolve, 1400)),
          ]).then(() => {
            if (token !== turnTokenRef.current) return;
            finishGameAndShowResults(nextList, false);
          });
        } else {
          setGoalModalPlayer(rankedPlayer);
          setTurnPhase('GOAL_CELEBRATION');
        }
        return;
      }

      // Check placed Puddle trap (2 turns rest; omamori prevents; puddle disappears when anyone stops!)
      if (!skipPuddle) {
        const puddle = puddles.find((pd) => pd.squareIndex === p.position);
        if (puddle) {
          setPuddles((prev) => prev.filter((pd) => pd.id !== puddle.id));
          setTurnPhase('MOVING');
          if (p.items.includes('charm')) {
            const { player: afterCharm, broke } = consumeOneCharmCharge(p);
            const shieldedList = updatedPlayers.map((pl, i) =>
              i === playerIndex ? afterCharm : pl
            );
            setPlayers(shieldedList);
            soundFX.charm(settings.soundEnabled);
            triggerShake();
            triggerEffect(
              {
                kind: 'charm',
                emoji: '🧿',
                label: broke ? 'おまもりが こわれた！' : 'おまもり 発動！',
                sublabel: `${p.name} は 水たまりの 2回やすみを ガード！（水たまりは きえたよ）`,
                confetti: true,
                speedLines: true,
                flash: true,
              },
              1550
            );
            schedule(() => {
              handleLandOnSquare(shieldedList, playerIndex, isFromEvent, true);
            }, 1250);
            return;
          }

          const restedList = updatedPlayers.map((pl, i) =>
            i === playerIndex ? { ...pl, skipTurns: pl.skipTurns + 2 } : pl
          );
          setPlayers(restedList);
          soundFX.puddleSplash(settings.soundEnabled);
          triggerShake();
          triggerEffect(
            {
              kind: 'puddle',
              emoji: '💦',
              label: 'ざっぱーん！水たまり！',
              sublabel: `${p.name} は 2かい おやすみ！（水たまりは きえたよ）`,
              speedLines: true,
              flash: true,
            },
            1650
          );
          schedule(() => {
            advanceTurn(restedList, false);
          }, 1500);
          return;
        }
      }

      // Check Warp Tunnel entrance (latest tunnel on this square wins; exit effect NOT triggered)
      if (!isFromEvent) {
        const tunnel = [...warpTunnels]
          .reverse()
          .find((w) => w.fromIndex === p.position);
        if (tunnel) {
          // おまもり自動発動：後ろに戻るワープを防ぐ！
          if (tunnel.toIndex < p.position && p.items.includes('charm')) {
            const { player: afterCharm, broke } = consumeOneCharmCharge(p);
            const shieldedList = updatedPlayers.map((pl, i) =>
              i === playerIndex ? afterCharm : pl
            );
            setPlayers(shieldedList);
            setTurnPhase('MOVING');
            soundFX.charm(settings.soundEnabled);
            triggerShake();
            triggerEffect(
              {
                kind: 'charm',
                emoji: '🧿',
                label: broke ? 'おまもりが こわれた！' : 'おまもり 発動！',
                sublabel: `${p.name} の うしろワープを ガード！`,
                confetti: true,
                speedLines: true,
                flash: true,
              },
              1450
            );
            schedule(() => {
              handleLandOnSquare(shieldedList, playerIndex, true);
            }, 1150);
            return;
          }

          setTurnPhase('MOVING');
          soundFX.warp(settings.soundEnabled);
          triggerShake();
          triggerEffect(
            {
              kind: 'warp',
              emoji: '🌀',
              label: 'ワープ！',
              sublabel: `${p.name} が ${tunnel.toIndex}マスへ！`,
              speedLines: true,
              flash: true,
            },
            1350
          );
          const warpedList = updatedPlayers.map((pl, i) =>
            i === playerIndex ? { ...pl, position: tunnel.toIndex } : pl
          );
          schedule(() => {
            setPlayers(warpedList);
            schedule(() => {
              // isFromEvent = true so destination square's effect is NOT triggered
              handleLandOnSquare(warpedList, playerIndex, true);
            }, 520);
          }, 420);
          return;
        }
      }

      // Don't chain nested events endlessly if moved by a previous event
      if (isFromEvent || square.type === 'normal' || square.type === 'start') {
        const remainingToGoal = isJapanTour
          ? isGoalEligible
            ? circularForwardDistance(p.position, goalIndex, board.length)
            : -1
          : goalIndex - p.position;
        if (isLeadChange) {
          soundFX.leadChange(settings.soundEnabled);
          triggerEffect({
            kind: 'leadChange',
            emoji: '👑',
            label: 'トップ こうたい！',
            sublabel: `${p.name} が 1位に！`,
            confetti: true,
            speedLines: true,
            flash: true,
          });
          commentary.say(settings.commentaryEnabled, 'leadChange', {
            name: p.name,
          });
          advanceTurn(updatedPlayers, false, true);
        } else if (!isFromEvent && remainingToGoal > 0 && remainingToGoal <= 3) {
          soundFX.nearGoal(settings.soundEnabled);
          triggerEffect({
            kind: 'nearGoal',
            emoji: '🔥',
            label: `ゴールまで あと${remainingToGoal}！`,
            sublabel: `${p.name} ピッタリねらえ！`,
            speedLines: true,
          });
          commentary.say(settings.commentaryEnabled, 'nearGoal', {
            name: p.name,
            delta: remainingToGoal,
          });
          advanceTurn(updatedPlayers, false, true);
        } else if (!isFromEvent && square.type === 'normal' && Math.random() < 0.45) {
          commentary.say(settings.commentaryEnabled, 'normalSquare', {
            name: p.name,
          });
          advanceTurn(updatedPlayers, false, true);
        } else {
          advanceTurn(updatedPlayers, false, false);
        }
        return;
      }

      // Trigger Event Modal
      setTurnPhase('EVENT');
      if (square.type === 'prefecture' && square.prefectureCode !== undefined) {
        const quiz = pickJapanQuiz(square.prefectureCode);
        soundFX.tap(settings.soundEnabled);
        commentary.say(settings.commentaryEnabled, 'quizAppear', {
          name: p.name,
        });
        setActiveEvent({
          square,
          playerId: p.id,
          quiz,
          quizResult: undefined,
        });
      } else if (square.type === 'quiz') {
        soundFX.tap(settings.soundEnabled);
        commentary.say(settings.commentaryEnabled, 'quizAppear', {
          name: p.name,
        });
        setActiveEvent({ square, playerId: p.id });
      } else if (square.type === 'forward') {
        soundFX.forward(settings.soundEnabled);
        triggerEffect(
          {
            kind: 'forward',
            emoji: '🚀',
            label: `ラッキー！ +${square.delta ?? 1}マス！`,
            speedLines: true,
          },
          1150
        );
        commentary.say(settings.commentaryEnabled, 'forward', {
          name: p.name,
          delta: square.delta ?? 1,
        });
        setActiveEvent({ square, playerId: p.id });
      } else if (square.type === 'back') {
        soundFX.back(settings.soundEnabled);
        triggerShake();
        commentary.say(settings.commentaryEnabled, 'back', {
          name: p.name,
          delta: Math.abs(square.delta ?? 1),
        });
        setActiveEvent({ square, playerId: p.id });
      } else if (square.type === 'bonus_roll') {
        soundFX.bonus(settings.soundEnabled);
        triggerEffect(
          {
            kind: 'bonus',
            emoji: '⭐',
            label: 'もう1かい！',
            sublabel: 'ラッキーボーナス！',
            speedLines: true,
            flash: true,
          },
          1200
        );
        commentary.say(settings.commentaryEnabled, 'bonusRoll', {
          name: p.name,
        });
        setActiveEvent({ square, playerId: p.id });
      } else if (square.type === 'rest') {
        soundFX.tap(settings.soundEnabled);
        commentary.say(settings.commentaryEnabled, 'rest', {
          name: p.name,
        });
        setActiveEvent({ square, playerId: p.id });
      } else if (square.type === 'swap') {
        soundFX.tap(settings.soundEnabled);
        commentary.say(settings.commentaryEnabled, 'swapPick', {
          name: p.name,
        });
        setActiveEvent({ square, playerId: p.id });
      } else if (square.type === 'item') {
        const grantedItemId = pickRandomItemId(settings.itemRatios);
        const grantedItem = getItemById(grantedItemId);
        const updatedWithItem = updatedPlayers.map((pl, i) => {
          if (i !== playerIndex) return pl;
          const nextItems = [...pl.items, grantedItemId];
          if (grantedItemId === 'charm') {
            return {
              ...pl,
              items: nextItems,
              charmCharges: [...getSyncedCharmCharges(pl), rollCharmCharges()],
            };
          }
          return { ...pl, items: nextItems };
        });
        setPlayers(updatedWithItem);
        soundFX.itemGet(settings.soundEnabled);
        triggerEffect(
          {
            kind: 'item',
            emoji: grantedItem.emoji,
            label: 'アイテム ゲット！',
            sublabel: grantedItem.name,
            confetti: true,
            speedLines: true,
          },
          1200
        );
        setActiveEvent({ square, playerId: p.id, grantedItemId });
      } else if (square.type === 'master_dice') {
        soundFX.masterDiceGet(settings.soundEnabled);
        triggerShake();
        triggerEffect(
          {
            kind: 'master',
            emoji: '💎',
            label: '伝説の マスターさいころ！',
            sublabel: '1ターンおやすみで つぎは 5ばい！',
            confetti: true,
            speedLines: true,
            flash: true,
          },
          1550
        );
        setActiveEvent({ square, playerId: p.id });
      } else {
        soundFX.tap(settings.soundEnabled);
        setActiveEvent({ square, playerId: p.id });
      }
    },
    [
      board,
      goalIndex,
      isJapanTour,
      japanRequiredPrefectures,
      puddles,
      warpTunnels,
      advanceTurn,
      finishGameAndShowResults,
      schedule,
      triggerEffect,
      triggerShake,
      settings.soundEnabled,
      settings.commentaryEnabled,
      settings.itemRatios,
    ]
  );

  // Step-by-step animated hopping move (ALWAYS enforces exact-goal bounce-back, roadblock stop, and charm protection!)
  const movePlayerSteps = useCallback(
    (
      basePlayers: PlayerState[],
      playerIndex: number,
      delta: number,
      isFromEvent = false,
      allowReverseCharmGuard = false,
      isStarInvincible = false
    ) => {
      if (delta === 0) {
        handleLandOnSquare(basePlayers, playerIndex, isFromEvent);
        return;
      }

      const mover = basePlayers[playerIndex];
      const startPos = mover.position;

      // 逆サイコロ等の後ろ移動でおまもりを持っていれば、実際に戻る場面で1回だけ自動ガード！
      if (
        delta < 0 &&
        allowReverseCharmGuard &&
        startPos > 0 &&
        mover.items.includes('charm')
      ) {
        const { player: afterCharm, broke } = consumeOneCharmCharge(mover);
        const shielded = basePlayers.map((pl, i) =>
          i === playerIndex
            ? { ...afterCharm, reverseDiceTurns: 0 }
            : pl
        );
        setTurnPhase('MOVING');
        setPlayers(shielded);
        soundFX.charm(settings.soundEnabled);
        triggerShake();
        triggerEffect(
          {
            kind: 'charm',
            emoji: '🧿',
            label: broke ? 'おまもりが こわれた！' : 'おまもり 発動！',
            sublabel: `${mover.name} の ぎゃくすすみを ガード！`,
            confetti: true,
            speedLines: true,
            flash: true,
          },
          1450
        );
        schedule(() => {
          handleLandOnSquare(shielded, playerIndex, true);
        }, 1150);
        return;
      }

      setTurnPhase('MOVING');
      const steps: { pos: number; isBounce: boolean }[] = [];
      let overshoot = 0;
      let hitRoadblock: Roadblock | null = null;
      let blockedAtPos = startPos;
      let charmStopsBounce = false;

      let remainingCharms = getTotalCharmCharges(mover);
      const brokenRoadblocks: { rbId: string; squareIndex: number; stepIdx: number }[] = [];

      const totalSquares = Math.max(1, board.length);
      if (delta > 0) {
        let current = startPos;
        let remaining = delta;
        let bouncing = false;
        const projectedCleared = new Set<number>(mover.clearedPrefectures ?? []);

        while (remaining > 0) {
          if (!bouncing) {
            // スター無敵モード中は行き止まりも突破！おまもり持ちも1つ使って突破！
            if (!isStarInvincible) {
              const rb = roadblocks.find(
                (r) =>
                  r.squareIndex === current &&
                  !brokenRoadblocks.some((b) => b.rbId === r.id)
              );
              if (rb) {
                if (remainingCharms > 0) {
                  remainingCharms -= 1;
                  brokenRoadblocks.push({
                    rbId: rb.id,
                    squareIndex: current,
                    stepIdx: steps.length - 1,
                  });
                } else {
                  hitRoadblock = rb;
                  blockedAtPos = current;
                  break;
                }
              }
            }
            const isGoalHere = isJapanTour
              ? steps.length > 0 &&
                current === goalIndex &&
                projectedCleared.size >= japanRequiredPrefectures
              : current >= goalIndex;
            if (isGoalHere) {
              if (settings.exactGoal) {
                if (!isJapanTour) {
                  bouncing = true;
                  overshoot = remaining;
                  const projectedEnd = Math.max(0, goalIndex - overshoot);
                  if (projectedEnd < startPos && remainingCharms > 0) {
                    charmStopsBounce = true;
                    remainingCharms -= 1;
                  }
                  continue;
                }
                // 日本いっしゅう（ピッタリのみ）：通過したときは折り返さず、周回方向のまま通り過ぎる
              } else {
                // 超えてもOK：ゴール到着時点でストップしてゴール判定へ
                break;
              }
            }
            current = isJapanTour ? (current + 1) % totalSquares : current + 1;
            const enteredSq = board[current];
            if (
              isJapanTour &&
              enteredSq?.type === 'prefecture' &&
              enteredSq.prefectureCode !== undefined
            ) {
              projectedCleared.add(enteredSq.prefectureCode);
            }
            steps.push({ pos: current, isBounce: false });
            remaining -= 1;
          } else {
            if (charmStopsBounce && current <= startPos) {
              break;
            }
            current = isJapanTour
              ? ((current - 1) % totalSquares + totalSquares) % totalSquares
              : Math.max(0, current - 1);
            steps.push({ pos: current, isBounce: true });
            remaining -= 1;
          }
        }
      } else {
        const backCount = Math.abs(delta);
        if (isJapanTour) {
          for (let s = 1; s <= backCount; s++) {
            const p = ((startPos - s) % totalSquares + totalSquares) % totalSquares;
            steps.push({ pos: p, isBounce: false });
          }
        } else {
          const target = Math.max(0, startPos + delta);
          for (let p = startPos - 1; p >= target; p--) {
            steps.push({ pos: p, isBounce: false });
          }
        }
      }

      // すでにその行き止まりマスにいて、前に進もうとして止められた場合
      if (steps.length === 0) {
        if (hitRoadblock) {
          const rbId = hitRoadblock.id;
          setRoadblocks((prev) => prev.filter((r) => r.id !== rbId));
          soundFX.roadblockStop(settings.soundEnabled);
          triggerShake();
          triggerEffect(
            {
              kind: 'roadblock',
              emoji: '🚧',
              label: '行き止まり！ストップ！',
              sublabel: `${mover.name} は ここで とめられた！`,
              speedLines: true,
              flash: true,
            },
            1450
          );
          schedule(() => {
            handleLandOnSquare(basePlayers, playerIndex, true);
          }, 1100);
          return;
        }
        handleLandOnSquare(basePlayers, playerIndex, isFromEvent);
        return;
      }

      const stepDelay = isStarInvincible
        ? 195
        : steps.length > 6
        ? 210
        : 260;
      let latestPlayers = basePlayers;
      let bounceNotified = false;
      const knockedByStarSet = new Set<string>();

      const startBreaks = brokenRoadblocks.filter((b) => b.stepIdx === -1);
      let startDelay = 0;
      if (startBreaks.length > 0) {
        let afterBreakPlayer = mover;
        let anyBroke = false;
        startBreaks.forEach(() => {
          const res = consumeOneCharmCharge(afterBreakPlayer);
          afterBreakPlayer = res.player;
          if (res.broke) anyBroke = true;
        });
        const rbIds = new Set(startBreaks.map((b) => b.rbId));
        latestPlayers = latestPlayers.map((pl, i) =>
          i === playerIndex ? afterBreakPlayer : pl
        );
        setPlayers(latestPlayers);
        setRoadblocks((prev) => prev.filter((r) => !rbIds.has(r.id)));
        soundFX.charm(settings.soundEnabled);
        triggerShake();
        triggerEffect(
          {
            kind: 'charm',
            emoji: '🧿',
            label: anyBroke ? 'おまもりが こわれた！' : 'おまもり 発動！',
            sublabel: `${mover.name} が 行き止まりを とっぱ！`,
            confetti: true,
            speedLines: true,
            flash: true,
          },
          1300
        );
        startDelay = 700;
      }

      steps.forEach((step, idx) => {
        schedule(() => {
          if (step.isBounce && !bounceNotified) {
            bounceNotified = true;
            soundFX.bounce(settings.soundEnabled);
            triggerShake();
            triggerEffect({
              kind: 'bounceBack',
              emoji: '↩️',
              label: 'おりかえし！',
              sublabel: `${overshoot}マス もどるよ！`,
              speedLines: true,
            });
            commentary.say(settings.commentaryEnabled, 'bounceBack', {
              name: basePlayers[playerIndex].name,
              delta: overshoot,
            });
          } else {
            soundFX.hop(settings.soundEnabled, idx);
          }

          const newlyKnockedIds: string[] = [];
          const bumpedNames: string[] = [];
          const guardedNames: string[] = [];
          const brokeGuardNames: string[] = [];
          const stepBreaks = brokenRoadblocks.filter((b) => b.stepIdx === idx);
          let stepBreakAnyBroke = false;

          latestPlayers = latestPlayers.map((pl, i) => {
            if (i === playerIndex) {
              const enteredSq = board[step.pos];
              let nextCleared = pl.clearedPrefectures ?? [];
              let justClearedPref = false;
              if (
                isJapanTour &&
                enteredSq?.type === 'prefecture' &&
                enteredSq.prefectureCode !== undefined &&
                !nextCleared.includes(enteredSq.prefectureCode)
              ) {
                nextCleared = [...nextCleared, enteredSq.prefectureCode];
                justClearedPref = true;
              }
              if (
                isJapanTour &&
                step.pos === goalIndex &&
                nextCleared.length < japanRequiredPrefectures
              ) {
                const remain = japanRequiredPrefectures - nextCleared.length;
                soundFX.nearGoal(settings.soundEnabled);
                triggerEffect(
                  {
                    kind: 'nearGoal',
                    emoji: '🗾',
                    label: `あと${remain}都道府県クリアしよう！`,
                    sublabel: 'しゅうかいを つづけて ゴールを めざそう！',
                    speedLines: true,
                  },
                  1400
                );
              } else if (
                isJapanTour &&
                step.pos === goalIndex &&
                idx < steps.length - 1 &&
                settings.exactGoal &&
                nextCleared.length >= japanRequiredPrefectures
              ) {
                soundFX.nearGoal(settings.soundEnabled);
                triggerEffect(
                  {
                    kind: 'nearGoal',
                    emoji: '🏁',
                    label: 'ゴール つうか！',
                    sublabel: 'ピッタリ とまろう！',
                    speedLines: true,
                  },
                  1400
                );
              } else if (justClearedPref && enteredSq) {
                const clearedMeta =
                  enteredSq.prefectureCode !== undefined
                    ? JAPAN_PREFECTURE_MAP[enteredSq.prefectureCode]
                    : undefined;
                const kanaHint = clearedMeta
                  ? `${clearedMeta.kana.replace(/(けん|ふ|と)$/, '')}・`
                  : '';
                triggerEffect(
                  {
                    kind: 'forward',
                    emoji: enteredSq.emoji,
                    label: `${enteredSq.title} クリア！`,
                    sublabel: `${kanaHint}${nextCleared.length} / ${japanRequiredPrefectures}都道府県`,
                  },
                  700
                );
              }
              if (stepBreaks.length > 0) {
                let nextPl: PlayerState = { ...pl, position: step.pos, clearedPrefectures: nextCleared };
                stepBreaks.forEach(() => {
                  const res = consumeOneCharmCharge(nextPl);
                  nextPl = res.player;
                  if (res.broke) stepBreakAnyBroke = true;
                });
                return nextPl;
              }
              return { ...pl, position: step.pos, clearedPrefectures: nextCleared };
            }
            if (
              isStarInvincible &&
              pl.finishedRank === null &&
              !pl.activeRocket &&
              pl.position === step.pos &&
              !knockedByStarSet.has(pl.id)
            ) {
              knockedByStarSet.add(pl.id);
              if ((isJapanTour || pl.position > 0) && pl.items.includes('charm')) {
                guardedNames.push(pl.name);
                const res = consumeOneCharmCharge(pl);
                if (res.broke) brokeGuardNames.push(pl.name);
                return res.player;
              }
              if (isJapanTour || pl.position > 0) {
                bumpedNames.push(pl.name);
                newlyKnockedIds.push(pl.id);
                const backPos = isJapanTour
                  ? ((pl.position - 3) % board.length + board.length) % board.length
                  : Math.max(0, pl.position - 3);
                return { ...pl, position: backPos };
              }
            }
            return pl;
          });

          setPlayers(latestPlayers);

          const starBrokeNote =
            brokeGuardNames.length > 0
              ? `（${brokeGuardNames.join('・')} の おまもりが こわれた！）`
              : '';

          if (stepBreaks.length > 0) {
            const rbIds = new Set(stepBreaks.map((b) => b.rbId));
            setRoadblocks((prev) => prev.filter((r) => !rbIds.has(r.id)));
            soundFX.charm(settings.soundEnabled);
            triggerShake();
            triggerEffect(
              {
                kind: 'charm',
                emoji: '🧿',
                label: stepBreakAnyBroke ? 'おまもりが こわれた！' : 'おまもり 発動！',
                sublabel: `${mover.name} が 行き止まりを とっぱ！`,
                confetti: true,
                speedLines: true,
                flash: true,
              },
              1300
            );
          } else if (newlyKnockedIds.length > 0) {
            soundFX.starBump(settings.soundEnabled);
            if (guardedNames.length > 0) {
              schedule(() => soundFX.charm(settings.soundEnabled), 180);
            }
            triggerShake();
            setKnockedPlayerIds((prev) => [...prev, ...newlyKnockedIds]);
            schedule(() => {
              setKnockedPlayerIds((prev) =>
                prev.filter((id) => !newlyKnockedIds.includes(id))
              );
            }, 560);
            triggerEffect(
              {
                kind: 'star',
                emoji: '🌟',
                label: 'はじきとばした！',
                sublabel:
                  guardedNames.length > 0
                    ? `${bumpedNames.join('・')} が 3マスうしろへ！（${guardedNames.join('・')} は おまもりで ガード！）${starBrokeNote}`
                    : `${bumpedNames.join('・')} が 3マスうしろへ！`,
                speedLines: true,
              },
              1050
            );
          } else if (guardedNames.length > 0) {
            soundFX.charm(settings.soundEnabled);
            triggerEffect(
              {
                kind: 'charm',
                emoji: '🧿',
                label:
                  brokeGuardNames.length === guardedNames.length
                    ? 'おまもりが こわれた！'
                    : 'おまもり 発動！',
                sublabel:
                  brokeGuardNames.length > 0 && brokeGuardNames.length < guardedNames.length
                    ? `${guardedNames.join('・')} が スターを ガード！${starBrokeNote}`
                    : `${guardedNames.join('・')} が スターを ガード！`,
                confetti: true,
                speedLines: true,
                flash: true,
              },
              1100
            );
          }

          if (idx === steps.length - 1) {
            if (isStarInvincible) {
              setStarMovePlayerId(null);
            }
            if (hitRoadblock) {
              const rbId = hitRoadblock.id;
              schedule(() => {
                setRoadblocks((prev) => prev.filter((r) => r.id !== rbId));
                soundFX.roadblockStop(settings.soundEnabled);
                triggerShake();
                triggerEffect(
                  {
                    kind: 'roadblock',
                    emoji: '🚧',
                    label: '行き止まり！ストップ！',
                    sublabel: `${mover.name} は ${blockedAtPos}マスで とめられた！`,
                    speedLines: true,
                    flash: true,
                  },
                  1450
                );
                schedule(() => {
                  handleLandOnSquare(latestPlayers, playerIndex, isFromEvent);
                }, 1100);
              }, 220);
              return;
            }
            if (charmStopsBounce) {
              const { player: afterCharm, broke } = consumeOneCharmCharge(
                latestPlayers[playerIndex]
              );
              const shielded = latestPlayers.map((pl, i) =>
                i === playerIndex ? afterCharm : pl
              );
              schedule(() => {
                setPlayers(shielded);
                soundFX.charm(settings.soundEnabled);
                triggerShake();
                triggerEffect(
                  {
                    kind: 'charm',
                    emoji: '🧿',
                    label: broke ? 'おまもりが こわれた！' : 'おまもり 発動！',
                    sublabel: `${mover.name} が もどるのを ガード！`,
                    confetti: true,
                    speedLines: true,
                    flash: true,
                  },
                  1450
                );
                schedule(() => {
                  handleLandOnSquare(shielded, playerIndex, true);
                }, 1150);
              }, 220);
              return;
            }
            schedule(() => {
              handleLandOnSquare(latestPlayers, playerIndex, isFromEvent);
            }, 240);
          }
        }, startDelay + (idx + 1) * stepDelay);
      });
    },
    [
      board,
      goalIndex,
      isJapanTour,
      japanRequiredPrefectures,
      roadblocks,
      handleLandOnSquare,
      schedule,
      triggerEffect,
      triggerShake,
      settings.soundEnabled,
      settings.commentaryEnabled,
      settings.exactGoal,
    ]
  );

  // Roll Dice action with 3D rolling-across-the-board overlay
  const handleRollDice = useCallback(() => {
    if (turnPhase !== 'IDLE' || !currentPlayer || currentPlayer.activeRocket) {
      return;
    }
    commentary.warmup();
    setIsIntroOverview(false);
    setTurnPhase('ROLLING');
    setHighlightedPlayerId(null);
    setSelectedSquareInfo(null);

    const startRoll = () => {
      commentary.say(settings.commentaryEnabled, 'diceRoll', {
        name: currentPlayer.name,
      });

      const usedMaster = Boolean(currentPlayer.masterDicePending);
      const usedMultiplier = usedMaster ? 5 : activeDiceMultiplier;
      const usedGamble = activeGambleDice;
      const usedStar = activeStarBonus;
      const usedQuizBonus = Math.max(0, currentPlayer.nextTurnBonusSteps ?? 0);
      // スター使用時は無敵モードで＋10マス前へ進む（逆サイコロをこのターン無効化）
      const isReverseRoll = !usedStar && (currentPlayer.reverseDiceTurns ?? 0) > 0;
      const finalValue = usedGamble
        ? Math.random() < 0.5
          ? 1
          : 6
        : Math.floor(Math.random() * 6) + 1;
      const baseSteps =
        finalValue * usedMultiplier +
        (usedStar ? 10 : 0) +
        (isReverseRoll ? 0 : usedQuizBonus);
      const effectiveSteps = isReverseRoll ? -baseSteps : baseSteps;
      setDiceValue(finalValue);
      setRollOverlayReverse(isReverseRoll);
      setRollOverlayStar(usedStar);
      setRollOverlayMaster(usedMaster);
      setRollOverlayQuizBonus(isReverseRoll ? 0 : usedQuizBonus);
      setRollOverlayLanded(false);
      setRollId((n) => n + 1);
      setRollOverlayVisible(true);

      // 盤面で弾むタイミングに合わせた効果音
      const tickTimes = [120, 260, 410, 560, 740, 880];
      tickTimes.forEach((t) => {
        schedule(() => {
          soundFX.diceTick(settings.soundEnabled);
        }, t);
      });

      // 着地（約1.05秒後）
      schedule(() => {
        setRollOverlayLanded(true);
        if (usedMaster) {
          soundFX.masterDiceRoll(settings.soundEnabled);
          triggerShake();
        } else if (usedStar) {
          soundFX.starPower(settings.soundEnabled);
          triggerShake();
        } else if (isReverseRoll) {
          soundFX.reverseDice(settings.soundEnabled);
          triggerShake();
        } else {
          soundFX.diceLand(settings.soundEnabled, finalValue);
          if (finalValue === 6 || usedMultiplier > 1 || usedGamble) {
            triggerShake();
          }
          commentary.say(
            settings.commentaryEnabled,
            finalValue >= 5 ? 'diceHigh' : finalValue >= 3 ? 'diceMid' : 'diceLow',
            { dice: finalValue, name: currentPlayer.name }
          );
        }

        const incremented = players.map((p, i) =>
          i === currentPlayerIndex
            ? {
                ...p,
                turnsTaken: p.turnsTaken + 1,
                masterDicePending: false,
                nextTurnBonusSteps: isReverseRoll ? p.nextTurnBonusSteps ?? 0 : 0,
                reverseDiceTurns: isReverseRoll
                  ? Math.max(0, (p.reverseDiceTurns ?? 0) - 1)
                  : (p.reverseDiceTurns ?? 0),
              }
            : p
        );
        setPlayers(incremented);

        // 1) 結果を見せてオーバーレイを閉じる → まず現在地を中央に映す
        schedule(() => {
          setRollOverlayVisible(false);
          setRollOverlayLanded(false);
          setRollOverlayReverse(false);
          setRollOverlayStar(false);
          setRollOverlayMaster(false);
          setRollOverlayQuizBonus(0);
          setActiveDiceMultiplier(1);
          setActiveGambleDice(false);
          setActiveStarBonus(false);
          if (usedStar) {
            setStarMovePlayerId(currentPlayer.id);
          }
          setHighlightedPlayerId(null);
          setFocusTrigger((n) => n + 1);
          setTurnPhase('MOVING');
          // 2) カメラが中央に移動し終わってから、コマを1マスずつ進める（動きが混ざらない！）
          schedule(() => {
            movePlayerSteps(
              incremented,
              currentPlayerIndex,
              effectiveSteps,
              false,
              isReverseRoll,
              usedStar
            );
          }, 720);
        }, usedMultiplier > 1 || usedGamble || isReverseRoll || usedStar || usedMaster ? 920 : 650);
      }, 1060);
    };

    // 「〇〇の番！」などの高優先度音声が再生中なら終わるまで待ってからサイコロを振る
    if (commentary.isBlocking()) {
      const token = turnTokenRef.current;
      commentary.waitForBlocking().then(() => {
        if (token !== turnTokenRef.current) return;
        startRoll();
      });
    } else {
      startRoll();
    }
  }, [
    turnPhase,
    currentPlayer,
    players,
    currentPlayerIndex,
    activeDiceMultiplier,
    activeGambleDice,
    activeStarBonus,
    settings.soundEnabled,
    settings.commentaryEnabled,
    movePlayerSteps,
    schedule,
    triggerShake,
  ]);

  // Space / Enter shortcut to roll dice on desktop
  useEffect(() => {
    if (
      screen !== 'PLAYING' ||
      turnPhase !== 'IDLE' ||
      showItemModal ||
      targetItemMode ||
      warpSelection ||
      roadblockSelection ||
      puddleSelection ||
      currentPlayer?.activeRocket
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        handleRollDice();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    turnPhase,
    showItemModal,
    targetItemMode,
    warpSelection,
    roadblockSelection,
    puddleSelection,
    currentPlayer?.activeRocket,
    handleRollDice,
  ]);

  // Event Modal Handlers
  const handleSelectQuizDifficulty = (difficulty: QuizDifficulty) => {
    if (!activeEvent) return;
    soundFX.tap(settings.soundEnabled);
    commentary.say(
      settings.commentaryEnabled,
      difficulty === 'hard'
        ? 'quizPickHard'
        : difficulty === 'normal'
        ? 'quizPickNormal'
        : 'quizPickEasy',
      { name: currentPlayer?.name }
    );
    const pool = QUIZ_LIST.filter((q) => q.difficulty === difficulty);
    const chosen =
      pool[Math.floor(Math.random() * pool.length)] ?? QUIZ_LIST[0];
    setActiveEvent({
      ...activeEvent,
      quizDifficulty: difficulty,
      quiz: chosen,
      quizResult: undefined,
    });
  };

  const handleAnswerQuiz = (choiceIndex: number) => {
    if (!activeEvent || !activeEvent.quiz || activeEvent.quizResult) return;
    const isCorrect = choiceIndex === activeEvent.quiz.answerIndex;
    if (isCorrect) {
      soundFX.correct(settings.soundEnabled);
      if (activeEvent.quiz.isJapanQuiz) {
        triggerEffect({
          kind: 'quizHard',
          emoji: '🗾',
          label: 'だいせいかい！',
          sublabel: 'つぎの ターンは ＋3マス すすめるよ！',
          confetti: true,
          speedLines: true,
          flash: true,
        });
      } else if (activeEvent.quiz.difficulty === 'hard') {
        triggerShake();
        triggerEffect({
          kind: 'quizHard',
          emoji: '👑',
          label: 'ちょうだいせいかい！',
          sublabel: `+${activeEvent.quiz.reward}マス だいジャンプ！`,
          confetti: true,
          speedLines: true,
          flash: true,
        });
      }
      commentary.say(
        settings.commentaryEnabled,
        activeEvent.quiz.difficulty === 'hard'
          ? 'quizCorrectHard'
          : activeEvent.quiz.difficulty === 'normal'
          ? 'quizCorrectNormal'
          : 'quizCorrectEasy',
        { name: currentPlayer?.name }
      );
    } else {
      soundFX.wrong(settings.soundEnabled);
      commentary.say(settings.commentaryEnabled, 'quizWrong', {
        name: currentPlayer?.name,
      });
    }
    setActiveEvent({
      ...activeEvent,
      quizResult: isCorrect ? 'correct' : 'wrong',
    });
  };

  const handleConfirmEvent = () => {
    if (!activeEvent || !currentPlayer) return;
    const ev = activeEvent;
    setActiveEvent(null);

    if (ev.square.type === 'forward' || ev.square.type === 'back') {
      const delta = ev.square.delta ?? 0;
      if (
        ev.square.type === 'back' &&
        delta < 0 &&
        currentPlayer.position > 0 &&
        currentPlayer.items.includes('charm')
      ) {
        const { player: afterCharm, broke } = consumeOneCharmCharge(currentPlayer);
        const updated = players.map((p, i) =>
          i === currentPlayerIndex ? afterCharm : p
        );
        setPlayers(updated);
        soundFX.charm(settings.soundEnabled);
        triggerShake();
        triggerEffect(
          {
            kind: 'charm',
            emoji: '🧿',
            label: broke ? 'おまもりが こわれた！' : 'おまもり 発動！',
            sublabel: `${currentPlayer.name} の もどるのを ガード！`,
            confetti: true,
            speedLines: true,
            flash: true,
          },
          1450
        );
        schedule(() => advanceTurn(updated, false), 1150);
        return;
      }
      movePlayerSteps(players, currentPlayerIndex, delta, true);
      return;
    }

    if (ev.square.type === 'bonus_roll') {
      advanceTurn(players, true);
      return;
    }

    if (ev.square.type === 'rest') {
      if (currentPlayer.items.includes('charm')) {
        const { player: afterCharm, broke } = consumeOneCharmCharge(currentPlayer);
        const updated = players.map((p, i) =>
          i === currentPlayerIndex ? afterCharm : p
        );
        setPlayers(updated);
        soundFX.charm(settings.soundEnabled);
        triggerShake();
        triggerEffect(
          {
            kind: 'charm',
            emoji: '🧿',
            label: broke ? 'おまもりが こわれた！' : 'おまもり 発動！',
            sublabel: `${currentPlayer.name} は おやすみを ガード！`,
            confetti: true,
            speedLines: true,
            flash: true,
          },
          1450
        );
        schedule(() => advanceTurn(updated, false), 1150);
        return;
      }
      const updated = players.map((p, i) =>
        i === currentPlayerIndex ? { ...p, skipTurns: p.skipTurns + 1 } : p
      );
      setPlayers(updated);
      advanceTurn(updated, false);
      return;
    }

    if (ev.square.type === 'master_dice') {
      const updated = players.map((p, i) =>
        i === currentPlayerIndex
          ? { ...p, skipTurns: p.skipTurns + 1, masterDicePending: true }
          : p
      );
      setPlayers(updated);
      advanceTurn(updated, false);
      return;
    }

    if (ev.square.type === 'prefecture' && ev.quiz) {
      if (ev.quizResult === 'correct') {
        const updated = players.map((p, i) =>
          i === currentPlayerIndex
            ? {
                ...p,
                quizSolved: p.quizSolved + 1,
                nextTurnBonusSteps: (p.nextTurnBonusSteps ?? 0) + 3,
              }
            : p
        );
        setPlayers(updated);
        advanceTurn(updated, false);
      } else {
        advanceTurn(players, false);
      }
      return;
    }

    if (ev.square.type === 'quiz' && ev.quiz) {
      if (ev.quizResult === 'correct') {
        const updated = players.map((p, i) =>
          i === currentPlayerIndex ? { ...p, quizSolved: p.quizSolved + 1 } : p
        );
        setPlayers(updated);
        movePlayerSteps(updated, currentPlayerIndex, ev.quiz.reward, true);
      } else {
        advanceTurn(players, false);
      }
      return;
    }

    if (ev.square.type === 'swap') {
      // Solo play fallback (+2)
      movePlayerSteps(players, currentPlayerIndex, 2, true);
      return;
    }

    advanceTurn(players, false);
  };

  const handleSelectSwapTarget = (targetId: string) => {
    if (!currentPlayer) return;
    const targetIdx = players.findIndex((p) => p.id === targetId);
    if (targetIdx === -1) {
      setActiveEvent(null);
      advanceTurn(players, false);
      return;
    }
    const target = players[targetIdx];
    const myPos = currentPlayer.position;
    const targetPos = target.position;
    const activeBlockedByCharm =
      targetPos < myPos && currentPlayer.items.includes('charm');
    const targetBlockedByCharm =
      myPos < targetPos && target.items.includes('charm');

    if (activeBlockedByCharm || targetBlockedByCharm) {
      const blockerName = targetBlockedByCharm ? target.name : currentPlayer.name;
      let anyBroke = false;
      const updated = players.map((p, i) => {
        if (activeBlockedByCharm && i === currentPlayerIndex) {
          const res = consumeOneCharmCharge(p);
          if (res.broke) anyBroke = true;
          return res.player;
        }
        if (targetBlockedByCharm && i === targetIdx) {
          const res = consumeOneCharmCharge(p);
          if (res.broke) anyBroke = true;
          return res.player;
        }
        return p;
      });
      setActiveEvent(null);
      setPlayers(updated);
      soundFX.charm(settings.soundEnabled);
      triggerShake();
      triggerEffect(
        {
          kind: 'charm',
          emoji: '🧿',
          label: anyBroke ? 'おまもりが こわれた！' : 'おまもり 発動！',
          sublabel: `${blockerName} が いれかえを ガード！`,
          confetti: true,
          speedLines: true,
          flash: true,
        },
        1550
      );
      schedule(() => advanceTurn(updated, false), 1200);
      return;
    }

    const updated = players.map((p, i) => {
      if (i === currentPlayerIndex) {
        const destSq = board[targetPos];
        const nextCleared =
          isJapanTour &&
          destSq?.type === 'prefecture' &&
          destSq.prefectureCode !== undefined &&
          !(p.clearedPrefectures ?? []).includes(destSq.prefectureCode)
            ? [...(p.clearedPrefectures ?? []), destSq.prefectureCode]
            : p.clearedPrefectures;
        return { ...p, position: targetPos, clearedPrefectures: nextCleared };
      }
      if (i === targetIdx) {
        const destSq = board[myPos];
        const nextCleared =
          isJapanTour &&
          destSq?.type === 'prefecture' &&
          destSq.prefectureCode !== undefined &&
          !(p.clearedPrefectures ?? []).includes(destSq.prefectureCode)
            ? [...(p.clearedPrefectures ?? []), destSq.prefectureCode]
            : p.clearedPrefectures;
        return { ...p, position: myPos, clearedPrefectures: nextCleared };
      }
      return p;
    });
    setActiveEvent(null);
    setPlayers(updated);
    soundFX.bonus(settings.soundEnabled);
    triggerShake();
    triggerEffect({
      kind: 'swap',
      emoji: '🔄',
      label: 'だいぎゃくてん！',
      sublabel: `${currentPlayer.name} ⇄ ${target.name}`,
      confetti: true,
      speedLines: true,
      flash: true,
    });
    commentary.say(settings.commentaryEnabled, 'swapDone', {
      name: currentPlayer.name,
      target: target.name,
    });
    schedule(() => advanceTurn(updated, false, true), 900);
  };

  const handleSkipSwap = () => {
    setActiveEvent(null);
    advanceTurn(players, false);
  };

  const handleContinueAfterGoal = () => {
    soundFX.tap(settings.soundEnabled);
    setGoalModalPlayer(null);
    if (commentary.isBlocking()) {
      setTurnPhase('MOVING');
      const token = turnTokenRef.current;
      commentary.waitForBlocking().then(() => {
        if (token !== turnTokenRef.current) return;
        advanceTurn(players, false);
      });
    } else {
      advanceTurn(players, false);
    }
  };

  // Helper to remove exactly 1 copy of an item from a player
  const consumeOneItem = (list: ItemId[], itemId: ItemId): ItemId[] => {
    const idx = list.indexOf(itemId);
    if (idx === -1) return list;
    return [...list.slice(0, idx), ...list.slice(idx + 1)];
  };

  const minWarpEntranceIndex = Math.ceil(goalIndex / 2);

  const canUseWarpPickaxe = useMemo(() => {
    if (!currentPlayer) return false;
    if (isJapanTour) {
      return board.length >= 3;
    }
    const hasEntrance = board.some(
      (sq) => sq.index >= minWarpEntranceIndex && sq.index < goalIndex
    );
    const hasExit = board.some(
      (sq) => sq.index >= 1 && goalIndex - sq.index > 6
    );
    return hasEntrance && hasExit;
  }, [currentPlayer, board, goalIndex, minWarpEntranceIndex, isJapanTour]);

  const canUseRoadblock = useMemo(() => {
    return board.some((sq) => {
      const okIdx = isJapanTour
        ? sq.index !== goalIndex
        : sq.index >= 1 && sq.index < goalIndex;
      return okIdx && !roadblocks.some((rb) => rb.squareIndex === sq.index);
    });
  }, [board, goalIndex, roadblocks, isJapanTour]);

  const canUsePuddle = useMemo(() => {
    return board.some((sq) => {
      const okIdx = isJapanTour
        ? sq.index !== goalIndex
        : sq.index >= 1 && sq.index < goalIndex;
      return okIdx && !puddles.some((pd) => pd.squareIndex === sq.index);
    });
  }, [board, goalIndex, puddles, isJapanTour]);

  const hasGatherTargets = useMemo(() => {
    if (!currentPlayer) return false;
    return players.some(
      (p) => p.id !== currentPlayer.id && p.finishedRank === null
    );
  }, [currentPlayer, players]);

  const hasPlayersAhead = useMemo(() => {
    if (!currentPlayer) return false;
    if (isJapanTour) {
      const halfLoop = Math.floor(board.length / 2);
      return players.some((p) => {
        if (p.id === currentPlayer.id || p.finishedRank !== null || p.activeRocket) {
          return false;
        }
        const d = circularForwardDistance(currentPlayer.position, p.position, board.length);
        return d > 0 && d <= halfLoop;
      });
    }
    return players.some(
      (p) =>
        p.id !== currentPlayer.id &&
        p.finishedRank === null &&
        !p.activeRocket &&
        p.position > currentPlayer.position
    );
  }, [currentPlayer, players, isJapanTour, board.length]);

  const handleUseItem = (itemId: ItemId) => {
    if (turnPhase !== 'IDLE' || !currentPlayer) return;
    if (!currentPlayer.items.includes(itemId)) return;
    if (itemId === 'charm') return; // passive auto-trigger item
    if (itemUsedThisTurn) return; // 1ターンに1つのみ使用可能

    if (itemId === 'silver_dice' || itemId === 'gold_dice') {
      if (activeDiceMultiplier > 1 || currentPlayer.masterDicePending) return;
      const mult: 2 | 3 = itemId === 'gold_dice' ? 3 : 2;
      const updated = players.map((p, i) =>
        i === currentPlayerIndex
          ? { ...p, items: consumeOneItem(p.items, itemId) }
          : p
      );
      setPlayers(updated);
      setActiveDiceMultiplier(mult);
      setItemUsedThisTurn(true);
      setShowItemModal(false);
      soundFX.bonus(settings.soundEnabled);
      triggerEffect(
        {
          kind: 'bonus',
          emoji: mult === 3 ? '🥇' : '🥈',
          label: mult === 3 ? 'ゴールドサイコロ！' : 'シルバーサイコロ！',
          sublabel: `つぎの サイコロは ${mult}ばい！`,
          speedLines: true,
          flash: true,
        },
        1300
      );
      return;
    }

    if (itemId === 'gamble_dice') {
      if (activeGambleDice) return;
      const updated = players.map((p, i) =>
        i === currentPlayerIndex
          ? { ...p, items: consumeOneItem(p.items, itemId) }
          : p
      );
      setPlayers(updated);
      setActiveGambleDice(true);
      setItemUsedThisTurn(true);
      setShowItemModal(false);
      soundFX.gamble(settings.soundEnabled);
      triggerEffect(
        {
          kind: 'gamble',
          emoji: '🎰',
          label: 'ギャンブルサイコロ！',
          sublabel: '1・1・1・6・6・6 どっちが でるかな？',
          speedLines: true,
          flash: true,
        },
        1350
      );
      return;
    }

    if (itemId === 'rocket') {
      if (currentPlayer.activeRocket) return;
      const launchIndex = currentPlayer.position;
      const turnsLeft = 2; // 次のターンは飛行中、その次のターンで着陸
      const boost = 10 + Math.floor(Math.random() * 6); // 10〜15マス
      let targetIndex: number;
      if (isJapanTour) {
        const totalSquares = board.length;
        const clearedCount = currentPlayer.clearedPrefectures?.length ?? 0;
        const distToGoal = circularForwardDistance(launchIndex, goalIndex, totalSquares);
        const isGoalEligible = clearedCount >= japanRequiredPrefectures;
        if (isGoalEligible && distToGoal > 0 && boost >= distToGoal) {
          // 通常コースと同じく、ゴールに届く場合は1〜3マス手前に着陸
          const back = 1 + Math.floor(Math.random() * 3);
          targetIndex = ((goalIndex - back) % totalSquares + totalSquares) % totalSquares;
        } else {
          const rawCircular = (launchIndex + boost) % totalSquares;
          targetIndex =
            rawCircular === goalIndex
              ? ((rawCircular - 1) % totalSquares + totalSquares) % totalSquares
              : rawCircular;
        }
      } else {
        const rawTarget = launchIndex + boost;
        const maxRocketSafe = Math.max(0, goalIndex - 1);
        // ロケットは絶対にゴールに着陸しない（ゴール以上になる場合は1〜3マス手前へ）
        targetIndex =
          rawTarget >= goalIndex
            ? Math.max(0, Math.min(maxRocketSafe, goalIndex - (1 + Math.floor(Math.random() * 3))))
            : rawTarget;
      }

      const updated = players.map((p, i) =>
        i === currentPlayerIndex
          ? {
              ...p,
              items: consumeOneItem(p.items, 'rocket'),
              activeRocket: { launchIndex, turnsLeft, targetIndex },
            }
          : p
      );
      setPlayers(updated);
      setItemUsedThisTurn(true);
      setShowItemModal(false);
      setTurnPhase('MOVING');
      setFocusTrigger((n) => n + 1);
      triggerRocketAnim('launch', launchIndex, currentPlayer.id, 1520);
      soundFX.rocketLaunch(settings.soundEnabled);
      triggerShake();
      triggerEffect(
        {
          kind: 'rocket',
          emoji: '🚀',
          label: 'ロケット はっしゃ！',
          sublabel: 'つぎの ターンは ひこうちゅう！そのつぎに ちゃくりく！',
          confetti: true,
          speedLines: true,
          flash: true,
        },
        1550
      );
      // ロケットに乗ったため、発射ターンはサイコロを回さず次の人へ進む
      schedule(() => {
        advanceTurn(updated, false, true, currentPlayerIndex);
      }, 1620);
      return;
    }

    if (itemId === 'gather_whistle') {
      if (!hasGatherTargets) return;
      const myPos = currentPlayer.position;
      let charmBlockedCount = 0;
      let charmBrokeCount = 0;
      const updated = players.map((p, i) => {
        if (i === currentPlayerIndex) {
          return { ...p, items: consumeOneItem(p.items, itemId) };
        }
        if (p.finishedRank === null) {
          // 後ろに引き戻されるプレイヤーがおまもりを持っていたら自動でガード！
          if (myPos < p.position && p.items.includes('charm')) {
            charmBlockedCount += 1;
            const res = consumeOneCharmCharge(p);
            if (res.broke) charmBrokeCount += 1;
            return res.player;
          }
          return { ...p, position: myPos };
        }
        return p;
      });
      setPlayers(updated);
      setItemUsedThisTurn(true);
      setShowItemModal(false);
      soundFX.whistle(settings.soundEnabled);
      if (charmBlockedCount > 0) {
        schedule(() => soundFX.charm(settings.soundEnabled), 280);
      }
      triggerShake();
      triggerEffect(
        {
          kind: 'whistle',
          emoji: '📣',
          label: 'ぜんいん しゅうごう！',
          sublabel:
            charmBlockedCount > 0
              ? `${currentPlayer.name} の マスへ！（${charmBlockedCount}人が おまもりで ガード！${
                  charmBrokeCount > 0 ? ` ${charmBrokeCount}こ こわれた！` : ''
                }）`
              : `${currentPlayer.name} の マスに あつまった！`,
          confetti: true,
          speedLines: true,
          flash: true,
        },
        1600
      );
      setFocusTrigger((n) => n + 1);
      return;
    }

    if (itemId === 'warp_pickaxe') {
      if (!canUseWarpPickaxe) return;
      soundFX.tap(settings.soundEnabled);
      setShowItemModal(false);
      setSelectedSquareInfo(null);
      setHighlightedPlayerId(null);
      setRoadblockSelection(null);
      setPuddleSelection(null);
      setWarpSelection({
        step: 'entrance',
        playerId: currentPlayer.id,
      });
      return;
    }

    if (itemId === 'roadblock') {
      if (!canUseRoadblock) return;
      soundFX.tap(settings.soundEnabled);
      setShowItemModal(false);
      setSelectedSquareInfo(null);
      setHighlightedPlayerId(null);
      setWarpSelection(null);
      setPuddleSelection(null);
      setRoadblockSelection({
        step: 'select',
        playerId: currentPlayer.id,
      });
      return;
    }

    if (itemId === 'puddle') {
      if (!canUsePuddle) return;
      soundFX.tap(settings.soundEnabled);
      setShowItemModal(false);
      setSelectedSquareInfo(null);
      setHighlightedPlayerId(null);
      setWarpSelection(null);
      setRoadblockSelection(null);
      setPuddleSelection({
        step: 'select',
        playerId: currentPlayer.id,
      });
      return;
    }

    if (itemId === 'shuffle_bag') {
      if (!hasGatherTargets) return;
      const eligibleIndices: number[] = [];
      const afterConsume = players.map((p, i) => {
        if (p.finishedRank === null) {
          eligibleIndices.push(i);
        }
        return i === currentPlayerIndex
          ? { ...p, items: consumeOneItem(p.items, 'shuffle_bag') }
          : p;
      });

      // おまもり以外を全員から回収してシャッフル
      const pool: ItemId[] = [];
      const keptCharmsByIndex = new Map<number, ItemId[]>();
      eligibleIndices.forEach((pIdx) => {
        const pl = afterConsume[pIdx];
        const charms: ItemId[] = [];
        pl.items.forEach((it) => {
          if (it === 'charm') {
            charms.push(it);
          } else {
            pool.push(it);
          }
        });
        keptCharmsByIndex.set(pIdx, charms);
      });

      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }

      // 端数の偏りをランダム化しつつ、均等（差が最大1個）に配り直す
      const dealOrder = [...eligibleIndices];
      for (let i = dealOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [dealOrder[i], dealOrder[j]] = [dealOrder[j], dealOrder[i]];
      }

      const dealtByIndex = new Map<number, ItemId[]>();
      eligibleIndices.forEach((pIdx) => dealtByIndex.set(pIdx, []));
      pool.forEach((it, idx) => {
        const recipientIdx = dealOrder[idx % dealOrder.length];
        dealtByIndex.get(recipientIdx)?.push(it);
      });

      const updated = afterConsume.map((p, i) => {
        if (!keptCharmsByIndex.has(i)) return p;
        return {
          ...p,
          items: [...(keptCharmsByIndex.get(i) ?? []), ...(dealtByIndex.get(i) ?? [])],
        };
      });

      setPlayers(updated);
      setItemUsedThisTurn(true);
      setShowItemModal(false);
      soundFX.shuffleBag(settings.soundEnabled);
      triggerShake();
      triggerEffect(
        {
          kind: 'shuffle',
          emoji: '🎒',
          label: 'シャッフルかばん！',
          sublabel:
            pool.length > 0
              ? `ぜんいんの ${pool.length}こを まぜて くばりなおしたよ！（おまもりは のぞく）`
              : 'まぜられる アイテムが なかったよ！（おまもりは のぞく）',
          confetti: pool.length > 0,
          speedLines: true,
          flash: true,
        },
        1750
      );
      return;
    }

    if (itemId === 'ball') {
      if (!hasPlayersAhead) return;
      const chosenBall =
        BALL_VARIANTS[Math.floor(Math.random() * BALL_VARIANTS.length)] ??
        BALL_VARIANTS[0];
      const startIndex = currentPlayer.position;
      const halfLoop = Math.floor(board.length / 2);
      const updated = players.map((p, i) =>
        i === currentPlayerIndex
          ? { ...p, items: consumeOneItem(p.items, 'ball') }
          : p
      );
      const targets: BallHitRecord[] = updated
        .filter((p) => {
          if (p.id === currentPlayer.id || p.finishedRank !== null || p.activeRocket) {
            return false;
          }
          if (isJapanTour) {
            const d = circularForwardDistance(startIndex, p.position, board.length);
            return d > 0 && d <= halfLoop;
          }
          return p.position > startIndex;
        })
        .sort((a, b) =>
          isJapanTour
            ? circularForwardDistance(startIndex, a.position, board.length) -
              circularForwardDistance(startIndex, b.position, board.length)
            : a.position - b.position
        )
        .map((p) => ({
          playerId: p.id,
          name: p.name,
          fromPos: p.position,
          toPos: isJapanTour
            ? ((p.position - 7) % board.length + board.length) % board.length
            : Math.max(0, p.position - 7),
          blockedByCharm: p.items.includes('charm'),
        }));

      const furthestDist = isJapanTour
        ? Math.max(
            6,
            ...targets.map((t) =>
              circularForwardDistance(startIndex, t.fromPos, board.length)
            )
          )
        : Math.max(1, goalIndex - startIndex);
      const ballEndIndex = isJapanTour
        ? (startIndex + furthestDist) % board.length
        : goalIndex;
      const durationMs = Math.min(3400, Math.max(1250, furthestDist * 95));

      ballPlayersRef.current = updated;
      ballProcessedIdsRef.current = new Set();
      setPlayers(updated);
      setItemUsedThisTurn(true);
      setShowItemModal(false);
      setHighlightedPlayerId(null);
      setSelectedSquareInfo(null);
      setTurnPhase('MOVING');
      setBallAnim({
        id: Date.now() + Math.random(),
        ballKind: chosenBall.id,
        shooterId: currentPlayer.id,
        startIndex,
        goalIndex: ballEndIndex,
        durationMs,
        targets,
        hitPlayerIds: [],
      });
      soundFX.ballLaunch(settings.soundEnabled);
      triggerShake();
      triggerEffect(
        {
          kind: 'ball',
          emoji: chosenBall.emoji,
          label: `${chosenBall.name} はっしゃ！`,
          sublabel: 'まえにいる ぜんいんを 7マス うしろへ！',
          confetti: false,
          speedLines: true,
          flash: true,
        },
        1300
      );
      return;
    }

    if (itemId === 'star') {
      if (activeStarBonus) return;
      const updated = players.map((p, i) =>
        i === currentPlayerIndex
          ? { ...p, items: consumeOneItem(p.items, 'star') }
          : p
      );
      setPlayers(updated);
      setActiveStarBonus(true);
      setItemUsedThisTurn(true);
      setShowItemModal(false);
      soundFX.starPower(settings.soundEnabled);
      triggerShake();
      triggerEffect(
        {
          kind: 'star',
          emoji: '🌟',
          label: 'スター むてきモード！',
          sublabel: 'でめ＋10マス！すれちがいを 3マス はじきとばす！',
          confetti: true,
          speedLines: true,
          flash: true,
        },
        1550
      );
      return;
    }

    if (itemId === 'reverse_dice' || itemId === 'sleep_pillow' || itemId === 'bomb') {
      if (!hasGatherTargets) return;
      soundFX.tap(settings.soundEnabled);
      setShowItemModal(false);
      setTargetItemMode(itemId);
    }
  };

  const handleSelectTargetItem = (targetId: string) => {
    if (!targetItemMode || !currentPlayer || turnPhase !== 'IDLE') return;
    if (itemUsedThisTurn || !currentPlayer.items.includes(targetItemMode)) {
      setTargetItemMode(null);
      return;
    }
    const target = players.find(
      (p) => p.id === targetId && p.id !== currentPlayer.id && p.finishedRank === null
    );
    if (!target) {
      setTargetItemMode(null);
      return;
    }

    if (target.items.includes('charm')) {
      const guardLabel =
        targetItemMode === 'reverse_dice'
          ? '逆サイコロ'
          : targetItemMode === 'sleep_pillow'
          ? 'おやすみマクラ'
          : 'バクダン';
      let targetCharmBroke = false;
      const updated = players.map((p, i) => {
        if (i === currentPlayerIndex) {
          return { ...p, items: consumeOneItem(p.items, targetItemMode) };
        }
        if (p.id === target.id) {
          const res = consumeOneCharmCharge(p);
          targetCharmBroke = res.broke;
          return res.player;
        }
        return p;
      });
      setPlayers(updated);
      setItemUsedThisTurn(true);
      setTargetItemMode(null);
      soundFX.charm(settings.soundEnabled);
      triggerShake();
      triggerEffect(
        {
          kind: 'charm',
          emoji: '🧿',
          label: targetCharmBroke ? 'おまもりが こわれた！' : 'おまもり 発動！',
          sublabel: `${target.name} が ${guardLabel}を ガード！`,
          confetti: true,
          speedLines: true,
          flash: true,
        },
        1600
      );
      return;
    }

    if (targetItemMode === 'reverse_dice') {
      const updated = players.map((p, i) => {
        if (i === currentPlayerIndex) {
          return { ...p, items: consumeOneItem(p.items, 'reverse_dice') };
        }
        if (p.id === target.id) {
          return { ...p, reverseDiceTurns: (p.reverseDiceTurns ?? 0) + 2 };
        }
        return p;
      });
      setPlayers(updated);
      setItemUsedThisTurn(true);
      setTargetItemMode(null);
      soundFX.reverseDice(settings.soundEnabled);
      triggerShake();
      triggerEffect(
        {
          kind: 'reverse',
          emoji: '⏪',
          label: '逆サイコロ！',
          sublabel: `${target.name} は 2ターン ぎゃくに すすむ！`,
          confetti: false,
          speedLines: true,
          flash: true,
        },
        1550
      );
      return;
    }

    if (targetItemMode === 'sleep_pillow') {
      const updated = players.map((p, i) => {
        if (i === currentPlayerIndex) {
          return { ...p, items: consumeOneItem(p.items, 'sleep_pillow') };
        }
        if (p.id === target.id) {
          return { ...p, skipTurns: p.skipTurns + 2 };
        }
        return p;
      });
      setPlayers(updated);
      setItemUsedThisTurn(true);
      setTargetItemMode(null);
      soundFX.sleepPillow(settings.soundEnabled);
      triggerShake();
      triggerEffect(
        {
          kind: 'sleep',
          emoji: '🛌',
          label: 'おやすみマクラ！',
          sublabel: `${target.name} は 2ターン おやすみ！`,
          confetti: false,
          speedLines: true,
          flash: true,
        },
        1550
      );
      return;
    }

    if (targetItemMode === 'bomb') {
      const turnsLeft = 2 + Math.floor(Math.random() * 3); // 2〜4ターン後に爆発
      const newBomb: ActiveBomb = {
        id: `bomb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        turnsLeft,
        planterId: currentPlayer.id,
      };
      const updated = players.map((p, i) => {
        if (i === currentPlayerIndex) {
          return { ...p, items: consumeOneItem(p.items, 'bomb') };
        }
        if (p.id === target.id) {
          return { ...p, activeBombs: [...(p.activeBombs ?? []), newBomb] };
        }
        return p;
      });
      setPlayers(updated);
      setItemUsedThisTurn(true);
      setTargetItemMode(null);
      soundFX.bombPlant(settings.soundEnabled);
      triggerShake();
      triggerEffect(
        {
          kind: 'bomb',
          emoji: '💣',
          label: 'バクダンを わたした！',
          sublabel: `${target.name} にセット！2〜4ターンごに ばくはつ！`,
          confetti: false,
          speedLines: true,
          flash: true,
        },
        1600
      );
    }
  };

  const maxWarpTunnels = settings.maxWarpTunnels ?? DEFAULT_MAX_WARP_TUNNELS;

  const handleSelectWarpSquare = (squareIndex: number) => {
    if (!warpSelection || !currentPlayer) return;

    if (warpSelection.step === 'entrance') {
      soundFX.tap(settings.soundEnabled);
      setWarpSelection({
        step: 'exit',
        entranceIndex: squareIndex,
        exitIndex: undefined,
        playerId: warpSelection.playerId,
      });
      return;
    }

    if (warpSelection.step === 'exit' && warpSelection.entranceIndex !== undefined) {
      soundFX.tap(settings.soundEnabled);
      setWarpSelection({
        step: 'confirm',
        entranceIndex: warpSelection.entranceIndex,
        exitIndex: squareIndex,
        playerId: warpSelection.playerId,
      });
    }
  };

  const handleConfirmWarpTunnel = () => {
    if (
      !warpSelection ||
      warpSelection.step !== 'confirm' ||
      warpSelection.entranceIndex === undefined ||
      warpSelection.exitIndex === undefined ||
      !currentPlayer
    ) {
      return;
    }
    const creatorColor = getColorById(currentPlayer.colorId);
    const newTunnel: WarpTunnel = {
      id: `warp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fromIndex: warpSelection.entranceIndex,
      toIndex: warpSelection.exitIndex,
      creatorId: currentPlayer.id,
      colorHex: creatorColor.hex,
    };
    const willRemoveOld =
      !warpTunnels.some((w) => w.fromIndex === newTunnel.fromIndex) &&
      warpTunnels.length >= maxWarpTunnels;
    const updatedPlayers = players.map((p, i) =>
      i === currentPlayerIndex
        ? { ...p, items: consumeOneItem(p.items, 'warp_pickaxe') }
        : p
    );
    setPlayers(updatedPlayers);
    setWarpTunnels((prev) => {
      const withoutSameEntrance = prev.filter(
        (w) => w.fromIndex !== newTunnel.fromIndex
      );
      const next = [...withoutSameEntrance, newTunnel];
      return next.length > maxWarpTunnels
        ? next.slice(next.length - maxWarpTunnels)
        : next;
    });
    setItemUsedThisTurn(true);
    setWarpSelection(null);
    setFocusTrigger((n) => n + 1);
    soundFX.warp(settings.soundEnabled);
    triggerEffect(
      {
        kind: 'warp',
        emoji: '⛏️',
        label: 'ワープトンネル かんせい！',
        sublabel: willRemoveOld
          ? `${newTunnel.fromIndex}→${newTunnel.toIndex}マス（ふるいのを けしたよ）`
          : `${newTunnel.fromIndex}マス → ${newTunnel.toIndex}マス`,
        confetti: true,
        speedLines: true,
      },
      1550
    );
  };

  const handleSelectRoadblockSquare = (squareIndex: number) => {
    if (!roadblockSelection || !currentPlayer) return;
    if (roadblockSelection.step === 'select') {
      soundFX.tap(settings.soundEnabled);
      setRoadblockSelection({
        step: 'confirm',
        squareIndex,
        playerId: roadblockSelection.playerId,
      });
    }
  };

  const handleConfirmRoadblock = () => {
    if (
      !roadblockSelection ||
      roadblockSelection.step !== 'confirm' ||
      roadblockSelection.squareIndex === undefined ||
      !currentPlayer
    ) {
      return;
    }
    const creatorColor = getColorById(currentPlayer.colorId);
    const sqIdx = roadblockSelection.squareIndex;
    const newRb: Roadblock = {
      id: `rb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      squareIndex: sqIdx,
      creatorId: currentPlayer.id,
      colorHex: creatorColor.hex,
    };
    const updatedPlayers = players.map((p, i) =>
      i === currentPlayerIndex
        ? { ...p, items: consumeOneItem(p.items, 'roadblock') }
        : p
    );
    setPlayers(updatedPlayers);
    setRoadblocks((prev) => [...prev, newRb]);
    setItemUsedThisTurn(true);
    setRoadblockSelection(null);
    setFocusTrigger((n) => n + 1);
    soundFX.roadblockPlace(settings.soundEnabled);
    triggerEffect(
      {
        kind: 'roadblock',
        emoji: '🚧',
        label: '行き止まり せっち！',
        sublabel: `${sqIdx}マスに 通行止めを おいたよ！`,
        speedLines: true,
      },
      1400
    );
  };

  const handleSelectPuddleSquare = (squareIndex: number) => {
    if (!puddleSelection || !currentPlayer) return;
    if (puddleSelection.step === 'select') {
      soundFX.tap(settings.soundEnabled);
      setPuddleSelection({
        step: 'confirm',
        squareIndex,
        playerId: puddleSelection.playerId,
      });
    }
  };

  const handleConfirmPuddle = () => {
    if (
      !puddleSelection ||
      puddleSelection.step !== 'confirm' ||
      puddleSelection.squareIndex === undefined ||
      !currentPlayer
    ) {
      return;
    }
    const creatorColor = getColorById(currentPlayer.colorId);
    const sqIdx = puddleSelection.squareIndex;
    const newPd: Puddle = {
      id: `pd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      squareIndex: sqIdx,
      creatorId: currentPlayer.id,
      colorHex: creatorColor.hex,
    };
    const updatedPlayers = players.map((p, i) =>
      i === currentPlayerIndex
        ? { ...p, items: consumeOneItem(p.items, 'puddle') }
        : p
    );
    setPlayers(updatedPlayers);
    setPuddles((prev) => [...prev, newPd]);
    setItemUsedThisTurn(true);
    setPuddleSelection(null);
    setFocusTrigger((n) => n + 1);
    soundFX.puddlePlace(settings.soundEnabled);
    triggerEffect(
      {
        kind: 'puddle',
        emoji: '💦',
        label: '水たまり せっち！',
        sublabel: `${sqIdx}マスに おいたよ！（とまると 2かい おやすみ）`,
        speedLines: true,
      },
      1400
    );
  };

  const handleBallHitTarget = useCallback(
    (targetId: string) => {
      if (ballProcessedIdsRef.current.has(targetId)) return;
      ballProcessedIdsRef.current.add(targetId);

      const list = ballPlayersRef.current;
      const targetIdx = list.findIndex((p) => p.id === targetId);
      if (targetIdx === -1) return;
      const target = list[targetIdx];
      let blockedByCharm = false;
      let charmBroke = false;
      let toPos = target.position;

      let nextList: PlayerState[];
      if ((isJapanTour || target.position > 0) && target.items.includes('charm')) {
        blockedByCharm = true;
        const res = consumeOneCharmCharge(target);
        charmBroke = res.broke;
        nextList = list.map((p, i) => (i === targetIdx ? res.player : p));
        soundFX.charm(settings.soundEnabled);
      } else {
        toPos = isJapanTour
          ? ((target.position - 7) % board.length + board.length) % board.length
          : Math.max(0, target.position - 7);
        nextList = list.map((p, i) =>
          i === targetIdx ? { ...p, position: toPos } : p
        );
        soundFX.ballHit(settings.soundEnabled);
        setKnockedPlayerIds((prev) =>
          prev.includes(targetId) ? prev : [...prev, targetId]
        );
        schedule(() => {
          setKnockedPlayerIds((prev) => prev.filter((id) => id !== targetId));
        }, 640);
      }

      ballPlayersRef.current = nextList;
      setPlayers(nextList);
      triggerShake();
      setBallAnim((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          hitPlayerIds: prev.hitPlayerIds.includes(targetId)
            ? prev.hitPlayerIds
            : [...prev.hitPlayerIds, targetId],
          targets: prev.targets.map((t) =>
            t.playerId === targetId
              ? { ...t, toPos, blockedByCharm, charmBroke }
              : t
          ),
        };
      });
    },
    [schedule, settings.soundEnabled, triggerShake, isJapanTour, board.length]
  );

  const handleBallAnimComplete = useCallback(() => {
    setBallAnim(null);
    ballProcessedIdsRef.current.clear();
    setTurnPhase('IDLE');
    setFocusTrigger((n) => n + 1);
  }, []);

  const activeColor = currentPlayer
    ? getColorById(currentPlayer.colorId)
    : PLAYER_COLORS[0];
  const activeChar = currentPlayer
    ? getCharacterById(currentPlayer.characterId)
    : CHARACTER_DATA[0];
  const isCurrentMasterDice = Boolean(currentPlayer?.masterDicePending);
  const effectiveDiceMultiplier = isCurrentMasterDice ? 5 : activeDiceMultiplier;
  const activeStarAuraPlayerId =
    starMovePlayerId ?? (activeStarBonus && currentPlayer ? currentPlayer.id : null);

  /* ===== SETUP SCREEN ===== */
  if (screen === 'SETUP') {
    return (
      <>
        <SetupScreen
          players={playerConfigs}
          settings={settings}
          savedGame={savedGame}
          winRecords={winRecords}
          onChangePlayerCount={handleChangePlayerCount}
          onUpdatePlayer={handleUpdatePlayer}
          onSelectColorWithSwap={handleSelectColorWithSwap}
          onRandomizeAll={handleRandomizeAll}
          onUpdateSettings={handleUpdateSettings}
          onStartGame={() => startNewGame(playerConfigs, settings.courseId)}
          onResumeGame={handleResumeSavedGame}
          onDiscardSavedGame={handleDiscardSavedGame}
          onClearRecords={() => {
            clearWinRecords();
            setWinRecords([]);
          }}
        />
        {!isOnline && (
          <div className="fixed bottom-16 sm:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-lg">
            <WifiOff className="w-3.5 h-3.5" />
            <span>オフラインで あそべるよ</span>
          </div>
        )}
      </>
    );
  }

  /* ===== RESULT SCREEN ===== */
  if (screen === 'RESULT') {
    return (
      <ResultScreen
        players={players}
        totalSquares={board.length}
        roundNumber={roundNumber}
        isJapanTour={isJapanTour}
        japanRequiredPrefectures={japanRequiredPrefectures}
        onPlayAgain={() => startNewGame(playerConfigs, settings.courseId)}
        onBackToSetup={() => {
          soundFX.tap(settings.soundEnabled);
          setScreen('SETUP');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  /* ===== PLAYING SCREEN (Full-bleed Google Maps style) ===== */
  return (
    <div
      className={`fixed inset-0 w-full h-[100dvh] overflow-hidden ${
        isJapanTour ? 'bg-[#58B0E6]' : 'bg-[#F7F0DD]'
      }`}
    >
      {/* Full-bleed borderless winding map */}
      <GameBoard
        board={board}
        players={players}
        warpTunnels={warpTunnels}
        isJapanTour={isJapanTour}
        japanStartIndex={japanStartIndex}
        japanGoalIndex={japanGoalIndex}
        japanRequiredPrefectures={japanRequiredPrefectures}
        warpSelection={warpSelection}
        onSelectWarpSquare={handleSelectWarpSquare}
        roadblocks={roadblocks}
        roadblockSelection={roadblockSelection}
        onSelectRoadblockSquare={handleSelectRoadblockSquare}
        puddles={puddles}
        puddleSelection={puddleSelection}
        onSelectPuddleSquare={handleSelectPuddleSquare}
        ballAnim={ballAnim}
        onBallHitTarget={handleBallHitTarget}
        onBallAnimComplete={handleBallAnimComplete}
        rocketAnim={rocketAnim}
        bombExplosionAnim={bombExplosionAnim}
        starActivePlayerId={activeStarAuraPlayerId}
        knockedPlayerIds={knockedPlayerIds}
        currentPlayerId={currentPlayer?.id ?? ''}
        highlightedPlayerId={highlightedPlayerId}
        isIntroOverview={isIntroOverview}
        onSkipIntroOverview={(focusActive = true) => {
          setIsIntroOverview(false);
          if (focusActive) {
            setFocusTrigger((n) => n + 1);
          }
        }}
        focusTrigger={focusTrigger}
        shakeId={shakeId}
        onClearHighlight={() => setHighlightedPlayerId(null)}
        onOpenSettings={() => {
          soundFX.tap(settings.soundEnabled);
          setShowQuitConfirm(true);
        }}
        onSelectSquare={(sq) => {
          soundFX.tap(settings.soundEnabled);
          setSelectedSquareInfo(sq);
        }}
        onSelectPlayer={(playerId) => {
          soundFX.tap(settings.soundEnabled);
          setHighlightedPlayerId((prev) =>
            prev === playerId ? null : playerId
          );
        }}
      />

      {/* Top Banner: Warp Selection Mode Header OR Top-3 Medal Ranking Bar */}
      {warpSelection && currentPlayer ? (
        <div
          className="pointer-events-none fixed z-40 flex justify-center"
          style={{
            top: 'max(0.65rem, env(safe-area-inset-top))',
            left: 'max(0.75rem, env(safe-area-inset-left))',
            right: 'calc(max(0.75rem, env(safe-area-inset-right)) + 52px)',
          }}
        >
          <div
            className="pointer-events-auto inline-flex items-center gap-2.5 px-4 sm:px-6 py-2 sm:py-2.5 rounded-3xl border-[3px] shadow-[0_6px_20px_rgba(40,32,20,0.24)] animate-modal-pop max-w-full"
            style={{
              backgroundColor:
                warpSelection.step === 'entrance'
                  ? '#FDF4FF'
                  : warpSelection.step === 'exit'
                  ? '#F0F9FF'
                  : '#FFFBEB',
              borderColor:
                warpSelection.step === 'entrance'
                  ? '#C026D3'
                  : warpSelection.step === 'exit'
                  ? '#0284C7'
                  : '#D97706',
            }}
          >
            <span className="text-xl sm:text-2xl leading-none shrink-0" aria-hidden="true">
              {warpSelection.step === 'entrance'
                ? '🟣'
                : warpSelection.step === 'exit'
                ? '🔵'
                : '⛏️'}
            </span>
            <div className="min-w-0">
              <p
                className="text-sm sm:text-lg font-extrabold leading-tight truncate"
                style={{
                  color:
                    warpSelection.step === 'entrance'
                      ? '#701A75'
                      : warpSelection.step === 'exit'
                      ? '#0C4A6E'
                      : '#78350F',
                }}
              >
                {warpSelection.step === 'entrance'
                  ? '入口（いりぐち）は どこにする？'
                  : warpSelection.step === 'exit'
                  ? '出口（でぐち）は どこにする？'
                  : 'これで トンネルを ほる？'}
              </p>
              <p
                className="text-[11px] sm:text-xs font-bold opacity-85 truncate"
                style={{
                  color:
                    warpSelection.step === 'entrance'
                      ? '#86198F'
                      : warpSelection.step === 'exit'
                      ? '#075985'
                      : '#92400E',
                }}
              >
                {warpSelection.step === 'entrance'
                  ? `ひかってる マスをタップ！（${minWarpEntranceIndex}マス〜${goalIndex - 1}マス）`
                  : warpSelection.step === 'exit'
                  ? 'ひかってる マスをタップ！（ゴールから7マス以上はなれたマス）'
                  : `${warpSelection.entranceIndex}マス → ${warpSelection.exitIndex}マス`}
              </p>
            </div>
          </div>
        </div>
      ) : roadblockSelection && currentPlayer ? (
        <div
          className="pointer-events-none fixed z-40 flex justify-center"
          style={{
            top: 'max(0.65rem, env(safe-area-inset-top))',
            left: 'max(0.75rem, env(safe-area-inset-left))',
            right: 'calc(max(0.75rem, env(safe-area-inset-right)) + 52px)',
          }}
        >
          <div
            className="pointer-events-auto inline-flex items-center gap-2.5 px-4 sm:px-6 py-2 sm:py-2.5 rounded-3xl border-[3px] shadow-[0_6px_20px_rgba(40,32,20,0.24)] animate-modal-pop max-w-full"
            style={{
              backgroundColor:
                roadblockSelection.step === 'select' ? '#FFF7ED' : '#FFFBEB',
              borderColor:
                roadblockSelection.step === 'select' ? '#EA580C' : '#D97706',
            }}
          >
            <span className="text-xl sm:text-2xl leading-none shrink-0" aria-hidden="true">
              🚧
            </span>
            <div className="min-w-0">
              <p className="text-sm sm:text-lg font-extrabold leading-tight truncate text-[#7C2D12]">
                {roadblockSelection.step === 'select'
                  ? '行き止まりを どこに おく？'
                  : 'ここに 行き止まりを おく？'}
              </p>
              <p className="text-[11px] sm:text-xs font-bold opacity-85 truncate text-[#9A3412]">
                {roadblockSelection.step === 'select'
                  ? 'ひかってる マスをタップ！まえに すすむ人を 1どだけ ストップ！'
                  : `${roadblockSelection.squareIndex}マス に せっち`}
              </p>
            </div>
          </div>
        </div>
      ) : puddleSelection && currentPlayer ? (
        <div
          className="pointer-events-none fixed z-40 flex justify-center"
          style={{
            top: 'max(0.65rem, env(safe-area-inset-top))',
            left: 'max(0.75rem, env(safe-area-inset-left))',
            right: 'calc(max(0.75rem, env(safe-area-inset-right)) + 52px)',
          }}
        >
          <div
            className="pointer-events-auto inline-flex items-center gap-2.5 px-4 sm:px-6 py-2 sm:py-2.5 rounded-3xl border-[3px] shadow-[0_6px_20px_rgba(40,32,20,0.24)] animate-modal-pop max-w-full"
            style={{
              backgroundColor:
                puddleSelection.step === 'select' ? '#F0F9FF' : '#E0F2FE',
              borderColor:
                puddleSelection.step === 'select' ? '#0284C7' : '#0369A1',
            }}
          >
            <span className="text-xl sm:text-2xl leading-none shrink-0" aria-hidden="true">
              💦
            </span>
            <div className="min-w-0">
              <p className="text-sm sm:text-lg font-extrabold leading-tight truncate text-[#0C4A6E]">
                {puddleSelection.step === 'select'
                  ? '水たまりを どこに おく？'
                  : 'ここに 水たまりを おく？'}
              </p>
              <p className="text-[11px] sm:text-xs font-bold opacity-85 truncate text-[#075985]">
                {puddleSelection.step === 'select'
                  ? 'ひかってる マスをタップ！とまった 人は 2かい おやすみ！'
                  : `${puddleSelection.squareIndex}マス に せっち`}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="pointer-events-none fixed z-30 flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar"
          style={{
            top: 'max(0.65rem, env(safe-area-inset-top))',
            left: 'max(0.75rem, env(safe-area-inset-left))',
            right: 'calc(max(0.75rem, env(safe-area-inset-right)) + 52px)',
          }}
        >
          {sortedForRanking.slice(0, 3).map((p, idx) => {
            const rank = p.finishedRank ?? idx + 1;
            const c = getColorById(p.colorId);
            const medal =
              rank === 1
                ? { emoji: '🥇', bg: '#FFFBEB', border: '#D97706', text: '#78350F' }
                : rank === 2
                ? { emoji: '🥈', bg: '#F8FAFC', border: '#64748B', text: '#334155' }
                : { emoji: '🥉', bg: '#FFF7ED', border: '#C2410C', text: '#7C2D12' };
            const isHl = highlightedPlayerId === p.id;

            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  soundFX.tap(settings.soundEnabled);
                  setHighlightedPlayerId((prev) => (prev === p.id ? null : p.id));
                }}
                className={`pointer-events-auto flex items-center gap-1.5 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-full border-2 shadow-[0_3px_10px_rgba(40,32,20,0.16)] shrink-0 transition-transform active:scale-95 ${
                  isHl ? 'ring-2 ring-sky-400 scale-105' : ''
                }`}
                style={{
                  backgroundColor: medal.bg,
                  borderColor: medal.border,
                }}
              >
                <span className="text-sm sm:text-base leading-none" aria-label={`${rank}位`}>
                  {medal.emoji}
                </span>
                <span
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white border-2 flex items-center justify-center shrink-0"
                  style={{ borderColor: c.hex, backgroundColor: c.softBg }}
                >
                  <CharacterAvatar characterId={p.characterId} size={20} />
                </span>
                <span
                  className="text-[11px] sm:text-xs font-extrabold truncate max-w-[46px] sm:max-w-[78px]"
                  style={{ color: medal.text }}
                >
                  {p.name}
                </span>
                <span
                  className="font-num text-[10px] sm:text-xs font-extrabold opacity-90 shrink-0 whitespace-nowrap"
                  style={{ color: medal.text }}
                >
                  {p.finishedRank
                    ? 'ゴール'
                    : isJapanTour
                    ? `🗾${p.clearedPrefectures?.length ?? 0}/${japanRequiredPrefectures}`
                    : `あと${Math.max(0, goalIndex - p.position)}マス`}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Minimal Floating Square Detail Popover (below Top-3 bar, only when user taps a square) */}
      {selectedSquareInfo && (
        <div
          className="fixed z-30 max-w-[260px] sm:max-w-xs rounded-2xl bg-white/95 border-2 border-[#7B5E44] shadow-[0_6px_18px_rgba(60,42,24,0.2)] px-3.5 py-2.5 flex items-start gap-2.5 animate-modal-pop"
          style={{
            top: 'calc(max(0.65rem, env(safe-area-inset-top)) + 48px)',
            left: 'max(0.75rem, env(safe-area-inset-left))',
          }}
        >
          <span className="text-xl leading-none shrink-0 mt-0.5" aria-hidden="true">
            {selectedSquareInfo.emoji}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold text-[#3E2F21]">
              {selectedSquareInfo.type === 'prefecture' ? (
                <>
                  <RubyText
                    text={withInlineKana(
                      selectedSquareInfo.prefectureName ?? selectedSquareInfo.title,
                      selectedSquareInfo.prefectureCode !== undefined
                        ? JAPAN_PREFECTURE_MAP[selectedSquareInfo.prefectureCode]?.kana
                        : undefined
                    )}
                  />
                  {selectedSquareInfo.capitalName ? (
                    <>
                      {'（'}
                      <RubyText
                        text={withInlineKana(
                          selectedSquareInfo.capitalName,
                          selectedSquareInfo.prefectureCode !== undefined
                            ? JAPAN_PREFECTURE_MAP[selectedSquareInfo.prefectureCode]
                                ?.capitalKana
                            : undefined
                        )}
                      />
                      {'）'}
                    </>
                  ) : null}
                </>
              ) : selectedSquareInfo.type === 'start' ? (
                'スタート'
              ) : selectedSquareInfo.type === 'goal' ? (
                'ゴール'
              ) : isJapanTour ? (
                <RubyText text={selectedSquareInfo.title} />
              ) : (
                `${selectedSquareInfo.index}マス · ${selectedSquareInfo.title}`
              )}
            </p>
            <p className="mt-0.5 text-[11px] font-bold text-[#6F533B] leading-snug">
              {isJapanTour ? (
                <RubyText text={selectedSquareInfo.description} />
              ) : (
                selectedSquareInfo.description
              )}
            </p>
            {isJapanTour &&
              selectedSquareInfo.type === 'prefecture' &&
              selectedSquareInfo.prefectureCode !== undefined &&
              currentPlayer && (
                <p
                  className={`mt-1 text-[11px] font-extrabold ${
                    (currentPlayer.clearedPrefectures ?? []).includes(
                      selectedSquareInfo.prefectureCode
                    )
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {(currentPlayer.clearedPrefectures ?? []).includes(
                    selectedSquareInfo.prefectureCode
                  )
                    ? '✓ クリアずみ！'
                    : 'まだ クリアしてないよ'}
                  {selectedSquareInfo.index === japanGoalIndex &&
                  selectedSquareInfo.index === japanStartIndex
                    ? ' · 🚩スタート＆ゴール'
                    : selectedSquareInfo.index === japanGoalIndex
                    ? ' · 🏁ゴール地点'
                    : selectedSquareInfo.index === japanStartIndex
                    ? ' · 🚩スタート地点'
                    : ''}
                </p>
              )}
          </div>
          <button
            type="button"
            onClick={() => setSelectedSquareInfo(null)}
            className="p-1 rounded-lg hover:bg-[#F7F0DD] shrink-0"
            aria-label="とじる"
          >
            <X className="w-4 h-4 text-[#6F533B]" />
          </button>
        </div>
      )}

      {/* Warp Tunnel Selection / Confirmation Bottom Bar */}
      {warpSelection && currentPlayer && (
        <div
          className="fixed inset-x-0 z-[35] pointer-events-none flex justify-center"
          style={{
            bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
        >
          <div
            className="pointer-events-auto w-full max-w-lg rounded-3xl px-3.5 sm:px-4 py-2.5 sm:py-3 border-[3px] shadow-[0_8px_24px_rgba(40,32,20,0.28)] flex flex-col gap-2 animate-modal-pop"
            style={{
              backgroundColor:
                warpSelection.step === 'confirm' ? '#FFFBEB' : '#F5F3FF',
              borderColor: activeColor.hex,
            }}
          >
            {warpSelection.step === 'confirm' ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-extrabold text-[#78350F] flex items-center gap-1.5">
                    <span aria-hidden="true">⛏️</span>
                    <span>
                      {warpSelection.entranceIndex}マス → {warpSelection.exitIndex}マス で トンネルを ほる？
                    </span>
                  </p>
                  {warpTunnels.length >= maxWarpTunnels && (
                    <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-300 whitespace-nowrap">
                      ふるいの1つが きえるよ
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap(settings.soundEnabled);
                      setWarpSelection({
                        step: 'entrance',
                        playerId: warpSelection.playerId,
                      });
                    }}
                    className="flex-1 py-2.5 px-3 rounded-2xl bg-white border-2 border-[#D5DEC6] text-xs sm:text-sm font-extrabold text-[#3F4636] hover:bg-[#F3F7EC] whitespace-nowrap"
                  >
                    かんがえなおす
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmWarpTunnel}
                    className="flex-[1.3] py-2.5 px-4 rounded-2xl toy-btn-primary text-xs sm:text-sm font-extrabold whitespace-nowrap"
                  >
                    OK！ほる！
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap(settings.soundEnabled);
                      setWarpSelection(null);
                      setFocusTrigger((n) => n + 1);
                    }}
                    className="py-2.5 px-3 rounded-2xl bg-white/80 border border-black/15 text-xs font-bold text-[#5C6154] hover:bg-white whitespace-nowrap shrink-0"
                  >
                    やめる
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-purple-950 truncate">
                    {warpSelection.step === 'entrance'
                      ? `いまの トンネル：${warpTunnels.length} / ${maxWarpTunnels}`
                      : `えらんだ 入口：${warpSelection.entranceIndex}マス`}
                  </p>
                  {warpTunnels.length >= maxWarpTunnels && (
                    <p className="text-[11px] font-bold text-rose-700 leading-tight mt-0.5">
                      ※つくると いちばん ふるい トンネルが きえるよ
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {warpSelection.step === 'exit' && (
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.tap(settings.soundEnabled);
                        setWarpSelection({
                          step: 'entrance',
                          playerId: warpSelection.playerId,
                        });
                      }}
                      className="px-3 py-2 rounded-2xl bg-white border-2 border-fuchsia-300 text-xs font-extrabold text-fuchsia-800 whitespace-nowrap hover:bg-fuchsia-50"
                    >
                      かんがえなおす
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap(settings.soundEnabled);
                      setWarpSelection(null);
                      setFocusTrigger((n) => n + 1);
                    }}
                    className="px-3.5 py-2 rounded-2xl bg-white border-2 border-purple-300 text-xs font-extrabold text-purple-900 whitespace-nowrap hover:bg-purple-50"
                  >
                    やめる
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Roadblock Selection / Confirmation Bottom Bar */}
      {roadblockSelection && currentPlayer && (
        <div
          className="fixed inset-x-0 z-[35] pointer-events-none flex justify-center"
          style={{
            bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
        >
          <div
            className="pointer-events-auto w-full max-w-lg rounded-3xl px-3.5 sm:px-4 py-2.5 sm:py-3 border-[3px] shadow-[0_8px_24px_rgba(40,32,20,0.28)] flex flex-col gap-2 animate-modal-pop"
            style={{
              backgroundColor: '#FFFBEB',
              borderColor: '#EA580C',
            }}
          >
            {roadblockSelection.step === 'confirm' ? (
              <>
                <p className="text-xs sm:text-sm font-extrabold text-[#7C2D12] flex items-center gap-1.5">
                  <span aria-hidden="true">🚧</span>
                  <span>{roadblockSelection.squareIndex}マスに 行き止まりを おく？</span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap(settings.soundEnabled);
                      setRoadblockSelection({
                        step: 'select',
                        playerId: roadblockSelection.playerId,
                      });
                    }}
                    className="flex-1 py-2.5 px-3 rounded-2xl bg-white border-2 border-[#D5DEC6] text-xs sm:text-sm font-extrabold text-[#3F4636] hover:bg-[#F3F7EC] whitespace-nowrap"
                  >
                    かんがえなおす
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmRoadblock}
                    className="flex-[1.3] py-2.5 px-4 rounded-2xl toy-btn-primary text-xs sm:text-sm font-extrabold whitespace-nowrap"
                  >
                    OK！おく！
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap(settings.soundEnabled);
                      setRoadblockSelection(null);
                      setFocusTrigger((n) => n + 1);
                    }}
                    className="py-2.5 px-3 rounded-2xl bg-white/80 border border-black/15 text-xs font-bold text-[#5C6154] hover:bg-white whitespace-nowrap shrink-0"
                  >
                    やめる
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-2.5">
                <p className="text-xs sm:text-sm font-extrabold text-[#7C2D12] truncate">
                  いまの 行き止まり：{roadblocks.length}こ
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap(settings.soundEnabled);
                    setRoadblockSelection(null);
                    setFocusTrigger((n) => n + 1);
                  }}
                  className="px-3.5 py-2 rounded-2xl bg-white border-2 border-orange-300 text-xs font-extrabold text-orange-900 whitespace-nowrap hover:bg-orange-50"
                >
                  やめる
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Puddle Selection / Confirmation Bottom Bar */}
      {puddleSelection && currentPlayer && (
        <div
          className="fixed inset-x-0 z-[35] pointer-events-none flex justify-center"
          style={{
            bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
        >
          <div
            className="pointer-events-auto w-full max-w-lg rounded-3xl px-3.5 sm:px-4 py-2.5 sm:py-3 border-[3px] shadow-[0_8px_24px_rgba(40,32,20,0.28)] flex flex-col gap-2 animate-modal-pop"
            style={{
              backgroundColor: '#F0F9FF',
              borderColor: '#0284C7',
            }}
          >
            {puddleSelection.step === 'confirm' ? (
              <>
                <p className="text-xs sm:text-sm font-extrabold text-[#0C4A6E] flex items-center gap-1.5">
                  <span aria-hidden="true">💦</span>
                  <span>{puddleSelection.squareIndex}マスに 水たまりを おく？</span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap(settings.soundEnabled);
                      setPuddleSelection({
                        step: 'select',
                        playerId: puddleSelection.playerId,
                      });
                    }}
                    className="flex-1 py-2.5 px-3 rounded-2xl bg-white border-2 border-[#D5DEC6] text-xs sm:text-sm font-extrabold text-[#3F4636] hover:bg-[#F3F7EC] whitespace-nowrap"
                  >
                    かんがえなおす
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmPuddle}
                    className="flex-[1.3] py-2.5 px-4 rounded-2xl toy-btn-primary text-xs sm:text-sm font-extrabold whitespace-nowrap"
                  >
                    OK！おく！
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundFX.tap(settings.soundEnabled);
                      setPuddleSelection(null);
                      setFocusTrigger((n) => n + 1);
                    }}
                    className="py-2.5 px-3 rounded-2xl bg-white/80 border border-black/15 text-xs font-bold text-[#5C6154] hover:bg-white whitespace-nowrap shrink-0"
                  >
                    やめる
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-2.5">
                <p className="text-xs sm:text-sm font-extrabold text-[#0C4A6E] truncate">
                  いまの 水たまり：{puddles.length}こ
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap(settings.soundEnabled);
                    setPuddleSelection(null);
                    setFocusTrigger((n) => n + 1);
                  }}
                  className="px-3.5 py-2 rounded-2xl bg-white border-2 border-sky-300 text-xs font-extrabold text-sky-900 whitespace-nowrap hover:bg-sky-50"
                >
                  やめる
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Floating Active Player & Item / Dice Control Dock */}
      {currentPlayer && !warpSelection && !roadblockSelection && !puddleSelection && (
        <div
          className="fixed inset-x-0 z-30 pointer-events-none"
          style={{
            bottom: 'max(0.75rem, env(safe-area-inset-bottom))',
            paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
            paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
          }}
        >
          <div className="flex justify-center sm:justify-start lg:justify-center sm:pr-[188px] lg:pr-0">
            <div
              className="pointer-events-auto w-full max-w-lg lg:max-w-xl rounded-3xl px-2.5 py-2 sm:px-3.5 sm:py-2 [@media(max-height:500px)]:py-1.5 border-[3px] shadow-[0_8px_24px_rgba(40,32,20,0.24)] flex items-center justify-between gap-2 sm:gap-3"
              style={{
                backgroundColor: activeColor.softBg,
                borderColor: activeColor.hex,
              }}
            >
              {/* Active Player Summary */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
                <div
                  className="w-10 h-10 sm:w-12 sm:h-12 [@media(max-height:500px)]:w-9 [@media(max-height:500px)]:h-9 rounded-2xl bg-white border-[2.5px] flex items-center justify-center shrink-0 shadow-sm"
                  style={{ borderColor: activeColor.hex }}
                >
                  <CharacterAvatar characterId={activeChar.id} size={36} className="w-[82%] h-[82%]" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-base font-extrabold text-[#2A2B25] truncate leading-tight">
                    {currentPlayer.name}
                  </p>
                  <p className="font-num text-[10px] sm:text-xs font-bold text-[#5C6154] leading-tight mt-0.5 whitespace-nowrap">
                    {isJapanTour
                      ? `クリア: ${currentPlayer.clearedPrefectures?.length ?? 0} / ${japanRequiredPrefectures}都道府県`
                      : `あと ${Math.max(0, goalIndex - currentPlayer.position)}マス`}
                    {(currentPlayer.nextTurnBonusSteps ?? 0) > 0 && (
                      <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-500 text-emerald-800 text-[9px] font-black">
                        🎁+{currentPlayer.nextTurnBonusSteps}マス
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Action Buttons: Left = Item, Right = Dice */}
              <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                <div className="hidden md:flex items-center justify-center -my-3 mr-0.5">
                  <Dice3D
                    value={diceValue}
                    rolling={turnPhase === 'ROLLING'}
                    onClick={handleRollDice}
                    disabled={turnPhase !== 'IDLE' || Boolean(currentPlayer.activeRocket)}
                    size={40}
                    isGamble={activeGambleDice}
                    isMaster={isCurrentMasterDice}
                    isStar={activeStarBonus}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.tap(settings.soundEnabled);
                    setShowItemModal(true);
                  }}
                  disabled={turnPhase !== 'IDLE' || Boolean(currentPlayer.activeRocket)}
                  className="relative inline-flex items-center justify-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-2.5 sm:py-3 [@media(max-height:500px)]:py-2 rounded-2xl bg-[#FCE7F3] hover:bg-[#FBCFE8] border-2 border-[#EC4899] shadow-[0_4px_0_#BE185D] text-[#831843] text-xs sm:text-sm font-extrabold whitespace-nowrap active:translate-y-0.5 transition-all disabled:opacity-45"
                >
                  <Backpack className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  <span>アイテム</span>
                  {currentPlayer.items.length > 0 && (
                    <span className="font-num absolute -top-2 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#DB2777] text-white text-[10px] font-extrabold flex items-center justify-center border-2 border-white shadow-sm leading-none">
                      {currentPlayer.items.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleRollDice}
                  disabled={turnPhase !== 'IDLE' || Boolean(currentPlayer.activeRocket)}
                  className="relative inline-flex items-center justify-center gap-1 sm:gap-1.5 px-3 sm:px-5 py-2.5 sm:py-3 [@media(max-height:500px)]:py-2 rounded-2xl toy-btn-primary text-xs sm:text-base font-extrabold whitespace-nowrap"
                >
                  {(effectiveDiceMultiplier > 1 ||
                    activeGambleDice ||
                    activeStarBonus ||
                    (currentPlayer.reverseDiceTurns ?? 0) > 0) && (
                    <span
                      className={`font-num absolute -top-2.5 -left-1.5 px-1.5 py-0.5 rounded-full border-2 border-white text-[10px] font-black leading-none shadow-sm whitespace-nowrap ${
                        activeStarBonus
                          ? 'bg-gradient-to-r from-fuchsia-600 to-amber-500 text-white'
                          : isCurrentMasterDice
                          ? 'bg-cyan-600 text-yellow-200'
                          : (currentPlayer.reverseDiceTurns ?? 0) > 0
                          ? 'bg-indigo-600 text-white'
                          : 'bg-amber-400 text-[#78350F]'
                      }`}
                    >
                      {activeStarBonus
                        ? isCurrentMasterDice
                          ? '🌟5x+10!'
                          : '🌟+10!'
                        : isCurrentMasterDice
                        ? '💎5ばい!'
                        : (currentPlayer.reverseDiceTurns ?? 0) > 0
                        ? `⏪ぎゃく(${currentPlayer.reverseDiceTurns})`
                        : activeGambleDice
                        ? '🎰1か6!'
                        : `${effectiveDiceMultiplier}ばい!`}
                    </span>
                  )}
                  <Dices className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                  <span>
                    {currentPlayer.activeRocket
                      ? 'ひこう中'
                      : turnPhase === 'ROLLING'
                      ? 'コロコロ'
                      : turnPhase === 'MOVING'
                      ? 'いどう中'
                      : 'サイコロ'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bold Turn Cut-In Animation */}
      {cutInState && (
        <TurnCutIn
          player={cutInState.player}
          cutInId={cutInState.id}
          isBonus={cutInState.isBonus}
          rank={cutInState.rank}
          remainingSteps={cutInState.remainingSteps}
          japanProgress={
            isJapanTour
              ? {
                  cleared: cutInState.player.clearedPrefectures?.length ?? 0,
                  required: japanRequiredPrefectures,
                }
              : undefined
          }
          onDismiss={dismissCutIn}
        />
      )}

      {/* Celebratory / Dramatic Full-Screen Effects */}
      <GameEffectsOverlay effect={activeEffect} />

      {/* 3D Rolling Dice Across Board Overlay */}
      {currentPlayer && (
        <DiceRollOverlay
          visible={rollOverlayVisible}
          targetValue={diceValue}
          rollId={rollId}
          player={currentPlayer}
          landed={rollOverlayLanded}
          goalIndex={goalIndex}
          multiplier={rollOverlayMaster ? 5 : activeDiceMultiplier}
          isGamble={activeGambleDice}
          isReverse={rollOverlayReverse}
          isStar={rollOverlayStar}
          isMaster={rollOverlayMaster}
          quizBonusSteps={rollOverlayQuizBonus}
          isJapanTour={isJapanTour}
        />
      )}

      {/* Item Modal */}
      {showItemModal && currentPlayer && (
        <ItemModal
          player={currentPlayer}
          itemUsedThisTurn={itemUsedThisTurn}
          multiplierActive={effectiveDiceMultiplier}
          gambleActive={activeGambleDice}
          starActive={activeStarBonus}
          canUseWarp={canUseWarpPickaxe}
          canUseRoadblock={canUseRoadblock}
          canUsePuddle={canUsePuddle}
          hasGatherTargets={hasGatherTargets}
          hasPlayersAhead={hasPlayersAhead}
          onUseItem={handleUseItem}
          onClose={() => setShowItemModal(false)}
        />
      )}

      {/* Target Player Picker Modal (for reverse_dice / sleep_pillow) */}
      {targetItemMode && currentPlayer && (
        <TargetPlayerModal
          mode={targetItemMode}
          actor={currentPlayer}
          candidates={players.filter(
            (p) => p.id !== currentPlayer.id && p.finishedRank === null
          )}
          goalIndex={goalIndex}
          onSelectTarget={handleSelectTargetItem}
          onCancel={() => setTargetItemMode(null)}
        />
      )}

      {/* Event Modal */}
      {activeEvent && currentPlayer && (
        <EventModal
          event={activeEvent}
          player={currentPlayer}
          otherPlayers={players}
          onSelectQuizDifficulty={handleSelectQuizDifficulty}
          onAnswerQuiz={handleAnswerQuiz}
          onSelectSwapTarget={handleSelectSwapTarget}
          onSkipSwap={handleSkipSwap}
          onConfirmEvent={handleConfirmEvent}
        />
      )}

      {/* Goal Celebration Modal (when more players remain) */}
      {goalModalPlayer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm max-h-[92dvh] overflow-y-auto nice-scroll rounded-3xl board-card p-5 sm:p-6 text-center space-y-3 sm:space-y-4 animate-modal-pop">
            <div className="text-5xl leading-none" aria-hidden="true">
              {goalModalPlayer.finishedRank === 1 ? '👑' : '🎉'}
            </div>
            <div className="mx-auto w-24 h-24 rounded-3xl bg-white border-4 flex items-center justify-center shadow-sm"
              style={{ borderColor: getColorById(goalModalPlayer.colorId).hex }}
            >
              <CharacterAvatar
                characterId={goalModalPlayer.characterId}
                size={76}
              />
            </div>
            <div className="space-y-1">
              <p className="font-num text-xl font-extrabold text-amber-600">
                {goalModalPlayer.finishedRank}位で ゴール！
              </p>
              <h2 className="text-2xl font-extrabold text-[#2A2B25]">
                {goalModalPlayer.name} おめでとう！
              </h2>
            </div>
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleContinueAfterGoal}
                className="w-full py-3.5 rounded-2xl toy-btn-primary text-base font-extrabold"
              >
                つづけて みんなをおうえん！
              </button>
              <button
                type="button"
                onClick={() => finishGameAndShowResults(players)}
                className="w-full py-3 rounded-2xl bg-white border-2 border-[#D5DEC6] text-sm font-extrabold text-[#3F4636] hover:bg-[#F3F7EC] inline-flex items-center justify-center gap-1.5"
              >
                <Flag className="w-4 h-4" />
                <span>けっかを みる</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rankings Sheet (all screen sizes) */}
      {showPlayersSheet && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-3 sm:p-4"
          onClick={() => setShowPlayersSheet(false)}
        >
          <div
            className="w-full max-w-md max-h-[78dvh] flex flex-col rounded-3xl board-card overflow-hidden animate-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E2EBD4]">
              <h3 className="text-base font-extrabold text-[#2A2B25]">
                みんなの じゅんい（ラウンド {roundNumber}）
              </h3>
              <button
                type="button"
                onClick={() => setShowPlayersSheet(false)}
                aria-label="とじる"
                className="p-1.5 rounded-xl hover:bg-[#F3F7EC]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3.5 overflow-y-auto nice-scroll space-y-2">
              {sortedForRanking.map((p, idx) => {
                const c = getColorById(p.colorId);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      soundFX.tap(settings.soundEnabled);
                      setHighlightedPlayerId(p.id);
                      setShowPlayersSheet(false);
                    }}
                    className="w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-2xl bg-white hover:bg-[#FBF6E8] border border-[#E2EBD4] transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-num text-sm font-extrabold text-[#5C6154] w-6 text-center">
                        {p.finishedRank ? '👑' : idx + 1}
                      </span>
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center border-2 shrink-0"
                        style={{ backgroundColor: c.softBg, borderColor: c.hex }}
                      >
                        <CharacterAvatar characterId={p.characterId} size={28} />
                      </div>
                      <div className="min-w-0 text-left">
                        <p className="text-sm font-extrabold text-[#2A2B25] truncate">
                          {p.name}
                        </p>
                        <p className="text-[11px] font-bold text-[#7A7F72]">
                          {c.name}
                          {p.skipTurns > 0 ? ` · 💤おやすみ(${p.skipTurns})` : ''}
                          {(p.reverseDiceTurns ?? 0) > 0
                            ? ` · ⏪ぎゃく(${p.reverseDiceTurns})`
                            : ''}
                          {p.items.includes('charm') ? ' · 🧿おまもり' : ''}
                          {p.activeRocket
                            ? ` · 🚀あと${p.activeRocket.turnsLeft}`
                            : ''}
                          {(p.activeBombs?.length ?? 0) > 0
                            ? ` · 💣あと${Math.min(...(p.activeBombs ?? []).map((b) => b.turnsLeft))}`
                            : ''}
                          {p.masterDicePending ? ' · 💎マスター(5ばい)' : ''}
                        </p>
                      </div>
                    </div>
                    <span className="font-num text-xs font-extrabold text-[#3F4636] whitespace-nowrap">
                      {p.finishedRank
                        ? `${p.finishedRank}位!`
                        : isJapanTour
                        ? `🗾${p.clearedPrefectures?.length ?? 0}/${japanRequiredPrefectures}`
                        : `あと${Math.max(0, goalIndex - p.position)}マス`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal (opened from top-right gear button) */}
      {showQuitConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="せってい"
          onClick={() => setShowQuitConfirm(false)}
        >
          <div
            className="w-full max-w-sm max-h-[92dvh] overflow-y-auto nice-scroll rounded-3xl board-card p-5 sm:p-6 space-y-4 sm:space-y-5 animate-modal-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-[#2A2B25] flex items-center gap-2">
                <Settings className="w-5 h-5 text-[#7B5E44]" />
                <span>せってい</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowQuitConfirm(false)}
                aria-label="とじる"
                className="p-2 rounded-xl hover:bg-[#F3F7EC]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {/* Commentary Voice Toggle */}
              <button
                type="button"
                onClick={() =>
                  handleUpdateSettings({
                    commentaryEnabled: !settings.commentaryEnabled,
                  })
                }
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl border-2 font-extrabold text-sm transition-colors ${
                  settings.commentaryEnabled
                    ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#78350F]'
                    : 'bg-[#F3F4F6] border-[#D1D5DB] text-[#4B5563]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {settings.commentaryEnabled ? (
                    <Mic className="w-5 h-5" />
                  ) : (
                    <MicOff className="w-5 h-5" />
                  )}
                  <span>じっきょうボイス</span>
                </span>
                <span>{settings.commentaryEnabled ? 'オン' : 'オフ'}</span>
              </button>

              {/* Sound Toggle */}
              <button
                type="button"
                onClick={() =>
                  handleUpdateSettings({ soundEnabled: !settings.soundEnabled })
                }
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl border-2 font-extrabold text-sm transition-colors ${
                  settings.soundEnabled
                    ? 'bg-[#DCFCE7] border-[#22C55E] text-[#14532D]'
                    : 'bg-[#F3F4F6] border-[#D1D5DB] text-[#4B5563]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {settings.soundEnabled ? (
                    <Volume2 className="w-5 h-5" />
                  ) : (
                    <VolumeX className="w-5 h-5" />
                  )}
                  <span>サウンド（こうかおん）</span>
                </span>
                <span>{settings.soundEnabled ? 'オン' : 'オフ'}</span>
              </button>
            </div>

            <div className="flex justify-center empty:hidden">
              <PWAInstallButton />
            </div>

            <div className="space-y-2.5 pt-1 border-t border-[#E2EBD4]">
              <button
                type="button"
                onClick={() => {
                  setShowQuitConfirm(false);
                  setShowPlayersSheet(true);
                }}
                className="w-full py-3 rounded-2xl bg-[#FFFBEB] border-2 border-[#F59E0B] text-sm font-extrabold text-[#78350F] hover:bg-[#FEF3C7] inline-flex items-center justify-center gap-2"
              >
                <Trophy className="w-4 h-4 text-amber-600" />
                <span>ぜんいんの じゅんいを みる</span>
              </button>
              <button
                type="button"
                onClick={() => startNewGame(playerConfigs, settings.courseId)}
                className="w-full py-3 rounded-2xl toy-btn-sky text-sm font-extrabold inline-flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>さいしょから やりなおす</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  clearAllTimers();
                  commentary.stop();
                  setActiveEffect(null);
                  setWarpSelection(null);
                  setRoadblockSelection(null);
                  setPuddleSelection(null);
                  setShowItemModal(false);
                  setTargetItemMode(null);
                  setRocketAnim(null);
                  setBombExplosionAnim(null);
                  setBallAnim(null);
                  ballProcessedIdsRef.current.clear();
                  setActiveDiceMultiplier(1);
                  setActiveGambleDice(false);
                  setActiveStarBonus(false);
                  setStarMovePlayerId(null);
                  setKnockedPlayerIds([]);
                  setRollOverlayReverse(false);
                  setRollOverlayStar(false);
                  setRollOverlayMaster(false);
                  setItemUsedThisTurn(false);
                  setShowQuitConfirm(false);
                  setSavedGame(loadActiveGame());
                  setScreen('SETUP');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="w-full py-3 rounded-2xl bg-white border-2 border-[#D5DEC6] text-sm font-extrabold text-[#2A2B25] hover:bg-[#F3F7EC] inline-flex items-center justify-center gap-2"
              >
                <Home className="w-4 h-4" />
                <span>ホーム画面に もどる</span>
              </button>
              <button
                type="button"
                onClick={() => setShowQuitConfirm(false)}
                className="w-full py-2.5 rounded-2xl text-sm font-bold text-[#5C6154] hover:bg-stone-100"
              >
                ゲームをつづける
              </button>
            </div>
          </div>
        </div>
      )}

      {!isOnline && (
        <div
          className="fixed z-40 flex items-center gap-1.5 rounded-full bg-amber-600 px-3 py-1 text-xs font-bold text-white shadow-lg"
          style={{
            top: 'calc(max(0.65rem, env(safe-area-inset-top)) + 48px)',
            left: 'max(0.75rem, env(safe-area-inset-left))',
          }}
        >
          <WifiOff className="w-3.5 h-3.5" />
          <span>オフライン</span>
        </div>
      )}
    </div>
  );
}
