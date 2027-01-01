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

export type DuelMateId =
  | 'kuriboh'
  | 'pot_of_greed'
  | 'millennium_spirit'
  | 'blue_eyes_chibi'
  | 'dark_magician_hat';

export const DUEL_MATES: Record<
  DuelMateId,
  {
    id: DuelMateId;
    name: string;
    subtitle: string;
    quotes: string[];
  }
> = {
  kuriboh: {
    id: 'kuriboh',
    name: 'Kuriboh',
    subtitle: 'Yugijev čupavi zaštitnik',
    quotes: ['Do-ri-ri! (Kuriboh!)', 'Čuvam tvoje LP!', 'Veruj u Srce Karata!'],
  },
  pot_of_greed: {
    id: 'pot_of_greed',
    name: 'Pot of Greed',
    subtitle: 'Legendarna ćup-maskota',
    quotes: ['Šta radi Pot of Greed?!', 'Vuci 2 karte!', 'Srećan žreb u ruci!'],
  },
  millennium_spirit: {
    id: 'millennium_spirit',
    name: 'Millennium Spirit',
    subtitle: 'Zlatna aura Faraona',
    quotes: ['Vreme je za DUEL!', 'Sudbina je na tvojoj strani!', 'Aktiviraj svoju veštinu!'],
  },
  blue_eyes_chibi: {
    id: 'blue_eyes_chibi',
    name: 'Blue-Eyes Spirit',
    subtitle: 'Kaibin beli zmajčić',
    quotes: ['WHITE LIGHTNING!', '3000 ATK čeka!', 'Pokaži moć zmaja!'],
  },
  dark_magician_hat: {
    id: 'dark_magician_hat',
    name: 'Arcane Hat',
    subtitle: 'Šešir Mračnog Maga',
    quotes: ['DARK MAGIC ATTACK!', 'Magijski krug je spreman!', 'Spremi svoj Ace potez!'],
  },
};

