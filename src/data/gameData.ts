import type {
  BoardSquare,
  CharacterCategoryId,
  CharacterItem,
  CourseOption,
  GameSettings,
  PlayerColorOption,
  QuizDifficulty,
  QuizItem,
  SquareType,
} from '../types/game';

/**
 * 【拡張性ハーネス】
 * ゲーム内の可変データ（キャラクター、カラー、コース、マス効果、クイズ、おだい）は
 * すべてこのファイルで一括定義しています。
 * 中身を書き換えるだけで別テーマのすごろく（例：さんすう、えいご、たべもの等）へ変更できます。
 */

export const GAME_CONFIG = {
  appTitle: '実況すごろく！',
  minPlayers: 1,
  maxPlayers: 10,
  defaultPlayerCount: 4,
  storageKeyPrefix: 'minna_sugoroku_v1_',
  defaultSettings: {
    soundEnabled: true,
    commentaryEnabled: true,
    exactGoal: true,
    courseId: 'standard',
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
];

// イベントマスのテンプレート配列
export const EVENT_TEMPLATES: {
  forward: Omit<BoardSquare, 'index'>[];
  back: Omit<BoardSquare, 'index'>[];
  bonus_roll: Omit<BoardSquare, 'index'>[];
  rest: Omit<BoardSquare, 'index'>[];
  quiz: Omit<BoardSquare, 'index'>[];
  swap: Omit<BoardSquare, 'index'>[];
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

/**
 * コースの長さに応じたバランスの良いすごろく盤面を生成する
 */
export function generateBoard(courseId: CourseOption['id']): BoardSquare[] {
  const course = getCourseById(courseId);
  const total = course.totalSquares;
  const squares: BoardSquare[] = [];

  // イベント配置パターン（おだいを廃止し、なぞなぞを多めに楽しく配置）
  const typeCycle: SquareType[] = [
    'normal',
    'forward',
    'quiz',
    'normal',
    'back',
    'quiz',
    'normal',
    'bonus_roll',
    'forward',
    'normal',
    'quiz',
    'rest',
    'normal',
    'swap',
    'quiz',
    'forward',
    'normal',
    'back',
    'quiz',
    'normal',
  ];

  // シャッフル用カウンター
  const cursors: Record<string, number> = {
    forward: 0,
    back: 0,
    bonus_roll: 0,
    rest: 0,
    quiz: 0,
    swap: 0,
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

    // ゴール直前(total - 2)はおやすみ・もどるを避けてワクワク演出
    if (i === total - 2) {
      squares.push({
        index: i,
        type: 'bonus_roll',
        title: 'もうすぐゴール！',
        description: 'ゴールは めのまえ！もう1かい サイコロをふろう。',
        emoji: '🎉',
      });
      continue;
    }

    // マス番号にゆらぎを加えつつバランス良くイベントを配置
    const pickedType = typeCycle[(i + Math.floor(Math.random() * 2)) % typeCycle.length];

    if (pickedType === 'normal' || pickedType === 'start' || pickedType === 'goal') {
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
