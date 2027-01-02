import { create } from 'zustand';
import {
  CHARACTER_LIST,
  DM_CARDS_LIST,
  getCharacter,
  getCharacterDeckForFormat,
  type CharacterId,
  type FormatId,
} from '@yugioh/shared';

export interface TowerRelicDef {
  id: string;
  name: string;
  description: string;
  accentColor: string;
  iconLabel: string;
}

export const TOWER_RELICS: TowerRelicDef[] = [
  {
    id: 'eye_of_anubis',
    name: 'Oko Anubisa',
    description: 'Sva tvoja čudovišta na tabli dobijaju +300 ATK zauvek tokom kule.',
    accentColor: '#fbbf24',
    iconLabel: '👁️',
  },
  {
    id: 'millennium_necklace',
    name: 'Milenijumska Ogrlica',
    description: 'Započinješ svaki sprat sa +1 dodatnom početnom kartom u ruci!',
    accentColor: '#38bdf8',
    iconLabel: '🔮',
  },
  {
    id: 'dragons_heart',
    name: 'Srce Zmaja',
    description: 'Tvoji Dragon, Spellcaster i Warrior borci dobijaju +450 ATK!',
    accentColor: '#f43f5e',
    iconLabel: '🐉',
  },
  {
    id: 'spell_mastery',
    name: 'Magija Faraona',
    description: '+150 ATK za svaku Spell kartu u tvom Graveyard-u.',
    accentColor: '#10b981',
    iconLabel: '✨',
  },
  {
    id: 'shield_of_pharaoh',
    name: 'Štit Faraona',
    description: 'Na početku svakog sprata automatski obnavljaš +1000 LP!',
    accentColor: '#a855f7',
    iconLabel: '🛡️',
  },
  {
    id: 'duelist_burn',
    name: 'Plamen Dueliste',
    description: 'Svaki tvoj objavljeni napad nanosi dodatnih 300 Burn štete protivniku!',
    accentColor: '#f97316',
    iconLabel: '🔥',
  },
  {
    id: 'iron_fortress',
    name: 'Gvozdeni Bastion',
    description: 'Sva tvoja čudovišta dobijaju +500 DEF protiv neprijateljskih udara.',
    accentColor: '#94a3b8',
    iconLabel: '🏰',
  },
];

export type TowerRewardChoice =
  | { kind: 'RELIC'; relicId: string }
  | { kind: 'CARD'; cardId: number }
  | { kind: 'HEAL'; amount: number };

export interface DuelTowerRun {
  active: boolean;
  characterId: CharacterId;
  formatId: FormatId;
  floor: number;
  currentLp: number;
  maxLp: number;
  deck: number[];
  extraDeck: number[];
  relics: string[];
  pendingRewards: TowerRewardChoice[] | null;
  lastOpponentId: CharacterId;
  status: 'READY' | 'REWARD_PICK' | 'DEFEATED';
}

const STORAGE_KEY = 'yugioh_duel_tower_v1';

interface PersistedTower {
  run: DuelTowerRun | null;
  bestFloor: number;
  totalClears: number;
}

function loadTower(): PersistedTower {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { run: null, bestFloor: 0, totalClears: 0 };
    return JSON.parse(raw) as PersistedTower;
  } catch {
    return { run: null, bestFloor: 0, totalClears: 0 };
  }
}

function saveTower(data: PersistedTower): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

const POWER_REWARD_POOL = [
  12580477, // Raigeki
  83764718, // Monster Reborn
  44095762, // Mirror Force
  55144522, // Pot of Greed
  4031928,  // Change of Heart
  62279055, // Magic Cylinder
  14558127, // Ash Blossom
  97268402, // Effect Veiler
  19665973, // Battle Fader
  10045474, // Infinite Impermanence
  38517737, // Blue-Eyes Alternative
  70095154, // Cyber Dragon
  16178681, // Odd-Eyes Pendulum Dragon
  5318639,  // Mystical Space Typhoon
  40619825, // Axe of Despair
];

export function getTowerOpponentForFloor(
  floor: number,
  playerCharId: CharacterId,
): { characterId: CharacterId; isBoss: boolean; aiDifficulty: 'NORMAL' | 'PRO'; bonusLp: number } {
  const pool = CHARACTER_LIST.filter((c) => c.id !== playerCharId);
  const isBoss = floor % 3 === 0;
  const idx = (floor * 5 + (isBoss ? 3 : 0)) % pool.length;
  const picked = pool[idx] ?? CHARACTER_LIST[0];
  return {
    characterId: picked.id,
    isBoss,
    aiDifficulty: floor >= 2 ? 'PRO' : 'NORMAL',
    bonusLp: isBoss ? 1500 + floor * 250 : floor * 200,
  };
}

