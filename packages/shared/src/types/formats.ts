export type FormatId = 'CLASSIC_DM' | 'SPEED_DUEL' | 'RUSH_DUEL';

export type SummonMechanicId =
  | 'NORMAL'
  | 'TRIBUTE'
  | 'FLIP'
  | 'FUSION'
  | 'RITUAL'
  | 'SYNCHRO'
  | 'XYZ'
  | 'PENDULUM'
  | 'LINK';

export interface FormatConfig {
  id: FormatId;
  name: string;
  description: string;
  startingLP: number;
  startingHandSize: number;
  maxHandSize: number;
  monsterZoneCount: number;
  spellTrapZoneCount: number;
  hasMainPhase2: boolean;
  hasExtraMonsterZones: boolean;
  hasPendulumZones: boolean;
  firstTurnPlayerDraws: boolean;
  firstTurnCanAttack: boolean;
  /** True in Rush Duel (SEVENS / GO RUSH!!): unlimited Normal/Tribute Summons per turn */
  unlimitedNormalSummons?: boolean;
  /** True in Rush Duel: draw until 5 cards in hand every Draw Phase (min 1) */
  rushDrawToFive?: boolean;
  enabledSummons: SummonMechanicId[];
}

export const FORMAT_CONFIGS: Record<FormatId, FormatConfig> = {
  CLASSIC_DM: {
    id: 'CLASSIC_DM',
    name: 'Classic Duel Monsters',
    description: '8000 LP · 5+5 Zona · Main Phase 2 · 5 karata na startu',
    startingLP: 8000,
    startingHandSize: 5,
    maxHandSize: 6,
    monsterZoneCount: 5,
    spellTrapZoneCount: 5,
    hasMainPhase2: true,
    hasExtraMonsterZones: false,
    hasPendulumZones: false,
    firstTurnPlayerDraws: false,
    firstTurnCanAttack: false,
    enabledSummons: ['NORMAL', 'TRIBUTE', 'FLIP', 'FUSION', 'RITUAL', 'SYNCHRO', 'XYZ', 'PENDULUM', 'LINK'],
  },
  SPEED_DUEL: {
    id: 'SPEED_DUEL',
    name: 'Speed Duel (Duel Links)',
    description: '4000 LP · 3+3 Zone · Bez Main Phase 2 · 4 karte na startu',
    startingLP: 4000,
    startingHandSize: 4,
    maxHandSize: 6,
    monsterZoneCount: 3,
    spellTrapZoneCount: 3,
    hasMainPhase2: false,
    hasExtraMonsterZones: false,
    hasPendulumZones: false,
    firstTurnPlayerDraws: false,
    firstTurnCanAttack: false,
    enabledSummons: ['NORMAL', 'TRIBUTE', 'FLIP', 'FUSION', 'RITUAL', 'SYNCHRO', 'XYZ', 'PENDULUM', 'LINK'],
  },
  RUSH_DUEL: {
    id: 'RUSH_DUEL',
    name: 'Rush Duel (SEVENS / GO RUSH)',
    description: '8000 LP · 3+3 Zone · Neograničeni Summons · Vučeš do 5 karata svakog poteza!',
    startingLP: 8000,
    startingHandSize: 4,
    maxHandSize: 9,
    monsterZoneCount: 3,
    spellTrapZoneCount: 3,
    hasMainPhase2: false,
    hasExtraMonsterZones: false,
    hasPendulumZones: false,
    firstTurnPlayerDraws: true,
    firstTurnCanAttack: false,
    unlimitedNormalSummons: true,
    rushDrawToFive: true,
    enabledSummons: ['NORMAL', 'TRIBUTE', 'FLIP', 'FUSION', 'SYNCHRO', 'XYZ', 'PENDULUM', 'LINK'],
  },
};
