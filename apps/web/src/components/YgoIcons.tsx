import type { Attribute, CardDefinition } from '@yugioh/shared';

export type DuelMatThemeId =
  | 'millennium_gold'
  | 'kaibacorp_blue'
  | 'shadow_realm'
  | 'slifer_red';

export type CardSleeveId =
  | 'classic'
  | 'millennium'
  | 'blue_eyes'
  | 'dark_magician'
  | 'slifer_red';

export const DUEL_MAT_THEMES: Record<
  DuelMatThemeId,
  {
    id: DuelMatThemeId;
    name: string;
    subtitle: string;
    cssClass: string;
    previewBg: string;
    matImage: string;
    accentHex: string;
    borderClass: string;
  }
> = {
  millennium_gold: {
    id: 'millennium_gold',
    name: 'Millennium Gold',
    subtitle: 'Zlatna faraonska Exodia podloga',
    cssClass: 'duel-theme-millennium',
    previewBg: 'linear-gradient(135deg, #1e1b4b 0%, #451a03 55%, #020617 100%)',
    matImage: '/assets/art_exodia.jpg',
    accentHex: '#fbbf24',
    borderClass: 'border-amber-500/25',
  },
  kaibacorp_blue: {
    id: 'kaibacorp_blue',
    name: 'KaibaCorp Blue-Eyes',
    subtitle: 'Blue-Eyes holografska Battle City podloga',
    cssClass: 'duel-theme-kaiba',
    previewBg: 'linear-gradient(135deg, #0c4a6e 0%, #0f172a 55%, #020617 100%)',
    matImage: '/assets/art_blue_eyes.jpg',
    accentHex: '#38bdf8',
    borderClass: 'border-sky-400/25',
  },
  shadow_realm: {
    id: 'shadow_realm',
    name: 'Dark Magic Circle',
    subtitle: 'Dark Magician mistična podloga',
    cssClass: 'duel-theme-shadow',
    previewBg: 'linear-gradient(135deg, #3b0764 0%, #1e1b4b 55%, #090312 100%)',
    matImage: '/assets/art_dark_magician.jpg',
    accentHex: '#c084fc',
    borderClass: 'border-purple-400/25',
  },
  slifer_red: {
    id: 'slifer_red',
    name: 'Slifer Crimson GX',
    subtitle: 'Slifer the Sky Dragon vatrena podloga',
    cssClass: 'duel-theme-slifer',
    previewBg: 'linear-gradient(135deg, #7f1d1d 0%, #1c1917 55%, #090505 100%)',
    matImage: '/assets/art_slifer.jpg',
    accentHex: '#f87171',
    borderClass: 'border-rose-500/25',
  },
};

export const CARD_SLEEVES: Record<
  CardSleeveId,
  {
    id: CardSleeveId;
    name: string;
    unlockHint: string;
    accentHex: string;
  }
> = {
  classic: {
    id: 'classic',
    name: 'Classic Back',
    unlockHint: 'Klasična tamnosmeđa pozadina',
    accentHex: '#b45309',
  },
  millennium: {
    id: 'millennium',
    name: 'Millennium Gold',
    unlockHint: 'Zlatna piramida i Oko Horusa',
    accentHex: '#fbbf24',
  },
  blue_eyes: {
    id: 'blue_eyes',
    name: 'Blue-Eyes Silver',
    unlockHint: 'KaibaCorp plavo-srebrni oklop',
    accentHex: '#38bdf8',
  },
  dark_magician: {
    id: 'dark_magician',
    name: 'Dark Magic Circle',
    unlockHint: 'Ljubičasti magijski pečat',
    accentHex: '#a855f7',
  },
  slifer_red: {
    id: 'slifer_red',
    name: 'Slifer Crimson',
    unlockHint: 'Grimizni GX akademijski dizajn',
    accentHex: '#ef4444',
  },
};

export function RankBadgeIcon({
  color = '#fbbf24',
  className = 'w-4 h-4',
}: {
  color?: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <path
        d="M24 3 L41 11 V25 C41 35 33 42 24 46 C15 42 7 35 7 25 V11 Z"
        fill={color}
        fillOpacity="0.28"
        stroke={color}
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <polygon
        points="24,11 27.5,19 36,20 29.5,25.5 31.2,34 24,29.5 16.8,34 18.5,25.5 12,20 20.5,19"
        fill={color}
      />
    </svg>
  );
}

