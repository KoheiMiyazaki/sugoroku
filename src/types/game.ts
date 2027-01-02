export type CharacterCategoryId = 'animal' | 'dinosaur' | 'boy' | 'girl';

export interface CharacterItem {
  id: string;
  name: string;
  category: CharacterCategoryId;
  accentBg: string;
  /* TODO: 画像差し替え用パス */
  imagePath: string;
}

export interface PlayerColorOption {
  id: string;
  name: string;
  hex: string;
  darkHex: string;
  softBg: string;
  ringHex: string;
  textOnHex: string;
  symbol: string;
  symbolName: string;
}

export type SquareType =
  | 'start'
  | 'goal'
  | 'normal'
  | 'forward'
  | 'back'
  | 'bonus_roll'
  | 'rest'
  | 'quiz'
  | 'swap'
  | 'item'
  | 'master_dice'
  | 'prefecture';

export type ItemId =
  | 'silver_dice'
  | 'gold_dice'
  | 'warp_pickaxe'
  | 'gather_whistle'
  | 'charm'
  | 'roadblock'
  | 'gamble_dice'
  | 'rocket'
  | 'reverse_dice'
  | 'sleep_pillow'
  | 'star'
  | 'bomb'
  | 'shuffle_bag'
  | 'puddle'
  | 'ball';

export interface ItemDefinition {
  id: ItemId;
  name: string;
  shortName: string;
  description: string;
  emoji: string;
  bg: string;
  border: string;
  lip: string;
  text: string;
}

export type ItemRatios = Record<ItemId, number>;

export type ConfigurableSquareType =
  | 'quiz'
  | 'item'
  | 'forward'
  | 'back'
  | 'bonus_roll'
  | 'rest'
  | 'swap'
  | 'master_dice'
  | 'normal';

export type SquareRatios = Record<ConfigurableSquareType, number>;

export interface WarpTunnel {
  id: string;
  fromIndex: number;
  toIndex: number;
  creatorId: string;
  colorHex: string;
}

export interface Roadblock {
  id: string;
  squareIndex: number;
  creatorId: string;
  colorHex: string;
}

export interface Puddle {
  id: string;
  squareIndex: number;
  creatorId: string;
  colorHex: string;
}

export type BallKind = 'soccer' | 'baseball' | 'tennis' | 'basketball';

export interface BallVariant {
  id: BallKind;
  name: string;
  emoji: string;
  colorHex: string;
  trailHex: string;
}

export interface BallHitRecord {
  playerId: string;
  name: string;
  fromPos: number;
  toPos: number;
  blockedByCharm: boolean;
  charmBroke?: boolean;
}

export interface BallAnimState {
  id: number;
  ballKind: BallKind;
  shooterId: string;
  startIndex: number;
  goalIndex: number;
  durationMs: number;
  targets: BallHitRecord[];
  hitPlayerIds: string[];
}

export interface ActiveRocket {
  launchIndex: number;
  turnsLeft: number;
  targetIndex: number;
}

export interface RocketAnimState {
  id: number;
  mode: 'launch' | 'land';
  squareIndex: number;
  playerId: string;
}

export interface ActiveBomb {
  id: string;
  turnsLeft: number;
  planterId: string;
}

export interface BombExplosionAffected {
  playerId: string;
  name: string;
  fromPos: number;
  toPos: number;
  backSteps: number;
  blockedByCharm: boolean;
  charmBroke?: boolean;
}

export interface BombExplosionAnimState {
  id: number;
  centerIndex: number;
  affected: BombExplosionAffected[];
}

export type JapanRegionId =
  | 'hokkaido_tohoku'
  | 'kanto'
  | 'chubu'
  | 'kansai'
  | 'chugoku_shikoku'
  | 'kyushu_okinawa';

export type JapanQuizGenre = 'food' | 'festival' | 'geography';

export interface JapanPrefectureQuiz {
  id: string;
  prefectureCode: number;
  genre: JapanQuizGenre;
  question: string;
  choices: [string, string, string];
  answerIndex: 0 | 1 | 2;
  explanation: string;
}

export interface JapanPrefectureMeta {
  code: number; // 1..47 JIS code
  name: string; // e.g. '北海道'
  shortName: string; // e.g. '北海道', '東京'
  kana: string; // e.g. 'ほっかいどう'
  capital: string; // e.g. '札幌'
  capitalKana: string; // e.g. 'さっぽろ'
  lat: number;
  lng: number;
  region: JapanRegionId;
  emoji: string;
  ferryFromPrev?: boolean; // 前都道府県からの区間が海路・フェリー航路か
  relayFromPrevOverride?: number; // 任意の微調整用
}

