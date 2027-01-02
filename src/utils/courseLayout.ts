/**
 * クネクネした絵本風すごろくコースの動的レイアウト生成ユーティリティ
 * マス数（24 / 36 / 48 など）に合わせて、重なりなく均等な間隔で有機的な曲線ルートを生成します。
 */

export interface CoursePoint {
  x: number;
  y: number;
}

export interface SceneryProp {
  id: string;
  x: number;
  y: number;
  kind: 'tree' | 'pine' | 'flower' | 'bush' | 'cloud' | 'pebble';
  scale: number;
}

export interface WindingCourseLayout {
  width: number;
  height: number;
  nodes: CoursePoint[];
  roadPathD: string;
  centerLineD: string;
  scenery: SceneryProp[];
}

export type CourseOrientation = 'landscape' | 'portrait';

// 添付の絵本風すごろく形状をイメージした正規化ウェイポイント（0〜1）
// 横向き: 右上「スタート」→ 右辺をクネクネ下へ → 下辺を波打ちながら左へ → 左辺を登って → 上〜中央へうねりながら → 中央右寄りの「ゴール」へ
// 縦向き: 縦長画面を無駄なく使う、重なりのない有機的なS字うねりルート
function getBaseWaypoints(
  totalSquares: number,
  orientation: CourseOrientation
): CoursePoint[] {
  if (orientation === 'portrait') {
    if (totalSquares <= 26) {
      return [
        { x: 0.82, y: 0.09 },
        { x: 0.54, y: 0.14 },
        { x: 0.24, y: 0.10 },
        { x: 0.12, y: 0.22 },
        { x: 0.24, y: 0.33 },
        { x: 0.53, y: 0.28 },
        { x: 0.82, y: 0.34 },
        { x: 0.88, y: 0.47 },
        { x: 0.76, y: 0.57 },
        { x: 0.47, y: 0.52 },
        { x: 0.19, y: 0.58 },
        { x: 0.12, y: 0.71 },
        { x: 0.24, y: 0.82 },
        { x: 0.54, y: 0.77 },
        { x: 0.81, y: 0.84 },
        { x: 0.66, y: 0.92 },
      ];
    }

    if (totalSquares <= 40) {
      return [
        { x: 0.82, y: 0.07 },
        { x: 0.54, y: 0.11 },
        { x: 0.22, y: 0.07 },
        { x: 0.11, y: 0.17 },
        { x: 0.23, y: 0.26 },
        { x: 0.54, y: 0.22 },
        { x: 0.82, y: 0.27 },
        { x: 0.89, y: 0.36 },
        { x: 0.77, y: 0.45 },
        { x: 0.47, y: 0.41 },
        { x: 0.18, y: 0.46 },
        { x: 0.11, y: 0.56 },
        { x: 0.23, y: 0.65 },
        { x: 0.53, y: 0.61 },
        { x: 0.81, y: 0.66 },
        { x: 0.88, y: 0.76 },
        { x: 0.74, y: 0.85 },
        { x: 0.44, y: 0.81 },
        { x: 0.2, y: 0.88 },
        { x: 0.42, y: 0.93 },
      ];
    }

    return [
      { x: 0.83, y: 0.06 },
      { x: 0.53, y: 0.1 },
      { x: 0.21, y: 0.06 },
      { x: 0.11, y: 0.14 },
      { x: 0.22, y: 0.22 },
      { x: 0.53, y: 0.19 },
      { x: 0.81, y: 0.23 },
      { x: 0.89, y: 0.31 },
      { x: 0.77, y: 0.39 },
      { x: 0.47, y: 0.36 },
      { x: 0.19, y: 0.4 },
      { x: 0.11, y: 0.48 },
      { x: 0.23, y: 0.56 },
      { x: 0.53, y: 0.52 },
      { x: 0.81, y: 0.57 },
      { x: 0.89, y: 0.65 },
      { x: 0.76, y: 0.73 },
      { x: 0.47, y: 0.69 },
      { x: 0.19, y: 0.74 },
      { x: 0.11, y: 0.82 },
      { x: 0.24, y: 0.9 },
      { x: 0.53, y: 0.86 },
      { x: 0.81, y: 0.91 },
    ];
  }

  if (totalSquares <= 26) {
    return [
      { x: 0.86, y: 0.17 },
      { x: 0.88, y: 0.36 },
      { x: 0.82, y: 0.54 },
      { x: 0.87, y: 0.74 },
      { x: 0.74, y: 0.86 },
      { x: 0.55, y: 0.78 },
      { x: 0.36, y: 0.87 },
      { x: 0.15, y: 0.81 },
      { x: 0.11, y: 0.61 },
      { x: 0.16, y: 0.4 },
      { x: 0.12, y: 0.21 },
      { x: 0.29, y: 0.14 },
      { x: 0.47, y: 0.24 },
      { x: 0.64, y: 0.16 },
      { x: 0.67, y: 0.37 },
      { x: 0.5, y: 0.46 },
      { x: 0.36, y: 0.54 },
      { x: 0.51, y: 0.62 },
      { x: 0.66, y: 0.58 },
    ];
  }

  if (totalSquares <= 40) {
    return [
      { x: 0.88, y: 0.15 },
      { x: 0.9, y: 0.33 },
      { x: 0.83, y: 0.49 },
      { x: 0.89, y: 0.68 },
      { x: 0.86, y: 0.85 },
      { x: 0.7, y: 0.89 },
      { x: 0.56, y: 0.8 },
      { x: 0.4, y: 0.89 },
      { x: 0.22, y: 0.86 },
      { x: 0.1, y: 0.76 },
      { x: 0.14, y: 0.58 },
      { x: 0.09, y: 0.4 },
      { x: 0.15, y: 0.21 },
      { x: 0.29, y: 0.13 },
      { x: 0.46, y: 0.18 },
      { x: 0.61, y: 0.12 },
      { x: 0.73, y: 0.23 },
      { x: 0.66, y: 0.38 },
      { x: 0.5, y: 0.34 },
      { x: 0.33, y: 0.37 },
      { x: 0.27, y: 0.54 },
      { x: 0.4, y: 0.62 },
      { x: 0.55, y: 0.53 },
      { x: 0.69, y: 0.6 },
    ];
  }

  // 48マス以上：内側にもう1つ大きなS字のうねりを設けた大冒険ルート
  return [
    { x: 0.9, y: 0.13 },
    { x: 0.91, y: 0.29 },
    { x: 0.85, y: 0.45 },
    { x: 0.91, y: 0.63 },
    { x: 0.89, y: 0.81 },
    { x: 0.77, y: 0.9 },
    { x: 0.63, y: 0.83 },
    { x: 0.49, y: 0.91 },
    { x: 0.33, y: 0.87 },
    { x: 0.18, y: 0.9 },
    { x: 0.09, y: 0.77 },
    { x: 0.13, y: 0.61 },
    { x: 0.08, y: 0.44 },
    { x: 0.13, y: 0.26 },
    { x: 0.18, y: 0.12 },
    { x: 0.33, y: 0.11 },
    { x: 0.47, y: 0.17 },
    { x: 0.61, y: 0.11 },
    { x: 0.74, y: 0.18 },
    { x: 0.76, y: 0.33 },
    { x: 0.65, y: 0.39 },
    { x: 0.51, y: 0.3 },
    { x: 0.36, y: 0.27 },
    { x: 0.25, y: 0.38 },
    { x: 0.26, y: 0.53 },
    { x: 0.38, y: 0.48 },
    { x: 0.48, y: 0.59 },
    { x: 0.34, y: 0.69 },
    { x: 0.48, y: 0.73 },
    { x: 0.63, y: 0.67 },
    { x: 0.73, y: 0.57 },
  ];
}

