import type { CharacterId, FormatId } from '@yugioh/shared';

export interface RetroMetaDeck {
  id: string;
  name: string;
  eraBadge: string;
  year: string;
  tier: 'TIER 1' | 'META' | 'CLASSIC';
  accentColor: string;
  characterId: CharacterId;
  opponentCharacterId: CharacterId;
  formatId: FormatId;
  coverCardId: number;
  summary: string;
  playstyle: string;
  keyCombos: string[];
  mainDeck: number[];
  extraDeck: number[];
}

export interface AcademyQuizQuestion {
  id: string;
  category: 'CHAIN' | 'BATTLE' | 'SUMMON' | 'RETRO' | 'EXTRA';
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  rewardGems: number;
}

/**
 * 6 Authentic Learn Retro+ Historic Meta Archetypes (100% verified scripted cards, 40-card Classic legal, max 3 copies).
 */
export const RETRO_META_DECKS: RetroMetaDeck[] = [
  {
    id: 'meta_goat_control_2005',
    name: 'GOAT Control (2005)',
    eraBadge: 'GOAT 2005',
    year: '2005',
    tier: 'TIER 1',
    accentColor: '#f59e0b',
    characterId: 'yugi',
    opponentCharacterId: 'kaiba',
    formatId: 'CLASSIC_DM',
    coverCardId: 73915051, // Scapegoat
    summary:
      'Najčuveniji špil u istoriji retro Yu-Gi-Oh!-a! Kontroliše tempo kroz Flip efekte, Scapegoat tokene, Book of Moon i najjače Spell/Trap karte 2005. godine.',
    playstyle: 'Sporija kontrola · Prednost u kartama · Čišćenje zamki pre napada',
    keyCombos: [
      'Magician of Faith vraća Pot of Greed ili Graceful Charity iz Groblja za ogroman plus u kartama.',
      'Mystical Space Typhoon i Heavy Storm čiste protivnički backrow pre nego što napadneš sa Jinzo-m.',
      'Scapegoat + Book of Moon zaustavljaju agresivne napade dok prikupljaš resurse.',
    ],
    mainDeck: [
      77585513, // Jinzo
      70781052, 70781052, // Summoned Skull x2
      14898066, 14898066, 14898066, // Vorse Raider x3
      97590747, 97590747, // La Jinn x2
      26202165, // Sangan
      78010363, // Witch of the Black Forest
      31560081, 31560081, // Magician of Faith x2
      54652250, 54652250, // Man-Eater Bug x2
      93920745, 93920745, // Penguin Soldier x2
      40640057, 40640057, // Kuriboh x2
      55144522, // Pot of Greed
      79571449, // Graceful Charity
      83764718, // Monster Reborn
      4031928, // Change of Heart
      12580477, // Raigeki
      53129443, // Dark Hole
      19613556, // Heavy Storm
      5318639, 5318639, 5318639, // MST x3
      14087893, 14087893, // Book of Moon x2
      73915051, 73915051, // Scapegoat x2
      72302403, // Swords of Revealing Light
      44095762, // Mirror Force
      53582587, // Torrential Tribute
      83555666, // Ring of Destruction
      97077563, // Call of the Haunted
      29401950, 29401950, // Bottomless Trap Hole x2
      41420027, // Solemn Judgment
    ],
    extraDeck: [],
  },
  {
    id: 'meta_edison_synchro_2010',
    name: 'Edison Synchro Turbo (2010)',
    eraBadge: 'EDISON 2010',
    year: '2010',
    tier: 'TIER 1',
    accentColor: '#10b981',
    characterId: 'yusei',
    opponentCharacterId: 'jack',
    formatId: 'CLASSIC_DM',
    coverCardId: 44508094, // Stardust Dragon
    summary:
      'Kultni Edison Format (april 2010): munjevito sabiranje Tuner + non-Tuner nivoa za Stardust Dragon, Black Rose Dragon, Goyo Guardian i Junk Warrior!',
    playstyle: 'Synchro Toolbox · Eksplozivni komboi · Fleksibilan Extra Deck',
    keyCombos: [
      'Junk Synchron (★3 Tuner) + Synchron Carrier (★2) = Junk Warrior (★5, 2300 ATK)!',
      'Quickdraw Synchron (★5 Tuner) + ★3 čudovište = Stardust Dragon (★8) ili Red Dragon Archfiend (★8)!',
      'Black Rose Dragon (★7) briše celu tablu kada protivnik nagomila previše karata.',
    ],
    mainDeck: [
      63977008, 63977008, 63977008, // Junk Synchron x3
      20932152, 20932152, 20932152, // Quickdraw Synchron x3
      71971554, 71971554, // Road Synchron x2
      97021916, 97021916, // Dark Resonator x2
      62125438, 62125438, 62125438, // Synchron Carrier x3
      70095154, 70095154, // Cyber Dragon x2
      14898066, 14898066, // Vorse Raider x2
      26202165, // Sangan
      54652250, 54652250, // Man-Eater Bug x2
      55144522, // Pot of Greed
      79571449, // Graceful Charity
      83764718, // Monster Reborn
      12580477, // Raigeki
      19613556, // Heavy Storm
      5318639, 5318639, 5318639, // MST x3
      14087893, 14087893, // Book of Moon x2
      55713623, 55713623, // Shrink x2
      70046172, // Rush Recklessly
      44095762, // Mirror Force
      53582587, // Torrential Tribute
      29401950, 29401950, // Bottomless Trap Hole x2
      97077563, // Call of the Haunted
      56120475, // Sakuretsu Armor
      41420027, // Solemn Judgment
    ],
    extraDeck: [
      44508094, 44508094, // Stardust Dragon x2
      70902743, // Red Dragon Archfiend
      73580471, // Black Rose Dragon
      7391448, // Goyo Guardian
      60800381, 60800381, // Junk Warrior x2
    ],
  },
  {
    id: 'meta_gx_hero_fusion',
    name: 'GX Elemental HERO Fusion',
    eraBadge: 'GX ERA',
    year: '2006',
    tier: 'META',
    accentColor: '#ef4444',
    characterId: 'jaden',
    opponentCharacterId: 'zane',
    formatId: 'CLASSIC_DM',
    coverCardId: 35809262, // Flame Wingman
    summary:
      'Jadenov legendarni Akademija špil! Stratos pretražuje HERO materijale, Skyscraper dodaje +1000 ATK u borbi, a Flame Wingman završava meč Burn efektom.',
    playstyle: 'Fusion Aggro · Pretraga špila · Skyscraper +1000 ATK bust',
    keyCombos: [
      'Elemental HERO Stratos pri prizivanju odmah traži Avian-a ili Burstinatrix iz špila.',
      'Polymerization spaja Avian + Burstinatrix u Flame Wingman-a za borbenu + efekat Burn štetu!',
      'Skyscraper Field Spell daje tvojim slabijim HERO-ima +1000 ATK kad napadaju jače zmajeve!',
    ],
    mainDeck: [
      40044918, 40044918, 40044918, // Stratos x3
      21844576, 21844576, 21844576, // Avian x3
      58932615, 58932615, 58932615, // Burstinatrix x3
      20721928, 20721928, 20721928, // Sparkman x3
      84327329, 84327329, 84327329, // Clayman x3
      26202165, // Sangan
      40640057, 40640057, // Kuriboh x2
      24094653, 24094653, 24094653, // Polymerization x3
      63035430, 63035430, // Skyscraper x2
      55144522, // Pot of Greed
      79571449, // Graceful Charity
      83764718, // Monster Reborn
      12580477, // Raigeki
      5318639, 5318639, // MST x2
      70046172, 70046172, // Rush Recklessly x2
      40619825, 40619825, // Axe of Despair x2
      44095762, // Mirror Force
      56120475, 56120475, // Sakuretsu Armor x2
      62279055, // Magic Cylinder
      97077563, // Call of the Haunted
      29401950, // Bottomless Trap Hole
      12607053, // Waboku
    ],
    extraDeck: [
      35809262, 35809262, // Flame Wingman x2
      61204971, 61204971, // Thunder Giant x2
    ],
  },
  {
    id: 'meta_zexal_rank4_xyz',
    name: 'ZEXAL Rank 4 Utopia & Photon',
    eraBadge: 'ZEXAL XYZ',
    year: '2012',
    tier: 'TIER 1',
    accentColor: '#a855f7',
    characterId: 'yuma',
    opponentCharacterId: 'kite',
    formatId: 'CLASSIC_DM',
    coverCardId: 84013237, // Number 39: Utopia
    summary:
      'Stabilan Rank 4 Xyz Toolbox: Photon Thrasher i Gagaga Magician pune tablu za tren oka, donoseći Number 39: Utopia (2500 ATK) i Gagaga Cowboy 800 Burn finišer!',
    playstyle: 'Rank 4 Xyz Swarm · Overlay efekti · 800 Burn zatvaranje meča',
    keyCombos: [
      'Specijalno prizovi Photon Thrasher (★4) + Normal Summon Gagaga Magician (★4) → instant Rank 4 XYZ!',
      'Number 39: Utopia skida Overlay jedinicu da poništi protivnički napad i sačuva tvoju tablu.',
      'Kad protivnik padne na ≤ 800 LP, prizovi Gagaga Cowboy i pobedi direktno efektom bez napada!',
    ],
    mainDeck: [
      65367484, 65367484, 65367484, // Photon Thrasher x3
      26082117, 26082117, 26082117, // Gagaga Magician x3
      98555327, 98555327, // Galaxy Wizard x2
      93717133, 93717133, // Galaxy-Eyes Photon Dragon x2
      14898066, 14898066, 14898066, // Vorse Raider x3
      97590747, 97590747, // La Jinn x2
      23771716, 23771716, // 7 Colored Fish x2
      70095154, 70095154, // Cyber Dragon x2
      55144522, // Pot of Greed
      83764718, // Monster Reborn
      12580477, // Raigeki
      53129443, // Dark Hole
      5318639, 5318639, 5318639, // MST x3
      14087893, 14087893, // Book of Moon x2
      66788016, 66788016, // Fissure x2
      55713623, 55713623, // Shrink x2
      44095762, // Mirror Force
      29401950, 29401950, // Bottomless Trap Hole x2
      53582587, // Torrential Tribute
      97077563, // Call of the Haunted
      56120475, // Sakuretsu Armor
      41420027, // Solemn Judgment
      83555666, // Ring of Destruction
    ],
    extraDeck: [
      84013237, 84013237, // Number 39: Utopia x2
      12014404, 12014404, // Gagaga Cowboy x2
      39272762, // Neo Galaxy-Eyes Photon Dragon
    ],
  },
  {
    id: 'meta_cyber_otk_gx',
    name: 'Cyber Dragon Power Bond OTK',
    eraBadge: 'CYBER OTK',
    year: '2007',
    tier: 'META',
    accentColor: '#38bdf8',
    characterId: 'zane',
    opponentCharacterId: 'kaiba',
    formatId: 'CLASSIC_DM',
    coverCardId: 1546123, // Cyber End Dragon
    summary:
      'Zane Truesdale agresivni One-Turn-Kill! Power Bond udvostručuje ATK za Cyber Twin (5600 ATK) ili Cyber End Dragon (8000 ATK!) za pobedu jednim udarcem.',
    playstyle: 'Explosive OTK · Machine Fusion · Dupliranje ATK-a sa Power Bond',
    keyCombos: [
      'Power Bond + 3 Cyber Dragon-a = Cyber End Dragon sa 8000 ATK (instant pobeda jednim udarcem)!',
      'Heavy Storm + Harpie\'s Feather Duster čiste SVE zamke pre nego što aktiviraš Power Bond.',
      'Jinzo zaključava protivničke Trap karte tako da Mirror Force ne može da zaustavi tvoj OTK!',
    ],
    mainDeck: [
      70095154, 70095154, 70095154, // Cyber Dragon x3
      77585513, 77585513, // Jinzo x2
      14898066, 14898066, 14898066, // Vorse Raider x3
      97590747, 97590747, 97590747, // La Jinn x3
      23771716, 23771716, // 7 Colored Fish x2
      36033786, 36033786, // Cyberse Wizard x2
      26202165, // Sangan
      78010363, // Witch
      37630732, 37630732, 37630732, // Power Bond x3
      24094653, 24094653, // Polymerization x2
      55144522, // Pot of Greed
      79571449, // Graceful Charity
      83764718, // Monster Reborn
      12580477, // Raigeki
      18144506, // Harpie's Feather Duster
      19613556, // Heavy Storm
      5318639, 5318639, 5318639, // MST x3
      40619825, 40619825, // Axe of Despair x2
      70046172, // Rush Recklessly
      44095762, // Mirror Force
      97077563, // Call of the Haunted
      3819470, 3819470, // Seven Tools x2
      41420027, // Solemn Judgment
      12607053, // Waboku
    ],
    extraDeck: [
      1546123, 1546123, // Cyber End Dragon x2
      74157028, 74157028, // Cyber Twin Dragon x2
    ],
  },
  {
    id: 'meta_kaiba_blue_eyes',
    name: 'KaibaCorp Blue-Eyes Beatdown',
    eraBadge: 'DM CLASSIC',
    year: '2002',
    tier: 'CLASSIC',
    accentColor: '#60a5fa',
    characterId: 'kaiba',
    opponentCharacterId: 'yugi',
    formatId: 'CLASSIC_DM',
    coverCardId: 89631139, // Blue-Eyes White Dragon
    summary:
      'Čista snaga prve ere! Visoki 1900 ATK napadači drže pritisak dok Monster Reborn, Tribute i Polymerization ne dovedu Blue-Eyes White Dragon i Ultimate Dragon (4500 ATK)!',
    playstyle: 'Classic Beatdown · Najveći ATK na tabli · Dragon Fusion',
    keyCombos: [
      'Odbaci Blue-Eyes uz Graceful Charity pa ga odmah oživi bez žrtve pomoću Monster Reborn ili Call of the Haunted!',
      'Mountain Field Spell + Dragon Treasure dižu Blue-Eyes na 3500+ ATK!',
      'Polymerization spaja 3 Blue-Eyes-a u Blue-Eyes Ultimate Dragon (4500 ATK)!',
    ],
    mainDeck: [
      89631139, 89631139, 89631139, // Blue-Eyes White Dragon x3
      70781052, 70781052, // Summoned Skull x2
      14898066, 14898066, 14898066, // Vorse Raider x3
      97590747, 97590747, 97590747, // La Jinn x3
      23771716, 23771716, 23771716, // 7 Colored Fish x3
      18246479, 18246479, // Battle Steer x2
      26202165, // Sangan
      40640057, // Kuriboh
      24094653, 24094653, // Polymerization x2
      50913601, 50913601, // Mountain x2
      1435851, 1435851, // Dragon Treasure x2
      55144522, // Pot of Greed
      79571449, // Graceful Charity
      83764718, // Monster Reborn
      4031928, // Change of Heart
      12580477, // Raigeki
      5318639, 5318639, // MST x2
      66788016, 66788016, // Fissure x2
      55713623, // Shrink
      44095762, // Mirror Force
      56120475, 56120475, // Sakuretsu Armor x2
      97077563, // Call of the Haunted
      83555666, // Ring of Destruction
      4206964, // Trap Hole
    ],
    extraDeck: [
      23995346, // Blue-Eyes Ultimate Dragon
    ],
  },
];