export function CraftPointIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <polygon
        points="24,4 42,14 42,34 24,44 6,34 6,14"
        fill="#a855f7"
        fillOpacity="0.32"
        stroke="#e879f9"
        strokeWidth="3"
      />
      <polygon
        points="24,12 34,18 34,30 24,36 14,30 14,18"
        fill="#f0abfc"
        fillOpacity="0.55"
      />
      <circle cx="24" cy="24" r="4.5" fill="#ffffff" />
    </svg>
  );
}

export function DuelGoldIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="ygoCoinRim" cx="35%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </radialGradient>
        <linearGradient id="ygoCoinFace" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="55%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
      </defs>
      {/* 3D bottom coin thickness shadow */}
      <ellipse cx="32" cy="36" rx="26" ry="24" fill="#78350f" />
      {/* Outer metallic rim */}
      <circle cx="32" cy="31" r="26" fill="url(#ygoCoinRim)" stroke="#fef08a" strokeWidth="2.2" />
      {/* Inner recessed face */}
      <circle cx="32" cy="31" r="20" fill="url(#ygoCoinFace)" stroke="#fef3c7" strokeWidth="1.4" strokeOpacity="0.7" />
      {/* Embossed Millennium Pyramid / Star emblem */}
      <polygon points="32,16 36.2,25.5 46.5,26.8 38.8,33.5 40.8,43.5 32,38.4 23.2,43.5 25.2,33.5 17.5,26.8 27.8,25.5" fill="#fef08a" stroke="#92400e" strokeWidth="1.4" strokeLinejoin="round" />
      {/* Glossy top-left shine */}
      <ellipse cx="22" cy="20" rx="7" ry="3.2" transform="rotate(-32 22 20)" fill="#ffffff" fillOpacity="0.55" />
    </svg>
  );
}

export function DuelGemIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ygoGemTop" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f0f9ff" />
          <stop offset="35%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
        <linearGradient id="ygoGemSide" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="50%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
      </defs>
      {/* Outer radiant crystal shape */}
      <polygon
        points="32,4 54,22 46,56 32,60 18,56 10,22"
        fill="url(#ygoGemSide)"
        stroke="#bae6fd"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Upper bright facet */}
      <polygon points="32,6 52,22 32,30 12,22" fill="url(#ygoGemTop)" />
      {/* Center diamond core facet */}
      <polygon points="32,14 43,26 32,48 21,26" fill="#e0f2fe" fillOpacity="0.55" stroke="#ffffff" strokeWidth="1.2" />
      {/* Left dark facet */}
      <polygon points="12,22 21,26 18,54" fill="#0c4a6e" fillOpacity="0.55" />
      {/* Right mid facet */}
      <polygon points="52,22 43,26 46,54" fill="#1d4ed8" fillOpacity="0.45" />
      {/* Specular sparkle */}
      <path d="M44 10 L46 15 L51 17 L46 19 L44 24 L42 19 L37 17 L42 15 Z" fill="#ffffff" />
    </svg>
  );
}

export function MillenniumPuzzleIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="mpGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      {/* Top ring */}
      <circle cx="32" cy="7" r="4" stroke="#fde047" strokeWidth="2.2" fill="none" />
      {/* Inverted Pyramid */}
      <polygon
        points="8,13 56,13 32,58"
        fill="url(#mpGold)"
        stroke="#fef9c3"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Inner facet */}
      <polygon
        points="16,18 48,18 32,49"
        fill="#0f172a"
        fillOpacity="0.32"
        stroke="#fde047"
        strokeWidth="1.2"
      />
      {/* Eye of Horus */}
      <ellipse cx="32" cy="29" rx="9" ry="4.5" fill="#020617" stroke="#fef08a" strokeWidth="1.7" />
      <circle cx="32" cy="29" r="2.4" fill="#fbbf24" />
      <path
        d="M32 33.5 L32 42 M27 36 Q32 40 37 36"
        stroke="#fef08a"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MillenniumEyeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="28" fill="#f59e0b" fillOpacity="0.18" stroke="#fbbf24" strokeWidth="3" />
      <path
        d="M11 32 C17 20, 47 20, 53 32 C47 44, 17 44, 11 32 Z"
        fill="#0f172a"
        stroke="#fef08a"
        strokeWidth="2.6"
      />
      <circle cx="32" cy="32" r="7" fill="#fbbf24" />
      <circle cx="32" cy="32" r="3" fill="#020617" />
      <path d="M32 41 L32 54 M24 44 Q32 50 40 44" stroke="#fef08a" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function DuelDiskIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <path
        d="M10 38 C10 20, 26 10, 46 12 L56 22 C44 22, 34 28, 30 38 L54 44 L44 54 L14 48 C11 45, 10 42, 10 38 Z"
        fill="currentColor"
        fillOpacity="0.26"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="36" r="6" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="2.8" />
      <path d="M36 17 L44 19 M32 23 L40 25" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

