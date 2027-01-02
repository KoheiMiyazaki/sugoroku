import type { BoardSquare, JapanRegionId } from '../types/game';
import { JAPAN_PREFECTURE_MAP } from '../data/japanTourData';
import type { CoursePoint, WindingCourseLayout } from './courseLayout';

export interface JapanNodeLayout extends CoursePoint {
  index: number;
  row: number;
  col: number;
}

/**
 * 【日本いっしゅうコース：SVGマップ投影＆レイアウト計算】
 * 外部画像を一切使わず、実緯度・経度から日本列島シルエットと
 * 47都道府県マス・中継マスの座標をオンメモリで生成します。
 * すべてのマス同士が重ならず、くっきり間隔が空くよう2段階の緩和処理を行います。
 */

export const JAPAN_MAP_WIDTH = 3800;
export const JAPAN_MAP_HEIGHT = 4120;

// 日本本州・北海道・四国・九州の投影パラメータ（沖縄は南南西の海上に配置）
const LNG_MIN = 128.2;
const LNG_MAX = 146.4;
const LAT_MIN = 30.1;
const LAT_MAX = 45.95;
const COS_LAT = Math.cos((36.5 * Math.PI) / 180);

const DRAW_LEFT = 220;
const DRAW_RIGHT = JAPAN_MAP_WIDTH - 220;
const DRAW_TOP = 190;
// 主列島（北海道〜九州）の高さは従来どおりに保ち、南側に沖縄用の海域を確保
const MAIN_MAP_HEIGHT = 3540;
const DRAW_BOTTOM = MAIN_MAP_HEIGHT - 200;

const X_SPAN = (LNG_MAX - LNG_MIN) * COS_LAT;
const Y_SPAN = LAT_MAX - LAT_MIN;
const SCALE = Math.min(
  (DRAW_RIGHT - DRAW_LEFT) / X_SPAN,
  (DRAW_BOTTOM - DRAW_TOP) / Y_SPAN
);

const OFFSET_X =
  DRAW_LEFT + ((DRAW_RIGHT - DRAW_LEFT) - X_SPAN * SCALE) / 2;
const OFFSET_Y =
  DRAW_TOP + ((DRAW_BOTTOM - DRAW_TOP) - Y_SPAN * SCALE) / 2;

/** 沖縄エリア枠（鹿児島から見て地理的に正しい南南西＝約23°西の方角に配置） */
export const OKINAWA_INSET_RECT = {
  x: 210,
  y: 3420,
  width: 610,
  height: 520,
};

/** 海ラベルと方位磁針の座標（キャンバスサイズ連動） */
export const JAPAN_SEA_LABELS = [
  { text: '日本海', x: Math.round(JAPAN_MAP_WIDTH * 0.25), y: Math.round(MAIN_MAP_HEIGHT * 0.36), size: 58 },
  { text: '太平洋', x: Math.round(JAPAN_MAP_WIDTH * 0.72), y: Math.round(MAIN_MAP_HEIGHT * 0.67), size: 64 },
];

export const JAPAN_COMPASS_POS = {
  x: JAPAN_MAP_WIDTH - 420,
  y: JAPAN_MAP_HEIGHT - 440,
};

/** マスごとの当たり半径（重なり防止・十分な余白込み） */
function getJapanNodeRadius(sq: BoardSquare | undefined, isStartOrGoal = false): number {
  if (!sq) return 22;
  if (sq.type === 'prefecture') {
    return isStartOrGoal ? 38 : 31;
  }
  if (sq.type === 'normal') {
    return 20;
  }
  return 26;
}

/** 緯度・経度をSVGワールド座標へ投影 */
export function projectMainLatLng(lat: number, lng: number): { x: number; y: number } {
  return {
    x: OFFSET_X + (lng - LNG_MIN) * COS_LAT * SCALE,
    y: OFFSET_Y + (LAT_MAX - lat) * SCALE,
  };
}

/** 沖縄本島まわりの緯度・経度をインセット枠内へ投影（縦横比を保って枠内に大きめに表示） */
export function projectOkinawaLatLng(lat: number, lng: number): { x: number; y: number } {
  const oLngMin = 127.42;
  const oLngMax = 128.48;
  const oLatMin = 25.98;
  const oLatMax = 26.96;
  const pad = 34;
  const innerW = OKINAWA_INSET_RECT.width - pad * 2;
  const innerH = OKINAWA_INSET_RECT.height - pad * 2;
  const cos = Math.cos((26.5 * Math.PI) / 180);
  const xSpan = (oLngMax - oLngMin) * cos;
  const ySpan = oLatMax - oLatMin;
  const sc = Math.min(innerW / xSpan, innerH / ySpan);
  const ox = OKINAWA_INSET_RECT.x + pad + (innerW - xSpan * sc) / 2;
  const oy = OKINAWA_INSET_RECT.y + pad + (innerH - ySpan * sc) / 2;
  return {
    x: ox + (lng - oLngMin) * cos * sc,
    y: oy + (oLatMax - lat) * sc,
  };
}

