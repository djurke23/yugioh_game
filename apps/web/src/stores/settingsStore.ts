import { create } from 'zustand';
import type { FormatId } from '@yugioh/shared';

export type AnimationSpeed = 'normal' | 'fast';
export type PreferredCharacter = 'YUGI' | 'KAIBA';

interface SettingsState {
  hasCompletedOnboarding: boolean;
  sfxEnabled: boolean;
  animationSpeed: AnimationSpeed;
  defaultFormat: FormatId;
  preferredCharacter: PreferredCharacter;
  dragToPlayEnabled: boolean;
  showHints: boolean;

  completeOnboarding: (character?: PreferredCharacter) => void;
  resetOnboarding: () => void;
  setSfxEnabled: (enabled: boolean) => void;
  setAnimationSpeed: (speed: AnimationSpeed) => void;
  setDefaultFormat: (format: FormatId) => void;
  setPreferredCharacter: (character: PreferredCharacter) => void;
  setDragToPlayEnabled: (enabled: boolean) => void;
  setShowHints: (show: boolean) => void;
}

const STORAGE_KEY = 'yugioh_dm_settings_v1';

type PersistedFields = Pick<
  SettingsState,
  | 'hasCompletedOnboarding'
  | 'sfxEnabled'
  | 'animationSpeed'
  | 'defaultFormat'
  | 'preferredCharacter'
  | 'dragToPlayEnabled'
  | 'showHints'
>;

const DEFAULTS: PersistedFields = {
  hasCompletedOnboarding: false,
  sfxEnabled: true,
  animationSpeed: 'normal',
  defaultFormat: 'CLASSIC_DM',
  preferredCharacter: 'YUGI',
  dragToPlayEnabled: true,
  showHints: true,
};

function loadInitial(): PersistedFields {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<PersistedFields>;
    return { ...DEFAULTS, ...parsed };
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
    sfxEnabled: s.sfxEnabled,
    animationSpeed: s.animationSpeed,
    defaultFormat: s.defaultFormat,
    preferredCharacter: s.preferredCharacter,
    dragToPlayEnabled: s.dragToPlayEnabled,
    showHints: s.showHints,
  });
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...loadInitial(),

  completeOnboarding: (character) => {
    set((s) => ({
      hasCompletedOnboarding: true,
      preferredCharacter: character ?? s.preferredCharacter,
    }));
    persistFrom(get());
  },
  resetOnboarding: () => {
    set({ hasCompletedOnboarding: false });
    persistFrom(get());
  },
  setSfxEnabled: (sfxEnabled) => {
    set({ sfxEnabled });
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
    set({ preferredCharacter });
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
}));
