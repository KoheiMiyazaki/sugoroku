import { GAME_CONFIG } from '../data/gameData';
import type {
  GameSettings,
  PlayerConfig,
  SavedGameState,
  WinRecord,
} from '../types/game';

const KEYS = {
  players: `${GAME_CONFIG.storageKeyPrefix}players`,
  settings: `${GAME_CONFIG.storageKeyPrefix}settings`,
  activeGame: `${GAME_CONFIG.storageKeyPrefix}active_game`,
  records: `${GAME_CONFIG.storageKeyPrefix}win_records`,
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ストレージ容量超過やプライベートモード等は安全にスキップ
  }
}

export function loadPlayers(): PlayerConfig[] | null {
  const data = safeRead<PlayerConfig[] | null>(KEYS.players, null);
  if (!Array.isArray(data) || data.length === 0) return null;
  return data.map((p) => ({
    ...p,
    name: (p.name ?? '').slice(0, GAME_CONFIG.maxPlayerNameLength),
  }));
}

export function savePlayers(players: PlayerConfig[]): void {
  safeWrite(KEYS.players, players);
}

const GOAL_DEFAULT_V2_KEY = `${GAME_CONFIG.storageKeyPrefix}goal_default_v2`;
const RATIOS_DEFAULT_V2_KEY = `${GAME_CONFIG.storageKeyPrefix}ratios_default_v2`;

export function loadSettings(): GameSettings {
  const stored = safeRead<Partial<GameSettings>>(KEYS.settings, {});
  let exactGoal =
    typeof stored.exactGoal === 'boolean'
      ? stored.exactGoal
      : GAME_CONFIG.defaultSettings.exactGoal;
  let itemRatios = {
    ...GAME_CONFIG.defaultSettings.itemRatios,
    ...(stored.itemRatios ?? {}),
  };
  let squareRatios = {
    ...GAME_CONFIG.defaultSettings.squareRatios,
    ...(stored.squareRatios ?? {}),
  };

  // 旧バージョンでは exactGoal: true が強制保存されていたため、初回のみ新デフォルト(超えてもOK)へ移行
  try {
    if (!window.localStorage.getItem(GOAL_DEFAULT_V2_KEY)) {
      exactGoal = GAME_CONFIG.defaultSettings.exactGoal;
      window.localStorage.setItem(GOAL_DEFAULT_V2_KEY, '1');
    }
    // 旧デフォルトの出現比率が保存されている既存ユーザーを、初回のみ新しいおすすめ比率へ移行
    if (!window.localStorage.getItem(RATIOS_DEFAULT_V2_KEY)) {
      itemRatios = { ...GAME_CONFIG.defaultSettings.itemRatios };
      squareRatios = { ...GAME_CONFIG.defaultSettings.squareRatios };
      window.localStorage.setItem(RATIOS_DEFAULT_V2_KEY, '1');
    }
  } catch {
    // プライベートモード等はデフォルト値で安全に継続
  }

  return {
    ...GAME_CONFIG.defaultSettings,
    ...stored,
    commentaryEnabled: stored.commentaryEnabled ?? true,
    exactGoal,
    itemRatios,
    squareRatios,
    maxWarpTunnels:
      typeof stored.maxWarpTunnels === 'number' && Number.isFinite(stored.maxWarpTunnels)
        ? Math.max(1, Math.min(10, Math.round(stored.maxWarpTunnels)))
        : GAME_CONFIG.defaultSettings.maxWarpTunnels,
    japanRequiredPrefectures:
      typeof stored.japanRequiredPrefectures === 'number' &&
      Number.isFinite(stored.japanRequiredPrefectures)
        ? Math.max(1, Math.min(47, Math.round(stored.japanRequiredPrefectures)))
        : 30,
  };
}

export function saveSettings(settings: GameSettings): void {
  safeWrite(KEYS.settings, settings);
}