function projectPrefPoint(code: number, lat: number, lng: number): { x: number; y: number } {
  if (code === 47) return projectOkinawaLatLng(lat, lng);
  return projectMainLatLng(lat, lng);
}

/** 海岸線 [lat, lng] の配列から滑らかなSVGパスを作る */
function coordsToPath(
  coords: Array<[number, number]>,
  projector: (lat: number, lng: number) => { x: number; y: number } = projectMainLatLng
): string {
  if (coords.length === 0) return '';
  const pts = coords.map(([lat, lng]) => projector(lat, lng));
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const midX = (prev.x + curr.x) / 2;
    const midY = (prev.y + curr.y) / 2;
    d += ` Q ${prev.x.toFixed(1)} ${prev.y.toFixed(1)}, ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)} Z`;
  return d;
}

// 日本列島のリアルなシルエット輪郭（[lat, lng] 座標）
const HOKKAIDO_COORDS: Array<[number, number]> = [
  [45.52, 141.94], [45.0, 142.55], [44.35, 143.35], [44.0, 144.3],
  [44.3, 145.32], [43.38, 145.82], [43.05, 145.15], [42.95, 144.4],
  [42.15, 143.3], [41.92, 142.3], [42.55, 141.45], [42.3, 140.95],
  [41.8, 141.2], [41.42, 140.1], [41.75, 139.98], [42.15, 140.25],
  [42.65, 139.85], [43.25, 140.35], [43.18, 141.05], [43.55, 141.4],
  [44.15, 141.65], [44.95, 141.62],
];

const HONSHU_COORDS: Array<[number, number]> = [
  // 青森・下北〜太平洋側南下
  [41.55, 140.9], [41.25, 141.42], [40.5, 141.52], [39.65, 142.02],
  [38.95, 141.7], [38.28, 141.15], [37.9, 140.95], [37.05, 140.92],
  [36.35, 140.62], [35.72, 140.86], [35.15, 140.35], [34.92, 139.85],
  [35.48, 139.82], [35.58, 139.7], [35.2, 139.68], [35.3, 139.15],
  [34.62, 138.9], [35.05, 138.58], [34.62, 138.18], [34.68, 137.45],
  [34.82, 136.9], [34.62, 136.68], [34.28, 136.88], [33.8, 136.12],
  [33.44, 135.78], [33.9, 135.1], [34.35, 135.1], [34.68, 135.4],
  [34.62, 134.95], [34.72, 134.38], [34.48, 133.9], [34.4, 133.2],
  [34.18, 132.45], [33.95, 131.85], [33.96, 130.92],
  // 山口〜日本海側北上
  [34.42, 130.95], [34.55, 131.55], [35.08, 132.2], [35.42, 132.68],
  [35.58, 133.28], [35.58, 134.1], [35.68, 134.85], [35.58, 135.5],
  [35.7, 136.02], [36.15, 136.12], [36.75, 136.62], [37.4, 136.82],
  [37.48, 137.35], [36.9, 137.05], [36.8, 137.55], [37.18, 138.22],
  [37.65, 138.8], [38.28, 139.42], [39.0, 139.85], [39.85, 140.0],
  [40.02, 139.72], [40.72, 139.95], [41.2, 140.32], [41.22, 140.78],
  [40.88, 140.8], [40.95, 141.1],
];

const SHIKOKU_COORDS: Array<[number, number]> = [
  [34.4, 134.05], [34.3, 134.42], [34.18, 134.62], [33.82, 134.72],
  [33.32, 134.18], [33.52, 133.65], [33.38, 133.3], [32.78, 132.98],
  [33.05, 132.55], [33.42, 132.1], [33.52, 132.45], [34.02, 132.78],
  [34.12, 133.15], [34.0, 133.58], [34.25, 133.75],
];

const KYUSHU_COORDS: Array<[number, number]> = [
  [33.92, 130.95], [33.58, 131.65], [33.25, 131.88], [32.85, 131.85],
  [32.3, 131.55], [31.6, 131.38], [31.32, 131.08], [31.0, 130.68],
  [31.38, 130.58], [31.28, 130.2], [31.78, 130.2], [32.22, 130.4],
  [32.68, 130.55], [32.92, 130.28], [32.6, 129.8], [32.88, 129.68],
  [33.28, 129.55], [33.55, 129.95], [33.65, 130.35],
];

const OKINAWA_MAIN_COORDS: Array<[number, number]> = [
  [26.87, 128.27], [26.68, 128.18], [26.42, 127.95], [26.12, 127.82],
  [26.08, 127.67], [26.25, 127.65], [26.46, 127.78], [26.62, 127.88],
  [26.68, 128.05],
];

const SADO_COORDS: Array<[number, number]> = [
  [38.32, 138.48], [38.1, 138.52], [37.82, 138.32], [37.95, 138.22], [38.18, 138.3],
];

const AWAJI_COORDS: Array<[number, number]> = [
  [34.61, 135.02], [34.4, 134.92], [34.22, 134.72], [34.35, 134.68], [34.52, 134.88],
];