/** Custom AAA Game Nav Icons (Master Duel / Duel Links metallic style) */
export function NavStoryWorldIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="24" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="3" />
      <ellipse cx="32" cy="32" rx="11" ry="23" stroke="currentColor" strokeWidth="2.4" />
      <path d="M9 26 H55 M9 38 H55" stroke="currentColor" strokeWidth="2.2" />
      <polygon points="32,12 36,24 48,24 38,31 42,43 32,36 22,43 26,31 16,24 28,24" fill="currentColor" fillOpacity="0.88" />
    </svg>
  );
}

export function NavDeckBoxIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <rect x="11" y="13" width="28" height="40" rx="4" transform="rotate(-11 11 13)" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2.8" />
      <rect x="24" y="11" width="29" height="42" rx="4" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="3" />
      <rect x="29" y="17" width="19" height="17" rx="2" fill="currentColor" fillOpacity="0.55" />
      <path d="M30 41 H47 M30 46 H42" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function NavBoosterShopIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <path d="M16 10 L48 10 L50 18 L50 48 L48 56 L16 56 L14 48 L14 18 Z" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <path d="M14 18 H50 M14 48 H50" stroke="currentColor" strokeWidth="2.4" />
      <polygon points="32,23 36,30 43,32 36,35 32,42 28,35 21,32 28,30" fill="currentColor" />
    </svg>
  );
}

export function NavAcademyMoreIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <path d="M32 8 L54 18 L32 28 L10 18 Z" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <path d="M18 24 V42 C18 47 24 52 32 54 C40 52 46 47 46 42 V24" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="32" cy="36" r="4.5" fill="currentColor" />
    </svg>
  );
}

const ATTRIBUTE_VISUALS: Record<
  Attribute,
  { bg: string; ring: string; label: string; glyph: string }
> = {
  DARK: { bg: 'from-purple-700 via-fuchsia-950 to-slate-950', ring: 'border-purple-300/80', label: 'DARK', glyph: '☾' },
  LIGHT: { bg: 'from-amber-200 via-yellow-500 to-amber-700', ring: 'border-yellow-100', label: 'LIGHT', glyph: '☀' },
  FIRE: { bg: 'from-orange-400 via-red-600 to-rose-950', ring: 'border-orange-200', label: 'FIRE', glyph: '🔥' },
  WATER: { bg: 'from-cyan-300 via-sky-600 to-blue-950', ring: 'border-cyan-200', label: 'WATER', glyph: '💧' },
  EARTH: { bg: 'from-amber-500 via-yellow-800 to-stone-950', ring: 'border-amber-300', label: 'EARTH', glyph: '◆' },
  WIND: { bg: 'from-emerald-300 via-emerald-600 to-teal-950', ring: 'border-emerald-200', label: 'WIND', glyph: '༄' },
  DIVINE: { bg: 'from-yellow-200 via-amber-500 to-red-800', ring: 'border-yellow-100', label: 'DIVINE', glyph: '✦' },
};

