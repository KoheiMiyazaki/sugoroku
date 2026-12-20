import React from 'react';
import { getCharacterById } from '../data/gameData';

interface CharacterAvatarProps {
  characterId: string;
  size?: number;
  className?: string;
}

/**
 * オンメモリ インラインSVGキャラクターアイコン（26種）
 * 将来本物の画像に差し替える場合は、gameData.ts の imagePath を設定すれば自動で <img> に切り替わります。
 */
export const CharacterAvatar: React.FC<CharacterAvatarProps> = ({
  characterId,
  size = 48,
  className = '',
}) => {
  const char = getCharacterById(characterId);

  if (char.imagePath) {
    return (
      <img
        src={char.imagePath}
        alt={char.name}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className={`object-contain select-none ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={`select-none shrink-0 ${className}`}
      role="img"
      aria-label={char.name}
    >
      {renderCharacterArtwork(char.id)}
    </svg>
  );
};

function renderEyesAndSmile(eyeY = 33, mouthY = 40, eyeColor = '#2A231E') {
  return (
    <>
      <circle cx="24" cy={eyeY} r="3.2" fill={eyeColor} />
      <circle cx="40" cy={eyeY} r="3.2" fill={eyeColor} />
      <circle cx="25.1" cy={eyeY - 1.1} r="1.1" fill="#FFFFFF" />
      <circle cx="41.1" cy={eyeY - 1.1} r="1.1" fill="#FFFFFF" />
      <circle cx="18.5" cy={eyeY + 4.5} r="3.2" fill="#FDA4AF" opacity="0.65" />
      <circle cx="45.5" cy={eyeY + 4.5} r="3.2" fill="#FDA4AF" opacity="0.65" />
      <path
        d={`M28.5 ${mouthY} Q32 ${mouthY + 4.2} 35.5 ${mouthY}`}
        fill="none"
        stroke="#4B3621"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
    </>
  );
}

function renderCharacterArtwork(id: string) {
  switch (id) {
    /* ===== どうぶつ ===== */
    case 'animal-dog':
      return (
        <g>
          <ellipse cx="14" cy="34" rx="8" ry="14" transform="rotate(18 14 34)" fill="#B46A32" stroke="#6B3A18" strokeWidth="2.5" />
          <ellipse cx="50" cy="34" rx="8" ry="14" transform="rotate(-18 50 34)" fill="#B46A32" stroke="#6B3A18" strokeWidth="2.5" />
          <circle cx="32" cy="33" r="19" fill="#E6A567" stroke="#6B3A18" strokeWidth="2.5" />
          <ellipse cx="32" cy="40" rx="10" ry="7.5" fill="#FFF3E0" />
          <ellipse cx="32" cy="36.5" rx="4.2" ry="3" fill="#4B2C20" />
          {renderEyesAndSmile(30, 42)}
        </g>
      );
    case 'animal-cat':
      return (
        <g>
          <path d="M15 26 L13 10 L27 19 Z" fill="#FDBA74" stroke="#7C2D12" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M49 26 L51 10 L37 19 Z" fill="#FDBA74" stroke="#7C2D12" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M17.5 23 L16.5 14.5 L23.5 19 Z" fill="#FDA4AF" />
          <path d="M46.5 23 L47.5 14.5 L40.5 19 Z" fill="#FDA4AF" />
          <circle cx="32" cy="35" r="19" fill="#FED7AA" stroke="#7C2D12" strokeWidth="2.5" />
          <path d="M29 19 L32 24 L35 19" fill="none" stroke="#EA580C" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="8" y1="36" x2="18" y2="37" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          <line x1="8" y1="42" x2="18" y2="40" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          <line x1="56" y1="36" x2="46" y2="37" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          <line x1="56" y1="42" x2="46" y2="40" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          <polygon points="32,36 29,39 35,39" fill="#F43F5E" />
          {renderEyesAndSmile(32, 42)}
        </g>
      );
    case 'animal-rabbit':
      return (
        <g>
          <ellipse cx="22" cy="17" rx="6.5" ry="13.5" transform="rotate(-8 22 17)" fill="#FFFFFF" stroke="#9D174D" strokeWidth="2.5" />
          <ellipse cx="42" cy="17" rx="6.5" ry="13.5" transform="rotate(8 42 17)" fill="#FFFFFF" stroke="#9D174D" strokeWidth="2.5" />
          <ellipse cx="22" cy="18" rx="3.2" ry="8.5" transform="rotate(-8 22 18)" fill="#F9A8D4" />
          <ellipse cx="42" cy="18" rx="3.2" ry="8.5" transform="rotate(8 42 18)" fill="#F9A8D4" />
          <circle cx="32" cy="39" r="18" fill="#FFFFFF" stroke="#9D174D" strokeWidth="2.5" />
          <polygon points="32,39 29.5,41.5 34.5,41.5" fill="#EC4899" />
          {renderEyesAndSmile(36, 44)}
        </g>
      );
    case 'animal-bear':
      return (
        <g>
          <circle cx="16" cy="19" r="7.5" fill="#A46B3E" stroke="#523018" strokeWidth="2.5" />
          <circle cx="48" cy="19" r="7.5" fill="#A46B3E" stroke="#523018" strokeWidth="2.5" />
          <circle cx="16" cy="19" r="3.6" fill="#E8C3A0" />
          <circle cx="48" cy="19" r="3.6" fill="#E8C3A0" />
          <circle cx="32" cy="35" r="19" fill="#B97D4B" stroke="#523018" strokeWidth="2.5" />
          <ellipse cx="32" cy="41" rx="9" ry="7" fill="#F3DEC9" />
          <ellipse cx="32" cy="38" rx="3.8" ry="2.6" fill="#4B2C20" />
          {renderEyesAndSmile(32, 43)}
        </g>
      );
    case 'animal-panda':
      return (
        <g>
          <circle cx="16" cy="19" r="7.5" fill="#262626" />
          <circle cx="48" cy="19" r="7.5" fill="#262626" />
          <circle cx="32" cy="35" r="19" fill="#FFFFFF" stroke="#262626" strokeWidth="2.5" />
          <ellipse cx="22.5" cy="33" rx="6.2" ry="5" transform="rotate(-14 22.5 33)" fill="#262626" />
          <ellipse cx="41.5" cy="33" rx="6.2" ry="5" transform="rotate(14 41.5 33)" fill="#262626" />
          <circle cx="23.5" cy="32.5" r="2.2" fill="#FFFFFF" />
          <circle cx="40.5" cy="32.5" r="2.2" fill="#FFFFFF" />
          <ellipse cx="32" cy="39" rx="3.8" ry="2.5" fill="#262626" />
          <circle cx="17" cy="40" r="3" fill="#FDA4AF" opacity="0.65" />
          <circle cx="47" cy="40" r="3" fill="#FDA4AF" opacity="0.65" />
          <path d="M28.5 44 Q32 47.5 35.5 44" fill="none" stroke="#262626" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case 'animal-lion':
      return (
        <g>
          <circle cx="32" cy="33" r="24" fill="#D97706" stroke="#78350F" strokeWidth="2.5" strokeDasharray="7 3" />
          <circle cx="32" cy="33" r="21" fill="#F59E0B" />
          <circle cx="32" cy="35" r="15.5" fill="#FEF08A" stroke="#78350F" strokeWidth="2.2" />
          <ellipse cx="32" cy="40" rx="7.5" ry="5.5" fill="#FFFBEB" />
          <polygon points="32,36.5 29,39 35,39" fill="#92400E" />
          {renderEyesAndSmile(32, 42)}
        </g>
      );
    case 'animal-penguin':
      return (
        <g>
          <ellipse cx="32" cy="35" rx="18" ry="20" fill="#1E3A5F" stroke="#0F172A" strokeWidth="2.5" />
          <ellipse cx="32" cy="39" rx="13.5" ry="15" fill="#FFFFFF" />
          <circle cx="24" cy="31" r="3.2" fill="#0F172A" />
          <circle cx="40" cy="31" r="3.2" fill="#0F172A" />
          <circle cx="25" cy="30" r="1.1" fill="#FFFFFF" />
          <circle cx="41" cy="30" r="1.1" fill="#FFFFFF" />
          <polygon points="32,35 25,40 39,40" fill="#F59E0B" stroke="#B45309" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="19" cy="37" r="3.2" fill="#FDA4AF" opacity="0.7" />
          <circle cx="45" cy="37" r="3.2" fill="#FDA4AF" opacity="0.7" />
        </g>
      );
    case 'animal-frog':
      return (
        <g>
          <circle cx="21" cy="20" r="8" fill="#4ADE80" stroke="#166534" strokeWidth="2.5" />
          <circle cx="43" cy="20" r="8" fill="#4ADE80" stroke="#166534" strokeWidth="2.5" />
          <circle cx="21" cy="20" r="3.6" fill="#14532D" />
          <circle cx="43" cy="20" r="3.6" fill="#14532D" />
          <circle cx="22.3" cy="18.7" r="1.3" fill="#FFFFFF" />
          <circle cx="44.3" cy="18.7" r="1.3" fill="#FFFFFF" />
          <ellipse cx="32" cy="38" rx="22" ry="16" fill="#4ADE80" stroke="#166534" strokeWidth="2.5" />
          <circle cx="18" cy="39" r="3.6" fill="#FDA4AF" opacity="0.8" />
          <circle cx="46" cy="39" r="3.6" fill="#FDA4AF" opacity="0.8" />
          <path d="M23 39 Q32 47 41 39" fill="none" stroke="#14532D" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );

    /* ===== きょうりゅう ===== */
    case 'dino-trex':
      return (
        <g>
          <path d="M18 16 L24 9 L28 16 L33 9 L37 16 L43 11 L45 19" fill="#EF4444" stroke="#14532D" strokeWidth="2" strokeLinejoin="round" />
          <rect x="13" y="16" width="38" height="30" rx="14" fill="#22C55E" stroke="#14532D" strokeWidth="2.5" />
          <ellipse cx="32" cy="40" rx="16" ry="8" fill="#BBF7D0" />
          <path d="M21 40 L24 44 L27 40 L31 44 L34 40 L38 44 L42 40" fill="#FFFFFF" stroke="#14532D" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="23" cy="27" r="3.6" fill="#14532D" />
          <circle cx="41" cy="27" r="3.6" fill="#14532D" />
          <circle cx="24.2" cy="25.8" r="1.2" fill="#FFFFFF" />
          <circle cx="42.2" cy="25.8" r="1.2" fill="#FFFFFF" />
          <circle cx="28" cy="34" r="1.5" fill="#14532D" />
          <circle cx="36" cy="34" r="1.5" fill="#14532D" />
        </g>
      );
    case 'dino-brachio':
      return (
        <g>
          <path d="M24 54 L26 29 Q26 15 36 15 Q48 15 48 25 Q48 33 38 33 L36 54 Z" fill="#14B8A6" stroke="#115E59" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="22" cy="20" r="3" fill="#5EEAD4" opacity="0.6" />
          <path d="M28 50 L36 50 L36 33 L30 33 Z" fill="#99F6E4" />
          <circle cx="38" cy="23" r="3" fill="#115E59" />
          <circle cx="39" cy="22" r="1" fill="#FFFFFF" />
          <circle cx="43.5" cy="27" r="2.2" fill="#FDA4AF" opacity="0.7" />
          <path d="M35 28 Q38 31 42 28" fill="none" stroke="#115E59" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'dino-tricera':
      return (
        <g>
          <circle cx="32" cy="26" r="21" fill="#F59E0B" stroke="#78350F" strokeWidth="2.5" />
          <path d="M16 14 L18 7 M32 9 L32 3 M48 14 L46 7" stroke="#FEF3C7" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M16 14 L18 7 M32 9 L32 3 M48 14 L46 7" stroke="#78350F" strokeWidth="1.6" strokeLinecap="round" />
          <ellipse cx="32" cy="36" rx="17" ry="15" fill="#FBBF24" stroke="#78350F" strokeWidth="2.5" />
          <path d="M20 27 L17 17" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          <path d="M44 27 L47 17" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          <polygon points="32,33 29,40 35,40" fill="#FFFFFF" stroke="#78350F" strokeWidth="1.6" />
          {renderEyesAndSmile(31, 44)}
        </g>
      );
    case 'dino-stego':
      return (
        <g>
          <polygon points="16,24 21,10 27,22" fill="#EF4444" stroke="#7C2D12" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="27,21 32,7 37,21" fill="#F59E0B" stroke="#7C2D12" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="37,22 43,10 48,24" fill="#EF4444" stroke="#7C2D12" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="32" cy="38" rx="20" ry="16" fill="#FB923C" stroke="#7C2D12" strokeWidth="2.5" />
          {renderEyesAndSmile(36, 43)}
        </g>
      );
    case 'dino-ptera':
      return (
        <g>
          <path d="M4 28 Q18 16 26 32 L16 42 Z" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M60 28 Q46 16 38 32 L48 42 Z" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="32,8 23,24 41,24" fill="#0EA5E9" stroke="#0C4A6E" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="35" r="14" fill="#7DD3FC" stroke="#0C4A6E" strokeWidth="2.5" />
          <polygon points="32,37 25,44 39,44" fill="#FBBF24" stroke="#92400E" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="26" cy="32" r="2.8" fill="#0C4A6E" />
          <circle cx="38" cy="32" r="2.8" fill="#0C4A6E" />
          <circle cx="27" cy="31" r="1" fill="#FFFFFF" />
          <circle cx="39" cy="31" r="1" fill="#FFFFFF" />
        </g>
      );
    case 'dino-ankylo':
      return (
        <g>
          <ellipse cx="32" cy="34" rx="21" ry="17" fill="#A78BFA" stroke="#4C1D95" strokeWidth="2.5" />
          <path d="M18 22 L22 14 L26 22 M29 19 L32 11 L35 19 M38 22 L42 14 L46 22" fill="#FDE047" stroke="#4C1D95" strokeWidth="1.8" strokeLinejoin="round" />
          <ellipse cx="32" cy="40" rx="16" ry="12" fill="#DDD6FE" />
          {renderEyesAndSmile(36, 44)}
        </g>
      );

    /* ===== おとこのこ ===== */
    case 'boy-genki':
      return (
        <g>
          <circle cx="32" cy="35" r="18" fill="#FDE2C8" stroke="#5A3921" strokeWidth="2.5" />
          <path d="M13 30 Q14 11 32 11 Q50 11 51 30 L47 26 L42 20 L34 26 L26 19 L18 27 Z" fill="#4A2E1B" stroke="#2D1B0E" strokeWidth="2" strokeLinejoin="round" />
          <rect x="20" y="51" width="24" height="6" rx="3" fill="#2563EB" />
          {renderEyesAndSmile(35, 42)}
        </g>
      );
    case 'boy-cap':
      return (
        <g>
          <circle cx="32" cy="37" r="17.5" fill="#FDE2C8" stroke="#5A3921" strokeWidth="2.5" />
          <path d="M14 29 Q15 12 32 12 Q49 12 50 29 Z" fill="#16A34A" stroke="#14532D" strokeWidth="2.5" />
          <path d="M10 29 Q32 24 54 29 Q54 33 32 31 Q10 33 10 29 Z" fill="#22C55E" stroke="#14532D" strokeWidth="2.2" />
          <circle cx="32" cy="20" r="3" fill="#FEF08A" />
          {renderEyesAndSmile(38, 44)}
        </g>
      );
    case 'boy-glasses':
      return (
        <g>
          <circle cx="32" cy="35" r="18" fill="#FDE2C8" stroke="#5A3921" strokeWidth="2.5" />
          <path d="M14 29 Q16 12 32 12 Q48 12 50 29 L43 23 L32 26 L21 23 Z" fill="#334155" stroke="#0F172A" strokeWidth="2" />
          <circle cx="24" cy="36" r="6" fill="rgba(224,242,254,0.45)" stroke="#0F172A" strokeWidth="2.3" />
          <circle cx="40" cy="36" r="6" fill="rgba(224,242,254,0.45)" stroke="#0F172A" strokeWidth="2.3" />
          <line x1="30" y1="36" x2="34" y2="36" stroke="#0F172A" strokeWidth="2.3" />
          {renderEyesAndSmile(36, 44)}
        </g>
      );
    case 'boy-ninja':
      return (
        <g>
          <circle cx="32" cy="34" r="18.5" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
          <rect x="17" y="28" width="30" height="12" rx="6" fill="#FDE2C8" />
          <rect x="13" y="20" width="38" height="7" rx="3" fill="#EF4444" stroke="#991B1B" strokeWidth="1.8" />
          <rect x="27" y="21" width="10" height="5" rx="1.5" fill="#E2E8F0" />
          <circle cx="25" cy="34" r="2.8" fill="#0F172A" />
          <circle cx="39" cy="34" r="2.8" fill="#0F172A" />
          <circle cx="26" cy="33" r="1" fill="#FFFFFF" />
          <circle cx="40" cy="33" r="1" fill="#FFFFFF" />
        </g>
      );
    case 'boy-sport':
      return (
        <g>
          <circle cx="32" cy="35" r="18" fill="#FDE2C8" stroke="#5A3921" strokeWidth="2.5" />
          <path d="M13 29 Q18 11 32 12 Q46 11 51 29 L45 24 L37 22 L32 25 L26 22 L19 24 Z" fill="#92400E" stroke="#451A03" strokeWidth="2" />
          <path d="M15 24 Q32 18 49 24" fill="none" stroke="#EF4444" strokeWidth="4.5" strokeLinecap="round" />
          {renderEyesAndSmile(36, 43)}
        </g>
      );
    case 'boy-crown':
      return (
        <g>
          <circle cx="32" cy="38" r="17" fill="#FDE2C8" stroke="#5A3921" strokeWidth="2.5" />
          <path d="M15 33 Q17 20 32 20 Q47 20 49 33 L42 26 L32 29 L22 26 Z" fill="#B45309" />
          <polygon points="20,23 18,9 26,17 32,7 38,17 46,9 44,23" fill="#FACC15" stroke="#854D0E" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="18" r="2.3" fill="#EF4444" />
          {renderEyesAndSmile(38, 45)}
        </g>
      );

    /* ===== おんなのこ ===== */
    case 'girl-sakura':
      return (
        <g>
          <circle cx="15" cy="40" r="9" fill="#5A3222" />
          <circle cx="49" cy="40" r="9" fill="#5A3222" />
          <circle cx="32" cy="35" r="18" fill="#FDE2C8" stroke="#5A3921" strokeWidth="2.5" />
          <path d="M13 31 Q15 11 32 11 Q49 11 51 31 Q44 22 32 24 Q20 22 13 31 Z" fill="#5A3222" stroke="#3B1E12" strokeWidth="2" />
          <circle cx="21" cy="20" r="5" fill="#F9A8D4" stroke="#BE185D" strokeWidth="1.5" />
          <circle cx="21" cy="20" r="1.8" fill="#FEF08A" />
          {renderEyesAndSmile(35, 42)}
        </g>
      );
    case 'girl-ribbon':
      return (
        <g>
          <path d="M14 28 Q12 48 18 52 Q24 52 24 44 L40 44 Q40 52 46 52 Q52 48 50 28 Z" fill="#7C2D12" />
          <circle cx="32" cy="36" r="17.5" fill="#FDE2C8" stroke="#5A3921" strokeWidth="2.5" />
          <path d="M14 31 Q17 13 32 13 Q47 13 50 31 L42 23 L32 26 L22 23 Z" fill="#9A3412" />
          <polygon points="32,16 20,9 20,22" fill="#EF4444" stroke="#991B1B" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="32,16 44,9 44,22" fill="#EF4444" stroke="#991B1B" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="32" cy="16" r="3.5" fill="#FCA5A5" stroke="#991B1B" strokeWidth="1.6" />
          {renderEyesAndSmile(36, 43)}
        </g>
      );
    case 'girl-star':
      return (
        <g>
          <circle cx="13" cy="24" r="6" fill="#F59E0B" />
          <circle cx="51" cy="24" r="6" fill="#F59E0B" />
          <circle cx="32" cy="36" r="18" fill="#FDE2C8" stroke="#5A3921" strokeWidth="2.5" />
          <path d="M13 31 Q16 12 32 12 Q48 12 51 31 Q41 21 32 25 Q23 21 13 31 Z" fill="#D97706" stroke="#78350F" strokeWidth="2" />
          <path d="M44 13 L46 18 L51 18 L47 21 L48.5 26 L44 23 L39.5 26 L41 21 L37 18 L42 18 Z" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.4" />
          {renderEyesAndSmile(36, 43)}
        </g>
      );
    case 'girl-princess':
      return (
        <g>
          <path d="M13 34 L12 52 L52 52 L51 34 Z" fill="#B45309" />
          <circle cx="32" cy="38" r="17" fill="#FDE2C8" stroke="#5A3921" strokeWidth="2.5" />
          <path d="M14 34 Q16 20 32 20 Q48 20 50 34 Q42 25 32 28 Q22 25 14 34 Z" fill="#D97706" />
          <polygon points="21,23 25,11 32,18 39,11 43,23" fill="#FACC15" stroke="#A16207" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="32" cy="18" r="2.2" fill="#EC4899" />
          {renderEyesAndSmile(38, 45)}
        </g>
      );
    case 'girl-twin':
      return (
        <g>
          <circle cx="11" cy="28" r="8.5" fill="#4B2C20" />
          <circle cx="53" cy="28" r="8.5" fill="#4B2C20" />
          <circle cx="17" cy="24" r="3.2" fill="#38BDF8" />
          <circle cx="47" cy="24" r="3.2" fill="#38BDF8" />
          <circle cx="32" cy="35" r="18" fill="#FDE2C8" stroke="#5A3921" strokeWidth="2.5" />
          <path d="M14 30 Q17 12 32 12 Q47 12 50 30 L42 23 L32 25 L22 23 Z" fill="#4B2C20" />
          {renderEyesAndSmile(36, 43)}
        </g>
      );
    case 'girl-flower':
    default:
      return (
        <g>
          <path d="M13 30 Q12 46 20 50 L44 50 Q52 46 51 30 Z" fill="#1E293B" />
          <circle cx="32" cy="36" r="17.5" fill="#FDE2C8" stroke="#5A3921" strokeWidth="2.5" />
          <path d="M14 31 Q17 13 32 13 Q47 13 50 31 L42 23 L32 25 L22 23 Z" fill="#1E293B" />
          <circle cx="20" cy="20" r="3.2" fill="#4ADE80" />
          <circle cx="26" cy="17" r="3.2" fill="#F472B6" />
          <circle cx="32" cy="16" r="3.2" fill="#FACC15" />
          <circle cx="38" cy="17" r="3.2" fill="#F472B6" />
          <circle cx="44" cy="20" r="3.2" fill="#4ADE80" />
          {renderEyesAndSmile(36, 43)}
        </g>
      );
  }
}