const TSUSHIMA_COORDS: Array<[number, number]> = [
  [34.68, 129.46], [34.4, 129.42], [34.12, 129.2], [34.3, 129.18], [34.6, 129.36],
];

// 薩南・南西諸島の小さな島々（鹿児島→沖縄が南南西につながる様子を表現）
export const RYUKYU_STEPPING_STONES: Array<{ cx: number; cy: number; rx: number; ry: number; rot: number }> = [
  { cx: 745, cy: 3218, rx: 14, ry: 22, rot: 14 }, // 種子島・屋久島イメージ
  { cx: 696, cy: 3290, rx: 11, ry: 15, rot: 22 }, // トカラ列島イメージ
  { cx: 642, cy: 3362, rx: 18, ry: 12, rot: -28 }, // 奄美大島イメージ
];

export interface JapanIslandSilhouette {
  id: string;
  label?: string;
  d: string;
  isInset?: boolean;
}

export const JAPAN_ISLAND_SILHOUETTES: JapanIslandSilhouette[] = [
  { id: 'hokkaido', label: '北海道', d: coordsToPath(HOKKAIDO_COORDS) },
  { id: 'honshu', label: '本州', d: coordsToPath(HONSHU_COORDS) },
  { id: 'shikoku', label: '四国', d: coordsToPath(SHIKOKU_COORDS) },
  { id: 'kyushu', label: '九州', d: coordsToPath(KYUSHU_COORDS) },
  { id: 'sado', d: coordsToPath(SADO_COORDS) },
  { id: 'awaji', d: coordsToPath(AWAJI_COORDS) },
  { id: 'tsushima', d: coordsToPath(TSUSHIMA_COORDS) },
  {
    id: 'okinawa',
    label: '沖縄',
    d: coordsToPath(OKINAWA_MAIN_COORDS, projectOkinawaLatLng),
    isInset: true,
  },
];

type PolyPoint = { x: number; y: number };
type MainIslandId = 'hokkaido' | 'honshu' | 'shikoku' | 'kyushu' | 'okinawa';

/** coordsToPath と同一の二次ベジェ補間で輪郭ポリゴンをサンプル化 */
function coordsToSampledPolygon(
  coords: Array<[number, number]>,
  projector: (lat: number, lng: number) => PolyPoint = projectMainLatLng
): PolyPoint[] {
  if (coords.length === 0) return [];
  const pts = coords.map(([lat, lng]) => projector(lat, lng));
  const poly: PolyPoint[] = [{ x: pts[0].x, y: pts[0].y }];
  for (let i = 1; i < pts.length; i++) {
    const start = poly[poly.length - 1];
    const ctrl = pts[i - 1];
    const curr = pts[i];
    const end = { x: (ctrl.x + curr.x) / 2, y: (ctrl.y + curr.y) / 2 };
    for (let s = 1; s <= 4; s++) {
      const t = s / 4;
      const u = 1 - t;
      poly.push({
        x: u * u * start.x + 2 * u * t * ctrl.x + t * t * end.x,
        y: u * u * start.y + 2 * u * t * ctrl.y + t * t * end.y,
      });
    }
  }
  const last = pts[pts.length - 1];
  poly.push({ x: last.x, y: last.y });
  return poly;
}

const ISLAND_POLYGONS: Record<MainIslandId, PolyPoint[]> = {
  hokkaido: coordsToSampledPolygon(HOKKAIDO_COORDS),
  honshu: coordsToSampledPolygon(HONSHU_COORDS),
  shikoku: coordsToSampledPolygon(SHIKOKU_COORDS),
  kyushu: coordsToSampledPolygon(KYUSHU_COORDS),
  okinawa: coordsToSampledPolygon(OKINAWA_MAIN_COORDS, projectOkinawaLatLng),
};

function getIslandIdForPrefecture(code: number): MainIslandId {
  if (code === 1) return 'hokkaido';
  if (code === 47) return 'okinawa';
  if (code >= 36 && code <= 39) return 'shikoku';
  if (code >= 40 && code <= 46) return 'kyushu';
  return 'honshu';
}

function pointInPolygon(p: PolyPoint, poly: PolyPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > p.y !== yj > p.y &&
      p.x < ((xj - xi) * (p.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function signedDistanceAndNearest(
  p: PolyPoint,
  poly: PolyPoint[]
): { sd: number; nx: number; ny: number; inside: boolean } {
  let minD = Infinity;
  let nx = p.x;
  let ny = p.y;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t =
      len2 > 0
        ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2))
        : 0;
    const qx = a.x + t * dx;
    const qy = a.y + t * dy;
    const d = Math.hypot(p.x - qx, p.y - qy);
    if (d < minD) {
      minD = d;
      nx = qx;
      ny = qy;
    }
  }
  const inside = pointInPolygon(p, poly);
  return { sd: inside ? minD : -minD, nx, ny, inside };
}

/**
 * 都道府県マスの中心が島の海岸線から margin px 以上内側に収まるよう補正する。
 * 半島や細い岬でも内側方向へ探索して地形からはみ出さないようにする。
 */
