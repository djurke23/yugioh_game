import { create } from 'zustand';
import {
  CHARACTERS,
  findSecretPacksForCard,
  rollCardFinish,
  type BoosterPackPoolItem,
  type CampaignStage,
  type CardFinish,
  type CharacterId,
  type DuelPuzzleDefinition,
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

export interface RankTierInfo {
  id: 'ROOKIE' | 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'LEGEND' | 'KOG';
  label: string;
  minWins: number;
  nextWins: number | null;
  color: string;
  gemsReward: number;
}

export const RANK_TIERS: RankTierInfo[] = [
  { id: 'ROOKIE', label: 'Rookie', minWins: 0, nextWins: 2, color: '#94a3b8', gemsReward: 0 },
  { id: 'BRONZE', label: 'Bronze', minWins: 2, nextWins: 5, color: '#d97706', gemsReward: 50 },
  { id: 'SILVER', label: 'Silver', minWins: 5, nextWins: 9, color: '#cbd5e1', gemsReward: 75 },
  { id: 'GOLD', label: 'Gold', minWins: 9, nextWins: 14, color: '#fbbf24', gemsReward: 100 },
  { id: 'PLATINUM', label: 'Platinum', minWins: 14, nextWins: 20, color: '#38bdf8', gemsReward: 150 },
  { id: 'LEGEND', label: 'Legend', minWins: 20, nextWins: 28, color: '#c084fc', gemsReward: 200 },
  { id: 'KOG', label: 'King of Games', minWins: 28, nextWins: null, color: '#f43f5e', gemsReward: 350 },
];

export function getRankInfo(wins: number): RankTierInfo {
  let current = RANK_TIERS[0];
  for (const t of RANK_TIERS) {
    if (wins >= t.minWins) current = t;
    else break;
  }
  return current;
}

interface PersistedProgression {
  gold: number;
  gems: number;
  craftPoints: number;
  unlockedCharacters: CharacterId[];
  characterXp: Record<CharacterId, number>;
  clearedStoryStages: string[];
  clearedConquestStages: string[];
  clearedPuzzles: string[];
  ownedCards: Record<number, number>;
  /** Highest obtained finish per card ID (NORMAL / GLOSSY / ROYAL) */
  cardFinishes: Record<number, CardFinish>;
  /** Pity counter towards guaranteed Ultra Rare (0..9 -> 10th pack guarantees UR!) */
  packPity: number;
  /** Active Master Duel Secret Packs mapped to expiry timestamp (24h unlock) */
  secretPackExpiries: Record<string, number>;
  /** Claimed Collection Album era milestone IDs (e.g. "DM_25", "GX_50") */
  claimedAlbumMilestones: string[];
  /** Royal Finish Upgrade Tickets (earned via Duel Pass & Shadow Raid Boss!) */
  royalTickets: number;
  packsOpened: number;
  wins: number;
  losses: number;
  matchHistory: MatchHistoryRecord[];
}

const DEFAULT_PROGRESSION: PersistedProgression = {
  gold: 1500,
  gems: 200,
  craftPoints: 120,
  unlockedCharacters: [
    'yugi',
    'kaiba',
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
  ],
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
    yuma: 0,
    yuya: 0,
    yusaku: 0,
    yuga: 0,
    yudias: 0,
    jack: 0,
    kite: 0,
    revolver: 0,
    bakura: 0,
    dartz: 0,
    ishizu: 0,
    jesse: 0,
    akiza: 0,
    tea: 0,
    weevil: 0,
    rex: 0,
    mako: 0,
    keith: 0,
    odion: 0,
    paradox: 0,
    mokuba: 0,
    espa: 0,
    tristan: 0,
    solomon: 0,
    duke: 0,
    bonz: 0,
    arkana: 0,
    lumis_umbra: 0,
    rebecca: 0,
  },
  clearedStoryStages: [],
  clearedConquestStages: [],
  clearedPuzzles: [],
  ownedCards: {},
  cardFinishes: {},
  packPity: 0,
  secretPackExpiries: {},
  claimedAlbumMilestones: [],
  royalTickets: 1,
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
      cardFinishes: parsed.cardFinishes ?? {},
      packPity: parsed.packPity ?? 0,
      secretPackExpiries: parsed.secretPackExpiries ?? {},
      claimedAlbumMilestones: parsed.claimedAlbumMilestones ?? [],
      royalTickets: parsed.royalTickets ?? 1,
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
  claimPuzzleVictory: (puzzle: DuelPuzzleDefinition) => StageClaimResult;
  buyPackAndRecord: (
    currency: 'GOLD' | 'GEMS',
    cost: number,
    pulled: BoosterPackPoolItem[],
    packCount?: number,
    nextPity?: number,
  ) => { ok: boolean; unlockedSecretIds: string[] };
  unlockCharacterWithGold: (characterId: CharacterId) => boolean;
  addRewardCurrency: (gold: number, gems: number, cp?: number) => void;
  dismantleExcessCards: () => { cardsDismantled: number; cpGained: number };
  craftCard: (
    cardId: number,
    costCp?: number,
  ) => { ok: boolean; finish?: CardFinish; unlockedSecretIds: string[] };
  claimAlbumMilestone: (milestoneKey: string, gemsReward: number) => boolean;
  addRoyalTickets: (count: number) => void;
  upgradeCardFinish: (
    cardId: number,
    target: 'GLOSSY' | 'ROYAL',
    useTicket?: boolean,
  ) => boolean;
  recordMatch: (entry: Omit<MatchHistoryRecord, 'id' | 'timestamp'>) => void;
  hydrateFromCloud: (partial: Partial<PersistedProgression>) => void;
}

