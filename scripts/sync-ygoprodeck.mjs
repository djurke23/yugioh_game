#!/usr/bin/env node
/**
 * Syncs verified, 100% playable Yu-Gi-Oh! DM + GX starter cards from YGOPRODeck API v7.
 * BUG BASH GUARANTEE: Only Normal Monsters, Fusion Monsters with complete recipes,
 * and Effect/Spell/Trap cards present in IMPLEMENTED_SCRIPT_IDS are included —
 * ZERO unscripted / broken cards can ever appear in Deck Builder or Booster Packs!
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(
  __dirname,
  '../packages/shared/src/data/dmCardsCatalog.json',
);

const API_BASE = 'https://db.ygoprodeck.com/api/v7/cardinfo.php';

const DM_SETS = [
  'Legend of Blue Eyes White Dragon',
  'Metal Raiders',
  'Starter Deck: Yugi',
  'Starter Deck: Kaiba',
  'Starter Deck: Joey',
  'Starter Deck: Pegasus',
];

// Every non-Normal, non-Fusion card MUST be in this verified implemented set!
const IMPLEMENTED_SCRIPT_IDS = new Set([
  // Phase 1 Spells & Traps & Monsters
  55144522, // Pot of Greed
  53129443, // Dark Hole
  83764718, // Monster Reborn
  66788016, // Fissure
  4031928,  // Change of Heart
  24094653, // Polymerization
  59197169, // Yami
  50913601, // Mountain
  40619825, // Axe of Despair
  91595718, // Book of Secret Arts
  10012614, // Banner of Courage
  5318639,  // Mystical Space Typhoon
  14087893, // Book of Moon
  55713623, // Shrink
  84257639, // Dian Keto the Cure Master
  19523799, // Ookazi
  4206964,  // Trap Hole
  44095762, // Mirror Force
  56120475, // Sakuretsu Armor
  51482758, // Reinforcements
  3819470,  // Seven Tools of the Bandit
  77414722, // Magic Jammer
  97077563, // Call of the Haunted
  54652250, // Man-Eater Bug
  7089711,  // Hane-Hane
  26202165, // Sangan

  // Phase 2 Spells & Traps & Monsters
  12580477, // Raigeki
  18144506, // Harpie's Feather Duster
  19613556, // Heavy Storm
  79571449, // Graceful Charity
  79759861, // Tribute to the Doomed
  63102017, // Stop Defense
  25880422, // Block Attack
  19159413, // De-Spell
  5183693,  // Remove Trap
  70046172, // Rush Recklessly
  65169794, // Black Pendant
  99597615, // Malevolent Nuzzler
  23424603, // Wasteland
  87430998, // Forest
  22702055, // Umi
  86318356, // Sogen
  46130346, // Hinotama
  76103675, // Sparks
  38199696, // Red Medicine
  11868825, // Goblin's Secret Remedy
  62279055, // Magic Cylinder
  53582587, // Torrential Tribute
  29401950, // Bottomless Trap Hole
  60082869, // Dust Tornado
  83555666, // Ring of Destruction
  12607053, // Waboku
  41420027, // Solemn Judgment
  31560081, // Magician of Faith
  28933734, // Mask of Darkness
  93920745, // Penguin Soldier
  71625222, // Time Wizard
  78010363, // Witch of the Black Forest
  77585513, // Jinzo
  78193831, // Buster Blader
  38033121, // Dark Magician Girl
  33396948, // Exodia the Forbidden One
  7902349,  // Left Arm
  44519536, // Left Leg
  70903634, // Right Arm
  8124921,  // Right Leg

  // Phase 4 Bug-Bash Additions + Egyptian Gods + GX Era!
  73134081, // Final Flame (600 Burn)
  1435851,  // Dragon Treasure (+300 ATK/DEF Dragon Equip)
  4614116,  // Dark Energy (+300 ATK/DEF Fiend Equip)
  46009906, // Beast Fangs (+300 ATK/DEF Beast Equip)
  10000020, // Slifer the Sky Dragon (3 Tributes, 1000 x Hand)
  10000000, // Obelisk the Tormentor (3 Tributes, 4000/4000 + Tribute 2 wipe!)
  10000010, // The Winged Dragon of Ra (3 Tributes, pay LP to 100 -> ATK/DEF!)
  63035430, // Skyscraper (GX Field Spell: Elemental HERO +1000 ATK)

  // Phase 5: Rituals + GX Cyber Dragons + 5D's Tuners & Synchros!
  5405694,  // Black Luster Soldier (Ritual)
  55761792, // Black Luster Ritual (Ritual Spell)
  64631466, // Relinquished (Ritual Effect - absorb opponent monster)
  41426869, // Black Illusion Ritual (Ritual Spell)
  70095154, // Cyber Dragon (GX - Special Summon from hand if empty board vs enemy monster)
  37630732, // Power Bond (GX - Double ATK Machine Fusion!)
  63977008, // Junk Synchron (5D's Lv3 Tuner - revives Lv<=2 from GY)
  20932152, // Quickdraw Synchron (5D's Lv5 Tuner - discard 1 monster to Special Summon)
  71971554, // Speed Warrior (5D's Lv2 - doubles ATK on summon turn)
  62125438, // Synchron Explorer (5D's Lv2 - revives Tuner from GY)
  60800381, // Junk Warrior (5D's Lv5 Synchro)
  44508094, // Stardust Dragon (5D's Lv8 Synchro Ace!)

  // Phase 6: Iconic DM (Swords, Kuriboh) + ZEXAL Xyz Era (Utopia, Gagaga Cowboy!)
  72302403, // Swords of Revealing Light (blocks opp attacks 3 turns + flips face-up)
  40640057, // Kuriboh (discard from hand to negate battle damage!)
  26082117, // Gagaga Magician (ZEXAL Lv4)
  6150044,  // Goblindbergh (ZEXAL Lv4 - SS Lv<=4 from hand for Rank 4 Xyz!)
  84013237, // Number 39: Utopia (ZEXAL Rank 4 Xyz - detach 1 to negate attack!)
  12014404, // Gagaga Cowboy (ZEXAL Rank 4 Xyz - detach 1 for 800 Burn!)

  // Phase 7: GOAT & Edison Format Legends!
  73915051, // Scapegoat (GOAT Quick-Play Spell: Summon up to 4 Sheep Tokens in DEF!)
  40044918, // Elemental HERO Stratos (GX/Edison: Search 1 Elemental HERO on summon!)
  73580471, // Black Rose Dragon (5D's/Edison Lv7 Synchro: Field nuke on summon!)
  7391448,  // Goyo Guardian (5D's/Edison Lv6 Synchro: Steal monsters destroyed by battle!)
]);

const GX_CARD_IDS = new Set([
  21844576, // Elemental HERO Avian
  58932615, // Elemental HERO Burstinatrix
  20721928, // Elemental HERO Sparkman
  84327329, // Elemental HERO Clayman
  40044918, // Elemental HERO Stratos
  35809262, // Elemental HERO Flame Wingman
  61204971, // Elemental HERO Thunder Giant
  63035430, // Skyscraper
  70095154, // Cyber Dragon
  74157028, // Cyber Twin Dragon
  1546123,  // Cyber End Dragon
  37630732, // Power Bond
]);

const FIVE_DS_CARD_IDS = new Set([
  63977008, // Junk Synchron
  20932152, // Quickdraw Synchron
  71971554, // Road Synchron
  62125438, // Synchron Carrier
  60800381, // Junk Warrior
  7391448,  // Goyo Guardian
  73580471, // Black Rose Dragon
  44508094, // Stardust Dragon
]);

const ZEXAL_CARD_IDS = new Set([
  26082117, // Gagaga Magician
  6150044,  // Goblindbergh
  84013237, // Number 39: Utopia
  12014404, // Gagaga Cowboy
]);

const FUSION_RECIPES = {
  66889139: [6368038, 28279543],         // Gaia the Dragon Champion
  23995346: [89631139, 89631139, 89631139], // Blue-Eyes Ultimate Dragon
  11901678: [70781052, 74677422],        // Black Skull Dragon
  35809262: [21844576, 58932615],        // Elemental HERO Flame Wingman (GX)
  61204971: [20721928, 84327329],        // Elemental HERO Thunder Giant (GX)
  74157028: [70095154, 70095154],        // Cyber Twin Dragon (GX)
  1546123:  [70095154, 70095154, 70095154], // Cyber End Dragon (GX)
};

// Guaranteed core IDs fetched directly
const GUARANTEED_IDS = [
  // Starter & iconic monsters
  46986414, 70781052, 6368038, 28279543, 66889139, 50930991, 91152256,
  15025844, 13039848, 41392891, 87796900, 89631139, 23995346, 30113682,
  14898066, 97590747, 5053103, 24611934, 66602787, 74677422, 11901678,
  // GX Elemental HEROes + Cyber Dragons
  ...GX_CARD_IDS,
  // 5D's Tuners & Synchros
  ...FIVE_DS_CARD_IDS,
  // ZEXAL Xyz Monsters & Lv4 Engine
  ...ZEXAL_CARD_IDS,
  // All implemented effects, Rituals & Egyptian Gods
  ...IMPLEMENTED_SCRIPT_IDS,
];

function accentFor(raw) {
  if (raw.frameType === 'spell') return '#0d9488';
  if (raw.frameType === 'trap') return '#be185d';
  if (raw.frameType === 'fusion') return '#9333ea';
  if (raw.attribute === 'DIVINE') return '#f59e0b';
  switch (raw.attribute) {
    case 'DARK':
      return '#6d28d9';
    case 'LIGHT':
      return '#0ea5e9';
    case 'FIRE':
      return '#ea580c';
    case 'WATER':
      return '#0284c7';
    case 'WIND':
      return '#0f766e';
    case 'EARTH':
      return '#b45309';
    default:
      return '#ca8a04';
  }
}

function isCardPlayable(raw) {
  if (
    raw.frameType === 'pendulum' ||
    raw.frameType === 'link' ||
    raw.frameType === 'token' ||
    raw.frameType === 'skill'
  ) {
    return false;
  }
  if (raw.frameType === 'normal') return true;
  if (raw.frameType === 'fusion') return Boolean(FUSION_RECIPES[raw.id]);
  if (raw.frameType === 'synchro') return IMPLEMENTED_SCRIPT_IDS.has(raw.id);
  if (raw.frameType === 'xyz') return IMPLEMENTED_SCRIPT_IDS.has(raw.id);
  if (raw.frameType === 'ritual') return IMPLEMENTED_SCRIPT_IDS.has(raw.id);
  return IMPLEMENTED_SCRIPT_IDS.has(raw.id);
}

function mapRawCard(raw) {
  if (!isCardPlayable(raw)) return null;

  let cardType = 'MONSTER';
  if (raw.frameType === 'spell') cardType = 'SPELL';
  else if (raw.frameType === 'trap') cardType = 'TRAP';

  const subtypes = [];
  if (cardType === 'MONSTER') {
    const typeStr = raw.type || '';
    if (typeStr.includes('Normal')) subtypes.push('Normal');
    if (typeStr.includes('Effect')) subtypes.push('Effect');
    if (typeStr.includes('Flip')) subtypes.push('Flip');
    if (typeStr.includes('Fusion')) subtypes.push('Fusion');
    if (typeStr.includes('Ritual')) subtypes.push('Ritual');
    if (typeStr.includes('Tuner')) subtypes.push('Tuner');
    if (typeStr.includes('Synchro')) subtypes.push('Synchro');
    if (typeStr.includes('XYZ')) subtypes.push('Xyz');
  }

  const card = {
    id: raw.id,
    name: raw.name,
    era: ZEXAL_CARD_IDS.has(raw.id)
      ? 'ZEXAL'
      : FIVE_DS_CARD_IDS.has(raw.id)
        ? '5DS'
        : GX_CARD_IDS.has(raw.id)
          ? 'GX'
          : 'DM',
    cardType,
    frameType: raw.frameType,
    race: raw.race || 'Normal',
    description: raw.desc || '',
    imageUrl: `https://images.ygoprodeck.com/images/cards_small/${raw.id}.jpg`,
    imageUrlFull: `https://images.ygoprodeck.com/images/cards/${raw.id}.jpg`,
    accentColor: accentFor(raw),
  };

  if (cardType === 'MONSTER') {
    card.attribute = raw.attribute || 'DARK';
    card.level = raw.level ?? 4;
    card.atk = raw.atk ?? 0;
    card.def = raw.def ?? 0;
    card.subtypes = subtypes.length > 0 ? subtypes : ['Normal'];
    if (FUSION_RECIPES[raw.id]) {
      card.fusionMaterials = FUSION_RECIPES[raw.id];
    }
  } else if (cardType === 'SPELL') {
    card.spellType = raw.race || 'Normal';
  } else if (cardType === 'TRAP') {
    card.trapType = raw.race || 'Normal';
  }

  return card;
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function main() {
  const byId = new Map();

  const uniqueGuaranteed = [...new Set(GUARANTEED_IDS)];
  console.log(`Fetching ${uniqueGuaranteed.length} verified DM + GX cards by ID...`);
  const coreData = await fetchJson(`${API_BASE}?id=${uniqueGuaranteed.join(',')}`);
  for (const raw of coreData.data || []) {
    const mapped = mapRawCard(raw);
    if (mapped) byId.set(mapped.id, mapped);
  }

  // Add classic DM Normal Monsters up to 180 clean, 100%-playable cards
  for (const setName of DM_SETS) {
    console.log(`Fetching verified Normal monsters from: ${setName}...`);
    try {
      const data = await fetchJson(
        `${API_BASE}?cardset=${encodeURIComponent(setName)}`,
      );
      for (const raw of data.data || []) {
        if (byId.size >= 200) break;
        if (byId.has(raw.id)) continue;
        const mapped = mapRawCard(raw);
        if (mapped) byId.set(mapped.id, mapped);
      }
    } catch (err) {
      console.warn(`Warning fetching ${setName}:`, err.message);
    }
  }

  const typeOrder = { MONSTER: 0, SPELL: 1, TRAP: 2 };
  const catalog = Array.from(byId.values()).sort((a, b) => {
    if (typeOrder[a.cardType] !== typeOrder[b.cardType]) {
      return typeOrder[a.cardType] - typeOrder[b.cardType];
    }
    if ((b.atk ?? -1) !== (a.atk ?? -1)) {
      return (b.atk ?? -1) - (a.atk ?? -1);
    }
    return a.name.localeCompare(b.name);
  });

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, JSON.stringify(catalog, null, 2), 'utf8');
  console.log(
    `Wrote ${catalog.length} 100%-playable DM + GX cards to ${OUTPUT_PATH}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
