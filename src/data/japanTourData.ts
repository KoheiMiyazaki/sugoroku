import type {
  BoardSquare,
  JapanPrefectureMeta,
  JapanPrefectureQuiz,
  JapanQuizGenre,
  JapanRegionId,
  QuizItem,
  SquareRatios,
} from '../types/game';
import {
  DEFAULT_SQUARE_RATIOS,
  EVENT_TEMPLATES,
  buildWeightedSquareDeck,
} from './gameData';
import { JAPAN_QUIZ_EAST } from './japanQuizEast';
import { JAPAN_QUIZ_WEST } from './japanQuizWest';

/**
 * 【日本いっしゅうコース：データ定義】
 * 47都道府県のマスターデータ・141問のご当地クイズ・環状ルート生成ロジックを
 * ここに一括分離しています。
 *
 * TODO: 画像差し替え用パス（将来アイコンや県シルエットを実画像にする場合）
 */

export interface JapanRegionMeta {
  id: JapanRegionId;
  label: string;
  shortLabel: string;
  emoji: string;
}

export const JAPAN_REGIONS: JapanRegionMeta[] = [
  { id: 'hokkaido_tohoku', label: '北海道・東北', shortLabel: '北・東北', emoji: '❄️' },
  { id: 'kanto', label: '関東', shortLabel: '関東', emoji: '🗼' },
  { id: 'chubu', label: '中部', shortLabel: '中部', emoji: '🗻' },
  { id: 'kansai', label: '関西', shortLabel: '関西', emoji: '🏯' },
  { id: 'chugoku_shikoku', label: '中国・四国', shortLabel: '中・四国', emoji: '🌉' },
  { id: 'kyushu_okinawa', label: '九州・沖縄', shortLabel: '九・沖縄', emoji: '🌺' },
];

export const JAPAN_GENRE_META: Record<
  JapanQuizGenre,
  { label: string; emoji: string; bg: string; border: string; text: string }
> = {
  food: {
    label: 'たべもの・めいぶつ',
    emoji: '🍱',
    bg: '#FFF7ED',
    border: '#FDBA74',
    text: '#9A3412',
  },
  festival: {
    label: 'おまつり・ぎょうじ',
    emoji: '🏮',
    bg: '#FDF2F8',
    border: '#F9A8D4',
    text: '#9D174D',
  },
  geography: {
    label: '日本一・ちり・名所',
    emoji: '⛰️',
    bg: '#ECFDF5',
    border: '#6EE7B7',
    text: '#065F46',
  },
};

/**
 * 時計回りに日本列島を1周する47都道府県マスター配列（県庁所在地の実際の緯度・経度）
 * 全47都道府県（JISコード1〜47）を重複なく1回ずつ収録。
 */
