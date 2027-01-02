import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Maximize2, Settings } from 'lucide-react';
import {
  BALL_VARIANTS,
  SQUARE_VISUAL_MAP,
  getCharacterById,
  getColorById,
} from '../data/gameData';
import type {
  BallAnimState,
  BallKind,
  BoardSquare,
  BombExplosionAnimState,
  PlayerState,
  Puddle,
  PuddleSelectionState,
  Roadblock,
  RoadblockSelectionState,
  RocketAnimState,
  WarpSelectionState,
  WarpTunnel,
} from '../types/game';
import {
  JAPAN_PREFECTURE_MAP,
  circularDistance,
  circularForwardDistance,
} from '../data/japanTourData';
import {
  generateWindingLayout,
  type CourseOrientation,
  type SceneryProp,
} from '../utils/courseLayout';
import {
  JAPAN_COMPASS_POS,
  JAPAN_ISLAND_SILHOUETTES,
  JAPAN_SEA_LABELS,
  OKINAWA_INSET_RECT,
  RYUKYU_STEPPING_STONES,
  generateJapanMapLayout,
} from '../utils/japanMapLayout';
import { CharacterAvatar } from './CharacterAvatar';

interface GameBoardProps {
  board: BoardSquare[];
  players: PlayerState[];
  warpTunnels?: WarpTunnel[];
  warpSelection?: WarpSelectionState | null;
  onSelectWarpSquare?: (squareIndex: number) => void;
  roadblocks?: Roadblock[];
  roadblockSelection?: RoadblockSelectionState | null;
  onSelectRoadblockSquare?: (squareIndex: number) => void;
  puddles?: Puddle[];
  puddleSelection?: PuddleSelectionState | null;
  onSelectPuddleSquare?: (squareIndex: number) => void;
  ballAnim?: BallAnimState | null;
  onBallHitTarget?: (playerId: string) => void;
  onBallAnimComplete?: () => void;
  rocketAnim?: RocketAnimState | null;
  bombExplosionAnim?: BombExplosionAnimState | null;
  starActivePlayerId?: string | null;
  knockedPlayerIds?: string[];
  currentPlayerId: string;
  highlightedPlayerId: string | null;
  isIntroOverview: boolean;
  onSkipIntroOverview: (focusActive?: boolean) => void;
  focusTrigger: number;
  shakeId?: number;
  onOpenSettings: () => void;
  onClearHighlight?: () => void;
  onSelectSquare?: (square: BoardSquare) => void;
  onSelectPlayer?: (playerId: string) => void;
  isJapanTour?: boolean;
  japanStartIndex?: number;
  japanGoalIndex?: number;
  japanRequiredPrefectures?: number;
}

interface CameraState {
  tx: number;
  ty: number;
  scale: number;
}

function renderScenery(prop: SceneryProp) {
  switch (prop.kind) {
    case 'tree':
      return (
        <g transform={`translate(${prop.x}, ${prop.y}) scale(${prop.scale})`}>
          <ellipse cx="0" cy="22" rx="16" ry="5" fill="#7B5E44" opacity="0.16" />
          <rect x="-4.5" y="4" width="9" height="18" rx="3" fill="#8B6240" />
          <circle cx="0" cy="-4" r="18" fill="#86B66A" stroke="#5B8544" strokeWidth="2" />
          <circle cx="-6" cy="-9" r="6" fill="#A5D188" opacity="0.7" />
        </g>
      );
    case 'pine':
      return (
        <g transform={`translate(${prop.x}, ${prop.y}) scale(${prop.scale})`}>
          <ellipse cx="0" cy="22" rx="13" ry="4.5" fill="#7B5E44" opacity="0.14" />
          <rect x="-3.5" y="10" width="7" height="12" rx="2" fill="#7B5334" />
          <polygon points="0,-24 -16,2 16,2" fill="#6DA45B" stroke="#4C7A3D" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="0,-10 -19,12 19,12" fill="#7FB869" stroke="#4C7A3D" strokeWidth="2" strokeLinejoin="round" />
        </g>
      );
    case 'flower':
      return (
        <g transform={`translate(${prop.x}, ${prop.y}) scale(${prop.scale})`}>
          <circle cx="-6" cy="-2" r="4.5" fill="#F9A8D4" />
          <circle cx="6" cy="-2" r="4.5" fill="#F9A8D4" />
          <circle cx="0" cy="-7" r="4.5" fill="#F9A8D4" />
          <circle cx="0" cy="3" r="4.5" fill="#F9A8D4" />
          <circle cx="0" cy="-2" r="3.4" fill="#FACC15" />
          <circle cx="14" cy="9" r="3.2" fill="#FEF08A" />
          <circle cx="18" cy="11" r="2.2" fill="#F59E0B" />
        </g>
      );
    case 'bush':
      return (
        <g transform={`translate(${prop.x}, ${prop.y}) scale(${prop.scale})`}>
          <ellipse cx="-8" cy="4" rx="10" ry="8" fill="#9BC97E" stroke="#68964D" strokeWidth="1.8" />
          <ellipse cx="8" cy="4" rx="10" ry="8" fill="#9BC97E" stroke="#68964D" strokeWidth="1.8" />
          <ellipse cx="0" cy="-1" rx="12" ry="10" fill="#A9D68D" stroke="#68964D" strokeWidth="1.8" />
        </g>
      );
    case 'pebble':
    default:
      return (
        <g transform={`translate(${prop.x}, ${prop.y}) scale(${prop.scale})`} opacity="0.5">
          <ellipse cx="-6" cy="2" rx="7" ry="4" fill="#C9BA9C" />
          <ellipse cx="7" cy="5" rx="4.5" ry="2.8" fill="#B5A486" />
        </g>
      );
  }
}

function renderSportsBallSvg(kind: BallKind) {
  switch (kind) {
    case 'soccer':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_6px_12px_rgba(15,23,42,0.42)]" aria-hidden="true">
          <defs>
            <radialGradient id="ball-soccer-grad" cx="34%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="72%" stopColor="#F1F5F9" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="29" fill="url(#ball-soccer-grad)" stroke="#0F172A" strokeWidth="3.5" />
          {/* Center pentagon */}
          <polygon points="32,21 42.5,28.5 38.5,41 25.5,41 21.5,28.5" fill="#1E293B" />
          {/* Connecting seams */}
          <path d="M32,21 L32,6 M42.5,28.5 L57,23 M38.5,41 L49,53 M25.5,41 L15,53 M21.5,28.5 L7,23" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
          {/* Edge patches */}
          <path d="M23,6.5 L32,12 L41,6.5" fill="#1E293B" />
          <path d="M58,18 L53,27 L60,35" fill="#1E293B" />
          <path d="M6,18 L11,27 L4,35" fill="#1E293B" />
          <path d="M41,58 L48,48 L56,47" fill="#1E293B" />
          <path d="M23,58 L16,48 L8,47" fill="#1E293B" />
          <circle cx="24" cy="18" r="5" fill="#FFFFFF" opacity="0.5" />
        </svg>
      );
    case 'baseball':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_6px_12px_rgba(15,23,42,0.42)]" aria-hidden="true">
          <defs>
            <radialGradient id="ball-baseball-grad" cx="35%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="75%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="29" fill="url(#ball-baseball-grad)" stroke="#334155" strokeWidth="3" />
          {/* Red seams */}
          <path d="M18,7 Q30,32 18,57" fill="none" stroke="#DC2626" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M46,7 Q34,32 46,57" fill="none" stroke="#DC2626" strokeWidth="2.6" strokeLinecap="round" />
          {/* Stitch ticks left */}
          <path d="M19,14 L25,13 M21,21 L27,21 M22,28 L28,28 M22,36 L28,36 M21,43 L27,43 M19,50 L25,51" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" />
          {/* Stitch ticks right */}
          <path d="M45,14 L39,13 M43,21 L37,21 M42,28 L36,28 M42,36 L36,36 M43,43 L37,43 M45,50 L39,51" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="24" cy="18" r="5" fill="#FFFFFF" opacity="0.55" />
        </svg>
      );
    case 'tennis':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_6px_12px_rgba(15,23,42,0.42)]" aria-hidden="true">
          <defs>
            <radialGradient id="ball-tennis-grad" cx="34%" cy="28%" r="70%">
              <stop offset="0%" stopColor="#ECFCCB" />
              <stop offset="48%" stopColor="#BEF264" />
              <stop offset="100%" stopColor="#65A30D" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="29" fill="url(#ball-tennis-grad)" stroke="#365314" strokeWidth="3" />
          <path d="M11,14 Q29,32 11,50" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M53,14 Q35,32 53,50" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="24" cy="17" r="5" fill="#FFFFFF" opacity="0.45" />
        </svg>
      );
    case 'basketball':
    default:
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-[0_6px_12px_rgba(15,23,42,0.42)]" aria-hidden="true">
          <defs>
            <radialGradient id="ball-basket-grad" cx="32%" cy="28%" r="70%">
              <stop offset="0%" stopColor="#FDBA74" />
              <stop offset="45%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#C2410C" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="29" fill="url(#ball-basket-grad)" stroke="#1C1917" strokeWidth="3.2" />
          <line x1="3" y1="32" x2="61" y2="32" stroke="#1C1917" strokeWidth="2.8" />
          <line x1="32" y1="3" x2="32" y2="61" stroke="#1C1917" strokeWidth="2.8" />
          <path d="M14,9 Q28,32 14,55" fill="none" stroke="#1C1917" strokeWidth="2.8" />
          <path d="M50,9 Q36,32 50,55" fill="none" stroke="#1C1917" strokeWidth="2.8" />
          <circle cx="23" cy="18" r="5" fill="#FFFFFF" opacity="0.35" />
        </svg>
      );
  }
}