export interface BoardSquare {
  index: number;
  type: SquareType;
  title: string;
  description: string;
  delta?: number;
  emoji: string;
  prefectureCode?: number;
  prefectureName?: string;
  capitalName?: string;
  region?: JapanRegionId;
  isJapanStart?: boolean;
  isJapanGoal?: boolean;
  isFerry?: boolean;
}

export interface CourseOption {
  id: 'short' | 'standard' | 'long' | 'very_long' | 'ultra_long' | 'japan';
  name: string;
  subtitle: string;
  totalSquares: number; // includes start (0) and goal (totalSquares - 1)
  desktopCols: number;
  mobileCols: number;
  emoji: string;
}

export type QuizDifficulty = 'easy' | 'normal' | 'hard';

export interface QuizItem {
  id: string;
  difficulty: QuizDifficulty;
  question: string;
  choices: string[];
  answerIndex: number;
  reward: number;
  hint?: string;
  explanation?: string;
  genre?: JapanQuizGenre;
  prefectureName?: string;
  isJapanQuiz?: boolean;
}

export interface PlayerConfig {
  id: string;
  name: string;
  characterId: string;
  colorId: string;
}

export interface PlayerState extends PlayerConfig {
  position: number;
  skipTurns: number;
  extraRolls: number;
  finishedRank: number | null;
  turnsTaken: number;
  quizSolved: number;
  items: ItemId[];
  charmCharges?: number[]; // 各おまもりの残り防御回数（1〜3回・プレイヤーには非表示）
  activeRocket?: ActiveRocket | null;
  reverseDiceTurns?: number;
  activeBombs?: ActiveBomb[];
  masterDicePending?: boolean;
  clearedPrefectures?: number[]; // 日本いっしゅうモードでクリア済みの都道府県コード(1..47)
  nextTurnBonusSteps?: number; // ご当地クイズ正解時の次回+3マスバフ
}

export interface GameSettings {
  soundEnabled: boolean;
  commentaryEnabled: boolean; // 熱狂的スポーツ実況音声（デフォルトオン）
  exactGoal: boolean; // true: ピッタリでゴール / false: ゴールについたらクリア（こども向け標準）
  courseId: CourseOption['id'];
  itemRatios: ItemRatios;
  squareRatios: SquareRatios;
  maxWarpTunnels: number;
  japanRequiredPrefectures?: number; // 日本いっしゅうモードでゴールに必要な都道府県数 (1..47, 初期値30)
}

export type AppScreen = 'SETUP' | 'PLAYING' | 'RESULT';

export type TurnPhase =
  | 'IDLE'
  | 'ROLLING'
  | 'MOVING'
  | 'EVENT'
  | 'GOAL_CELEBRATION';

export interface ActiveEventModal {
  square: BoardSquare;
  playerId: string;
  quizDifficulty?: QuizDifficulty;
  quiz?: QuizItem;
  quizResult?: 'correct' | 'wrong';
  swapTargetId?: string | null;
  grantedItemId?: ItemId;
  hasApplied?: boolean;
}

export interface WarpSelectionState {
  step: 'entrance' | 'exit' | 'confirm';
  entranceIndex?: number;
  exitIndex?: number;
  playerId: string;
}

export interface RoadblockSelectionState {
  step: 'select' | 'confirm';
  squareIndex?: number;
  playerId: string;
}

export interface PuddleSelectionState {
  step: 'select' | 'confirm';
  squareIndex?: number;
  playerId: string;
}

export interface SavedGameState {
  screen: AppScreen;
  players: PlayerState[];
  board: BoardSquare[];
  warpTunnels?: WarpTunnel[];
  roadblocks?: Roadblock[];
  puddles?: Puddle[];
  currentPlayerIndex: number;
  roundNumber: number;
  finishCount: number;
  settings: GameSettings;
  lastDiceValue: number | null;
  japanStartIndex?: number;
  japanGoalIndex?: number;
  updatedAt: number;
}

export interface WinRecord {
  name: string;
  wins: number;
  plays: number;
  lastCharacterId: string;
  lastColorId: string;
}