export const JAPAN_PREFECTURES: JapanPrefectureMeta[] = [
  { code: 1, name: '北海道', shortName: '北海道', kana: 'ほっかいどう', capital: '札幌', capitalKana: 'さっぽろ', lat: 43.0642, lng: 141.3469, region: 'hokkaido_tohoku', emoji: '❄️', ferryFromPrev: true, relayFromPrevOverride: 5 },
  { code: 2, name: '青森県', shortName: '青森', kana: 'あおもりけん', capital: '青森', capitalKana: 'あおもり', lat: 40.8246, lng: 140.74, region: 'hokkaido_tohoku', emoji: '🍎', ferryFromPrev: true, relayFromPrevOverride: 3 },
  { code: 3, name: '岩手県', shortName: '岩手', kana: 'いわてけん', capital: '盛岡', capitalKana: 'もりおか', lat: 39.7036, lng: 141.1527, region: 'hokkaido_tohoku', emoji: '🍜' },
  { code: 4, name: '宮城県', shortName: '宮城', kana: 'みやぎけん', capital: '仙台', capitalKana: 'せんだい', lat: 38.2688, lng: 140.8721, region: 'hokkaido_tohoku', emoji: '🎋' },
  { code: 7, name: '福島県', shortName: '福島', kana: 'ふくしまけん', capital: '福島', capitalKana: 'ふくしま', lat: 37.75, lng: 140.4678, region: 'hokkaido_tohoku', emoji: '🍑' },
  { code: 8, name: '茨城県', shortName: '茨城', kana: 'いばらきけん', capital: '水戸', capitalKana: 'みと', lat: 36.3418, lng: 140.4468, region: 'kanto', emoji: '🫘' },
  { code: 12, name: '千葉県', shortName: '千葉', kana: 'ちばけん', capital: '千葉', capitalKana: 'ちば', lat: 35.6051, lng: 140.1233, region: 'kanto', emoji: '🥜' },
  { code: 13, name: '東京都', shortName: '東京', kana: 'とうきょうと', capital: '東京', capitalKana: 'とうきょう', lat: 35.6895, lng: 139.6917, region: 'kanto', emoji: '🗼' },
  { code: 14, name: '神奈川県', shortName: '神奈川', kana: 'かながわけん', capital: '横浜', capitalKana: 'よこはま', lat: 35.4478, lng: 139.6425, region: 'kanto', emoji: '⚓' },
  { code: 22, name: '静岡県', shortName: '静岡', kana: 'しずおかけん', capital: '静岡', capitalKana: 'しずおか', lat: 34.9769, lng: 138.3831, region: 'chubu', emoji: '🍵' },
  { code: 23, name: '愛知県', shortName: '愛知', kana: 'あいちけん', capital: '名古屋', capitalKana: 'なごや', lat: 35.1802, lng: 136.9066, region: 'chubu', emoji: '🍤' },
  { code: 24, name: '三重県', shortName: '三重', kana: 'みえけん', capital: '津', capitalKana: 'つ', lat: 34.7303, lng: 136.5086, region: 'kansai', emoji: '⛩️' },
  { code: 30, name: '和歌山県', shortName: '和歌山', kana: 'わかやまけん', capital: '和歌山', capitalKana: 'わかやま', lat: 34.226, lng: 135.1675, region: 'kansai', emoji: '🍊' },
  { code: 36, name: '徳島県', shortName: '徳島', kana: 'とくしまけん', capital: '徳島', capitalKana: 'とくしま', lat: 34.0658, lng: 134.5593, region: 'chugoku_shikoku', emoji: '🌀', ferryFromPrev: true, relayFromPrevOverride: 2 },
  { code: 39, name: '高知県', shortName: '高知', kana: 'こうちけん', capital: '高知', capitalKana: 'こうち', lat: 33.5597, lng: 133.5311, region: 'chugoku_shikoku', emoji: '🐟' },
  { code: 38, name: '愛媛県', shortName: '愛媛', kana: 'えひめけん', capital: '松山', capitalKana: 'まつやま', lat: 33.8416, lng: 132.7657, region: 'chugoku_shikoku', emoji: '🍊' },
  { code: 44, name: '大分県', shortName: '大分', kana: 'おおいたけん', capital: '大分', capitalKana: 'おおいた', lat: 33.2382, lng: 131.6126, region: 'kyushu_okinawa', emoji: '♨️', ferryFromPrev: true, relayFromPrevOverride: 2 },
  { code: 45, name: '宮崎県', shortName: '宮崎', kana: 'みやざきけん', capital: '宮崎', capitalKana: 'みやざき', lat: 31.9111, lng: 131.4239, region: 'kyushu_okinawa', emoji: '🥭' },
  { code: 46, name: '鹿児島県', shortName: '鹿児島', kana: 'かごしまけん', capital: '鹿児島', capitalKana: 'かごしま', lat: 31.5602, lng: 130.5581, region: 'kyushu_okinawa', emoji: '🌋' },
  { code: 47, name: '沖縄県', shortName: '沖縄', kana: 'おきなわけん', capital: '那覇', capitalKana: 'なは', lat: 26.2124, lng: 127.6809, region: 'kyushu_okinawa', emoji: '🌺', ferryFromPrev: true, relayFromPrevOverride: 3 },
  { code: 42, name: '長崎県', shortName: '長崎', kana: 'ながさきけん', capital: '長崎', capitalKana: 'ながさき', lat: 32.7448, lng: 129.8737, region: 'kyushu_okinawa', emoji: '🍰', ferryFromPrev: true, relayFromPrevOverride: 3 },
  { code: 43, name: '熊本県', shortName: '熊本', kana: 'くまもとけん', capital: '熊本', capitalKana: 'くまもと', lat: 32.7898, lng: 130.7417, region: 'kyushu_okinawa', emoji: '🍉', ferryFromPrev: true, relayFromPrevOverride: 2 },
  { code: 41, name: '佐賀県', shortName: '佐賀', kana: 'さがけん', capital: '佐賀', capitalKana: 'さが', lat: 33.2494, lng: 130.2988, region: 'kyushu_okinawa', emoji: '🎈' },
  { code: 40, name: '福岡県', shortName: '福岡', kana: 'ふくおかけん', capital: '福岡', capitalKana: 'ふくおか', lat: 33.6064, lng: 130.4183, region: 'kyushu_okinawa', emoji: '🍜' },
  { code: 35, name: '山口県', shortName: '山口', kana: 'やまぐちけん', capital: '山口', capitalKana: 'やまぐち', lat: 34.1858, lng: 131.4714, region: 'chugoku_shikoku', emoji: '🐡' },
  { code: 34, name: '広島県', shortName: '広島', kana: 'ひろしまけん', capital: '広島', capitalKana: 'ひろしま', lat: 34.3963, lng: 132.4594, region: 'chugoku_shikoku', emoji: '🍁' },
  { code: 32, name: '島根県', shortName: '島根', kana: 'しまねけん', capital: '松江', capitalKana: 'まつえ', lat: 35.4723, lng: 133.0505, region: 'chugoku_shikoku', emoji: '⛩️' },
  { code: 31, name: '鳥取県', shortName: '鳥取', kana: 'とっとりけん', capital: '鳥取', capitalKana: 'とっとり', lat: 35.5036, lng: 134.2383, region: 'chugoku_shikoku', emoji: '🐪' },
  { code: 33, name: '岡山県', shortName: '岡山', kana: 'おかやまけん', capital: '岡山', capitalKana: 'おかやま', lat: 34.6618, lng: 133.935, region: 'chugoku_shikoku', emoji: '🍑' },
  { code: 37, name: '香川県', shortName: '香川', kana: 'かがわけん', capital: '高松', capitalKana: 'たかまつ', lat: 34.3401, lng: 134.0434, region: 'chugoku_shikoku', emoji: '🍲', ferryFromPrev: true, relayFromPrevOverride: 2 },
  { code: 28, name: '兵庫県', shortName: '兵庫', kana: 'ひょうごけん', capital: '神戸', capitalKana: 'こうべ', lat: 34.6913, lng: 135.183, region: 'kansai', emoji: '🏰', ferryFromPrev: true, relayFromPrevOverride: 2 },
  { code: 27, name: '大阪府', shortName: '大阪', kana: 'おおさかふ', capital: '大阪', capitalKana: 'おおさか', lat: 34.6863, lng: 135.52, region: 'kansai', emoji: '🐙' },
  { code: 29, name: '奈良県', shortName: '奈良', kana: 'ならけん', capital: '奈良', capitalKana: 'なら', lat: 34.6853, lng: 135.8327, region: 'kansai', emoji: '🦌' },
  { code: 26, name: '京都府', shortName: '京都', kana: 'きょうとふ', capital: '京都', capitalKana: 'きょうと', lat: 35.0214, lng: 135.7556, region: 'kansai', emoji: '🍵' },
  { code: 25, name: '滋賀県', shortName: '滋賀', kana: 'しがけん', capital: '大津', capitalKana: 'おおつ', lat: 35.0045, lng: 135.8686, region: 'kansai', emoji: '🌊' },
  { code: 21, name: '岐阜県', shortName: '岐阜', kana: 'ぎふけん', capital: '岐阜', capitalKana: 'ぎふ', lat: 35.3912, lng: 136.7223, region: 'chubu', emoji: '⛰️' },
  { code: 18, name: '福井県', shortName: '福井', kana: 'ふくいけん', capital: '福井', capitalKana: 'ふくい', lat: 36.0652, lng: 136.2219, region: 'chubu', emoji: '🦖' },
  { code: 17, name: '石川県', shortName: '石川', kana: 'いしかわけん', capital: '金沢', capitalKana: 'かなざわ', lat: 36.5947, lng: 136.6256, region: 'chubu', emoji: '✨' },
  { code: 16, name: '富山県', shortName: '富山', kana: 'とやまけん', capital: '富山', capitalKana: 'とやま', lat: 36.6953, lng: 137.2113, region: 'chubu', emoji: '🌷' },
  { code: 20, name: '長野県', shortName: '長野', kana: 'ながのけん', capital: '長野', capitalKana: 'ながの', lat: 36.6513, lng: 138.181, region: 'chubu', emoji: '⛷️' },
  { code: 19, name: '山梨県', shortName: '山梨', kana: 'やまなしけん', capital: '甲府', capitalKana: 'こうふ', lat: 35.6639, lng: 138.5684, region: 'chubu', emoji: '🍇' },
  { code: 11, name: '埼玉県', shortName: '埼玉', kana: 'さいたまけん', capital: 'さいたま', capitalKana: 'さいたま', lat: 35.857, lng: 139.6489, region: 'kanto', emoji: '🍠' },
  { code: 10, name: '群馬県', shortName: '群馬', kana: 'ぐんまけん', capital: '前橋', capitalKana: 'まえばし', lat: 36.3912, lng: 139.0609, region: 'kanto', emoji: '♨️' },
  { code: 9, name: '栃木県', shortName: '栃木', kana: 'とちぎけん', capital: '宇都宮', capitalKana: 'うつのみや', lat: 36.5657, lng: 139.8836, region: 'kanto', emoji: '🍓' },
  { code: 15, name: '新潟県', shortName: '新潟', kana: 'にいがたけん', capital: '新潟', capitalKana: 'にいがた', lat: 37.9024, lng: 139.0232, region: 'chubu', emoji: '🍚' },
  { code: 6, name: '山形県', shortName: '山形', kana: 'やまがたけん', capital: '山形', capitalKana: 'やまがた', lat: 38.2404, lng: 140.3633, region: 'hokkaido_tohoku', emoji: '🍒' },
  { code: 5, name: '秋田県', shortName: '秋田', kana: 'あきたけん', capital: '秋田', capitalKana: 'あきた', lat: 39.7186, lng: 140.1024, region: 'hokkaido_tohoku', emoji: '👹' },
];