export function DuelMateArtwork({
  mateId = 'kuriboh',
  accent = '#fbbf24',
  excited = false,
  className = 'w-8 h-8',
}: {
  mateId?: DuelMateId;
  accent?: string;
  excited?: boolean;
  className?: string;
}) {
  switch (mateId) {
    case 'pot_of_greed':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <radialGradient id="pogBody" cx="38%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#86efac" />
              <stop offset="55%" stopColor="#16a34a" />
              <stop offset="100%" stopColor="#14532d" />
            </radialGradient>
          </defs>
          <ellipse cx="32" cy="56" rx="18" ry="4.5" fill={accent} fillOpacity="0.4" />
          <path d="M21 12 H43 L41 20 C51 24 54 36 49 46 C45 53 39 55 32 55 C25 55 19 53 15 46 C10 36 13 24 23 20 Z" fill="url(#pogBody)" stroke="#fde047" strokeWidth="2.2" />
          <ellipse cx="32" cy="12" rx="11" ry="3.5" fill="#15803d" stroke="#fde047" strokeWidth="2" />
          <ellipse cx="25" cy="31" rx="4.5" ry="3.5" fill="#fef9c3" stroke="#14532d" strokeWidth="1.2" />
          <ellipse cx="39" cy="31" rx="4.5" ry="3.5" fill="#fef9c3" stroke="#14532d" strokeWidth="1.2" />
          <circle cx="25.5" cy="31" r="1.8" fill="#dc2626" />
          <circle cx="38.5" cy="31" r="1.8" fill="#dc2626" />
          <path d="M21 41 Q32 49 43 41" stroke="#fef9c3" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M24 42 V45 M29 44 V47 M35 44 V47 M40 42 V45" stroke="#14532d" strokeWidth="1.3" />
          {excited && <polygon points="32,1 34,6 39,8 34,10 32,15 30,10 25,8 30,6" fill="#fef08a" />}
        </svg>
      );
    case 'millennium_spirit':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="32" cy="56" rx="18" ry="4.5" fill="#fbbf24" fillOpacity="0.45" />
          <circle cx="32" cy="9" r="4" stroke="#fef08a" strokeWidth="2.2" />
          <polygon points="10,15 54,15 32,54" fill="#f59e0b" stroke="#fef9c3" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="18,20 46,20 32,45" fill="#1e1b4b" stroke="#fde047" strokeWidth="1.4" />
          <ellipse cx="32" cy="30" rx="8.5" ry="4.2" fill="#020617" stroke="#fef08a" strokeWidth="1.6" />
          <circle cx="32" cy="30" r="2.4" fill="#fef08a" />
          {excited && <circle cx="32" cy="30" r="16" stroke="#fef08a" strokeWidth="1.6" strokeDasharray="4 4" />}
        </svg>
      );
    case 'blue_eyes_chibi':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="32" cy="56" rx="19" ry="4.5" fill="#38bdf8" fillOpacity="0.45" />
          {/* Dragon Wings */}
          <path d="M18 32 L4 18 L12 38 Z M46 32 L60 18 L52 38 Z" fill="#7dd3fc" stroke="#e0f2fe" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Head & Body */}
          <path d="M22 22 L32 10 L42 22 L46 44 L32 52 L18 44 Z" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="2.2" strokeLinejoin="round" />
          <polygon points="24,19 20,9 29,15" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.4" />
          <polygon points="40,19 44,9 35,15" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.4" />
          {/* Glowing Blue Eyes */}
          <ellipse cx="26" cy="30" rx="3.8" ry="2.6" fill="#0284c7" />
          <ellipse cx="38" cy="30" rx="3.8" ry="2.6" fill="#0284c7" />
          <circle cx="26" cy="30" r="1.4" fill="#e0f2fe" />
          <circle cx="38" cy="30" r="1.4" fill="#e0f2fe" />
          {excited && <polygon points="32,1 35,7 41,9 35,11 32,17 29,11 23,9 29,7" fill="#38bdf8" />}
        </svg>
      );
    case 'dark_magician_hat':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="32" cy="54" rx="22" ry="6" fill="#a855f7" fillOpacity="0.45" />
          <path d="M8 46 Q32 55 56 46 Q32 39 8 46 Z" fill="#581c87" stroke="#f0abfc" strokeWidth="2.2" />
          <path d="M18 44 L29 10 L44 16 L38 26 L46 44 Z" fill="#6b21a8" stroke="#e879f9" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M20 40 Q32 45 44 40" stroke="#fbbf24" strokeWidth="3.2" strokeLinecap="round" />
          <polygon points="32,20 34,25 39,26 34,28 32,33 30,28 25,26 30,25" fill="#fef08a" />
          {excited && <circle cx="32" cy="26" r="12" stroke="#f0abfc" strokeWidth="1.5" strokeDasharray="3 3" />}
        </svg>
      );
    case 'kuriboh':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <defs>
            <radialGradient id="mateFurGlobal" cx="38%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="50%" stopColor="#b45309" />
              <stop offset="100%" stopColor="#451a03" />
            </radialGradient>
          </defs>
          <ellipse cx="32" cy="54" rx="20" ry="5" fill={accent} fillOpacity="0.4" />
          <path
            d="M32 10 L38 15 L46 13 L47 21 L54 26 L50 34 L54 41 L46 45 L43 52 L34 49 L26 52 L21 46 L12 42 L15 34 L10 27 L18 22 L19 14 L27 16 Z"
            fill="url(#mateFurGlobal)"
            stroke={excited ? '#fef08a' : '#f59e0b'}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse cx="25" cy="30" rx="4.2" ry={excited ? '5.2' : '4.5'} fill="#fef08a" />
          <ellipse cx="39" cy="30" rx="4.2" ry={excited ? '5.2' : '4.5'} fill="#fef08a" />
          <circle cx="25.8" cy="30" r="2.1" fill="#0f172a" />
          <circle cx="38.2" cy="30" r="2.1" fill="#0f172a" />
          <circle cx="26.8" cy="28.6" r="0.9" fill="#ffffff" />
          <circle cx="39.2" cy="28.6" r="0.9" fill="#ffffff" />
          {excited && (
            <polygon points="32,2 34,8 40,10 34,12 32,18 30,12 24,10 30,8" fill="#fef08a" />
          )}
        </svg>
      );
  }
}