export function AttributeBadge({
  attribute,
  size = 'sm',
  showLabel = false,
}: {
  attribute: Attribute;
  size?: 'xs' | 'sm' | 'md';
  showLabel?: boolean;
}) {
  const vis = ATTRIBUTE_VISUALS[attribute] ?? ATTRIBUTE_VISUALS.DARK;
  const dim =
    size === 'xs'
      ? 'w-4 h-4 text-[8px]'
      : size === 'sm'
        ? 'w-5 h-5 text-[10px]'
        : 'w-6 h-6 text-xs';

  return (
    <span className="inline-flex items-center gap-1 shrink-0" title={vis.label}>
      <span
        className={`inline-flex items-center justify-center rounded-full bg-gradient-to-br ${vis.bg} border ${vis.ring} ${dim} shadow-sm font-black text-white leading-none`}
      >
        {attribute === 'DARK' && (
          <svg viewBox="0 0 24 24" className="w-3/4 h-3/4" fill="none">
            <path d="M16.5 14.5A6.5 6.5 0 0 1 9.5 7.5a6.5 6.5 0 1 0 7 7z" fill="#f3e8ff" />
          </svg>
        )}
        {attribute === 'LIGHT' && (
          <svg viewBox="0 0 24 24" className="w-3/4 h-3/4" fill="none">
            <circle cx="12" cy="12" r="4.5" fill="#fffbeb" />
            <path
              d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"
              stroke="#fffbeb"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        )}
        {attribute === 'FIRE' && (
          <svg viewBox="0 0 24 24" className="w-3/4 h-3/4" fill="none">
            <path
              d="M12 3c2.5 3.2 5.5 5.4 5.5 9.4A5.5 5.5 0 0 1 6.5 12.4c0-2 1-3.8 2.2-5.1-.1 1.6.7 2.5 1.8 2.7C10.1 7.2 10.9 5 12 3z"
              fill="#ffedd5"
            />
          </svg>
        )}
        {attribute === 'WATER' && (
          <svg viewBox="0 0 24 24" className="w-3/4 h-3/4" fill="none">
            <path d="M12 3.5C12 3.5 6.5 10 6.5 14a5.5 5.5 0 0 0 11 0c0-4-5.5-10.5-5.5-10.5z" fill="#e0f2fe" />
          </svg>
        )}
        {attribute === 'EARTH' && (
          <svg viewBox="0 0 24 24" className="w-3/4 h-3/4" fill="none">
            <polygon points="12,4 20,17 4,17" fill="#fef3c7" />
          </svg>
        )}
        {attribute === 'WIND' && (
          <svg viewBox="0 0 24 24" className="w-3/4 h-3/4" fill="none">
            <path
              d="M4 9.5h11a2.5 2.5 0 1 0-2.5-2.5M4 14h13.5a2.5 2.5 0 1 1-2.5 2.5M4 18h7"
              stroke="#ecfdf5"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
        )}
        {attribute === 'DIVINE' && (
          <svg viewBox="0 0 24 24" className="w-3/4 h-3/4" fill="none">
            <path d="M12 2.5l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 2.5z" fill="#fef9c3" />
          </svg>
        )}
      </span>
      {showLabel && (
        <span className="text-[10px] font-black tracking-wide text-slate-200">{vis.label}</span>
      )}
    </span>
  );
}