function clampPointInsideIsland(
  p: PolyPoint,
  code: number,
  margin: number
): PolyPoint {
  const poly = ISLAND_POLYGONS[getIslandIdForPrefecture(code)];
  let info = signedDistanceAndNearest(p, poly);
  if (info.sd >= margin) return p;

  let x = p.x;
  let y = p.y;

  // まず最寄りの海岸線から法線方向に内側へ押し戻す
  let dx = info.inside ? x - info.nx : info.nx - x;
  let dy = info.inside ? y - info.ny : info.ny - y;
  const len = Math.hypot(dx, dy);
  if (len > 0.001) {
    dx /= len;
    dy /= len;
    const cand = { x: info.nx + dx * margin, y: info.ny + dy * margin };
    const cInfo = signedDistanceAndNearest(cand, poly);
    if (cInfo.sd >= margin) return cand;
    if (cInfo.sd > info.sd) {
      x = cand.x;
      y = cand.y;
      info = cInfo;
    }
  }

  // 半島・狭い湾曲部では16方向探索で内側へ移動
  const stepSizes = [18, 10, 5, 2];
  for (const step of stepSizes) {
    for (let it = 0; it < 20; it++) {
      if (info.sd >= margin) return { x, y };
      let bestX = x;
      let bestY = y;
      let bestSd = info.sd;
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        const cx = x + Math.cos(ang) * step;
        const cy = y + Math.sin(ang) * step;
        const ci = signedDistanceAndNearest({ x: cx, y: cy }, poly);
        if (ci.sd > bestSd) {
          bestSd = ci.sd;
          bestX = cx;
          bestY = cy;
        }
      }
      if (bestSd <= info.sd + 0.05) break;
      x = bestX;
      y = bestY;
      info = signedDistanceAndNearest({ x, y }, poly);
    }
  }

  return { x, y };
}

/** スタート/ゴール兼用の最大半径(33px)に余白を足した海岸線内側マージン */
const PREF_LAND_MARGIN = 36;

export interface JapanRouteSegment {
  fromIndex: number;
  toIndex: number;
  isFerry: boolean;
  d: string;
  midX: number;
  midY: number;
}

export interface JapanMapLayoutResult extends WindingCourseLayout {
  nodes: JapanNodeLayout[];
  segments: JapanRouteSegment[];
  regionViewBoxes: Record<JapanRegionId | 'all', { x: number; y: number; width: number; height: number }>;
  prefectureLabelOffsets: Record<number, { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }>;
}

