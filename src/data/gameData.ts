import type {
  BallVariant,
  BoardSquare,
  CharacterCategoryId,
  CharacterItem,
  ConfigurableSquareType,
  CourseOption,
  GameSettings,
  ItemDefinition,
  ItemId,
  ItemRatios,
  PlayerColorOption,
  QuizDifficulty,
  QuizItem,
  SquareRatios,
  SquareType,
} from '../types/game';

/**
 * 【拡張性ハーネス】
 * ゲーム内の可変データ（キャラクター、カラー、コース、アイテム、マス効果、クイズ）は
 * すべてこのファイルで一括定義しています。
 * 中身を書き換えるだけで別テーマのすごろく（例：さんすう、えいご、たべもの等）へ変更できます。
 */

export const DEFAULT_ITEM_RATIOS: ItemRatios = {
  silver_dice: 1,
  gold_dice: 1,
  warp_pickaxe: 1,
  gather_whistle: 1,
  charm: 1,
  roadblock: 1,
  gamble_dice: 1,
  rocket: 1,
  reverse_dice: 1,
  sleep_pillow: 1,
  star: 1,
  bomb: 1,
  shuffle_bag: 1,
  puddle: 1,
  ball: 1,
};

export const DEFAULT_MAX_WARP_TUNNELS = 5;
export const DEFAULT_JAPAN_REQUIRED_PREFECTURES = 30;

export const DEFAULT_SQUARE_RATIOS: SquareRatios = {
  quiz: 1,
  item: 6,
  forward: 1,
  back: 1,
  bonus_roll: 1,
  rest: 1,
  swap: 1,
  master_dice: 1,
  normal: 6,
};

export const ITEM_LIST: ItemDefinition[] = [
  {
    id: 'silver_dice',
    name: 'シルバーサイコロ',
    shortName: 'シルバー',
    description: 'このターンの サイコロの でめの 2ばい すすめるよ！',
    emoji: '🥈',
    bg: '#F1F5F9',
    border: '#64748B',
    lip: '#334155',
    text: '#1E293B',
  },
  {
    id: 'gold_dice',
    name: 'ゴールドサイコロ',
    shortName: 'ゴールド',
    description: 'このターンの サイコロの でめの 3ばい すすめるよ！',
    emoji: '🥇',
    bg: '#FEF3C7',
    border: '#D97706',
    lip: '#92400E',
    text: '#78350F',
  },
  {
    id: 'warp_pickaxe',
    name: 'ワープつるはし',
    shortName: 'つるはし',
    description: 'コースの はんぶんいじょう さきの マスから すきな マスへ ワープトンネルを つくるよ！',
    emoji: '⛏️',
    bg: '#EDE9FE',
    border: '#7C3AED',
    lip: '#5B21B6',
    text: '#4C1D95',
  },
  {
    id: 'gather_whistle',
    name: 'あつまれホイッスル',
    shortName: 'ホイッスル',
    description: 'つかうと まだゴールしてない おともだち ぜんいんが じぶんのマスに あつまるよ！',
    emoji: '📣',
    bg: '#FCE7F3',
    border: '#DB2777',
    lip: '#9D174D',
    text: '#831843',
  },
  {
    id: 'charm',
    name: 'おまもり',
    shortName: 'おまもり',
    description: 'もっていると わるい こうかを なんでも じどうで ふせぐよ！（1〜3かい・なんかい まもれるかは ひみつ！つかいきると こわれるよ）',
    emoji: '🧿',
    bg: '#DCFCE7',
    border: '#16A34A',
    lip: '#15803D',
    text: '#14532D',
  },
  {
    id: 'roadblock',
    name: '行き止まり',
    shortName: '行き止まり',
    description: 'すきなマスに おいて、そこから まえに すすもうとした おともだちを 1どだけ ストップさせるよ！',
    emoji: '🚧',
    bg: '#FEF3C7',
    border: '#EA580C',
    lip: '#C2410C',
    text: '#7C2D12',
  },
  {
    id: 'gamble_dice',
    name: 'ギャンブルサイコロ',
    shortName: 'ギャンブル',
    description: 'このターンの サイコロが「1, 1, 1, 6, 6, 6」の どきどきサイコロに なるよ！',
    emoji: '🎰',
    bg: '#FFE4E6',
    border: '#E11D48',
    lip: '#9F1239',
    text: '#881337',
  },
  {
    id: 'rocket',
    name: 'ロケット',
    shortName: 'ロケット',
    description: 'はっしゃの つぎの ターンは ひこうちゅう（サイコロおやすみ）で、そのつぎの ターンに 10〜15マスさきへ ちゃくりくするよ！',
    emoji: '🚀',
    bg: '#E0F2FE',
    border: '#0284C7',
    lip: '#0369A1',
    text: '#0C4A6E',
  },
  {
    id: 'reverse_dice',
    name: '逆サイコロ',
    shortName: '逆サイコロ',
    description: 'ほかの おともだちを 1にん えらんで、2ターンの あいだ サイコロの でめのぶん ぎゃく（うしろ）に すすませるよ！',
    emoji: '⏪',
    bg: '#EEF2FF',
    border: '#4F46E5',
    lip: '#312E81',
    text: '#312E81',
  },
  {
    id: 'sleep_pillow',
    name: 'おやすみマクラ',
    shortName: 'マクラ',
    description: 'ほかの おともだちを 1にん えらんで、2ターンの あいだ おやすみに するよ！',
    emoji: '🛌',
    bg: '#F3E8FF',
    border: '#9333EA',
    lip: '#6B21A8',
    text: '#581C87',
  },
  {
    id: 'star',
    name: 'スター',
    shortName: 'スター',
    description: 'サイコロの でめに ＋10マス！にじいろの むてきモードで すれちがった おともだちを 3マス はじきとばすよ！',
    emoji: '🌟',
    bg: '#FEF9C3',
    border: '#EC4899',
    lip: '#7C3AED',
    text: '#701A75',
  },
  {
    id: 'bomb',
    name: 'バクダン',
    shortName: 'バクダン',
    description: 'ほかの おともだちを 1にん えらんで わたすよ！2〜4ターンごに ばくはつして、3マスいないの ひとを 3〜8マス うしろへ！',
    emoji: '💣',
    bg: '#FEE2E2',
    border: '#DC2626',
    lip: '#991B1B',
    text: '#7F1D1D',
  },
  {
    id: 'shuffle_bag',
    name: 'シャッフルかばん',
    shortName: 'シャッフル',
    description: 'つかうと ぜんいんの アイテム（おまもりは のぞく）を ぜんぶ まぜて、できるだけ おなじ かずずつ ランダムに くばりなおすよ！',
    emoji: '🎒',
    bg: '#CCFBF1',
    border: '#0D9488',
    lip: '#0F766E',
    text: '#134E4A',
  },
  {
    id: 'puddle',
    name: '水たまり',
    shortName: '水たまり',
    description: 'すきな マスに おけるよ！とまった 人は 2かい おやすみ！（おまもりで ふせげるよ・だれか とまると きえるよ）',
    emoji: '💦',
    bg: '#E0F2FE',
    border: '#0284C7',
    lip: '#0369A1',
    text: '#0C4A6E',
  },
  {
    id: 'ball',
    name: 'ボール',
    shortName: 'ボール',
    description: 'じぶんの まえにいる ぜんいんを 7マス うしろへ もどすよ！4しゅるいの ボールが ゴールまで とんでいくよ！',
    emoji: '⚽',
    bg: '#FFEDD5',
    border: '#EA580C',
    lip: '#C2410C',
    text: '#7C2D12',
  },
];

