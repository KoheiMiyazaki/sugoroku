/**
 * 小学生低学年向け・熱狂的スポーツ実況 MP3 ボイスデータ
 * 【拡張性ハーネス】
 * - すべての実況音声ファイル参照はこのファイルで一括管理し、ゲームロジックから分離しています。
 * - 参考リポジトリ (jikkyou-reversi) の実況設計と同様に、歓声SEを除いた純粋なアナウンサー音声のみ
 *   （モノラル 24kHz / 64kbps MP3 / -16dB RMS マスタリング済み）を `./audio/` に格納し、
 *   1セリフ1ファイルで厳密に対応づけています。
 * - 差し替え・追加する場合は、対象カテゴリの `audio` パスと `text` を更新してください。
 */

export type CommentaryTone = 'normal' | 'warm' | 'hot' | 'oops';

export interface CommentaryLine {
  id: string;
  text: string;
  tone: CommentaryTone;
  /* 音声ファイル差し替え用相対パス（ルート直下展開前提） */
  audio: string;
}

export type CommentaryCategory =
  | 'gameStart'
  | 'turnStart'
  | 'diceRoll'
  | 'diceHigh'
  | 'diceMid'
  | 'diceLow'
  | 'normalSquare'
  | 'forward'
  | 'back'
  | 'bonusRoll'
  | 'rest'
  | 'restSkip'
  | 'swapPick'
  | 'swapDone'
  | 'quizAppear'
  | 'quizPickEasy'
  | 'quizPickNormal'
  | 'quizPickHard'
  | 'quizCorrectEasy'
  | 'quizCorrectNormal'
  | 'quizCorrectHard'
  | 'quizWrong'
  | 'bounceBack'
  | 'leadChange'
  | 'nearGoal'
  | 'goalFirst'
  | 'goalOther'
  | 'result';

/**
 * 実況音声の画面遷移待機レベル（先勝ち完全排他制御）
 *
 * 先に再生された音声が鳴り終わるまで、次に再生対象になった音声は
 * 優先度に関わらず割り込み・予約をせずスキップします。
 * - 'critical': 再生を開始できた場合、完了まで画面遷移（ターン切替・結果画面等）を待機する。
 * - 'lock' / 'skip': 再生を開始できた場合でも画面遷移を待機しない（再生中の他音声ブロックは共通）。
 */
export type CommentaryPriority = 'critical' | 'lock' | 'skip';

export const COMMENTARY_PRIORITY: Record<CommentaryCategory, CommentaryPriority> = {
  // 高優先度：再生完了まで画面遷移を待つもの
  gameStart: 'critical',
  turnStart: 'critical',
  restSkip: 'critical',
  swapDone: 'critical',
  bounceBack: 'critical',
  leadChange: 'critical',
  goalFirst: 'critical',
  goalOther: 'critical',
  result: 'critical',

  // 中優先度：画面遷移はOKだが、再生完了まで他の音声をブロックするもの
  diceHigh: 'lock',
  diceMid: 'lock',
  diceLow: 'lock',
  forward: 'lock',
  back: 'lock',
  bonusRoll: 'lock',
  rest: 'lock',
  swapPick: 'lock',
  quizCorrectEasy: 'lock',
  quizCorrectNormal: 'lock',
  quizCorrectHard: 'lock',
  quizWrong: 'lock',
  nearGoal: 'lock',

  // 低優先度：他の音声と被るタイミングなら再生をあきらめるもの
  diceRoll: 'skip',
  normalSquare: 'skip',
  quizAppear: 'skip',
  quizPickEasy: 'skip',
  quizPickNormal: 'skip',
  quizPickHard: 'skip',
};

/** 音声オン切り替え時のサンプル再生に使う代表クリップ */
export const COMMENTARY_SAMPLE_AUDIO = './audio/opening_01.mp3';