export function SpellTrapSubTypeBadge({
  cardType,
  spellType,
  trapType,
  showLabel = true,
}: {
  cardType: CardDefinition['cardType'];
  spellType?: CardDefinition['spellType'];
  trapType?: CardDefinition['trapType'];
  showLabel?: boolean;
}) {
  if (cardType === 'MONSTER') return null;
  const sub = spellType ?? trapType ?? 'Normal';
  const isSpell = cardType === 'SPELL';
  const baseClass = isSpell
    ? 'bg-teal-500/20 border-teal-400/50 text-teal-200'
    : 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide ${baseClass}`}
    >
      <SubTypeGlyph sub={sub} />
      {showLabel && <span>{sub === 'Normal' ? (isSpell ? 'Spell' : 'Trap') : sub}</span>}
    </span>
  );
}

function SubTypeGlyph({ sub }: { sub: string }) {
  switch (sub) {
    case 'Equip':
      return (
        <svg viewBox="0 0 16 16" className="w-3 h-3" fill="none">
          <path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'Field':
      return (
        <svg viewBox="0 0 16 16" className="w-3 h-3" fill="none">
          <path d="M8 1.5L10 6l4.5 2L10 10l-2 4.5L6 10 1.5 8 6 6 8 1.5z" fill="currentColor" />
        </svg>
      );
    case 'Quick-Play':
      return (
        <svg viewBox="0 0 16 16" className="w-3 h-3" fill="none">
          <path d="M9.5 1.5L3.5 9h4.5l-1.5 5.5 6-7.5H8l1.5-5.5z" fill="currentColor" />
        </svg>
      );
    case 'Continuous':
      return (
        <svg viewBox="0 0 16 16" className="w-3 h-3" fill="none">
          <path
            d="M4.5 5.5a2.5 2.5 0 1 0 0 5c2 0 3.5-5 7-5a2.5 2.5 0 1 1 0 5c-2 0-3.5-5-7-5z"
            stroke="currentColor"
            strokeWidth="1.8"
          />
        </svg>
      );
    case 'Counter':
      return (
        <svg viewBox="0 0 16 16" className="w-3 h-3" fill="none">
          <path
            d="M4 12.5C4 8 7 5.5 11.5 5.5M9 2.5l3 3-3 3"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'Ritual':
      return (
        <svg viewBox="0 0 16 16" className="w-3 h-3" fill="none">
          <path d="M8 2c2 2.4 3.5 4 3.5 6.8a3.5 3.5 0 1 1-7 0C4.5 6 6 4.4 8 2z" fill="currentColor" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 16 16" className="w-3 h-3" fill="none">
          <circle cx="8" cy="8" r="3.5" fill="currentColor" />
        </svg>
      );
  }
}

export function LevelStars({
  level,
  compact = false,
  isXyz = false,
}: {
  level: number;
  compact?: boolean;
  isXyz?: boolean;
}) {
  const starClass = isXyz
    ? 'bg-gradient-to-br from-slate-900 via-zinc-950 to-black border-amber-300 text-amber-300 shadow-[0_0_6px_rgba(251,191,36,0.55)]'
    : 'bg-gradient-to-br from-orange-400 via-red-600 to-red-900 border-amber-200/95 text-yellow-200 shadow-sm';

  if (compact) {
    return (
      <span className="inline-flex items-center gap-0.5 font-hud text-[9px] font-black text-amber-300">
        <span
          className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-full border text-[8px] leading-none ${starClass}`}
        >
          ★
        </span>
        {isXyz ? `R${level}` : level}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-0.5 flex-wrap"
      title={isXyz ? `Rank ${level}` : `Nivo ${level}`}
    >
      {Array.from({ length: Math.min(level, 12) }).map((_, i) => (
        <span
          key={i}
          className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded-full border text-[8px] leading-none ${starClass}`}
        >
          ★
        </span>
      ))}
    </span>
  );
}

export function CardBackArtwork({
  sleeve = 'classic',
  badge,
  className = '',
}: {
  sleeve?: CardSleeveId;
  badge?: string;
  className?: string;
}) {
  const styles: Record<
    CardSleeveId,
    { border: string; artUrl: string; overlay: string; frameGlow: string }
  > = {
    classic: {
      border: 'border-amber-600/85',
      artUrl: '/assets/card_back_classic.jpg',
      overlay: 'from-transparent via-transparent to-black/20',
      frameGlow: '',
    },
    millennium: {
      border: 'border-amber-300',
      artUrl: '/assets/art_exodia.jpg',
      overlay: 'from-amber-400/20 via-transparent to-amber-950/70',
      frameGlow: 'inset 0 0 0 2px rgba(251,191,36,0.7)',
    },
    blue_eyes: {
      border: 'border-sky-300',
      artUrl: '/assets/art_blue_eyes.jpg',
      overlay: 'from-sky-300/18 via-transparent to-slate-950/70',
      frameGlow: 'inset 0 0 0 2px rgba(56,189,248,0.7)',
    },
    dark_magician: {
      border: 'border-purple-300',
      artUrl: '/assets/art_dark_magic_circle.jpg',
      overlay: 'from-fuchsia-400/20 via-transparent to-indigo-950/70',
      frameGlow: 'inset 0 0 0 2px rgba(192,132,252,0.7)',
    },
    slifer_red: {
      border: 'border-rose-400',
      artUrl: '/assets/art_slifer.jpg',
      overlay: 'from-rose-400/20 via-transparent to-black/70',
      frameGlow: 'inset 0 0 0 2px rgba(248,113,113,0.7)',
    },
  };

  const st = styles[sleeve] ?? styles.classic;

  return (
    <div
      className={`relative w-full h-full bg-slate-950 border ${st.border} overflow-hidden ${className}`}
      style={st.frameGlow ? { boxShadow: st.frameGlow } : undefined}
    >
      <img
        src={st.artUrl}
        alt="Card Back"
        draggable={false}
        className="w-full h-full object-cover pointer-events-none select-none"
      />
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-b ${st.overlay}`}
      />
      {sleeve !== 'classic' && (
        <div className="pointer-events-none absolute inset-[3px] rounded-[2px] border border-white/40" />
      )}
      {badge && (
        <span className="absolute top-0.5 right-0.5 rounded bg-black/85 border border-amber-400/60 px-1 py-0.5 text-[8px] font-bold text-amber-300">
          {badge}
        </span>
      )}
    </div>
  );
}
