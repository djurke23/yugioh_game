import { create } from 'zustand';
import type { CharacterId, FormatId } from '@yugioh/shared';
import type {
  CardSleeveId,
  DuelMatThemeId,
  DuelMateId,
} from '../components/YgoIcons';
import type { DuelWorldId } from '../data/duelWorlds';

export type AnimationSpeed = 'normal' | 'fast';
export type PreferredCharacter = CharacterId;
export type ChainPromptMode = 'AUTO' | 'ALWAYS' | 'OFF';
export type GraphicsQuality = 'high' | 'eco';
export type AvatarFrameId =
  | 'millennium_gold'
  | 'kaiba_cyan'
  | 'shadow_purple'
  | 'kog_crimson';

export const AVATAR_FRAMES: Record<
  AvatarFrameId,
  { name: string; subtitle: string; gradient: string; glow: string; badge: string }
> = {
  millennium_gold: {
    name: 'Millennium Gold',
    subtitle: 'Faraonski zlatni okvir',
    gradient: 'linear-gradient(135deg, #fef08a 0%, #f59e0b 55%, #78350f 100%)',
    glow: '0 0 18px rgba(251, 191, 36, 0.55)',
    badge: 'CLASSIC',
  },
  kaiba_cyan: {
    name: 'KaibaCorp Cyber',
    subtitle: 'Hologramski plavi okvir',
    gradient: 'linear-gradient(135deg, #e0f2fe 0%, #38bdf8 52%, #0c4a6e 100%)',
    glow: '0 0 18px rgba(56, 189, 248, 0.6)',
    badge: 'CYBER',
  },
  shadow_purple: {
    name: 'Shadow Realm',
    subtitle: 'Tamna ljubičasta aura',
    gradient: 'linear-gradient(135deg, #f3e8ff 0%, #a855f7 52%, #3b0764 100%)',
    glow: '0 0 20px rgba(168, 85, 247, 0.65)',
    badge: 'ELITE',
  },
  kog_crimson: {
    name: 'King of Games',
    subtitle: 'Šampionski rubin & zlato',
    gradient: 'linear-gradient(135deg, #fef08a 0%, #f43f5e 52%, #4c0519 100%)',
    glow: '0 0 22px rgba(244, 63, 94, 0.72)',
    badge: 'KOG',
  },
};

function normalizeCharacter(val: unknown): CharacterId {
  if (typeof val !== 'string') return 'yugi';
  const lower = val.toLowerCase();
  const valid: CharacterId[] = [
    'yugi',
    'kaiba',
    'joey',
    'mai',
    'pegasus',
    'marik',
    'jaden',
    'zane',
    'yusei',
    'yuma',
    'yuya',
    'yusaku',
    'yuga',
    'yudias',
    'jack',
    'kite',
    'revolver',
    'bakura',
    'dartz',
    'ishizu',
    'jesse',
    'akiza',
    'tea',
    'weevil',
    'rex',
    'mako',
    'keith',
    'odion',
    'paradox',
    'mokuba',
    'espa',
    'tristan',
    'solomon',
    'duke',
    'bonz',
    'arkana',
    'lumis_umbra',
    'rebecca',
  ];
  return (valid.includes(lower as CharacterId) ? lower : 'yugi') as CharacterId;
}

interface SettingsState {
  hasCompletedOnboarding: boolean;
  duelistName: string;
  sfxEnabled: boolean;
  sfxVolume: number;
  bgmEnabled: boolean;
  bgmVolume: number;
  voiceCalloutsEnabled: boolean;
  hapticsEnabled: boolean;
  animationSpeed: AnimationSpeed;
  defaultFormat: FormatId;
  preferredCharacter: PreferredCharacter;
  dragToPlayEnabled: boolean;
  showHints: boolean;
  duelMatTheme: DuelMatThemeId;
  cardSleeve: CardSleeveId;
  avatarFrame: AvatarFrameId;
  duelMate: DuelMateId;
  activeWorld: DuelWorldId;
  chainPromptMode: ChainPromptMode;
  confirmEndPhase: boolean;
  board3dEnabled: boolean;
  graphicsQuality: GraphicsQuality;

