import { CHARACTER_LIST, type CharacterProfile, type FormatId } from '@yugioh/shared';

export type DuelWorldId =
  | 'DM'
  | 'GX'
  | '5DS'
  | 'ZEXAL'
  | 'ARCV'
  | 'VRAINS'
  | 'SEVENS'
  | 'GORUSH';

export interface DuelWorldInfo {
  id: DuelWorldId;
  shortLabel: string;
  name: string;
  location: string;
  mechanicBadge: string;
  description: string;
  bannerImage: string;
  accentColor: string;
  defaultFormat: FormatId;
  tutorialPuzzleId: string;
}

export const DUEL_WORLD_LIST: DuelWorldInfo[] = [
  {
    id: 'DM',
    shortLabel: 'DM',
    name: 'Yu-Gi-Oh! DM',
    location: 'Domino City · Duelist Kingdom',
    mechanicBadge: 'Tribute & Ritual',
    description:
      'Kompletna DM Duel Links postava (25 likova!): Yugi, Kaiba, Joey, Mai, Pegasus, Marik, Bakura, Dartz, Ishizu, Téa, Weevil, Rex, Mako, Keith, Odion, Paradox, Mokuba, Espa, Tristan, Solomon, Duke, Bonz, Arkana, Lumis & Umbra, Rebecca!',
    bannerImage: '/assets/worlds/duelist_kingdom.jpg',
    accentColor: '#f59e0b',
    defaultFormat: 'CLASSIC_DM',
    tutorialPuzzleId: 'puzzle_dm_tribute',
  },
  {
    id: 'GX',
    shortLabel: 'GX',
    name: 'Yu-Gi-Oh! GX',
    location: 'Duel Academy Island',
    mechanicBadge: 'Fusion Summon',
    description:
      'Akademija za dueliste: Elemental HERO fuzije i Cyber Dragon mašinerija.',
    bannerImage: '/assets/worlds/gx_academy.jpg',
    accentColor: '#ef4444',
    defaultFormat: 'CLASSIC_DM',
    tutorialPuzzleId: 'puzzle_gx_fusion',
  },
  {
    id: '5DS',
    shortLabel: "5D's",
    name: "Yu-Gi-Oh! 5D's",
    location: 'Neo Domino City',
    mechanicBadge: 'Synchro Tuning',
    description:
      'Brzinski turbo dueli: Stardust Dragon, Red Dragon Archfiend i Synchro kombinacije.',
    bannerImage: '/assets/worlds/five_ds_neo_domino.jpg',
    accentColor: '#10b981',
    defaultFormat: 'CLASSIC_DM',
    tutorialPuzzleId: 'puzzle_edison_synchro',
  },
  {
    id: 'ZEXAL',
    shortLabel: 'ZEXAL',
    name: 'Yu-Gi-Oh! ZEXAL',
    location: 'Heartland City',
    mechanicBadge: 'Xyz Overlay',
    description:
      'Galaktički lov na Brojeve: Number 39: Utopia, Galaxy-Eyes i Xyz Overlay jedinice.',
    bannerImage: '/assets/worlds/zexal_heartland.jpg',
    accentColor: '#a855f7',
    defaultFormat: 'CLASSIC_DM',
    tutorialPuzzleId: 'puzzle_zexal_xyz',
  },
  {
    id: 'ARCV',
    shortLabel: 'ARC-V',
    name: 'Yu-Gi-Oh! ARC-V',
    location: 'Miami City · Action Arena',
    mechanicBadge: 'Pendulum Scale',
    description:
      'Dimenzioni spektakl: Odd-Eyes Pendulum Dragon i eksplozivni Pendulum Summon.',
    bannerImage: '/assets/worlds/arcv_miami.jpg',
    accentColor: '#f43f5e',
    defaultFormat: 'CLASSIC_DM',
    tutorialPuzzleId: 'puzzle_arcv_pendulum',
  },
  {
    id: 'VRAINS',
    shortLabel: 'VRAINS',
    name: 'Yu-Gi-Oh! VRAINS',
    location: 'LINK VRAINS Cyberspace',
    mechanicBadge: 'Link Circuit',
    description:
      'Digitalna mreža: Playmaker vs Revolver, Decode Talker i Borreload Dragon.',
    bannerImage: '/assets/worlds/vrains_nexus.jpg',
    accentColor: '#38bdf8',
    defaultFormat: 'CLASSIC_DM',
    tutorialPuzzleId: 'puzzle_vrains_link',
  },
  {
    id: 'SEVENS',
    shortLabel: 'SEVENS',
    name: 'Yu-Gi-Oh! SEVENS',
    location: 'Goha City · Rush Arena',
    mechanicBadge: 'Rush Duel ∞',
    description:
      'Neograničeni Normal Summon i Draw do 5 karata svakog poteza sa Sevens Road Magician!',
    bannerImage: '/assets/worlds/rush_goha.jpg',
    accentColor: '#fb923c',
    defaultFormat: 'RUSH_DUEL',
    tutorialPuzzleId: 'puzzle_rush_blitz',
  },
  {
    id: 'GORUSH',
    shortLabel: 'GO RUSH!!',
    name: 'Yu-Gi-Oh! GO RUSH!!',
    location: 'Mutsuba Town · Velgear',
    mechanicBadge: 'Galaxy Rush ∞',
    description:
      'Kosmički Rush Dueli: Yudias Velgear i Galactica Oblivion!',
    bannerImage: '/assets/worlds/rush_goha.jpg',
    accentColor: '#22d3ee',
    defaultFormat: 'RUSH_DUEL',
    tutorialPuzzleId: 'puzzle_rush_blitz',
  },
];

export const DUEL_WORLDS: Record<DuelWorldId, DuelWorldInfo> =
  Object.fromEntries(DUEL_WORLD_LIST.map((w) => [w.id, w])) as Record<
    DuelWorldId,
    DuelWorldInfo
  >;

export function getDuelWorld(id: DuelWorldId): DuelWorldInfo {
  return DUEL_WORLDS[id] ?? DUEL_WORLDS.DM;
}

export function getCharactersForWorld(worldId: DuelWorldId): CharacterProfile[] {
  return CHARACTER_LIST.filter((ch) => ch.era === worldId);
}