export function loadActiveGame(): SavedGameState | null {
  const saved = safeRead<SavedGameState | null>(KEYS.activeGame, null);
  if (!saved || !Array.isArray(saved.players) || !Array.isArray(saved.board)) {
    return null;
  }
  return {
    ...saved,
    warpTunnels: Array.isArray(saved.warpTunnels) ? saved.warpTunnels : [],
    roadblocks: Array.isArray(saved.roadblocks) ? saved.roadblocks : [],
    puddles: Array.isArray(saved.puddles) ? saved.puddles : [],
    players: saved.players.map((p) => ({
      ...p,
      items: Array.isArray(p.items) ? p.items : [],
      activeRocket: p.activeRocket ?? null,
      reverseDiceTurns:
        typeof p.reverseDiceTurns === 'number' && Number.isFinite(p.reverseDiceTurns)
          ? Math.max(0, Math.round(p.reverseDiceTurns))
          : 0,
      activeBombs: Array.isArray(p.activeBombs) ? p.activeBombs : [],
      masterDicePending: Boolean(p.masterDicePending),
      clearedPrefectures: Array.isArray(p.clearedPrefectures)
        ? p.clearedPrefectures.filter((n) => typeof n === 'number' && n >= 1 && n <= 47)
        : [],
      nextTurnBonusSteps:
        typeof p.nextTurnBonusSteps === 'number' && Number.isFinite(p.nextTurnBonusSteps)
          ? Math.max(0, Math.round(p.nextTurnBonusSteps))
          : 0,
    })),
    settings: {
      ...GAME_CONFIG.defaultSettings,
      ...(saved.settings ?? {}),
      exactGoal:
        typeof saved.settings?.exactGoal === 'boolean'
          ? saved.settings.exactGoal
          : GAME_CONFIG.defaultSettings.exactGoal,
      itemRatios: {
        ...GAME_CONFIG.defaultSettings.itemRatios,
        ...(saved.settings?.itemRatios ?? {}),
      },
      squareRatios: {
        ...GAME_CONFIG.defaultSettings.squareRatios,
        ...(saved.settings?.squareRatios ?? {}),
      },
      maxWarpTunnels:
        typeof saved.settings?.maxWarpTunnels === 'number' &&
        Number.isFinite(saved.settings.maxWarpTunnels)
          ? Math.max(1, Math.min(10, Math.round(saved.settings.maxWarpTunnels)))
          : GAME_CONFIG.defaultSettings.maxWarpTunnels,
      japanRequiredPrefectures:
        typeof saved.settings?.japanRequiredPrefectures === 'number' &&
        Number.isFinite(saved.settings.japanRequiredPrefectures)
          ? Math.max(1, Math.min(47, Math.round(saved.settings.japanRequiredPrefectures)))
          : 30,
    },
    japanStartIndex:
      typeof saved.japanStartIndex === 'number' ? saved.japanStartIndex : undefined,
    japanGoalIndex:
      typeof saved.japanGoalIndex === 'number' ? saved.japanGoalIndex : undefined,
  };
}

export function saveActiveGame(state: SavedGameState): void {
  safeWrite(KEYS.activeGame, state);
}

export function clearActiveGame(): void {
  try {
    window.localStorage.removeItem(KEYS.activeGame);
  } catch {
    // ignore
  }
}

export function loadWinRecords(): WinRecord[] {
  const data = safeRead<WinRecord[]>(KEYS.records, []);
  return Array.isArray(data) ? data : [];
}

export function recordGameResults(
  players: { name: string; finishedRank: number | null; characterId: string; colorId: string }[]
): WinRecord[] {
  const records = loadWinRecords();
  const map = new Map<string, WinRecord>();

  records.forEach((r) => {
    map.set(r.name, { ...r });
  });

  players.forEach((p) => {
    const cleanName = p.name.trim() || 'プレイヤー';
    const existing = map.get(cleanName) ?? {
      name: cleanName,
      wins: 0,
      plays: 0,
      lastCharacterId: p.characterId,
      lastColorId: p.colorId,
    };
    existing.plays += 1;
    if (p.finishedRank === 1) {
      existing.wins += 1;
    }
    existing.lastCharacterId = p.characterId;
    existing.lastColorId = p.colorId;
    map.set(cleanName, existing);
  });

  const next = Array.from(map.values()).sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    return b.plays - a.plays;
  });

  safeWrite(KEYS.records, next);
  return next;
}

export function clearWinRecords(): void {
  try {
    window.localStorage.removeItem(KEYS.records);
  } catch {
    // ignore
  }
}