/** 3D Metallic HUD & Filter Emblems (Replaces Remaining Stock Lucide Icons) */
export function YgoSettingsGearIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <path d="M24 5 L28 11 L35 9 L36 16 L43 19 L39 25 L43 31 L36 34 L35 41 L28 39 L24 45 L20 39 L13 41 L12 34 L5 31 L9 25 L5 19 L12 16 L13 9 L20 11 Z" fill="#1e293b" stroke="#fbbf24" strokeWidth="2.4" strokeLinejoin="round" />
      <circle cx="24" cy="25" r="7" fill="#020617" stroke="#fef08a" strokeWidth="2.2" />
      <polygon points="24,20 28,25 24,30 20,25" fill="#fbbf24" />
    </svg>
  );
}

export function YgoHomeGateIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <polygon points="24,5 43,21 38,21 38,41 10,41 10,21 5,21" fill="#1e293b" stroke="#fbbf24" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M19 41 V27 H29 V41" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.2" />
      <circle cx="24" cy="17" r="2.6" fill="#fef08a" />
    </svg>
  );
}

export function YgoRestartOrbIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="18" fill="#1e1b4b" fillOpacity="0.65" stroke="#fbbf24" strokeWidth="2.8" strokeDasharray="78 24" />
      <polygon points="10,10 20,12 14,21" fill="#fef08a" />
      <circle cx="24" cy="24" r="5" fill="#38bdf8" />
    </svg>
  );
}

export function YgoAudioWaveIcon({
  muted = false,
  className = 'w-4 h-4',
}: {
  muted?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <polygon points="7,18 16,18 26,9 26,39 16,30 7,30" fill={muted ? '#334155' : '#f59e0b'} stroke={muted ? '#64748b' : '#fef08a'} strokeWidth="2.2" strokeLinejoin="round" />
      {muted ? (
        <path d="M32 17 L43 31 M43 17 L32 31" stroke="#f43f5e" strokeWidth="3" strokeLinecap="round" />
      ) : (
        <path d="M32 16 Q38 24 32 32 M37 11 Q45 24 37 37" stroke="#38bdf8" strokeWidth="2.6" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function YgoMusicNoteCrestIcon({
  active = true,
  className = 'w-4 h-4',
}: {
  active?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <path d="M18 35 V13 L39 9 V31" stroke={active ? '#38bdf8' : '#64748b'} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="14" cy="36" r="5" fill={active ? '#fbbf24' : '#475569'} />
      <circle cx="35" cy="32" r="5" fill={active ? '#38bdf8' : '#475569'} />
    </svg>
  );
}

export function YgoDuelLogScrollIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <rect x="9" y="7" width="30" height="34" rx="4" fill="#1e293b" stroke="#fbbf24" strokeWidth="2.5" />
      <path d="M15 16 H33 M15 23 H33 M15 30 H27" stroke="#fef08a" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function YgoAutoDuelCoreIcon({
  active = false,
  className = 'w-4 h-4',
}: {
  active?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <polygon points="24,4 42,14 42,34 24,44 6,34 6,14" fill={active ? '#0284c7' : '#1e293b'} stroke={active ? '#fef08a' : '#38bdf8'} strokeWidth="2.6" />
      <circle cx="24" cy="24" r="7" fill={active ? '#fef08a' : '#38bdf8'} />
      <circle cx="24" cy="24" r="3" fill="#020617" />
    </svg>
  );
}

export function YgoMonsterSealIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <rect x="4" y="3" width="24" height="26" rx="3" fill="#9a3412" stroke="#fdba74" strokeWidth="2" />
      <polygon points="16,7 19,14 26,15 20.5,19.5 22,26 16,22.5 10,26 11.5,19.5 6,15 13,14" fill="#fef08a" />
    </svg>
  );
}

export function YgoSpellSealIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <rect x="4" y="3" width="24" height="26" rx="3" fill="#115e59" stroke="#5eead4" strokeWidth="2" />
      <polygon points="16,7 24,16 16,25 8,16" fill="#2dd4bf" stroke="#ccfbf1" strokeWidth="1.4" />
    </svg>
  );
}

