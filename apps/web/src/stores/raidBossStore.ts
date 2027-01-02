import { create } from 'zustand';
import type { CharacterId } from '@yugioh/shared';

export interface RaidBossDef {
  id: string;
  name: string;
  subtitle: string;
  characterId: CharacterId;
  aceCardId: number;
  maxLp: number;
  accentColor: string;
  bannerImage: string;
  description: string;
}

export const RAID_BOSSES: RaidBossDef[] = [
  {
    id: 'raid_ra_phoenix',
    name: 'Winged Dragon of Ra — Immortal Phoenix',
    subtitle: 'SHADOW RAID BOSS I · 25.000 LP',
    characterId: 'marik',
    aceCardId: 10000010,
    maxLp: 25000,
    accentColor: '#f59e0b',
    bannerImage: '/assets/worlds/battle_city.jpg',
    description:
      'Drevni egipatski bog sunca u večnom plamenu! Svaki udarac koji naneseš trajno mu spušta 25.000 LP kroz više pokušaja.',
  },
  {
    id: 'raid_zorc_shadow',
    name: 'Zorc Necrophades — Gospodar Senki',
    subtitle: 'SHADOW RAID BOSS II · 25.000 LP',
    characterId: 'bakura',
    aceCardId: 31829185,
    maxLp: 25000,
    accentColor: '#a855f7',
    bannerImage: '/assets/worlds/duelist_kingdom.jpg',
    description:
      'Mračni gospodar Shadow Realm-a koristi zamke i kontrolu groblja — obori njegovih 25.000 LP za ogromne Gem i Royal nagrade!',
  },
  {
    id: 'raid_neo_galaxy',
    name: 'Neo Galaxy-Eyes — Astral Overlord',
    subtitle: 'SHADOW RAID BOSS III · 25.000 LP',
    characterId: 'kite',
    aceCardId: 39272762,
    maxLp: 25000,
    accentColor: '#38bdf8',
    bannerImage: '/assets/worlds/zexal_heartland.jpg',
    description:
      'Foton-zmaj iz dubina svemira sa Legend AI taktikom! Razbij njegove faze (75% / 50% / 25% / 0%) i osvoji Royal Ticket!',
  },
];

export interface RaidMilestone {
  pctLeft: number; // 75, 50, 25, 0
  label: string;
  gold: number;
  gems: number;
  cp: number;
  royalTickets?: number;
}

export const RAID_MILESTONES: RaidMilestone[] = [
  { pctLeft: 75, label: 'Faza 1 (< 75% LP)', gold: 300, gems: 45, cp: 15 },
  { pctLeft: 50, label: 'Faza 2 (< 50% LP)', gold: 500, gems: 75, cp: 30 },
  { pctLeft: 25, label: 'Faza 3 (< 25% LP)', gold: 800, gems: 110, cp: 45, royalTickets: 1 },
  { pctLeft: 0, label: 'BOSS PORAŽEN (0 LP)', gold: 1500, gems: 220, cp: 75, royalTickets: 1 },
];

const STORAGE_KEY = 'yugioh_shadow_raid_v1';

interface PersistedRaid {
  bossIndex: number;
  currentBossLp: number;
  attempts: number;
  totalDamageDealt: number;
  bossesDefeated: number;
  claimedMilestones: string[];
}

function loadRaid(): PersistedRaid {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        bossIndex: 0,
        currentBossLp: RAID_BOSSES[0].maxLp,
        attempts: 0,
        totalDamageDealt: 0,
        bossesDefeated: 0,
        claimedMilestones: [],
      };
    }
    return JSON.parse(raw) as PersistedRaid;
  } catch {
    return {
      bossIndex: 0,
      currentBossLp: RAID_BOSSES[0].maxLp,
      attempts: 0,
      totalDamageDealt: 0,
      bossesDefeated: 0,
      claimedMilestones: [],
    };
  }
}

function saveRaid(data: PersistedRaid): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

interface RaidBossStore extends PersistedRaid {
  getCurrentBoss: () => RaidBossDef;
  recordRaidBattle: (
    bossRemainingLp: number,
  ) => { damageDealt: number; defeated: boolean; gold: number; gems: number };
  claimMilestone: (pctLeft: number) => RaidMilestone | null;
  advanceToNextBoss: () => void;
}

export const useRaidBossStore = create<RaidBossStore>((set, get) => {
  const initial = loadRaid();

  const persist = (next: PersistedRaid) => {
    saveRaid(next);
    set(next);
  };

  return {
    ...initial,

    getCurrentBoss: () => {
      const idx = get().bossIndex % RAID_BOSSES.length;
      return RAID_BOSSES[idx] ?? RAID_BOSSES[0];
    },

    recordRaidBattle: (bossRemainingLp) => {
      const s = get();
      const clampedNext = Math.max(0, Math.min(s.currentBossLp, bossRemainingLp));
      const damageDealt = Math.max(0, s.currentBossLp - clampedNext);
      const defeated = clampedNext === 0 && s.currentBossLp > 0;

      const gold = Math.max(60, Math.round(damageDealt / 18));
      const gems = Math.max(8, Math.round(damageDealt / 220));

      persist({
        ...s,
        currentBossLp: clampedNext,
        attempts: s.attempts + 1,
        totalDamageDealt: s.totalDamageDealt + damageDealt,
        bossesDefeated: defeated ? s.bossesDefeated + 1 : s.bossesDefeated,
      });

      return { damageDealt, defeated, gold, gems };
    },

    claimMilestone: (pctLeft) => {
      const s = get();
      const boss = get().getCurrentBoss();
      const key = `${boss.id}_${s.bossIndex}_${pctLeft}`;
      if (s.claimedMilestones.includes(key)) return null;
      const curPct = (s.currentBossLp / boss.maxLp) * 100;
      if (curPct > pctLeft) return null;
      const m = RAID_MILESTONES.find((x) => x.pctLeft === pctLeft);
      if (!m) return null;

      persist({
        ...s,
        claimedMilestones: [...s.claimedMilestones, key],
      });
      return m;
    },

    advanceToNextBoss: () => {
      const s = get();
      const nextIdx = (s.bossIndex + 1) % RAID_BOSSES.length;
      const nextBoss = RAID_BOSSES[nextIdx] ?? RAID_BOSSES[0];
      persist({
        ...s,
        bossIndex: nextIdx,
        currentBossLp: nextBoss.maxLp,
        claimedMilestones: [],
      });
    },
  };
});