export const GameBoard: React.FC<GameBoardProps> = ({
  board,
  players,
  warpTunnels = [],
  warpSelection = null,
  onSelectWarpSquare,
  roadblocks = [],
  roadblockSelection = null,
  onSelectRoadblockSquare,
  puddles = [],
  puddleSelection = null,
  onSelectPuddleSquare,
  ballAnim = null,
  onBallHitTarget,
  onBallAnimComplete,
  rocketAnim = null,
  bombExplosionAnim = null,
  starActivePlayerId = null,
  knockedPlayerIds = [],
  currentPlayerId,
  highlightedPlayerId,
  isIntroOverview,
  onSkipIntroOverview,
  focusTrigger,
  shakeId = 0,
  onOpenSettings,
  onClearHighlight,
  onSelectSquare,
  onSelectPlayer,
  isJapanTour = false,
  japanStartIndex = 0,
  japanGoalIndex = 0,
  japanRequiredPrefectures = 30,
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ w: 800, h: 520 });
  const [camera, setCamera] = useState<CameraState>({ tx: 0, ty: 0, scale: 0.6 });
  const [animateCamera, setAnimateCamera] = useState(true);
  const [renderCamera, setRenderCamera] = useState<CameraState>({ tx: 0, ty: 0, scale: 0.6 });
  const renderCamRef = useRef<CameraState>({ tx: 0, ty: 0, scale: 0.6 });
  const [viewMode, setViewMode] = useState<'focus' | 'overview' | 'free'>('focus');
  const [isShaking, setIsShaking] = useState(false);

  // Sync renderCamera smoothly via rAF so viewport-sized vector SVG and HTML squares stay locked 1:1
  useEffect(() => {
    if (!animateCamera) {
      renderCamRef.current = camera;
      setRenderCamera(camera);
      return;
    }
    const from = { ...renderCamRef.current };
    const to = camera;
    const dist =
      Math.abs(to.tx - from.tx) +
      Math.abs(to.ty - from.ty) +
      Math.abs(to.scale - from.scale) * 400;
    if (dist < 0.5) {
      renderCamRef.current = to;
      setRenderCamera(to);
      return;
    }
    const duration = 560;
    const start = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - t, 3); // smooth easeOutCubic
      const cur: CameraState = {
        tx: from.tx + (to.tx - from.tx) * e,
        ty: from.ty + (to.ty - from.ty) * e,
        scale: from.scale + (to.scale - from.scale) * e,
      };
      renderCamRef.current = cur;
      setRenderCamera(cur);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [camera, animateCamera]);

  const activeCam = animateCamera ? renderCamera : camera;
  const ballElRef = useRef<HTMLDivElement>(null);
  const ballShadowRef = useRef<HTMLDivElement>(null);
  const ballTrailPathRef = useRef<SVGPathElement>(null);
  const ballTrailGlowRef = useRef<SVGPathElement>(null);
  const ballBurstElRef = useRef<HTMLDivElement>(null);
  const onBallHitTargetRef = useRef(onBallHitTarget);
  const onBallAnimCompleteRef = useRef(onBallAnimComplete);
  useEffect(() => {
    onBallHitTargetRef.current = onBallHitTarget;
  }, [onBallHitTarget]);
  useEffect(() => {
    onBallAnimCompleteRef.current = onBallAnimComplete;
  }, [onBallAnimComplete]);

  // Trigger board shake via CSS class toggle instead of key remount,
  // so active animations (e.g. rocket landing) and camera transitions never restart!
  useEffect(() => {
    if (shakeId <= 0) return;
    setIsShaking(false);
    let timer: number | null = null;
    const raf = window.requestAnimationFrame(() => {
      setIsShaking(true);
      timer = window.setTimeout(() => {
        setIsShaking(false);
      }, 460);
    });
    return () => {
      window.cancelAnimationFrame(raf);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [shakeId]);

  // Pointer tracking for smooth drag pan + 2-finger pinch zoom
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{
    dist: number;
    scale: number;
    midX: number;
    midY: number;
    tx: number;
    ty: number;
  } | null>(null);
  const dragStartRef = useRef<{
    x: number;
    y: number;
    tx: number;
    ty: number;
    moved: boolean;
  } | null>(null);

  const orientation: CourseOrientation =
    viewportSize.h > viewportSize.w ? 'portrait' : 'landscape';
  const isCompactHeight = viewportSize.h < 520;
  const japanLayout = useMemo(
    () => (isJapanTour ? generateJapanMapLayout(board) : null),
    [isJapanTour, board]
  );
  const linearLayout = useMemo(
    () => (isJapanTour ? null : generateWindingLayout(board.length, orientation)),
    [isJapanTour, board.length, orientation]
  );
  const layout = japanLayout ?? linearLayout!;

  // Observe container size
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const overviewPadding = useMemo(() => {
    const padX = isCompactHeight ? 24 : viewportSize.w < 640 ? 16 : 32;
    const padTop = isCompactHeight ? 58 : 74;
    const padBottom = isCompactHeight
      ? 80
      : viewportSize.w < 640
      ? 148
      : 100;
    return { padX, padTop, padBottom };
  }, [isCompactHeight, viewportSize.w]);

  const fitScale = useMemo(() => {
    const sx = (viewportSize.w - overviewPadding.padX * 2) / layout.width;
    const sy =
      (viewportSize.h - overviewPadding.padTop - overviewPadding.padBottom) /
      layout.height;
    return Math.max(isJapanTour ? 0.08 : 0.2, Math.min(sx, sy));
  }, [
    isJapanTour,
    viewportSize.w,
    viewportSize.h,
    overviewPadding,
    layout.width,
    layout.height,
  ]);

  const minScale = useMemo(() => fitScale * 0.85, [fitScale]);
  const maxScale = isJapanTour ? 3.0 : 2.25;

  const clampCamera = useCallback(
    (tx: number, ty: number, scale: number): CameraState => {
      const s = Math.max(minScale, Math.min(maxScale, scale));
      const scaledW = layout.width * s;
      const scaledH = layout.height * s;
      const marginX = Math.max(90, viewportSize.w * 0.3);
      const marginY = Math.max(110, viewportSize.h * 0.32);

      let nextTx = tx;
      let nextTy = ty;

      if (scaledW <= viewportSize.w) {
        nextTx = (viewportSize.w - scaledW) / 2;
      } else {
        const minTx = viewportSize.w - scaledW - marginX * 0.35;
        const maxTx = marginX * 0.35;
        nextTx = Math.max(minTx, Math.min(maxTx, tx));
      }

      if (scaledH <= viewportSize.h) {
        nextTy = (viewportSize.h - scaledH) / 2 - 14;
      } else {
        const minTy = viewportSize.h - scaledH - marginY * 0.45;
        const maxTy = marginY * 0.35;
        nextTy = Math.max(minTy, Math.min(maxTy, ty));
      }

      return { tx: nextTx, ty: nextTy, scale: s };
    },
    [layout.width, layout.height, minScale, maxScale, viewportSize.h, viewportSize.w]
  );

  const goToOverview = useCallback(
    (smooth = true) => {
      const tx = (viewportSize.w - layout.width * fitScale) / 2;
      const usableH =
        viewportSize.h - overviewPadding.padTop - overviewPadding.padBottom;
      const ty =
        overviewPadding.padTop + (usableH - layout.height * fitScale) / 2;
      setAnimateCamera(smooth);
      setCamera({ tx, ty, scale: fitScale });
    },
    [fitScale, layout.height, layout.width, overviewPadding, viewportSize.h, viewportSize.w]
  );

  const focusOnNodeIndex = useCallback(
    (nodeIdx: number, smooth = true) => {
      const pt = layout.nodes[Math.min(Math.max(0, nodeIdx), layout.nodes.length - 1)];
      if (!pt) return;
      const minDim = Math.min(viewportSize.w, viewportSize.h);
      const desiredZoom = isJapanTour
        ? isCompactHeight
          ? Math.min(maxScale, Math.max(fitScale * 2.5, 0.95))
          : minDim < 640
          ? Math.min(maxScale, Math.max(fitScale * 2.8, 1.05))
          : Math.min(maxScale, Math.max(fitScale * 2.2, 1.02))
        : isCompactHeight
        ? Math.min(maxScale, Math.max(fitScale * 1.9, 0.72))
        : minDim < 640
        ? Math.min(maxScale, Math.max(fitScale * 2.1, 0.88))
        : Math.min(maxScale, Math.max(fitScale * 1.55, 0.92));
      // Offset upward slightly so the bottom floating dice dock never covers the player
      const safeCenterY = isCompactHeight
        ? viewportSize.h * 0.45
        : viewportSize.h * 0.47;
      const tx = viewportSize.w / 2 - pt.x * desiredZoom;
      const ty = safeCenterY - pt.y * desiredZoom;
      setAnimateCamera(smooth);
      setCamera(clampCamera(tx, ty, desiredZoom));
    },
    [
      clampCamera,
      fitScale,
      isCompactHeight,
      isJapanTour,
      layout.nodes,
      maxScale,
      viewportSize.h,
      viewportSize.w,
    ]
  );

  // Target player for camera focus
  const focusPlayer = useMemo(() => {
    if (highlightedPlayerId) {
      return players.find((p) => p.id === highlightedPlayerId) ?? null;
    }
    return players.find((p) => p.id === currentPlayerId) ?? players[0] ?? null;
  }, [highlightedPlayerId, players, currentPlayerId]);

  // Camera reaction: Intro overview vs auto-focus on active/highlighted player / orientation resize
  useEffect(() => {
    if (viewportSize.w <= 0 || viewportSize.h <= 0) return;
    if (isIntroOverview || viewMode === 'overview') {
      goToOverview(true);
      if (isIntroOverview && viewMode !== 'overview') {
        setViewMode('overview');
      }
      return;
    }
    if (highlightedPlayerId && highlightedPlayerId !== currentPlayerId) {
      const target = players.find((p) => p.id === highlightedPlayerId);
      if (target) {
        setViewMode('free');
        focusOnNodeIndex(target.position, true);
      }
      return;
    }
    if (viewMode === 'focus' && focusPlayer) {
      focusOnNodeIndex(focusPlayer.position, true);
    }
  }, [
    isIntroOverview,
    orientation,
    focusPlayer?.position,
    focusPlayer?.id,
    highlightedPlayerId,
    currentPlayerId,
    viewportSize.w,
    viewportSize.h,
    viewMode,
    goToOverview,
    focusOnNodeIndex,
    focusPlayer,
    players,
  ]);

  // Force return to active player when focusTrigger increments (e.g. turn change or pre-move centering)
  useEffect(() => {
    if (focusTrigger === 0 || isIntroOverview) return;
    setViewMode('focus');
    const active = players.find((p) => p.id === currentPlayerId) ?? players[0];
    if (active) {
      focusOnNodeIndex(active.position, true);
    }
  }, [focusTrigger]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-switch to overview when selecting a warp tunnel entrance, roadblock, or puddle square so players can pick easily
  useEffect(() => {
    if (
      warpSelection?.step === 'entrance' ||
      roadblockSelection?.step === 'select' ||
      puddleSelection?.step === 'select'
    ) {
      setViewMode('overview');
      goToOverview(true);
    }
  }, [warpSelection?.step, roadblockSelection?.step, puddleSelection?.step]); // eslint-disable-line react-hooks/exhaustive-deps

  // Focus & slightly widen zoom on bomb explosion center so the entire ±3 square blast zone is clear!
  useEffect(() => {
    if (!bombExplosionAnim) return;
    const pt = layout.nodes[bombExplosionAnim.centerIndex];
    if (!pt) return;
    const minDim = Math.min(viewportSize.w, viewportSize.h);
    const blastZoom = isCompactHeight
      ? Math.min(maxScale, Math.max(fitScale * 1.25, 0.56))
      : minDim < 640
      ? Math.min(maxScale, Math.max(fitScale * 1.45, 0.62))
      : Math.min(maxScale, Math.max(fitScale * 1.25, 0.72));
    const safeCenterY = isCompactHeight ? viewportSize.h * 0.45 : viewportSize.h * 0.47;
    setAnimateCamera(true);
    setViewMode('free');
    setCamera(
      clampCamera(
        viewportSize.w / 2 - pt.x * blastZoom,
        safeCenterY - pt.y * blastZoom,
        blastZoom
      )
    );
  }, [bombExplosionAnim?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Smooth 60fps course-following flying ball animation along layout.nodes (supports circular wrap)
  const ballPathData = useMemo(() => {
    if (!ballAnim) return null;
    const total = layout.nodes.length;
    if (total === 0) return null;
    const start = ((ballAnim.startIndex % total) + total) % total;
    const end = ((ballAnim.goalIndex % total) + total) % total;
    const pts: typeof layout.nodes = [];
    const nodeIndices: number[] = [];
    if (isJapanTour) {
      const steps = circularForwardDistance(start, end, total);
      for (let s = 0; s <= steps; s++) {
        const idx = (start + s) % total;
        pts.push(layout.nodes[idx]);
        nodeIndices.push(idx);
      }
    } else {
      const clampedStart = Math.max(0, Math.min(total - 1, ballAnim.startIndex));
      const clampedEnd = Math.max(clampedStart, Math.min(total - 1, ballAnim.goalIndex));
      for (let idx = clampedStart; idx <= clampedEnd; idx++) {
        pts.push(layout.nodes[idx]);
        nodeIndices.push(idx);
      }
    }
    if (pts.length === 0) return null;
    const d = pts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`).join(' ');
    const cumLens: number[] = [0];
    let totalLen = 0;
    for (let i = 1; i < pts.length; i++) {
      totalLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      cumLens.push(totalLen);
    }
    return { start, end, pts, nodeIndices, d, cumLens, totalLen };
  }, [ballAnim?.id, layout.nodes, isJapanTour]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ballAnim || !ballPathData || ballPathData.pts.length === 0) return;
    const { start, pts, cumLens, totalLen } = ballPathData;
    const duration = Math.max(900, ballAnim.durationMs);
    const startTime = performance.now();
    const hitSent = new Set<string>();
    let rafId = 0;
    let doneTimer: number | null = null;
    let lastCamAt = -999;

    const minDim = Math.min(viewportSize.w, viewportSize.h);
    const followZoom = isCompactHeight
      ? Math.min(maxScale, Math.max(fitScale * 1.15, 0.56))
      : minDim < 640
      ? Math.min(maxScale, Math.max(fitScale * 1.35, 0.64))
      : Math.min(maxScale, Math.max(fitScale * 1.25, 0.76));
    const safeCenterY = isCompactHeight ? viewportSize.h * 0.45 : viewportSize.h * 0.47;

    setViewMode('free');

    const stepFrame = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / duration);
      // Slight ease-in-out curve for punchy launch and smooth goal arrival
      const t =
        rawT < 0.5
          ? 2 * rawT * rawT
          : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

      let bx = pts[0].x;
      let by = pts[0].y;
      let floatIdx = start;

      if (totalLen > 0 && pts.length > 1) {
        const targetDist = t * totalLen;
        let segIdx = 0;
        while (segIdx < cumLens.length - 2 && cumLens[segIdx + 1] < targetDist) {
          segIdx++;
        }
        const segStart = cumLens[segIdx];
        const segEnd = cumLens[segIdx + 1];
        const segFrac = segEnd > segStart ? (targetDist - segStart) / (segEnd - segStart) : 1;
        bx = pts[segIdx].x + (pts[segIdx + 1].x - pts[segIdx].x) * segFrac;
        by = pts[segIdx].y + (pts[segIdx + 1].y - pts[segIdx].y) * segFrac;
        floatIdx = start + segIdx + segFrac;
      }

      // Trigger hit callbacks right when the ball crosses each ahead player's square
      for (const target of ballAnim.targets) {
        if (hitSent.has(target.playerId)) continue;
        if (isJapanTour) {
          const stepPos = circularForwardDistance(start, target.fromPos, layout.nodes.length);
          const curSteps = floatIdx - start;
          if (curSteps >= stepPos - 0.15) {
            hitSent.add(target.playerId);
            onBallHitTargetRef.current?.(target.playerId);
          }
        } else if (floatIdx >= target.fromPos - 0.15) {
          hitSent.add(target.playerId);
          onBallHitTargetRef.current?.(target.playerId);
        }
      }

      // Subtle playful vertical bounce along the path + fast spin
      const hops = Math.max(4, pts.length * 0.85);
      const bounceY = Math.abs(Math.sin(t * Math.PI * hops)) * -20;
      const scalePop = rawT > 0.92 ? 1 + (rawT - 0.92) * 3.2 : 1.05;
      const rotDeg = t * 1440;

      if (ballElRef.current) {
        ballElRef.current.style.transform = `translate3d(${bx}px, ${by + bounceY}px, 0) translate(-50%, -50%) scale(${scalePop}) rotate(${rotDeg}deg)`;
        ballElRef.current.style.opacity = rawT >= 1 ? '0.9' : '1';
      }
      if (ballShadowRef.current) {
        const shadowScale = Math.max(0.55, 1 + bounceY / 50);
        ballShadowRef.current.style.transform = `translate3d(${bx}px, ${by + 24}px, 0) translate(-50%, -50%) scale(${shadowScale})`;
      }
      const dashOffset = Math.max(0, 1000 - t * 1000);
      if (ballTrailPathRef.current) {
        ballTrailPathRef.current.style.strokeDashoffset = `${dashOffset}`;
      }
      if (ballTrailGlowRef.current) {
        ballTrailGlowRef.current.style.strokeDashoffset = `${dashOffset}`;
      }

      if (elapsed - lastCamAt > 140 || rawT >= 1) {
        lastCamAt = elapsed;
        setAnimateCamera(true);
        setCamera(
          clampCamera(
            viewportSize.w / 2 - bx * followZoom,
            safeCenterY - by * followZoom,
            followZoom
          )
        );
      }

      if (rawT < 1) {
        rafId = window.requestAnimationFrame(stepFrame);
      } else {
        // Ensure every ahead target fired even on very short frames
        for (const target of ballAnim.targets) {
          if (!hitSent.has(target.playerId)) {
            hitSent.add(target.playerId);
            onBallHitTargetRef.current?.(target.playerId);
          }
        }
        if (ballBurstElRef.current) {
          ballBurstElRef.current.style.opacity = '1';
          ballBurstElRef.current.style.transform = `translate3d(${bx}px, ${by}px, 0) translate(-50%, -50%) scale(1.2)`;
        }
        doneTimer = window.setTimeout(() => {
          onBallAnimCompleteRef.current?.();
        }, 680);
      }
    };

    rafId = window.requestAnimationFrame(stepFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (doneTimer !== null) window.clearTimeout(doneTimer);
    };
  }, [ballAnim?.id, ballPathData]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pointer drag / pinch zoom handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button[data-map-control="true"]')) {
      return;
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        tx: camera.tx,
        ty: camera.ty,
        moved: false,
      };
      pinchStartRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      pinchStartRef.current = {
        dist: Math.max(20, dist),
        scale: camera.scale,
        midX,
        midY,
        tx: camera.tx,
        ty: camera.ty,
      };
      dragStartRef.current = null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const midY = (pts[0].y + pts[1].y) / 2 - rect.top;

      const start = pinchStartRef.current;
      const factor = dist / start.dist;
      const nextScale = Math.max(minScale, Math.min(maxScale, start.scale * factor));
      const worldX = (start.midX - rect.left - start.tx) / start.scale;
      const worldY = (start.midY - rect.top - start.ty) / start.scale;

      setAnimateCamera(false);
      setViewMode('free');
      setCamera(clampCamera(midX - worldX * nextScale, midY - worldY * nextScale, nextScale));
      return;
    }

    if (pointersRef.current.size === 1 && dragStartRef.current) {
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      if (Math.hypot(dx, dy) > 4) {
        if (!dragStartRef.current.moved) {
          dragStartRef.current.moved = true;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }
        setAnimateCamera(false);
        setViewMode('free');
        setCamera(
          clampCamera(
            dragStartRef.current.tx + dx,
            dragStartRef.current.ty + dy,
            camera.scale
          )
        );
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      dragStartRef.current = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cursorX = e.clientX - rect.left;
    const cursorY = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    const nextScale = Math.max(minScale, Math.min(maxScale, camera.scale * factor));
    const worldX = (cursorX - camera.tx) / camera.scale;
    const worldY = (cursorY - camera.ty) / camera.scale;

    setAnimateCamera(false);
    setViewMode('free');
    setCamera(
      clampCamera(
        cursorX - worldX * nextScale,
        cursorY - worldY * nextScale,
        nextScale
      )
    );
  };

  // Jump camera smoothly straight to the Goal square (Japan Tour)
  const handleJumpToGoal = useCallback(() => {
    if (isIntroOverview) {
      onSkipIntroOverview(false);
    }
    onClearHighlight?.();
    setViewMode('free');
    focusOnNodeIndex(japanGoalIndex, true);
  }, [isIntroOverview, onSkipIntroOverview, onClearHighlight, focusOnNodeIndex, japanGoalIndex]);

  // Single smart toggle button: Overview <-> Return to Active Square
  const handleToggleViewMode = () => {
    if (isIntroOverview) {
      onSkipIntroOverview();
      onClearHighlight?.();
      setViewMode('focus');
      const active = players.find((p) => p.id === currentPlayerId) ?? players[0];
      if (active) focusOnNodeIndex(active.position, true);
      return;
    }

    if (viewMode === 'focus') {
      setViewMode('overview');
      goToOverview(true);
    } else {
      onClearHighlight?.();
      setViewMode('focus');
      const active = players.find((p) => p.id === currentPlayerId) ?? players[0];
      if (active) focusOnNodeIndex(active.position, true);
    }
  };

  // Group players by position
  const playersBySquare = useMemo(() => {
    const map = new Map<number, PlayerState[]>();
    players.forEach((p) => {
      const list = map.get(p.position) ?? [];
      list.push(p);
      map.set(p.position, list);
    });
    return map;
  }, [players]);

  const currentPlayerObj = players.find((p) => p.id === currentPlayerId) ?? null;
  const currentPlayerPos = currentPlayerObj?.position;
  const currentPlayerColor = currentPlayerObj ? getColorById(currentPlayerObj.colorId).hex : '#F59E0B';
  const activeClearedSet = useMemo(() => {
    return new Set<number>(currentPlayerObj?.clearedPrefectures ?? []);
  }, [currentPlayerObj?.clearedPrefectures]);
  const goalIndex = isJapanTour ? japanGoalIndex : Math.max(0, board.length - 1);
  const nearGoalTension = players.some((p) => {
    if (p.finishedRank !== null) return false;
    if (isJapanTour) {
      const eligible = (p.clearedPrefectures?.length ?? 0) >= japanRequiredPrefectures;
      if (!eligible) return false;
      const d = circularForwardDistance(p.position, goalIndex, board.length);
      return d > 0 && d <= 4;
    }
    return p.position >= goalIndex - 4 && p.position < goalIndex;
  });

  const warpEntranceMap = useMemo(() => {
    const map = new Map<number, WarpTunnel>();
    warpTunnels.forEach((t) => map.set(t.fromIndex, t));
    return map;
  }, [warpTunnels]);

  const roadblockMap = useMemo(() => {
    const map = new Map<number, Roadblock>();
    roadblocks.forEach((rb) => map.set(rb.squareIndex, rb));
    return map;
  }, [roadblocks]);

  const puddleMap = useMemo(() => {
    const map = new Map<number, Puddle>();
    puddles.forEach((pd) => map.set(pd.squareIndex, pd));
    return map;
  }, [puddles]);

  const rocketLaunchMap = useMemo(() => {
    const map = new Map<number, PlayerState[]>();
    players.forEach((p) => {
      if (p.activeRocket) {
        const list = map.get(p.activeRocket.launchIndex) ?? [];
        list.push(p);
        map.set(p.activeRocket.launchIndex, list);
      }
    });
    return map;
  }, [players]);

  const roadblockCandidateSet = useMemo(() => {
    if (!roadblockSelection) return null;
    const set = new Set<number>();
    if (roadblockSelection.step === 'select') {
      board.forEach((sq) => {
        const isAllowed = isJapanTour
          ? sq.index !== japanGoalIndex && !roadblockMap.has(sq.index)
          : sq.index >= 1 && sq.index < goalIndex && !roadblockMap.has(sq.index);
        if (isAllowed) {
          set.add(sq.index);
        }
      });
    }
    return set;
  }, [roadblockSelection, board, goalIndex, roadblockMap, isJapanTour, japanGoalIndex]);

  const puddleCandidateSet = useMemo(() => {
    if (!puddleSelection) return null;
    const set = new Set<number>();
    if (puddleSelection.step === 'select') {
      board.forEach((sq) => {
        const isAllowed = isJapanTour
          ? sq.index !== japanGoalIndex && !puddleMap.has(sq.index)
          : sq.index >= 1 && sq.index < goalIndex && !puddleMap.has(sq.index);
        if (isAllowed) {
          set.add(sq.index);
        }
      });
    }
    return set;
  }, [puddleSelection, board, goalIndex, puddleMap, isJapanTour, japanGoalIndex]);

  const warpCandidateSet = useMemo(() => {
    if (!warpSelection) return null;
    const creator = players.find((p) => p.id === warpSelection.playerId);
    const set = new Set<number>();
    if (!creator) return set;

    if (isJapanTour) {
      board.forEach((sq) => {
        if (sq.index === japanGoalIndex) return;
        if (warpSelection.step === 'entrance') {
          set.add(sq.index);
        } else if (warpSelection.step === 'exit' && sq.index !== warpSelection.entranceIndex) {
          set.add(sq.index);
        }
      });
      return set;
    }

    if (warpSelection.step === 'entrance') {
      const minEntranceIndex = Math.ceil(goalIndex / 2);
      board.forEach((sq) => {
        if (sq.index >= minEntranceIndex && sq.index < goalIndex) {
          set.add(sq.index);
        }
      });
    } else if (warpSelection.step === 'exit') {
      board.forEach((sq) => {
        if (
          sq.index >= 1 &&
          sq.index !== warpSelection.entranceIndex &&
          goalIndex - sq.index > 6
        ) {
          set.add(sq.index);
        }
      });
    }
    return set;
  }, [warpSelection, players, board, goalIndex, isJapanTour, japanGoalIndex]);

  const buildArcGeometry = useCallback(
    (fromIndex: number, toIndex: number) => {
      const fromPt = layout.nodes[fromIndex];
      const toPt = layout.nodes[toIndex];
      if (!fromPt || !toPt) return null;

      const dx = toPt.x - fromPt.x;
      const dy = toPt.y - fromPt.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) return null;

      const midX = (fromPt.x + toPt.x) / 2;
      const midY = (fromPt.y + toPt.y) / 2;
      const nx = -dy / dist;
      const ny = dx / dist;
      // Prefer arching upward slightly so arrows read like friendly parabolas
      const flip = ny > 0 ? -1 : 1;
      const arcOffset = Math.min(160, Math.max(48, dist * 0.25));
      const cx = midX + nx * arcOffset * flip;
      const cy = midY + ny * arcOffset * flip;

      // Pull end point slightly back toward control point so arrowhead sits outside exit square
      const endDx = toPt.x - cx;
      const endDy = toPt.y - cy;
      const endLen = Math.max(1, Math.hypot(endDx, endDy));
      const pullback = Math.min(44, dist * 0.22);
      const ex = toPt.x - (endDx / endLen) * pullback;
      const ey = toPt.y - (endDy / endLen) * pullback;

      return {
        fromPt,
        pathD: `M ${fromPt.x} ${fromPt.y} Q ${cx} ${cy} ${ex} ${ey}`,
      };
    },
    [layout.nodes]
  );

  const warpArrows = useMemo(() => {
    return warpTunnels
      .map((tunnel) => {
        const arc = buildArcGeometry(tunnel.fromIndex, tunnel.toIndex);
        if (!arc) return null;
        return {
          tunnel,
          fromPt: arc.fromPt,
          pathD: arc.pathD,
          safeId: tunnel.id.replace(/[^a-zA-Z0-9_-]/g, ''),
        };
      })
      .filter((a): a is NonNullable<typeof a> => a !== null);
  }, [warpTunnels, buildArcGeometry]);

  const previewWarpArrow = useMemo(() => {
    if (
      !warpSelection ||
      warpSelection.step !== 'confirm' ||
      warpSelection.entranceIndex === undefined ||
      warpSelection.exitIndex === undefined
    ) {
      return null;
    }
    const creator = players.find((p) => p.id === warpSelection.playerId);
    const colorHex = creator ? getColorById(creator.colorId).hex : '#9333EA';
    const arc = buildArcGeometry(warpSelection.entranceIndex, warpSelection.exitIndex);
    if (!arc) return null;
    return { colorHex, ...arc };
  }, [warpSelection, players, buildArcGeometry]);

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      data-map-viewport="true"
      className={`relative w-full h-full overflow-hidden touch-none cursor-grab active:cursor-grabbing select-none ${
        isJapanTour ? 'bg-[#60B4E8]' : 'bg-[#F7F0DD]'
      }`}
      style={{
        backgroundImage: isJapanTour
          ? 'radial-gradient(circle at 52% 42%, #8AD2F7 0%, #58B0E6 56%, #2F86C4 100%)'
          : 'radial-gradient(circle at 50% 45%, #FFFDF5 0%, #F7F0DD 68%, #EDE2C6 100%)',
      }}
    >
      {/* Shake wrapper for dramatic bounce/back/swap/high-roll moments */}
      <div
        className={`relative w-full h-full ${isShaking ? 'animate-board-shake' : ''}`}
      >
        {/* Background SVG rendered at STRICT VIEWPORT SIZE with camera-synced viewBox
            so mobile GPUs (Android Chrome / iOS Safari) never clip or drop tiles at any zoom level! */}
        {(() => {
          const safeScale = Math.max(0.05, activeCam.scale);
          const vbX = -activeCam.tx / safeScale;
          const vbY = -activeCam.ty / safeScale;
          const vbW = Math.max(1, viewportSize.w / safeScale);
          const vbH = Math.max(1, viewportSize.h / safeScale);
          return (
            <svg
              width={viewportSize.w}
              height={viewportSize.h}
              viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
              preserveAspectRatio="none"
              className="absolute inset-0 pointer-events-none"
              style={{ zIndex: 1 }}
              aria-hidden="true"
            >
              {isJapanTour && japanLayout ? (
                <>
                  <defs>
                    <linearGradient id="jp-land-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#D9F0B8" />
                      <stop offset="55%" stopColor="#B8E08E" />
                      <stop offset="100%" stopColor="#94CC6E" />
                    </linearGradient>
                    <pattern id="jp-wave-pat" width="180" height="90" patternUnits="userSpaceOnUse">
                      <path
                        d="M 0 45 Q 22.5 30, 45 45 T 90 45 T 135 45 T 180 45"
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="3.5"
                        strokeOpacity="0.16"
                        strokeLinecap="round"
                      />
                    </pattern>
                  </defs>

                  {/* Seamless full-viewport wave ripples (no rectangular box edge!) */}
                  <rect x={vbX} y={vbY} width={vbW} height={vbH} fill="url(#jp-wave-pat)" />

                  {/* Decorative sea labels */}
                  {JAPAN_SEA_LABELS.map((lbl) => (
                <text
                  key={lbl.text}
                  x={lbl.x}
                  y={lbl.y}
                  fill="#FFFFFF"
                  fillOpacity="0.48"
                  fontSize={lbl.size}
                  fontWeight="900"
                  letterSpacing="16"
                >
                  {lbl.text}
                </text>
              ))}

              {/* Friendly Compass Rose */}
              <g transform={`translate(${JAPAN_COMPASS_POS.x}, ${JAPAN_COMPASS_POS.y}) scale(1.6)`} opacity="0.72">
                <circle cx="0" cy="0" r="64" fill="#FFFFFF" fillOpacity="0.22" stroke="#FFFFFF" strokeWidth="3" />
                <polygon points="0,-52 12,-8 0,0 -12,-8" fill="#EF4444" />
                <polygon points="0,52 12,8 0,0 -12,8" fill="#FFFFFF" />
                <polygon points="-52,0 -8,-12 0,0 -8,12" fill="#FFFFFF" />
                <polygon points="52,0 8,-12 0,0 8,12" fill="#FFFFFF" />
                <text x="0" y="-74" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="900">N</text>
              </g>

              {/* Okinawa Inset Frame */}
              <g>
                <rect
                  x={OKINAWA_INSET_RECT.x}
                  y={OKINAWA_INSET_RECT.y}
                  width={OKINAWA_INSET_RECT.width}
                  height={OKINAWA_INSET_RECT.height}
                  rx="42"
                  fill="#3BA0DD"
                  fillOpacity="0.5"
                  stroke="#FFFFFF"
                  strokeWidth="8"
                  strokeDasharray="22 16"
                />
                <text
                  x={OKINAWA_INSET_RECT.x + 36}
                  y={OKINAWA_INSET_RECT.y + 68}
                  fill="#FFFFFF"
                  fontSize="40"
                  fontWeight="900"
                >
                  🌺 おきなわ
                </text>
                <text
                  x={OKINAWA_INSET_RECT.x + 42}
                  y={OKINAWA_INSET_RECT.y + 112}
                  fill="#E0F2FE"
                  fontSize="24"
                  fontWeight="800"
                >
                  （なんせいしょとう）
                </text>
              </g>

              {/* Stepping-stone islands between Kagoshima and Okinawa (SW direction) */}
              {RYUKYU_STEPPING_STONES.map((st, idx) => (
                <g key={`ryukyu-${idx}`} transform={`translate(${st.cx}, ${st.cy}) rotate(${st.rot})`}>
                  <ellipse cx="4" cy="6" rx={st.rx} ry={st.ry} fill="#14588A" fillOpacity="0.26" />
                  <ellipse
                    cx="0"
                    cy="0"
                    rx={st.rx}
                    ry={st.ry}
                    fill="url(#jp-land-grad)"
                    stroke="#5A8F3D"
                    strokeWidth="5"
                  />
                </g>
              ))}

              {/* Island silhouettes with soft ocean drop shadow */}
              {JAPAN_ISLAND_SILHOUETTES.map((island) => (
                <g key={island.id}>
                  <path
                    d={island.d}
                    transform="translate(12, 18)"
                    fill="#14588A"
                    fillOpacity="0.28"
                  />
                  <path
                    d={island.d}
                    fill="url(#jp-land-grad)"
                    stroke="#5A8F3D"
                    strokeWidth="9"
                    strokeLinejoin="round"
                  />
                  <path
                    d={island.d}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                    strokeOpacity="0.45"
                    strokeLinejoin="round"
                  />
                </g>
              ))}

              {/* Route segments: solid land road + dashed sea/ferry routes */}
              {japanLayout.segments.map((seg, sIdx) => (
                <g key={`jp-seg-${sIdx}`}>
                  {seg.isFerry ? (
                    <>
                      <path
                        d={seg.d}
                        fill="none"
                        stroke="#0369A1"
                        strokeWidth="16"
                        strokeDasharray="24 18"
                        strokeLinecap="round"
                        opacity="0.4"
                      />
                      <path
                        d={seg.d}
                        fill="none"
                        stroke="#FFFFFF"
                        strokeWidth="10"
                        strokeDasharray="24 18"
                        strokeLinecap="round"
                        opacity="0.95"
                      />
                    </>
                  ) : (
                    <>
                      <path
                        d={seg.d}
                        fill="none"
                        stroke="#5C442E"
                        strokeWidth="22"
                        strokeLinecap="round"
                        opacity="0.25"
                        transform="translate(0, 5)"
                      />
                      <path
                        d={seg.d}
                        fill="none"
                        stroke="#8B6846"
                        strokeWidth="18"
                        strokeLinecap="round"
                      />
                      <path
                        d={seg.d}
                        fill="none"
                        stroke="#FEF3C7"
                        strokeWidth="4.5"
                        strokeDasharray="12 14"
                        strokeLinecap="round"
                        opacity="0.88"
                      />
                    </>
                  )}
                </g>
              ))}

              {/* Start=Goal Red Ripple Beacon (behind prefecture name labels so text stays crisp!) */}
              {(() => {
                const goalPt = layout.nodes[japanGoalIndex];
                if (!goalPt) return null;
                return (
                  <g transform={`translate(${goalPt.x}, ${goalPt.y})`}>
                    <circle r="118" fill="#EF4444" fillOpacity="0.18" />
                    <circle r="86" fill="#EF4444" fillOpacity="0.26" />
                    <circle
                      r="78"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="10"
                      opacity="0.88"
                    />
                    <circle
                      r="78"
                      fill="none"
                      stroke="#DC2626"
                      strokeWidth="6"
                    />
                    <circle
                      r="82"
                      fill="none"
                      stroke="#EF4444"
                      strokeWidth="10"
                      className="animate-sg-ring"
                    />
                    <circle
                      r="82"
                      fill="none"
                      stroke="#FCA5A5"
                      strokeWidth="6"
                      className="animate-sg-ring"
                      style={{ animationDelay: '0.9s' }}
                    />
                  </g>
                );
              })()}

              {/* Prefecture name labels moved to foreground SVG overlay (zIndex 18) so never hidden behind squares */}
            </>
          ) : (
            <>
              {/* Scenery trees / flowers / bushes safely outside path */}
              {layout.scenery.map((s) => (
                <g key={s.id}>{renderScenery(s)}</g>
              ))}

              {/* Road shadow underside */}
              <path
                d={layout.roadPathD}
                fill="none"
                stroke="#5C442E"
                strokeWidth="44"
                strokeLinecap="round"
                strokeLinejoin="round"
                transform="translate(0, 6)"
                opacity="0.28"
              />

              {/* Main winding brown dirt path (matching attached storybook map!) */}
              <path
                d={layout.roadPathD}
                fill="none"
                stroke="#7B5E44"
                strokeWidth="42"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Subtle cream dashed center line showing travel flow */}
              <path
                d={layout.centerLineD}
                fill="none"
                stroke="#E9DEC6"
                strokeWidth="4"
                strokeDasharray="10 14"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.72"
              />
            </>
          )}
            </svg>
          );
        })()}

      {/* Transformed Map World (HTML squares & tokens only; no huge GPU backing layer) */}
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          width: layout.width,
          height: layout.height,
          transform: `translate(${activeCam.tx}px, ${activeCam.ty}px) scale(${activeCam.scale})`,
          zIndex: 10,
        }}
      >

        {/* Squares placed dynamically along the winding path */}
        {board.map((sq, idx) => {
          const pt = layout.nodes[idx];
          if (!pt) return null;
          const vis = SQUARE_VISUAL_MAP[sq.type];
          const occupants = playersBySquare.get(sq.index) ?? [];
          const isCurrentSquare = currentPlayerPos === sq.index;
          const isHighlightedSquare =
            highlightedPlayerId !== null &&
            occupants.some((p) => p.id === highlightedPlayerId);
          const isStart = isJapanTour ? sq.index === japanStartIndex : sq.type === 'start';
          const isGoal = isJapanTour ? sq.index === japanGoalIndex : sq.type === 'goal';
          const isPrefecture = sq.type === 'prefecture';
          const isPrefCleared =
            isPrefecture &&
            sq.prefectureCode !== undefined &&
            activeClearedSet.has(sq.prefectureCode);
          const isGoalEligibleForActive =
            !isJapanTour || activeClearedSet.size >= japanRequiredPrefectures;
          const isNormal = sq.type === 'normal';
          const isMasterDiceSq = sq.type === 'master_dice';
          const isBombBlastSquare =
            bombExplosionAnim !== null &&
            (isJapanTour
              ? circularDistance(sq.index, bombExplosionAnim.centerIndex, board.length) <= 3
              : Math.abs(sq.index - bombExplosionAnim.centerIndex) <= 3);
          const isBombCenterSquare =
            bombExplosionAnim !== null && sq.index === bombExplosionAnim.centerIndex;
          const warpEntrance = warpEntranceMap.get(sq.index) ?? null;
          const roadblock = roadblockMap.get(sq.index) ?? null;
          const puddle = puddleMap.get(sq.index) ?? null;
          const rocketLaunchers = rocketLaunchMap.get(sq.index) ?? [];
          const isWarpCandidate = warpCandidateSet ? warpCandidateSet.has(sq.index) : false;
          const isChosenEntrance = warpSelection?.entranceIndex === sq.index;
          const isChosenExit = warpSelection?.exitIndex === sq.index;
          const isRbCandidate = roadblockCandidateSet ? roadblockCandidateSet.has(sq.index) : false;
          const isChosenRb = roadblockSelection?.squareIndex === sq.index;
          const isPdCandidate = puddleCandidateSet ? puddleCandidateSet.has(sq.index) : false;
          const isChosenPd = puddleSelection?.squareIndex === sq.index;
          const isWarpDimmed =
            warpCandidateSet !== null &&
            !isWarpCandidate &&
            !isChosenEntrance &&
            !isChosenExit;
          const isRbDimmed =
            roadblockCandidateSet !== null &&
            !isRbCandidate &&
            !isChosenRb;
          const isPdDimmed =
            puddleCandidateSet !== null &&
            !isPdCandidate &&
            !isChosenPd;
          const isDimmed = isWarpDimmed || isRbDimmed || isPdDimmed;
          const isEntranceStep = warpSelection?.step === 'entrance';
          const isExitStep = warpSelection?.step === 'exit';

          const nodeW = isJapanTour
            ? isPrefecture
              ? isGoal || isStart
                ? 66
                : 54
              : isNormal
              ? 30
              : 42
            : isGoal
            ? 132
            : isStart
            ? 124
            : isNormal
            ? 78
            : 96;
          const nodeH = isJapanTour
            ? isPrefecture
              ? isGoal || isStart
                ? 66
                : 54
              : isNormal
              ? 30
              : 42
            : isGoal
            ? 104
            : isStart
            ? 94
            : isNormal
            ? 78
            : 88;
          const tokenCount = occupants.length;
          const tokenSize =
            tokenCount >= 6
              ? 28
              : tokenCount >= 4
              ? 32
              : tokenCount >= 2
              ? 36
              : 44;

          return (
            <div
              key={sq.index}
              style={{
                left: pt.x,
                top: pt.y,
                width: nodeW,
                height: nodeH,
                transform: 'translate(-50%, -50%)',
                zIndex:
                  isChosenEntrance || isChosenExit || isChosenRb || isChosenPd
                    ? 42
                    : isWarpCandidate || isRbCandidate || isPdCandidate
                    ? 38
                    : isHighlightedSquare
                    ? 40
                    : isCurrentSquare
                    ? 30
                    : 15,
              }}
              className={`absolute flex items-center justify-center transition-opacity ${
                isDimmed ? 'opacity-30 grayscale-[35%]' : 'opacity-100'
              }`}
            >
              {/* Floating label for chosen Entrance / Exit / Roadblock / Puddle during placement */}
              {isChosenEntrance && (
                <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-50 px-2.5 py-1 rounded-full bg-fuchsia-600 text-white text-xs font-extrabold border-2 border-white shadow-md whitespace-nowrap">
                  いりぐち
                </span>
              )}
              {isChosenExit && (
                <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-50 px-2.5 py-1 rounded-full bg-sky-600 text-white text-xs font-extrabold border-2 border-white shadow-md whitespace-nowrap">
                  でぐち
                </span>
              )}
              {isChosenRb && (
                <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-50 px-2.5 py-1 rounded-full bg-orange-600 text-white text-xs font-extrabold border-2 border-white shadow-md whitespace-nowrap">
                  🚧 ここ！
                </span>
              )}
              {isChosenPd && (
                <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-50 px-2.5 py-1 rounded-full bg-sky-600 text-white text-xs font-extrabold border-2 border-white shadow-md whitespace-nowrap">
                  💦 ここ！
                </span>
              )}

              {/* Pulsing Goal Beacon (intensifies when any player is within 4 squares!) */}
              {isGoal && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-1/2 top-1/2 rounded-full border-4 ${
                    isJapanTour
                      ? nearGoalTension
                        ? 'w-[96px] h-[96px] border-red-600 animate-goal-beacon-hot'
                        : 'w-[86px] h-[86px] border-red-500 animate-goal-beacon'
                      : nearGoalTension
                      ? 'w-[172px] h-[142px] border-rose-500 animate-goal-beacon-hot'
                      : 'w-[156px] h-[126px] border-amber-400 animate-goal-beacon'
                  }`}
                />
              )}

              {/* Landing color ripple when active player steps onto a square */}
              {isCurrentSquare && currentPlayerPos !== undefined && (
                <span
                  key={`ripple-${currentPlayerId}-${currentPlayerPos}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 w-[108px] h-[108px] rounded-full border-[5px] animate-land-ripple"
                  style={{ borderColor: currentPlayerColor }}
                />
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (warpSelection) {
                    if (isWarpCandidate) {
                      onSelectWarpSquare?.(sq.index);
                    }
                    return;
                  }
                  if (roadblockSelection) {
                    if (isRbCandidate) {
                      onSelectRoadblockSquare?.(sq.index);
                    }
                    return;
                  }
                  if (puddleSelection) {
                    if (isPdCandidate) {
                      onSelectPuddleSquare?.(sq.index);
                    }
                    return;
                  }
                  onSelectSquare?.(sq);
                }}
                className={`relative w-full h-full flex flex-col items-center justify-center transition-transform cursor-pointer focus-visible:outline-none ${
                  isNormal || (isJapanTour && isPrefecture)
                    ? 'rounded-full'
                    : isGoal
                    ? 'rounded-[40%]'
                    : 'rounded-2xl'
                } ${isMasterDiceSq && !isBombBlastSquare ? 'square-master-dice' : ''} ${
                  isBombCenterSquare
                    ? 'animate-bomb-danger scale-115'
                    : isBombBlastSquare
                    ? 'animate-bomb-danger scale-105'
                    : isChosenEntrance
                    ? 'ring-[5px] ring-fuchsia-600 scale-110'
                    : isChosenExit
                    ? 'ring-[5px] ring-sky-600 scale-110'
                    : isChosenRb
                    ? 'ring-[5px] ring-orange-600 scale-110'
                    : isChosenPd
                    ? 'ring-[5px] ring-sky-600 scale-110'
                    : isWarpCandidate && isEntranceStep
                    ? 'animate-warp-entrance scale-105 hover:scale-115'
                    : isWarpCandidate && isExitStep
                    ? 'animate-warp-exit scale-105 hover:scale-115'
                    : isRbCandidate
                    ? 'animate-roadblock-candidate scale-105 hover:scale-115'
                    : isPdCandidate
                    ? 'animate-puddle-candidate scale-105 hover:scale-115'
                    : isHighlightedSquare
                    ? 'ring-4 ring-sky-400 scale-110'
                    : isCurrentSquare
                    ? 'ring-4 ring-amber-400 scale-105'
                    : 'hover:scale-105'
                }`}
                style={{
                  backgroundColor: isBombCenterSquare
                    ? '#FEE2E2'
                    : isBombBlastSquare
                    ? '#FFEDD5'
                    : isWarpCandidate && isEntranceStep
                    ? '#FDF4FF'
                    : isWarpCandidate && isExitStep
                    ? '#F0F9FF'
                    : isRbCandidate || isChosenRb
                    ? '#FFFBEB'
                    : isPdCandidate || isChosenPd
                    ? '#E0F2FE'
                    : isJapanTour && isPrefecture
                    ? isGoal
                      ? isGoalEligibleForActive
                        ? '#FEE2E2'
                        : '#FEF3C7'
                      : isStart
                      ? '#E0F2FE'
                      : isPrefCleared
                      ? '#DCFCE7'
                      : '#FFFDF5'
                    : isNormal
                    ? '#FFFFFF'
                    : isMasterDiceSq
                    ? undefined
                    : vis.bg,
                  border: `${
                    isBombBlastSquare || isWarpCandidate || isChosenEntrance || isChosenExit || isRbCandidate || isChosenRb || isPdCandidate || isChosenPd
                      ? 5
                      : roadblock || puddle
                      ? 4.5
                      : isJapanTour && isNormal
                      ? 2.5
                      : isGoal || isStart || isMasterDiceSq || isPrefecture
                      ? 4
                      : 3.5
                  }px solid ${
                    isBombCenterSquare
                      ? '#DC2626'
                      : isBombBlastSquare
                      ? '#F97316'
                      : isChosenEntrance || (isWarpCandidate && isEntranceStep)
                      ? '#C026D3'
                      : isChosenExit || (isWarpCandidate && isExitStep)
                      ? '#0284C7'
                      : isChosenRb || isRbCandidate
                      ? '#EA580C'
                      : isChosenPd || isPdCandidate
                      ? '#0284C7'
                      : puddle
                      ? '#0284C7'
                      : roadblock
                      ? '#EA580C'
                      : warpEntrance
                      ? warpEntrance.colorHex
                      : isJapanTour && isPrefecture
                      ? isGoal
                        ? '#DC2626'
                        : isStart
                        ? '#0284C7'
                        : isPrefCleared
                        ? '#16A34A'
                        : '#D97706'
                      : isNormal
                      ? sq.isFerry
                        ? '#0284C7'
                        : '#7B5E44'
                      : isGoal
                      ? '#B91C1C'
                      : vis.border
                  }`,
                  boxShadow:
                    isBombBlastSquare || isWarpCandidate || isChosenEntrance || isChosenExit || isRbCandidate || isChosenRb || isPdCandidate || isChosenPd
                      ? undefined
                      : isJapanTour && isNormal
                      ? '0 2px 0 rgba(0,0,0,0.22)'
                      : `0 5px 0 ${
                          puddle
                            ? '#0369A1'
                            : roadblock
                            ? '#9A3412'
                            : isJapanTour && isPrefecture
                            ? isGoal
                              ? '#991B1B'
                              : isStart
                              ? '#0369A1'
                              : isPrefCleared
                              ? '#15803D'
                              : '#92400E'
                            : isNormal
                            ? '#604832'
                            : vis.lip
                        }`,
                }}
              >
                {/* Bomb blast zone badge on squares within ±3 */}
                {isBombBlastSquare && (
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 z-30 px-1.5 py-0.5 rounded-full text-[11px] font-black leading-none border-2 border-white shadow-md whitespace-nowrap ${
                      isBombCenterSquare
                        ? 'bg-red-600 text-yellow-200'
                        : 'bg-orange-500 text-white'
                    }`}
                  >
                    {isBombCenterSquare ? '💥ドカン!' : '🔥ばくふう'}
                  </span>
                )}

                {/* Placed Puddle glossy SVG splash & badge */}
                {(puddle || isChosenPd) && (
                  <>
                    <svg
                      viewBox="0 0 80 42"
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-1/2 w-[92%] h-auto opacity-80 animate-puddle-ripple"
                      style={{ zIndex: 5 }}
                    >
                      <path
                        d="M14,26 C8,19 16,9 29,12 C34,4 50,5 55,13 C68,11 75,21 67,29 C63,36 47,38 38,34 C25,40 11,35 14,26 Z"
                        fill="#38BDF8"
                        stroke="#0284C7"
                        strokeWidth="2.5"
                      />
                      <ellipse cx="30" cy="18" rx="9" ry="3.5" fill="#E0F2FE" opacity="0.85" />
                      <circle cx="52" cy="24" r="3" fill="#BAE6FD" opacity="0.9" />
                    </svg>
                    <span
                      className="absolute -bottom-3 left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 rounded-full bg-sky-100 border-2 border-sky-600 text-sky-900 shadow-sm text-[10px] font-black leading-none whitespace-nowrap"
                      title="水たまり（とまると 2かい おやすみ）"
                    >
                      💦2回
                    </span>
                  </>
                )}

                {/* Placed Roadblock hazard bar & icon */}
                {(roadblock || isChosenRb) && (
                  <>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-1 bottom-0.5 h-2 rounded-full roadblock-hazard-stripe border border-black/35 opacity-95"
                    />
                    <span
                      className={`absolute left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 rounded-full bg-amber-100 border-2 border-orange-600 shadow-sm text-sm leading-none whitespace-nowrap ${
                        puddle || isChosenPd ? '-top-5' : '-bottom-3'
                      }`}
                      title="行き止まり（1どだけ ストップ）"
                    >
                      🚧
                    </span>
                  </>
                )}

                {/* Rocket Launchpad Marker */}
                {rocketLaunchers.length > 0 && (
                  <span
                    className="absolute -bottom-2 -left-2 z-20 px-1 h-6 rounded-full flex items-center justify-center text-[11px] font-extrabold bg-sky-100 border-2 border-sky-600 text-sky-900 shadow-sm leading-none"
                    title="ロケットはっしゃ マス"
                  >
                    🚀
                  </span>
                )}

                {/* Warp Entrance Badge */}
                {warpEntrance && (
                  <span
                    className="absolute -bottom-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-xs bg-white border-2 shadow-sm leading-none"
                    style={{ borderColor: warpEntrance.colorHex }}
                    title={`ワープ いりぐち → ${warpEntrance.toIndex}マス`}
                  >
                    🌀
                  </span>
                )}
                {/* Node number badge (hidden on small Japan Tour nodes to stay clean) */}
                {!isStart && !isGoal && !isJapanTour && (
                  <span
                    className="absolute -top-2.5 -left-1.5 font-num text-[12px] font-extrabold px-1.5 py-0.5 rounded-full bg-white border-2 leading-none shadow-sm"
                    style={{
                      borderColor: isNormal ? '#7B5E44' : vis.border,
                      color: isNormal ? '#4E3B2A' : vis.text,
                    }}
                  >
                    {sq.index}
                  </span>
                )}

                {/* Cleared check badge on Japan Tour prefecture */}
                {isJapanTour && isPrefecture && isPrefCleared && (
                  <span
                    className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-emerald-600 text-white text-[11px] font-black border-2 border-white shadow-sm flex items-center justify-center leading-none z-20"
                    title="クリア済み！"
                  >
                    ✓
                  </span>
                )}

                {/* Start / Goal ribbon badges replaced by counter-scaled landmark pins on Japan Tour */}

                {/* Event delta badge */}
                {sq.delta !== undefined && sq.delta !== 0 && (
                  <span
                    className={`absolute -top-2.5 -right-2 font-num font-extrabold px-1.5 py-0.5 rounded-full bg-white border-2 leading-none shadow-sm ${
                      isJapanTour ? 'text-[9px]' : 'text-[12px]'
                    }`}
                    style={{
                      borderColor: sq.delta > 0 ? '#15803D' : '#C2410C',
                      color: sq.delta > 0 ? '#15803D' : '#C2410C',
                    }}
                  >
                    {sq.delta > 0 ? `+${sq.delta}` : sq.delta}
                  </span>
                )}

                {/* Content inside node */}
                {isJapanTour && isPrefecture ? (
                  <span className="sr-only">{sq.title}</span>
                ) : isStart ? (
                  <>
                    <span className="text-2xl leading-none" aria-hidden="true">
                      🚩
                    </span>
                    <span className="mt-1 text-base font-extrabold text-[#6F4E1E] leading-none">
                      スタート
                    </span>
                  </>
                ) : isGoal ? (
                  <>
                    <span className="text-3xl leading-none" aria-hidden="true">
                      🏁
                    </span>
                    <span className="mt-0.5 text-lg font-extrabold text-[#991B1B] leading-none">
                      ゴール
                    </span>
                    <span className="mt-0.5 text-[10px] font-extrabold text-[#7F1D1D]">
                      ピッタリ！
                    </span>
                  </>
                ) : isNormal ? (
                  <span className={`${isJapanTour ? 'text-[11px]' : 'text-lg'} opacity-70 leading-none`} aria-hidden="true">
                    {sq.emoji === '・' ? '' : sq.emoji}
                  </span>
                ) : (
                  <>
                    <span className={`${isJapanTour ? 'text-lg' : 'text-2xl'} leading-none`} aria-hidden="true">
                      {sq.emoji}
                    </span>
                    {!isJapanTour && (
                      <span
                        className="mt-0.5 text-[11px] font-extrabold leading-tight whitespace-nowrap"
                        style={{ color: vis.text }}
                      >
                        {vis.shortLabel}
                      </span>
                    )}
                  </>
                )}
              </button>

              {/* Player Tokens clustered cleanly over/around this square */}
              {tokenCount > 0 && (
                <div
                  className={`pointer-events-none absolute left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-1 ${
                    isStart || isGoal ? 'bottom-[-18px] w-[176px]' : 'bottom-[-14px] w-[150px]'
                  }`}
                  style={{ zIndex: 50 }}
                >
                  {occupants.map((p) => {
                    const c = getColorById(p.colorId);
                    const char = getCharacterById(p.characterId);
                    const isTurn = p.id === currentPlayerId;
                    const isHl = p.id === highlightedPlayerId;

                    const isFlyingNow =
                      rocketAnim !== null && rocketAnim.playerId === p.id;
                    const revTurns = p.reverseDiceTurns ?? 0;
                    const bombMinTurns =
                      p.activeBombs && p.activeBombs.length > 0
                        ? Math.min(...p.activeBombs.map((b) => b.turnsLeft))
                        : null;
                    const isStarActive = starActivePlayerId === p.id;
                    const isKnocked = knockedPlayerIds.includes(p.id);

                    return (
                      <button
                        key={p.id}
                        type="button"
                        data-map-control="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectPlayer?.(p.id);
                        }}
                        title={`${p.name}（${c.name}・${char.name}）`}
                        aria-label={`${p.name} ${c.name}`}
                        className={`pointer-events-auto relative rounded-full flex items-center justify-center bg-white border-[3px] shadow-md transition-all shrink-0 ${
                          isFlyingNow
                            ? 'opacity-0 scale-50 pointer-events-none'
                            : p.activeRocket
                            ? 'opacity-65 z-10'
                            : isStarActive
                            ? 'animate-star-invincible z-40'
                            : isKnocked
                            ? 'animate-star-knockback ring-4 ring-rose-500 z-40'
                            : isTurn
                            ? 'animate-token-active ring-2 ring-amber-400 z-30'
                            : isHl
                            ? 'scale-115 ring-2 ring-sky-500 z-30'
                            : 'animate-token-hop z-10'
                        }`}
                        style={{
                          width: tokenSize,
                          height: tokenSize,
                          borderColor: isStarActive ? '#FFFFFF' : c.hex,
                          backgroundColor: c.softBg,
                        }}
                      >
                        {/* Star Invincible Spinning Rainbow Aura */}
                        {isStarActive && (
                          <>
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute left-1/2 top-1/2 rounded-full opacity-90 animate-star-rainbow-aura -z-10"
                              style={{
                                width: tokenSize + 26,
                                height: tokenSize + 26,
                                filter: 'blur(3px)',
                              }}
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute left-1/2 top-1/2 rounded-full border-[4px] border-yellow-300 animate-star-trail -z-10"
                              style={{
                                width: tokenSize + 18,
                                height: tokenSize + 18,
                              }}
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 text-sm leading-none animate-fx-twinkle drop-shadow"
                            >
                              🌟
                            </span>
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -bottom-2 -right-2.5 text-xs leading-none animate-fx-emoji-pop"
                            >
                              ✨
                            </span>
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute -bottom-2 -left-2.5 text-xs leading-none animate-fx-twinkle"
                            >
                              💫
                            </span>
                          </>
                        )}
                        <CharacterAvatar
                          characterId={p.characterId}
                          size={Math.max(18, tokenSize - 10)}
                        />
                        {p.items.includes('charm') && !isStarActive && (
                          <span
                            className="absolute -top-1.5 -left-1.5 w-4 h-4 rounded-full flex items-center justify-center text-[9px] leading-none bg-emerald-100 border border-emerald-600 shadow-sm"
                            aria-label="おまもりあり"
                          >
                            🧿
                          </span>
                        )}
                        {p.masterDicePending && !isStarActive && (
                          <span
                            className="absolute -top-3 left-1/2 -translate-x-1/2 px-1 rounded-full flex items-center justify-center text-[9px] font-black leading-none bg-cyan-600 text-yellow-200 border border-white shadow-sm whitespace-nowrap"
                            aria-label="マスターサイコロ5ばい"
                          >
                            💎5x
                          </span>
                        )}
                        {bombMinTurns !== null && (
                          <span
                            className={`absolute -top-2.5 -right-2.5 px-1 rounded-full flex items-center justify-center text-[9px] font-black leading-none border border-white shadow-sm whitespace-nowrap animate-bomb-pulse ${
                              bombMinTurns <= 1
                                ? 'bg-red-600 text-yellow-200'
                                : 'bg-zinc-900 text-orange-300'
                            }`}
                            aria-label={`バクダンあと${bombMinTurns}ターン`}
                          >
                            💣{bombMinTurns}
                          </span>
                        )}
                        {p.activeRocket && bombMinTurns === null && (
                          <span
                            className="absolute -top-2.5 -right-2.5 px-1 rounded-full flex items-center justify-center text-[9px] font-black leading-none bg-sky-600 text-white border border-white shadow-sm whitespace-nowrap"
                            aria-label={`ロケットあと${p.activeRocket.turnsLeft}ターン`}
                          >
                            🚀{p.activeRocket.turnsLeft}
                          </span>
                        )}
                        {revTurns > 0 && (
                          <span
                            className="absolute -bottom-2 -left-2 px-1 rounded-full flex items-center justify-center text-[9px] font-black leading-none bg-indigo-600 text-white border border-white shadow-sm whitespace-nowrap"
                            aria-label={`逆サイコロあと${revTurns}ターン`}
                          >
                            ⏪{revTurns}
                          </span>
                        )}
                        {p.skipTurns > 0 && (
                          <span
                            className="absolute -bottom-2 -right-2 px-1 rounded-full flex items-center justify-center text-[9px] font-black leading-none bg-purple-600 text-white border border-white shadow-sm whitespace-nowrap"
                            aria-label={`おやすみあと${p.skipTurns}ターン`}
                          >
                            💤{p.skipTurns}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Rocket Straight-Up Launch / Straight-Down Landing Animation Overlay */}
        {rocketAnim && layout.nodes[rocketAnim.squareIndex] && (() => {
          const rPt = layout.nodes[rocketAnim.squareIndex];
          const rPlayer = players.find((pl) => pl.id === rocketAnim.playerId) ?? null;
          const rColor = rPlayer ? getColorById(rPlayer.colorId).hex : '#0284C7';
          const isLaunch = rocketAnim.mode === 'launch';
          const smokePuffs = [
            { x: '-58px', y: '-8px', size: 42, delay: isLaunch ? '0.06s' : '0.80s' },
            { x: '58px', y: '-10px', size: 44, delay: isLaunch ? '0.08s' : '0.80s' },
            { x: '-32px', y: '18px', size: 36, delay: isLaunch ? '0.14s' : '0.84s' },
            { x: '34px', y: '18px', size: 38, delay: isLaunch ? '0.16s' : '0.84s' },
            { x: '0px', y: '24px', size: 48, delay: isLaunch ? '0.04s' : '0.78s' },
            { x: '-82px', y: '6px', size: 30, delay: isLaunch ? '0.18s' : '0.86s' },
            { x: '82px', y: '6px', size: 30, delay: isLaunch ? '0.2s' : '0.86s' },
          ];

          return (
            <div
              key={`rocket-anim-${rocketAnim.id}`}
              className="pointer-events-none absolute"
              style={{
                left: rPt.x,
                top: rPt.y,
                width: 0,
                height: 0,
                zIndex: 65,
              }}
              aria-hidden="true"
            >
              {/* Expanding ground ring */}
              <span
                className="absolute left-0 top-0 w-[132px] h-[132px] rounded-full border-[6px] animate-land-ripple"
                style={{
                  borderColor: rColor,
                  animationDelay: isLaunch ? '0.08s' : '0.80s',
                }}
              />

              {/* Billowing smoke puffs at launch / landing pad */}
              {smokePuffs.map((s, sIdx) => (
                <span
                  key={sIdx}
                  className={`absolute left-0 top-0 rounded-full bg-white/95 border border-stone-200 shadow-sm ${
                    isLaunch ? 'animate-rocket-smoke' : 'animate-rocket-smoke-land'
                  }`}
                  style={
                    {
                      width: s.size,
                      height: s.size,
                      animationDelay: s.delay,
                      '--smoke-x': s.x,
                      '--smoke-y': s.y,
                    } as React.CSSProperties
                  }
                />
              ))}

              {/* Stylized Rocket with Player Avatar in Porthole */}
              <div
                className={`absolute left-0 top-0 flex flex-col items-center ${
                  isLaunch ? 'animate-rocket-launch' : 'animate-rocket-land'
                }`}
              >
                <div className="relative w-[96px] h-[142px] flex items-center justify-center drop-shadow-[0_10px_18px_rgba(15,23,42,0.34)]">
                  <svg
                    viewBox="0 0 100 150"
                    className="w-full h-full overflow-visible"
                    aria-hidden="true"
                  >
                    {/* Left & right fins */}
                    <path d="M 24 88 L 6 116 L 28 112 Z" fill={rColor} stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
                    <path d="M 76 88 L 94 116 L 72 112 Z" fill={rColor} stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
                    {/* Nozzle */}
                    <path d="M 36 114 L 64 114 L 70 128 L 30 128 Z" fill="#475569" stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
                    {/* Flame */}
                    <g className="animate-rocket-flame">
                      <path
                        d="M 34 128 Q 50 184 66 128 Z"
                        fill="#F97316"
                        stroke="#EA580C"
                        strokeWidth="2"
                      />
                      <path
                        d="M 41 128 Q 50 166 59 128 Z"
                        fill="#FDE047"
                      />
                    </g>
                    {/* Rocket body */}
                    <path
                      d="M 50 8 C 28 28 22 62 24 114 L 76 114 C 78 62 72 28 50 8 Z"
                      fill="#FFFFFF"
                      stroke="#1E293B"
                      strokeWidth="4"
                      strokeLinejoin="round"
                    />
                    {/* Nose cone */}
                    <path
                      d="M 50 8 C 39 18 32 30 29 42 L 71 42 C 68 30 61 18 50 8 Z"
                      fill={rColor}
                      stroke="#1E293B"
                      strokeWidth="3.5"
                      strokeLinejoin="round"
                    />
                    {/* Bottom stripe */}
                    <path d="M 24 102 L 76 102 L 76 114 L 24 114 Z" fill={rColor} opacity="0.9" />
                    {/* Porthole rim */}
                    <circle cx="50" cy="70" r="21" fill="#E0F2FE" stroke="#1E293B" strokeWidth="4" />
                  </svg>

                  {/* Character inside porthole */}
                  {rPlayer && (
                    <div
                      className="absolute left-1/2 -translate-x-1/2 w-[34px] h-[34px] rounded-full overflow-hidden flex items-center justify-center bg-sky-50"
                      style={{ top: '49px' }}
                    >
                      <CharacterAvatar characterId={rPlayer.characterId} size={30} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Dynamic 3-Square Bomb Explosion Overlay */}
        {bombExplosionAnim && layout.nodes[bombExplosionAnim.centerIndex] && (() => {
          const centerPt = layout.nodes[bombExplosionAnim.centerIndex];
          const blastPts: typeof layout.nodes = [];
          if (isJapanTour) {
            for (let offset = -3; offset <= 3; offset++) {
              const idx = ((bombExplosionAnim.centerIndex + offset) % board.length + board.length) % board.length;
              blastPts.push(layout.nodes[idx]);
            }
          } else {
            const blastStart = Math.max(0, bombExplosionAnim.centerIndex - 3);
            const blastEnd = Math.min(board.length - 1, bombExplosionAnim.centerIndex + 3);
            blastPts.push(...layout.nodes.slice(blastStart, blastEnd + 1));
          }
          const blastPathPoints = blastPts
            .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
            .join(' ');
          const smokeClouds = [
            { x: '-160px', y: '-55px', size: 86, color: '#F97316', delay: '0.06s' },
            { x: '165px', y: '-48px', size: 88, color: '#EF4444', delay: '0.08s' },
            { x: '-115px', y: '92px', size: 78, color: '#FB923C', delay: '0.12s' },
            { x: '125px', y: '86px', size: 82, color: '#F97316', delay: '0.10s' },
            { x: '-220px', y: '22px', size: 68, color: '#F59E0B', delay: '0.14s' },
            { x: '220px', y: '28px', size: 70, color: '#F59E0B', delay: '0.15s' },
            { x: '0px', y: '-125px', size: 92, color: '#EF4444', delay: '0.05s' },
            { x: '0px', y: '120px', size: 78, color: '#DC2626', delay: '0.09s' },
            { x: '-65px', y: '-18px', size: 96, color: '#FDE047', delay: '0.02s' },
            { x: '68px', y: '12px', size: 92, color: '#FDE047', delay: '0.03s' },
          ];
          const sparks = Array.from({ length: 14 }, (_, idx) => {
            const angle = (idx / 14) * Math.PI * 2;
            const dist = 190 + (idx % 3) * 65;
            return {
              x: `${Math.round(Math.cos(angle) * dist)}px`,
              y: `${Math.round(Math.sin(angle) * dist)}px`,
              delay: `${(idx % 4) * 0.04}s`,
              emoji: idx % 3 === 0 ? '🔥' : idx % 3 === 1 ? '💥' : '⚡',
            };
          });

          return (
            <div key={`bomb-exp-${bombExplosionAnim.id}`} className="pointer-events-none" aria-hidden="true">
              {/* Glowing fiery blast wave along the board path covering ±3 squares */}
              <svg
                width={layout.width}
                height={layout.height}
                viewBox={`0 0 ${layout.width} ${layout.height}`}
                className="absolute inset-0 pointer-events-none animate-bomb-blast-line"
                style={{ zIndex: 44 }}
              >
                <path
                  d={blastPathPoints}
                  fill="none"
                  stroke="#DC2626"
                  strokeWidth="92"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.32"
                />
                <path
                  d={blastPathPoints}
                  fill="none"
                  stroke="#FB923C"
                  strokeWidth="56"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.58"
                />
                <path
                  d={blastPathPoints}
                  fill="none"
                  stroke="#FEF08A"
                  strokeWidth="22"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.9"
                />
              </svg>

              {/* Center massive multi-layered explosion */}
              <div
                className="pointer-events-none absolute"
                style={{
                  left: centerPt.x,
                  top: centerPt.y,
                  width: 0,
                  height: 0,
                  zIndex: 70,
                }}
              >
                {/* Wide expanding shockwave rings representing ~3 squares blast radius */}
                <span
                  className="absolute left-0 top-0 w-[440px] h-[440px] rounded-full border-red-500 animate-bomb-shockwave"
                  style={{ borderStyle: 'solid' }}
                />
                <span
                  className="absolute left-0 top-0 w-[340px] h-[340px] rounded-full border-yellow-300 animate-bomb-shockwave"
                  style={{ borderStyle: 'solid', animationDelay: '0.12s' }}
                />

                {/* Fiery radial comic starburst SVG */}
                <svg
                  viewBox="-160 -160 320 320"
                  className="absolute left-0 top-0 w-[340px] h-[340px] animate-bomb-fireburst drop-shadow-[0_0_28px_rgba(239,68,68,0.85)]"
                >
                  <polygon
                    points="0,-152 24,-64 98,-122 58,-38 148,-46 72,6 142,76 52,58 76,144 6,78 -44,148 -38,60 -132,96 -74,24 -150,-22 -64,-34 -116,-112 -32,-68"
                    fill="#EF4444"
                    stroke="#7F1D1D"
                    strokeWidth="6"
                    strokeLinejoin="round"
                  />
                  <polygon
                    points="0,-118 20,-48 76,-92 44,-28 114,-34 54,4 108,58 40,42 56,110 4,60 -34,112 -28,44 -102,72 -56,18 -114,-18 -48,-26 -88,-84 -24,-52"
                    fill="#FB923C"
                  />
                  <polygon
                    points="0,-78 14,-32 52,-60 28,-18 74,-22 36,2 72,38 26,28 36,72 2,40 -22,74 -18,30 -66,48 -36,12 -74,-12 -32,-18 -58,-56 -16,-34"
                    fill="#FEF08A"
                  />
                </svg>

                {/* Thick orange/red/yellow smoke clouds bursting outward */}
                {smokeClouds.map((s, sIdx) => (
                  <span
                    key={sIdx}
                    className="absolute left-0 top-0 rounded-full animate-bomb-smoke"
                    style={
                      {
                        width: s.size,
                        height: s.size,
                        backgroundColor: s.color,
                        opacity: 0.9,
                        animationDelay: s.delay,
                        '--blast-x': s.x,
                        '--blast-y': s.y,
                      } as React.CSSProperties
                    }
                  />
                ))}

                {/* Flying sparks and debris emojis */}
                {sparks.map((sp, spIdx) => (
                  <span
                    key={spIdx}
                    className="absolute left-0 top-0 text-2xl sm:text-3xl leading-none animate-bomb-spark"
                    style={
                      {
                        animationDelay: sp.delay,
                        '--spark-x': sp.x,
                        '--spark-y': sp.y,
                      } as React.CSSProperties
                    }
                  >
                    {sp.emoji}
                  </span>
                ))}
              </div>

              {/* Per-player knockback result popups right over their pre-blast squares */}
              {bombExplosionAnim.affected.map((item) => {
                const pt = layout.nodes[item.fromPos];
                if (!pt) return null;
                return (
                  <div
                    key={`bp-${bombExplosionAnim.id}-${item.playerId}`}
                    className="pointer-events-none absolute animate-bomb-popup px-2.5 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap text-xs sm:text-sm font-black"
                    style={{
                      left: pt.x,
                      top: pt.y - 34,
                      zIndex: 75,
                      backgroundColor: item.blockedByCharm ? '#16A34A' : '#DC2626',
                      color: item.blockedByCharm ? '#DCFCE7' : '#FEF08A',
                    }}
                  >
                    {item.blockedByCharm
                      ? item.charmBroke
                        ? `🧿 ${item.name} ガード！（こわれた！）`
                        : `🧿 ${item.name} ガード！`
                      : `💥 ${item.name} −${item.backSteps}マス！`}
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* Course-Following Flying Ball Animation Overlay */}
        {ballAnim && ballPathData && (() => {
          const variant =
            BALL_VARIANTS.find((b) => b.id === ballAnim.ballKind) ?? BALL_VARIANTS[0];
          const initPt = ballPathData.pts[0];
          return (
            <div key={`ball-anim-${ballAnim.id}`} className="pointer-events-none" aria-hidden="true">
              {/* Comet trail sweeping along the exact winding course from shooter to goal */}
              <svg
                width={layout.width}
                height={layout.height}
                viewBox={`0 0 ${layout.width} ${layout.height}`}
                className="absolute inset-0 pointer-events-none"
                style={{ zIndex: 46 }}
              >
                <path
                  ref={ballTrailGlowRef}
                  d={ballPathData.d}
                  pathLength={1000}
                  strokeDasharray="1000"
                  strokeDashoffset="1000"
                  fill="none"
                  stroke={variant.trailHex}
                  strokeWidth="26"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.45"
                />
                <path
                  ref={ballTrailPathRef}
                  d={ballPathData.d}
                  pathLength={1000}
                  strokeDasharray="1000"
                  strokeDashoffset="1000"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.92"
                />
              </svg>

              {/* Ground shadow tracking below bouncing ball */}
              <div
                ref={ballShadowRef}
                className="absolute top-0 left-0 w-12 h-4 rounded-full bg-black/30 blur-[2px] pointer-events-none"
                style={{
                  zIndex: 66,
                  transform: `translate3d(${initPt.x}px, ${initPt.y + 24}px, 0) translate(-50%, -50%)`,
                }}
              />

              {/* Spinning inline-SVG sports ball */}
              <div
                ref={ballElRef}
                className="absolute top-0 left-0 w-16 h-16 pointer-events-none will-change-transform"
                style={{
                  zIndex: 72,
                  transform: `translate3d(${initPt.x}px, ${initPt.y}px, 0) translate(-50%, -50%)`,
                }}
              >
                {renderSportsBallSvg(ballAnim.ballKind)}
              </div>

              {/* Goal impact burst */}
              <div
                ref={ballBurstElRef}
                className="absolute top-0 left-0 w-24 h-24 rounded-full border-[6px] border-amber-300 bg-yellow-100/40 flex items-center justify-center text-4xl pointer-events-none transition-all duration-300"
                style={{
                  zIndex: 71,
                  opacity: 0,
                  transform: `translate3d(${initPt.x}px, ${initPt.y}px, 0) translate(-50%, -50%) scale(0.4)`,
                }}
              >
                💥
              </div>

              {/* Per-player hit popups triggered right when the ball strikes them */}
              {ballAnim.targets
                .filter((t) => ballAnim.hitPlayerIds.includes(t.playerId))
                .map((item) => {
                  const pt = layout.nodes[item.fromPos];
                  if (!pt) return null;
                  return (
                    <div
                      key={`ball-hit-${ballAnim.id}-${item.playerId}`}
                      className="pointer-events-none absolute animate-bomb-popup px-2.5 py-1 rounded-full border-2 border-white shadow-lg whitespace-nowrap text-xs sm:text-sm font-black"
                      style={{
                        left: pt.x,
                        top: pt.y - 34,
                        zIndex: 76,
                        backgroundColor: item.blockedByCharm ? '#16A34A' : variant.colorHex,
                        color: item.blockedByCharm ? '#DCFCE7' : '#FEF08A',
                      }}
                    >
                      {item.blockedByCharm
                        ? item.charmBroke
                          ? `🧿 ${item.name} ガード！（こわれた！）`
                          : `🧿 ${item.name} ガード！`
                        : `${variant.emoji} ${item.name} −7マス！`}
                    </div>
                  );
                })}
            </div>
          );
        })()}

        {/* Parabolic Dashed Warp Tunnel Arrows Overlay (drawn above squares, below tokens via z-index) */}
        {(warpArrows.length > 0 || previewWarpArrow !== null) && (
          <svg
            width={layout.width}
            height={layout.height}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            className="absolute inset-0 pointer-events-none"
            style={{ zIndex: 28 }}
            aria-hidden="true"
          >
            <defs>
              {warpArrows.map(({ safeId, tunnel }) => (
                <marker
                  key={`m-${safeId}`}
                  id={`warp-arrow-${safeId}`}
                  viewBox="0 0 12 12"
                  refX="9"
                  refY="6"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto"
                >
                  <path
                    d="M 1 1.5 L 10.5 6 L 1 10.5 z"
                    fill={tunnel.colorHex}
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </marker>
              ))}
              {previewWarpArrow && (
                <marker
                  id="warp-arrow-preview"
                  viewBox="0 0 12 12"
                  refX="9"
                  refY="6"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto"
                >
                  <path
                    d="M 1 1.5 L 10.5 6 L 1 10.5 z"
                    fill={previewWarpArrow.colorHex}
                    stroke="#FFFFFF"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                </marker>
              )}
            </defs>
            {warpArrows.map(({ safeId, tunnel, fromPt, pathD }) => (
              <g key={`wg-${safeId}`}>
                {/* White halo underneath for high contrast across roads and squares */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="10"
                  strokeLinecap="round"
                  opacity="0.88"
                />
                {/* Colored parabolic dashed arrow */}
                <path
                  d={pathD}
                  fill="none"
                  stroke={tunnel.colorHex}
                  strokeWidth="5.5"
                  strokeDasharray="12 9"
                  strokeLinecap="round"
                  markerEnd={`url(#warp-arrow-${safeId})`}
                />
                {/* Entrance origin dot */}
                <circle
                  cx={fromPt.x}
                  cy={fromPt.y}
                  r="8"
                  fill={tunnel.colorHex}
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
              </g>
            ))}
            {previewWarpArrow && (
              <g className="animate-pulse">
                <path
                  d={previewWarpArrow.pathD}
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="12"
                  strokeLinecap="round"
                  opacity="0.95"
                />
                <path
                  d={previewWarpArrow.pathD}
                  fill="none"
                  stroke={previewWarpArrow.colorHex}
                  strokeWidth="7"
                  strokeDasharray="14 9"
                  strokeLinecap="round"
                  markerEnd="url(#warp-arrow-preview)"
                />
                <circle
                  cx={previewWarpArrow.fromPt.x}
                  cy={previewWarpArrow.fromPt.y}
                  r="9"
                  fill={previewWarpArrow.colorHex}
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
              </g>
            )}
          </svg>
        )}

      </div>

        {/* Foreground Prefecture Name Labels Overlay (viewport-sized SVG, always above squares & beacons!) */}
        {isJapanTour && japanLayout && (() => {
          const safeScale = Math.max(0.05, activeCam.scale);
          const vbX = -activeCam.tx / safeScale;
          const vbY = -activeCam.ty / safeScale;
          const vbW = Math.max(1, viewportSize.w / safeScale);
          const vbH = Math.max(1, viewportSize.h / safeScale);
          return (
            <svg
              width={viewportSize.w}
              height={viewportSize.h}
              viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
              preserveAspectRatio="none"
              className="absolute inset-0 pointer-events-none"
              style={{ zIndex: 18 }}
              aria-hidden="true"
            >
              {board.map((sq, idx) => {
                if (sq.type !== 'prefecture') return null;
                const pt = layout.nodes[idx];
                if (!pt) return null;
                const code = sq.prefectureCode ?? 0;
                const isCleared = activeClearedSet.has(code);
                const isGoalSq = idx === japanGoalIndex;
                const prefMeta = JAPAN_PREFECTURE_MAP[code];
                const shortKana = prefMeta
                  ? prefMeta.code === 1
                    ? prefMeta.kana
                    : prefMeta.kana.replace(/(けん|ふ|と)$/, '')
                  : '';
                return (
                  <g key={`pref-lbl-${sq.index}`}>
                    {shortKana && (
                      <text
                        x={pt.x}
                        y={pt.y - 19}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="12"
                        fontWeight="800"
                        fill={isGoalSq ? '#991B1B' : isCleared ? '#047857' : '#475569'}
                        stroke="#FFFFFF"
                        strokeWidth="5"
                        paintOrder="stroke"
                        strokeLinejoin="round"
                      >
                        {shortKana}
                      </text>
                    )}
                    <text
                      x={pt.x}
                      y={pt.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="21"
                      fontWeight="900"
                      fill={isGoalSq ? '#991B1B' : isCleared ? '#065F46' : '#1E293B'}
                      stroke="#FFFFFF"
                      strokeWidth="7"
                      paintOrder="stroke"
                      strokeLinejoin="round"
                    >
                      {sq.title}
                    </text>
                  </g>
                );
              })}
            </svg>
          );
        })()}

        {/* Crisp native 1x Screen-Space Start & Goal Landmark Pins (linear course zoomed-out only; hidden on Japan Tour per user request) */}
        {(() => {
          if (isJapanTour || activeCam.scale >= 0.68) return null;

          const startNodeIdx = 0;
          const goalNodeIdx = Math.max(0, board.length - 1);
          const startPt = layout.nodes[startNodeIdx];
          const goalPt = layout.nodes[goalNodeIdx];
          const startSq = board[startNodeIdx];
          const goalSq = board[goalNodeIdx];
          const activeGoalEligible = true;
          const remainPref = 0;

          const anchorOffsetY = 52 * activeCam.scale;
          const startX = startPt ? activeCam.tx + startPt.x * activeCam.scale : 0;
          const startY = startPt ? activeCam.ty + startPt.y * activeCam.scale - anchorOffsetY : 0;
          const goalX = goalPt ? activeCam.tx + goalPt.x * activeCam.scale : 0;
          const goalY = goalPt ? activeCam.ty + goalPt.y * activeCam.scale - anchorOffsetY : 0;

          return (
            <div className="pointer-events-none absolute inset-0" style={{ zIndex: 25 }}>
              {startPt && startSq && (
                <button
                  type="button"
                  data-map-control="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectSquare?.(startSq);
                  }}
                  style={{
                    left: startX,
                    top: startY,
                    transform: 'translate(-50%, -100%)',
                  }}
                  className="pointer-events-auto absolute flex flex-col items-center cursor-pointer active:scale-95 transition-transform"
                  aria-label="スタート地点"
                >
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-b from-[#0EA5E9] to-[#0284C7] text-white border-2 border-white shadow-[0_4px_12px_rgba(2,132,199,0.55)] whitespace-nowrap">
                    <span className="text-sm leading-none" aria-hidden="true">
                      🚩
                    </span>
                    <span className="text-xs font-black tracking-wide leading-none">
                      スタート
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="w-0 h-0 -mt-[1px] border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[9px] border-t-white"
                  />
                  <span
                    aria-hidden="true"
                    className="w-0 h-0 -mt-[11px] border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[7px] border-t-[#0284C7]"
                  />
                </button>
              )}

              {goalPt && goalSq && (
                <button
                  type="button"
                  data-map-control="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectSquare?.(goalSq);
                  }}
                  style={{
                    left: goalX,
                    top: goalY,
                    transform: 'translate(-50%, -100%)',
                  }}
                  className="pointer-events-auto absolute flex flex-col items-center cursor-pointer active:scale-95 transition-transform"
                  aria-label="ゴール地点"
                >
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-b from-[#F43F5E] to-[#DC2626] text-white border-2 border-[#FDE047] shadow-[0_4px_14px_rgba(220,38,38,0.6)] whitespace-nowrap">
                    <span className="text-sm leading-none" aria-hidden="true">
                      🏁
                    </span>
                    <span className="text-xs font-black tracking-wide leading-none">
                      {activeGoalEligible ? 'ゴール！' : 'ゴール'}
                    </span>
                    {isJapanTour && !activeGoalEligible && (
                      <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-white/95 text-[#B91C1C] text-[10px] font-black leading-none">
                        あと{remainPref}
                      </span>
                    )}
                  </span>
                  <span
                    aria-hidden="true"
                    className="w-0 h-0 -mt-[1px] border-l-[7px] border-l-transparent border-r-[7px] border-r-transparent border-t-[9px] border-t-[#FDE047]"
                  />
                  <span
                    aria-hidden="true"
                    className="w-0 h-0 -mt-[11px] border-l-[5px] border-l-transparent border-r-[5px] border-r-transparent border-t-[7px] border-t-[#DC2626]"
                  />
                </button>
              )}
            </div>
          );
        })()}
      </div>

      {/* Top-Right Standalone Settings Button */}
      <div
        className="absolute z-30"
        style={{
          top: 'max(0.65rem, env(safe-area-inset-top))',
          right: 'max(0.75rem, env(safe-area-inset-right))',
        }}
      >
        <button
          type="button"
          data-map-control="true"
          onClick={onOpenSettings}
          aria-label="せってい"
          title="せってい"
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/95 hover:bg-white border-2 border-[#7B5E44] shadow-[0_3px_10px_rgba(60,42,24,0.18)] flex items-center justify-center text-[#3E2F21] active:scale-95 transition-transform"
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      {/* Japan Tour Jump-to-Goal Button (replaces region quick-zoom bar at bottom-left) */}
      {isJapanTour && (() => {
        const goalSq = board[japanGoalIndex];
        const goalRemaining = Math.max(0, japanRequiredPrefectures - activeClearedSet.size);
        return (
          <div
            className="absolute z-30"
            style={{
              left: 'max(0.75rem, env(safe-area-inset-left))',
              bottom:
                viewportSize.w < 640
                  ? 'calc(max(0.75rem, env(safe-area-inset-bottom)) + 86px)'
                  : 'max(0.75rem, env(safe-area-inset-bottom))',
            }}
          >
            <button
              type="button"
              data-map-control="true"
              onClick={handleJumpToGoal}
              title={goalSq ? `ゴール地点（${goalSq.title}）へ移動` : 'ゴール地点へ移動'}
              aria-label="ゴールにジャンプ"
              className="inline-flex items-center gap-1 sm:gap-1.5 px-3 sm:px-4 py-2.5 sm:py-3 rounded-full bg-gradient-to-b from-[#F43F5E] to-[#DC2626] hover:from-[#FB7185] hover:to-[#E11D48] text-white border-2 border-[#FDE047] shadow-[0_3px_12px_rgba(220,38,38,0.42)] text-[11px] sm:text-sm font-extrabold whitespace-nowrap transition-all active:scale-95"
            >
              <span className="text-sm sm:text-base leading-none" aria-hidden="true">
                🏁
              </span>
              <span>ゴールにジャンプ</span>
              {goalRemaining > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-white/95 text-[#B91C1C] text-[10px] font-black leading-none">
                  あと{goalRemaining}
                </span>
              )}
            </button>
          </div>
        );
      })()}

      {/* Unified Smart Camera Toggle Button: "コース全体を見る" <-> "マスに戻る" */}
      <div
        className="absolute z-30"
        style={{
          right: 'max(0.75rem, env(safe-area-inset-right))',
          bottom:
            viewportSize.w < 640
              ? 'calc(max(0.75rem, env(safe-area-inset-bottom)) + 86px)'
              : 'max(0.75rem, env(safe-area-inset-bottom))',
        }}
      >
        <button
          type="button"
          data-map-control="true"
          onClick={handleToggleViewMode}
          className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 sm:py-3 rounded-full text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all active:scale-95 ${
            isIntroOverview || viewMode === 'overview' || viewMode === 'free'
              ? 'toy-btn-primary'
              : 'bg-white/95 hover:bg-white border-2 border-[#7B5E44] text-[#3E2F21] shadow-[0_3px_10px_rgba(60,42,24,0.18)]'
          }`}
        >
          {isIntroOverview || viewMode === 'overview' || viewMode === 'free' ? (
            <>
              <Crosshair className="w-4 h-4 shrink-0" />
              <span>マスに戻る</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4 shrink-0" />
              <span>コース全体を見る</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