export function YgoTrapSealIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden="true">
      <rect x="4" y="3" width="24" height="26" rx="3" fill="#831843" stroke="#f9a8d4" strokeWidth="2" />
      <circle cx="16" cy="16" r="6.5" stroke="#f472b6" strokeWidth="2.4" />
      <circle cx="16" cy="16" r="2.4" fill="#fdf2f8" />
    </svg>
  );
}

export function YgoQuizEyeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <polygon points="24,4 44,24 24,44 4,24" fill="#312e81" stroke="#fbbf24" strokeWidth="2.6" />
      <path d="M19 19 C19 14, 29 14, 29 19 C29 23, 24 23, 24 27" stroke="#fef08a" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="24" cy="33" r="2.4" fill="#fef08a" />
    </svg>
  );
}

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

/** ========================================================
 *  3D METALLIC YU-GI-OH! EMBLEM SUITE (Zero Stock Icons / Zero Emojis)
 *  ======================================================== */

/** 3D Golden Millennium Tablet / Star Chip Emblem (Anime Story Mode) */
export function YgoStoryScrollIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ygoStoryGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="48%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
        <linearGradient id="ygoStoryCore" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#451a03" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <path d="M12 10 L52 10 L56 18 L56 50 L48 58 L16 58 L8 50 L8 18 Z" fill="url(#ygoStoryGold)" stroke="#fef08a" strokeWidth="2.2" />
      <path d="M16 15 L48 15 L50 20 L50 47 L44 53 L20 53 L14 47 L14 20 Z" fill="url(#ygoStoryCore)" stroke="#fbbf24" strokeWidth="1.4" />
      <polygon points="32,19 36.2,29 47,30 38.8,36.8 41.4,47.5 32,41.6 22.6,47.5 25.2,36.8 17,30 27.8,29" fill="url(#ygoStoryGold)" stroke="#fef9c3" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="32" cy="34" r="3.5" fill="#fef9c3" />
    </svg>
  );
}

/** 3D Crossed Duelist Blades + Crystal Core (Casual / Free Duel & Battle) */
export function YgoDuelBladeIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ygoBladeSteel" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="45%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0369a1" />
        </linearGradient>
        <linearGradient id="ygoBladeGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      <path d="M10 10 L22 14 L50 42 L42 50 L14 22 Z" fill="url(#ygoBladeSteel)" stroke="#e0f2fe" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M54 10 L42 14 L14 42 L22 50 L50 22 Z" fill="url(#ygoBladeSteel)" stroke="#e0f2fe" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M10 44 L20 54 M54 44 L44 54" stroke="url(#ygoBladeGold)" strokeWidth="4.5" strokeLinecap="round" />
      <polygon points="32,20 42,32 32,44 22,32" fill="url(#ygoBladeGold)" stroke="#fef9c3" strokeWidth="1.8" />
      <polygon points="32,26 37,32 32,38 27,32" fill="#38bdf8" />
    </svg>
  );
}