export const COMMENTARY_LINES: Record<CommentaryCategory, CommentaryLine[]> = {
  gameStart: [
    { id: 'opening_01', text: 'さあ、いよいよ スタートだー！ みんな、ゴールを めざして がんばれー！', tone: 'hot', audio: './audio/opening_01.mp3' },
    { id: 'opening_02', text: 'はじまりましたー！ みんなで すごろく！ だれが １ばんに なるかなー！', tone: 'hot', audio: './audio/opening_02.mp3' },
    { id: 'opening_03', text: 'ワクワクの だいぼうけん、スタート！ 元気よく サイコロを ふろう！', tone: 'hot', audio: './audio/opening_03.mp3' },
    { id: 'opening_04', text: 'レース かいし！ ゴールに ピッタリ とまるのは だれだー！', tone: 'hot', audio: './audio/opening_04.mp3' },
  ],

  turnStart: [
    { id: 'turn_01', text: 'さあ、つぎの ばんだー！', tone: 'normal', audio: './audio/turn_01.mp3' },
    { id: 'turn_02', text: 'でばんだー！ いってみよー！', tone: 'normal', audio: './audio/turn_02.mp3' },
    { id: 'turn_03', text: 'きたきたー！ いい め、でるかなー？', tone: 'normal', audio: './audio/turn_03.mp3' },
    { id: 'turn_04', text: 'つぎの チャレンジ！ チャンスだぞー！', tone: 'normal', audio: './audio/turn_04.mp3' },
  ],

  diceRoll: [
    { id: 'dice_roll_01', text: 'いくぞー！ コロコロ！', tone: 'normal', audio: './audio/dice_roll_01.mp3' },
    { id: 'dice_roll_02', text: 'さあ、なにが でるかー！', tone: 'normal', audio: './audio/dice_roll_02.mp3' },
    { id: 'dice_roll_03', text: 'それー！ おおきいの こーい！', tone: 'normal', audio: './audio/dice_roll_03.mp3' },
  ],

  diceHigh: [
    { id: 'dice_high_01', text: 'うおおお！ おおきいの でたー！', tone: 'hot', audio: './audio/dice_high_01.mp3' },
    { id: 'dice_high_02', text: 'すごいすごい！ おおあたりだー！', tone: 'hot', audio: './audio/dice_high_02.mp3' },
    { id: 'dice_high_03', text: 'きたー！ いっきに すすめるぞー！', tone: 'hot', audio: './audio/dice_high_03.mp3' },
    { id: 'dice_high_04', text: 'やったー！ だいジャンプの チャンスだー！', tone: 'hot', audio: './audio/dice_high_04.mp3' },
  ],

  diceMid: [
    { id: 'dice_mid_01', text: 'よしっ！ いい ペースだよ！', tone: 'normal', audio: './audio/dice_mid_01.mp3' },
    { id: 'dice_mid_02', text: 'ナイス！ どんどん すすめ！', tone: 'normal', audio: './audio/dice_mid_02.mp3' },
    { id: 'dice_mid_03', text: 'ばっちり！ いってみよー！', tone: 'normal', audio: './audio/dice_mid_03.mp3' },
  ],

  diceLow: [
    { id: 'dice_low_01', text: 'いっぽずつ いこう！', tone: 'normal', audio: './audio/dice_low_01.mp3' },
    { id: 'dice_low_02', text: 'じっくり まえへ すすむぞ！', tone: 'normal', audio: './audio/dice_low_02.mp3' },
    { id: 'dice_low_03', text: 'だいじょうぶ、つぎが あるぞ！', tone: 'normal', audio: './audio/dice_low_03.mp3' },
  ],

  normalSquare: [
    { id: 'normal_01', text: 'ぶじに とうちゃく！ いい ペースだ！', tone: 'normal', audio: './audio/normal_01.mp3' },
    { id: 'normal_02', text: 'ナイス ラン！ つぎも がんばろう！', tone: 'normal', audio: './audio/normal_02.mp3' },
    { id: 'normal_03', text: 'オーケー！ どんどん ゴールへ ちかづいてるぞ！', tone: 'warm', audio: './audio/normal_03.mp3' },
  ],

  forward: [
    { id: 'forward_01', text: 'ラッキーだー！ まえへ すすむぞー！', tone: 'warm', audio: './audio/forward_01.mp3' },
    { id: 'forward_02', text: 'ロケット はっしゃー！ おおきく ジャンプだー！', tone: 'warm', audio: './audio/forward_02.mp3' },
    { id: 'forward_03', text: 'やったやったー！ ぐんぐん いくぞー！', tone: 'warm', audio: './audio/forward_03.mp3' },
    { id: 'forward_04', text: 'ビュイーン！ かぜに のって スピードアップ！', tone: 'warm', audio: './audio/forward_04.mp3' },
    { id: 'forward_05', text: 'ラッキーマス、ゲットー！ まえへ ゴー！', tone: 'warm', audio: './audio/forward_05.mp3' },
  ],

  back: [
    { id: 'back_01', text: 'ああっと！ うしろへ バックだー！', tone: 'oops', audio: './audio/back_01.mp3' },
    { id: 'back_02', text: 'おっとっとー！ まけるなー！', tone: 'oops', audio: './audio/back_02.mp3' },
    { id: 'back_03', text: 'どんまい、どんまい！ ここから だー！', tone: 'oops', audio: './audio/back_03.mp3' },
    { id: 'back_04', text: 'バナナに すべったー！ つぎ がんばろう！', tone: 'oops', audio: './audio/back_04.mp3' },
    { id: 'back_05', text: 'ありゃりゃ！ まだまだ わかんないぞー！', tone: 'oops', audio: './audio/back_05.mp3' },
  ],

  bonusRoll: [
    { id: 'bonus_01', text: 'やったー！ もう いっかい、だー！', tone: 'hot', audio: './audio/bonus_01.mp3' },
    { id: 'bonus_02', text: 'ラッキーボーナス！ おかわり サイコロだー！', tone: 'hot', audio: './audio/bonus_02.mp3' },
    { id: 'bonus_03', text: 'きたきたー！ れんぞく チャレンジだー！', tone: 'hot', audio: './audio/bonus_03.mp3' },
    { id: 'bonus_04', text: 'おおっと！ もう いっかい、ふれるぞー！', tone: 'hot', audio: './audio/bonus_04.mp3' },
  ],

  rest: [
    { id: 'rest_01', text: 'あららー！ いっかい おやすみだー！', tone: 'oops', audio: './audio/rest_01.mp3' },
    { id: 'rest_02', text: 'ちょっと ひとやすみ！ ゆっくり やすんでね！', tone: 'oops', audio: './audio/rest_02.mp3' },
    { id: 'rest_03', text: 'おやすみマスに とうちゃく！ パワーを ためろー！', tone: 'oops', audio: './audio/rest_03.mp3' },
    { id: 'rest_04', text: 'あちゃー！ すぐ もどれるぞ！', tone: 'oops', audio: './audio/rest_04.mp3' },
  ],

  restSkip: [
    { id: 'rest_skip_01', text: 'いまは おやすみちゅう！ つぎの ひとへ いくよー！', tone: 'oops', audio: './audio/rest_skip_01.mp3' },
    { id: 'rest_skip_02', text: 'パワー じゅうでんちゅう！ つぎの ばんに きたいだー！', tone: 'oops', audio: './audio/rest_skip_02.mp3' },
  ],

  swapPick: [
    { id: 'swap_pick_01', text: 'いれかえマスだー！ だれと かえちゃうんだー！', tone: 'warm', audio: './audio/swap_pick_01.mp3' },
    { id: 'swap_pick_02', text: 'ハラハラ ドキドキ！ ばしょが いれかわるぞー！', tone: 'warm', audio: './audio/swap_pick_02.mp3' },
    { id: 'swap_pick_03', text: 'だいぎゃくてんの チャンス！ えらぼう！', tone: 'warm', audio: './audio/swap_pick_03.mp3' },
  ],

  swapDone: [
    { id: 'swap_done_01', text: 'いれかえ せいりつ！ びっくり、だいぎゃくてん！', tone: 'hot', audio: './audio/swap_done_01.mp3' },
    { id: 'swap_done_02', text: 'マジックだー！ ばしょが、くるっと チェンジ！', tone: 'hot', audio: './audio/swap_done_02.mp3' },
    { id: 'swap_done_03', text: 'ぴょーんと こうたい！ だいドラマが、うまれたぞ！', tone: 'hot', audio: './audio/swap_done_03.mp3' },
  ],

  quizAppear: [
    { id: 'quiz_appear_01', text: 'なぞなぞ タイムだー！ むずかしさを えらぼう！', tone: 'warm', audio: './audio/quiz_appear_01.mp3' },
    { id: 'quiz_appear_02', text: 'きたぞー、なぞなぞマス！ どの レベルに するー？', tone: 'warm', audio: './audio/quiz_appear_02.mp3' },
    { id: 'quiz_appear_03', text: 'クイズ チャレンジ！ せいかいで ぐーんと すすむぞー！', tone: 'warm', audio: './audio/quiz_appear_03.mp3' },
    { id: 'quiz_appear_04', text: 'めいたんてい、とうじょうかー！ といて すすもう！', tone: 'warm', audio: './audio/quiz_appear_04.mp3' },
  ],

  quizPickEasy: [
    { id: 'quiz_pick_easy_01', text: 'かんたんコースに チャレンジ！ かくじつに ゲットだー！', tone: 'warm', audio: './audio/quiz_pick_easy_01.mp3' },
    { id: 'quiz_pick_easy_02', text: 'かんたん なぞなぞ！ わかるかなー？', tone: 'warm', audio: './audio/quiz_pick_easy_02.mp3' },
  ],

  quizPickNormal: [
    { id: 'quiz_pick_normal_01', text: 'ふつうコースに チャレンジ！ ２マス すすむぞー！', tone: 'warm', audio: './audio/quiz_pick_normal_01.mp3' },
    { id: 'quiz_pick_normal_02', text: 'ナイス チャレンジ！ しんけんしょうぶだ！', tone: 'warm', audio: './audio/quiz_pick_normal_02.mp3' },
  ],

  quizPickHard: [
    { id: 'quiz_pick_hard_01', text: 'むずかしいを えらんだー！ ４マス すすむ だいチャンスだー！', tone: 'warm', audio: './audio/quiz_pick_hard_01.mp3' },
    { id: 'quiz_pick_hard_02', text: 'ゆうき いっぱい！ さいきょうレベルに ちょうせんだー！', tone: 'warm', audio: './audio/quiz_pick_hard_02.mp3' },
  ],

  quizCorrectEasy: [
    { id: 'quiz_ok_easy_01', text: 'ピンポーン！ だいせいかい！ １マス すすむぞー！', tone: 'warm', audio: './audio/quiz_ok_easy_01.mp3' },
    { id: 'quiz_ok_easy_02', text: 'やったー！ せいかいだー！ ナイス チャレンジ！', tone: 'warm', audio: './audio/quiz_ok_easy_02.mp3' },
    { id: 'quiz_ok_easy_03', text: 'あたりー！ いい ながれだー！', tone: 'warm', audio: './audio/quiz_ok_easy_03.mp3' },
  ],

  quizCorrectNormal: [
    { id: 'quiz_ok_normal_01', text: 'ピンポーン！ みごと せいかい！ ２マス すすむぞー！', tone: 'warm', audio: './audio/quiz_ok_normal_01.mp3' },
    { id: 'quiz_ok_normal_02', text: 'すごいすごい！ ２マス まえへ ゴー！', tone: 'warm', audio: './audio/quiz_ok_normal_02.mp3' },
    { id: 'quiz_ok_normal_03', text: 'ナイス アンサー！ そのちょうしで はしれー！', tone: 'warm', audio: './audio/quiz_ok_normal_03.mp3' },
  ],

  quizCorrectHard: [
    { id: 'quiz_ok_hard_01', text: 'うおおお！ だいせいかいだー！ ４マス だいジャンプだー！', tone: 'hot', audio: './audio/quiz_ok_hard_01.mp3' },
    { id: 'quiz_ok_hard_02', text: 'てんさい とうじょう！ ちょうスーパー せいかい！', tone: 'hot', audio: './audio/quiz_ok_hard_02.mp3' },
    { id: 'quiz_ok_hard_03', text: 'パーフェクトー！ みんな はくしゅー！', tone: 'hot', audio: './audio/quiz_ok_hard_03.mp3' },
    { id: 'quiz_ok_hard_04', text: 'ヤッター！ ヒーローみたいな かつやくだー！', tone: 'hot', audio: './audio/quiz_ok_hard_04.mp3' },
  ],

  quizWrong: [
    { id: 'quiz_wrong_01', text: 'おしいっ！ つぎは きっと できるぞ！', tone: 'oops', audio: './audio/quiz_wrong_01.mp3' },
    { id: 'quiz_wrong_02', text: 'ざんねん！ でも チャレンジ したのが えらいぞー！', tone: 'oops', audio: './audio/quiz_wrong_02.mp3' },
    { id: 'quiz_wrong_03', text: 'あちゃー、おしかったー！ つぎで リベンジだー！', tone: 'oops', audio: './audio/quiz_wrong_03.mp3' },
    { id: 'quiz_wrong_04', text: 'ドンマイ！ こたえが わかって スッキリしたねー！', tone: 'oops', audio: './audio/quiz_wrong_04.mp3' },
  ],

  bounceBack: [
    { id: 'bounce_01', text: 'ああっと！ ゴールを こえて おりかえしだー！', tone: 'oops', audio: './audio/bounce_01.mp3' },
    { id: 'bounce_02', text: 'おしいっ！ ピッタリじゃ なかったー！', tone: 'oops', audio: './audio/bounce_02.mp3' },
    { id: 'bounce_03', text: 'ゴールに はじかれたー！ ユーターンだー！', tone: 'hot', audio: './audio/bounce_03.mp3' },
    { id: 'bounce_04', text: 'つぎこそ ピッタリ とまるぞー！', tone: 'hot', audio: './audio/bounce_04.mp3' },
  ],

  leadChange: [
    { id: 'lead_change_01', text: 'トップが いれかわったー！ だいぎゃくてんだー！', tone: 'hot', audio: './audio/lead_change_01.mp3' },
    { id: 'lead_change_02', text: 'ぬいたぬいたー！ あたらしい、いちいだー！', tone: 'hot', audio: './audio/lead_change_02.mp3' },
    { id: 'lead_change_03', text: 'すごいレースだ！ じゅんいが、かわったぞー！', tone: 'hot', audio: './audio/lead_change_03.mp3' },
    { id: 'lead_change_04', text: 'ドラマが おきたー！ せんとう こうたいだー！', tone: 'hot', audio: './audio/lead_change_04.mp3' },
  ],

  nearGoal: [
    { id: 'near_goal_01', text: 'ゴールは すぐ そこだー！ ドキドキするぞー！', tone: 'warm', audio: './audio/near_goal_01.mp3' },
    { id: 'near_goal_02', text: 'ついに ゴールが みえてきたー！ クライマックス！', tone: 'warm', audio: './audio/near_goal_02.mp3' },
    { id: 'near_goal_03', text: 'もう ゴールは めのまえ！ ピッタリ ねらえー！', tone: 'warm', audio: './audio/near_goal_03.mp3' },
  ],

  goalFirst: [
    { id: 'goal_first_01', text: 'ゴールーっ！ いちいだー！ おめでとう！', tone: 'hot', audio: './audio/goal_first_01.mp3' },
    { id: 'goal_first_02', text: 'ぴったりゴール！ チャンピオン、たんじょうだー！', tone: 'hot', audio: './audio/goal_first_02.mp3' },
    { id: 'goal_first_03', text: 'やったー！ いちばんで、ゴールイン！', tone: 'hot', audio: './audio/goal_first_03.mp3' },
    { id: 'goal_first_04', text: 'きんメダルけってい！ みんな、はくしゅー！', tone: 'hot', audio: './audio/goal_first_04.mp3' },
  ],

  goalOther: [
    { id: 'goal_other_01', text: 'ゴールーっ！ ピッタリ とまったぞ！ おめでとう！', tone: 'hot', audio: './audio/goal_other_01.mp3' },
    { id: 'goal_other_02', text: 'ナイス ラン！ ゴールイン！ はくしゅー！', tone: 'hot', audio: './audio/goal_other_02.mp3' },
    { id: 'goal_other_03', text: 'ゴール せいこう！ よく がんばったねー！', tone: 'hot', audio: './audio/goal_other_03.mp3' },
  ],

  result: [
    { id: 'result_01', text: 'ぜんいん ゴール！ すごく たのしかったねー！', tone: 'hot', audio: './audio/result_01.mp3' },
    { id: 'result_02', text: 'けっかはっぴょう だー！ みんなが ヒーローだー！', tone: 'hot', audio: './audio/result_02.mp3' },
    { id: 'result_03', text: 'はくしゅ かっさいー！ また あそぼうねー！', tone: 'hot', audio: './audio/result_03.mp3' },
  ],
};