/**
 * 12 Authentic Yu-Gi-Oh! Learn Retro+ Rules & Mechanics Quiz Questions.
 */
export const ACADEMY_QUIZ_QUESTIONS: AcademyQuizQuestion[] = [
  {
    id: 'quiz_mst_negate',
    category: 'CHAIN',
    question:
      'Protivnik aktivira Mirror Force, a ti lančaš Mystical Space Typhoon na taj Mirror Force. Da li MST poništava efekat Mirror Force-a?',
    options: [
      'Da, jer je karta uništena pre razrešenja',
      'Ne — MST samo uništava kartu, ali ne negira njen efekat!',
      'Da, ali samo ako je MST bio setovan',
      'Samo u Battle Fazi',
    ],
    correctIndex: 1,
    explanation:
      'Kultno Yu-Gi-Oh! pravilo ("MST does not negate!"): Normal Trap se razrešava čak i kad ode u GY. Da bi negirao zamku, treba ti Counter Trap (Seven Tools / Solemn Judgment).',
    rewardGems: 25,
  },
  {
    id: 'quiz_chain_lifo',
    category: 'CHAIN',
    question:
      'U lancu su aktivirani: CL1 Raigeki → CL2 Call of the Haunted → CL3 Magic Jammer. Kojim redom se razrešavaju efekti?',
    options: [
      'CL1 → CL2 → CL3 (prvi aktiviran, prvi razrešen)',
      'CL3 → CL2 → CL1 (unazad — LIFO)',
      'Svi istovremeno',
      'Prvo Spell, pa Trap',
    ],
    correctIndex: 1,
    explanation:
      'Yu-Gi-Oh! Chain uvek radi po LIFO principu (Last In, First Out): poslednja aktivirana karika (CL3) se razrešava prva!',
    rewardGems: 20,
  },
  {
    id: 'quiz_spell_speed_3',
    category: 'CHAIN',
    question:
      'Protivnik aktivira Counter Trap kartu (Spell Speed 3), npr. Solemn Judgment. Čime jedino možeš odgovoriti u istom lancu?',
    options: [
      'Quick-Play Spell kartom (npr. MST)',
      'Normal Trap kartom (npr. Mirror Force)',
      'Isključivo drugom Counter Trap kartom (Spell Speed 3)',
      'Bilo kojom Spell kartom iz ruke',
    ],
    correctIndex: 2,
    explanation:
      'Na Spell Speed 3 (Counter Trap) može da odgovori jedino karta jednakog Spell Speed-a — dakle samo druga Counter Trap karta!',
    rewardGems: 25,
  },
  {
    id: 'quiz_tribute_count',
    category: 'SUMMON',
    question:
      'Koliko čudovišta sa svoje table moraš da žrtvuješ (Tribute) za Normal Summon čudovišta nivoa ★6 (npr. Summoned Skull)?',
    options: ['0 žrtvi', '1 žrtvu', '2 žrtve', '3 žrtve'],
    correctIndex: 1,
    explanation:
      '★1–4 = 0 žrtvi, ★5–6 = 1 žrtva, ★7+ = 2 žrtve (Egipatski Bogovi traže 3 žrtve).',
    rewardGems: 15,
  },
  {
    id: 'quiz_def_damage',
    category: 'BATTLE',
    question:
      'Tvoj Dark Magician (2500 ATK) napada protivničko čudovište u DEF poziciji koje ima 1200 DEF. Koliko LP štete prima protivnik?',
    options: ['1300 LP', '2500 LP', '0 LP (čudovište je samo uništeno)', '1200 LP'],
    correctIndex: 2,
    explanation:
      'Kad uništiš čudovište u Defense poziciji, protivnik NE prima borbenu štetu (osim ako napadač nema specijalan Piercing efekat).',
    rewardGems: 20,
  },
  {
    id: 'quiz_synchro_math',
    category: 'EXTRA',
    question:
      'Kako se izvodi Synchro Summon za Stardust Dragon (Nivo ★8) u 5D\'s / Edison formatu?',
    options: [
      'Dva čudovišta nivoa ★8 se preklope',
      '1 Tuner + 1 ili više non-Tuner čudovišta čiji je zbir Nivoa tačno 8',
      'Polymerization + 2 Dragon čudovišta',
      'Žrtvovanjem 2 čudovišta iz ruke',
    ],
    correctIndex: 1,
    explanation:
      'Synchro Summon zahteva Tuner + non-Tuner čudovišta na tvojoj tabli čiji je zbir zvezdica tačno jednak nivou Synchro čudovišta!',
    rewardGems: 25,
  },
  {
    id: 'quiz_xyz_overlay',
    category: 'EXTRA',
    question:
      'Kada izvedeš Xyz Summon za Number 39: Utopia (Rank 4), gde idu 2 čudovišta nivoa ★4 koja si upotrebio?',
    options: [
      'Odmah u Groblje (GY)',
      'U Banished zonu',
      'Ostaju ispod Utopije kao Overlay materijali (OU)',
      'Vraćaju se u špil',
    ],
    correctIndex: 2,
    explanation:
      'Xyz materijali se slažu ISPOD Xyz čudovišta kao Overlay Units (OU) i troše se za aktivaciju njegovih moćnih efekata!',
    rewardGems: 25,
  },
  {
    id: 'quiz_flip_damage_step',
    category: 'BATTLE',
    question:
      'Napao si face-down Man-Eater Bug-a (450 ATK / 600 DEF) sa Blue-Eyes (3000 ATK). Šta se dešava sa Flip efektom?',
    options: [
      'Ne aktivira se jer je uništen u borbi',
      'Aktivira se u Damage Step-u posle obračuna štete i može uništiti Blue-Eyes!',
      'Aktivira se tek u End Fazi',
      'Vraća se u ruku vlasnika',
    ],
    correctIndex: 1,
    explanation:
      'Face-down Flip čudovište se okreće face-up pri napadu, i čak i kad bude uništeno u borbi, njegov Flip efekat se ipak razrešava posle štete!',
    rewardGems: 25,
  },
  {
    id: 'quiz_link_def',
    category: 'EXTRA',
    question:
      'Zašto Link čudovišta (Decode Talker, Borreload Dragon) na karti imaju LINK-3 / LINK-4 umesto DEF vrednosti?',
    options: [
      'Imaju beskonačan DEF',
      'Nikada ne mogu biti u Defense poziciji — uvek su u Attack poziciji!',
      'Mogu biti samo setovana face-down',
      'Ne mogu da napadaju direktno',
    ],
    correctIndex: 1,
    explanation:
      'Link čudovišta nemaju DEF i ne mogu se prebaciti u Defense poziciju (Book of Moon ne deluje na njih!).',
    rewardGems: 25,
  },
  {
    id: 'quiz_rush_duel',
    category: 'RETRO',
    question:
      'Koja su dva glavna pravila koja čine Rush Duel (SEVENS / GO RUSH!!) drugačijim od Classic formata?',
    options: [
      'Igra se sa 2000 LP i bez Zamki',
      'Neograničeni Normal Summon-i po potezu + vučeš karte do 5 na početku svakog poteza!',
      'Dozvoljene su samo Normal karte',
      'Svako čudovište napada dvaput',
    ],
    correctIndex: 1,
    explanation:
      'Rush Duel ukida limit od 1 Normal Summon-a po potezu i svakog poteza dopunjava ruku do 5 karata za ultra-brze preokrete!',
    rewardGems: 20,
  },
  {
    id: 'quiz_goat_format',
    category: 'RETRO',
    question:
      'Po kojoj legendarnoj Quick-Play Spell karti je GOAT Format (2005) dobio ime?',
    options: [
      'Pot of Greed',
      'Scapegoat (priziva 4 Sheep Tokena)',
      'Graceful Charity',
      'Change of Heart',
    ],
    correctIndex: 1,
    explanation:
      'GOAT Format je dobio ime po karti Scapegoat, koja je u kombinaciji sa Metamorphosis-om i Thousand-Eyes Restrict-om definisala 2005. godinu!',
    rewardGems: 20,
  },
  {
    id: 'quiz_quick_play_set',
    category: 'CHAIN',
    question:
      'Ako postaviš (Set) Quick-Play Spell kartu (npr. Book of Moon) face-down na tablu u svom potezu, kada smeš da je aktiviraš?',
    options: [
      'Odmah u istom potezu',
      'Tek od početka sledećeg (protivnikovog) poteza — baš kao Trap kartu!',
      'Nikada više',
      'Samo u svojoj Main Phase 2',
    ],
    correctIndex: 1,
    explanation:
      'Quick-Play Spell možeš igrati odmah iz ruke u svom potezu, ali ako ga Setuješ face-down, moraš sačekati sledeći potez pre aktivacije!',
    rewardGems: 25,
  },
];
