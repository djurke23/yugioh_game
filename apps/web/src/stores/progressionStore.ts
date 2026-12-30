import { create } from 'zustand';
import {
  CHARACTERS,
  type BoosterPackPoolItem,
  type CampaignStage,
  type CharacterId,
} from '@yugioh/shared';

const STORAGE_KEY = 'yugioh_dm_progression_v1';

export interface StageClaimResult {
  gold: number;
  gems: number;
  xp: number;
  unlockedCharacter?: CharacterId;
  leveledUpTo?: number;
}

export interface MatchHistoryRecord {
  id: string;
  mode: string;
  formatId: string;
  playerCharacter: string;
  opponentName: string;
  result: 'WIN' | 'LOSS';
  turns: number;
  reason?: string;
  timestamp: number;
}

interface PersistedProgression {
  gold: number;
  gems: number;
  unlockedCharacters: CharacterId[];
  characterXp: Record<CharacterId, number>;
  clearedStoryStages: string[];
  clearedConquestStages: string[];
  ownedCards: Record<number, number>;
  packsOpened: number;
  wins: number;
  losses: number;
  matchHistory: MatchHistoryRecord[];
}

const DEFAULT_PROGRESSION: PersistedProgression = {
  gold: 1500,
  gems: 200,
  unlockedCharacters: ['yugi', 'kaiba', 'jaden', 'zane', 'yusei'],
  characterXp: {
    yugi: 0,
    kaiba: 0,
    joey: 0,
    mai: 0,
    pegasus: 0,
    marik: 0,
    jaden: 0,
    zane: 0,
    yusei: 0,
  },
  clearedStoryStages: [],
  clearedConquestStages: [],
  ownedCards: {},
  packsOpened: 0,
  wins: 0,
  losses: 0,
  matchHistory: [],
};

export function getCharacterLevel(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
} {
  // Thresholds: Lv1=0, Lv2=100, Lv3=250 (unlocks 2nd Skill!), Lv4=450, Lv5=700...
  const thresholds = [0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700];
  let level = 1;
  for (let i = 1; i < thresholds.length; i++) {
    if (xp >= thresholds[i]) level = i + 1;
    else break;
  }
  const base = thresholds[level - 1] ?? 0;
  const next = thresholds[level] ?? base + 500;
  return {
    level,
    currentLevelXp: xp - base,
    nextLevelXp: next - base,
  };
}

function loadProgression(): PersistedProgression {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESSION;
    const parsed = JSON.parse(raw) as Partial<PersistedProgression>;
    const unlocked = Array.from(
      new Set([
        ...(parsed.unlockedCharacters ?? ['yugi', 'kaiba']),
        'jaden',
        'zane',
        'yusei',
      ]),
    ) as CharacterId[];
    return {
      ...DEFAULT_PROGRESSION,
      ...parsed,
      unlockedCharacters: unlocked,
      characterXp: {
        ...DEFAULT_PROGRESSION.characterXp,
        ...(parsed.characterXp ?? {}),
      },
      matchHistory: parsed.matchHistory ?? [],
    };
  } catch {
    return DEFAULT_PROGRESSION;
  }
}

function saveProgression(p: PersistedProgression): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore storage errors
  }
}

interface ProgressionStore extends PersistedProgression {
  claimStageVictory: (
    stage: CampaignStage,
    mode: 'ANIME_STORY' | 'CONQUEST',
    characterId: CharacterId,
  ) => StageClaimResult;
  buyPackAndRecord: (
    currency: 'GOLD' | 'GEMS',
    cost: number,
    pulled: BoosterPackPoolItem[],
  ) => boolean;
  unlockCharacterWithGold: (characterId: CharacterId) => boolean;
  addRewardCurrency: (gold: number, gems: number) => void;
  recordMatch: (entry: Omit<MatchHistoryRecord, 'id' | 'timestamp'>) => void;
  hydrateFromCloud: (partial: Partial<PersistedProgression>) => void;
}