/** 全47都道府県 × 3ジャンル = 計141問のご当地クイズ配列 */
export const JAPAN_QUIZ_LIST: JapanPrefectureQuiz[] = [
  ...JAPAN_QUIZ_EAST,
  ...JAPAN_QUIZ_WEST,
];

/** 都道府県コードからメタ情報を引くマップ */
export const JAPAN_PREFECTURE_MAP: Record<number, JapanPrefectureMeta> =
  Object.fromEntries(JAPAN_PREFECTURES.map((p) => [p.code, p]));

/** 都道府県コードごとに3問をまとめたマップ */
const JAPAN_QUIZ_BY_CODE: Record<number, JapanPrefectureQuiz[]> = {};
for (const q of JAPAN_QUIZ_LIST) {
  if (!JAPAN_QUIZ_BY_CODE[q.prefectureCode]) {
    JAPAN_QUIZ_BY_CODE[q.prefectureCode] = [];
  }
  JAPAN_QUIZ_BY_CODE[q.prefectureCode].push(q);
}

/**
 * 指定された都道府県のご当地クイズ3問からランダムで1問を選び、
 * 選択肢の並びも毎回ランダムにシャッフルして返す（正解位置の偏りを防ぐ）。
 */
export function pickJapanQuiz(prefectureCode: number): QuizItem {
  const pref = JAPAN_PREFECTURE_MAP[prefectureCode];
  const pool = JAPAN_QUIZ_BY_CODE[prefectureCode] ?? [];
  const chosen =
    pool.length > 0
      ? pool[Math.floor(Math.random() * pool.length)]
      : JAPAN_QUIZ_LIST[0];

  const indexedChoices = chosen.choices.map((text, idx) => ({
    text,
    isCorrect: idx === chosen.answerIndex,
  }));
  for (let i = indexedChoices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexedChoices[i], indexedChoices[j]] = [indexedChoices[j], indexedChoices[i]];
  }
  const newAnswerIndex = Math.max(
    0,
    indexedChoices.findIndex((c) => c.isCorrect)
  );

  return {
    id: chosen.id,
    difficulty: 'normal',
    question: chosen.question,
    choices: indexedChoices.map((c) => c.text),
    answerIndex: newAnswerIndex,
    reward: 3, // 正解時は次回 +3マスバフ
    explanation: chosen.explanation,
    genre: chosen.genre,
    prefectureName: pref?.name ?? '',
    isJapanQuiz: true,
  };
}

