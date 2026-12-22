# 実況すごろく！

子どもから家族まで最大10人で遊べる、スマホ・タブレット対応（縦横両対応）のPWAすごろくゲームです。

## 主な特徴
- 最大10人まで参加可能（動物・恐竜・男の子・女の子のキャラクター＋カラー識別）
- コースは5段階（24〜72マス）から選択可能。マスの出現比率やワープトンネル最大数も設定画面から変更可能
- 10種類のアイテム（シルバー/ゴールド/ギャンブル/逆サイコロ、ワープつるはし、集合の笛、おまもり、行き止まり、ロケット、おやすみマクラ）※1ターン1つまで使用可
- 3段階のなぞなぞマス（かんたん・ふつう・むずかしいで進めるマス数が変化）
- ゴールはピッタリ停止ルール（超えた分は折り返し）
- 3Dサイコロ演出・大胆なターンカットイン・紙吹雪や集中線などの各種演出
- 熱狂的アナウンサー実況音声（MP3全95本・音量均一化済み・先勝ち排他で重ね鳴り完全防止・オフラインキャッシュ対応）
- 縦画面・横画面・スマホ・タブレットに最適化された地図風ボード（マップ以外のピンチ拡大は無効化）
- 進行状況・最高記録・設定は `localStorage` に自動保存

## ディレクトリ構成
- `src/data/` — キャラクター・色・なぞなぞ・コース設定（`gameData.ts`）、実況音声マッピング（`commentaryData.ts`）
- `src/components/` — 盤面・サイコロ・カットイン・演出・各種画面コンポーネント
- `src/utils/` — 実況再生エンジン（`commentary.ts`）、効果音（`sound.ts`）、コース配置計算（`courseLayout.ts`）、保存処理（`storage.ts`）
- `public/audio/` — 実況アナウンサーMP3音声（95ファイル / モノラル 24kHz / 64kbps / 約2.1MB）
- `public/sw.js` — 自動更新・オフラインキャッシュ対応 Service Worker
- `.github/workflows/deploy.yml` — GitHub Pages 自動デプロイ用ワークフロー

## ローカル開発・ビルド
```bash
npm install --legacy-peer-deps
npm run dev      # 開発サーバー起動 (http://localhost:3000)
npm run lint     # TypeScript 型チェック
npm run build    # 本番ビルド (dist/ に出力)
```

## GitHub Pages へのデプロイ
`main` または `master` ブランチへ push すると、`.github/workflows/deploy.yml` によって自動的にビルド・公開されます。GitHub リポジトリの **Settings > Pages > Source** を **GitHub Actions** に設定してください。
