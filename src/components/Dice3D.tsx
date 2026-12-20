import React from 'react';

interface Dice3DProps {
  value: number;
  rolling?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  size?: number;
  rotation?: { x: number; y: number; z?: number };
  transitionDurationMs?: number;
}

const PIP_LAYOUTS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [27, 27],
    [73, 73],
  ],
  3: [
    [27, 27],
    [50, 50],
    [73, 73],
  ],
  4: [
    [27, 27],
    [73, 27],
    [27, 73],
    [73, 73],
  ],
  5: [
    [27, 27],
    [73, 27],
    [50, 50],
    [27, 73],
    [73, 73],
  ],
  6: [
    [27, 23],
    [73, 23],
    [27, 50],
    [73, 50],
    [27, 77],
    [73, 77],
  ],
};

// Rotation that brings each face (1-6) straight toward the viewer
export const FACE_ROTATIONS: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: -90 },
  3: { x: -90, y: 0 },
  4: { x: 90, y: 0 },
  5: { x: 0, y: 90 },
  6: { x: 0, y: 180 },
};

// オーソドックスなサイコロ配色：1のみ赤丸、2〜6は黒丸
function renderFacePips(faceVal: number) {
  const pips = PIP_LAYOUTS[faceVal];
  const isOne = faceVal === 1;
  const pipColor = isOne ? '#E53935' : '#111827';
  const radius = isOne ? 16 : 9.8;

  return (
    <svg viewBox="0 0 100 100" className="dice-face-inner p-[11%]">
      {pips.map(([cx, cy], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy + 1.5} r={radius + 0.5} fill="rgba(0,0,0,0.16)" />
          <circle cx={cx} cy={cy} r={radius} fill={pipColor} />
          <circle
            cx={cx - (isOne ? 4.2 : 2.3)}
            cy={cy - (isOne ? 4.2 : 2.3)}
            r={isOne ? 3.2 : 1.7}
            fill="rgba(255,255,255,0.28)"
          />
        </g>
      ))}
    </svg>
  );
}

/**
 * オーソドックスな白地＋黒枠＋1赤丸・他黒丸の純CSS 3Dサイコロキューブ
 */
export const Dice3DCube: React.FC<{
  value: number;
  size: number;
  rotation?: { x: number; y: number; z?: number };
  transitionDurationMs?: number;
}> = ({ value, size, rotation, transitionDurationMs = 420 }) => {
  const safeVal = Math.min(6, Math.max(1, value));
  const half = size / 2;
  const baseRot = FACE_ROTATIONS[safeVal];
  const rx = rotation ? rotation.x : baseRot.x - 14;
  const ry = rotation ? rotation.y : baseRot.y + 18;
  const rz = rotation?.z ?? 0;

  return (
    <div
      className="dice-scene"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <div
        className="dice-cube"
        style={{
          width: size,
          height: size,
          transform: `rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg)`,
          transition: `transform ${transitionDurationMs}ms cubic-bezier(0.18, 0.89, 0.32, 1.15)`,
        }}
      >
        <div
          className="dice-face"
          style={{ transform: `rotateY(0deg) translateZ(${half}px)` }}
        >
          {renderFacePips(1)}
        </div>
        <div
          className="dice-face"
          style={{ transform: `rotateY(90deg) translateZ(${half}px)` }}
        >
          {renderFacePips(2)}
        </div>
        <div
          className="dice-face"
          style={{ transform: `rotateX(90deg) translateZ(${half}px)` }}
        >
          {renderFacePips(3)}
        </div>
        <div
          className="dice-face"
          style={{ transform: `rotateX(-90deg) translateZ(${half}px)` }}
        >
          {renderFacePips(4)}
        </div>
        <div
          className="dice-face"
          style={{ transform: `rotateY(-90deg) translateZ(${half}px)` }}
        >
          {renderFacePips(5)}
        </div>
        <div
          className="dice-face"
          style={{ transform: `rotateY(180deg) translateZ(${half}px)` }}
        >
          {renderFacePips(6)}
        </div>
      </div>
    </div>
  );
};

export const Dice3D: React.FC<Dice3DProps> = ({
  value,
  rolling = false,
  onClick,
  disabled = false,
  size = 76,
}) => {
  const safeVal = Math.min(6, Math.max(1, value));
  const rot = FACE_ROTATIONS[safeVal];

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`サイコロ ${safeVal}`}
      className={`relative p-3 rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300 transition-transform ${
        disabled
          ? 'cursor-default'
          : 'hover:scale-105 active:translate-y-0.5'
      }`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-1 w-16 h-4 rounded-full bg-black/22 blur-[4px]"
      />
      <div className={rolling ? 'opacity-30 scale-90 transition-all' : 'transition-all'}>
        <Dice3DCube
          value={safeVal}
          size={size}
          rotation={{ x: rot.x - 16, y: rot.y + 20, z: 0 }}
          transitionDurationMs={360}
        />
      </div>
    </button>
  );
};
