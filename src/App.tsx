import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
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
import { PWAInstallButton } from './components/PWAInstallButton';
import { ResultScreen } from './components/ResultScreen';
import { SetupScreen } from './components/SetupScreen';
import { TurnCutIn } from './components/TurnCutIn';
import {
  CHARACTER_DATA,
  GAME_CONFIG,
  PLAYER_COLORS,
  QUIZ_LIST,
  generateBoard,
  getCharacterById,
  getColorById,
} from './data/gameData';
import type {
  ActiveEventModal,
  AppScreen,
  BoardSquare,
  GameSettings,
  PlayerConfig,
  PlayerState,
  QuizDifficulty,
  SavedGameState,
  TurnPhase,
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
    name: `プレイヤー${index + 1}`,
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
  const [players, setPlayers] = useState<PlayerState[]>([]);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [roundNumber, setRoundNumber] = useState(1);
  const [finishCount, setFinishCount] = useState(0);
  const [diceValue, setDiceValue] = useState<number>(1);
  const [rollId, setRollId] = useState<number>(0);
  const [rollOverlayVisible, setRollOverlayVisible] = useState(false);
  const [rollOverlayLanded, setRollOverlayLanded] = useState(false);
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
  }, []);

  const triggerShake = useCallback(() => {
    setShakeId((n) => n + 1);
  }, []);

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
      currentPlayerIndex,
      roundNumber,
      finishCount,
      settings,
      lastDiceValue: diceValue,
      updatedAt: Date.now(),
    };
    saveActiveGame(state);
  }, [
    screen,
    players,
    board,
    currentPlayerIndex,
    roundNumber,
    finishCount,
    settings,
    diceValue,
  ]);

  const currentPlayer = players[currentPlayerIndex] ?? null;
  const goalIndex = Math.max(0, board.length - 1);

  const sortedForRanking = useMemo(() => {
    return [...players].sort((a, b) => {
      if (a.finishedRank !== null && b.finishedRank !== null) {
        return a.finishedRank - b.finishedRank;
      }
      if (a.finishedRank !== null) return -1;
      if (b.finishedRank !== null) return 1;
      return b.position - a.position;
    });
  }, [players]);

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
    setPlayerConfigs((prev) =>
      prev.map((p, i) => (i === index ? { ...p, ...patch } : p))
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
      const freshBoard = generateBoard(courseId);
      const freshPlayers: PlayerState[] = configs.map((c, idx) => ({
        ...c,
        name: c.name.trim() || `プレイヤー${idx + 1}`,
        position: 0,
        skipTurns: 0,
        extraRolls: 0,
        finishedRank: null,
        turnsTaken: 0,
        quizSolved: 0,
      }));
      setBoard(freshBoard);
      setPlayers(freshPlayers);
      setCurrentPlayerIndex(0);
      setRoundNumber(1);
      setFinishCount(0);
      setDiceValue(1);
      setTurnPhase('IDLE');
      setRollOverlayVisible(false);
      setRollOverlayLanded(false);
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
      const goalIdx = Math.max(0, freshBoard.length - 1);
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
    setPlayers(savedGame.players);
    setCurrentPlayerIndex(savedGame.currentPlayerIndex);
    setRoundNumber(savedGame.roundNumber);
    setFinishCount(savedGame.finishCount);
    setSettings({ ...savedGame.settings, exactGoal: true });
    setDiceValue(savedGame.lastDiceValue ?? 1);
    setTurnPhase('IDLE');
    setRollOverlayVisible(false);
    setRollOverlayLanded(false);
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
      suppressCutInVoice = false
    ) => {
      const remaining = updatedPlayers.filter((p) => p.finishedRank === null);
      if (remaining.length === 0) {
        finishGameAndShowResults(updatedPlayers);
        return;
      }

      const token = ++turnTokenRef.current;

      const executeSwitch = () => {
        if (token !== turnTokenRef.current) return;

        const computeRankAndSteps = (list: PlayerState[], player: PlayerState) => {
          const ordered = [...list].sort((a, b) => {
            if (a.finishedRank !== null && b.finishedRank !== null) {
              return a.finishedRank - b.finishedRank;
            }
            if (a.finishedRank !== null) return -1;
            if (b.finishedRank !== null) return 1;
            return b.position - a.position;
          });
          const rankIdx = ordered.findIndex((p) => p.id === player.id);
          return {
            rank: rankIdx >= 0 ? rankIdx + 1 : undefined,
            remainingSteps: Math.max(0, goalIndex - player.position),
          };
        };

        const active = updatedPlayers[currentPlayerIndex];
        if (stayedForBonus && active && active.finishedRank === null) {
          setHighlightedPlayerId(null);
          setFocusTrigger((n) => n + 1);
          setTurnPhase('IDLE');
          const meta = computeRankAndSteps(updatedPlayers, active);
          showTurnCutIn(active, true, false, meta.rank, meta.remainingSteps);
          return;
        }

        let workingPlayers = updatedPlayers;
        let idx = currentPlayerIndex;
        let roundsToAdd = 0;
        let someoneSkipped: string | null = null;

        // Loop to handle rest / skipTurns automatically with clear message
        for (let guard = 0; guard < workingPlayers.length * 2; guard++) {
          const { nextIndex, wrapped } = findNextPlayableIndex(workingPlayers, idx);
          if (wrapped) roundsToAdd += 1;
          idx = nextIndex;

          if (workingPlayers[idx].skipTurns > 0) {
            const skippedName = workingPlayers[idx].name;
            someoneSkipped = skippedName;
            workingPlayers = workingPlayers.map((p, i) =>
              i === idx ? { ...p, skipTurns: p.skipTurns - 1 } : p
            );
            setPlayers(workingPlayers);
            continue;
          }
          break;
        }

        if (roundsToAdd > 0) {
          setRoundNumber((r) => r + roundsToAdd);
        }
        setPlayers(workingPlayers);
        setCurrentPlayerIndex(idx);
        setHighlightedPlayerId(null);
        setFocusTrigger((n) => n + 1);
        setTurnPhase('IDLE');
        const meta = computeRankAndSteps(workingPlayers, workingPlayers[idx]);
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

      // 実況音声の再生中は次の人の番に切り替えず、言い終わってから切り替え
      if (commentary.isPlaying()) {
        setTurnPhase('MOVING');
        commentary.waitUntilIdle().then(executeSwitch);
      } else {
        executeSwitch();
      }
    },
    [
      currentPlayerIndex,
      finishGameAndShowResults,
      goalIndex,
      settings.commentaryEnabled,
      showTurnCutIn,
    ]
  );

  // Handle arriving on a square after movement finishes
  const handleLandOnSquare = useCallback(
    (updatedPlayers: PlayerState[], playerIndex: number, isFromEvent = false) => {
      const p = updatedPlayers[playerIndex];
      const square = board[p.position];
      if (!square) {
        advanceTurn(updatedPlayers);
        return;
      }

      // 現在のトップ（1位）判定（逆転実況用）
      const activeRankings = updatedPlayers
        .filter((pl) => pl.finishedRank === null)
        .sort((a, b) => b.position - a.position);
      const currentLeader = activeRankings[0] ?? null;
      const isLeadChange =
        updatedPlayers.length >= 2 &&
        currentLeader !== null &&
        currentLeader.id === p.id &&
        currentLeader.position > 0 &&
        prevLeaderIdRef.current !== null &&
        prevLeaderIdRef.current !== p.id &&
        !updatedPlayers.some((pl) => pl.finishedRank === 1);
      if (currentLeader && currentLeader.position > 0) {
        prevLeaderIdRef.current = currentLeader.id;
      }

      // Check GOAL
      if (p.position >= goalIndex) {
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

      // Don't chain nested events endlessly if moved by a previous event
      if (isFromEvent || square.type === 'normal' || square.type === 'start') {
        const remainingToGoal = goalIndex - p.position;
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
      if (square.type === 'quiz') {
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
      } else {
        soundFX.tap(settings.soundEnabled);
        setActiveEvent({ square, playerId: p.id });
      }
    },
    [
      board,
      goalIndex,
      advanceTurn,
      finishGameAndShowResults,
      triggerEffect,
      triggerShake,
      settings.soundEnabled,
      settings.commentaryEnabled,
    ]
  );

  // Step-by-step animated hopping move (ALWAYS enforces exact-goal bounce-back!)
  const movePlayerSteps = useCallback(
    (
      basePlayers: PlayerState[],
      playerIndex: number,
      delta: number,
      isFromEvent = false
    ) => {
      if (delta === 0) {
        handleLandOnSquare(basePlayers, playerIndex, isFromEvent);
        return;
      }

      setTurnPhase('MOVING');
      const startPos = basePlayers[playerIndex].position;
      const steps: { pos: number; isBounce: boolean }[] = [];
      let overshoot = 0;

      if (delta > 0) {
        if (startPos + delta > goalIndex) {
          // Exact goal bounce-back: ゴールまで進んでから、こえた分だけ折り返し！
          for (let s = startPos + 1; s <= goalIndex; s++) {
            steps.push({ pos: s, isBounce: false });
          }
          overshoot = startPos + delta - goalIndex;
          for (let b = 1; b <= overshoot; b++) {
            steps.push({ pos: Math.max(0, goalIndex - b), isBounce: true });
          }
        } else {
          const target = Math.min(goalIndex, startPos + delta);
          for (let p = startPos + 1; p <= target; p++) {
            steps.push({ pos: p, isBounce: false });
          }
        }
      } else {
        const target = Math.max(0, startPos + delta);
        for (let p = startPos - 1; p >= target; p--) {
          steps.push({ pos: p, isBounce: false });
        }
      }

      if (steps.length === 0) {
        handleLandOnSquare(basePlayers, playerIndex, isFromEvent);
        return;
      }

      const stepDelay = steps.length > 6 ? 210 : 260;
      let latestPlayers = basePlayers;
      let bounceNotified = false;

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
          latestPlayers = latestPlayers.map((pl, i) =>
            i === playerIndex ? { ...pl, position: step.pos } : pl
          );
          setPlayers(latestPlayers);
          if (idx === steps.length - 1) {
            schedule(() => {
              handleLandOnSquare(latestPlayers, playerIndex, isFromEvent);
            }, 240);
          }
        }, (idx + 1) * stepDelay);
      });
    },
    [
      goalIndex,
      handleLandOnSquare,
      schedule,
      triggerEffect,
      triggerShake,
      settings.soundEnabled,
      settings.commentaryEnabled,
    ]
  );

  // Roll Dice action with 3D rolling-across-the-board overlay
  const handleRollDice = useCallback(() => {
    if (turnPhase !== 'IDLE' || !currentPlayer) return;
    commentary.warmup();
    setIsIntroOverview(false);
    setTurnPhase('ROLLING');
    setHighlightedPlayerId(null);
    setSelectedSquareInfo(null);
    commentary.say(settings.commentaryEnabled, 'diceRoll', {
      name: currentPlayer.name,
    });

    const finalValue = Math.floor(Math.random() * 6) + 1;
    setDiceValue(finalValue);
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
      soundFX.diceLand(settings.soundEnabled, finalValue);
      if (finalValue === 6) {
        triggerShake();
      }
      commentary.say(
        settings.commentaryEnabled,
        finalValue >= 5 ? 'diceHigh' : finalValue >= 3 ? 'diceMid' : 'diceLow',
        { dice: finalValue, name: currentPlayer.name }
      );

      const incremented = players.map((p, i) =>
        i === currentPlayerIndex ? { ...p, turnsTaken: p.turnsTaken + 1 } : p
      );
      setPlayers(incremented);

      // 1) 結果を見せてオーバーレイを閉じる → まず現在地を中央に映す
      schedule(() => {
        setRollOverlayVisible(false);
        setRollOverlayLanded(false);
        setHighlightedPlayerId(null);
        setFocusTrigger((n) => n + 1);
        setTurnPhase('MOVING');
        // 2) カメラが中央に移動し終わってから、コマを1マスずつ進める（動きが混ざらない！）
        schedule(() => {
          movePlayerSteps(incremented, currentPlayerIndex, finalValue, false);
        }, 720);
      }, 650);
    }, 1060);
  }, [
    turnPhase,
    currentPlayer,
    players,
    currentPlayerIndex,
    settings.soundEnabled,
    settings.commentaryEnabled,
    goalIndex,
    movePlayerSteps,
    schedule,
    triggerShake,
  ]);

  // Space / Enter shortcut to roll dice on desktop
  useEffect(() => {
    if (screen !== 'PLAYING' || turnPhase !== 'IDLE') return;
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
  }, [screen, turnPhase, handleRollDice]);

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
      if (activeEvent.quiz.difficulty === 'hard') {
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
      movePlayerSteps(players, currentPlayerIndex, delta, true);
      return;
    }

    if (ev.square.type === 'bonus_roll') {
      advanceTurn(players, true);
      return;
    }

    if (ev.square.type === 'rest') {
      const updated = players.map((p, i) =>
        i === currentPlayerIndex ? { ...p, skipTurns: p.skipTurns + 1 } : p
      );
      setPlayers(updated);
      advanceTurn(updated, false);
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
    const updated = players.map((p, i) => {
      if (i === currentPlayerIndex) return { ...p, position: targetPos };
      if (i === targetIdx) return { ...p, position: myPos };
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
    advanceTurn(players, false);
  };

  const activeColor = currentPlayer
    ? getColorById(currentPlayer.colorId)
    : PLAYER_COLORS[0];
  const activeChar = currentPlayer
    ? getCharacterById(currentPlayer.characterId)
    : CHARACTER_DATA[0];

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
    <div className="fixed inset-0 w-full h-[100dvh] overflow-hidden bg-[#F7F0DD]">
      {/* Full-bleed borderless winding map */}
      <GameBoard
        board={board}
        players={players}
        currentPlayerId={currentPlayer?.id ?? ''}
        highlightedPlayerId={highlightedPlayerId}
        isIntroOverview={isIntroOverview}
        onSkipIntroOverview={() => {
          setIsIntroOverview(false);
          setFocusTrigger((n) => n + 1);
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

      {/* Top Horizontal Top-3 Medal Ranking Bar */}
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
                className="text-[11px] sm:text-xs font-extrabold truncate max-w-[54px] sm:max-w-[84px]"
                style={{ color: medal.text }}
              >
                {p.name}
              </span>
              <span
                className="font-num text-[10px] sm:text-xs font-extrabold opacity-80 shrink-0"
                style={{ color: medal.text }}
              >
                {p.finishedRank ? 'G' : p.position}
              </span>
            </button>
          );
        })}
      </div>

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
              {selectedSquareInfo.type === 'start'
                ? 'スタート'
                : selectedSquareInfo.type === 'goal'
                ? 'ゴール'
                : `${selectedSquareInfo.index}マス · ${selectedSquareInfo.title}`}
            </p>
            <p className="mt-0.5 text-[11px] font-bold text-[#6F533B] leading-snug">
              {selectedSquareInfo.description}
            </p>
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

      {/* Bottom Floating Active Player & Dice Control Dock */}
      {currentPlayer && (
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
              className="pointer-events-auto w-full max-w-md lg:max-w-lg rounded-3xl px-3 py-2 sm:px-3.5 sm:py-2 [@media(max-height:500px)]:py-1.5 border-[3px] shadow-[0_8px_24px_rgba(40,32,20,0.24)] flex items-center justify-between gap-2.5 sm:gap-3"
              style={{
                backgroundColor: activeColor.softBg,
                borderColor: activeColor.hex,
              }}
            >
              {/* Active Player Summary */}
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                <div
                  className="w-11 h-11 sm:w-12 sm:h-12 [@media(max-height:500px)]:w-10 [@media(max-height:500px)]:h-10 rounded-2xl bg-white border-[2.5px] flex items-center justify-center shrink-0 shadow-sm"
                  style={{ borderColor: activeColor.hex }}
                >
                  <CharacterAvatar characterId={activeChar.id} size={36} className="w-[82%] h-[82%]" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-extrabold text-[#2A2B25] truncate leading-tight">
                    {activeColor.symbol} {currentPlayer.name}
                  </p>
                  <p className="font-num text-[11px] sm:text-xs font-bold text-[#5C6154] leading-tight mt-0.5">
                    あと {Math.max(0, goalIndex - currentPlayer.position)}マス
                  </p>
                </div>
              </div>

              {/* Classic 3D Die + Roll Button */}
              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                <div className="hidden md:flex items-center justify-center -my-3 -mr-1">
                  <Dice3D
                    value={diceValue}
                    rolling={turnPhase === 'ROLLING'}
                    onClick={handleRollDice}
                    disabled={turnPhase !== 'IDLE'}
                    size={42}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleRollDice}
                  disabled={turnPhase !== 'IDLE'}
                  className="inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-2.5 sm:py-3 [@media(max-height:500px)]:py-2 rounded-2xl toy-btn-primary text-sm sm:text-base font-extrabold whitespace-nowrap"
                >
                  <Dices className="w-5 h-5 shrink-0" />
                  <span>
                    {turnPhase === 'ROLLING'
                      ? 'コロコロ'
                      : turnPhase === 'MOVING'
                      ? 'いどう中'
                      : 'サイコロ！'}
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
                          {c.symbol} {p.name}
                        </p>
                        <p className="text-[11px] font-bold text-[#7A7F72]">
                          {c.name}
                          {p.skipTurns > 0 ? ' · おやすみ中' : ''}
                        </p>
                      </div>
                    </div>
                    <span className="font-num text-xs font-extrabold text-[#3F4636] whitespace-nowrap">
                      {p.finishedRank
                        ? `${p.finishedRank}位!`
                        : `${p.position} / ${goalIndex}`}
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