/** 3D KaibaCorp Duel Network Link Globe (Online PvP) */
export function YgoPvpLinkIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ygoPvpGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#a7f3d0" />
          <stop offset="50%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#064e3b" />
        </linearGradient>
      </defs>
      <polygon points="32,5 55,18 55,46 32,59 9,46 9,18" fill="url(#ygoPvpGrad)" fillOpacity="0.28" stroke="#6ee7b7" strokeWidth="2.8" />
      <circle cx="32" cy="32" r="15" fill="#022c22" stroke="#34d399" strokeWidth="2.2" />
      <ellipse cx="32" cy="32" rx="7" ry="15" stroke="#6ee7b7" strokeWidth="1.8" />
      <path d="M17 32 H47 M20 24 H44 M20 40 H44" stroke="#34d399" strokeWidth="1.5" />
      <circle cx="32" cy="9" r="3.5" fill="#fef08a" />
      <circle cx="52" cy="44" r="3.5" fill="#fef08a" />
      <circle cx="12" cy="44" r="3.5" fill="#fef08a" />
    </svg>
  );
}

/** 3D Dual Duel Disk Clash Emblem (Local 1v1 Hotseat) */
export function YgoHotseatClashIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ygoVsPurple" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="50%" stopColor="#c026d3" />
          <stop offset="100%" stopColor="#4a044e" />
        </linearGradient>
      </defs>
      <polygon points="8,16 30,10 26,52 10,46" fill="url(#ygoVsPurple)" stroke="#f5d0fe" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="56,16 34,10 38,52 54,46" fill="#1e1b4b" stroke="#38bdf8" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="32,16 37,29 49,32 37,35 32,48 27,35 15,32 27,29" fill="#fef08a" stroke="#78350f" strokeWidth="1.4" />
    </svg>
  );
}

/** 3D Duel Academy Tri-Dorm Crest (Academy / Puzzles / Mentor Coach) */
export function YgoAcademyCrestIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ygoAcadRim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#a855f7" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
      </defs>
      <path d="M32 6 L54 15 V33 C54 46 44 54 32 59 C20 54 10 46 10 33 V15 Z" fill="#1e1b4b" stroke="url(#ygoAcadRim)" strokeWidth="3.2" strokeLinejoin="round" />
      <path d="M32 13 L46 19 V32 C46 41 40 47 32 51 C24 47 18 41 18 32 V19 Z" fill="#312e81" stroke="#c4b5fd" strokeWidth="1.4" />
      {/* 3 Dorm Bars: Obelisk Blue, Ra Yellow, Slifer Red */}
      <rect x="22" y="23" width="5" height="17" rx="1.5" fill="#38bdf8" />
      <rect x="29.5" y="19" width="5" height="24" rx="1.5" fill="#fbbf24" />
      <rect x="37" y="23" width="5" height="17" rx="1.5" fill="#f43f5e" />
    </svg>
  );
}

/** 3D Battle City Golden Millennium Cup Trophy (Replaces Trophy Emoji) */
export function YgoCupTrophyIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ygoCupGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="45%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
      </defs>
      <path d="M18 12 H46 V26 C46 35 40 41 32 42 C24 41 18 35 18 26 Z" fill="url(#ygoCupGold)" stroke="#fef08a" strokeWidth="2.2" />
      <path d="M18 16 H10 C10 26 14 31 19 31 M46 16 H54 C54 26 50 31 45 31" stroke="#fbbf24" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="28" y="41" width="8" height="9" fill="#d97706" />
      <path d="M20 50 H44 L47 56 H17 Z" fill="url(#ygoCupGold)" stroke="#fef08a" strokeWidth="1.8" strokeLinejoin="round" />
      <polygon points="32,17 34.4,23 41,23.6 36,27.8 37.5,34 32,30.6 26.5,34 28,27.8 23,23.6 29.6,23" fill="#fef9c3" />
    </svg>
  );
}

