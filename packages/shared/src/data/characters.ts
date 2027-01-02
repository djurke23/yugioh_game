import type { FormatId } from '../types/formats.js';
import {
  KAIBA_STARTER_CLASSIC,
  KAIBA_STARTER_SPEED,
  YUGI_STARTER_CLASSIC,
  YUGI_STARTER_SPEED,
} from './starterDecks.js';

export type CharacterId =
  | 'yugi'
  | 'kaiba'
  | 'joey'
  | 'mai'
  | 'pegasus'
  | 'marik'
  | 'jaden'
  | 'zane'
  | 'yusei'
  | 'yuma'
  | 'yuya'
  | 'yusaku'
  | 'yuga'
  | 'yudias'
  | 'jack'
  | 'kite'
  | 'revolver'
  | 'bakura'
  | 'dartz'
  | 'ishizu'
  | 'jesse'
  | 'akiza'
  | 'tea'
  | 'weevil'
  | 'rex'
  | 'mako'
  | 'keith'
  | 'odion'
  | 'paradox'
  | 'mokuba'
  | 'espa'
  | 'tristan'
  | 'solomon'
  | 'duke'
  | 'bonz'
  | 'arkana'
  | 'lumis_umbra'
  | 'rebecca';

export type SkillId =
  | 'destiny_draw'
  | 'power_of_dark'
  | 'peak_performance'
  | 'beatdown'
  | 'last_gamble'
  | 'field_of_warriors'
  | 'harpies_hunting_ground'
  | 'aroma_strategy'
  | 'creator'
  | 'draw_sense_spell'
  | 'shadow_game'
  | 'power_of_tributed'
  | 'hero_skyscraper'
  | 'miracle_draw'
  | 'cyber_style'
  | 'fusion_reserve_cyber'
  | 'mark_of_the_dragon'
  | 'tuning_accel'
  | 'zexal_weapon'
  | 'overlay_network'
  | 'pendulum_showtime'
  | 'swing_of_pendulum'
  | 'storm_access'
  | 'cynet_field'
  | 'sevens_road_rush'
  | 'rush_draw_spirit'
  | 'galactica_force'
  | 'velgear_photon_surge'
  | 'resonator_tuning'
  | 'king_crimson_burn'
  | 'photon_shift'
  | 'galaxy_photon_burst'
  | 'rokket_launch'
  | 'borrel_overclock'
  | 'destiny_board_curse'
  | 'dark_sanctuary_boost'
  | 'seal_of_orichalcos_skill'
  | 'orichalcos_wrath'
  | 'necrovalley_tomb'
  | 'millennium_foresight'
  | 'crystal_transcendence'
  | 'rainbow_overdrive'
  | 'black_rose_garden'
  | 'thorn_bloom_synchro'
  | 'holy_guard'
  | 'duel_standby'
  | 'parasite_infestation'
  | 'insect_uprising'
  | 'dinosaur_kingdom'
  | 'titan_showdown'
  | 'mythic_depths'
  | 'menace_from_the_deep'
  | 'switcheroo'
  | 'sleight_of_hand'
  | 'chain_reaction'
  | 'endless_trap_hell'
  | 'elements_unite'
  | 'labyrinth_builder'
  | 'see_you_later'
  | 'monstermorph_evolution'
  | 'cyber_energy_shock'
  | 'psychic_onslaught'
  | 'super_strength'
  | 'battleguard_echo'
  | 'grandpas_cards'
  | 'ancient_rules_skill'
  | 'dice_dimension'
  | 'summon_dice'
  | 'straight_to_the_grave'
  | 'posthumous_army'
  | 'trick_up_the_sleeve'
  | 'master_of_magicians'
  | 'light_and_dark'
  | 'masked_tribute'
  | 'child_prodigy'
  | 'emerald_cure';

export interface CharacterSkillMeta {
  id: SkillId;
  name: string;
  description: string;
  kind: 'PASSIVE_START_OF_DUEL' | 'ACTIVATED_MAIN_PHASE';
  maxUsesPerDuel: number;
  unlockLevel: number;
}

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  title: string;
  era: 'DM' | 'GX' | '5DS' | 'ZEXAL' | 'ARCV' | 'VRAINS' | 'SEVENS' | 'GORUSH';
  portraitUrl: string;
  accentColor: string;
  aceCardId: number;
  aceDialogue: string;
  skillDialogue: string;
  victoryDialogue: string;
  unlockedByDefault: boolean;
  unlockCostGold: number;
  unlockHint: string;
  skills: CharacterSkillMeta[];
  decks: Record<'CLASSIC_DM' | 'SPEED_DUEL', { mainDeck: number[]; extraDeck: number[] }>;
}

