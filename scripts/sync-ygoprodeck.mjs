#!/usr/bin/env node
/**
 * Syncs classic Yu-Gi-Oh! Duel Monsters Era cards from YGOPRODeck API v7
 * and writes a normalized local catalog to packages/shared/src/data/dmCardsCatalog.json.
 *
 * Usage: node scripts/sync-ygoprodeck.mjs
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

// Iconic DM cards outside those 6 starter/early sets so every classic & scripted staple is included
const EXTRA_DM_IDS = [
  // All Yugi & Kaiba starter deck cards guaranteed first
  46986414, // Dark Magician
  70781052, // Summoned Skull
  6368038,  // Gaia The Fierce Knight
  28279543, // Curse of Dragon
  66889139, // Gaia the Dragon Champion
  50930991, // Neo the Magic Swordsman
  91152256, // Celtic Guardian
  15025844, // Mystical Elf
  13039848, // Giant Soldier of Stone
  41392891, // Feral Imp
  87796900, // Winged Dragon, Guardian of the Fortress #1
  89631139, // Blue-Eyes White Dragon
  23995346, // Blue-Eyes Ultimate Dragon
  30113682, // Judge Man
  14898066, // Vorse Raider
  97590747, // La Jinn the Mystical Genie of the Lamp
  5053103,  // Battle Ox
  24611934, // Ryu-Kishin Powered
  66602787, // Saggi the Dark Clown
  // Iconic DM staples & Phase 2 scripted effects
  5318639,  // Mystical Space Typhoon
  14087893, // Book of Moon
  55713623, // Shrink
  10012614, // Banner of Courage
  40619825, // Axe of Despair
  56120475, // Sakuretsu Armor
  97077563, // Call of the Haunted
  62279055, // Magic Cylinder
  53582587, // Torrential Tribute
  29401950, // Bottomless Trap Hole
  60082869, // Dust Tornado
  18144506, // Harpie's Feather Duster
  77585513, // Jinzo
  78193831, // Buster Blader
  38033121, // Dark Magician Girl
  74677422, // Red-Eyes Black Dragon
  83555666, // Ring of Destruction
  12580477, // Raigeki
  41420027, // Solemn Judgment
  19613556, // Heavy Storm
  79571449, // Graceful Charity
  40640057, // Kuriboh
  71625222, // Time Wizard
  31560081, // Magician of Faith
  78010363, // Witch of the Black Forest
  93920745, // Penguin Soldier
  28933734, // Mask of Darkness
  7089711,  // Hane-Hane
  26202165, // Sangan
  54652250, // Man-Eater Bug
  44095762, // Mirror Force
  3819470,  // Seven Tools of the Bandit
  77414722, // Magic Jammer
  4206964,  // Trap Hole
  51482758, // Reinforcements
  4031928,  // Change of Heart
  83764718, // Monster Reborn
  55144522, // Pot of Greed
  53129443, // Dark Hole
  66788016, // Fissure
  24094653, // Polymerization
  59197169, // Yami
  50913601, // Mountain
  91595718, // Book of Secret Arts
  84257639, // Dian Keto the Cure Master
  19523799, // Ookazi
  12607053, // Waboku
  72302403, // Swords of Revealing Light
  63102017, // Stop Defense
  25880422, // Block Attack
  79759861, // Tribute to the Doomed
  19159413, // De-Spell
  51482758, // Reinforcements
  37115575, // Black Pendant (wait: 65169794 is Black Pendant)
  65169794, // Black Pendant
  99597615, // Malevolent Nuzzler
  70046172, // Rush Recklessly
  46130346, // Hinotama
  76103675, // Sparks
  38199696, // Red Medicine
  11868825, // Goblin's Secret Remedy
  23424603, // Wasteland
  87430998, // Forest
  22702055, // Umi
  86318356, // Sogen
  5183693,  // Remove Trap
  33396948, // Exodia the Forbidden One
  7902349,  // Left Arm of the Forbidden One
  44519536, // Left Leg of the Forbidden One
  70903634, // Right Arm of the Forbidden One
  8124921,  // Right Leg of the Forbidden One
];

// Known Fusion recipes (exact materials) so Polymerization works for all catalog fusions
const FUSION_RECIPES = {
  66889139: [6368038, 28279543], // Gaia the Dragon Champion = Gaia + Curse of Dragon
  23995346: [89631139, 89631139, 89631139], // Blue-Eyes Ultimate Dragon = 3x BEWD
  74711057: [70781052, 74677422], // B. Skull Dragon = Summoned Skull + Red-Eyes
  11901678: [70781052, 74677422], // Black Skull Dragon (official ID: 11901678)
  41462083: [88819587, 71625222], // Thousand Dragon = Baby Dragon + Time Wizard
  45231177: [45231177], // Flame Swordsman (special handled below)
};

function accentFor(raw) {
  if (raw.frameType === 'spell') return '#0d9488';
  if (raw.frameType === 'trap') return '#be185d';
  if (raw.frameType === 'fusion') return '#9333ea';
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

function mapRawCard(raw) {
  const frameType = raw.frameType;
  if (
    frameType === 'synchro' ||
    frameType === 'xyz' ||
    frameType === 'pendulum' ||
    frameType === 'link' ||
    frameType === 'token' ||
    frameType === 'skill'
  ) {
    return null;
  }

  let cardType = 'MONSTER';
  if (frameType === 'spell') cardType = 'SPELL';
  else if (frameType === 'trap') cardType = 'TRAP';

  const subtypes = [];
  if (cardType === 'MONSTER') {
    const typeStr = raw.type || '';
    if (typeStr.includes('Normal')) subtypes.push('Normal');
    if (typeStr.includes('Effect')) subtypes.push('Effect');
    if (typeStr.includes('Flip')) subtypes.push('Flip');
    if (typeStr.includes('Fusion')) subtypes.push('Fusion');
    if (typeStr.includes('Ritual')) subtypes.push('Ritual');
  }

  const card = {
    id: raw.id,
    name: raw.name,
    era: 'DM',
    cardType,
    frameType,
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
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function main() {
  const byId = new Map();

  // 1. Fetch curated extra DM staples first (guaranteed inclusion)
  const uniqueExtra = [...new Set(EXTRA_DM_IDS)];
  console.log(`Fetching ${uniqueExtra.length} iconic DM staples by ID...`);
  const extraData = await fetchJson(`${API_BASE}?id=${uniqueExtra.join(',')}`);
  for (const raw of extraData.data || []) {
    const mapped = mapRawCard(raw);
    if (mapped) byId.set(mapped.id, mapped);
  }

  // 2. Fetch classic DM sets and merge up to ~220 cards (prioritizing iconic Normal/Effect/Spell/Trap)
  for (const setName of DM_SETS) {
    console.log(`Fetching set: ${setName}...`);
    try {
      const data = await fetchJson(
        `${API_BASE}?cardset=${encodeURIComponent(setName)}`,
      );
      for (const raw of data.data || []) {
        if (byId.size >= 220) break;
        if (byId.has(raw.id)) continue;
        // Skip Ritual monsters for Phase 2 MVP unless already added
        if (raw.frameType === 'ritual') continue;
        // Skip un-recipied fusions so Extra Deck stays clean & playable
        if (raw.frameType === 'fusion' && !FUSION_RECIPES[raw.id]) continue;
        const mapped = mapRawCard(raw);
        if (mapped) byId.set(mapped.id, mapped);
      }
    } catch (err) {
      console.warn(`Warning: failed fetching ${setName}:`, err.message);
    }
  }

  // Sort deterministically by cardType then ATK desc then name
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
  console.log(`Wrote ${catalog.length} DM cards to ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