/* ボールアイテムで選ばれる4種類のボールデータ（差し替え・追加用） */
export const BALL_VARIANTS: BallVariant[] = [
  {
    id: 'soccer',
    name: 'サッカーボール',
    emoji: '⚽',
    colorHex: '#1E293B',
    trailHex: '#38BDF8',
  },
  {
    id: 'baseball',
    name: '野球ボール',
    emoji: '⚾',
    colorHex: '#DC2626',
    trailHex: '#FCA5A5',
  },
  {
    id: 'tennis',
    name: 'テニスボール',
    emoji: '🎾',
    colorHex: '#65A30D',
    trailHex: '#BEF264',
  },
  {
    id: 'basketball',
    name: 'バスケットボール',
    emoji: '🏀',
    colorHex: '#EA580C',
    trailHex: '#FDBA74',
  },
];

export const SQUARE_RATIO_ITEMS: {
  id: ConfigurableSquareType;
  label: string;
  emoji: string;
}[] = [
  { id: 'quiz', label: 'なぞなぞ', emoji: '❓' },
  { id: 'item', label: 'あいてむ', emoji: '🎁' },
  { id: 'forward', label: 'すすむ', emoji: '🚀' },
  { id: 'back', label: 'もどる', emoji: '💧' },
  { id: 'bonus_roll', label: 'もう1かい', emoji: '⭐' },
  { id: 'rest', label: 'おやすみ', emoji: '💤' },
  { id: 'swap', label: 'いれかえ', emoji: '🔄' },
  { id: 'master_dice', label: 'マスター', emoji: '💎' },
  { id: 'normal', label: 'なにもなし', emoji: '🍀' },
];

export const GAME_CONFIG = {
  appTitle: '実況すごろく！',
  minPlayers: 1,
  maxPlayers: 10,
  defaultPlayerCount: 4,
  maxPlayerNameLength: 5,
  storageKeyPrefix: 'minna_sugoroku_v1_',
  defaultSettings: {
    soundEnabled: true,
    commentaryEnabled: true,
    exactGoal: false,
    courseId: 'standard',
    itemRatios: { ...DEFAULT_ITEM_RATIOS },
    squareRatios: { ...DEFAULT_SQUARE_RATIOS },
    maxWarpTunnels: DEFAULT_MAX_WARP_TUNNELS,
    japanRequiredPrefectures: DEFAULT_JAPAN_REQUIRED_PREFECTURES,
  } as GameSettings,
};

export const CHARACTER_CATEGORIES: {
  id: CharacterCategoryId;
  label: string;
  emoji: string;
}[] = [
  { id: 'animal', label: 'どうぶつ', emoji: '🐶' },
  { id: 'dinosaur', label: 'きょうりゅう', emoji: '🦖' },
  { id: 'boy', label: 'おとこのこ', emoji: '👦' },
  { id: 'girl', label: 'おんなのこ', emoji: '👧' },
];

