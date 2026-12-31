export type CardRarity = 'COMMON' | 'RARE' | 'SUPER_RARE' | 'ULTRA_RARE';

export interface BoosterPackPoolItem {
  cardId: number;
  rarity: CardRarity;
}

export interface BoosterPackDefinition {
  id: string;
  name: string;
  code: string;
  era: 'DM' | 'GX' | '5DS' | 'ZEXAL' | 'ARCV' | 'VRAINS';
  description: string;
  priceGold: number;
  priceGems: number;
  cardsPerPack: number;
  gradient: string;
  spotlightCardId: number;
  pool: BoosterPackPoolItem[];
}

export const BOOSTER_PACKS: BoosterPackDefinition[] = [
  {
    id: 'lob',
    name: 'Legend of Blue Eyes White Dragon',
    code: 'LOB',
    era: 'DM',
    description:
      'Prvi istorijski Yu-Gi-Oh! set: Blue-Eyes White Dragon, Dark Magician, svih 5 delova Exodije, Raigeki i Pot of Greed!',
    priceGold: 300,
    priceGems: 45,
    cardsPerPack: 5,
    gradient: 'from-sky-600 via-indigo-800 to-slate-950',
    spotlightCardId: 89631139,
    pool: [
      // Ultra Rare
      { cardId: 89631139, rarity: 'ULTRA_RARE' }, // Blue-Eyes White Dragon
      { cardId: 46986414, rarity: 'ULTRA_RARE' }, // Dark Magician
      { cardId: 33396948, rarity: 'ULTRA_RARE' }, // Exodia the Forbidden One
      { cardId: 74677422, rarity: 'ULTRA_RARE' }, // Red-Eyes Black Dragon
      { cardId: 66889139, rarity: 'ULTRA_RARE' }, // Gaia the Dragon Champion
      // Super Rare
      { cardId: 12580477, rarity: 'SUPER_RARE' }, // Raigeki
      { cardId: 83764718, rarity: 'SUPER_RARE' }, // Monster Reborn
      { cardId: 53129443, rarity: 'SUPER_RARE' }, // Dark Hole
      { cardId: 24094653, rarity: 'SUPER_RARE' }, // Polymerization
      { cardId: 6368038, rarity: 'SUPER_RARE' },  // Gaia The Fierce Knight
      { cardId: 28279543, rarity: 'SUPER_RARE' }, // Curse of Dragon
      // Rare
      { cardId: 55144522, rarity: 'RARE' }, // Pot of Greed
      { cardId: 7902349, rarity: 'RARE' },  // Left Arm
      { cardId: 44519536, rarity: 'RARE' }, // Left Leg
      { cardId: 70903634, rarity: 'RARE' }, // Right Arm
      { cardId: 8124921, rarity: 'RARE' },  // Right Leg
      { cardId: 4206964, rarity: 'RARE' },  // Trap Hole
      { cardId: 54652250, rarity: 'RARE' }, // Man-Eater Bug
      { cardId: 66788016, rarity: 'RARE' }, // Fissure
      // Common
      { cardId: 91152256, rarity: 'COMMON' }, // Celtic Guardian
      { cardId: 15025844, rarity: 'COMMON' }, // Mystical Elf
      { cardId: 13039848, rarity: 'COMMON' }, // Giant Soldier of Stone
      { cardId: 59197169, rarity: 'COMMON' }, // Yami
      { cardId: 50913601, rarity: 'COMMON' }, // Mountain
      { cardId: 86318356, rarity: 'COMMON' }, // Sogen
      { cardId: 87430998, rarity: 'COMMON' }, // Forest
      { cardId: 22702055, rarity: 'COMMON' }, // Umi
      { cardId: 23424603, rarity: 'COMMON' }, // Wasteland
      { cardId: 46130346, rarity: 'COMMON' }, // Hinotama
      { cardId: 38199696, rarity: 'COMMON' }, // Red Medicine
    ],
  },
  {
    id: 'mrd',
    name: 'Metal Raiders',
    code: 'MRD',
    era: 'DM',
    description:
      'Kultne zamke i kontrola: Summoned Skull, Mirror Force, Solemn Judgment, Heavy Storm, Change of Heart i Time Wizard!',
    priceGold: 350,
    priceGems: 55,
    cardsPerPack: 5,
    gradient: 'from-fuchsia-700 via-purple-900 to-slate-950',
    spotlightCardId: 70781052,
    pool: [
      // Ultra Rare
      { cardId: 70781052, rarity: 'ULTRA_RARE' }, // Summoned Skull
      { cardId: 44095762, rarity: 'ULTRA_RARE' }, // Mirror Force
      { cardId: 41420027, rarity: 'ULTRA_RARE' }, // Solemn Judgment
      { cardId: 11901678, rarity: 'ULTRA_RARE' }, // Black Skull Dragon
      { cardId: 4031928, rarity: 'ULTRA_RARE' },  // Change of Heart
      // Super Rare
      { cardId: 19613556, rarity: 'SUPER_RARE' }, // Heavy Storm
      { cardId: 71625222, rarity: 'SUPER_RARE' }, // Time Wizard
      { cardId: 3819470, rarity: 'SUPER_RARE' },  // Seven Tools of the Bandit
      { cardId: 77414722, rarity: 'SUPER_RARE' }, // Magic Jammer
      { cardId: 79759861, rarity: 'SUPER_RARE' }, // Tribute to the Doomed
      // Rare
      { cardId: 31560081, rarity: 'RARE' }, // Magician of Faith
      { cardId: 26202165, rarity: 'RARE' }, // Sangan
      { cardId: 78010363, rarity: 'RARE' }, // Witch of the Black Forest
      { cardId: 28933734, rarity: 'RARE' }, // Mask of Darkness
      { cardId: 93920745, rarity: 'RARE' }, // Penguin Soldier
      { cardId: 7089711, rarity: 'RARE' },  // Hane-Hane
      // Common
      { cardId: 97590747, rarity: 'COMMON' }, // La Jinn
      { cardId: 5053103, rarity: 'COMMON' },  // Battle Ox
      { cardId: 24611934, rarity: 'COMMON' }, // Ryu-Kishin Powered
      { cardId: 30113682, rarity: 'COMMON' }, // Judge Man
      { cardId: 51482758, rarity: 'COMMON' }, // Reinforcements
      { cardId: 65169794, rarity: 'COMMON' }, // Black Pendant
      { cardId: 99597615, rarity: 'COMMON' }, // Malevolent Nuzzler
      { cardId: 12607053, rarity: 'COMMON' }, // Waboku
      { cardId: 19523799, rarity: 'COMMON' }, // Ookazi
    ],
  },
  {
    id: 'bcl',
    name: 'Battle City Legends',
    code: 'BCL',
    era: 'DM',
    description:
      'Elitne Battle City karte: Blue-Eyes Ultimate Dragon, Jinzo, Buster Blader, Dark Magician Girl, Magic Cylinder i Ring of Destruction!',
    priceGold: 450,
    priceGems: 70,
    cardsPerPack: 5,
    gradient: 'from-amber-600 via-rose-800 to-slate-950',
    spotlightCardId: 23995346,
    pool: [
      // Ultra Rare
      { cardId: 10000020, rarity: 'ULTRA_RARE' }, // Slifer the Sky Dragon
      { cardId: 10000000, rarity: 'ULTRA_RARE' }, // Obelisk the Tormentor
      { cardId: 10000010, rarity: 'ULTRA_RARE' }, // The Winged Dragon of Ra
      { cardId: 23995346, rarity: 'ULTRA_RARE' }, // Blue-Eyes Ultimate Dragon
      { cardId: 77585513, rarity: 'ULTRA_RARE' }, // Jinzo
      { cardId: 78193831, rarity: 'ULTRA_RARE' }, // Buster Blader
      { cardId: 38033121, rarity: 'ULTRA_RARE' }, // Dark Magician Girl
      { cardId: 18144506, rarity: 'ULTRA_RARE' }, // Harpie's Feather Duster
      // Super Rare
      { cardId: 62279055, rarity: 'SUPER_RARE' }, // Magic Cylinder
      { cardId: 53582587, rarity: 'SUPER_RARE' }, // Torrential Tribute
      { cardId: 83555666, rarity: 'SUPER_RARE' }, // Ring of Destruction
      { cardId: 40619825, rarity: 'SUPER_RARE' }, // Axe of Despair
      { cardId: 79571449, rarity: 'SUPER_RARE' }, // Graceful Charity
      // Rare
      { cardId: 29401950, rarity: 'RARE' }, // Bottomless Trap Hole
      { cardId: 97077563, rarity: 'RARE' }, // Call of the Haunted
      { cardId: 5318639, rarity: 'RARE' },  // Mystical Space Typhoon
      { cardId: 14087893, rarity: 'RARE' }, // Book of Moon
      { cardId: 55713623, rarity: 'RARE' }, // Shrink
      { cardId: 56120475, rarity: 'RARE' }, // Sakuretsu Armor
      // Common
      { cardId: 14898066, rarity: 'COMMON' }, // Vorse Raider
      { cardId: 50930991, rarity: 'COMMON' }, // Neo
      { cardId: 87796900, rarity: 'COMMON' }, // Winged Dragon #1
      { cardId: 60082869, rarity: 'COMMON' }, // Dust Tornado
      { cardId: 70046172, rarity: 'COMMON' }, // Rush Recklessly
      { cardId: 10012614, rarity: 'COMMON' }, // Banner of Courage
      { cardId: 63102017, rarity: 'COMMON' }, // Stop Defense
      { cardId: 25880422, rarity: 'COMMON' }, // Block Attack
    ],
  },
  {
    id: 'gx_hero',
    name: 'GX: Elemental HERO Rising',
    code: 'GX1',
    era: 'GX',
    description:
      'Prvi GX Booster Pack! Elemental HERO Flame Wingman, Thunder Giant, Skyscraper, Avian, Burstinatrix, Sparkman i Polymerization!',
    priceGold: 400,
    priceGems: 60,
    cardsPerPack: 5,
    gradient: 'from-red-600 via-rose-800 to-slate-950',
    spotlightCardId: 35809262,
    pool: [
      { cardId: 35809262, rarity: 'ULTRA_RARE' }, // Flame Wingman
      { cardId: 61204971, rarity: 'ULTRA_RARE' }, // Thunder Giant
      { cardId: 63035430, rarity: 'SUPER_RARE' }, // Skyscraper
      { cardId: 24094653, rarity: 'SUPER_RARE' }, // Polymerization
      { cardId: 70046172, rarity: 'RARE' },       // Rush Recklessly
      { cardId: 44095762, rarity: 'RARE' },       // Mirror Force
      { cardId: 21844576, rarity: 'COMMON' },     // Avian
      { cardId: 58932615, rarity: 'COMMON' },     // Burstinatrix
      { cardId: 20721928, rarity: 'COMMON' },     // Sparkman
      { cardId: 84327329, rarity: 'COMMON' },     // Clayman
      { cardId: 56120475, rarity: 'COMMON' },     // Sakuretsu Armor
      { cardId: 73134081, rarity: 'COMMON' },     // Final Flame
    ],
  },
  {
    id: 'stardust_overdrive',
    name: '5D\'s & Cyber Ritual Overdrive',
    code: '5DS1',
    era: '5DS',
    description:
      'Synchro, Cyber Dragon & Ritual legende! Stardust Dragon, Junk Warrior, Cyber End Dragon, Power Bond, Black Luster Soldier i Relinquished!',
    priceGold: 450,
    priceGems: 65,
    cardsPerPack: 5,
    gradient: 'from-emerald-600 via-teal-800 to-slate-950',
    spotlightCardId: 44508094,
    pool: [
      { cardId: 44508094, rarity: 'ULTRA_RARE' }, // Stardust Dragon
      { cardId: 1546123, rarity: 'ULTRA_RARE' },  // Cyber End Dragon
      { cardId: 5405694, rarity: 'ULTRA_RARE' },  // Black Luster Soldier
      { cardId: 64631466, rarity: 'ULTRA_RARE' }, // Relinquished
      { cardId: 60800381, rarity: 'SUPER_RARE' }, // Junk Warrior
      { cardId: 74157028, rarity: 'SUPER_RARE' }, // Cyber Twin Dragon
      { cardId: 70095154, rarity: 'SUPER_RARE' }, // Cyber Dragon
      { cardId: 37630732, rarity: 'SUPER_RARE' }, // Power Bond
      { cardId: 63977008, rarity: 'RARE' },       // Junk Synchron
      { cardId: 20932152, rarity: 'RARE' },       // Quickdraw Synchron
      { cardId: 55761792, rarity: 'RARE' },       // Black Luster Ritual
      { cardId: 41426869, rarity: 'RARE' },       // Black Illusion Ritual
      { cardId: 71971554, rarity: 'COMMON' },     // Speed Warrior
      { cardId: 62125438, rarity: 'COMMON' },     // Synchron Explorer
      { cardId: 24094653, rarity: 'COMMON' },     // Polymerization
      { cardId: 70046172, rarity: 'COMMON' },     // Rush Recklessly
    ],
  },
  {
    id: 'zexal_utopia',
    name: 'ZEXAL: Number 39 — Utopia Overlay',
    code: 'ZEX1',
    era: 'ZEXAL',
    description:
      'Xyz Era + kultna odbrana! Number 39: Utopia, Gagaga Cowboy, Gagaga Magician, Swords of Revealing Light i Kuriboh!',
    priceGold: 450,
    priceGems: 65,
    cardsPerPack: 5,
    gradient: 'from-amber-500 via-rose-800 to-slate-950',
    spotlightCardId: 84013237,
    pool: [
      { cardId: 84013237, rarity: 'ULTRA_RARE' }, // Number 39: Utopia
      { cardId: 12014404, rarity: 'ULTRA_RARE' }, // Gagaga Cowboy
      { cardId: 72302403, rarity: 'SUPER_RARE' }, // Swords of Revealing Light
      { cardId: 40640057, rarity: 'SUPER_RARE' }, // Kuriboh
      { cardId: 26082117, rarity: 'RARE' },       // Gagaga Magician
      { cardId: 44095762, rarity: 'RARE' },       // Mirror Force
      { cardId: 91152256, rarity: 'COMMON' },     // Celtic Guardian
      { cardId: 14898066, rarity: 'COMMON' },     // Vorse Raider
      { cardId: 50930991, rarity: 'COMMON' },     // Neo
      { cardId: 97590747, rarity: 'COMMON' },     // La Jinn
      { cardId: 70046172, rarity: 'COMMON' },     // Rush Recklessly
      { cardId: 56120475, rarity: 'COMMON' },     // Sakuretsu Armor
    ],
  },
  {
    id: 'arcv_pendulum',
    name: 'ARC-V: Odd-Eyes Pendulum Dimension',
    code: 'ARCV1',
    era: 'ARCV',
    description:
      'Pendulum Era! Odd-Eyes Pendulum Dragon, Performapal Skullcrobat Joker, Stargazer & Timegazer Magician, Pendulum Call i Dark Magician the Dragon Knight!',
    priceGold: 480,
    priceGems: 70,
    cardsPerPack: 5,
    gradient: 'from-rose-600 via-emerald-800 to-slate-950',
    spotlightCardId: 16178681,
    pool: [
      { cardId: 16178681, rarity: 'ULTRA_RARE' },
      { cardId: 41721210, rarity: 'ULTRA_RARE' },
      { cardId: 53208660, rarity: 'SUPER_RARE' },
      { cardId: 40318957, rarity: 'SUPER_RARE' },
      { cardId: 94415058, rarity: 'RARE' },
      { cardId: 20409757, rarity: 'RARE' },
      { cardId: 44095762, rarity: 'RARE' },
      { cardId: 14898066, rarity: 'COMMON' },
      { cardId: 50930991, rarity: 'COMMON' },
      { cardId: 70046172, rarity: 'COMMON' },
      { cardId: 56120475, rarity: 'COMMON' },
    ],
  },
  {
    id: 'vrains_link',
    name: 'VRAINS & GO RUSH: Cyberse Link Code',
    code: 'VRN1',
    era: 'VRAINS',
    description:
      'Link & Galaxy Era! Decode Talker, Firewall Dragon, Link Spider, Cyberse Wizard, Cynet Universe, Galaxy-Eyes Photon Dragon i Photon Thrasher!',
    priceGold: 500,
    priceGems: 75,
    cardsPerPack: 5,
    gradient: 'from-sky-500 via-blue-900 to-slate-950',
    spotlightCardId: 1861629,
    pool: [
      { cardId: 1861629, rarity: 'ULTRA_RARE' },
      { cardId: 5043010, rarity: 'ULTRA_RARE' },
      { cardId: 93717133, rarity: 'ULTRA_RARE' },
      { cardId: 65367484, rarity: 'SUPER_RARE' },
      { cardId: 61583217, rarity: 'SUPER_RARE' },
      { cardId: 98978921, rarity: 'RARE' },
      { cardId: 36033786, rarity: 'RARE' },
      { cardId: 98555327, rarity: 'RARE' },
      { cardId: 73915051, rarity: 'COMMON' },
      { cardId: 14898066, rarity: 'COMMON' },
      { cardId: 56120475, rarity: 'COMMON' },
    ],
  },
  {
    id: 'rush_rivals',
    name: 'Rivals & Rush Legends',
    code: 'RUSH1',
    era: 'VRAINS',
    description:
      'Legendarni Rivali svih era! Red Dragon Archfiend (Jack), Neo Galaxy-Eyes (Kite), Borreload Dragon (Revolver), Dark Necrofear (Bakura) & Dark Resonator!',
    priceGold: 520,
    priceGems: 80,
    cardsPerPack: 5,
    gradient: 'from-red-600 via-amber-700 to-slate-950',
    spotlightCardId: 70902743,
    pool: [
      { cardId: 70902743, rarity: 'ULTRA_RARE' }, // Red Dragon Archfiend
      { cardId: 39272762, rarity: 'ULTRA_RARE' }, // Neo Galaxy-Eyes Photon Dragon
      { cardId: 31833038, rarity: 'ULTRA_RARE' }, // Borreload Dragon
      { cardId: 31829185, rarity: 'SUPER_RARE' }, // Dark Necrofear
      { cardId: 97021916, rarity: 'SUPER_RARE' }, // Dark Resonator
      { cardId: 93717133, rarity: 'RARE' },       // Galaxy-Eyes Photon Dragon
      { cardId: 73915051, rarity: 'RARE' },       // Scapegoat
      { cardId: 65367484, rarity: 'RARE' },       // Photon Thrasher
      { cardId: 14898066, rarity: 'COMMON' },     // Vorse Raider
      { cardId: 97590747, rarity: 'COMMON' },     // La Jinn
      { cardId: 56120475, rarity: 'COMMON' },     // Sakuretsu Armor
    ],
  },
];

export function rollBoosterPack(pack: BoosterPackDefinition): BoosterPackPoolItem[] {
  const byRarity = (r: CardRarity) => pack.pool.filter((x) => x.rarity === r);
  const pick = (arr: BoosterPackPoolItem[]) =>
    arr[Math.floor(Math.random() * arr.length)] ?? pack.pool[0];

  const pulled: BoosterPackPoolItem[] = [];
  // Slots 1-3: Common / Rare mix
  for (let i = 0; i < 3; i++) {
    const roll = Math.random();
    if (roll < 0.72) pulled.push(pick(byRarity('COMMON')));
    else pulled.push(pick(byRarity('RARE')));
  }
  // Slot 4: Guaranteed Rare or Super Rare
  pulled.push(
    Math.random() < 0.65 ? pick(byRarity('RARE')) : pick(byRarity('SUPER_RARE')),
  );
  // Slot 5 (Foil Slot): Guaranteed Super Rare (62%) or Ultra Rare (38%)!
  pulled.push(
    Math.random() < 0.62
      ? pick(byRarity('SUPER_RARE'))
      : pick(byRarity('ULTRA_RARE')),
  );

  return pulled;
}