/** 2点間の地球上の距離（km）をハバーサインの公式で計算 */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** 隣り合う県庁所在地間の距離に応じた中継マス数（1〜5マス） */
export function getRelayCountForSegment(
  from: JapanPrefectureMeta,
  to: JapanPrefectureMeta
): number {
  if (typeof to.relayFromPrevOverride === 'number') {
    return to.relayFromPrevOverride;
  }
  const km = haversineKm(from.lat, from.lng, to.lat, to.lng);
  if (km < 70) return 1;
  if (km < 130) return 2;
  if (km < 220) return 3;
  if (km < 320) return 4;
  return 5;
}

/** 環状ボード上の最短距離（マス数） */
export function circularDistance(a: number, b: number, total: number): number {
  if (total <= 0) return 0;
  const diff = Math.abs(a - b) % total;
  return Math.min(diff, total - diff);
}

/** 環状ボード上で a から forward 方向に進んだときの b までの距離 */
export function circularForwardDistance(
  from: number,
  to: number,
  total: number
): number {
  if (total <= 0) return 0;
  return ((to - from) % total + total) % total;
}

/**
 * 日本いっしゅうコースの環状盤面を生成する。
 * 47の都道府県マス＋距離に応じた中継マスで構成し、
 * ランダムな1県をスタート地点、別のランダムな1県をゴール地点に設定する。
 */