/** 関東・関西など密集エリアの初期ラベル方向ヒント */
const LABEL_OFFSET_OVERRIDES: Record<number, { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = {
  13: { dx: 38, dy: -24, anchor: 'start' }, // 東京
  14: { dx: 38, dy: 30, anchor: 'start' }, // 神奈川
  12: { dx: 40, dy: 8, anchor: 'start' }, // 千葉
  11: { dx: -38, dy: -20, anchor: 'end' }, // 埼玉
  8: { dx: 38, dy: -4, anchor: 'start' }, // 茨城
  9: { dx: 38, dy: -16, anchor: 'start' }, // 栃木
  10: { dx: -38, dy: -14, anchor: 'end' }, // 群馬
  27: { dx: -38, dy: 32, anchor: 'end' }, // 大阪
  28: { dx: -40, dy: -12, anchor: 'end' }, // 兵庫
  26: { dx: -36, dy: -28, anchor: 'end' }, // 京都
  25: { dx: 38, dy: -28, anchor: 'start' }, // 滋賀
  29: { dx: 38, dy: 28, anchor: 'start' }, // 奈良
  24: { dx: 38, dy: 22, anchor: 'start' }, // 三重
  30: { dx: -38, dy: 34, anchor: 'end' }, // 和歌山
  23: { dx: 38, dy: 28, anchor: 'start' }, // 愛知
  21: { dx: -38, dy: -12, anchor: 'end' }, // 岐阜
  37: { dx: 0, dy: -40, anchor: 'middle' }, // 香川
  36: { dx: 38, dy: 18, anchor: 'start' }, // 徳島
  33: { dx: 0, dy: -40, anchor: 'middle' }, // 岡山
  40: { dx: -36, dy: -28, anchor: 'end' }, // 福岡
  41: { dx: -38, dy: 16, anchor: 'end' }, // 佐賀
  42: { dx: -38, dy: 14, anchor: 'end' }, // 長崎
  43: { dx: 38, dy: 6, anchor: 'start' }, // 熊本
  47: { dx: 40, dy: 10, anchor: 'start' }, // 沖縄
};

/** 2点間の線分（または海路カーブ）を SVG パスと補間関数で表現 */
function makeSegmentHelper(
  a: { x: number; y: number },
  b: { x: number; y: number },
  isFerry: boolean,
  isOkinawaBridge: boolean
): {
  at: (t: number) => { x: number; y: number };
} {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const curveAmp = isOkinawaBridge
    ? -Math.min(220, len * 0.24)
    : isFerry
    ? -Math.min(72, len * 0.16)
    : 0;
  const cx = (a.x + b.x) / 2 + nx * curveAmp;
  const cy = (a.y + b.y) / 2 + ny * curveAmp;

  const at = (t: number) => {
    if (curveAmp === 0) {
      return { x: a.x + dx * t, y: a.y + dy * t };
    }
    const u = 1 - t;
    return {
      x: u * u * a.x + 2 * u * t * cx + t * t * b.x,
      y: u * u * a.y + 2 * u * t * cy + t * t * b.y,
    };
  };

  return { at };
}

/** 確定した一連の座標を通る滑らかなSVGパスを生成（マス中心を必ず通る） */
function buildSmoothSegmentPath(pts: Array<{ x: number; y: number }>): {
  d: string;
  midX: number;
  midY: number;
} {
  if (pts.length === 0) return { d: '', midX: 0, midY: 0 };
  if (pts.length === 1) {
    return {
      d: `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`,
      midX: pts[0].x,
      midY: pts[0].y,
    };
  }
  if (pts.length === 2) {
    return {
      d: `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)} ${pts[1].y.toFixed(1)}`,
      midX: (pts[0].x + pts[1].x) / 2,
      midY: (pts[0].y + pts[1].y) / 2,
    };
  }

  // Catmull-Rom → Cubic Bezier で全マス中心を滑らかに結ぶ
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  const midIdx = Math.floor(pts.length / 2);
  return {
    d,
    midX: pts[midIdx].x,
    midY: pts[midIdx].y,
  };
}

/**
 * ステージ1：47都道府県マスの位置を緩和。
 * 地理的位置関係を保ち、島の地形内に収めつつ隣り合う県同士の距離を確保する。
 */
function relaxCapitalPositions(
  positions: Array<{ x: number; y: number; code: number }>,
  segmentRelayCounts: number[]
): Array<{ x: number; y: number; code: number }> {
  const anchors = positions.map((p) => {
    const clamped = clampPointInsideIsland({ x: p.x, y: p.y }, p.code, PREF_LAND_MARGIN);
    return { x: clamped.x, y: clamped.y };
  });
  const out = positions.map((p, idx) => ({
    x: anchors[idx].x,
    y: anchors[idx].y,
    code: p.code,
  }));
  const n = out.length;

  const BASE_MIN_PREF_DIST = 112;
  const MIN_STEP_FOR_RELAY = 58;

  for (let iter = 0; iter < 200; iter++) {
    // 1. すべての都道府県ペア間の反発
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const isFixedI = out[i].code === 47;
        const isFixedJ = out[j].code === 47;
        if (isFixedI && isFixedJ) continue;

        let minDist = BASE_MIN_PREF_DIST;
        // 環状ルートで隣接している県同士は、その間の中継マス数に応じた必要距離を確保
        if (j === i + 1 && !isFixedI && !isFixedJ) {
          const relayCount = segmentRelayCounts[i] ?? 0;
          minDist = Math.max(minDist, (relayCount + 1) * MIN_STEP_FOR_RELAY);
        } else if (i === 0 && j === n - 1 && !isFixedI && !isFixedJ) {
          const relayCount = segmentRelayCounts[n - 1] ?? 0;
          minDist = Math.max(minDist, (relayCount + 1) * MIN_STEP_FOR_RELAY);
        }

        const dx = out[j].x - out[i].x;
        const dy = out[j].y - out[i].y;
        const dist = Math.hypot(dx, dy);
        if (dist < minDist) {
          const overlap = minDist - dist;
          const ux = dist > 0.01 ? dx / dist : Math.cos(i * 1.7 + j);
          const uy = dist > 0.01 ? dy / dist : Math.sin(i * 1.7 + j);
          const wi = isFixedI ? 0 : isFixedJ ? 1 : 0.5;
          const wj = isFixedJ ? 0 : isFixedI ? 1 : 0.5;
          out[i].x -= ux * overlap * wi * 0.45;
          out[i].y -= uy * overlap * wi * 0.45;
          out[j].x += ux * overlap * wj * 0.45;
          out[j].y += uy * overlap * wj * 0.45;
        }
      }
    }

    // 2. 本来の緯度・経度位置（内側補正済み）へ軽く引き戻し、島の地形内に収める
    const tether = iter < 140 ? 0.04 : 0.02;
    for (let i = 0; i < n; i++) {
      if (out[i].code === 47) continue;
      out[i].x += (anchors[i].x - out[i].x) * tether;
      out[i].y += (anchors[i].y - out[i].y) * tether;
      const clamped = clampPointInsideIsland(
        { x: out[i].x, y: out[i].y },
        out[i].code,
        PREF_LAND_MARGIN
      );
      out[i].x = Math.max(170, Math.min(JAPAN_MAP_WIDTH - 170, clamped.x));
      out[i].y = Math.max(170, Math.min(JAPAN_MAP_HEIGHT - 170, clamped.y));
    }
  }

  return out;
}

