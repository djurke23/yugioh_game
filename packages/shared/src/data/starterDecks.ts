import type { FormatId } from '../types/formats.js';

export interface StarterDeckConfig {
  id: string;
  duelistName: string;
  title: string;
  aceCardId: number;
  accentColor: string;
  portraitUrl: string;
  mainDeck: number[];
  extraDeck: number[];
}

export const YUGI_STARTER_CLASSIC: StarterDeckConfig = {
  id: 'yugi-classic',
  duelistName: 'Yugi Muto',
  title: 'King of Games — Classic Deck',
  aceCardId: 46986414, // Dark Magician
  accentColor: '#8b5cf6',
  portraitUrl: '/portraits/yugi.jpg',
  mainDeck: [
    // Monsters (21)
    46986414, 46986414, // 2x Dark Magician
    70781052, 70781052, // 2x Summoned Skull
    6368038, // Gaia The Fierce Knight
    28279543, // Curse of Dragon
    50930991, 50930991, // 2x Neo the Magic Swordsman
    91152256, 91152256, // 2x Celtic Guardian
    15025844, 15025844, // 2x Mystical Elf
    13039848, 13039848, // 2x Giant Soldier of Stone
    41392891, // Feral Imp
    87796900, // Winged Dragon #1
    54652250, 54652250, // 2x Man-Eater Bug
    7089711, // Hane-Hane
    26202165, 26202165, // 2x Sangan
    // Spells (12)
    55144522, // Pot of Greed
    53129443, // Dark Hole
    83764718, // Monster Reborn
    4031928, // Change of Heart
    24094653, // Polymerization
    59197169, 59197169, // 2x Yami
    91595718, // Book of Secret Arts
    5318639, // Mystical Space Typhoon
    14087893, // Book of Moon
    66788016, // Fissure
    10012614, // Banner of Courage
    // Traps (7)
    4206964, 4206964, // 2x Trap Hole
    44095762, // Mirror Force
    51482758, // Reinforcements
    3819470, // Seven Tools of the Bandit
    77414722, // Magic Jammer
    97077563, // Call of the Haunted
  ],
  extraDeck: [66889139], // Gaia the Dragon Champion
};

export const KAIBA_STARTER_CLASSIC: StarterDeckConfig = {
  id: 'kaiba-classic',
  duelistName: 'Seto Kaiba',
  title: 'Blue-Eyes Dominance — Classic Deck',
  aceCardId: 89631139, // Blue-Eyes White Dragon
  accentColor: '#0ea5e9',
  portraitUrl: '/portraits/kaiba.jpg',
  mainDeck: [
    // Monsters (21)
    89631139, 89631139, 89631139, // 3x Blue-Eyes White Dragon
    30113682, 30113682, // 2x Judge Man
    14898066, 14898066, // 2x Vorse Raider
    97590747, 97590747, 97590747, // 3x La Jinn
    5053103, 5053103, // 2x Battle Ox
    24611934, 24611934, // 2x Ryu-Kishin Powered
    66602787, 66602787, // 2x Saggi the Dark Clown
    87796900, // Winged Dragon #1
    54652250, 54652250, // 2x Man-Eater Bug
    26202165, // Sangan
    7089711, // Hane-Hane
    // Spells (12)
    55144522, // Pot of Greed
    53129443, // Dark Hole
    83764718, // Monster Reborn
    4031928, // Change of Heart
    24094653, // Polymerization
    50913601, 50913601, // 2x Mountain
    40619825, // Axe of Despair
    5318639, // Mystical Space Typhoon
    55713623, // Shrink
    66788016, // Fissure
    19523799, // Ookazi
    // Traps (7)
    4206964, 4206964, // 2x Trap Hole
    56120475, // Sakuretsu Armor
    51482758, // Reinforcements
    3819470, // Seven Tools of the Bandit
    77414722, // Magic Jammer
    97077563, // Call of the Haunted
  ],
  extraDeck: [23995346], // Blue-Eyes Ultimate Dragon
};

export const YUGI_STARTER_SPEED: StarterDeckConfig = {
  id: 'yugi-speed',
  duelistName: 'Yugi Muto',
  title: 'King of Games — Speed Duel Deck',
  aceCardId: 46986414,
  accentColor: '#8b5cf6',
  portraitUrl: '/portraits/yugi.jpg',
  mainDeck: [
    46986414, // Dark Magician
    70781052, // Summoned Skull
    6368038, // Gaia The Fierce Knight
    28279543, // Curse of Dragon
    50930991, 50930991, // 2x Neo
    91152256, // Celtic Guardian
    15025844, // Mystical Elf
    13039848, // Giant Soldier of Stone
    54652250, // Man-Eater Bug
    26202165, // Sangan
    55144522, // Pot of Greed
    83764718, // Monster Reborn
    24094653, // Polymerization
    59197169, // Yami
    5318639, // Mystical Space Typhoon
    14087893, // Book of Moon
    4206964, // Trap Hole
    44095762, // Mirror Force
    3819470, // Seven Tools of the Bandit
  ],
  extraDeck: [66889139],
};

export const KAIBA_STARTER_SPEED: StarterDeckConfig = {
  id: 'kaiba-speed',
  duelistName: 'Seto Kaiba',
  title: 'Blue-Eyes Dominance — Speed Duel Deck',
  aceCardId: 89631139,
  accentColor: '#0ea5e9',
  portraitUrl: '/portraits/kaiba.jpg',
  mainDeck: [
    89631139, 89631139, 89631139, // 3x Blue-Eyes White Dragon
    30113682, // Judge Man
    14898066, 14898066, // 2x Vorse Raider
    97590747, 97590747, // 2x La Jinn
    5053103, // Battle Ox
    54652250, // Man-Eater Bug
    26202165, // Sangan
    55144522, // Pot of Greed
    40619825, // Axe of Despair
    24094653, // Polymerization
    50913601, // Mountain
    5318639, // MST
    55713623, // Shrink
    4206964, // Trap Hole
    56120475, // Sakuretsu Armor
    3819470, // Seven Tools of the Bandit
  ],
  extraDeck: [23995346],
};

export function getStarterDecks(format: FormatId): {
  yugi: StarterDeckConfig;
  kaiba: StarterDeckConfig;
} {
  if (format === 'SPEED_DUEL') {
    return { yugi: YUGI_STARTER_SPEED, kaiba: KAIBA_STARTER_SPEED };
  }
  return { yugi: YUGI_STARTER_CLASSIC, kaiba: KAIBA_STARTER_CLASSIC };
}