export function generateJapanTourBoard(
  squareRatios: SquareRatios = DEFAULT_SQUARE_RATIOS
): {
  board: BoardSquare[];
  startIndex: number;
  goalIndex: number;
  startPrefectureCode: number;
  goalPrefectureCode: number;
} {
  const n = JAPAN_PREFECTURES.length;
  const segmentRelayCounts: number[] = [];
  let totalRelays = 0;

  for (let i = 0; i < n; i++) {
    const from = JAPAN_PREFECTURES[i];
    const to = JAPAN_PREFECTURES[(i + 1) % n];
    const count = getRelayCountForSegment(from, to);
    segmentRelayCounts.push(count);
    totalRelays += count;
  }

  // 既存比率ルールに基づいて全中継マスの効果デッキを作成
  const deck = buildWeightedSquareDeck(totalRelays, squareRatios);
  let deckCursor = 0;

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

  // スタートとゴールは同じ県庁所在地（日本いっしゅう）
  const startPrefIdx = Math.floor(Math.random() * n);
  const goalPrefIdx = startPrefIdx;

  const board: BoardSquare[] = [];
  let startIndex = 0;
  let goalIndex = 0;

  for (let i = 0; i < n; i++) {
    const pref = JAPAN_PREFECTURES[i];
    const nextPref = JAPAN_PREFECTURES[(i + 1) % n];
    const isStart = i === startPrefIdx;
    const isGoal = i === goalPrefIdx;

    if (isStart) startIndex = board.length;
    if (isGoal) goalIndex = board.length;

    board.push({
      index: board.length,
      type: 'prefecture',
      title: pref.shortName,
      description: `${pref.name}（けんちょうしょざいち：${pref.capital}）だよ！とまると ごとうちクイズ！`,
      emoji: pref.emoji,
      prefectureCode: pref.code,
      prefectureName: pref.name,
      capitalName: pref.capital,
      region: pref.region,
      isJapanStart: isStart,
      isJapanGoal: isGoal,
    });

    const relayCount = segmentRelayCounts[i];
    const isFerry = Boolean(nextPref.ferryFromPrev);
    for (let r = 0; r < relayCount; r++) {
      const pickedType = deck[deckCursor++] ?? 'normal';
      if (pickedType === 'normal') {
        board.push({
          index: board.length,
          type: 'normal',
          title: isFerry ? 'ふねのたび' : 'たびのみち',
          description: isFerry
            ? `${pref.shortName}から ${nextPref.shortName}への うみのたび！ゆっくり すすもう。`
            : `${pref.shortName}から ${nextPref.shortName}への みちだよ。`,
          emoji: isFerry ? '🚢' : '・',
          isFerry,
          region: pref.region,
        });
      } else {
        const pool = EVENT_TEMPLATES[pickedType];
        const cursor = cursors[pickedType] ?? 0;
        const template = pool[cursor % pool.length];
        cursors[pickedType] = cursor + 1;
        board.push({
          index: board.length,
          ...template,
          isFerry,
          region: pref.region,
        });
      }
    }
  }

  return {
    board,
    startIndex,
    goalIndex,
    startPrefectureCode: JAPAN_PREFECTURES[startPrefIdx].code,
    goalPrefectureCode: JAPAN_PREFECTURES[goalPrefIdx].code,
  };
}