/**
 * ステージ2：全マス（47都道府県＋全中継マス）同士が絶対に重ならないよう緩和。
 * 都道府県マスは毎ステップで島の地形内にクランプし、海へはみ出さないようにする。
 */
function relaxAllNodesNoOverlap(
  nodes: JapanNodeLayout[],
  board: BoardSquare[]
): void {
  const total = nodes.length;
  const radii = board.map((sq) => {
    if (sq.type === 'prefecture') return 31;
    if (sq.type === 'normal') return 18;
    return 24;
  });
  const isFixed = board.map((sq) => sq.type === 'prefecture' && sq.prefectureCode === 47);
  const weight = board.map((sq, idx) =>
    isFixed[idx] ? 0 : sq.type === 'prefecture' ? 0.25 : 1.0
  );
  const MIN_GAP = 14;

  // 初期位置を記憶（都道府県が大きくずれないよう軽く引き戻すため）
  const anchors = nodes.map((nd) => ({ x: nd.x, y: nd.y }));

  for (let iter = 0; iter < 260; iter++) {
    let anyPush = false;

    // 1. 中継マスを前後のマスの中点へほんのり寄せて、滑らかなカーブに整える
    if (iter < 120) {
      for (let i = 0; i < total; i++) {
        if (board[i].type === 'prefecture') continue;
        const prev = nodes[(i - 1 + total) % total];
        const next = nodes[(i + 1) % total];
        const midX = (prev.x + next.x) * 0.5;
        const midY = (prev.y + next.y) * 0.5;
        nodes[i].x += (midX - nodes[i].x) * 0.08;
        nodes[i].y += (midY - nodes[i].y) * 0.08;
      }
    }

    // 2. 全ペアの重なり解消（厳格に余白 MIN_GAP を確保）
    for (let i = 0; i < total; i++) {
      for (let j = i + 1; j < total; j++) {
        const wi = weight[i];
        const wj = weight[j];
        if (wi === 0 && wj === 0) continue;

        const minDist = radii[i] + radii[j] + MIN_GAP;
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.hypot(dx, dy);

        if (dist < minDist) {
          anyPush = true;
          const overlap = minDist - dist;
          const ux = dist > 0.01 ? dx / dist : Math.cos((i * 2.1 + j) % 6.28);
          const uy = dist > 0.01 ? dy / dist : Math.sin((i * 2.1 + j) % 6.28);
          const wSum = wi + wj;
          const fi = (wi / wSum) * 0.72;
          const fj = (wj / wSum) * 0.72;

          nodes[i].x -= ux * overlap * fi;
          nodes[i].y -= uy * overlap * fi;
          nodes[j].x += ux * overlap * fj;
          nodes[j].y += uy * overlap * fj;
        }
      }
    }

    // 3. 沖縄以外の都道府県は元の県位置へわずかに留めつつ、必ず島の地形内へクランプ
    for (let i = 0; i < total; i++) {
      if (isFixed[i]) continue;
      const sq = board[i];
      if (sq.type === 'prefecture' && sq.prefectureCode !== undefined) {
        if (iter < 140) {
          nodes[i].x += (anchors[i].x - nodes[i].x) * 0.025;
          nodes[i].y += (anchors[i].y - nodes[i].y) * 0.025;
        }
        const clamped = clampPointInsideIsland(
          { x: nodes[i].x, y: nodes[i].y },
          sq.prefectureCode,
          PREF_LAND_MARGIN
        );
        nodes[i].x = clamped.x;
        nodes[i].y = clamped.y;
      }
      nodes[i].x = Math.max(120, Math.min(JAPAN_MAP_WIDTH - 120, nodes[i].x));
      nodes[i].y = Math.max(120, Math.min(JAPAN_MAP_HEIGHT - 120, nodes[i].y));
    }

    if (!anyPush && iter > 40) break;
  }
}

