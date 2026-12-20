import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Maximize2, Settings } from 'lucide-react';
import {
  SQUARE_VISUAL_MAP,
  getCharacterById,
  getColorById,
} from '../data/gameData';
import type { BoardSquare, PlayerState } from '../types/game';
import {
  generateWindingLayout,
  type CourseOrientation,
  type SceneryProp,
} from '../utils/courseLayout';
import { CharacterAvatar } from './CharacterAvatar';

interface GameBoardProps {
  board: BoardSquare[];
  players: PlayerState[];
  currentPlayerId: string;
  highlightedPlayerId: string | null;
  isIntroOverview: boolean;
  onSkipIntroOverview: () => void;
  focusTrigger: number;
  shakeId?: number;
  onOpenSettings: () => void;
  onClearHighlight?: () => void;
  onSelectSquare?: (square: BoardSquare) => void;
  onSelectPlayer?: (playerId: string) => void;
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

export const GameBoard: React.FC<GameBoardProps> = ({
  board,
  players,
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
}) => {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ w: 800, h: 520 });
  const [camera, setCamera] = useState<CameraState>({ tx: 0, ty: 0, scale: 0.6 });
  const [animateCamera, setAnimateCamera] = useState(true);
  const [viewMode, setViewMode] = useState<'focus' | 'overview' | 'free'>('focus');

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
  const layout = useMemo(
    () => generateWindingLayout(board.length, orientation),
    [board.length, orientation]
  );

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
    return Math.max(0.2, Math.min(sx, sy));
  }, [
    viewportSize.w,
    viewportSize.h,
    overviewPadding,
    layout.width,
    layout.height,
  ]);

  const minScale = useMemo(() => fitScale * 0.85, [fitScale]);
  const maxScale = 2.25;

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
      const desiredZoom = isCompactHeight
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
  const goalIndex = Math.max(0, board.length - 1);
  const nearGoalTension = players.some(
    (p) => p.finishedRank === null && p.position >= goalIndex - 4 && p.position < goalIndex
  );

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      className="relative w-full h-full overflow-hidden bg-[#F7F0DD] touch-none cursor-grab active:cursor-grabbing select-none"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 45%, #FFFDF5 0%, #F7F0DD 68%, #EDE2C6 100%)',
      }}
    >
      {/* Shake wrapper for dramatic bounce/back/swap/high-roll moments */}
      <div
        key={shakeId}
        className={`relative w-full h-full ${shakeId > 0 ? 'animate-board-shake' : ''}`}
      >
      {/* Transformed Map World */}
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          width: layout.width,
          height: layout.height,
          transform: `translate3d(${camera.tx}px, ${camera.ty}px, 0) scale(${camera.scale})`,
          transition: animateCamera
            ? 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)'
            : 'none',
          willChange: 'transform',
        }}
      >
        {/* Seamless Winding Ribbon Road & Scenery SVG */}
        <svg
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
        >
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
        </svg>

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
          const isStart = sq.type === 'start';
          const isGoal = sq.type === 'goal';
          const isNormal = sq.type === 'normal';

          const nodeW = isGoal ? 132 : isStart ? 124 : isNormal ? 78 : 96;
          const nodeH = isGoal ? 104 : isStart ? 94 : isNormal ? 78 : 88;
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
                zIndex: isHighlightedSquare ? 40 : isCurrentSquare ? 30 : 15,
              }}
              className="absolute flex items-center justify-center"
            >
              {/* Pulsing Goal Beacon (intensifies when any player is within 4 squares!) */}
              {isGoal && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-1/2 top-1/2 rounded-full border-4 ${
                    nearGoalTension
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
                  onSelectSquare?.(sq);
                }}
                className={`relative w-full h-full flex flex-col items-center justify-center transition-transform cursor-pointer focus-visible:outline-none ${
                  isNormal ? 'rounded-full' : isGoal ? 'rounded-[40%]' : 'rounded-2xl'
                } ${
                  isHighlightedSquare
                    ? 'ring-4 ring-sky-400 scale-110'
                    : isCurrentSquare
                    ? 'ring-4 ring-amber-400 scale-105'
                    : 'hover:scale-105'
                }`}
                style={{
                  backgroundColor: isNormal ? '#FFFFFF' : vis.bg,
                  border: `${isGoal || isStart ? 4 : 3.5}px solid ${
                    isNormal ? '#7B5E44' : isGoal ? '#B91C1C' : vis.border
                  }`,
                  boxShadow: `0 5px 0 ${isNormal ? '#604832' : vis.lip}`,
                }}
              >
                {/* Node number badge */}
                {!isStart && !isGoal && (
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

                {/* Event delta badge */}
                {sq.delta !== undefined && sq.delta !== 0 && (
                  <span
                    className="absolute -top-2.5 -right-2 font-num text-[12px] font-extrabold px-1.5 py-0.5 rounded-full bg-white border-2 leading-none shadow-sm"
                    style={{
                      borderColor: sq.delta > 0 ? '#15803D' : '#C2410C',
                      color: sq.delta > 0 ? '#15803D' : '#C2410C',
                    }}
                  >
                    {sq.delta > 0 ? `+${sq.delta}` : sq.delta}
                  </span>
                )}

                {/* Content inside node */}
                {isStart ? (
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
                  <span className="text-lg opacity-55 leading-none" aria-hidden="true">
                    {sq.emoji === '・' ? '' : sq.emoji}
                  </span>
                ) : (
                  <>
                    <span className="text-2xl leading-none" aria-hidden="true">
                      {sq.emoji}
                    </span>
                    <span
                      className="mt-0.5 text-[11px] font-extrabold leading-tight whitespace-nowrap"
                      style={{ color: vis.text }}
                    >
                      {vis.shortLabel}
                    </span>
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
                        className={`pointer-events-auto relative rounded-full flex items-center justify-center bg-white border-[3px] shadow-md transition-transform shrink-0 ${
                          isTurn
                            ? 'animate-token-active ring-2 ring-amber-400 z-30'
                            : isHl
                            ? 'scale-115 ring-2 ring-sky-500 z-30'
                            : 'animate-token-hop z-10'
                        }`}
                        style={{
                          width: tokenSize,
                          height: tokenSize,
                          borderColor: c.hex,
                          backgroundColor: c.softBg,
                        }}
                      >
                        <CharacterAvatar
                          characterId={p.characterId}
                          size={Math.max(18, tokenSize - 10)}
                        />
                        <span
                          className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-black leading-none border border-white"
                          style={{ backgroundColor: c.hex, color: c.textOnHex }}
                          aria-hidden="true"
                        >
                          {c.symbol}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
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
