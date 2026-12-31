import { create } from 'zustand';
import { useProgressionStore } from './progressionStore';

const STORAGE_KEY = 'yugioh_dm_missions_v1';

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  kind: 'DAILY' | 'ACHIEVEMENT';
  statKey:
    | 'dailyDuels'
    | 'dailyWins'
    | 'dailySummons'
    | 'dailySpellTraps'
    | 'totalWins'
    | 'totalHighSummons'
    | 'totalClimaxWins'
    | 'totalSkillsUsed'
    | 'totalSpecialSummons';
  target: number;
  rewardGold: number;
  rewardGems: number;
  unlockTitle?: string;
}

export const ALL_MISSIONS: MissionDef[] = [
  // Daily Missions (reset each calendar date)
  {
    id: 'daily_play_2',
    title: 'Dnevni Duelista',
    description: 'Odigraj 2 duela danas (bilo koji režim).',
    kind: 'DAILY',
    statKey: 'dailyDuels',
    target: 2,
    rewardGold: 250,
    rewardGems: 30,
  },
  {
    id: 'daily_win_1',
    title: 'Pobeda Dana',
    description: 'Ostvari 1 pobedu danas.',
    kind: 'DAILY',
    statKey: 'dailyWins',
    target: 1,
    rewardGold: 300,
    rewardGems: 40,
  },
  {
    id: 'daily_summon_5',
    title: 'Gospodar Prizivanja',
    description: 'Prizovi 5 čudovišta u duelima danas.',
    kind: 'DAILY',
    statKey: 'dailySummons',
    target: 5,
    rewardGold: 200,
    rewardGems: 25,
  },
  {
    id: 'daily_st_3',
    title: 'Taktika Magije & Zamki',
    description: 'Aktiviraj 3 Spell ili Trap karte danas.',
    kind: 'DAILY',
    statKey: 'dailySpellTraps',
    target: 3,
    rewardGold: 200,
    rewardGems: 25,
  },

  // Permanent Achievements & Duel Pass Titles
  {
    id: 'ach_first_win',
    title: 'Prva Pobeda',
    description: 'Pobedi svoj prvi duel u Yu-Gi-Oh! Areni.',
    kind: 'ACHIEVEMENT',
    statKey: 'totalWins',
    target: 1,
    rewardGold: 400,
    rewardGems: 50,
    unlockTitle: 'Duelista Početnik',
  },
  {
    id: 'ach_titans',
    title: 'Prizivač Titana',
    description: 'Prizovi 3 moćna čudovišta (Nivo 7+, Fusion, Synchro ili Ritual).',
    kind: 'ACHIEVEMENT',
    statKey: 'totalHighSummons',
    target: 3,
    rewardGold: 500,
    rewardGems: 65,
    unlockTitle: 'Gospodar Zmajeva',
  },
  {
    id: 'ach_skills',
    title: 'Duel Links Majstor',
    description: 'Aktiviraj veštine likova (Skills) 5 puta u duelima.',
    kind: 'ACHIEVEMENT',
    statKey: 'totalSkillsUsed',
    target: 5,
    rewardGold: 500,
    rewardGems: 70,
    unlockTitle: 'Duel Links Majstor',
  },
  {
    id: 'ach_heart_of_cards',
    title: 'Srce Karata',
    description: 'Pobedi duel dok imaš 1000 LP ili manje!',
    kind: 'ACHIEVEMENT',
    statKey: 'totalClimaxWins',
    target: 1,
    rewardGold: 650,
    rewardGems: 85,
    unlockTitle: 'Srce Karata',
  },
  {
    id: 'ach_king_of_games',
    title: 'Kralj Igara',
    description: 'Ostvari ukupno 5 pobeda u Areni, Kampanji ili PvP-u.',
    kind: 'ACHIEVEMENT',
    statKey: 'totalWins',
    target: 5,
    rewardGold: 900,
    rewardGems: 120,
    unlockTitle: 'Kralj Igara',
  },
];