export const CHARACTER_DATA: CharacterItem[] = [
  // どうぶつ
  {
    id: 'animal-dog',
    name: 'いぬ',
    category: 'animal',
    accentBg: '#FEF3C7',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'animal-cat',
    name: 'ねこ',
    category: 'animal',
    accentBg: '#FFEDD5',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'animal-rabbit',
    name: 'うさぎ',
    category: 'animal',
    accentBg: '#FCE7F3',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'animal-bear',
    name: 'くま',
    category: 'animal',
    accentBg: '#EFE3D5',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'animal-panda',
    name: 'パンダ',
    category: 'animal',
    accentBg: '#E5E7EB',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'animal-lion',
    name: 'らいおん',
    category: 'animal',
    accentBg: '#FEF08A',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'animal-penguin',
    name: 'ぺんぎん',
    category: 'animal',
    accentBg: '#DBEAFE',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'animal-frog',
    name: 'かえる',
    category: 'animal',
    accentBg: '#DCFCE7',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },

  // きょうりゅう
  {
    id: 'dino-trex',
    name: 'ティラノ',
    category: 'dinosaur',
    accentBg: '#DCFCE7',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'dino-brachio',
    name: 'ブラキオ',
    category: 'dinosaur',
    accentBg: '#CCFBF1',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'dino-tricera',
    name: 'トリケラ',
    category: 'dinosaur',
    accentBg: '#FEF3C7',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'dino-stego',
    name: 'ステゴ',
    category: 'dinosaur',
    accentBg: '#FFEDD5',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'dino-ptera',
    name: 'プテラ',
    category: 'dinosaur',
    accentBg: '#E0F2FE',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'dino-ankylo',
    name: 'アンキロ',
    category: 'dinosaur',
    accentBg: '#EDE9FE',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },

  // おとこのこ
  {
    id: 'boy-genki',
    name: 'げんきくん',
    category: 'boy',
    accentBg: '#DBEAFE',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'boy-cap',
    name: 'ぼうけんくん',
    category: 'boy',
    accentBg: '#DCFCE7',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'boy-glasses',
    name: 'はかせくん',
    category: 'boy',
    accentBg: '#FEF3C7',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'boy-ninja',
    name: 'にんじゃくん',
    category: 'boy',
    accentBg: '#E0E7FF',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'boy-sport',
    name: 'スポーツくん',
    category: 'boy',
    accentBg: '#FEE2E2',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'boy-crown',
    name: 'おうじくん',
    category: 'boy',
    accentBg: '#FEF08A',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },

  // おんなのこ
  {
    id: 'girl-sakura',
    name: 'さくらちゃん',
    category: 'girl',
    accentBg: '#FCE7F3',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'girl-ribbon',
    name: 'りぼんちゃん',
    category: 'girl',
    accentBg: '#FEE2E2',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'girl-star',
    name: 'ほしちゃん',
    category: 'girl',
    accentBg: '#FEF3C7',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'girl-princess',
    name: 'おひめちゃん',
    category: 'girl',
    accentBg: '#EDE9FE',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'girl-twin',
    name: 'ツインちゃん',
    category: 'girl',
    accentBg: '#E0F2FE',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
  {
    id: 'girl-flower',
    name: 'はなちゃん',
    category: 'girl',
    accentBg: '#DCFCE7',
    /* TODO: 画像差し替え用パス */
    imagePath: '',
  },
];

// 10人でもひと目で区別できるカラー＋かたちマーク
export const PLAYER_COLORS: PlayerColorOption[] = [
  {
    id: 'red',
    name: 'あか',
    hex: '#E53935',
    darkHex: '#A81E1B',
    softBg: '#FEECEC',
    ringHex: '#FCA5A5',
    textOnHex: '#FFFFFF',
    symbol: '●',
    symbolName: 'まる',
  },
  {
    id: 'blue',
    name: 'あお',
    hex: '#1E88E5',
    darkHex: '#125A9C',
    softBg: '#E8F3FE',
    ringHex: '#93C5FD',
    textOnHex: '#FFFFFF',
    symbol: '▲',
    symbolName: 'さんかく',
  },
  {
    id: 'yellow',
    name: 'きいろ',
    hex: '#E5A100',
    darkHex: '#9F6D00',
    softBg: '#FFF8DE',
    ringHex: '#FCD34D',
    textOnHex: '#2B1D02',
    symbol: '★',
    symbolName: 'ほし',
  },
  {
    id: 'green',
    name: 'みどり',
    hex: '#2E9E4B',
    darkHex: '#1C6E31',
    softBg: '#E9F7EC',
    ringHex: '#86EFAC',
    textOnHex: '#FFFFFF',
    symbol: '■',
    symbolName: 'しかく',
  },
  {
    id: 'orange',
    name: 'オレンジ',
    hex: '#F46A1A',
    darkHex: '#B24709',
    softBg: '#FFF0E5',
    ringHex: '#FDBA74',
    textOnHex: '#FFFFFF',
    symbol: '◆',
    symbolName: 'ひしがた',
  },
  {
    id: 'purple',
    name: 'むらさき',
    hex: '#7E3AF2',
    darkHex: '#5521B5',
    softBg: '#F3EEFF',
    ringHex: '#C4B5FD',
    textOnHex: '#FFFFFF',
    symbol: '♥',
    symbolName: 'ハート',
  },
  {
    id: 'pink',
    name: 'ピンク',
    hex: '#EC407A',
    darkHex: '#AD1E52',
    softBg: '#FDECF2',
    ringHex: '#F9A8D4',
    textOnHex: '#FFFFFF',
    symbol: '✿',
    symbolName: 'おはな',
  },
  {
    id: 'cyan',
    name: 'みずいろ',
    hex: '#0097A7',
    darkHex: '#006673',
    softBg: '#E5F7F9',
    ringHex: '#67E8F9',
    textOnHex: '#FFFFFF',
    symbol: '⬟',
    symbolName: 'ごかくけい',
  },
  {
    id: 'brown',
    name: 'ちゃいろ',
    hex: '#8D5524',
    darkHex: '#5E3614',
    softBg: '#F5EDE5',
    ringHex: '#D7B28E',
    textOnHex: '#FFFFFF',
    symbol: '⬡',
    symbolName: 'ろっかくけい',
  },
  {
    id: 'navy',
    name: 'こんいろ',
    hex: '#2C3E73',
    darkHex: '#1B284C',
    softBg: '#E9EDF6',
    ringHex: '#93A4D6',
    textOnHex: '#FFFFFF',
    symbol: '✦',
    symbolName: 'きらきら',
  },
];

export const COURSE_OPTIONS: CourseOption[] = [
  {
    id: 'short',
    name: 'みじかいコース',
    subtitle: '24マス・サクッと',
    totalSquares: 24,
    desktopCols: 6,
    mobileCols: 4,
    emoji: '🌱',
  },
  {
    id: 'standard',
    name: 'ふつうのコース',
    subtitle: '36マス・おすすめ',
    totalSquares: 36,
    desktopCols: 6,
    mobileCols: 4,
    emoji: '🌈',
  },
  {
    id: 'long',
    name: 'ながいコース',
    subtitle: '48マス・だいぼうけん',
    totalSquares: 48,
    desktopCols: 8,
    mobileCols: 4,
    emoji: '⛰️',
  },
  {
    id: 'very_long',
    name: 'とってもながいコース',
    subtitle: '60マス・ロングバトル',
    totalSquares: 60,
    desktopCols: 10,
    mobileCols: 5,
    emoji: '🏰',
  },
  {
    id: 'ultra_long',
    name: 'ちょうながいコース',
    subtitle: '72マス・だいレース',
    totalSquares: 72,
    desktopCols: 12,
    mobileCols: 6,
    emoji: '👑',
  },
  {
    id: 'japan',
    name: '日本いっしゅう',
    subtitle: '全国47都道府県',
    totalSquares: 47,
    desktopCols: 12,
    mobileCols: 6,
    emoji: '🗾',
  },
];

// イベントマスのテンプレート配列
export const EVENT_TEMPLATES: {
  forward: Omit<BoardSquare, 'index'>[];
  back: Omit<BoardSquare, 'index'>[];
  bonus_roll: Omit<BoardSquare, 'index'>[];
  rest: Omit<BoardSquare, 'index'>[];
  quiz: Omit<BoardSquare, 'index'>[];
  swap: Omit<BoardSquare, 'index'>[];
  item: Omit<BoardSquare, 'index'>[];
  master_dice: Omit<BoardSquare, 'index'>[];
} = {
  forward: [
    {
      type: 'forward',
      title: 'かぜにのった！',
      description: '気持ちいいかぜがふいたよ！2マスすすもう。',
      delta: 2,
      emoji: '🍃',
    },
    {
      type: 'forward',
      title: 'ロケットはっしゃ',
      description: 'ビューン！とロケットで3マスすすもう！',
      delta: 3,
      emoji: '🚀',
    },
    {
      type: 'forward',
      title: 'おやつパワー',
      description: 'おいしいおやつをたべてげんきいっぱい！1マスすすむ。',
      delta: 1,
      emoji: '🍰',
    },
    {
      type: 'forward',
      title: 'にじのはし',
      description: 'にじのはしをわたって2マスすすもう！',
      delta: 2,
      emoji: '🌈',
    },
    {
      type: 'forward',
      title: 'おうえんパワー',
      description: 'みんなのおうえんでスピードアップ！3マスすすむ。',
      delta: 3,
      emoji: '📣',
    },
    {
      type: 'forward',
      title: 'うさぎジャンプ',
      description: 'ピョン！ピョン！2マスまえへ。',
      delta: 2,
      emoji: '✨',
    },
  ],
  back: [
    {
      type: 'back',
      title: 'みずたまり',
      description: 'ジャポン！くつがぬれちゃった。1マスもどる。',
      delta: -1,
      emoji: '💧',
    },
    {
      type: 'back',
      title: 'わすれもの',
      description: 'あ、ハンカチをおとした！2マスもどってとりにいこう。',
      delta: -2,
      emoji: '🎒',
    },
    {
      type: 'back',
      title: 'バナナの皮',
      description: 'つるん！すべっちゃった。1マスもどる。',
      delta: -1,
      emoji: '🍌',
    },
    {
      type: 'back',
      title: 'ちょうちょみっけ',
      description: 'かわいいちょうちょをさがして2マスもどる。',
      delta: -2,
      emoji: '🦋',
    },
  ],
  bonus_roll: [
    {
      type: 'bonus_roll',
      title: 'もう1かい！',
      description: 'ラッキースター！もう1かいサイコロをふれるよ。',
      emoji: '⭐',
    },
    {
      type: 'bonus_roll',
      title: 'フィーバー！',
      description: 'ニコニコタイム！つづけてもう1かいふろう。',
      emoji: '🎲',
    },
  ],
  rest: [
    {
      type: 'rest',
      title: 'おひるね',
      description: 'すこしつかれたね。つぎの1かいだけおやすみ。',
      emoji: '💤',
    },
    {
      type: 'rest',
      title: 'ピクニック',
      description: 'おべんとうをたべよう。つぎの1かいおやすみ。',
      emoji: '🍙',
    },
  ],
  quiz: [
    {
      type: 'quiz',
      title: 'なぞなぞ',
      description: 'かんたん・ふつう・むずかしい から えらんで チャレンジしよう！',
      emoji: '❓',
    },
  ],
  swap: [
    {
      type: 'swap',
      title: 'いれかえ',
      description: 'おともだちとばしょをいれかえられるよ！',
      emoji: '🔄',
    },
  ],
  item: [
    {
      type: 'item',
      title: 'あいてむ',
      description: 'べんりな アイテムが 1つ もらえるよ！',
      emoji: '🎁',
    },
  ],
  master_dice: [
    {
      type: 'master_dice',
      title: 'マスターさいころゲット',
      description: '1ターン おやすみで 伝説のマスターさいころを うけとるよ！つぎの ターンは でめの 5ばい すすめる！',
      emoji: '💎',
    },
  ],
};

export const QUIZ_DIFFICULTIES: {
  id: QuizDifficulty;
  label: string;
  reward: number;
  description: string;
  bg: string;
  border: string;
  lip: string;
  text: string;
  emoji: string;
}[] = [
  {
    id: 'easy',
    label: 'かんたん',
    reward: 1,
    description: 'せいかいで 1マスすすむ',
    bg: '#DCFCE7',
    border: '#22C55E',
    lip: '#15803D',
    text: '#14532D',
    emoji: '🌱',
  },
  {
    id: 'normal',
    label: 'ふつう',
    reward: 2,
    description: 'せいかいで 2マスすすむ',
    bg: '#E0F2FE',
    border: '#0EA5E9',
    lip: '#0369A1',
    text: '#0C4A6E',
    emoji: '⭐',
  },
  {
    id: 'hard',
    label: 'むずかしい',
    reward: 4,
    description: 'せいかいで 4マスすすむ！',
    bg: '#FEF3C7',
    border: '#F59E0B',
    lip: '#B45309',
    text: '#78350F',
    emoji: '👑',
  },
];

// こども向け なぞなぞ・クイズデータ（かんたん・ふつう・むずかしい）
export const QUIZ_LIST: QuizItem[] = [
  // かんたん（せいかいで +1マス）
  {
    id: 'e1',
    difficulty: 'easy',
    question: 'ぱくぱく たべると あまくて まるい、あかい くだものは どれ？',
    choices: ['りんご', 'バナナ', 'きゅうり'],
    answerIndex: 0,
    reward: 1,
  },
  {
    id: 'e2',
    difficulty: 'easy',
    question: 'くびが とっても ながくて、たかい きのはっぱを たべる どうぶつは？',
    choices: ['ゾウ', 'キリン', 'ペンギン'],
    answerIndex: 1,
    reward: 1,
  },
  {
    id: 'e3',
    difficulty: 'easy',
    question: 'あめが ふる ときに さす ものは どれ？',
    choices: ['ぼうし', 'かさ', 'ながぐつ'],
    answerIndex: 1,
    reward: 1,
  },
  {
    id: 'e4',
    difficulty: 'easy',
    question: '2 ＋ 3 は いくつ？',
    choices: ['4', '5', '6'],
    answerIndex: 1,
    reward: 1,
  },
  {
    id: 'e5',
    difficulty: 'easy',
    question: 'おそらに でる、7いろの きれいな ものは どれ？',
    choices: ['にじ', 'くも', 'かみなり'],
    answerIndex: 0,
    reward: 1,
  },
  {
    id: 'e6',
    difficulty: 'easy',
    question: '「あ・い・う・え・？」の つぎの ひらがなは どれ？',
    choices: ['か', 'お', 'ん'],
    answerIndex: 1,
    reward: 1,
  },
  {
    id: 'e7',
    difficulty: 'easy',
    question: 'ワンワンと なく どうぶつは どれ？',
    choices: ['ねこ', 'いぬ', 'うさぎ'],
    answerIndex: 1,
    reward: 1,
  },
  {
    id: 'e8',
    difficulty: 'easy',
    question: 'きいろくて ながい、おさるさんが すきな くだものは？',
    choices: ['いちご', 'バナナ', 'ぶどう'],
    answerIndex: 1,
    reward: 1,
  },
  {
    id: 'e9',
    difficulty: 'easy',
    question: 'ぴょんぴょん はねて、ながい おみみが ある どうぶつは？',
    choices: ['うさぎ', 'かめ', 'ぞう'],
    answerIndex: 0,
    reward: 1,
  },
  {
    id: 'e10',
    difficulty: 'easy',
    question: 'ほうちょうで きると なみだが でやすい おやさいは どれ？',
    choices: ['にんじん', 'たまねぎ', 'トマト'],
    answerIndex: 1,
    reward: 1,
  },
  {
    id: 'e11',
    difficulty: 'easy',
    question: 'よるに おそらに でて、まるくなったり ほそくなったり するものは？',
    choices: ['おひさま', 'おつきさま', 'にじ'],
    answerIndex: 1,
    reward: 1,
  },
  {
    id: 'e12',
    difficulty: 'easy',
    question: '5 ＋ 5 は いくつ？',
    choices: ['9', '10', '11'],
    answerIndex: 1,
    reward: 1,
  },
  {
    id: 'e13',
    difficulty: 'easy',
    question: 'しろくて つめたくて、ふゆに おそらから ふってくるものは？',
    choices: ['ゆき', 'あめ', 'はっぱ'],
    answerIndex: 0,
    reward: 1,
  },
  {
    id: 'e14',
    difficulty: 'easy',
    question: 'みずの なかで すいすい およぐ いきものは どれ？',
    choices: ['ライオン', 'さかな', 'すずめ'],
    answerIndex: 1,
    reward: 1,
  },
  {
    id: 'e15',
    difficulty: 'easy',
    question: 'おくちの なかに はえている、しろくて かたい ものは？',
    choices: ['つめ', 'は', 'まゆげ'],
    answerIndex: 1,
    reward: 1,
  },
  {
    id: 'e16',
    difficulty: 'easy',
    question: '「か・き・く・け・？」の つぎの ひらがなは どれ？',
    choices: ['こ', 'さ', 'た'],
    answerIndex: 0,
    reward: 1,
  },
  {
    id: 'e17',
    difficulty: 'easy',
    question: 'いいにおいが して、ちょうちょや はちさんが あつまる ものは？',
    choices: ['いし', 'おはな', 'すな'],
    answerIndex: 1,
    reward: 1,
  },
  {
    id: 'e18',
    difficulty: 'easy',
    question: 'とまるときは あか、すすむときは あおになる みちの うえの ものは？',
    choices: ['でんしゃ', 'しんごうき', 'じてんしゃ'],
    answerIndex: 1,
    reward: 1,
  },
  {
    id: 'e19',
    difficulty: 'easy',
    question: 'パンダの からだの いろは、なにいろと なにいろ？',
    choices: ['しろと くろ', 'あかと あお', 'きいろと みどり'],
    answerIndex: 0,
    reward: 1,
  },
  {
    id: 'e20',
    difficulty: 'easy',
    question: '7 － 3 は いくつ？',
    choices: ['3', '4', '5'],
    answerIndex: 1,
    reward: 1,
  },

  // ふつう（せいかいで +2マス）
  {
    id: 'n1',
    difficulty: 'normal',
    question: '「あか」と「きいろ」を まぜると なにいろに なるかな？',
    choices: ['みどり', 'むらさき', 'オレンジ'],
    answerIndex: 2,
    reward: 2,
  },
  {
    id: 'n2',
    difficulty: 'normal',
    question: 'パンは パンでも たべられない パンは どれ？',
    choices: ['しょくパン', 'メロンパン', 'フライパン'],
    answerIndex: 2,
    reward: 2,
  },
  {
    id: 'n3',
    difficulty: 'normal',
    question: '4 ＋ 4 は いくつ？',
    choices: ['7', '8', '9'],
    answerIndex: 1,
    reward: 2,
  },
  {
    id: 'n4',
    difficulty: 'normal',
    question: 'うみに すんでいて、あしが 8ほん あるのは どれ？',
    choices: ['タコ', 'マグロ', 'イルカ'],
    answerIndex: 0,
    reward: 2,
  },
  {
    id: 'n5',
    difficulty: 'normal',
    question: 'つのが 3ぼん ある ことで ゆうめいな きょうりゅうは？',
    choices: ['トリケラトプス', 'プテラノドン', 'ティラノサウルス'],
    answerIndex: 0,
    reward: 2,
  },
  {
    id: 'n6',
    difficulty: 'normal',
    question: 'はる・なつ・あき・？ さいごの きせつは どれ？',
    choices: ['あめ', 'ふゆ', 'ゆき'],
    answerIndex: 1,
    reward: 2,
  },
  {
    id: 'n7',
    difficulty: 'normal',
    question: 'くさばや おうだんほどうのように、しろと くろの しましまもようの どうぶつは？',
    choices: ['しまうま', 'くま', 'きりん'],
    answerIndex: 0,
    reward: 2,
  },
  {
    id: 'n8',
    difficulty: 'normal',
    question: '「かきくけこ」の なかで、あきの あまい くだものは どれ？',
    choices: ['か', 'き', 'かき'],
    answerIndex: 2,
    reward: 2,
  },
  {
    id: 'n9',
    difficulty: 'normal',
    question: '「あお」と「きいろ」を まぜると なにいろに なるかな？',
    choices: ['オレンジ', 'むらさき', 'みどり'],
    answerIndex: 2,
    reward: 2,
  },
  {
    id: 'n10',
    difficulty: 'normal',
    question: 'せなかが おおきな こうらで まもられていて、あるくのが ゆっくりな いきものは？',
    choices: ['カメ', 'チーター', 'ウサギ'],
    answerIndex: 0,
    reward: 2,
  },
  {
    id: 'n11',
    difficulty: 'normal',
    question: 'カメは カメでも、しゃしんを とる カメは どれ？',
    choices: ['ウミガメ', 'カメラ', 'リクガメ'],
    answerIndex: 1,
    reward: 2,
  },
  {
    id: 'n12',
    difficulty: 'normal',
    question: 'おおそらを とべる ことで ゆうめいな よくりゅう（きょうりゅうの なかま）は？',
    choices: ['プテラノドン', 'ステゴサウルス', 'アンキロサウルス'],
    answerIndex: 0,
    reward: 2,
  },
  {
    id: 'n13',
    difficulty: 'normal',
    question: '1ねんは ぜんぶで なんかげつ あるかな？',
    choices: ['10かげつ', '12かげつ', '15かげつ'],
    answerIndex: 1,
    reward: 2,
  },
  {
    id: 'n14',
    difficulty: 'normal',
    question: 'いちご・トマト・さくらんぼ。この 3つに おなじ ところは どれ？',
    choices: ['あかい いろ', 'うみの いきもの', 'しかくい かたち'],
    answerIndex: 0,
    reward: 2,
  },
  {
    id: 'n15',
    difficulty: 'normal',
    question: '10 － 6 は いくつ？',
    choices: ['3', '4', '5'],
    answerIndex: 1,
    reward: 2,
  },
  {
    id: 'n16',
    difficulty: 'normal',
    question: 'うれしいときや かなしいときに、めの なかから でてくる ものは？',
    choices: ['よだれ', 'あせ', 'なみだ'],
    answerIndex: 2,
    reward: 2,
  },
  {
    id: 'n17',
    difficulty: 'normal',
    question: 'よぞらの とおくの おほしさまを おおきく みる どうぐは どれ？',
    choices: ['ぼうえんきょう', 'はさみ', 'じょうぎ'],
    answerIndex: 0,
    reward: 2,
  },
  {
    id: 'n18',
    difficulty: 'normal',
    question: '「あか」と「あお」を まぜると なにいろに なるかな？',
    choices: ['みどり', 'むらさき', 'きいろ'],
    answerIndex: 1,
    reward: 2,
  },
  {
    id: 'n19',
    difficulty: 'normal',
    question: 'はるに ピンクや しろの はなが さいて、「おはなみ」を する きは？',
    choices: ['さくら', 'まつ', 'もみじ'],
    answerIndex: 0,
    reward: 2,
  },
  {
    id: 'n20',
    difficulty: 'normal',
    question: 'こうばんや パトカーで おしごとを して、まちの あんぜんを まもってくれる ひとは？',
    choices: ['けいさつかん', 'コックさん', 'はなやさん'],
    answerIndex: 0,
    reward: 2,
  },

  // むずかしい（せいかいで +4マス！）
  {
    id: 'h1',
    difficulty: 'hard',
    question: 'うみがめの あかちゃんが たまごから かえったあと、いちばんに むかうのは どっち？',
    choices: ['うみのほう', 'やまのほう', 'もりのおく'],
    answerIndex: 0,
    reward: 4,
  },
  {
    id: 'h2',
    difficulty: 'hard',
    question: 'たべると おなかが いっぱいに なるのに、あなだらけの たべものは どれ？',
    choices: ['ドーナツ', 'おにぎり', 'プリン'],
    answerIndex: 0,
    reward: 4,
  },
  {
    id: 'h3',
    difficulty: 'hard',
    question: '5 ＋ 7 は いくつ？',
    choices: ['11', '12', '13'],
    answerIndex: 1,
    reward: 4,
  },
  {
    id: 'h4',
    difficulty: 'hard',
    question: 'ぺんぎんが とっても とくいなのは どっち？',
    choices: ['おそらを とぶこと', 'うみのなかを およぐこと', 'きに のぼること'],
    answerIndex: 1,
    reward: 4,
  },
  {
    id: 'h5',
    difficulty: 'hard',
    question: '1しゅうかんは 7にち。では 2しゅうかんは なんにち？',
    choices: ['12にち', '14にち', '16にち'],
    answerIndex: 1,
    reward: 4,
  },
  {
    id: 'h6',
    difficulty: 'hard',
    question: 'ちいさいときは おみずのなかで しっぽが あって、おおきくなると あしが はえて ピョンピョン はねる いきものは？',
    choices: ['メダカ', 'カエル', 'カメ'],
    answerIndex: 1,
    reward: 4,
  },
  {
    id: 'h7',
    difficulty: 'hard',
    question: 'うえから よんでも したから よんでも おなじ ことばは どれ？',
    choices: ['しんぶんし', 'すいか', 'バナナ'],
    answerIndex: 0,
    reward: 4,
  },
  {
    id: 'h8',
    difficulty: 'hard',
    question: 'せかいで いちばん おおきな どうぶつは、りくと うみの どっちに すんでいる？',
    choices: ['りく（アフリカゾウ）', 'うみ（シロナガスクジラ）', 'そら（ワシ）'],
    answerIndex: 1,
    reward: 4,
  },
  {
    id: 'h9',
    difficulty: 'hard',
    question: '1ねんの なかで、いちばん ひるまが ながい ころは どの きせつ？',
    choices: ['はる', 'なつ', 'ふゆ'],
    answerIndex: 1,
    reward: 4,
  },
  {
    id: 'h10',
    difficulty: 'hard',
    question: '9 ＋ 8 は いくつ？',
    choices: ['16', '17', '18'],
    answerIndex: 1,
    reward: 4,
  },
  {
    id: 'h11',
    difficulty: 'hard',
    question: 'うみの いきものの イカ。あし（うで）は ぜんぶで なんぼん？',
    choices: ['6ぽん', '8ほん', '10ぽん'],
    answerIndex: 2,
    reward: 4,
  },
  {
    id: 'h12',
    difficulty: 'hard',
    question: 'つぎの なかで、あしの かずが いちばん おおい いきものは どれ？',
    choices: ['アリ（6ぽん）', 'クモ（8ほん）', 'イヌ（4ほん）'],
    answerIndex: 1,
    reward: 4,
  },
  {
    id: 'h13',
    difficulty: 'hard',
    question: '1かげつが 28にち（うるうどしは 29にち）しか ない つきは なんがつ？',
    choices: ['1がつ', '2がつ', '4がつ'],
    answerIndex: 1,
    reward: 4,
  },
  {
    id: 'h14',
    difficulty: 'hard',
    question: 'とりは とりでも、そらを とべずに とっても はやく はしる とりは どれ？',
    choices: ['すずめ', 'ダチョウ', 'つばめ'],
    answerIndex: 1,
    reward: 4,
  },
  {
    id: 'h15',
    difficulty: 'hard',
    question: 'うえから よんでも したから よんでも おなじ、3もじの たべものは どれ？',
    choices: ['トマト', 'プリン', 'カレー'],
    answerIndex: 0,
    reward: 4,
  },
  {
    id: 'h16',
    difficulty: 'hard',
    question: '6 × 2（6が 2つぶん）は いくつ？',
    choices: ['10', '12', '14'],
    answerIndex: 1,
    reward: 4,
  },
  {
    id: 'h17',
    difficulty: 'hard',
    question: '1じかんは 60ぷん。では、2じかんは なんぷん？',
    choices: ['100ぷん', '120ぷん', '140ぷん'],
    answerIndex: 1,
    reward: 4,
  },
  {
    id: 'h18',
    difficulty: 'hard',
    question: 'ゾウの ながい はなで できることは どれ？',
    choices: ['おみずを すうこと', 'そらを とぶこと', 'こおりを つくること'],
    answerIndex: 0,
    reward: 4,
  },
  {
    id: 'h19',
    difficulty: 'hard',
    question: 'ちきゅうから みて、いちばん ちかくに ある てんたい（ほしの なかま）は どれ？',
    choices: ['つき', 'たいよう', 'かせい'],
    answerIndex: 0,
    reward: 4,
  },
  {
    id: 'h20',
    difficulty: 'hard',
    question: '15 － 8 は いくつ？',
    choices: ['6', '7', '8'],
    answerIndex: 1,
    reward: 4,
  },
];

export const SQUARE_VISUAL_MAP: Record<
  SquareType,
  { bg: string; border: string; lip: string; text: string; shortLabel: string }
> = {
  start: {
    bg: '#FEF3C7',
    border: '#F59E0B',
    lip: '#D97706',
    text: '#78350F',
    shortLabel: 'スタート',
  },
  goal: {
    bg: '#FEE2E2',
    border: '#EF4444',
    lip: '#B91C1C',
    text: '#7F1D1D',
    shortLabel: 'ゴール',
  },
  normal: {
    bg: '#FFFDF7',
    border: '#D5DEC6',
    lip: '#B7C4A2',
    text: '#3F4636',
    shortLabel: '',
  },
  forward: {
    bg: '#DCFCE7',
    border: '#22C55E',
    lip: '#15803D',
    text: '#14532D',
    shortLabel: 'すすむ',
  },
  back: {
    bg: '#FFEDD5',
    border: '#FB923C',
    lip: '#C2410C',
    text: '#7C2D12',
    shortLabel: 'もどる',
  },
  bonus_roll: {
    bg: '#FEF9C3',
    border: '#EAB308',
    lip: '#A16207',
    text: '#713F12',
    shortLabel: 'もう1かい',
  },
  rest: {
    bg: '#E0E7FF',
    border: '#818CF8',
    lip: '#4338CA',
    text: '#312E81',
    shortLabel: 'おやすみ',
  },
  quiz: {
    bg: '#E0F2FE',
    border: '#38BDF8',
    lip: '#0284C7',
    text: '#0C4A6E',
    shortLabel: 'なぞなぞ',
  },
  swap: {
    bg: '#EDE9FE',
    border: '#A78BFA',
    lip: '#6D28D9',
    text: '#4C1D95',
    shortLabel: 'いれかえ',
  },
  item: {
    bg: '#FCE7F3',
    border: '#F472B6',
    lip: '#BE185D',
    text: '#831843',
    shortLabel: 'あいてむ',
  },
  master_dice: {
    bg: '#FEF9C3',
    border: '#0891B2',
    lip: '#0E7490',
    text: '#164E63',
    shortLabel: 'マスター',
  },
  prefecture: {
    bg: '#EFF6FF',
    border: '#2563EB',
    lip: '#1D4ED8',
    text: '#1E3A8A',
    shortLabel: 'とどうふけん',
  },
};

export function getCharacterById(id: string): CharacterItem {
  return CHARACTER_DATA.find((c) => c.id === id) ?? CHARACTER_DATA[0];
}

export function getColorById(id: string): PlayerColorOption {
  return PLAYER_COLORS.find((c) => c.id === id) ?? PLAYER_COLORS[0];
}

export function getCourseById(id: CourseOption['id']): CourseOption {
  return COURSE_OPTIONS.find((c) => c.id === id) ?? COURSE_OPTIONS[1];
}

export function getItemById(id: ItemId): ItemDefinition {
  return ITEM_LIST.find((item) => item.id === id) ?? ITEM_LIST[0];
}

/** 出現比率に基づいてアイテムをランダム抽選 */
export function pickRandomItemId(ratios: ItemRatios = DEFAULT_ITEM_RATIOS): ItemId {
  const entries = ITEM_LIST.map((item) => ({
    id: item.id,
    weight: Math.max(0, Number(ratios[item.id] ?? 0)),
  })).filter((e) => e.weight > 0);

  if (entries.length === 0) {
    return 'silver_dice';
  }

  const totalWeight = entries.reduce((sum, e) => sum + e.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const entry of entries) {
    roll -= entry.weight;
    if (roll <= 0) return entry.id;
  }
  return entries[entries.length - 1].id;
}

/** 出現比率に基づいてマス種別を抽選 */
export function buildWeightedSquareDeck(
  count: number,
  ratios: SquareRatios
): ConfigurableSquareType[] {
  const safeRatios: SquareRatios = {
    quiz: Math.max(0, Number(ratios.quiz ?? 0)),
    item: Math.max(0, Number(ratios.item ?? 0)),
    forward: Math.max(0, Number(ratios.forward ?? 0)),
    back: Math.max(0, Number(ratios.back ?? 0)),
    bonus_roll: Math.max(0, Number(ratios.bonus_roll ?? 0)),
    rest: Math.max(0, Number(ratios.rest ?? 0)),
    swap: Math.max(0, Number(ratios.swap ?? 0)),
    master_dice: Math.max(0, Number(ratios.master_dice ?? 0)),
    normal: Math.max(0, Number(ratios.normal ?? 0)),
  };

  const keys = Object.keys(safeRatios) as ConfigurableSquareType[];
  const totalWeight = keys.reduce((sum, k) => sum + safeRatios[k], 0);
  if (totalWeight <= 0) {
    return Array.from({ length: count }, () => 'normal');
  }

  // 最大剰余法で設定比率にぴったり近づけつつシャッフルして均等配置
  const exactCounts = keys.map((key) => {
    const exact = (safeRatios[key] / totalWeight) * count;
    const base = Math.floor(exact);
    return { key, base, rem: exact - base };
  });

  let assigned = exactCounts.reduce((sum, e) => sum + e.base, 0);
  const byRemainder = [...exactCounts].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < count - assigned; i++) {
    byRemainder[i % byRemainder.length].base += 1;
  }

  const deck: ConfigurableSquareType[] = [];
  exactCounts.forEach((e) => {
    for (let j = 0; j < e.base; j++) {
      deck.push(e.key);
    }
  });

  // Fisher-Yates shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  // 同じイベントマスがなるべく連続しないように軽く調整
  for (let i = 1; i < deck.length - 1; i++) {
    if (deck[i] === deck[i - 1] && deck[i] !== 'normal') {
      const swapIdx = deck.findIndex((t, idx) => idx > i && t !== deck[i - 1]);
      if (swapIdx !== -1) {
        [deck[i], deck[swapIdx]] = [deck[swapIdx], deck[i]];
      }
    }
  }

  return deck;
}

