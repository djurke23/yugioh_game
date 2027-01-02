import { create } from 'zustand';

export interface DuelPassTier {
  level: number;
  xpRequired: number;
  label: string;
  gold?: number;
  gems?: number;
  cp?: number;
  royalTickets?: number;
  highlight?: boolean;
}

/** 30-Level Master Duel Style Season Pass! */
export const DUEL_PASS_TIERS: DuelPassTier[] = Array.from({ length: 30 }, (_, idx) => {
  const level = idx + 1;
  const xpRequired = level * 120;
  if (level === 30) {
    return {
      level,
      xpRequired,
      label: 'GRAND PRIZE: 300💎 + 100 CP + 2× ROYAL TICKET!',
      gold: 1500,
      gems: 300,
      cp: 100,
      royalTickets: 2,
      highlight: true,
    };
  }
  if (level % 10 === 0) {
    return {
      level,
      xpRequired,
      label: `Milestone Lv.${level}: 150💎 + 1× ROYAL TICKET`,
      gold: 600,
      gems: 150,
      cp: 40,
      royalTickets: 1,
      highlight: true,
    };
  }
  if (level % 5 === 0) {
    return {
      level,
      xpRequired,
      label: `Bonus Lv.${level}: 85💎 + 35 CP`,
      gold: 350,
      gems: 85,
      cp: 35,
      highlight: true,
    };
  }
  if (level % 3 === 0) {
    return {
      level,
      xpRequired,
      label: `+${20 + level} CP (Crafting)`,
      cp: 20 + level,
      gold: 150,
    };
  }
  if (level % 2 === 0) {
    return {
      level,
      xpRequired,
      label: `+${30 + level * 2} Gems`,
      gems: 30 + level * 2,
    };
  }
  return {
    level,
    xpRequired,
    label: `+${200 + level * 25} Gold`,
    gold: 200 + level * 25,
  };
});

const STORAGE_KEY = 'yugioh_duel_pass_v1';

interface PersistedPass {
  xp: number;
  claimedLevels: number[];
}

function loadPass(): PersistedPass {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { xp: 0, claimedLevels: [] };
    return JSON.parse(raw) as PersistedPass;
  } catch {
    return { xp: 0, claimedLevels: [] };
  }
}

function savePass(p: PersistedPass): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

export function getDuelPassLevel(xp: number): number {
  let lv = 0;
  for (const t of DUEL_PASS_TIERS) {
    if (xp >= t.xpRequired) lv = t.level;
    else break;
  }
  return lv;
}

interface DuelPassStore extends PersistedPass {
  addPassXp: (amount: number) => void;
  claimTier: (level: number) => DuelPassTier | null;
  getClaimableCount: () => number;
}

export const useDuelPassStore = create<DuelPassStore>((set, get) => {
  const initial = loadPass();

  const persist = (next: PersistedPass) => {
    savePass(next);
    set(next);
  };

  return {
    ...initial,

    addPassXp: (amount) => {
      if (amount <= 0) return;
      const s = get();
      const maxXp = DUEL_PASS_TIERS[DUEL_PASS_TIERS.length - 1].xpRequired;
      persist({ ...s, xp: Math.min(maxXp, s.xp + amount) });
    },

    claimTier: (level) => {
      const s = get();
      if (s.claimedLevels.includes(level)) return null;
      const tier = DUEL_PASS_TIERS.find((t) => t.level === level);
      if (!tier || s.xp < tier.xpRequired) return null;
      persist({ ...s, claimedLevels: [...s.claimedLevels, level] });
      return tier;
    },

    getClaimableCount: () => {
      const s = get();
      const curLv = getDuelPassLevel(s.xp);
      let count = 0;
      for (let lv = 1; lv <= curLv; lv++) {
        if (!s.claimedLevels.includes(lv)) count++;
      }
      return count;
    },
  };
});