function rollTowerRewards(existingRelics: string[]): TowerRewardChoice[] {
  const availableRelics = TOWER_RELICS.filter((r) => !existingRelics.includes(r.id));
  const choices: TowerRewardChoice[] = [];

  if (availableRelics.length > 0) {
    const relic = availableRelics[Math.floor(Math.random() * availableRelics.length)];
    choices.push({ kind: 'RELIC', relicId: relic.id });
  } else {
    choices.push({ kind: 'HEAL', amount: 3000 });
  }

  const validCards = POWER_REWARD_POOL.filter((id) =>
    DM_CARDS_LIST.some((c) => c.id === id),
  );
  const cardId = validCards[Math.floor(Math.random() * validCards.length)] ?? 12580477;
  choices.push({ kind: 'CARD', cardId });

  choices.push({ kind: 'HEAL', amount: 2500 });
  return choices;
}

interface DuelTowerStore extends PersistedTower {
  startTowerRun: (
    characterId: CharacterId,
    formatId: FormatId,
    customMain?: number[],
    customExtra?: number[],
  ) => void;
  recordFloorResult: (
    won: boolean,
    remainingLp: number,
  ) => { gold: number; gems: number; cp: number; floorCleared: number } | null;
  pickReward: (index: number) => void;
  abandonRun: () => void;
}

export const useDuelTowerStore = create<DuelTowerStore>((set, get) => {
  const initial = loadTower();

  const persist = (next: PersistedTower) => {
    saveTower(next);
    set(next);
  };

  return {
    ...initial,

    startTowerRun: (characterId, formatId, customMain, customExtra) => {
      const ch = getCharacter(characterId);
      const preset = getCharacterDeckForFormat(ch, formatId);
      const startLp = formatId === 'CLASSIC_DM' ? 8000 : 4000;
      const opp = getTowerOpponentForFloor(1, characterId);
      const run: DuelTowerRun = {
        active: true,
        characterId,
        formatId,
        floor: 1,
        currentLp: startLp,
        maxLp: startLp + 4000,
        deck: customMain ? [...customMain] : [...preset.mainDeck],
        extraDeck: customExtra ? [...customExtra] : [...preset.extraDeck],
        relics: [],
        pendingRewards: null,
        lastOpponentId: opp.characterId,
        status: 'READY',
      };
      persist({ ...get(), run });
    },

    recordFloorResult: (won, remainingLp) => {
      const s = get();
      if (!s.run || !s.run.active) return null;

      if (!won) {
        const nextBest = Math.max(s.bestFloor, s.run.floor - 1);
        persist({
          run: { ...s.run, active: false, currentLp: 0, status: 'DEFEATED' },
          bestFloor: nextBest,
          totalClears: s.totalClears,
        });
        return null;
      }

      const clearedFloor = s.run.floor;
      const isBoss = clearedFloor % 3 === 0;
      const gold = 140 + clearedFloor * 45 + (isBoss ? 180 : 0);
      const gems = 18 + clearedFloor * 6 + (isBoss ? 35 : 0);
      const cp = isBoss ? 25 : 10;

      const carriedLp = Math.max(1000, Math.min(s.run.maxLp, remainingLp));
      const rewards = rollTowerRewards(s.run.relics);
      const nextBest = Math.max(s.bestFloor, clearedFloor);

      persist({
        run: {
          ...s.run,
          currentLp: carriedLp,
          pendingRewards: rewards,
          status: 'REWARD_PICK',
        },
        bestFloor: nextBest,
        totalClears: s.totalClears + 1,
      });

      return { gold, gems, cp, floorCleared: clearedFloor };
    },

    pickReward: (index) => {
      const s = get();
      if (!s.run || !s.run.pendingRewards) return;
      const choice = s.run.pendingRewards[index];
      if (!choice) return;

      const nextDeck = [...s.run.deck];
      const nextRelics = [...s.run.relics];
      let nextLp = s.run.currentLp;

      if (choice.kind === 'RELIC' && !nextRelics.includes(choice.relicId)) {
        nextRelics.push(choice.relicId);
      } else if (choice.kind === 'CARD') {
        nextDeck.push(choice.cardId);
      } else if (choice.kind === 'HEAL') {
        nextLp = Math.min(s.run.maxLp, nextLp + choice.amount);
      }

      const nextFloor = s.run.floor + 1;
      const nextOpp = getTowerOpponentForFloor(nextFloor, s.run.characterId);

      persist({
        ...s,
        run: {
          ...s.run,
          floor: nextFloor,
          currentLp: nextLp,
          deck: nextDeck,
          relics: nextRelics,
          pendingRewards: null,
          lastOpponentId: nextOpp.characterId,
          status: 'READY',
        },
      });
    },

    abandonRun: () => {
      const s = get();
      persist({ ...s, run: null });
    },
  };
});