  completeOnboarding: (character?: PreferredCharacter | 'YUGI' | 'KAIBA') => void;
  resetOnboarding: () => void;
  setDuelistName: (name: string) => void;
  setSfxEnabled: (enabled: boolean) => void;
  setSfxVolume: (volume: number) => void;
  setBgmEnabled: (enabled: boolean) => void;
  setBgmVolume: (volume: number) => void;
  setVoiceCalloutsEnabled: (enabled: boolean) => void;
  setHapticsEnabled: (enabled: boolean) => void;
  setAnimationSpeed: (speed: AnimationSpeed) => void;
  setDefaultFormat: (format: FormatId) => void;
  setPreferredCharacter: (character: PreferredCharacter | 'YUGI' | 'KAIBA') => void;
  setDragToPlayEnabled: (enabled: boolean) => void;
  setShowHints: (show: boolean) => void;
  setDuelMatTheme: (theme: DuelMatThemeId) => void;
  setCardSleeve: (sleeve: CardSleeveId) => void;
  setAvatarFrame: (frame: AvatarFrameId) => void;
  setDuelMate: (mate: DuelMateId) => void;
  setActiveWorld: (world: DuelWorldId) => void;
  setChainPromptMode: (mode: ChainPromptMode) => void;
  setConfirmEndPhase: (confirm: boolean) => void;
  setBoard3dEnabled: (enabled: boolean) => void;
  setGraphicsQuality: (quality: GraphicsQuality) => void;
}

const STORAGE_KEY = 'yugioh_dm_settings_v1';

type PersistedFields = Pick<
  SettingsState,
  | 'hasCompletedOnboarding'
  | 'duelistName'
  | 'sfxEnabled'
  | 'sfxVolume'
  | 'bgmEnabled'
  | 'bgmVolume'
  | 'voiceCalloutsEnabled'
  | 'hapticsEnabled'
  | 'animationSpeed'
  | 'defaultFormat'
  | 'preferredCharacter'
  | 'dragToPlayEnabled'
  | 'showHints'
  | 'duelMatTheme'
  | 'cardSleeve'
  | 'avatarFrame'
  | 'duelMate'
  | 'activeWorld'
  | 'chainPromptMode'
  | 'confirmEndPhase'
  | 'board3dEnabled'
  | 'graphicsQuality'
>;

const DEFAULTS: PersistedFields = {
  hasCompletedOnboarding: false,
  duelistName: 'Duelista',
  sfxEnabled: true,
  sfxVolume: 0.75,
  bgmEnabled: true,
  bgmVolume: 0.35,
  voiceCalloutsEnabled: true,
  hapticsEnabled: true,
  animationSpeed: 'normal',
  defaultFormat: 'CLASSIC_DM',
  preferredCharacter: 'yugi',
  dragToPlayEnabled: true,
  showHints: true,
  duelMatTheme: 'millennium_gold',
  cardSleeve: 'millennium',
  avatarFrame: 'millennium_gold',
  duelMate: 'kuriboh',
  activeWorld: 'DM',
  chainPromptMode: 'AUTO',
  confirmEndPhase: true,
  board3dEnabled: true,
  graphicsQuality: 'high',
};

function loadInitial(): PersistedFields {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<PersistedFields> & {
      preferredCharacter?: unknown;
    };
    return {
      ...DEFAULTS,
      ...parsed,
      preferredCharacter: normalizeCharacter(parsed.preferredCharacter),
    };
  } catch {
    return DEFAULTS;
  }
}

