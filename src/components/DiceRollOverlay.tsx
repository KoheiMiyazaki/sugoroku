import React, { useEffect, useState } from 'react';
import { getCharacterById, getColorById } from '../data/gameData';
import type { PlayerState } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';
import { Dice3DCube, FACE_ROTATIONS } from './Dice3D';

interface DiceRollOverlayProps {
  visible: boolean;
  targetValue: number;
  rollId: number;
  player: PlayerState;
  landed: boolean;
}

/**
 * 盤面の上でオーソドックスな3Dサイコロ（1=赤丸、他=黒丸、黒枠）が転がりバウンドする演出
 */
export const DiceRollOverlay: React.FC<DiceRollOverlayProps> = ({
  visible,
  targetValue,
  rollId,
  player,
  landed,
}) => {
  const color = getColorById(player.colorId);
  const char = getCharacterById(player.characterId);
  const [rotation, setRotation] = useState<{ x: number; y: number; z: number }>({
    x: 240,
    y: 360,
    z: 90,
  });

  useEffect(() => {
    if (!visible) return;
    const target = FACE_ROTATIONS[Math.min(6, Math.max(1, targetValue))];
    setRotation({
      x: target.x - 900,
      y: target.y - 1080,
      z: -180,
    });

    const raf = requestAnimationFrame(() => {
      const raf2 = requestAnimationFrame(() => {
        setRotation({
          x: target.x,
          y: target.y,
          z: 0,
        });
      });
      return () => cancelAnimationFrame(raf2);
    });
    return () => cancelAnimationFrame(raf);
  }, [visible, targetValue, rollId]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center bg-[#1F2419]/22 backdrop-blur-[1.5px]"
      aria-live="polite"
    >
      <div
        key={rollId}
        className="relative flex flex-col items-center justify-center gap-5 px-9 py-8 rounded-[2.25rem] bg-[#FDF8EB]/95 border-[3px] shadow-[0_18px_42px_rgba(35,30,20,0.28)] min-w-[290px] sm:min-w-[360px]"
        style={{ borderColor: '#7B5E44' }}
      >
        {/* Player header */}
        <div className="flex items-center gap-2.5">
          <div
            className="w-10 h-10 rounded-full bg-white border-[2.5px] flex items-center justify-center shadow-sm"
            style={{ borderColor: color.hex }}
          >
            <CharacterAvatar characterId={char.id} size={30} />
          </div>
          <span className="text-base sm:text-lg font-extrabold text-[#3E2F21]">
            {color.symbol} {player.name}
          </span>
        </div>

        {/* 3D Rolling Arena */}
        <div className="relative w-52 h-40 sm:w-64 sm:h-44 flex items-center justify-center">
          <div
            className="absolute inset-x-3 bottom-2 h-16 rounded-full bg-[#E9DEC6] border border-[#C6B18F] opacity-85"
            aria-hidden="true"
          />

          <span
            aria-hidden="true"
            className="absolute bottom-4 w-24 h-12 rounded-full border-4 border-[#111827]/45 animate-dice-impact"
          />

          <span
            aria-hidden="true"
            className="absolute bottom-5 w-24 h-7 rounded-full bg-black/40 blur-[6px] animate-dice-shadow"
          />

          <div className="relative z-10 mb-4 animate-dice-throw-arc">
            <Dice3DCube
              value={targetValue}
              size={92}
              rotation={rotation}
              transitionDurationMs={1020}
            />
          </div>
        </div>

        {/* Result readout */}
        <div className="h-9 flex items-center justify-center">
          {landed ? (
            <p className="text-xl sm:text-2xl font-extrabold text-[#2A2218] animate-modal-pop">
              <span
                className="font-num text-3xl mr-1"
                style={{ color: targetValue === 1 ? '#E53935' : '#111827' }}
              >
                {targetValue}
              </span>
              <span>が でた！</span>
            </p>
          ) : (
            <p className="text-base font-extrabold text-[#6F533B]">
              コロコロ 転がってるよ…
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