export const useProgressionStore = create<ProgressionStore>((set, get) => {
  const persist = () => {
    const s = get();
    saveProgression({
      gold: s.gold,
      gems: s.gems,
      unlockedCharacters: s.unlockedCharacters,
      characterXp: s.characterXp,
      clearedStoryStages: s.clearedStoryStages,
      clearedConquestStages: s.clearedConquestStages,
      ownedCards: s.ownedCards,
      packsOpened: s.packsOpened,
      wins: s.wins,
      losses: s.losses,
      matchHistory: s.matchHistory,
    });
  };

  return {
    ...loadProgression(),

    claimStageVictory: (stage, mode, characterId) => {
      const s = get();
      const alreadyCleared =
        mode === 'ANIME_STORY'
          ? s.clearedStoryStages.includes(stage.id)
          : s.clearedConquestStages.includes(stage.id);

      // Repeat clears still grant 60% Gold/XP so Conquest farming feels rewarding!
      const mult = alreadyCleared ? 0.6 : 1;
      const goldGain = Math.round(stage.rewards.gold * mult);
      const gemsGain = alreadyCleared
        ? Math.round(stage.rewards.gems * 0.35)
        : stage.rewards.gems;
      const xpGain = Math.round(stage.rewards.xp * mult);

      const prevXp = s.characterXp[characterId] ?? 0;
      const prevLevel = getCharacterLevel(prevXp).level;
      const nextXp = prevXp + xpGain;
      const nextLevel = getCharacterLevel(nextXp).level;

      let unlockedCharacter: CharacterId | undefined;
      const nextUnlocked = [...s.unlockedCharacters];
      if (
        stage.rewards.unlockCharacterId &&
        !nextUnlocked.includes(stage.rewards.unlockCharacterId)
      ) {
        nextUnlocked.push(stage.rewards.unlockCharacterId);
        unlockedCharacter = stage.rewards.unlockCharacterId;
      }

      const nextStory =
        mode === 'ANIME_STORY' && !s.clearedStoryStages.includes(stage.id)
          ? [...s.clearedStoryStages, stage.id]
          : s.clearedStoryStages;
      const nextConquest =
        mode === 'CONQUEST' && !s.clearedConquestStages.includes(stage.id)
          ? [...s.clearedConquestStages, stage.id]
          : s.clearedConquestStages;

      set({
        gold: s.gold + goldGain,
        gems: s.gems + gemsGain,
        unlockedCharacters: nextUnlocked,
        characterXp: { ...s.characterXp, [characterId]: nextXp },
        clearedStoryStages: nextStory,
        clearedConquestStages: nextConquest,
      });
      persist();

      return {
        gold: goldGain,
        gems: gemsGain,
        xp: xpGain,
        unlockedCharacter,
        leveledUpTo: nextLevel > prevLevel ? nextLevel : undefined,
      };
    },

    buyPackAndRecord: (currency, cost, pulled) => {
      const s = get();
      if (currency === 'GOLD' && s.gold < cost) return false;
      if (currency === 'GEMS' && s.gems < cost) return false;

      const nextOwned = { ...s.ownedCards };
      for (const item of pulled) {
        nextOwned[item.cardId] = (nextOwned[item.cardId] ?? 0) + 1;
      }

      set({
        gold: currency === 'GOLD' ? s.gold - cost : s.gold,
        gems: currency === 'GEMS' ? s.gems - cost : s.gems,
        ownedCards: nextOwned,
        packsOpened: s.packsOpened + 1,
      });
      persist();
      return true;
    },

    unlockCharacterWithGold: (characterId) => {
      const s = get();
      if (s.unlockedCharacters.includes(characterId)) return true;
      const cost = CHARACTERS[characterId].unlockCostGold;
      if (s.gold < cost) return false;
      set({
        gold: s.gold - cost,
        unlockedCharacters: [...s.unlockedCharacters, characterId],
      });
      persist();
      return true;
    },

    addRewardCurrency: (goldAdd, gemsAdd) => {
      const s = get();
      set({ gold: s.gold + goldAdd, gems: s.gems + gemsAdd });
      persist();
    },

    recordMatch: (entry) => {
      const s = get();
      const record: MatchHistoryRecord = {
        ...entry,
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
      };
      set({
        wins: entry.result === 'WIN' ? s.wins + 1 : s.wins,
        losses: entry.result === 'LOSS' ? s.losses + 1 : s.losses,
        matchHistory: [record, ...s.matchHistory].slice(0, 30),
      });
      persist();
    },

    hydrateFromCloud: (partial) => {
      set((s) => ({
        ...s,
        ...partial,
        characterXp: {
          ...s.characterXp,
          ...(partial.characterXp ?? {}),
        },
      }));
      persist();
    },
  };
});
