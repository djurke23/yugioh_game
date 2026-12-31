import type { FormatId } from '../types/formats.js';
import type { CharacterId } from './characters.js';

export type PuzzleDifficulty = 'LAKO' | 'SREDNJE' | 'TEŠKO';
export type PuzzleFormatBadge =
  | 'DM Osnove'
  | 'GOAT 2005'
  | 'GX Fusion'
  | 'Edison 2010'
  | 'ZEXAL Xyz'
  | 'ARC-V Pendulum'
  | 'VRAINS Link'
  | 'Rush Duel ∞'
  | 'Master';

export interface PuzzleFieldMonster {
  cardId: number;
  position?: 'ATK' | 'DEF';
  faceUp?: boolean;
}

export interface PuzzleSpellTrap {
  cardId: number;
  faceUp?: boolean;
}

export interface DuelPuzzleDefinition {
  id: string;
  order: number;
  title: string;
  formatBadge: PuzzleFormatBadge;
  formatId?: FormatId;
  difficulty: PuzzleDifficulty;
  playerCharacterId: CharacterId;
  opponentCharacterId: CharacterId;
  summary: string;
  objective: string;
  hint: string;
  p1Lp: number;
  p2Lp: number;
  p1Hand: number[];
  p1FieldMonsters: PuzzleFieldMonster[];
  p1SpellTraps: PuzzleSpellTrap[];
  p1ExtraDeck: number[];
  p1Gy: number[];
  p2FieldMonsters: PuzzleFieldMonster[];
  p2SpellTraps: PuzzleSpellTrap[];
  p2Gy: number[];
  rewards: {
    gold: number;
    gems: number;
  };
}