/** 3D Conquest Pharaoh Crown Crest */
export function YgoConquestFlagIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ygoCrownGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#c7d2fe" />
          <stop offset="50%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </linearGradient>
      </defs>
      <path d="M8 46 L14 18 L25 30 L32 12 L39 30 L50 18 L56 46 Z" fill="url(#ygoCrownGrad)" stroke="#fef08a" strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="10" y="46" width="44" height="7" rx="2" fill="#f59e0b" stroke="#fef9c3" strokeWidth="1.6" />
      <circle cx="32" cy="34" r="4" fill="#fef08a" />
    </svg>
  );
}

/** 3D Duel Links Dimensional World Gate Ring */
export function YgoWorldGateIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="ygoGateVortex" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="50%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#1e1b4b" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="26" fill="url(#ygoGateVortex)" fillOpacity="0.32" stroke="#fbbf24" strokeWidth="3.2" />
      <circle cx="32" cy="32" r="18" stroke="#38bdf8" strokeWidth="2.4" strokeDasharray="6 4" />
      <polygon points="32,12 37,27 52,32 37,37 32,52 27,37 12,32 27,27" fill="#fef08a" />
    </svg>
  );
}

/** 3D Golden Millennium Mission Seal (Replaces Award/Gift stock icons) */
export function YgoMissionEmblemIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <polygon points="32,6 54,18 54,46 32,58 10,46 10,18" fill="#065f46" stroke="#34d399" strokeWidth="3" />
      <polygon points="32,15 36.5,26.5 49,27.5 39.5,35.5 42.5,47.5 32,41 21.5,47.5 24.5,35.5 15,27.5 27.5,26.5" fill="#fef08a" />
    </svg>
  );
}

/** 3D Hologram Prism (Replaces Box icon for 3D Summon) */
export function YgoHologramCubeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
      <polygon points="32,6 56,19 32,32 8,19" fill="#fef08a" fillOpacity="0.85" stroke="#fde047" strokeWidth="2" />
      <polygon points="8,19 32,32 32,58 8,45" fill="#f59e0b" fillOpacity="0.65" stroke="#fbbf24" strokeWidth="2" />
      <polygon points="56,19 32,32 32,58 56,45" fill="#38bdf8" fillOpacity="0.55" stroke="#7dd3fc" strokeWidth="2" />
    </svg>
  );
}