/**
 * コースの長さと設定された出現比率に応じたすごろく盤面を生成する
 */
export function generateBoard(
  courseId: CourseOption['id'],
  squareRatios: SquareRatios = DEFAULT_SQUARE_RATIOS
): BoardSquare[] {
  const course = getCourseById(courseId);
  const total = course.totalSquares;
  const squares: BoardSquare[] = [];

  const middleCount = Math.max(0, total - 4); // start(0), 1, total-2, goal(total-1)
  const deck = buildWeightedSquareDeck(middleCount, squareRatios);
  let deckCursor = 0;

  // テンプレート循環用カウンター
  const cursors: Record<string, number> = {
    forward: 0,
    back: 0,
    bonus_roll: 0,
    rest: 0,
    quiz: 0,
    swap: 0,
    item: 0,
    master_dice: 0,
  };

  for (let i = 0; i < total; i++) {
    if (i === 0) {
      squares.push({
        index: 0,
        type: 'start',
        title: 'スタート',
        description: 'ここから ゴールを めざして しゅっぱつ！',
        emoji: '🚩',
      });
      continue;
    }

    if (i === total - 1) {
      squares.push({
        index: i,
        type: 'goal',
        title: 'ゴール！',
        description: 'やったー！ゴールに とうちゃくしたよ！',
        emoji: '🏁',
      });
      continue;
    }

    // スタート直後(1)はふつうのマスにする
    if (i === 1) {
      squares.push({
        index: i,
        type: 'normal',
        title: 'しゅっぱつのみち',
        description: 'いいスタートだね！',
        emoji: '🌼',
      });
      continue;
    }

    // ゴール直前(total - 2)はおやすみ・もどるを避ける
    if (i === total - 2) {
      if ((squareRatios.bonus_roll ?? 0) > 0) {
        squares.push({
          index: i,
          type: 'bonus_roll',
          title: 'もうすぐゴール！',
          description: 'ゴールは めのまえ！もう1かい サイコロをふろう。',
          emoji: '🎉',
        });
      } else {
        squares.push({
          index: i,
          type: 'normal',
          title: 'もうすぐゴール！',
          description: 'ゴールは めのまえ！がんばろう。',
          emoji: '✨',
        });
      }
      continue;
    }

    const pickedType = deck[deckCursor++] ?? 'normal';

    if (pickedType === 'normal') {
      squares.push({
        index: i,
        type: 'normal',
        title: 'のんびりマス',
        description: 'つぎのターンに またすすもう。',
        emoji: i % 4 === 0 ? '🍀' : i % 3 === 0 ? '🌸' : '・',
      });
      continue;
    }

    const pool = EVENT_TEMPLATES[pickedType];
    const template = pool[cursors[pickedType] % pool.length];
    cursors[pickedType]++;

    // 序盤で戻りすぎないよう保護
    let delta = template.delta;
    if (pickedType === 'back' && i <= 3) {
      delta = -1;
    }
    // ゴールを飛び越えすぎないようにforwardを調整
    if (pickedType === 'forward' && delta && i + delta >= total - 1) {
      delta = 1;
    }

    squares.push({
      ...template,
      index: i,
      delta,
      description:
        pickedType === 'forward' && delta !== template.delta
          ? `${delta}マスすすもう！`
          : pickedType === 'back' && delta !== template.delta
          ? `${Math.abs(delta ?? 1)}マスもどるよ。`
          : template.description,
    });
  }

  return squares;
}