export const DUEL_PUZZLES: DuelPuzzleDefinition[] = [
  {
    id: 'puzzle_dm_tribute',
    order: 1,
    title: '1. Tribute & Direktan Udarac',
    formatBadge: 'DM Osnove',
    difficulty: 'LAKO',
    playerCharacterId: 'yugi',
    opponentCharacterId: 'kaiba',
    summary: 'Nauči kako da očistiš tablu i izvedeš Tribute Summon (★5–6 = 1 žrtva) za pobedu u 1 potezu.',
    objective: 'Svedi protivnika sa 2200 LP na 0 u ovom potezu!',
    hint: 'Aktiviraj Raigeki → žrtvuj Celtic Guardian-a za Summoned Skull (2500 ATK) → uđi u Battle i napadni direktno!',
    p1Lp: 2000,
    p2Lp: 2200,
    p1Hand: [70781052, 12580477], // Summoned Skull, Raigeki
    p1FieldMonsters: [{ cardId: 91152256, position: 'ATK', faceUp: true }], // Celtic Guardian
    p1SpellTraps: [],
    p1ExtraDeck: [],
    p1Gy: [],
    p2FieldMonsters: [{ cardId: 97590747, position: 'ATK', faceUp: true }], // La Jinn 1800
    p2SpellTraps: [],
    p2Gy: [],
    rewards: { gold: 150, gems: 30 },
  },
  {
    id: 'puzzle_goat_control',
    order: 2,
    title: '2. GOAT 2005: Očisti Backrow pa Preuzmi!',
    formatBadge: 'GOAT 2005',
    difficulty: 'SREDNJE',
    playerCharacterId: 'yugi',
    opponentCharacterId: 'kaiba',
    summary: 'Klasična GOAT Format taktika: nikada ne napadaj u nepoznatu zamku ako imaš Mystical Space Typhoon!',
    objective: 'Reši se zamke, preuzmi Blue-Eyes (3000 ATK) i završi duel!',
    hint: 'PRVO aktiviraj Mystical Space Typhoon na setovanu kartu (Mirror Force!), zatim aktiviraj Change of Heart na Blue-Eyes i napadni!',
    p1Lp: 1200,
    p2Lp: 2800,
    p1Hand: [5318639, 4031928], // MST, Change of Heart
    p1FieldMonsters: [],
    p1SpellTraps: [],
    p1ExtraDeck: [],
    p1Gy: [],
    p2FieldMonsters: [{ cardId: 89631139, position: 'ATK', faceUp: true }], // Blue-Eyes
    p2SpellTraps: [{ cardId: 44095762, faceUp: false }], // Mirror Force set!
    p2Gy: [],
    rewards: { gold: 180, gems: 35 },
  },
  {
    id: 'puzzle_gx_fusion',
    order: 3,
    title: '3. GX Akademija: Fusion Flame Wingman!',
    formatBadge: 'GX Fusion',
    difficulty: 'SREDNJE',
    playerCharacterId: 'jaden',
    opponentCharacterId: 'joey',
    summary: 'Savladaj Polymerization Fusion Summon i efekt dodatne Burn štete iz GX ere.',
    objective: 'Prizovi Elemental HERO Flame Wingman i pobedi u 1 napadu (2100 LP)!',
    hint: 'Aktiviraj Polymerization (spoji Avian + Burstinatrix) → uđi u Battle i napadni La Jinn-a (300 borbene + 1800 efekat burn štete = 2100)!',
    p1Lp: 1500,
    p2Lp: 2100,
    p1Hand: [21844576, 58932615, 24094653], // Avian, Burstinatrix, Polymerization
    p1FieldMonsters: [],
    p1SpellTraps: [],
    p1ExtraDeck: [35809262], // Flame Wingman
    p1Gy: [],
    p2FieldMonsters: [{ cardId: 97590747, position: 'ATK', faceUp: true }], // La Jinn 1800
    p2SpellTraps: [],
    p2Gy: [],
    rewards: { gold: 200, gems: 40 },
  },
  {
    id: 'puzzle_edison_synchro',
    order: 4,
    title: '4. Edison 2010: Synchro Tuning (3 + 2 = 5)',
    formatBadge: 'Edison 2010',
    difficulty: 'SREDNJE',
    playerCharacterId: 'yusei',
    opponentCharacterId: 'kaiba',
    summary: 'Kultna Edison Format mehanika: saberi Level Tuner-a (★3) i non-Tuner-a (★2) za Synchro Summon!',
    objective: 'Izvedi Synchro Summon za Junk Warrior (2300 ATK) i završi duel!',
    hint: 'Klikni svetleće dugme "Synchro: Junk" na srednjoj traci table, pa uđi u Battle i napadni direktno!',
    p1Lp: 1600,
    p2Lp: 2200,
    p1Hand: [],
    p1FieldMonsters: [
      { cardId: 63977008, position: 'ATK', faceUp: true }, // Junk Synchron Lv3 Tuner
      { cardId: 62125438, position: 'DEF', faceUp: true }, // Synchron Carrier Lv2
    ],
    p1SpellTraps: [],
    p1ExtraDeck: [60800381], // Junk Warrior Lv5 (2300 ATK)
    p1Gy: [],
    p2FieldMonsters: [],
    p2SpellTraps: [],
    p2Gy: [],
    rewards: { gold: 220, gems: 45 },
  },
  {
    id: 'puzzle_zexal_xyz',
    order: 5,
    title: '5. ZEXAL: Xyz Overlay Burn Finisher!',
    formatBadge: 'ZEXAL Xyz',
    difficulty: 'TEŠKO',
    playerCharacterId: 'yuma',
    opponentCharacterId: 'kaiba',
    summary: 'Protivnik ima 3000 ATK Blue-Eyes i samo 800 LP! Reši meč bez borbe koristeći Xyz Overlay efekat.',
    objective: 'Izvedi Xyz Summon i pobedi u Main Fazi sa 800 efekat štete!',
    hint: 'Klikni dugme "XYZ: Gagaga Cowboy" (2× ★4 čudovišta), dodirni Gagaga Cowboy-a na tabli i klikni Aktiviraj (skida 1 Overlay Unit za 800 Burn štete)!',
    p1Lp: 1000,
    p2Lp: 800,
    p1Hand: [],
    p1FieldMonsters: [
      { cardId: 26082117, position: 'ATK', faceUp: true }, // Gagaga Magician Lv4
      { cardId: 91152256, position: 'ATK', faceUp: true }, // Celtic Guardian Lv4
    ],
    p1SpellTraps: [],
    p1ExtraDeck: [12014404, 84013237], // Gagaga Cowboy, Number 39: Utopia
    p1Gy: [],
    p2FieldMonsters: [{ cardId: 89631139, position: 'ATK', faceUp: true }], // Blue-Eyes 3000
    p2SpellTraps: [],
    p2Gy: [],
    rewards: { gold: 250, gems: 50 },
  },
  {
    id: 'puzzle_master_reborn',
    order: 6,
    title: '6. Master Izazov: Reborn & 5500 OTK!',
    formatBadge: 'Master',
    difficulty: 'TEŠKO',
    playerCharacterId: 'yugi',
    opponentCharacterId: 'marik',
    summary: 'Kombinuj čišćenje table, oživljavanje iz Groblja (GY) i dvostruki napad za masivni One-Turn Kill!',
    objective: 'Zadaj 5500+ štete i pobedi u ovom potezu!',
    hint: 'Aktiviraj Raigeki → aktiviraj Monster Reborn i izaberi Blue-Eyes White Dragon iz GY (3000 ATK) → prizovi La Jinn-a → napadni sa svima!',
    p1Lp: 500,
    p2Lp: 5500,
    p1Hand: [12580477, 83764718, 97590747], // Raigeki, Monster Reborn, La Jinn
    p1FieldMonsters: [{ cardId: 46986414, position: 'ATK', faceUp: true }], // Dark Magician 2500
    p1SpellTraps: [],
    p1ExtraDeck: [],
    p1Gy: [89631139], // Blue-Eyes in GY!
    p2FieldMonsters: [{ cardId: 70781052, position: 'ATK', faceUp: true }], // Summoned Skull 2500
    p2SpellTraps: [],
    p2Gy: [],
    rewards: { gold: 300, gems: 60 },
  },
  {
    id: 'puzzle_arcv_pendulum',
    order: 7,
    title: '7. ARC-V: Pendulum Call & Odd-Eyes OTK!',
    formatBadge: 'ARC-V Pendulum',
    difficulty: 'SREDNJE',
    playerCharacterId: 'yuya',
    opponentCharacterId: 'kaiba',
    summary: 'Aktiviraj Pendulum Call da prizoveš Odd-Eyes Pendulum Dragon direktno na tablu i pobediš u 1 napadu!',
    objective: 'Prizovi Odd-Eyes Pendulum Dragon pomoću Pendulum Call i završi duel!',
    hint: 'Dodirni Pendulum Call u ruci → Aktiviraj (specijalno priziva Odd-Eyes 2500 ATK) → uđi u Battle i napadni direktno!',
    p1Lp: 1500,
    p2Lp: 2400,
    p1Hand: [53208660, 16178681],
    p1FieldMonsters: [],
    p1SpellTraps: [],
    p1ExtraDeck: [],
    p1Gy: [],
    p2FieldMonsters: [],
    p2SpellTraps: [],
    p2Gy: [],
    rewards: { gold: 260, gems: 55 },
  },
  {
    id: 'puzzle_vrains_link',
    order: 8,
    title: '8. VRAINS: Link Summon Decode Talker!',
    formatBadge: 'VRAINS Link',
    difficulty: 'TEŠKO',
    playerCharacterId: 'yusaku',
    opponentCharacterId: 'yudias',
    summary: 'Spoji 3 čudovišta u Link-3 mrežu za Decode Talker (2300 ATK + 500 za svako drugo čudovište = 2800 ATK)!',
    objective: 'Izvedi Link Summon za Decode Talker i sruši protivnika u ovom potezu!',
    hint: 'Klikni plavo dugme "LINK: Decode Talker" na sredini table (spaja 3 čudovišta), pa uđi u Battle i napadni direktno!',
    p1Lp: 1200,
    p2Lp: 2600,
    p1Hand: [],
    p1FieldMonsters: [
      { cardId: 36033786, position: 'ATK', faceUp: true },
      { cardId: 14898066, position: 'ATK', faceUp: true },
      { cardId: 91152256, position: 'ATK', faceUp: true },
      { cardId: 50930991, position: 'ATK', faceUp: true },
    ],
    p1SpellTraps: [],
    p1ExtraDeck: [1861629],
    p1Gy: [],
    p2FieldMonsters: [],
    p2SpellTraps: [],
    p2Gy: [],
    rewards: { gold: 280, gems: 60 },
  },
  {
    id: 'puzzle_rush_blitz',
    order: 9,
    title: '9. RUSH DUEL: Neograničeni Summon Blitz!',
    formatBadge: 'Rush Duel ∞',
    formatId: 'RUSH_DUEL',
    difficulty: 'LAKO',
    playerCharacterId: 'yuga',
    opponentCharacterId: 'jack',
    summary: 'U Rush Duelu NEMA limita od 1 Normal Summon-a po potezu! Prizovi SVA 3 čudovišta u istom potezu za 5500 OTK!',
    objective: 'Prizovi 3 čudovišta odjednom i završi meč u jednom Rush naletu!',
    hint: 'Prizovi Vorse Raider (1900), La Jinn (1800) i Cyberse Wizard (1800) — sva 3 u istom potezu — pa uđi u Battle i napadni sa svima!',
    p1Lp: 2000,
    p2Lp: 5400,
    p1Hand: [14898066, 97590747, 36033786],
    p1FieldMonsters: [],
    p1SpellTraps: [],
    p1ExtraDeck: [],
    p1Gy: [],
    p2FieldMonsters: [],
    p2SpellTraps: [],
    p2Gy: [],
    rewards: { gold: 320, gems: 70 },
  },
];

export function getDuelPuzzle(id: string): DuelPuzzleDefinition | undefined {
  return DUEL_PUZZLES.find((p) => p.id === id);
}