/** 3D Glowing Golden Millennium Pointer Arrow (Replaces all hand/finger emojis in Tutorial!) */
export function YgoPointerArrowIcon({
  direction = 'down',
  className = 'w-7 h-7',
}: {
  direction?: 'down' | 'up' | 'right' | 'left';
  className?: string;
}) {
  const rot =
    direction === 'up'
      ? 'rotate-180'
      : direction === 'right'
        ? '-rotate-90'
        : direction === 'left'
          ? 'rotate-90'
          : '';
  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} ${rot}`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ygoArrowGold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="55%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      <path
        d="M23 6 H41 V30 H54 L32 58 L10 30 H23 Z"
        fill="url(#ygoArrowGold)"
        stroke="#fffbeb"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path d="M28 12 H36 V34 H43 L32 48 L21 34 H28 Z" fill="#fef08a" fillOpacity="0.55" />
    </svg>
  );
}

/** 3D Crimson Trap/Alert Seal (Replaces warning emojis) */
export function YgoWarningSealIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <polygon points="24,4 45,40 3,40" fill="#7f1d1d" stroke="#fbbf24" strokeWidth="3" strokeLinejoin="round" />
      <rect x="22" y="16" width="4" height="12" rx="1.5" fill="#fef08a" />
      <circle cx="24" cy="33" r="2.4" fill="#fef08a" />
    </svg>
  );
}

/** 3D Millennium Light Crystal (Replaces lightbulb/spark/target emojis) */
export function YgoHintSparkIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
      <polygon points="24,3 30,18 45,24 30,30 24,45 18,30 3,24 18,18" fill="#fbbf24" stroke="#fef9c3" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="24" cy="24" r="5" fill="#ffffff" />
    </svg>
  );
}

/** Custom 3D Era Crest for Each of the 8 Yu-Gi-Oh! Worlds */
export function YgoEraCrest({
  era,
  className = 'w-6 h-6',
}: {
  era: 'DM' | 'GX' | '5DS' | 'ZEXAL' | 'ARCV' | 'VRAINS' | 'SEVENS' | 'GORUSH';
  className?: string;
}) {
  switch (era) {
    case 'DM':
      return <MillenniumPuzzleIcon className={className} />;
    case 'GX':
      return <YgoAcademyCrestIcon className={className} />;
    case '5DS':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#064e3b" stroke="#6ee7b7" strokeWidth="3" />
          <circle cx="32" cy="32" r="14" stroke="#fef08a" strokeWidth="2.6" />
          <polygon points="32,12 36,28 52,32 36,36 32,52 28,36 12,32 28,28" fill="#a7f3d0" />
        </svg>
      );
    case 'ZEXAL':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#1e1b4b" stroke="#c084fc" strokeWidth="3" />
          <circle cx="32" cy="32" r="12" fill="#020617" stroke="#fbbf24" strokeWidth="3" />
          <circle cx="32" cy="32" r="5" fill="#fef08a" />
          <circle cx="17" cy="20" r="4" fill="#38bdf8" />
          <circle cx="47" cy="44" r="4" fill="#f43f5e" />
        </svg>
      );
    case 'ARCV':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <line x1="32" y1="6" x2="32" y2="24" stroke="#fef08a" strokeWidth="3" />
          <polygon points="32,20 50,36 32,56 14,36" fill="#be123c" stroke="#fda4af" strokeWidth="2.6" />
          <polygon points="32,26 42,36 32,48 22,36" fill="#34d399" />
        </svg>
      );
    case 'VRAINS':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <polygon points="32,6 54,19 54,45 32,58 10,45 10,19" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="3" />
          <polygon points="32,16 45,24 45,40 32,48 19,40 19,24" fill="#0284c7" stroke="#bae6fd" strokeWidth="2" />
          <circle cx="32" cy="32" r="5" fill="#fef08a" />
        </svg>
      );
    case 'SEVENS':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#7c2d12" stroke="#fbbf24" strokeWidth="3" />
          <path d="M18 20 H46 L27 48" stroke="#fef08a" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'GORUSH':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#083344" stroke="#22d3ee" strokeWidth="3" />
          <path d="M14 40 Q32 10 50 40 Q32 30 14 40 Z" fill="#67e8f9" stroke="#fef08a" strokeWidth="2" />
          <circle cx="32" cy="24" r="4.5" fill="#fef08a" />
        </svg>
      );
  }
}

const ATTRIBUTE_VISUALS: Record<
  Attribute,
  { bg: string; ring: string; label: string; glyph: string }
> = {
  DARK: { bg: 'from-purple-700 via-fuchsia-950 to-slate-950', ring: 'border-purple-300/80', label: 'DARK', glyph: 'D' },
  LIGHT: { bg: 'from-amber-200 via-yellow-500 to-amber-700', ring: 'border-yellow-100', label: 'LIGHT', glyph: 'L' },
  FIRE: { bg: 'from-orange-400 via-red-600 to-rose-950', ring: 'border-orange-200', label: 'FIRE', glyph: 'F' },
  WATER: { bg: 'from-cyan-300 via-sky-600 to-blue-950', ring: 'border-cyan-200', label: 'WATER', glyph: 'W' },
  EARTH: { bg: 'from-amber-500 via-yellow-800 to-stone-950', ring: 'border-amber-300', label: 'EARTH', glyph: 'E' },
  WIND: { bg: 'from-emerald-300 via-emerald-600 to-teal-950', ring: 'border-emerald-200', label: 'WIND', glyph: 'N' },
  DIVINE: { bg: 'from-yellow-200 via-amber-500 to-red-800', ring: 'border-yellow-100', label: 'DIVINE', glyph: 'V' },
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