// Catmull-Rom スプライン補間
function sampleCatmullRom(points: CoursePoint[], samplesPerSegment = 28): CoursePoint[] {
  const result: CoursePoint[] = [];
  const n = points.length;
  if (n < 2) return points;

  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(n - 1, i + 2)];

    for (let s = 0; s < samplesPerSegment; s++) {
      const t = s / samplesPerSegment;
      const t2 = t * t;
      const t3 = t2 * t;

      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);

      result.push({ x, y });
    }
  }
  result.push(points[n - 1]);
  return result;
}

// 弧長ベースで等間隔に N 個のノードを抽出
function resampleEquidistant(dense: CoursePoint[], count: number): CoursePoint[] {
  if (count <= 1) return [dense[0]];
  const cumLen: number[] = [0];
  let totalLen = 0;

  for (let i = 1; i < dense.length; i++) {
    const dx = dense[i].x - dense[i - 1].x;
    const dy = dense[i].y - dense[i - 1].y;
    totalLen += Math.hypot(dx, dy);
    cumLen.push(totalLen);
  }

  const nodes: CoursePoint[] = [];
  for (let k = 0; k < count; k++) {
    const target = (k / (count - 1)) * totalLen;
    let idx = 1;
    while (idx < cumLen.length - 1 && cumLen[idx] < target) {
      idx++;
    }
    const segStart = cumLen[idx - 1];
    const segEnd = cumLen[idx];
    const ratio = segEnd > segStart ? (target - segStart) / (segEnd - segStart) : 0;
    nodes.push({
      x: dense[idx - 1].x + (dense[idx].x - dense[idx - 1].x) * ratio,
      y: dense[idx - 1].y + (dense[idx].y - dense[idx - 1].y) * ratio,
    });
  }
  return nodes;
}

