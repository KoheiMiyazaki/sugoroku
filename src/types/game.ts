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
  | 'swap';

export interface BoardSquare {
  index: number;
  type: SquareType;
  title: string;
  description: string;
  delta?: number;
  emoji: string;
}

export interface CourseOption {
  id: 'short' | 'standard' | 'long';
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
}

export interface GameSettings {
  soundEnabled: boolean;
  commentaryEnabled: boolean; // 熱狂的スポーツ実況音声（デフォルトオン）
  exactGoal: boolean; // true: ピッタリでゴール / false: ゴールについたらクリア（こども向け標準）
  courseId: CourseOption['id'];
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
  hasApplied?: boolean;
}

export interface SavedGameState {
  screen: AppScreen;
  players: PlayerState[];
  board: BoardSquare[];
  currentPlayerIndex: number;
  roundNumber: number;
  finishCount: number;
  settings: GameSettings;
  lastDiceValue: number | null;
  updatedAt: number;
}

export interface WinRecord {
  name: string;
  wins: number;
  plays: number;
  lastCharacterId: string;
  lastColorId: string;
}