/** 47都道府県ラベルが他のマスやラベルと重ならない位置を自動選定 */
function computeSmartLabelOffsets(
  nodes: JapanNodeLayout[],
  board: BoardSquare[]
): Record<number, { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> {
  const result: Record<number, { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = {};
  const placedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];

  const candidateDirs: Array<{ dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = [
    { dx: 0, dy: -46, anchor: 'middle' },
    { dx: 0, dy: 58, anchor: 'middle' },
    { dx: 40, dy: 8, anchor: 'start' },
    { dx: -40, dy: 8, anchor: 'end' },
    { dx: 38, dy: -32, anchor: 'start' },
    { dx: -38, dy: -32, anchor: 'end' },
    { dx: 38, dy: 42, anchor: 'start' },
    { dx: -38, dy: 42, anchor: 'end' },
  ];

  const getLabelBox = (
    cx: number,
    cy: number,
    text: string,
    off: { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }
  ) => {
    const w = Math.max(66, text.length * 28);
    const h = 44; // ふりがな行＋都道府県名の2段ぶん
    const tx = cx + off.dx;
    const ty = cy + off.dy;
    const x1 =
      off.anchor === 'start' ? tx : off.anchor === 'end' ? tx - w : tx - w / 2;
    return { x1, y1: ty - h + 6, x2: x1 + w, y2: ty + 6 };
  };

  board.forEach((sq, idx) => {
    if (sq.type !== 'prefecture' || sq.prefectureCode === undefined) return;
    const pt = nodes[idx];
    if (!pt) return;
    const preferred = LABEL_OFFSET_OVERRIDES[sq.prefectureCode];
    const candidates = preferred ? [preferred, ...candidateDirs] : candidateDirs;

    let best = candidates[0];
    let bestScore = Infinity;

    for (let c = 0; c < candidates.length; c++) {
      const off = candidates[c];
      const box = getLabelBox(pt.x, pt.y, sq.title, off);
      let penalty = c * 0.5; // 優先方向をほんのり優遇

      // 他マスとの重なりペナルティ
      for (let j = 0; j < nodes.length; j++) {
        if (j === idx) continue;
        const np = nodes[j];
        const r = getJapanNodeRadius(board[j], false) + 6;
        if (box.x2 > np.x - r && box.x1 < np.x + r && box.y2 > np.y - r && box.y1 < np.y + r) {
          penalty += 100;
        }
      }

      // 既配置ラベルとの重なりペナルティ
      for (const pb of placedBoxes) {
        if (box.x2 > pb.x1 && box.x1 < pb.x2 && box.y2 > pb.y1 && box.y1 < pb.y2) {
          penalty += 120;
        }
      }

      if (penalty < bestScore) {
        bestScore = penalty;
        best = off;
        if (penalty <= 0.5) break;
      }
    }

    result[sq.prefectureCode] = best;
    placedBoxes.push(getLabelBox(pt.x, pt.y, sq.title, best));
  });

  return result;
}

/** 地域ごとのクイックズーム用バウンディングボックスを計算 */
function computeRegionViewBoxes(
  nodes: JapanNodeLayout[],
  board: BoardSquare[]
): Record<JapanRegionId | 'all', { x: number; y: number; width: number; height: number }> {
  const regionIds: JapanRegionId[] = [
    'hokkaido_tohoku',
    'kanto',
    'chubu',
    'kansai',
    'chugoku_shikoku',
    'kyushu_okinawa',
  ];

  const boxes: Record<
    JapanRegionId | 'all',
    { x: number; y: number; width: number; height: number }
  > = {
    all: { x: 0, y: 0, width: JAPAN_MAP_WIDTH, height: JAPAN_MAP_HEIGHT },
    hokkaido_tohoku: { x: 0, y: 0, width: JAPAN_MAP_WIDTH, height: JAPAN_MAP_HEIGHT },
    kanto: { x: 0, y: 0, width: JAPAN_MAP_WIDTH, height: JAPAN_MAP_HEIGHT },
    chubu: { x: 0, y: 0, width: JAPAN_MAP_WIDTH, height: JAPAN_MAP_HEIGHT },
    kansai: { x: 0, y: 0, width: JAPAN_MAP_WIDTH, height: JAPAN_MAP_HEIGHT },
    chugoku_shikoku: { x: 0, y: 0, width: JAPAN_MAP_WIDTH, height: JAPAN_MAP_HEIGHT },
    kyushu_okinawa: { x: 0, y: 0, width: JAPAN_MAP_WIDTH, height: JAPAN_MAP_HEIGHT },
  };

  for (const rid of regionIds) {
    const pts: Array<{ x: number; y: number }> = [];
    board.forEach((sq, idx) => {
      if (sq.type === 'prefecture' && sq.region === rid && nodes[idx]) {
        pts.push({ x: nodes[idx].x, y: nodes[idx].y });
      }
    });
    if (pts.length === 0) continue;
    let minX = Math.min(...pts.map((p) => p.x));
    let maxX = Math.max(...pts.map((p) => p.x));
    let minY = Math.min(...pts.map((p) => p.y));
    let maxY = Math.max(...pts.map((p) => p.y));
    const padX = rid === 'kanto' || rid === 'kansai' ? 320 : 280;
    const padY = rid === 'kanto' || rid === 'kansai' ? 290 : 260;
    minX = Math.max(0, minX - padX);
    maxX = Math.min(JAPAN_MAP_WIDTH, maxX + padX);
    minY = Math.max(0, minY - padY);
    maxY = Math.min(JAPAN_MAP_HEIGHT, maxY + padY);
    boxes[rid] = {
      x: minX,
      y: minY,
      width: Math.max(760, maxX - minX),
      height: Math.max(680, maxY - minY),
    };
  }

  return boxes;
}

/**
 * 日本いっしゅう盤面の全ノード座標・経路SVG・地域ズーム範囲を一括計算
 */
export function generateJapanMapLayout(board: BoardSquare[]): JapanMapLayoutResult {
  const prefBoardIndices: number[] = [];
  board.forEach((sq, idx) => {
    if (sq.type === 'prefecture') prefBoardIndices.push(idx);
  });

  const total = board.length;
  const prefCount = prefBoardIndices.length;

  // 各区間の中継マス一覧を事前に把握
  const segRelayLists: number[][] = [];
  const segRelayCounts: number[] = [];
  for (let p = 0; p < prefCount; p++) {
    const startBIdx = prefBoardIndices[p];
    const endBIdx = prefBoardIndices[(p + 1) % prefCount];
    const relayIndices: number[] = [];
    let cur = (startBIdx + 1) % total;
    while (cur !== endBIdx) {
      relayIndices.push(cur);
      cur = (cur + 1) % total;
    }
    segRelayLists.push(relayIndices);
    segRelayCounts.push(relayIndices.length);
  }

  // ステージ1：県庁所在地の投影座標を取得し、中継マスが収まるよう緩和
  const rawCaps = prefBoardIndices.map((bIdx) => {
    const code = board[bIdx].prefectureCode ?? 1;
    const meta = JAPAN_PREFECTURE_MAP[code];
    const p = meta
      ? projectPrefPoint(meta.code, meta.lat, meta.lng)
      : { x: JAPAN_MAP_WIDTH / 2, y: JAPAN_MAP_HEIGHT / 2 };
    return { bIdx, code, x: p.x, y: p.y };
  });

  const relaxedCaps = relaxCapitalPositions(rawCaps, segRelayCounts);
  const capCoordByBoardIdx = new Map<number, { x: number; y: number }>();
  relaxedCaps.forEach((p, idx) => {
    capCoordByBoardIdx.set(rawCaps[idx].bIdx, { x: p.x, y: p.y });
  });

  // 全ノード初期配置（県庁所在地＋補間中継マス）
  const nodes: JapanNodeLayout[] = new Array(board.length);
  const segIsFerry: boolean[] = [];

  for (let p = 0; p < prefCount; p++) {
    const startBIdx = prefBoardIndices[p];
    const endBIdx = prefBoardIndices[(p + 1) % prefCount];
    const startPos = capCoordByBoardIdx.get(startBIdx) ?? { x: 0, y: 0 };
    const endPos = capCoordByBoardIdx.get(endBIdx) ?? { x: 0, y: 0 };

    const startCode = board[startBIdx].prefectureCode ?? 0;
    const endCode = board[endBIdx].prefectureCode ?? 0;
    const isOkinawaBridge = startCode === 47 || endCode === 47;
    const relayIndices = segRelayLists[p];
    const isFerry =
      isOkinawaBridge || relayIndices.some((ri) => Boolean(board[ri]?.isFerry));
    segIsFerry.push(isFerry);

    const seg = makeSegmentHelper(startPos, endPos, isFerry, isOkinawaBridge);

    nodes[startBIdx] = {
      index: startBIdx,
      x: startPos.x,
      y: startPos.y,
      row: p,
      col: 0,
    };

    const relayCount = relayIndices.length;
    for (let r = 0; r < relayCount; r++) {
      const t = (r + 1) / (relayCount + 1);
      const pt = seg.at(t);
      nodes[relayIndices[r]] = {
        index: relayIndices[r],
        x: pt.x,
        y: pt.y,
        row: p,
        col: r + 1,
      };
    }
  }

  for (let i = 0; i < total; i++) {
    if (!nodes[i]) {
      nodes[i] = { index: i, x: JAPAN_MAP_WIDTH / 2, y: JAPAN_MAP_HEIGHT / 2, row: 0, col: 0 };
    }
  }

  // ステージ2：全マス同士が絶対に重ならないよう緩和
  relaxAllNodesNoOverlap(nodes, board);

  // 確定したノード座標の中心を必ず通るように区間SVGパスを構築
  const segments: JapanRouteSegment[] = [];
  for (let p = 0; p < prefCount; p++) {
    const startBIdx = prefBoardIndices[p];
    const endBIdx = prefBoardIndices[(p + 1) % prefCount];
    const pts = [
      nodes[startBIdx],
      ...segRelayLists[p].map((ri) => nodes[ri]),
      nodes[endBIdx],
    ];
    const built = buildSmoothSegmentPath(pts);
    segments.push({
      fromIndex: startBIdx,
      toIndex: endBIdx,
      isFerry: segIsFerry[p],
      d: built.d,
      midX: built.midX,
      midY: built.midY,
    });
  }

  // 環状接続SVGパス
  let pathData = `M ${nodes[0].x.toFixed(1)} ${nodes[0].y.toFixed(1)}`;
  for (let i = 1; i < nodes.length; i++) {
    pathData += ` L ${nodes[i].x.toFixed(1)} ${nodes[i].y.toFixed(1)}`;
  }
  if (nodes.length > 2) {
    pathData += ` L ${nodes[0].x.toFixed(1)} ${nodes[0].y.toFixed(1)}`;
  }

  return {
    width: JAPAN_MAP_WIDTH,
    height: JAPAN_MAP_HEIGHT,
    nodes,
    roadPathD: pathData,
    centerLineD: pathData,
    scenery: [],
    segments,
    regionViewBoxes: computeRegionViewBoxes(nodes, board),
    prefectureLabelOffsets: computeSmartLabelOffsets(nodes, board),
  };
}