export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  yugi: {
    id: 'yugi',
    name: 'Yugi Muto',
    title: 'King of Games',
    era: 'DM',
    portraitUrl: '/portraits/yugi.jpg',
    accentColor: '#8b5cf6',
    aceCardId: 46986414,
    aceDialogue: 'Veruj u Srce Karata! Dođi, moj najverniji magu — Dark Magician!',
    skillDialogue: 'Sada se sve menja! Aktiviram svoju veštinu!',
    victoryDialogue: 'Srce Karata nas je ponovo dovelo do pobede!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Početni lik',
    skills: [
      {
        id: 'destiny_draw',
        name: 'Destiny Draw',
        description:
          'Jednom po duelu (kada imaš ≤ 70% LP): Izaberi BILO KOJU kartu iz svog špila i dodaj je u ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'power_of_dark',
        name: 'Power of Dark',
        description:
          'Početak duela: Automatski postavlja Field Spell "Yami" (+200 ATK/DEF za Fiend i Spellcaster).',
        kind: 'PASSIVE_START_OF_DUEL',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      CLASSIC_DM: {
        mainDeck: YUGI_STARTER_CLASSIC.mainDeck,
        extraDeck: YUGI_STARTER_CLASSIC.extraDeck,
      },
      SPEED_DUEL: {
        mainDeck: YUGI_STARTER_SPEED.mainDeck,
        extraDeck: YUGI_STARTER_SPEED.extraDeck,
      },
    },
  },

  kaiba: {
    id: 'kaiba',
    name: 'Seto Kaiba',
    title: 'CEO of KaibaCorp',
    era: 'DM',
    portraitUrl: '/portraits/kaiba.jpg',
    accentColor: '#0ea5e9',
    aceCardId: 89631139,
    aceDialogue: 'Drhti pred apsolutnom moći! Prizivam Blue-Eyes White Dragon!',
    skillDialogue: 'Pokazaću ti razliku između amatera i šampiona!',
    victoryDialogue: 'Predvidljivo. Niko ne može zaustaviti Blue-Eyes!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Početni lik',
    skills: [
      {
        id: 'peak_performance',
        name: 'Peak Performance',
        description:
          'Početak duela: Automatski postavlja Field Spell "Mountain" (+200 ATK/DEF za Dragon/Winged Beast/Thunder).',
        kind: 'PASSIVE_START_OF_DUEL',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'beatdown',
        name: 'Beatdown!',
        description:
          '2× po duelu u Main Phase: Sva tvoja face-up čudovišta dobijaju +300 ATK do kraja poteza.',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 2,
        unlockLevel: 3,
      },
    ],
    decks: {
      CLASSIC_DM: {
        mainDeck: KAIBA_STARTER_CLASSIC.mainDeck,
        extraDeck: KAIBA_STARTER_CLASSIC.extraDeck,
      },
      SPEED_DUEL: {
        mainDeck: KAIBA_STARTER_SPEED.mainDeck,
        extraDeck: KAIBA_STARTER_SPEED.extraDeck,
      },
    },
  },

  joey: {
    id: 'joey',
    name: 'Joey Wheeler',
    title: 'Red-Eyes Gambler',
    era: 'DM',
    portraitUrl: '/portraits/joey.jpg',
    accentColor: '#f97316',
    aceCardId: 74677422,
    aceDialogue: 'Ajmo druže! Spali sve pred sobom — Red-Eyes Black Dragon!',
    skillDialogue: 'Sve na jednu kocku — ovo je moj trenutak!',
    victoryDialogue: 'Haha! Video si to, Yugi?! Bruklinški stil!',
    unlockedByDefault: false,
    unlockCostGold: 600,
    unlockHint: 'Pobedi Joey-a u Duelist Kingdom-u ili kupi u Shop-u',
    skills: [
      {
        id: 'last_gamble',
        name: 'Last Gamble',
        description:
          'Jednom po duelu (od 4. poteza): Spusti LP na 100, baci kockicu (1–6) i vuci toliko karata!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'field_of_warriors',
        name: 'Field of the Warriors',
        description:
          'Početak duela: Automatski postavlja Field Spell "Sogen" (+200 ATK/DEF za Warrior & Beast-Warrior).',
        kind: 'PASSIVE_START_OF_DUEL',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          74677422, 74677422, // 2x Red-Eyes Black Dragon
          71625222, 71625222, // 2x Time Wizard
          14898066, 14898066, // 2x Vorse Raider
          5053103, 5053103, // 2x Battle Ox
          91152256, 91152256, // 2x Celtic Guardian
          78193831, // Buster Blader
          55144522, // Pot of Greed
          79571449, // Graceful Charity
          86318356, // Sogen
          40619825, // Axe of Despair
          70046172, // Rush Recklessly
          83764718, // Monster Reborn
          4206964, // Trap Hole
          56120475, // Sakuretsu Armor
          12607053, // Waboku
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          74677422, 74677422, 74677422,
          78193831, 78193831,
          70781052, 70781052,
          71625222, 71625222,
          14898066, 14898066, 14898066,
          5053103, 5053103, 5053103,
          91152256, 91152256,
          26202165, 26202165,
          54652250, 54652250,
          55144522, 79571449, 83764718, 24094653,
          86318356, 86318356, 40619825, 40619825,
          70046172, 70046172, 5318639, 66788016,
          4206964, 4206964, 56120475, 56120475,
          12607053, 51482758, 3819470,
        ],
        extraDeck: [11901678], // Black Skull Dragon
      },
    },
  },

  mai: {
    id: 'mai',
    name: 'Mai Valentine',
    title: 'Harpie Tempest',
    era: 'DM',
    portraitUrl: '/portraits/mai.jpg',
    accentColor: '#d946ef',
    aceCardId: 18144506,
    aceDialogue: 'Oseti oluju perja! Harpie strategija te melje!',
    skillDialogue: 'Elegancija i preciznost — moja veština je spremna!',
    victoryDialogue: 'Da li si zaista mislio da možeš protiv mene?',
    unlockedByDefault: false,
    unlockCostGold: 800,
    unlockHint: 'Pobedi Mai u Duelist Kingdom-u ili kupi u Shop-u',
    skills: [
      {
        id: 'harpies_hunting_ground',
        name: "Harpies' Hunting Ground",
        description:
          'Jednom po duelu u Main Phase: Uništi 1 protivničku Spell ili Trap kartu na tabli!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'aroma_strategy',
        name: 'Aroma Strategy',
        description:
          '2× po duelu u Main Phase: Ako imaš ≤ 3 karte u ruci, vuci 1 kartu iz špila.',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 2,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          78193831, // Buster Blader
          30113682, // Judge Man
          87796900, 87796900, // 2x Winged Dragon #1
          50930991, 50930991, // 2x Neo
          14898066, 14898066, // 2x Vorse Raider
          93920745, 93920745, // 2x Penguin Soldier
          31560081, // Magician of Faith
          18144506, // Harpie's Feather Duster
          55144522, // Pot of Greed
          50913601, // Mountain
          70046172, // Rush Recklessly
          14087893, // Book of Moon
          44095762, // Mirror Force
          29401950, // Bottomless Trap Hole
          60082869, // Dust Tornado
          51482758, // Reinforcements
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          78193831, 78193831,
          30113682, 30113682,
          87796900, 87796900, 87796900,
          50930991, 50930991, 50930991,
          14898066, 14898066, 14898066,
          93920745, 93920745, 93920745,
          31560081, 31560081,
          7089711, 7089711,
          18144506, 55144522, 79571449, 83764718,
          50913601, 50913601, 70046172, 70046172,
          14087893, 14087893, 5318639, 99597615,
          44095762, 29401950, 29401950, 60082869,
          60082869, 51482758, 3819470, 77414722,
        ],
        extraDeck: [],
      },
    },
  },

  pegasus: {
    id: 'pegasus',
    name: 'Maximillion Pegasus',
    title: 'Creator of Duel Monsters',
    era: 'DM',
    portraitUrl: '/portraits/pegasus.jpg',
    accentColor: '#e11d48',
    aceCardId: 70781052,
    aceDialogue: 'Oh, Yugi-boy! Moje Millennium Oko je već videlo tvoj poraz!',
    skillDialogue: 'Kao tvorac ove igre, menjam pravila u svoju korist!',
    victoryDialogue: 'Magnificent! Tvoj špil je sada deo moje kolekcije!',
    unlockedByDefault: false,
    unlockCostGold: 1200,
    unlockHint: 'Pobedi Pegasusa u finalu Duelist Kingdom-a ili kupi u Shop-u',
    skills: [
      {
        id: 'creator',
        name: 'Creator',
        description:
          'Jednom po duelu (od 3. poteza, ≤ 70% LP): Dodaje moćni "Pot of Greed" ili "Monster Reborn" direktno u tvoju ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'draw_sense_spell',
        name: 'Draw Sense: Spell',
        description:
          'Jednom po duelu (kada imaš ≤ 75% LP): Dodaj nasumičnu Spell kartu iz svog špila u ruku.',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          70781052, 70781052, // 2x Summoned Skull
          97590747, 97590747, // 2x La Jinn
          24611934, 24611934, // 2x Ryu-Kishin Powered
          31560081, 31560081, // 2x Magician of Faith
          78010363, // Witch of the Black Forest
          54652250, // Man-Eater Bug
          55144522, // Pot of Greed
          79571449, // Graceful Charity
          4031928, // Change of Heart
          12580477, // Raigeki
          59197169, // Yami
          65169794, // Black Pendant
          62279055, // Magic Cylinder
          41420027, // Solemn Judgment
          77414722, // Magic Jammer
          53582587, // Torrential Tribute
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          70781052, 70781052, 70781052,
          97590747, 97590747, 97590747,
          24611934, 24611934, 24611934,
          31560081, 31560081,
          28933734, 28933734,
          78010363, 78010363,
          26202165, 26202165,
          54652250, 54652250, 93920745,
          55144522, 79571449, 4031928, 12580477,
          53129443, 83764718, 59197169, 59197169,
          65169794, 65169794, 14087893, 5318639,
          62279055, 62279055, 41420027, 41420027,
          77414722, 53582587, 44095762, 97077563,
        ],
        extraDeck: [],
      },
    },
  },

  marik: {
    id: 'marik',
    name: 'Marik Ishtar',
    title: 'Master of the Shadow Realm',
    era: 'DM',
    portraitUrl: '/portraits/marik.jpg',
    accentColor: '#a855f7',
    aceCardId: 77585513,
    aceDialogue: 'Uđi u Igru Senki! Jinzo i tama gutaju tvoje nade!',
    skillDialogue: 'Oseti bol Igre Senki — aktiviram svoju moć!',
    victoryDialogue: 'Tvoja duša sada pripada Shadow Realm-u!',
    unlockedByDefault: false,
    unlockCostGold: 1600,
    unlockHint: 'Pobedi Marika u finalu Battle City-ja ili kupi u Shop-u',
    skills: [
      {
        id: 'shadow_game',
        name: 'Shadow Game',
        description:
          '2× po duelu u Main Phase: Nanosi 500 direktne Shadow štete protivničkim LP!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 2,
        unlockLevel: 1,
      },
      {
        id: 'power_of_tributed',
        name: 'Power of the Tributed',
        description:
          'Jednom po duelu u Main Phase: Tvoje najjače face-up čudovište dobija +800 ATK do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          77585513, 77585513, // 2x Jinzo
          70781052, // Summoned Skull
          97590747, 97590747, // 2x La Jinn
          14898066, 14898066, // 2x Vorse Raider
          26202165, // Sangan
          78010363, // Witch
          54652250, // Man-Eater Bug
          12580477, // Raigeki
          53129443, // Dark Hole
          83764718, // Monster Reborn
          19523799, // Ookazi
          46130346, // Hinotama
          65169794, // Black Pendant
          83555666, // Ring of Destruction
          62279055, // Magic Cylinder
          53582587, // Torrential Tribute
          29401950, // Bottomless Trap Hole
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          77585513, 77585513, 77585513,
          70781052, 70781052,
          97590747, 97590747, 97590747,
          14898066, 14898066, 14898066,
          24611934, 24611934,
          26202165, 26202165,
          78010363, 78010363,
          54652250, 54652250, 28933734,
          12580477, 53129443, 83764718, 55144522,
          79571449, 19523799, 19523799, 46130346,
          46130346, 65169794, 65169794, 59197169,
          83555666, 83555666, 62279055, 62279055,
          53582587, 29401950, 29401950, 41420027,
        ],
        extraDeck: [],
      },
    },
  },

  jaden: {
    id: 'jaden',
    name: 'Jaden Yuki',
    title: 'Slifer Red Prodigy (GX)',
    era: 'GX',
    portraitUrl: '/portraits/jaden.jpg',
    accentColor: '#ef4444',
    aceCardId: 35809262, // Elemental HERO Flame Wingman
    aceDialogue: 'Get your game on! Fusion Summon — Elemental HERO Flame Wingman!',
    skillDialogue: 'Sada postaje zabavno! Aktiviram HERO veštinu!',
    victoryDialogue: 'To je bio sjajan duel! Vidimo se na Duel Akademiji!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'GX Era Preview lik (otključan!)',
    skills: [
      {
        id: 'hero_skyscraper',
        name: 'Skyscraper!',
        description:
          'Početak duela: Automatski postavlja GX Field Spell "Skyscraper" (+1000 ATK za Elemental HERO u Battle Phase!).',
        kind: 'PASSIVE_START_OF_DUEL',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'miracle_draw',
        name: 'Fusion Time!',
        description:
          'Jednom po duelu u Main Phase: Dodaje "Polymerization" direktno u tvoju ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          21844576, 21844576, 21844576, // 3x Avian
          58932615, 58932615, 58932615, // 3x Burstinatrix
          20721928, 20721928, // 2x Sparkman
          84327329, 84327329, // 2x Clayman
          24094653, 24094653, 24094653, // 3x Polymerization
          63035430, // Skyscraper
          55144522, // Pot of Greed
          83764718, // Monster Reborn
          70046172, // Rush Recklessly
          44095762, // Mirror Force
          56120475, // Sakuretsu Armor
          4206964,  // Trap Hole
        ],
        extraDeck: [35809262, 35809262, 61204971],
      },
      CLASSIC_DM: {
        mainDeck: [
          21844576, 21844576, 21844576,
          58932615, 58932615, 58932615,
          20721928, 20721928, 20721928,
          84327329, 84327329, 84327329,
          14898066, 14898066,
          50930991, 50930991,
          26202165, 26202165,
          54652250, 54652250,
          24094653, 24094653, 24094653,
          63035430, 63035430,
          55144522, 79571449, 83764718, 12580477,
          5318639, 14087893, 70046172, 70046172,
          44095762, 56120475, 56120475, 4206964,
          62279055, 3819470, 97077563,
        ],
        extraDeck: [35809262, 35809262, 61204971, 61204971],
      },
    },
  },

  zane: {
    id: 'zane',
    name: 'Zane Truesdale',
    title: 'Kaiser of Obelisk Blue (GX)',
    era: 'GX',
    portraitUrl: '/portraits/zane.jpg',
    accentColor: '#0284c7',
    aceCardId: 1546123, // Cyber End Dragon
    aceDialogue: 'Oseti savršenstvo Cyber stila! Fusion Summon — Cyber End Dragon!',
    skillDialogue: 'Bez milosti. Aktiviram Cyber tehniku!',
    victoryDialogue: 'Poštuj svog protivnika, ali uvek igraj za pobedu.',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'GX Cyber Dragon lik (otključan!)',
    skills: [
      {
        id: 'cyber_style',
        name: 'Cyber Style!',
        description:
          'Jednom po duelu u Main Phase (kada imaš ≤ 75% LP): Dodaje "Cyber Dragon" u ruku za instant napad ili fuziju!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'fusion_reserve_cyber',
        name: 'Power Bond Overdrive',
        description:
          'Jednom po duelu u Main Phase: Dodaje "Power Bond" (dupli ATK za Machine Fuzije!) direktno u ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          70095154, 70095154, 70095154, // 3x Cyber Dragon
          14898066, 14898066, // 2x Vorse Raider
          30113682, 30113682, // 2x Judge Man
          77585513, // Jinzo
          26202165, // Sangan
          37630732, 37630732, // 2x Power Bond
          24094653, 24094653, // 2x Polymerization
          55144522, // Pot of Greed
          83764718, // Monster Reborn
          5318639,  // MST
          70046172, // Rush Recklessly
          44095762, // Mirror Force
          56120475, // Sakuretsu Armor
          41420027, // Solemn Judgment
        ],
        extraDeck: [1546123, 74157028, 74157028],
      },
      CLASSIC_DM: {
        mainDeck: [
          70095154, 70095154, 70095154,
          77585513, 77585513,
          14898066, 14898066, 14898066,
          97590747, 97590747, 97590747,
          50930991, 50930991,
          26202165, 26202165,
          78010363, 78010363,
          54652250, 54652250,
          37630732, 37630732, 37630732,
          24094653, 24094653, 24094653,
          55144522, 79571449, 83764718, 12580477,
          53129443, 5318639, 5318639, 14087893,
          40619825, 44095762, 56120475, 56120475,
          62279055, 29401950, 41420027,
        ],
        extraDeck: [1546123, 1546123, 74157028, 74157028],
      },
    },
  },

  yusei: {
    id: 'yusei',
    name: 'Yusei Fudo',
    title: 'Turbo Duelist · Signer (5D\'s)',
    era: '5DS',
    portraitUrl: '/portraits/yusei.jpg',
    accentColor: '#10b981',
    aceCardId: 44508094, // Stardust Dragon
    aceDialogue: 'Sakupljene zvezde stvaraju novu silu! Synchro Summon — Stardust Dragon!',
    skillDialogue: 'Svaka karta ima svoju vrednost! Aktiviram Signer veštinu!',
    victoryDialogue: 'Going fast makes me feel alive! Sjajan duel!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: '5D\'s Synchro Era lik (otključan!)',
    skills: [
      {
        id: 'mark_of_the_dragon',
        name: 'Mark of the Dragon',
        description:
          'Jednom po duelu u Main Phase: Dodaje "Junk Synchron" (Lv3 Tuner) direktno u ruku za Synchro kombo!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'tuning_accel',
        name: 'Accel Tuning (+300)',
        description:
          '2× po duelu u Main Phase: Sva tvoja Synchro i Warrior čudovišta dobijaju +400 ATK do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 2,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          63977008, 63977008, 63977008, // 3x Junk Synchron (Lv3 Tuner)
          20932152, 20932152, // 2x Quickdraw Synchron (Lv5 Tuner)
          71971554, 71971554, 71971554, // 3x Speed Warrior (Lv2)
          62125438, 62125438, // 2x Synchron Explorer (Lv2)
          91152256, 91152256, // 2x Celtic Guardian (Lv4 -> 5+3=8 or 4+3)
          14898066, // Vorse Raider (Lv4)
          55144522, // Pot of Greed
          83764718, // Monster Reborn
          70046172, // Rush Recklessly
          5318639,  // MST
          44095762, // Mirror Force
          56120475, // Sakuretsu Armor
          97077563, // Call of the Haunted
        ],
        extraDeck: [44508094, 44508094, 60800381, 60800381],
      },
      CLASSIC_DM: {
        mainDeck: [
          63977008, 63977008, 63977008,
          20932152, 20932152, 20932152,
          71971554, 71971554, 71971554,
          62125438, 62125438, 62125438,
          91152256, 91152256, 91152256,
          14898066, 14898066,
          50930991, 50930991,
          26202165, 26202165,
          54652250, 54652250,
          55144522, 79571449, 83764718, 12580477,
          53129443, 5318639, 5318639, 14087893,
          70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 97077563,
          62279055, 29401950,
        ],
        extraDeck: [44508094, 44508094, 60800381, 60800381],
      },
    },
  },

  yuma: {
    id: 'yuma',
    name: 'Yuma Tsukumo',
    title: 'Key Holder · Xyz Champion (ZEXAL)',
    era: 'ZEXAL',
    portraitUrl: '/portraits/yuma.jpg',
    accentColor: '#f59e0b',
    aceCardId: 84013237, // Number 39: Utopia
    aceDialogue: 'Gradim Overlay Mrežu! Xyz Summon — pojavi se, Number 39: Utopia!',
    skillDialogue: 'Feeling the flow! Aktiviram ZEXAL veštinu!',
    victoryDialogue: 'High-five the sky! Pobeda je naša!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'ZEXAL Xyz Era lik (otključan!)',
    skills: [
      {
        id: 'overlay_network',
        name: 'Overlay Network!',
        description:
          'Jednom po duelu u Main Phase: Dodaje "Gagaga Magician" (Lv4) direktno u ruku za brzi Rank 4 Xyz Summon!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'zexal_weapon',
        name: 'ZEXAL Weapon (+1000)',
        description:
          'Jednom po duelu u Main Phase: Tvoje najjače Xyz čudovište dobija +1000 ATK do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          26082117, 26082117, 26082117, // 3x Gagaga Magician (Lv4)
          91152256, 91152256, 91152256, // 3x Celtic Guardian (Lv4)
          14898066, 14898066, 14898066, // 3x Vorse Raider (Lv4)
          50930991, 50930991, // 2x Neo the Magic Swordsman (Lv4)
          40640057, // Kuriboh
          72302403, // Swords of Revealing Light
          55144522, // Pot of Greed
          83764718, // Monster Reborn
          70046172, // Rush Recklessly
          5318639,  // MST
          44095762, // Mirror Force
          56120475, // Sakuretsu Armor
          97077563, // Call of the Haunted
        ],
        extraDeck: [84013237, 84013237, 12014404, 12014404],
      },
      CLASSIC_DM: {
        mainDeck: [
          26082117, 26082117, 26082117,
          91152256, 91152256, 91152256,
          14898066, 14898066, 14898066,
          50930991, 50930991, 50930991,
          97590747, 97590747, 97590747,
          15025844, 15025844,
          40640057, 40640057,
          26202165, 26202165,
          72302403, 72302403,
          55144522, 79571449, 83764718, 12580477,
          53129443, 5318639, 5318639, 14087893,
          70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 97077563,
          62279055, 29401950,
        ],
        extraDeck: [84013237, 84013237, 12014404, 12014404],
      },
    },
  },
  yuya: {
    id: 'yuya',
    name: 'Yuya Sakaki',
    title: 'ARC-V Pendulum Entertainer',
    era: 'ARCV',
    portraitUrl: '/portraits/yuya.jpg',
    accentColor: '#ef4444',
    aceCardId: 16178681,
    aceDialogue: 'Dame i gospodo! Njihaj se, klatno duše — Odd-Eyes Pendulum Dragon!',
    skillDialogue: 'Šou tek počinje! Pendulum Energija se pali!',
    victoryDialogue: 'Osmeh za publiku — to je pravi Entertainment Duel!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Otključan za ARC-V dimenziju',
    skills: [
      {
        id: 'pendulum_showtime',
        name: 'Pendulum Showtime!',
        description:
          'Jednom po duelu u Main Phase: Dodaje "Pendulum Call" u ruku i daje svim tvojim čudovištima +300 ATK do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'swing_of_pendulum',
        name: 'Swing of Pendulum',
        description:
          'Jednom po duelu (kada imaš ≤ 70% LP): Specijalno prizovi "Odd-Eyes Pendulum Dragon" pravo na tablu!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          16178681, 16178681,
          40318957, 40318957, 40318957,
          94415058, 94415058,
          20409757, 20409757,
          14898066, 14898066,
          53208660, 53208660,
          55144522, 83764718, 70046172, 5318639, 44095762, 56120475, 97077563,
        ],
        extraDeck: [84013237, 12014404],
      },
      CLASSIC_DM: {
        mainDeck: [
          16178681, 16178681, 16178681,
          40318957, 40318957, 40318957,
          94415058, 94415058, 94415058,
          20409757, 20409757, 20409757,
          14898066, 14898066, 14898066,
          97590747, 97590747, 97590747,
          26202165, 26202165,
          53208660, 53208660, 53208660,
          55144522, 79571449, 83764718, 12580477,
          53129443, 5318639, 5318639, 14087893,
          70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 97077563,
          62279055, 29401950,
        ],
        extraDeck: [84013237, 12014404],
      },
    },
  },
  yusaku: {
    id: 'yusaku',
    name: 'Playmaker (Yusaku)',
    title: 'VRAINS Cyberse Link Master',
    era: 'VRAINS',
    portraitUrl: '/portraits/yusaku.jpg',
    accentColor: '#0ea5e9',
    aceCardId: 1861629,
    aceDialogue: 'Pojavi se, kolo koje vodi u budućnost! Link Summon — Decode Talker!',
    skillDialogue: 'Into the VRAINS! Aktiviram Storm Access!',
    victoryDialogue: 'Tri razloga zašto si izgubio — moja Link mreža je nepobediva.',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Otključan za VRAINS Link mrežu',
    skills: [
      {
        id: 'cynet_field',
        name: 'Cynet Universe',
        description:
          'Početak duela: Automatski aktivira Field Spell "Cynet Universe" (+300 ATK za sve Cyberse čudovišta)!',
        kind: 'PASSIVE_START_OF_DUEL',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'storm_access',
        name: 'Storm Access!',
        description:
          'Jednom po duelu (kada imaš ≤ 70% LP): Dodaje "Cyberse Wizard" u ruku i daje svim Cyberse čudovištima +500 ATK!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          36033786, 36033786, 36033786,
          14898066, 14898066, 14898066,
          91152256, 91152256,
          97590747, 97590747,
          61583217, 61583217,
          55144522, 83764718, 70046172, 5318639, 44095762, 56120475, 97077563, 73915051,
        ],
        extraDeck: [1861629, 1861629, 5043010, 98978921],
      },
      CLASSIC_DM: {
        mainDeck: [
          36033786, 36033786, 36033786,
          14898066, 14898066, 14898066,
          97590747, 97590747, 97590747,
          91152256, 91152256, 91152256,
          50930991, 50930991, 50930991,
          26202165, 26202165, 78010363, 78010363,
          61583217, 61583217, 61583217,
          73915051, 73915051,
          55144522, 79571449, 83764718, 12580477,
          53129443, 5318639, 5318639, 14087893,
          70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 97077563,
          62279055,
        ],
        extraDeck: [1861629, 1861629, 5043010, 98978921],
      },
    },
  },
  yuga: {
    id: 'yuga',
    name: 'Yuga Ohdo',
    title: 'SEVENS Rush Duel Inventor',
    era: 'SEVENS',
    portraitUrl: '/portraits/yuga.jpg',
    accentColor: '#f59e0b',
    aceCardId: 41721210,
    aceDialogue: 'Vreme je za moj put! Rush Road Fusion — Dark Magician the Dragon Knight!',
    skillDialogue: 'Hajde da ubrzamo ritam! Rush Road aktivacija!',
    victoryDialogue: 'To je bio pravi Rush Duel — brzo, zabavno i nezaboravno!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Otključan za SEVENS Rush stil',
    skills: [
      {
        id: 'sevens_road_rush',
        name: 'Sevens Road Rush!',
        description:
          'Jednom po duelu u Main Phase: Vučeš 1 dodatnu kartu i svi tvoji Spellcaster/Dragon dobijaju +300 ATK do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'rush_draw_spirit',
        name: 'Road of Magic (+600)',
        description:
          'Jednom po duelu u Main Phase: Tvoje najjače čudovište dobija +600 ATK do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          46986414, 46986414,
          28279543, 28279543,
          38033121, 38033121,
          50930991, 50930991, 50930991,
          97590747, 97590747,
          24094653, 24094653,
          55144522, 83764718, 70046172, 5318639, 44095762, 56120475, 97077563,
        ],
        extraDeck: [41721210, 41721210],
      },
      CLASSIC_DM: {
        mainDeck: [
          46986414, 46986414, 46986414,
          28279543, 28279543, 28279543,
          38033121, 38033121,
          50930991, 50930991, 50930991,
          97590747, 97590747, 97590747,
          15025844, 15025844, 15025844,
          26202165, 26202165, 78010363,
          24094653, 24094653, 24094653,
          59197169, 59197169,
          55144522, 79571449, 83764718, 12580477,
          53129443, 5318639, 5318639, 14087893,
          70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 97077563,
        ],
        extraDeck: [41721210, 41721210],
      },
    },
  },
  yudias: {
    id: 'yudias',
    name: 'Yudias Velgear',
    title: 'GO RUSH!! Galaxy Commander',
    era: 'GORUSH',
    portraitUrl: '/portraits/yudias.jpg',
    accentColor: '#38bdf8',
    aceCardId: 93717133,
    aceDialogue: 'Svetlosti svemira, spusti se na ovu arenu — Galaxy-Eyes Photon Dragon!',
    skillDialogue: 'Za mir moje galaksije! Aktiviram Galactica Force!',
    victoryDialogue: 'Čast mi je bila da se borim protiv tebe, zemaljski duelisto!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Otključan za GO RUSH!! Galaksiju',
    skills: [
      {
        id: 'galactica_force',
        name: 'Galactica Force (+400)',
        description:
          'Jednom po duelu u Main Phase: Sva tvoja LIGHT i Dragon čudovišta dobijaju +400 ATK do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'velgear_photon_surge',
        name: 'Velgear Photon Surge',
        description:
          'Jednom po duelu u Main Phase: Dodaje "Photon Thrasher" (2100 ATK) direktno u tvoju ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          93717133, 93717133,
          65367484, 65367484, 65367484,
          98555327, 98555327,
          14898066, 14898066,
          50930991, 50930991,
          50913601, 55144522, 83764718, 70046172, 5318639, 44095762, 56120475, 97077563, 12580477,
        ],
        extraDeck: [84013237, 12014404],
      },
      CLASSIC_DM: {
        mainDeck: [
          93717133, 93717133, 93717133,
          65367484, 65367484, 65367484,
          98555327, 98555327, 98555327,
          14898066, 14898066, 14898066,
          50930991, 50930991, 50930991,
          97590747, 97590747, 97590747,
          26202165, 26202165,
          50913601, 50913601,
          55144522, 79571449, 83764718, 12580477,
          53129443, 5318639, 5318639, 14087893,
          70046172, 70046172, 40619825, 40619825,
          44095762, 56120475, 56120475, 97077563,
          62279055, 29401950,
        ],
        extraDeck: [84013237, 12014404],
      },
    },
  },
  jack: {
    id: 'jack',
    name: 'Jack Atlas',
    title: 'Master of Faster · 5D\'s King',
    era: '5DS',
    portraitUrl: '/portraits/jack.jpg',
    accentColor: '#ef4444',
    aceCardId: 70902743,
    aceDialogue: 'Duša vladara drhti! Neka grmljavina pokori arenu — Red Dragon Archfiend!',
    skillDialogue: 'Postoji samo jedan Kralj! Aktiviram moć grimiznog zmaja!',
    victoryDialogue: 'Apsolutna moć uvek pobeđuje. Pokloni se Kralju!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Legendarni 5D\'s Rival',
    skills: [
      {
        id: 'resonator_tuning',
        name: 'Resonator Tuning!',
        description: 'Jednom po duelu: Dodaje "Dark Resonator" (★3 Tuner) direktno u ruku za brzi Synchro Summon!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'king_crimson_burn',
        name: 'King Crimson (+500 ATK)',
        description: 'Jednom po duelu: Tvoj najjači Dragon/Synchro dobija +500 ATK i nanosi 400 Burn štete!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          97021916, 97021916, 97021916, // 3x Dark Resonator (Lv3 Tuner)
          70781052, 70781052, // 2x Summoned Skull (Lv6 -> +Lv3 = Lv9, or Lv5+Lv3=Lv8!)
          30113682, 30113682, // 2x Judge Man (Lv6)
          14898066, 14898066, 14898066, // 3x Vorse Raider (Lv4)
          97590747, 97590747, // 2x La Jinn (Lv4)
          55144522, 83764718, 70046172, 5318639, 44095762, 56120475, 97077563, 12580477,
        ],
        extraDeck: [70902743, 70902743, 73580471, 60800381],
      },
      CLASSIC_DM: {
        mainDeck: [
          97021916, 97021916, 97021916,
          63977008, 63977008,
          62125438, 62125438, 62125438,
          70781052, 70781052, 70781052,
          14898066, 14898066, 14898066,
          97590747, 97590747, 97590747,
          50930991, 50930991, 50930991,
          26202165, 26202165, 50913601, 50913601,
          55144522, 79571449, 83764718, 12580477,
          53129443, 5318639, 5318639, 14087893,
          70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 97077563, 62279055,
        ],
        extraDeck: [70902743, 70902743, 44508094, 73580471, 60800381],
      },
    },
  },
  kite: {
    id: 'kite',
    name: 'Kite Tenjo',
    title: 'ZEXAL Number Hunter',
    era: 'ZEXAL',
    portraitUrl: '/portraits/kite.jpg',
    accentColor: '#38bdf8',
    aceCardId: 39272762,
    aceDialogue: 'Učiniću da zadrhti galaksija! Xyz Summon — Neo Galaxy-Eyes Photon Dragon (4500 ATK)!',
    skillDialogue: 'Spremi se za Photon Transformaciju!',
    victoryDialogue: 'Tvoj Number je sada moj. Lov je završen.',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Legendarni ZEXAL Rival',
    skills: [
      {
        id: 'photon_shift',
        name: 'Photon Shift!',
        description: 'Jednom po duelu: Dodaje "Galaxy-Eyes Photon Dragon" direktno u tvoju ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'galaxy_photon_burst',
        name: 'Photon Stream (+700)',
        description: 'Jednom po duelu: Tvoje najjače LIGHT/Dragon čudovište dobija +700 ATK do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          93717133, 93717133, 93717133, // 3x Galaxy-Eyes Photon Dragon (Lv8 -> Rank 8 Neo!)
          65367484, 65367484, 65367484, // 3x Photon Thrasher
          98555327, 98555327, 98555327, // 3x Galaxy Wizard
          14898066, 14898066, 50930991,
          55144522, 83764718, 70046172, 5318639, 44095762, 56120475, 97077563, 12580477,
        ],
        extraDeck: [39272762, 39272762, 84013237, 12014404],
      },
      CLASSIC_DM: {
        mainDeck: [
          93717133, 93717133, 93717133,
          65367484, 65367484, 65367484,
          98555327, 98555327, 98555327,
          89631139, 89631139,
          14898066, 14898066, 14898066,
          50930991, 50930991, 50930991,
          97590747, 97590747, 97590747,
          26202165, 26202165, 50913601, 50913601,
          55144522, 79571449, 83764718, 12580477,
          53129443, 5318639, 5318639, 14087893,
          70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 97077563, 62279055,
        ],
        extraDeck: [39272762, 39272762, 84013237, 12014404],
      },
    },
  },
  revolver: {
    id: 'revolver',
    name: 'Revolver (Varis)',
    title: 'Knight of Hanoi · Link-4',
    era: 'VRAINS',
    portraitUrl: '/portraits/revolver.jpg',
    accentColor: '#6366f1',
    aceCardId: 31833038,
    aceDialogue: 'Zatvoreno kolo se spaja! Link-4 Summon — Borreload Dragon (3000 ATK)!',
    skillDialogue: 'Hanoi protokol aktiviran! Pripremi se za udar!',
    victoryDialogue: 'Taktička nadmoć Vitezova Hanoja je neosporna.',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Legendarni VRAINS Rival',
    skills: [
      {
        id: 'rokket_launch',
        name: 'Rokket Launch!',
        description: 'Jednom po duelu: Dodaje "Scapegoat" u ruku za trenutni Link-4 Borreload Summon!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'borrel_overclock',
        name: 'Borrel Overclock (-500)',
        description: 'Jednom po duelu: Smanjuje ATK svih protivničkih čudovišta za -500 do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          36033786, 36033786, 36033786,
          14898066, 14898066, 14898066,
          97590747, 97590747, 97590747,
          73915051, 73915051, // 2x Scapegoat -> instant Link-4 Borreload Dragon!
          61583217,
          55144522, 83764718, 70046172, 5318639, 44095762, 56120475, 97077563, 12580477,
        ],
        extraDeck: [31833038, 31833038, 1861629, 98978921],
      },
      CLASSIC_DM: {
        mainDeck: [
          36033786, 36033786, 36033786,
          14898066, 14898066, 14898066,
          97590747, 97590747, 97590747,
          91152256, 91152256, 91152256,
          50930991, 50930991, 50930991,
          26202165, 26202165, 78010363, 78010363,
          73915051, 73915051, 73915051,
          61583217, 61583217,
          55144522, 79571449, 83764718, 12580477,
          53129443, 5318639, 5318639, 14087893,
          70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 97077563, 62279055,
        ],
        extraDeck: [31833038, 31833038, 1861629, 5043010, 98978921],
      },
    },
  },
  bakura: {
    id: 'bakura',
    name: 'Yami Bakura',
    title: 'Millennium Ring Occultist',
    era: 'DM',
    portraitUrl: '/portraits/bakura.jpg',
    accentColor: '#a855f7',
    aceCardId: 31829185,
    aceDialogue: 'Iz tame groblja ustaje moj okultni gospodar — Dark Necrofear!',
    skillDialogue: 'Millennium Prsten bira tvoju sudbinu!',
    victoryDialogue: 'Hehehe... Još jedna duša pripada Igri Senki!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Legendarni DM Rival',
    skills: [
      {
        id: 'destiny_board_curse',
        name: 'Destiny Board Curse',
        description: 'Jednom po duelu: Nanosi 600 direktne okultne štete protivniku i dodaje "Change of Heart" u ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'dark_sanctuary_boost',
        name: 'Dark Sanctuary (+400)',
        description: 'Jednom po duelu: Svi tvoji Fiend/DARK čudovišta dobijaju +400 ATK do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 3,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          31829185, 31829185, // 2x Dark Necrofear
          70781052, 70781052, // 2x Summoned Skull
          97590747, 97590747, 97590747, // 3x La Jinn (Fiend)
          24611934, 24611934, // 2x Ryu-Kishin Powered (Fiend)
          26202165, 26202165, // 2x Sangan (Fiend)
          59197169, // Yami
          4031928, // Change of Heart
          55144522, 83764718, 5318639, 44095762, 56120475, 97077563, 12580477,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          31829185, 31829185, 31829185,
          70781052, 70781052, 70781052,
          97590747, 97590747, 97590747,
          24611934, 24611934, 24611934,
          14898066, 14898066, 14898066,
          26202165, 26202165, 78010363, 78010363,
          54652250, 54652250,
          59197169, 59197169,
          4031928, 55144522, 79571449, 83764718, 12580477,
          53129443, 5318639, 5318639, 14087893,
          70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 97077563, 62279055,
        ],
        extraDeck: [],
      },
    },
  },
  dartz: {
    id: 'dartz',
    name: 'Dartz',
    title: 'Kralj Atlantide · Orichalcos',
    era: 'DM',
    portraitUrl: '/portraits/marik.jpg',
    accentColor: '#10b981',
    aceCardId: 7634581,
    aceDialogue: 'THE SEAL OF ORICHALCOS! Uzdiži se, Orichalcos Shunoros!',
    skillDialogue: 'Neka Pečat Orichalcosa obavije ovu arenu!',
    victoryDialogue: 'Tvoja duša sada pripada velikom Levijatanu.',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Otključan u DM svetu (Atlantida)',
    skills: [
      {
        id: 'seal_of_orichalcos_skill',
        name: 'The Seal of Orichalcos',
        description: 'Započinje duel sa aktivnim "The Seal of Orichalcos" (+500 ATK svim tvojim čudovištima)!',
        kind: 'PASSIVE_START_OF_DUEL',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'orichalcos_wrath',
        name: 'Orichalcos Wrath',
        description: 'Nanosi 500 štete protivniku i pojačava tvoje najjače čudovište za +500 ATK!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          7634581, 7634581,
          97017120, 97017120, 97017120,
          14898066, 14898066, 14898066,
          97590747, 97590747,
          48179391, 48179391,
          75380687, 75380687,
          55144522, 12580477, 83764718, 44095762, 56120475, 5318639,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          7634581, 7634581, 7634581,
          97017120, 97017120, 97017120,
          14898066, 14898066, 14898066,
          97590747, 97590747, 97590747,
          5053103, 5053103, 5053103,
          26202165, 26202165, 70781052, 70781052,
          48179391, 48179391, 48179391,
          75380687, 75380687, 75380687,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 40619825, 70046172, 70046172,
          44095762, 56120475, 56120475, 62279055, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  ishizu: {
    id: 'ishizu',
    name: 'Ishizu Ishtar',
    title: 'Čuvar Grobnice · Necrovalley',
    era: 'DM',
    portraitUrl: '/portraits/mai.jpg',
    accentColor: '#a855f7',
    aceCardId: 3825890,
    aceDialogue: 'Milenijumska Ogrlica pokazuje tvoj poraz — Gravekeeper\'s Visionary!',
    skillDialogue: 'Drevna dolina kraljeva se budi — NECROVALLEY!',
    victoryDialogue: 'Sudbina je zapisana pre tri hiljade godina.',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Otključana u DM svetu (Battle City)',
    skills: [
      {
        id: 'necrovalley_tomb',
        name: 'Tomb of Necrovalley',
        description: 'Započinje duel sa aktivnim "Necrovalley" (+500 ATK/DEF svim Gravekeeper čudovištima)!',
        kind: 'PASSIVE_START_OF_DUEL',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'millennium_foresight',
        name: 'Millennium Foresight',
        description: 'Vučeš 1 kartu i vraćaš 600 LP snagom Milenijumske Ogrlice!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          3825890, 3825890,
          17393207, 17393207, 17393207,
          24317029, 24317029, 24317029,
          50930991, 50930991,
          47355498, 47355498,
          30450531, 30450531,
          55144522, 12580477, 83764718, 44095762, 5318639, 14087893,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          3825890, 3825890, 3825890,
          17393207, 17393207, 17393207,
          24317029, 24317029, 24317029,
          50930991, 50930991, 50930991,
          15025844, 15025844, 31560081, 31560081,
          26202165, 26202165, 78010363, 78010363,
          47355498, 47355498, 47355498,
          30450531, 30450531, 30450531,
          55144522, 79571449, 12580477, 83764718,
          5318639, 5318639, 14087893, 14087893,
          44095762, 56120475, 56120475, 62279055, 4206964, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  jesse: {
    id: 'jesse',
    name: 'Jesse Andersen',
    title: 'Kristalne Zveri · Rainbow Dragon',
    era: 'GX',
    portraitUrl: '/portraits/jaden.jpg',
    accentColor: '#ec4899',
    aceCardId: 79856792,
    aceDialogue: 'Sedam kristala sija kao jedan — RAINBOW DRAGON (4000 ATK)!',
    skillDialogue: 'Hajde drugari, pokažimo im kristalnu snagu!',
    victoryDialogue: 'Moje Kristalne Zveri su prava porodica!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Otključan u GX Duel Academy svetu',
    skills: [
      {
        id: 'crystal_transcendence',
        name: 'Crystal Transcendence',
        description: 'Dodaje "Crystal Beacon" u ruku i pojačava tvoje Kristalne Zveri (+300 ATK)!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'rainbow_overdrive',
        name: 'Rainbow Overdrive',
        description: 'Dodaje legendarnog "Rainbow Dragon" (4000 ATK) direktno u tvoju ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          79856792, 79856792,
          7093411, 7093411, 7093411,
          32710364, 32710364, 32710364,
          14898066, 14898066,
          10202894, 10202894, 10202894,
          55144522, 12580477, 83764718, 44095762, 56120475, 5318639, 70046172,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          79856792, 79856792, 79856792,
          7093411, 7093411, 7093411,
          32710364, 32710364, 32710364,
          14898066, 14898066, 14898066,
          91152256, 91152256, 91152256,
          26202165, 26202165, 5053103, 5053103, 5053103,
          10202894, 10202894, 10202894,
          87430998, 87430998,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 62279055, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  akiza: {
    id: 'akiza',
    name: 'Akiza Izinski',
    title: 'Crna Ruža · Plant Synchro',
    era: '5DS',
    portraitUrl: '/portraits/yusei.jpg',
    accentColor: '#f43f5e',
    aceCardId: 73580471,
    aceDialogue: 'Hladni plamen obavija svet — SYNCHRO SUMMON! BLACK ROSE DRAGON!',
    skillDialogue: 'Neka trnje Crne Ruže procveta na ovoj tabli!',
    victoryDialogue: 'Snaga Crne Ruže je nezaustavljiva.',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: "Otključana u 5D's Neo Domino svetu",
    skills: [
      {
        id: 'black_rose_garden',
        name: 'Black Rose Garden',
        description: 'Dodaje "Spore" (★1 Plant Tuner) direktno u ruku za munjeviti Synchro Summon!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'thorn_bloom_synchro',
        name: 'Thorn Bloom',
        description: 'Sva tvoja Plant & Dragon čudovišta dobijaju +500 ATK do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 2,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          52645235, 52645235,
          53257892, 53257892,
          48686504, 48686504, 48686504,
          691925, 691925, 691925,
          63977008, 63977008,
          14898066, 14898066,
          87430998, 55144522, 12580477, 83764718, 44095762, 5318639,
        ],
        extraDeck: [73580471, 73580471, 44508094, 7391448],
      },
      CLASSIC_DM: {
        mainDeck: [
          52645235, 52645235, 52645235,
          53257892, 53257892, 53257892,
          48686504, 48686504, 48686504,
          691925, 691925, 691925,
          63977008, 63977008, 63977008,
          14898066, 14898066, 14898066,
          26202165, 26202165,
          87430998, 87430998, 27551, 27551,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 14087893, 70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 62279055, 97077563,
        ],
        extraDeck: [73580471, 73580471, 44508094, 7391448, 82044279],
      },
    },
  },
  // === COMPLETE DUEL LINKS DM ROSTER (16 CLASSIC CHARACTERS) ===
  tea: {
    id: 'tea',
    name: 'Téa Gardner',
    title: 'Anzu · Moć Prijateljstva',
    era: 'DM',
    portraitUrl: '/portraits/mai.jpg',
    accentColor: '#f472b6',
    aceCardId: 38033121,
    aceDialogue: 'Snaga prijateljstva sija najsjajnije — Dark Magician Girl!',
    skillDialogue: 'Prijateljstvo će nas zaštititi! Aktiviram veštinu!',
    victoryDialogue: 'Uspeli smo zajedno! Prijateljstvo uvek pobeđuje!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Domino City',
    skills: [
      {
        id: 'holy_guard',
        name: 'Holy Guard',
        description: 'Vraća +900 LP i štiti tvoja Fairy/Spellcaster čudovišta (+300 ATK)!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 2,
        unlockLevel: 1,
      },
      {
        id: 'duel_standby',
        name: 'Duel, Standby!',
        description: 'Vučeš 1 dodatnu kartu i dobijaš +400 LP za idealan start!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          38033121, 38033121, 38033121,
          50930991, 50930991, 50930991,
          93221206, 93221206,
          80770678, 80770678,
          16972957, 16972957,
          55144522, 12580477, 83764718, 4031928, 44095762, 56120475, 5318639, 70046172,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          38033121, 38033121, 38033121,
          46986414, 46986414,
          50930991, 50930991, 50930991,
          93221206, 93221206, 93221206,
          80770678, 80770678, 80770678,
          85639257, 85639257, 85639257,
          16972957, 16972957, 85309439, 85309439, 78010363, 78010363,
          59197169, 59197169,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 62279055, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  weevil: {
    id: 'weevil',
    name: 'Weevil Underwood',
    title: 'Šampion Insekata · Duelist Kingdom',
    era: 'DM',
    portraitUrl: '/portraits/bakura.jpg',
    accentColor: '#84cc16',
    aceCardId: 91512835,
    aceDialogue: 'Hehehe! Pokloni se kraljici moje šume — INSECT QUEEN!',
    skillDialogue: 'Upao si pravo u moju zamku, hahaha!',
    victoryDialogue: 'Niko ne može da pobedi mog rojem insekata! Hehehe!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Šuma Ostrva',
    skills: [
      {
        id: 'parasite_infestation',
        name: 'Parasite Infestation',
        description: 'Paraziti grizu protivnika za 600 štete i dodaju Forest u ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'insect_uprising',
        name: 'Insect Uprising',
        description: 'Sva tvoja čudovišta dobijaju +400 ATK, a protivnikova gube -300 ATK!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 2,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          91512835, 91512835, 91512835,
          54652250, 54652250, 54652250,
          56283725, 56283725,
          89091579, 89091579,
          87430998, 87430998,
          55144522, 12580477, 83764718, 44095762, 56120475, 4206964, 5318639, 70046172,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          91512835, 91512835, 91512835,
          54652250, 54652250, 54652250,
          56283725, 56283725, 56283725,
          89091579, 89091579, 89091579,
          23434538, 23434538, 23434538,
          14898066, 14898066, 14898066,
          97590747, 97590747, 26202165, 26202165,
          87430998, 87430998, 87430998,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825,
          44095762, 56120475, 4206964, 4206964, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  rex: {
    id: 'rex',
    name: 'Rex Raptor',
    title: 'Kralj Dinosaurusa · Duelist Kingdom',
    era: 'DM',
    portraitUrl: '/portraits/joey.jpg',
    accentColor: '#f59e0b',
    aceCardId: 94119974,
    aceDialogue: 'Čuj riku praistorije! Two-Headed King Rex, zgnječi ih!',
    skillDialogue: 'Dinosauri vladaju ovom pustinjom!',
    victoryDialogue: 'Haha! Niko ne preživi stampedo mojih dinosaurusa!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Pustinja Ostrva',
    skills: [
      {
        id: 'dinosaur_kingdom',
        name: 'Dinosaur Kingdom',
        description: 'Započinje duel sa aktivnim Field Spell-om "Wasteland" (+200 ATK/DEF Dinosaurusima)!',
        kind: 'PASSIVE_START_OF_DUEL',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'titan_showdown',
        name: 'Titan Showdown',
        description: 'Tvoje najjače čudovište dobija +1000 ATK do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          97017120, 97017120, 97017120,
          94119974, 94119974, 94119974,
          1784619, 1784619, 1784619,
          40374923, 40374923,
          23424603, 23424603,
          55144522, 12580477, 83764718, 44095762, 56120475, 5318639, 70046172,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          97017120, 97017120, 97017120,
          94119974, 94119974, 94119974,
          1784619, 1784619, 1784619,
          40374923, 40374923, 40374923,
          57305373, 57305373, 57305373,
          74677422, 74677422,
          67494157, 67494157, 67494157,
          23424603, 23424603, 23424603,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825, 40619825,
          44095762, 56120475, 56120475, 4206964, 62279055, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  mako: {
    id: 'mako',
    name: 'Mako Tsunami',
    title: 'Gospodar Okeana · Umi',
    era: 'DM',
    portraitUrl: '/portraits/kaiba.jpg',
    accentColor: '#06b6d4',
    aceCardId: 3643300,
    aceDialogue: 'Okean je moja snaga! Iz dubina izlazi — THE LEGENDARY FISHERMAN!',
    skillDialogue: 'Neka plima potopi ovu tablu! Umi!',
    victoryDialogue: 'Okean me nikada ne izneveri — sjajan duel, prijatelju!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Okeanska Obala',
    skills: [
      {
        id: 'mythic_depths',
        name: 'Mythic Depths',
        description: 'Započinje duel sa aktivnim Field Spell-om "Umi" (+200 ATK/DEF vodenim kartama)!',
        kind: 'PASSIVE_START_OF_DUEL',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'menace_from_the_deep',
        name: 'Menace from the Deep',
        description: 'Sva tvoja WATER čudovišta dobijaju +600 ATK i nanose 300 talasne štete!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          3643300, 3643300, 3643300,
          23771716, 23771716, 23771716,
          93920745, 93920745,
          85326399, 85326399,
          22702055, 22702055,
          55144522, 12580477, 83764718, 44095762, 56120475, 5318639, 70046172, 4206964,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          3643300, 3643300, 3643300,
          23771716, 23771716, 23771716,
          93920745, 93920745, 93920745,
          85326399, 85326399, 85326399,
          81386177, 81386177, 75376965, 75376965,
          37313348, 37313348, 17535588, 17535588, 98434877, 98434877,
          22702055, 22702055, 22702055,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 4206964, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  keith: {
    id: 'keith',
    name: 'Bandit Keith',
    title: 'Američki Šampion · Machine',
    era: 'DM',
    portraitUrl: '/portraits/jack.jpg',
    accentColor: '#64748b',
    aceCardId: 81480460,
    aceDialogue: 'Vreme je za tešku artiljeriju! BARREL DRAGON, pucaj!',
    skillDialogue: 'Haha, uvek imam keca u rukavu!',
    victoryDialogue: 'I tako pobeđuje pravi šampion, u Americi!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Dvorac Iluzija',
    skills: [
      {
        id: 'switcheroo',
        name: 'Switcheroo',
        description: 'Menja kartu iz ruke i vuče novu kartu pravo iz špila!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 2,
        unlockLevel: 1,
      },
      {
        id: 'sleight_of_hand',
        name: 'Sleight of Hand',
        description: 'Iz rukava vadi tajno pojačanje (+700 ATK tvojoj najjačoj Mašini)!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          81480460, 81480460, 81480460,
          46700124, 46700124,
          53586134, 53586134, 53586134,
          77585513, 77585513,
          29172562, 29172562,
          55144522, 12580477, 83764718, 44095762, 56120475, 5318639, 70046172, 4206964,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          81480460, 81480460, 81480460,
          46700124, 46700124, 46700124,
          53586134, 53586134, 53586134,
          77585513, 77585513,
          70095154, 70095154, 70095154,
          29172562, 29172562, 29172562,
          76446915, 76446915, 76446915,
          26202165, 26202165, 71625222, 71625222,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 4206964, 62279055, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  odion: {
    id: 'odion',
    name: 'Odion',
    title: 'Čuvar Hrama · Trap Master',
    era: 'DM',
    portraitUrl: '/portraits/marik.jpg',
    accentColor: '#d97706',
    aceCardId: 89194033,
    aceDialogue: 'Iz svetog hrama izlazi zver drevnih kraljeva — MYSTICAL BEAST OF SERKET!',
    skillDialogue: 'Svaka moja zamka je smrtonosna!',
    victoryDialogue: 'Moja odanost gospodaru Mariku je apsolutna.',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Battle City Cepelin',
    skills: [
      {
        id: 'chain_reaction',
        name: 'Chain Reaction',
        description: 'Aktivira zamku-otrov: 500 štete protivniku i dodaje Embodiment of Apophis u ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'endless_trap_hell',
        name: 'Endless Trap Hell',
        description: 'Vraća 1 Trap kartu iz tvog Groblja (GY) nazad u ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          89194033, 89194033, 89194033,
          28649820, 28649820, 28649820,
          24317029, 24317029,
          97590747, 97590747,
          44095762, 56120475, 56120475, 4206964, 4206964, 62279055,
          55144522, 12580477, 83764718, 5318639,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          89194033, 89194033, 89194033,
          28649820, 28649820, 28649820,
          24317029, 24317029, 24317029,
          17393207, 17393207, 17393207,
          97590747, 97590747, 97590747,
          13039848, 13039848, 13039848,
          47355498, 47355498,
          55144522, 79571449, 12580477, 83764718, 4031928, 5318639, 5318639,
          44095762, 44095762, 56120475, 56120475, 56120475,
          4206964, 4206964, 29401950, 29401950, 62279055, 62279055, 97077563, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  paradox: {
    id: 'paradox',
    name: 'Paradox Brothers',
    title: 'Čuvari Lavirinta · Gate Guardian',
    era: 'DM',
    portraitUrl: '/portraits/pegasus.jpg',
    accentColor: '#6366f1',
    aceCardId: 25833572,
    aceDialogue: 'Grom, Voda i Vetar postaju jedno — GATE GUARDIAN (3750 ATK)!',
    skillDialogue: 'Naša zagonetka nema izlaza — Lavirint je spreman!',
    victoryDialogue: 'Kroz naš lavirint niko ne prolazi nepobeđen!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Podzemni Lavirint',
    skills: [
      {
        id: 'labyrinth_builder',
        name: 'Labyrinth Builder',
        description: 'Priziva neprobojni "Labyrinth Wall" (3000 DEF) direktno u Odbranu!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'elements_unite',
        name: 'Elements Unite!',
        description: 'Dodaje legendarnog "Gate Guardian" (3750 ATK) u ruku i daje +400 ATK!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          25833572, 25833572,
          25955164, 25955164,
          98434877, 98434877,
          62340868, 62340868,
          67284908, 67284908, 67284908,
          13039848, 13039848,
          55144522, 12580477, 83764718, 44095762, 56120475, 5318639, 97077563,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          25833572, 25833572, 25833572,
          25955164, 25955164, 25955164,
          98434877, 98434877, 98434877,
          62340868, 62340868, 62340868,
          67284908, 67284908, 67284908,
          13039848, 13039848, 13039848,
          97590747, 97590747, 97590747,
          26202165, 26202165,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825, 40619825,
          44095762, 56120475, 56120475, 4206964, 62279055, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  mokuba: {
    id: 'mokuba',
    name: 'Mokuba Kaiba',
    title: 'KaibaCorp · Mlađi Brat',
    era: 'DM',
    portraitUrl: '/portraits/kaiba.jpg',
    accentColor: '#38bdf8',
    aceCardId: 30243636,
    aceDialogue: 'Seto me je naučio najbolje trikove — vreme je za Hungry Burger & Zmajeve!',
    skillDialogue: 'Nemoj da me potcenjuješ samo zato što sam mlađi!',
    victoryDialogue: 'Jeee! Jedva čekam da kažem Setu da sam pobedio!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · KaibaCorp Kula',
    skills: [
      {
        id: 'see_you_later',
        name: 'See You Later!',
        description: 'Dodaje +600 LP i vuče 1 svežu kartu iz špila!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'monstermorph_evolution',
        name: 'Monstermorph: Evolution',
        description: 'Tvoja čudovišta evoluiraju i dobijaju +500 ATK do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 2,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          30243636, 30243636, 30243636,
          89631139, 89631139,
          11091375, 11091375, 11091375,
          88819587, 88819587,
          50913601, 50913601,
          55144522, 12580477, 83764718, 44095762, 56120475, 5318639, 70046172, 4031928,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          30243636, 30243636, 30243636,
          89631139, 89631139, 89631139,
          11091375, 11091375, 11091375,
          88819587, 88819587, 88819587,
          97590747, 97590747, 97590747,
          14898066, 14898066, 14898066,
          26202165, 26202165, 40640057, 40640057,
          50913601, 50913601,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 4206964, 62279055, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  espa: {
    id: 'espa',
    name: 'Espa Roba',
    title: 'Vidoviti Duelista · Jinzo',
    era: 'DM',
    portraitUrl: '/portraits/zane.jpg',
    accentColor: '#10b981',
    aceCardId: 77585513,
    aceDialogue: 'Čitam ti misli! Sve tvoje zamke su beskorisne pred — JINZO!',
    skillDialogue: 'Moje psihičke moći vide svaku kartu u tvojoj ruci!',
    victoryDialogue: 'Predvideo sam ovaj ishod još pre prvog poteza!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Ulice Battle City-ja',
    skills: [
      {
        id: 'cyber_energy_shock',
        name: 'Cyber Energy Shock',
        description: 'Razbija 1 protivničku Spell/Trap kartu na tabli i daje Jinzo +400 ATK!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'psychic_onslaught',
        name: 'Psychic Onslaught',
        description: 'Dodaje "Jinzo" (2400 ATK) direktno u tvoju ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          77585513, 77585513, 77585513,
          53586134, 53586134, 53586134,
          70095154, 70095154,
          46700124, 46700124,
          76446915, 76446915,
          55144522, 12580477, 83764718, 4031928, 5318639, 5318639, 70046172, 40619825,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          77585513, 77585513, 77585513,
          53586134, 53586134, 53586134,
          70095154, 70095154, 70095154,
          46700124, 46700124, 46700124,
          76446915, 76446915, 76446915,
          29172562, 29172562, 29172562,
          26202165, 26202165, 78010363, 78010363,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 5318639, 70046172, 70046172, 70046172,
          40619825, 40619825, 14087893, 14087893, 44095762, 56120475, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  tristan: {
    id: 'tristan',
    name: 'Tristan Taylor',
    title: 'Hiroto · Cyber Commander',
    era: 'DM',
    portraitUrl: '/portraits/joey.jpg',
    accentColor: '#3b82f6',
    aceCardId: 6400512,
    aceDialogue: 'Moja kosa daje snagu! Na teren stupa moj omiljeni — CYBER COMMANDER!',
    skillDialogue: 'Sad ću vam pokazati pravu snagu pesnica!',
    victoryDialogue: 'Haha! Video si to, Joey? Čak i ja mogu da budem šampion!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Domino City',
    skills: [
      {
        id: 'super_strength',
        name: 'Super Strength!',
        description: 'Sva tvoja Warrior & Machine čudovišta dobijaju +600 ATK do kraja poteza!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 2,
        unlockLevel: 1,
      },
      {
        id: 'battleguard_echo',
        name: 'Battleguard Echo',
        description: 'Vuče 1 kartu i dodaje +400 ATK svim tvojim čudovištima!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          6400512, 6400512, 6400512,
          30113682, 30113682,
          14898066, 14898066, 14898066,
          91152256, 91152256,
          86318356, 86318356,
          55144522, 12580477, 83764718, 44095762, 56120475, 5318639, 70046172, 40619825,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          6400512, 6400512, 6400512,
          30113682, 30113682, 30113682,
          6368038, 6368038,
          14898066, 14898066, 14898066,
          91152256, 91152256, 91152256,
          53586134, 53586134, 53586134,
          76446915, 76446915, 26202165, 26202165,
          86318356, 86318356, 86318356,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825, 40619825,
          44095762, 56120475, 56120475, 4206964, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  solomon: {
    id: 'solomon',
    name: 'Solomon Muto',
    title: 'Deda · Čuvar Exodije',
    era: 'DM',
    portraitUrl: '/portraits/yugi.jpg',
    accentColor: '#eab308',
    aceCardId: 33396948,
    aceDialogue: 'U špilu mog dede nema slabih karata! EXODIA THE FORBIDDEN ONE!',
    skillDialogue: 'Drevna mudrost igara je uvek na mojoj strani!',
    victoryDialogue: 'Ho-ho! Stari majstor još uvek ima poneki trik u rukavu!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Kame Game Prodavnica',
    skills: [
      {
        id: 'grandpas_cards',
        name: "Grandpa's Cards",
        description: 'Vuče 2 karte iz špila da ubrzaš prizivanje Exodije!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'ancient_rules_skill',
        name: 'Ancient Rules',
        description: 'Daje +500 LP i +500 ATK svim tvojim Normal & Spellcaster čudovištima!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          33396948, 7902349, 44519536, 70903634, 8124921,
          89631139, 46986414,
          26202165, 26202165,
          78010363, 78010363,
          13039848, 13039848,
          85639257, 85639257,
          55144522, 79571449, 44095762, 56120475, 83764718,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          33396948, 7902349, 44519536, 70903634, 8124921,
          89631139, 46986414, 70781052,
          26202165, 26202165, 26202165,
          78010363, 78010363, 78010363,
          13039848, 13039848, 13039848,
          85639257, 85639257, 85639257,
          40640057, 40640057, 40640057,
          93221206, 93221206,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 14087893,
          44095762, 56120475, 56120475, 62279055, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  duke: {
    id: 'duke',
    name: 'Duke Devlin',
    title: 'Kreator Dungeon Dice-a · Orgoth',
    era: 'DM',
    portraitUrl: '/portraits/jaden.jpg',
    accentColor: '#ef4444',
    aceCardId: 15744417,
    aceDialogue: 'Baci kockice sudbine! Na tablu stupa — ORGOTH THE RELENTLESS!',
    skillDialogue: 'Dimenzija kockica se otvara! Vreme je za srećan broj!',
    victoryDialogue: 'Stil i taktika — to je tajna Dungeon Dice majstora!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Black Crown Salon',
    skills: [
      {
        id: 'dice_dimension',
        name: 'Dice Dimension',
        description: 'Baca kockicu (1–6) i daje +200×rezultat ATK tvom najjačem čudovištu!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 2,
        unlockLevel: 1,
      },
      {
        id: 'summon_dice',
        name: 'Summon Dice',
        description: 'Dodaje +500 LP i vuče 1 kartu iz špila!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          15744417, 15744417, 15744417,
          71625222, 71625222,
          14898066, 14898066, 14898066,
          97590747, 97590747,
          91152256, 91152256,
          55144522, 12580477, 83764718, 44095762, 56120475, 5318639, 70046172, 40619825,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          15744417, 15744417, 15744417,
          71625222, 71625222, 71625222,
          14898066, 14898066, 14898066,
          97590747, 97590747, 97590747,
          91152256, 91152256, 91152256,
          30113682, 30113682,
          24611934, 24611934, 24611934,
          26202165, 26202165,
          86318356, 86318356,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 4206964, 62279055, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  bonz: {
    id: 'bonz',
    name: 'Bonz',
    title: 'Gospodar Groblja · Zombie',
    era: 'DM',
    portraitUrl: '/portraits/bakura.jpg',
    accentColor: '#f97316',
    aceCardId: 29155212,
    aceDialogue: 'Ustajte iz grobova! PUMPKING THE KING OF GHOSTS!',
    skillDialogue: 'Mrtvi nikada ne ostaju pod zemljom!',
    victoryDialogue: 'Hehehe... moji zombiji uvek ustaju ponovo!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Groblje Ostrva',
    skills: [
      {
        id: 'straight_to_the_grave',
        name: 'Straight to the Grave',
        description: 'Započinje duel sa aktivnim Field Spell-om "Wasteland" (+200 ATK/DEF Zombijima)!',
        kind: 'PASSIVE_START_OF_DUEL',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'posthumous_army',
        name: 'Posthumous Army',
        description: 'Oživljava 1 čudovište iz tvog Groblja (GY) direktno na tablu!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          29155212, 29155212, 29155212,
          2204038, 2204038, 2204038,
          77044671, 77044671, 77044671,
          20277860, 20277860, 20277860,
          97077563, 97077563,
          55144522, 12580477, 83764718, 44095762, 56120475, 5318639,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          29155212, 29155212, 29155212,
          2204038, 2204038, 2204038,
          77044671, 77044671, 77044671,
          20277860, 20277860, 20277860,
          32864, 32864, 32864,
          32274490, 32274490,
          26202165, 26202165, 78010363, 78010363,
          23424603, 23424603,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 4206964, 97077563, 97077563, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  arkana: {
    id: 'arkana',
    name: 'Arkana',
    title: 'Pandora · Crveni Dark Magician',
    era: 'DM',
    portraitUrl: '/portraits/marik.jpg',
    accentColor: '#e11d48',
    aceCardId: 36996508,
    aceDialogue: 'Ja sam jedini pravi gospodar magije! Izađi, moj CRVENI DARK MAGICIAN!',
    skillDialogue: 'Svaki veliki mađioničar ima trik u rukavu!',
    victoryDialogue: 'Predstava je gotova — moj Dark Magician je superioran!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Rare Hunters',
    skills: [
      {
        id: 'trick_up_the_sleeve',
        name: 'A Trick up the Sleeve',
        description: 'Dodaje Crvenog "Dark Magician" (2500 ATK) direktno u tvoju ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'master_of_magicians',
        name: 'Master of Magicians',
        description: 'Dodaje "Thousand Knives" (uništava protivničko čudovište) u ruku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          36996508, 36996508, 36996508,
          50930991, 50930991, 50930991,
          93221206, 93221206,
          78010363, 78010363,
          59197169, 59197169,
          55144522, 12580477, 83764718, 4031928, 44095762, 56120475, 5318639, 97077563,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          36996508, 36996508, 36996508,
          38033121, 38033121,
          50930991, 50930991, 50930991,
          93221206, 93221206, 93221206,
          85639257, 85639257, 85639257,
          78010363, 78010363, 78010363,
          26202165, 26202165, 40640057, 40640057,
          59197169, 59197169, 59197169,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 4206964, 62279055, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  lumis_umbra: {
    id: 'lumis_umbra',
    name: 'Lumis & Umbra',
    title: 'Maskirani Lovci · Rare Hunters',
    era: 'DM',
    portraitUrl: '/portraits/bakura.jpg',
    accentColor: '#9333ea',
    aceCardId: 49064413,
    aceDialogue: 'Svetlo i Tama se stapaju pod maskom — THE MASKED BEAST (3200 ATK)!',
    skillDialogue: 'Niko ne može da pobegne kletvi maski!',
    victoryDialogue: 'Krov zgrade je tvoj kraj — Rare Hunters pobeđuju!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Krov Domino Sitija',
    skills: [
      {
        id: 'light_and_dark',
        name: 'Light and Dark',
        description: 'Vuče 1 kartu i nanosi 400 štete senki protivniku!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'masked_tribute',
        name: 'Masked Tribute',
        description: 'Dodaje "The Masked Beast" (3200 ATK) u ruku i daje +400 ATK Fiend-ovima!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          49064413, 49064413, 49064413,
          70781052, 70781052,
          97590747, 97590747, 97590747,
          24611934, 24611934,
          59197169, 59197169,
          55144522, 12580477, 83764718, 44095762, 56120475, 5318639, 70046172, 4206964,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          49064413, 49064413, 49064413,
          70781052, 70781052, 70781052,
          97590747, 97590747, 97590747,
          24611934, 24611934, 24611934,
          36304921, 36304921, 41392891, 41392891,
          77827521, 77827521, 26202165, 26202165, 78010363, 78010363,
          59197169, 59197169,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 4206964, 62279055, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
  rebecca: {
    id: 'rebecca',
    name: 'Rebecca Hawkins',
    title: 'Čudo od Deteta · Dragon & Burn',
    era: 'DM',
    portraitUrl: '/portraits/mai.jpg',
    accentColor: '#14b8a6',
    aceCardId: 64752646,
    aceDialogue: 'Matematika je na mojoj strani! FIRE PRINCESS & LUSTER DRAGON!',
    skillDialogue: 'Svaki moj potez je proračunat do savršenstva!',
    victoryDialogue: 'Hehe, rekla sam ti da sam šampionka Amerike!',
    unlockedByDefault: true,
    unlockCostGold: 0,
    unlockHint: 'Duel Links DM · Grand Championship',
    skills: [
      {
        id: 'child_prodigy',
        name: 'Child Prodigy',
        description: 'Vraća +800 LP i prži protivnika za 500 direktne štete!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 1,
      },
      {
        id: 'emerald_cure',
        name: 'Emerald Cure',
        description: 'Vraća +1200 LP i pojačava tvoje Dragon karte za +400 ATK!',
        kind: 'ACTIVATED_MAIN_PHASE',
        maxUsesPerDuel: 1,
        unlockLevel: 2,
      },
    ],
    decks: {
      SPEED_DUEL: {
        mainDeck: [
          64752646, 64752646, 64752646,
          11091375, 11091375, 11091375,
          89631139, 89631139,
          26202165, 26202165,
          50913601, 50913601,
          55144522, 12580477, 83764718, 44095762, 56120475, 5318639, 70046172, 62279055,
        ],
        extraDeck: [],
      },
      CLASSIC_DM: {
        mainDeck: [
          64752646, 64752646, 64752646,
          11091375, 11091375, 11091375,
          89631139, 89631139,
          39111158, 39111158,
          88819587, 88819587, 88819587,
          26202165, 26202165, 26202165,
          78010363, 78010363, 78010363,
          40640057, 40640057, 40640057,
          50913601, 50913601,
          55144522, 79571449, 12580477, 83764718, 4031928,
          5318639, 5318639, 70046172, 70046172, 40619825,
          44095762, 56120475, 56120475, 62279055, 62279055, 97077563,
        ],
        extraDeck: [],
      },
    },
  },
};

export function getCharacterDeckForFormat(
  char: CharacterProfile,
  formatId: FormatId,
): { mainDeck: number[]; extraDeck: number[] } {
  return formatId === 'CLASSIC_DM' ? char.decks.CLASSIC_DM : char.decks.SPEED_DUEL;
}

export const CHARACTER_LIST: CharacterProfile[] = Object.values(CHARACTERS);

export function getCharacter(id: CharacterId): CharacterProfile {
  return CHARACTERS[id];
}