export interface DailyLoginReward {
  day: number;
  label: string;
  gold: number;
  gems: number;
  cp: number;
}

export const DAILY_LOGIN_REWARDS: DailyLoginReward[] = [
  { day: 1, label: 'Dan 1', gold: 250, gems: 25, cp: 0 },
  { day: 2, label: 'Dan 2', gold: 150, gems: 45, cp: 0 },
  { day: 3, label: 'Dan 3', gold: 200, gems: 30, cp: 30 },
  { day: 4, label: 'Dan 4', gold: 500, gems: 40, cp: 0 },
  { day: 5, label: 'Dan 5', gold: 250, gems: 75, cp: 0 },
  { day: 6, label: 'Dan 6', gold: 300, gems: 50, cp: 60 },
  { day: 7, label: 'DAN 7 ★', gold: 1000, gems: 150, cp: 90 },
];

interface PersistedMissions {
  lastDailyDate: string;
  lastLoginClaimDate: string;
  loginStreakDay: number;
  stats: Record<MissionDef['statKey'], number>;
  claimedDaily: string[];
  claimedAchievements: string[];
  unlockedTitles: string[];
  equippedTitle: string;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

const EMPTY_STATS: PersistedMissions['stats'] = {
  dailyDuels: 0,
  dailyWins: 0,
  dailySummons: 0,
  dailySpellTraps: 0,
  totalWins: 0,
  totalHighSummons: 0,
  totalClimaxWins: 0,
  totalSkillsUsed: 0,
  totalSpecialSummons: 0,
};

function loadInitial(): PersistedMissions {
  const today = todayKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        lastDailyDate: today,
        lastLoginClaimDate: '',
        loginStreakDay: 0,
        stats: { ...EMPTY_STATS },
        claimedDaily: [],
        claimedAchievements: [],
        unlockedTitles: ['Duelista'],
        equippedTitle: 'Duelista',
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedMissions>;
    const sameDay = parsed.lastDailyDate === today;
    const stats = { ...EMPTY_STATS, ...(parsed.stats ?? {}) };
    if (!sameDay) {
      stats.dailyDuels = 0;
      stats.dailyWins = 0;
      stats.dailySummons = 0;
      stats.dailySpellTraps = 0;
    }
    return {
      lastDailyDate: today,
      lastLoginClaimDate: parsed.lastLoginClaimDate ?? '',
      loginStreakDay: parsed.loginStreakDay ?? 0,
      stats,
      claimedDaily: sameDay ? (parsed.claimedDaily ?? []) : [],
      claimedAchievements: parsed.claimedAchievements ?? [],
      unlockedTitles: parsed.unlockedTitles ?? ['Duelista'],
      equippedTitle: parsed.equippedTitle ?? 'Duelista',
    };
  } catch {
    return {
      lastDailyDate: today,
      lastLoginClaimDate: '',
      loginStreakDay: 0,
      stats: { ...EMPTY_STATS },
      claimedDaily: [],
      claimedAchievements: [],
      unlockedTitles: ['Duelista'],
      equippedTitle: 'Duelista',
    };
  }
}