function save(state: PersistedFields): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function persistFrom(s: SettingsState): void {
  save({
    hasCompletedOnboarding: s.hasCompletedOnboarding,
    duelistName: s.duelistName,
    sfxEnabled: s.sfxEnabled,
    sfxVolume: s.sfxVolume,
    bgmEnabled: s.bgmEnabled,
    bgmVolume: s.bgmVolume,
    voiceCalloutsEnabled: s.voiceCalloutsEnabled,
    hapticsEnabled: s.hapticsEnabled,
    animationSpeed: s.animationSpeed,
    defaultFormat: s.defaultFormat,
    preferredCharacter: s.preferredCharacter,
    dragToPlayEnabled: s.dragToPlayEnabled,
    showHints: s.showHints,
    duelMatTheme: s.duelMatTheme,
    cardSleeve: s.cardSleeve,
    avatarFrame: s.avatarFrame,
    duelMate: s.duelMate,
    activeWorld: s.activeWorld,
    chainPromptMode: s.chainPromptMode,
    confirmEndPhase: s.confirmEndPhase,
    board3dEnabled: s.board3dEnabled,
    graphicsQuality: s.graphicsQuality,
  });
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...loadInitial(),

  completeOnboarding: (character) => {
    set((s) => ({
      hasCompletedOnboarding: true,
      preferredCharacter: character
        ? normalizeCharacter(character)
        : s.preferredCharacter,
    }));
    persistFrom(get());
  },
  resetOnboarding: () => {
    set({ hasCompletedOnboarding: false });
    persistFrom(get());
  },
  setDuelistName: (duelistName) => {
    set({ duelistName: duelistName.slice(0, 20) || 'Duelista' });
    persistFrom(get());
  },
  setSfxEnabled: (sfxEnabled) => {
    set({ sfxEnabled });
    persistFrom(get());
  },
  setSfxVolume: (sfxVolume) => {
    set({ sfxVolume: Math.max(0, Math.min(1, sfxVolume)) });
    persistFrom(get());
  },
  setBgmEnabled: (bgmEnabled) => {
    set({ bgmEnabled });
    persistFrom(get());
  },
  setBgmVolume: (bgmVolume) => {
    set({ bgmVolume: Math.max(0, Math.min(1, bgmVolume)) });
    persistFrom(get());
  },
  setVoiceCalloutsEnabled: (voiceCalloutsEnabled) => {
    set({ voiceCalloutsEnabled });
    persistFrom(get());
  },
  setHapticsEnabled: (hapticsEnabled) => {
    set({ hapticsEnabled });
    persistFrom(get());
  },
  setAnimationSpeed: (animationSpeed) => {
    set({ animationSpeed });
    persistFrom(get());
  },
  setDefaultFormat: (defaultFormat) => {
    set({ defaultFormat });
    persistFrom(get());
  },
  setPreferredCharacter: (preferredCharacter) => {
    set({ preferredCharacter: normalizeCharacter(preferredCharacter) });
    persistFrom(get());
  },
  setDragToPlayEnabled: (dragToPlayEnabled) => {
    set({ dragToPlayEnabled });
    persistFrom(get());
  },
  setShowHints: (showHints) => {
    set({ showHints });
    persistFrom(get());
  },
  setDuelMatTheme: (duelMatTheme) => {
    set({ duelMatTheme });
    persistFrom(get());
  },
  setCardSleeve: (cardSleeve) => {
    set({ cardSleeve });
    persistFrom(get());
  },
  setAvatarFrame: (avatarFrame) => {
    set({ avatarFrame });
    persistFrom(get());
  },
  setDuelMate: (duelMate) => {
    set({ duelMate });
    persistFrom(get());
  },
  setActiveWorld: (activeWorld) => {
    set({ activeWorld });
    persistFrom(get());
  },
  setChainPromptMode: (chainPromptMode) => {
    set({ chainPromptMode });
    persistFrom(get());
  },
  setConfirmEndPhase: (confirmEndPhase) => {
    set({ confirmEndPhase });
    persistFrom(get());
  },
  setBoard3dEnabled: (board3dEnabled) => {
    set({ board3dEnabled });
    persistFrom(get());
  },
  setGraphicsQuality: (graphicsQuality) => {
    set({ graphicsQuality });
    persistFrom(get());
  },
}));