function buildSvgPath(points: CoursePoint[]): string {
  if (points.length === 0) return '';
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    d += ` L ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}`;
  }
  return d;
}

// 決定的な疑似乱数（リロードや再描画で森の配置がチラつかないようにする）
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateWindingLayout(
  totalSquares: number,
  orientation: CourseOrientation = 'landscape'
): WindingCourseLayout {
  const isPortrait = orientation === 'portrait';
  const width = isPortrait
    ? totalSquares <= 26
      ? 1000
      : totalSquares <= 40
      ? 1240
      : totalSquares <= 50
      ? 1200
      : totalSquares <= 64
      ? 1300
      : 1440
    : totalSquares <= 26
    ? 1720
    : totalSquares <= 40
    ? 1620
    : totalSquares <= 50
    ? 1880
    : totalSquares <= 64
    ? 2300
    : 2880;
  const height = isPortrait
    ? totalSquares <= 26
      ? 1440
      : totalSquares <= 40
      ? 1940
      : totalSquares <= 50
      ? 2060
      : totalSquares <= 64
      ? 2460
      : 2820
    : totalSquares <= 26
    ? 1220
    : totalSquares <= 40
    ? 1140
    : totalSquares <= 50
    ? 1320
    : totalSquares <= 64
    ? 1620
    : 2040;

  const padX = isPortrait ? 84 : 92;
  const padY = isPortrait ? 88 : 84;
  const rawWaypoints = getBaseWaypoints(totalSquares, orientation).map((p) => ({
    x: padX + p.x * (width - padX * 2),
    y: padY + p.y * (height - padY * 2),
  }));

  const dense = sampleCatmullRom(rawWaypoints, 28);
  const nodes = resampleEquidistant(dense, totalSquares);

  // マス同士が絶対に重ならないよう最低間隔（スタート・ゴール付近は広め）を確保
  for (let iter = 0; iter < 60; iter++) {
    let pushed = false;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const isEdgeI = i === 0 || i === nodes.length - 1;
        const isEdgeJ = j === 0 || j === nodes.length - 1;
        const minDist = isEdgeI || isEdgeJ ? 136 : 114;
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.hypot(dx, dy);
        if (dist < minDist) {
          pushed = true;
          const overlap = (minDist - dist) * 0.45;
          const ux = dist > 0.01 ? dx / dist : 1;
          const uy = dist > 0.01 ? dy / dist : 0;
          nodes[i].x -= ux * overlap;
          nodes[i].y -= uy * overlap;
          nodes[j].x += ux * overlap;
          nodes[j].y += uy * overlap;
        }
      }
    }
    if (!pushed) break;
  }

  for (let i = 0; i < nodes.length; i++) {
    nodes[i].x = Math.max(padX * 0.75, Math.min(width - padX * 0.75, nodes[i].x));
    nodes[i].y = Math.max(padY * 0.75, Math.min(height - padY * 0.75, nodes[i].y));
  }

  const roadDense = nodes.length >= 2 ? sampleCatmullRom(nodes, 8) : dense;
  const roadPathD = buildSvgPath(roadDense);

  // 道やマスから離れた空きスペースに小さな木・お花・草むらの飾りを配置
  const rand = mulberry32(totalSquares * 977 + (isPortrait ? 409 : 13));
  const scenery: SceneryProp[] = [];
  const kinds: SceneryProp['kind'][] = ['tree', 'pine', 'flower', 'bush', 'pebble'];

  const minDistFromDense = (x: number, y: number) => {
    let best = Infinity;
    for (let i = 0; i < dense.length; i += 3) {
      const d = Math.hypot(x - dense[i].x, y - dense[i].y);
      if (d < best) best = d;
    }
    return best;
  };

  const maxProps = totalSquares > 50 ? (isPortrait ? 32 : 38) : isPortrait ? 24 : 28;
  for (let attempt = 0; attempt < 240 && scenery.length < maxProps; attempt++) {
    const x = 56 + rand() * (width - 112);
    const y = 56 + rand() * (height - 112);
    if (minDistFromDense(x, y) < 84) continue;
    const tooCloseToOther = scenery.some((s) => Math.hypot(x - s.x, y - s.y) < 72);
    if (tooCloseToOther) continue;

    scenery.push({
      id: `sc-${scenery.length}`,
      x,
      y,
      kind: kinds[Math.floor(rand() * kinds.length)],
      scale: 0.76 + rand() * 0.4,
    });
  }

  return {
    width,
    height,
    nodes,
    roadPathD,
    centerLineD: roadPathD,
    scenery,
  };
}