function save(p: PersistedMissions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

interface MissionsStore extends PersistedMissions {
  recordDuelProgress: (delta: {
    played?: boolean;
    won?: boolean;
    climaxWin?: boolean;
    summons?: number;
    highSummons?: number;
    specialSummons?: number;
    spellTraps?: number;
    skills?: number;
  }) => void;
  claimMission: (missionId: string) => boolean;
  canClaimDailyLogin: () => boolean;
  claimDailyLogin: () => DailyLoginReward | null;
  equipTitle: (title: string) => void;
  getClaimableCount: () => number;
}

export const useMissionsStore = create<MissionsStore>((set, get) => {
  const persist = () => {
    const s = get();
    save({
      lastDailyDate: s.lastDailyDate,
      lastLoginClaimDate: s.lastLoginClaimDate,
      loginStreakDay: s.loginStreakDay,
      stats: s.stats,
      claimedDaily: s.claimedDaily,
      claimedAchievements: s.claimedAchievements,
      unlockedTitles: s.unlockedTitles,
      equippedTitle: s.equippedTitle,
    });
  };

  return {
    ...loadInitial(),

    recordDuelProgress: (delta) => {
      const s = get();
      const today = todayKey();
      const resetDay = s.lastDailyDate !== today;
      const st = { ...s.stats };
      if (resetDay) {
        st.dailyDuels = 0;
        st.dailyWins = 0;
        st.dailySummons = 0;
        st.dailySpellTraps = 0;
      }
      if (delta.played) st.dailyDuels += 1;
      if (delta.won) {
        st.dailyWins += 1;
        st.totalWins += 1;
      }
      if (delta.climaxWin) st.totalClimaxWins += 1;
      if (delta.summons) st.dailySummons += delta.summons;
      if (delta.highSummons) st.totalHighSummons += delta.highSummons;
      if (delta.specialSummons) st.totalSpecialSummons += delta.specialSummons;
      if (delta.spellTraps) st.dailySpellTraps += delta.spellTraps;
      if (delta.skills) st.totalSkillsUsed += delta.skills;

      set({
        lastDailyDate: today,
        stats: st,
        claimedDaily: resetDay ? [] : s.claimedDaily,
      });
      persist();
    },

    claimMission: (missionId) => {
      const m = ALL_MISSIONS.find((x) => x.id === missionId);
      if (!m) return false;
      const s = get();
      const claimed =
        m.kind === 'DAILY'
          ? s.claimedDaily.includes(missionId)
          : s.claimedAchievements.includes(missionId);
      if (claimed) return false;
      if ((s.stats[m.statKey] ?? 0) < m.target) return false;

      useProgressionStore
        .getState()
        .addRewardCurrency(m.rewardGold, m.rewardGems);

      const nextTitles =
        m.unlockTitle && !s.unlockedTitles.includes(m.unlockTitle)
          ? [...s.unlockedTitles, m.unlockTitle]
          : s.unlockedTitles;

      set({
        claimedDaily:
          m.kind === 'DAILY' ? [...s.claimedDaily, missionId] : s.claimedDaily,
        claimedAchievements:
          m.kind === 'ACHIEVEMENT'
            ? [...s.claimedAchievements, missionId]
            : s.claimedAchievements,
        unlockedTitles: nextTitles,
      });
      persist();
      return true;
    },

    canClaimDailyLogin: () => {
      return get().lastLoginClaimDate !== todayKey();
    },

    claimDailyLogin: () => {
      const s = get();
      const today = todayKey();
      if (s.lastLoginClaimDate === today) return null;
      const nextDay = (s.loginStreakDay % 7) + 1;
      const reward =
        DAILY_LOGIN_REWARDS.find((r) => r.day === nextDay) ??
        DAILY_LOGIN_REWARDS[0];
      useProgressionStore
        .getState()
        .addRewardCurrency(reward.gold, reward.gems, reward.cp);
      set({
        lastLoginClaimDate: today,
        loginStreakDay: nextDay,
      });
      persist();
      return reward;
    },

    equipTitle: (title) => {
      if (!get().unlockedTitles.includes(title)) return;
      set({ equippedTitle: title });
      persist();
    },

    getClaimableCount: () => {
      const s = get();
      const missionCount = ALL_MISSIONS.filter((m) => {
        const claimed =
          m.kind === 'DAILY'
            ? s.claimedDaily.includes(m.id)
            : s.claimedAchievements.includes(m.id);
        return !claimed && (s.stats[m.statKey] ?? 0) >= m.target;
      }).length;
      const loginReady = s.lastLoginClaimDate !== todayKey() ? 1 : 0;
      return missionCount + loginReady;
    },
  };
});