export const useProgressionStore = create<ProgressionStore>((set, get) => {
  const persist = () => {
    const s = get();
    saveProgression({
      gold: s.gold,
      gems: s.gems,
      craftPoints: s.craftPoints,
      unlockedCharacters: s.unlockedCharacters,
      characterXp: s.characterXp,
      clearedStoryStages: s.clearedStoryStages,
      clearedConquestStages: s.clearedConquestStages,
      clearedPuzzles: s.clearedPuzzles,
      ownedCards: s.ownedCards,
      cardFinishes: s.cardFinishes,
      packPity: s.packPity,
      secretPackExpiries: s.secretPackExpiries,
      claimedAlbumMilestones: s.claimedAlbumMilestones,
      royalTickets: s.royalTickets,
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

    claimPuzzleVictory: (puzzle) => {
      const s = get();
      const already = s.clearedPuzzles.includes(puzzle.id);
      const goldGain = already ? Math.round(puzzle.rewards.gold * 0.25) : puzzle.rewards.gold;
      const gemsGain = already ? 0 : puzzle.rewards.gems;
      const nextCleared = already
        ? s.clearedPuzzles
        : [...s.clearedPuzzles, puzzle.id];
      set({
        gold: s.gold + goldGain,
        gems: s.gems + gemsGain,
        clearedPuzzles: nextCleared,
      });
      persist();
      return { gold: goldGain, gems: gemsGain, xp: 40 };
    },

    buyPackAndRecord: (currency, cost, pulled, packCount = 1, nextPity) => {
      const s = get();
      if (currency === 'GOLD' && s.gold < cost) return { ok: false, unlockedSecretIds: [] };
      if (currency === 'GEMS' && s.gems < cost) return { ok: false, unlockedSecretIds: [] };

      const FINISH_RANK: Record<CardFinish, number> = { NORMAL: 0, GLOSSY: 1, ROYAL: 2 };
      const nextOwned = { ...s.ownedCards };
      const nextFinishes = { ...s.cardFinishes };
      const nextSecrets = { ...s.secretPackExpiries };
      const unlockedSecretIds: string[] = [];
      const now = Date.now();
      const expiry24h = now + 24 * 60 * 60 * 1000;

      for (const item of pulled) {
        nextOwned[item.cardId] = (nextOwned[item.cardId] ?? 0) + 1;
        const fin = item.finish ?? 'NORMAL';
        const curFin = nextFinishes[item.cardId] ?? 'NORMAL';
        if (FINISH_RANK[fin] > FINISH_RANK[curFin]) {
          nextFinishes[item.cardId] = fin;
        }
        if (item.rarity === 'ULTRA_RARE' || item.rarity === 'SUPER_RARE') {
          for (const sp of findSecretPacksForCard(item.cardId)) {
            if ((nextSecrets[sp.id] ?? 0) < now) {
              unlockedSecretIds.push(sp.id);
            }
            nextSecrets[sp.id] = expiry24h;
          }
        }
      }

      const gotUr = pulled.some((p) => p.rarity === 'ULTRA_RARE');
      const resolvedPity =
        nextPity !== undefined ? nextPity : gotUr ? 0 : Math.min(9, s.packPity + packCount);

      set({
        gold: currency === 'GOLD' ? s.gold - cost : s.gold,
        gems: currency === 'GEMS' ? s.gems - cost : s.gems,
        ownedCards: nextOwned,
        cardFinishes: nextFinishes,
        packPity: resolvedPity,
        secretPackExpiries: nextSecrets,
        packsOpened: s.packsOpened + packCount,
      });
      persist();
      return { ok: true, unlockedSecretIds: Array.from(new Set(unlockedSecretIds)) };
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

    addRewardCurrency: (goldAdd, gemsAdd, cpAdd = 0) => {
      const s = get();
      set({
        gold: s.gold + goldAdd,
        gems: s.gems + gemsAdd,
        craftPoints: s.craftPoints + cpAdd,
      });
      persist();
    },

    dismantleExcessCards: () => {
      const s = get();
      const nextOwned = { ...s.ownedCards };
      let cardsDismantled = 0;
      for (const [idStr, count] of Object.entries(nextOwned)) {
        if (count > 3) {
          const extra = count - 3;
          cardsDismantled += extra;
          nextOwned[Number(idStr)] = 3;
        }
      }
      const cpGained = cardsDismantled * 15;
      if (cardsDismantled > 0) {
        set({
          ownedCards: nextOwned,
          craftPoints: s.craftPoints + cpGained,
        });
        persist();
      }
      return { cardsDismantled, cpGained };
    },

    craftCard: (cardId, costCp = 30) => {
      const s = get();
      if (s.craftPoints < costCp) return { ok: false, unlockedSecretIds: [] };
      const cur = s.ownedCards[cardId] ?? 0;
      if (cur >= 3) return { ok: false, unlockedSecretIds: [] };

      const FINISH_RANK: Record<CardFinish, number> = { NORMAL: 0, GLOSSY: 1, ROYAL: 2 };
      const rolled = rollCardFinish('SUPER_RARE');
      const curFin = s.cardFinishes[cardId] ?? 'NORMAL';
      const nextFinishes = { ...s.cardFinishes };
      if (FINISH_RANK[rolled] > FINISH_RANK[curFin]) {
        nextFinishes[cardId] = rolled;
      }

      const now = Date.now();
      const expiry24h = now + 24 * 60 * 60 * 1000;
      const nextSecrets = { ...s.secretPackExpiries };
      const unlockedSecretIds: string[] = [];
      for (const sp of findSecretPacksForCard(cardId)) {
        if ((nextSecrets[sp.id] ?? 0) < now) {
          unlockedSecretIds.push(sp.id);
        }
        nextSecrets[sp.id] = expiry24h;
      }

      set({
        craftPoints: s.craftPoints - costCp,
        ownedCards: { ...s.ownedCards, [cardId]: cur + 1 },
        cardFinishes: nextFinishes,
        secretPackExpiries: nextSecrets,
      });
      persist();
      return { ok: true, finish: rolled, unlockedSecretIds };
    },

    claimAlbumMilestone: (milestoneKey, gemsReward) => {
      const s = get();
      if (s.claimedAlbumMilestones.includes(milestoneKey)) return false;
      set({
        gems: s.gems + gemsReward,
        claimedAlbumMilestones: [...s.claimedAlbumMilestones, milestoneKey],
      });
      persist();
      return true;
    },

    addRoyalTickets: (count) => {
      if (count <= 0) return;
      const s = get();
      set({ royalTickets: s.royalTickets + count });
      persist();
    },

    upgradeCardFinish: (cardId, target, useTicket = false) => {
      const s = get();
      const cur = s.cardFinishes[cardId] ?? 'NORMAL';
      if (cur === 'ROYAL') return false;
      if (target === 'GLOSSY' && cur === 'GLOSSY') return false;

      if (target === 'ROYAL' && useTicket) {
        if (s.royalTickets < 1) return false;
        set({
          royalTickets: s.royalTickets - 1,
          cardFinishes: { ...s.cardFinishes, [cardId]: 'ROYAL' },
        });
        persist();
        return true;
      }

      const cpCost = target === 'ROYAL' ? 90 : 35;
      if (s.craftPoints < cpCost) return false;
      set({
        craftPoints: s.craftPoints - cpCost,
        cardFinishes: { ...s.cardFinishes, [cardId]: target },
      });
      persist();
      return true;
    },

    recordMatch: (entry) => {
      const s = get();
      const record: MatchHistoryRecord = {
        ...entry,
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
      };
      const nextWins = entry.result === 'WIN' ? s.wins + 1 : s.wins;
      const prevRank = getRankInfo(s.wins);
      const nextRank = getRankInfo(nextWins);
      const rankUpGems =
        entry.result === 'WIN' && nextRank.id !== prevRank.id
          ? nextRank.gemsReward
          : 0;
      set({
        wins: nextWins,
        losses: entry.result === 'LOSS' ? s.losses + 1 : s.losses,
        gems: s.gems + rankUpGems,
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
