import type { FormatId } from '../types/formats.js';
import type { CharacterId, SkillId } from './characters.js';

export type ArenaLocationId =
  | 'SHIP_DECK'
  | 'FOREST'
  | 'OCEAN_CLIFF'
  | 'LABYRINTH'
  | 'CASTLE'
  | 'CITY_STREET'
  | 'KAIBA_BLIMP'
  | 'ANCIENT_TOMB'
  | 'ACADEMY_DOME'
  | 'CYBER_HIGHWAY';

export interface ArenaLocationMeta {
  id: ArenaLocationId;
  name: string;
  emoji: string;
  subtitle: string;
  accentColor: string;
}

export const ARENA_LOCATIONS: Record<ArenaLocationId, ArenaLocationMeta> = {
  SHIP_DECK: {
    id: 'SHIP_DECK',
    name: 'Paluba Broda (SS Duelist)',
    emoji: '🚢',
    subtitle: 'Otvoreno more na putu ka Duelist Kingdom ostrvu',
    accentColor: '#38bdf8',
  },
  FOREST: {
    id: 'FOREST',
    name: 'Mračna Šuma Ostrva',
    emoji: '🌲',
    subtitle: 'Gusta šuma puna insekata i magle',
    accentColor: '#22c55e',
  },
  OCEAN_CLIFF: {
    id: 'OCEAN_CLIFF',
    name: 'Okeanska Litica',
    emoji: '🌊',
    subtitle: 'Talasi i hridi gospodara okeana',
    accentColor: '#06b6d4',
  },
  LABYRINTH: {
    id: 'LABYRINTH',
    name: 'Podzemni Lavirint',
    emoji: '🧱',
    subtitle: 'Kameni hodnici Paradox braće',
    accentColor: '#818cf8',
  },
  CASTLE: {
    id: 'CASTLE',
    name: 'Pegasusov Dvorac Iluzija',
    emoji: '🏰',
    subtitle: 'Gotička dvorana na vrhu litice sa bakljama',
    accentColor: '#f43f5e',
  },
  CITY_STREET: {
    id: 'CITY_STREET',
    name: 'Ulice Domino Sitija',
    emoji: '🏙️',
    subtitle: 'Noćne neonske ulice i trgovi Battle City-ja',
    accentColor: '#0ea5e9',
  },
  KAIBA_BLIMP: {
    id: 'KAIBA_BLIMP',
    name: 'Battle City Cepelin',
    emoji: '🛩️',
    subtitle: 'Arena na palubi cepelina visoko iznad oblaka',
    accentColor: '#f59e0b',
  },
  ANCIENT_TOMB: {
    id: 'ANCIENT_TOMB',
    name: 'Faraonova Grobnica',
    emoji: '🏜️',
    subtitle: 'Drevni egipatski obelisci i Millennium svetilište',
    accentColor: '#eab308',
  },
  ACADEMY_DOME: {
    id: 'ACADEMY_DOME',
    name: 'Duel Academy Arena',
    emoji: '🏛️',
    subtitle: 'Glavna kupola akademije na vulkanskom ostrvu',
    accentColor: '#ef4444',
  },
  CYBER_HIGHWAY: {
    id: 'CYBER_HIGHWAY',
    name: 'Neo Domino Turbo Autoput',
    emoji: '⚡',
    subtitle: 'Futuristička svetlosna staza kroz metropolu',
    accentColor: '#10b981',
  },
};

export interface DialogueLine {
  speakerId: CharacterId;
  text: string;
}

export interface CampaignStage {
  id: string;
  chapterId:
    | 'duelist_kingdom'
    | 'battle_city'
    | 'gx_academy'
    | 'five_ds_neo_domino'
    | 'zexal_heartland'
    | 'arcv_miami'
    | 'vrains_nexus'
    | 'rush_goha';
  order: number;
  episodeLabel: string;
  title: string;
  subtitle: string;
  locationId?: ArenaLocationId;
  formatId: FormatId;
  aiDifficulty: 'NORMAL' | 'PRO';
  canonPlayerCharacterId: CharacterId;
  canonPlayerSkillId: SkillId;
  opponentCharacterId: CharacterId;
  opponentSkillId: SkillId;
  preDuelDialogue: DialogueLine[];
  postDuelDialogue: DialogueLine[];
  rewards: {
    gold: number;
    gems: number;
    xp: number;
    unlockCharacterId?: CharacterId;
  };
}

export interface CampaignChapter {
  id:
    | 'duelist_kingdom'
    | 'battle_city'
    | 'gx_academy'
    | 'five_ds_neo_domino'
    | 'zexal_heartland'
    | 'arcv_miami'
    | 'vrains_nexus'
    | 'rush_goha';
  title: string;
  era: 'DM' | 'GX' | '5DS' | 'ZEXAL' | 'ARCV' | 'VRAINS' | 'SEVENS' | 'GORUSH';
  description: string;
  accentColor: string;
  stages: CampaignStage[];
}

export const CAMPAIGN_CHAPTERS: CampaignChapter[] = [
  {
    id: 'duelist_kingdom',
    title: 'Poglavlje 1: Duelist Kingdom',
    era: 'DM',
    description:
      'Ostrvo Maximilliona Pegasusa — prati priču prve sezone kroz ključne anime duele sa pravim likovima i njihovim kanonskim špilovima!',
    accentColor: '#f59e0b',
    stages: [
      {
        id: 'dk_1_joey',
        chapterId: 'duelist_kingdom',
        order: 1,
        episodeLabel: 'EP 01 · Paluba Broda',
        title: 'Zagrevanje prijatelja',
        subtitle: 'Yugi Muto vs Joey Wheeler',
        locationId: 'SHIP_DECK',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'NORMAL',
        canonPlayerCharacterId: 'yugi',
        canonPlayerSkillId: 'destiny_draw',
        opponentCharacterId: 'joey',
        opponentSkillId: 'field_of_warriors',
        preDuelDialogue: [
          {
            speakerId: 'joey',
            text: 'Hej Yugi! Pre nego što stignemo na Pegasusovo ostrvo, hajde da testiramo špilove jednim pravim duelom!',
          },
          {
            speakerId: 'yugi',
            text: 'Naravno, Joey! Pokaži mi koliko si napredovao — bez popuštanja!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'joey',
            text: 'Uf, tvoj Dark Magician je uvek nemilosrdan! Sledeći put moj Red-Eyes preuzima pobedu!',
          },
          {
            speakerId: 'yugi',
            text: 'Bio si sjajan, Joey! Zajedno ćemo osvojiti Duelist Kingdom!',
          },
        ],
        rewards: {
          gold: 350,
          gems: 45,
          xp: 120,
          unlockCharacterId: 'joey',
        },
      },
      {
        id: 'dk_1b_weevil_forest',
        chapterId: 'duelist_kingdom',
        order: 2,
        episodeLabel: 'EP 02 · Mračna Šuma',
        title: 'Zaseda u Šumi Insekata',
        subtitle: 'Yugi Muto vs Weevil Underwood',
        locationId: 'FOREST',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'NORMAL',
        canonPlayerCharacterId: 'yugi',
        canonPlayerSkillId: 'destiny_draw',
        opponentCharacterId: 'weevil',
        opponentSkillId: 'parasite_infestation',
        preDuelDialogue: [
          {
            speakerId: 'weevil',
            text: 'Hehehe! Bacio sam tvoju Exodiju u okean, Yugi — a sada će te moja šuma i Insect Queen dokrajčiti!',
          },
          {
            speakerId: 'yugi',
            text: 'Nikada ti neću oprostiti za dedine karte, Weevil! Vreme je za duel usred šume!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'weevil',
            text: 'Nemoguće! Kako si probio moj roj insekata?!',
          },
          {
            speakerId: 'yugi',
            text: 'Pravi duelist veruje u ceo svoj špil, ne u prljave trikove!',
          },
        ],
        rewards: {
          gold: 400,
          gems: 50,
          xp: 140,
        },
      },
      {
        id: 'dk_1c_mako_cliff',
        chapterId: 'duelist_kingdom',
        order: 3,
        episodeLabel: 'EP 03 · Okeanska Litica',
        title: 'Plima Gospodara Okeana',
        subtitle: 'Yugi Muto vs Mako Tsunami',
        locationId: 'OCEAN_CLIFF',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'NORMAL',
        canonPlayerCharacterId: 'yugi',
        canonPlayerSkillId: 'power_of_dark',
        opponentCharacterId: 'mako',
        opponentSkillId: 'mythic_depths',
        preDuelDialogue: [
          {
            speakerId: 'mako',
            text: 'Okean je moj dom, Yugi! Na ovoj litici moj Umi i Legendary Fisherman su nepobedivi!',
          },
          {
            speakerId: 'yugi',
            text: 'Poštujem tvoju čast, Mako — neka pobedi bolji duelist!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'mako',
            text: 'Čast mi je bila boriti se protiv tebe, Yugi! Uzmi moje zvezdice!',
          },
        ],
        rewards: {
          gold: 420,
          gems: 50,
          xp: 150,
        },
      },
      {
        id: 'dk_1d_paradox_labyrinth',
        chapterId: 'duelist_kingdom',
        order: 4,
        episodeLabel: 'EP 04 · Podzemni Lavirint',
        title: 'Zagonetka Gate Guardiana',
        subtitle: 'Yugi Muto vs Paradox Brothers',
        locationId: 'LABYRINTH',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yugi',
        canonPlayerSkillId: 'destiny_draw',
        opponentCharacterId: 'paradox',
        opponentSkillId: 'labyrinth_builder',
        preDuelDialogue: [
          {
            speakerId: 'paradox',
            text: 'Dva vrata stoje pred vama, ali samo jedna vode ka Pegasusovom dvorcu — pobedite Gate Guardiana!',
          },
          {
            speakerId: 'yugi',
            text: 'Probićemo vaš kameni lavirint i stići do dvorca!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'paradox',
            text: 'Neverovatno! Rešili ste zagonetku lavirinta — put ka dvorcu je slobodan!',
          },
        ],
        rewards: {
          gold: 500,
          gems: 65,
          xp: 180,
        },
      },
      {
        id: 'dk_2_mai',
        chapterId: 'duelist_kingdom',
        order: 5,
        episodeLabel: 'EP 05 · Dvorac · Polufinale',
        title: 'Kraljica Harpie Lady',
        subtitle: 'Joey Wheeler vs Mai Valentine',
        locationId: 'CASTLE',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'NORMAL',
        canonPlayerCharacterId: 'joey',
        canonPlayerSkillId: 'last_gamble',
        opponentCharacterId: 'mai',
        opponentSkillId: 'harpies_hunting_ground',
        preDuelDialogue: [
          {
            speakerId: 'mai',
            text: 'Stvarno misliš da tvoje jeftine karte mogu da zaustave moje Harpie taktike, Joey?',
          },
          {
            speakerId: 'joey',
            text: 'Nemoj da me potcenjuješ, Mai! Red-Eyes i moja sreća će te iznenaditi — vreme je za duel!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'mai',
            text: 'Moram priznati... imaš više srca i hrabrosti nego što sam očekivala, Joey.',
          },
          {
            speakerId: 'joey',
            text: 'Nije to samo sreća — to je duh pravog duelistu! Idem u finale!',
          },
        ],
        rewards: {
          gold: 450,
          gems: 55,
          xp: 160,
          unlockCharacterId: 'mai',
        },
      },
      {
        id: 'dk_2b_kaiba_pegasus',
        chapterId: 'duelist_kingdom',
        order: 3,
        episodeLabel: 'EP 06 · Dvorac Iluzija',
        title: 'Bitka za Mokubu',
        subtitle: 'Seto Kaiba vs Maximillion Pegasus',
        locationId: 'CASTLE',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'kaiba',
        canonPlayerSkillId: 'peak_performance',
        opponentCharacterId: 'pegasus',
        opponentSkillId: 'creator',
        preDuelDialogue: [
          {
            speakerId: 'kaiba',
            text: 'Pegasuse! Oslobodi mog brata Mokubu odmah! Moja tri Blue-Eyes White Dragona razneće tvoj smešni dvorac!',
          },
          {
            speakerId: 'pegasus',
            text: 'Oh, Kaiba-boy, toliko besa... Hajde da vidimo kako tvoji zmajevi izlaze na kraj sa mojim Millennium Okom!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'kaiba',
            text: 'Hmph! Pokazao sam ti da nijedan trik ne može zaustaviti sirovu snagu Blue-Eyes-a!',
          },
          {
            speakerId: 'pegasus',
            text: 'Impresivno, Kaiba-boy... ali prava Igra Senki tek čeka Yugija!',
          },
        ],
        rewards: {
          gold: 600,
          gems: 75,
          xp: 200,
        },
      },
      {
        id: 'dk_3_pegasus',
        chapterId: 'duelist_kingdom',
        order: 4,
        episodeLabel: 'EP 07 · Finale Dvorca',
        title: 'Shadow Game: Kralj Igara',
        subtitle: 'Yugi Muto vs Maximillion Pegasus',
        locationId: 'CASTLE',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yugi',
        canonPlayerSkillId: 'power_of_dark',
        opponentCharacterId: 'pegasus',
        opponentSkillId: 'creator',
        preDuelDialogue: [
          {
            speakerId: 'pegasus',
            text: 'Dobrodošao u moj dvorac, Yugi-boy! Moje Millennium Oko vidi svaki tvoj potez unapred.',
          },
          {
            speakerId: 'yugi',
            text: 'Vratiću dedu kući, Pegasuse! Moje karte i moji prijatelji su jači od tvojih iluzija!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'pegasus',
            text: 'Neverovatno... pobedio si samog tvorca Duel Monsters-a! Zaslužuješ titulu Kralja Igara.',
          },
          {
            speakerId: 'yugi',
            text: 'Gotovo je, Pegasuse. Oslobodi duše koje si zarobio!',
          },
        ],
        rewards: {
          gold: 750,
          gems: 95,
          xp: 250,
          unlockCharacterId: 'pegasus',
        },
      },
    ],
  },

  {
    id: 'battle_city',
    title: 'Poglavlje 2: Battle City',
    era: 'DM',
    description:
      'Turnir Seta Kaibe na ulicama Domino City-ja i vrh Battle City tornja — egipatski bogovi, rivalstva i konačni obračun sa Marikom!',
    accentColor: '#0ea5e9',
    stages: [
      {
        id: 'bc_00_espa_street',
        chapterId: 'battle_city',
        order: 8,
        episodeLabel: 'EP 08 · Ulice Domino Sitija',
        title: 'Vidoviti Jinzo na Ulici',
        subtitle: 'Joey Wheeler vs Espa Roba',
        locationId: 'CITY_STREET',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'NORMAL',
        canonPlayerCharacterId: 'joey',
        canonPlayerSkillId: 'field_of_warriors',
        opponentCharacterId: 'espa',
        opponentSkillId: 'cyber_energy_shock',
        preDuelDialogue: [
          {
            speakerId: 'espa',
            text: 'Na ulicama Domino Sitija niko ne može da sakrije svoje karte od mojih psihičkih moći i Jinza!',
          },
          {
            speakerId: 'joey',
            text: 'Ne verujem u trikove! Pokazaću ti kako se bori pravi ulični duelist!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'joey',
            text: 'Ha! Jinzo je moj! Idemo dalje kroz Battle City!',
          },
        ],
        rewards: {
          gold: 520,
          gems: 65,
          xp: 185,
        },
      },
      {
        id: 'bc_0a_arkana_street',
        chapterId: 'battle_city',
        order: 9,
        episodeLabel: 'EP 09 · Arena Rare Huntera',
        title: 'Crveni protiv Ljubičastog Maga',
        subtitle: 'Yugi Muto vs Arkana',
        locationId: 'CITY_STREET',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yugi',
        canonPlayerSkillId: 'power_of_dark',
        opponentCharacterId: 'arkana',
        opponentSkillId: 'trick_up_the_sleeve',
        preDuelDialogue: [
          {
            speakerId: 'arkana',
            text: 'Samo jedan može nositi titulu Gospodara Magije! Moj Crveni Dark Magician će uništiti tvog!',
          },
          {
            speakerId: 'yugi',
            text: 'Dark Magician i Dark Magician Girl se bore kao tim — prihvati duel, Arkana!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'yugi',
            text: 'Poverenje u karte uvek pobeđuje okrutnost!',
          },
        ],
        rewards: {
          gold: 580,
          gems: 70,
          xp: 200,
        },
      },
      {
        id: 'bc_0_mai_marik',
        chapterId: 'battle_city',
        order: 10,
        episodeLabel: 'EP 10 · Paluba Cepelina',
        title: 'Krila protiv Tame',
        subtitle: 'Mai Valentine vs Yami Marik',
        locationId: 'KAIBA_BLIMP',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'mai',
        canonPlayerSkillId: 'harpies_hunting_ground',
        opponentCharacterId: 'marik',
        opponentSkillId: 'shadow_game',
        preDuelDialogue: [
          {
            speakerId: 'mai',
            text: 'Ne bojim se tvojih mračnih trikova, Marik! Moje Harpie ratnice će te srušiti sa ovog cepelina!',
          },
          {
            speakerId: 'marik',
            text: 'Hehehe... Hrabre reči, Mai Valentine. Hajde da vidimo koliko ćeš izdržati u Igri Senki!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'mai',
            text: 'Uspela sam! Moja taktika je probila tvoju tamu, Marik!',
          },
          {
            speakerId: 'marik',
            text: 'Grr... Nemoguće! Moć Ra će uskoro spržiti sve pred sobom!',
          },
        ],
        rewards: {
          gold: 600,
          gems: 75,
          xp: 210,
        },
      },
      {
        id: 'bc_1b_joey_marik',
        chapterId: 'battle_city',
        order: 6,
        episodeLabel: 'EP 11 · Paluba Cepelina',
        title: 'Nesalomivi duh duelistu',
        subtitle: 'Joey Wheeler vs Yami Marik',
        locationId: 'KAIBA_BLIMP',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'joey',
        canonPlayerSkillId: 'field_of_warriors',
        opponentCharacterId: 'marik',
        opponentSkillId: 'shadow_game',
        preDuelDialogue: [
          {
            speakerId: 'joey',
            text: 'Ovaj duel je za Mai i za sve koje si povredio, Marik! Neću pasti makar me spržio tvoj Bog!',
          },
          {
            speakerId: 'marik',
            text: 'Amaterski duelistu! Suočićeš se sa pravim bolom Igre Senki!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'joey',
            text: 'Jesi video to, Yugi?! Izdržao sam do kraja i oborio Marika!',
          },
          {
            speakerId: 'marik',
            text: 'Prokletstvo... kako običan smrtnik može da preživi moj napad?!',
          },
        ],
        rewards: {
          gold: 720,
          gems: 90,
          xp: 250,
        },
      },
      {
        id: 'bc_1_kaiba',
        chapterId: 'battle_city',
        order: 7,
        episodeLabel: 'EP 12 · Vrh KaibaCorp Kule',
        title: 'Sudar Titana: Yugi vs Kaiba',
        subtitle: 'Yugi Muto vs Seto Kaiba',
        locationId: 'KAIBA_BLIMP',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yugi',
        canonPlayerSkillId: 'destiny_draw',
        opponentCharacterId: 'kaiba',
        opponentSkillId: 'peak_performance',
        preDuelDialogue: [
          {
            speakerId: 'kaiba',
            text: 'Dosta je bilo igrica, Yugi! Na vrhu tornja postoji mesto samo za jednog šampiona — mene i moje Blue-Eyes zmajeve!',
          },
          {
            speakerId: 'yugi',
            text: 'Prihvatam izazov, Kaiba! Neka naš najjači duel ikada odluči ko ide u finale!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'kaiba',
            text: 'Tch... Ponovo si našao izlaz u poslednjoj sekundi. Ali ovo nije kraj našeg rivalstva, Yugi!',
          },
          {
            speakerId: 'yugi',
            text: 'Hvala na neverovatnom duelu, Kaiba. Sada moram da zaustavim Marika!',
          },
        ],
        rewards: {
          gold: 750,
          gems: 95,
          xp: 260,
        },
      },
      {
        id: 'bc_2_marik_kaiba',
        chapterId: 'battle_city',
        order: 8,
        episodeLabel: 'EP 08 · Borba ponosa',
        title: 'Kaiba protiv Tame',
        subtitle: 'Seto Kaiba vs Yami Marik',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'kaiba',
        canonPlayerSkillId: 'beatdown',
        opponentCharacterId: 'marik',
        opponentSkillId: 'shadow_game',
        preDuelDialogue: [
          {
            speakerId: 'marik',
            text: 'Tvoja tehnologija je bezvredna pred drevnom tamom, Kaiba! Pripremi se za Igru Senki!',
          },
          {
            speakerId: 'kaiba',
            text: 'Hokus-pokus i magične bajke me ne zanimaju! Moji zmajevi će te zbrisati sa table!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'kaiba',
            text: 'Toliko o tvojoj tami, Marik. Snaga uvek pobeđuje!',
          },
          {
            speakerId: 'marik',
            text: 'Hehehe... Ovo je bio samo uvod za finale!',
          },
        ],
        rewards: {
          gold: 800,
          gems: 100,
          xp: 280,
        },
      },
      {
        id: 'bc_3_marik_final',
        chapterId: 'battle_city',
        order: 9,
        episodeLabel: 'EP 09 · Veliko Finale',
        title: 'Finale Battle City-ja',
        subtitle: 'Yugi Muto vs Yami Marik',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yugi',
        canonPlayerSkillId: 'destiny_draw',
        opponentCharacterId: 'marik',
        opponentSkillId: 'shadow_game',
        preDuelDialogue: [
          {
            speakerId: 'marik',
            text: 'Konačno, Faraone! U ovom finalu Battle City-ja tvoja legenda zauvek nestaje u tami!',
          },
          {
            speakerId: 'yugi',
            text: 'Neću dozvoliti da tama pobedi! Moja veza sa prijateljima i špilom slomiće tvoju Igru Senki!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'marik',
            text: 'Nemoguće... svetlost je razbila tamu! Slobodan sam...',
          },
          {
            speakerId: 'yugi',
            text: 'Battle City je završen! Svet je ponovo bezbedan!',
          },
        ],
        rewards: {
          gold: 1200,
          gems: 150,
          xp: 400,
          unlockCharacterId: 'marik',
        },
      },
    ],
  },

  {
    id: 'gx_academy',
    title: 'Poglavlje 3: Yu-Gi-Oh! GX — Duel Academy',
    era: 'GX',
    description:
      'Nova generacija na ostrvu Duel Akademije! Igraj kao Jaden Yuki sa Elemental HERO fuzijama protiv legendi!',
    accentColor: '#ef4444',
    stages: [
      {
        id: 'gx_1_jaden',
        chapterId: 'gx_academy',
        order: 10,
        episodeLabel: 'GX 01 · Slifer Red Izazov',
        title: 'Get Your Game On!',
        subtitle: 'Jaden Yuki vs Seto Kaiba',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'jaden',
        canonPlayerSkillId: 'hero_skyscraper',
        opponentCharacterId: 'kaiba',
        opponentSkillId: 'peak_performance',
        preDuelDialogue: [
          {
            speakerId: 'jaden',
            text: 'Čoveče, ovo je osnivač Duel Akademije — Seto Kaiba! Pokazaću ti šta Slifer Red i moji Elemental HERO-i umeju! Get your game on!',
          },
          {
            speakerId: 'kaiba',
            text: 'Slifer Red student izaziva mene? Pokaži mi da li zaslužuješ da nosiš moj Duel Disk!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'kaiba',
            text: 'Hmph... Nije loše za Slifer Red-a. Možda u toj akademiji ipak ima potencijala.',
          },
          {
            speakerId: 'jaden',
            text: 'To je bio strašan duel! Jedva čekam sledeći izazov!',
          },
        ],
        rewards: {
          gold: 850,
          gems: 110,
          xp: 300,
        },
      },
      {
        id: 'gx_2_graduation',
        chapterId: 'gx_academy',
        order: 11,
        episodeLabel: 'GX 02 · Graduation Duel',
        title: 'Legenda protiv Nove Generacije',
        subtitle: 'Jaden Yuki vs Yugi Muto',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'jaden',
        canonPlayerSkillId: 'hero_skyscraper',
        opponentCharacterId: 'yugi',
        opponentSkillId: 'destiny_draw',
        preDuelDialogue: [
          {
            speakerId: 'jaden',
            text: 'Kralj Igara — Yugi Muto! Od prvog dana sam sanjao o ovom duelu. Idemo svim snagama — Elemental HERO-i, napred!',
          },
          {
            speakerId: 'yugi',
            text: 'Osećam tvoju strast prema kartama, Jaden! Prihvati ovaj izazov i pokaži mi budućnost Duel Monsters-a!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'yugi',
            text: 'Fantastično, Jaden! Budućnost igre je u pravim rukama!',
          },
          {
            speakerId: 'jaden',
            text: 'Hvala ti, Yugi! Ovo je bio najbolji duel mog života!',
          },
        ],
        rewards: {
          gold: 1300,
          gems: 165,
          xp: 450,
        },
      },
      {
        id: 'gx_3_jaden_zane',
        chapterId: 'gx_academy',
        order: 12,
        episodeLabel: 'GX 03 · Kaiserov Ispit',
        title: 'HERO protiv Cyber Zmaja',
        subtitle: 'Jaden Yuki vs Zane Truesdale',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'jaden',
        canonPlayerSkillId: 'hero_skyscraper',
        opponentCharacterId: 'zane',
        opponentSkillId: 'cyber_style',
        preDuelDialogue: [
          {
            speakerId: 'zane',
            text: 'Pokaži mi da zaslužuješ poštovanje, Jaden. Moj Cyber End Dragon ne prašta greške!',
          },
          {
            speakerId: 'jaden',
            text: 'Dugo sam čekao ovaj revanš, Zane! Moji Elemental HERO-i su spremni za tvoj Cyber stil!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'zane',
            text: 'Impresivno. Prevazišao si granice Slifer Red-a, Jaden.',
          },
          {
            speakerId: 'jaden',
            text: 'To je bio najžešći duel na Akademiji! Hvala ti, Zane!',
          },
        ],
        rewards: {
          gold: 1100,
          gems: 135,
          xp: 380,
        },
      },
    ],
  },

  {
    id: 'five_ds_neo_domino',
    title: 'Poglavlje 4: Yu-Gi-Oh! 5D\'s — New Domino City',
    era: '5DS',
    description:
      'Era Synchro Prizivanja! Udruži Tunere i non-Tunere sa Yuseijem Fudom i prizovi legendarnog Stardust Dragona!',
    accentColor: '#10b981',
    stages: [
      {
        id: '5ds_1_yusei_kaiba',
        chapterId: 'five_ds_neo_domino',
        order: 13,
        episodeLabel: '5D\'s 01 · Sudar Zmajeva',
        title: 'Stardust protiv Blue-Eyes',
        subtitle: 'Yusei Fudo vs Seto Kaiba',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yusei',
        canonPlayerSkillId: 'mark_of_the_dragon',
        opponentCharacterId: 'kaiba',
        opponentSkillId: 'peak_performance',
        preDuelDialogue: [
          {
            speakerId: 'yusei',
            text: 'Kaiba, pokazaću ti moć Synchro prizivanja iz New Domino City-ja — Stardust Dragon izlazi na scenu!',
          },
          {
            speakerId: 'kaiba',
            text: 'Synchro? Novi trikovi ne mogu da pariraju apsolutnoj snazi Blue-Eyes White Dragona!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'kaiba',
            text: 'Zanimljiva mehanika, Yusei... Tvoj Stardust Dragon je dostojan rival.',
          },
          {
            speakerId: 'yusei',
            text: 'Veza između naših karata je ono što pokreće Synchro evoluciju!',
          },
        ],
        rewards: {
          gold: 950,
          gems: 120,
          xp: 340,
        },
      },
      {
        id: '5ds_2_yusei_yugi',
        chapterId: 'five_ds_neo_domino',
        order: 14,
        episodeLabel: '5D\'s 02 · Bonds Beyond Time',
        title: 'Veza kroz Vreme: 5D\'s vs DM',
        subtitle: 'Yusei Fudo vs Yugi Muto',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yusei',
        canonPlayerSkillId: 'mark_of_the_dragon',
        opponentCharacterId: 'yugi',
        opponentSkillId: 'destiny_draw',
        preDuelDialogue: [
          {
            speakerId: 'yusei',
            text: 'Čast mi je da stanem naspram legendarnog Kralja Igara! Spremam Synchro prizivanje!',
          },
          {
            speakerId: 'yugi',
            text: 'Pokaži mi svetlost nove ere, Yusei! Dark Magician i ja dajemo sve od sebe!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'yugi',
            text: 'Neverovatna sinhronizacija, Yusei! Tvoj Stardust Dragon sija poput prave zvezde!',
          },
          {
            speakerId: 'yusei',
            text: 'Hvala ti, Yugi! Nikada neću zaboraviti ovaj duel!',
          },
        ],
        rewards: {
          gold: 1500,
          gems: 200,
          xp: 500,
        },
      },
    ],
  },

  {
    id: 'zexal_heartland',
    title: 'Poglavlje 5: Yu-Gi-Oh! ZEXAL — Heartland City',
    era: 'ZEXAL',
    description:
      'Era Xyz Overlay prizivanja! Preklopi 2 čudovišta istog Levela sa Yumom Tsukumom i prizovi Number 39: Utopia!',
    accentColor: '#f59e0b',
    stages: [
      {
        id: 'zexal_1_yuma_yusei',
        chapterId: 'zexal_heartland',
        order: 15,
        episodeLabel: 'ZEXAL 01 · Xyz vs Synchro',
        title: 'Overlay protiv Synchro-a',
        subtitle: 'Yuma Tsukumo vs Yusei Fudo',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yuma',
        canonPlayerSkillId: 'overlay_network',
        opponentCharacterId: 'yusei',
        opponentSkillId: 'mark_of_the_dragon',
        preDuelDialogue: [
          {
            speakerId: 'yuma',
            text: 'Hej Yusei! Tvoj Synchro je kul, ali čekaj da vidiš moju Overlay Mrežu i Number 39: Utopia!',
          },
          {
            speakerId: 'yusei',
            text: 'Zanimljiva nova tehnika, Yuma! Hajde da vidimo čije karte sijaju jače — Stardust ili Utopia!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'yusei',
            text: 'Sjajan Xyz kombo, Yuma! Neverovatna odbrana sa Utopijom!',
          },
          {
            speakerId: 'yuma',
            text: 'High-five the sky! Hvala na brutalnom duelu, Yusei!',
          },
        ],
        rewards: {
          gold: 1100,
          gems: 140,
          xp: 380,
        },
      },
      {
        id: 'zexal_2_yuma_yugi',
        chapterId: 'zexal_heartland',
        order: 16,
        episodeLabel: 'ZEXAL 02 · Sudar Generacija',
        title: 'Utopia protiv Kralja Igara',
        subtitle: 'Yuma Tsukumo vs Yugi Muto',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yuma',
        canonPlayerSkillId: 'overlay_network',
        opponentCharacterId: 'yugi',
        opponentSkillId: 'destiny_draw',
        preDuelDialogue: [
          {
            speakerId: 'yuma',
            text: 'Ne mogu da verujem — pravi Yugi Muto! Pokazaću ti šta je ZEXAL energija!',
          },
          {
            speakerId: 'yugi',
            text: 'Sviđa mi se tvoja energija, Yuma! Neka najbolji duelist pobedi!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'yugi',
            text: 'Tvoja vera u karte i Number 39: Utopia su zaista izuzetni, Yuma!',
          },
          {
            speakerId: 'yuma',
            text: 'USPEO SAM! Pobedio sam legendarnog Kralja Igara!',
          },
        ],
        rewards: {
          gold: 1600,
          gems: 220,
          xp: 550,
        },
      },
    ],
  },
  {
    id: 'arcv_miami',
    title: 'Poglavlje 6: ARC-V — Maiami Dimenzija',
    era: 'ARCV',
    description:
      'Zakorači u ARC-V dimenziju sa Yuyom Sakakijem, Odd-Eyes Pendulum Dragonom i Entertainment duelima!',
    accentColor: '#f43f5e',
    stages: [
      {
        id: 'arcv_1_yuya_yuma',
        chapterId: 'arcv_miami',
        order: 17,
        episodeLabel: 'ARC-V 01 · Dimenzioni Šou',
        title: 'Pendulum protiv Xyz-a',
        subtitle: 'Yuya Sakaki vs Yuma Tsukumo',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'NORMAL',
        canonPlayerCharacterId: 'yuya',
        canonPlayerSkillId: 'pendulum_showtime',
        opponentCharacterId: 'yuma',
        opponentSkillId: 'overlay_network',
        preDuelDialogue: [
          {
            speakerId: 'yuya',
            text: 'Dame i gospodo! Dobrodošli u Maiami City — pokazaću vam magiju Pendulum prizivanja!',
          },
          {
            speakerId: 'yuma',
            text: 'Opa, ovo će biti ludo! Moj Utopia je spreman — hajde da se zabavimo!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'yuma',
            text: 'Kakav šou, Yuya! Taj Odd-Eyes zmaj je brutalan!',
          },
          {
            speakerId: 'yuya',
            text: 'Hvala Yuma! Publiku smo digli na noge!',
          },
        ],
        rewards: { gold: 1200, gems: 160, xp: 420 },
      },
      {
        id: 'arcv_2_yuya_kaiba',
        chapterId: 'arcv_miami',
        order: 18,
        episodeLabel: 'ARC-V 02 · Sudar Zmajeva',
        title: 'Odd-Eyes vs Blue-Eyes',
        subtitle: 'Yuya Sakaki vs Seto Kaiba',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yuya',
        canonPlayerSkillId: 'swing_of_pendulum',
        opponentCharacterId: 'kaiba',
        opponentSkillId: 'beatdown',
        preDuelDialogue: [
          {
            speakerId: 'kaiba',
            text: 'Cirkus na mojoj areni?! Pokazaću ti kako pravi Blue-Eyes White Dragon uništava tvoje igračke!',
          },
          {
            speakerId: 'yuya',
            text: 'Nema stajanja! Odd-Eyes Pendulum Dragon će dokazati snagu zabave!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'kaiba',
            text: 'Hmph... Neočekivana taktika, mali. Zapamtiću to Pendulum prizivanje.',
          },
          {
            speakerId: 'yuya',
            text: 'Uspeo sam protiv legendarnog Kaibe! Šou ide dalje!',
          },
        ],
        rewards: { gold: 1700, gems: 240, xp: 580 },
      },
    ],
  },
  {
    id: 'vrains_nexus',
    title: 'Poglavlje 7: VRAINS & Rush Nexus',
    era: 'VRAINS',
    description:
      'Link mreža Playmaker-a (Decode Talker & Firewall Dragon) + dimenzioni sudar sa Yugom (SEVENS) i Yudiasom (GO RUSH!!)!',
    accentColor: '#38bdf8',
    stages: [
      {
        id: 'vrains_1_playmaker_yuga',
        chapterId: 'vrains_nexus',
        order: 19,
        episodeLabel: 'VRAINS 01 · Link vs Rush',
        title: 'Into the VRAINS!',
        subtitle: 'Playmaker vs Yuga Ohdo',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'NORMAL',
        canonPlayerCharacterId: 'yusaku',
        canonPlayerSkillId: 'cynet_field',
        opponentCharacterId: 'yuga',
        opponentSkillId: 'sevens_road_rush',
        preDuelDialogue: [
          {
            speakerId: 'yuga',
            text: 'Whoa, pravi VR svet! Hajde da probamo moj Rush stil protiv tvoje Cyberse mreže!',
          },
          {
            speakerId: 'yusaku',
            text: 'Brz si, ali moj Decode Talker kontroliše svaku vezu na ovoj tabli. Into the VRAINS!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'yuga',
            text: 'Link Summon je genijalan! Moram da smislim još brži špil za revanš!',
          },
          {
            speakerId: 'yusaku',
            text: 'Dobra borba, Yuga. Tvoj stil je nepredvidiv.',
          },
        ],
        rewards: { gold: 1400, gems: 180, xp: 460 },
      },
      {
        id: 'vrains_2_playmaker_yudias',
        chapterId: 'vrains_nexus',
        order: 20,
        episodeLabel: 'VRAINS 02 · Galaktički Finale',
        title: 'Cyberse protiv Galaksije',
        subtitle: 'Playmaker vs Yudias Velgear',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yusaku',
        canonPlayerSkillId: 'storm_access',
        opponentCharacterId: 'yudias',
        opponentSkillId: 'galactica_force',
        preDuelDialogue: [
          {
            speakerId: 'yudias',
            text: 'Zemaljski ratniče Playmaker! Pokaži mi snagu Cyberse mreže protiv moje Galaksije!',
          },
          {
            speakerId: 'yusaku',
            text: 'Decode Talker i Firewall Dragon su spremni. Neka počne finalni duel!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'yudias',
            text: 'Veličanstvena pobeda! Tvoja strategija sija jače od zvezda!',
          },
          {
            speakerId: 'yusaku',
            text: 'Misija završena. Sve ere su ujedinjene u Duel Areni.',
          },
        ],
        rewards: { gold: 2000, gems: 300, xp: 700 },
      },
    ],
  },
  {
    id: 'rush_goha',
    title: 'Poglavlje 8: Goha & Mutsuba Rush Arena + Rivali',
    era: 'SEVENS',
    description:
      'Prava RUSH DUEL pravila (neograničeni Summons + vučeš do 5 karata svakog poteza!) + obračun protiv 4 legendarna rivala: Bakura, Jack Atlas, Kite i Revolver!',
    accentColor: '#fbbf24',
    stages: [
      {
        id: 'rush_1_yuga_bakura',
        chapterId: 'rush_goha',
        order: 21,
        episodeLabel: 'RUSH 01 · Okultni Rush',
        title: 'Rush protiv Millennium Prstena',
        subtitle: 'Yuga Ohdo vs Yami Bakura',
        formatId: 'RUSH_DUEL',
        aiDifficulty: 'NORMAL',
        canonPlayerCharacterId: 'yuga',
        canonPlayerSkillId: 'sevens_road_rush',
        opponentCharacterId: 'bakura',
        opponentSkillId: 'destiny_board_curse',
        preDuelDialogue: [
          { speakerId: 'bakura', text: 'Hehehe... Misliš da tvoj brzi Rush stil može da pobedi mog Dark Necrofear-a?' },
          { speakerId: 'yuga', text: 'U Rush Duelu vučemo do 5 karata i prizivamo bez ograničenja — gledaj ovo!' },
        ],
        postDuelDialogue: [
          { speakerId: 'bakura', text: 'Prokletstvo! Prebrz si sa tim beskonačnim prizivanjima!' },
          { speakerId: 'yuga', text: 'To je čar Rush Duela! Idemo dalje!' },
        ],
        rewards: { gold: 1500, gems: 200, xp: 480 },
      },
      {
        id: 'rush_2_yusei_jack',
        chapterId: 'rush_goha',
        order: 22,
        episodeLabel: 'RUSH 02 · Kraljevi Synchro-a',
        title: 'Stardust vs Red Dragon Archfiend',
        subtitle: 'Yusei Fudo vs Jack Atlas',
        formatId: 'RUSH_DUEL',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yusei',
        canonPlayerSkillId: 'mark_of_the_dragon',
        opponentCharacterId: 'jack',
        opponentSkillId: 'resonator_tuning',
        preDuelDialogue: [
          { speakerId: 'jack', text: 'Yusei! Pokazaću ti apsolutnu moć Red Dragon Archfiend-a u turbo Rush formatu!' },
          { speakerId: 'yusei', text: 'Hajde Jack! Neka naši zmajevi odluče ko je brži!' },
        ],
        postDuelDialogue: [
          { speakerId: 'jack', text: 'Tch... Opet si pronašao izlaz, Yusei. Sledeći put nećeš!' },
          { speakerId: 'yusei', text: 'Uvek sjajan duel, Jack!' },
        ],
        rewards: { gold: 1800, gems: 250, xp: 560 },
      },
      {
        id: 'rush_3_yudias_kite',
        chapterId: 'rush_goha',
        order: 23,
        episodeLabel: 'RUSH 03 · Sudar Galaksija',
        title: 'Galaxy-Eyes vs Neo Galaxy-Eyes',
        subtitle: 'Yudias Velgear vs Kite Tenjo',
        formatId: 'RUSH_DUEL',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yudias',
        canonPlayerSkillId: 'galactica_force',
        opponentCharacterId: 'kite',
        opponentSkillId: 'photon_shift',
        preDuelDialogue: [
          { speakerId: 'kite', text: 'I ti koristiš Galaxy-Eyes? Videćemo kako stojiš protiv 4500 ATK Neo Galaxy-Eyes-a!' },
          { speakerId: 'yudias', text: 'Za čast moje galaksije — GO RUSH!!' },
        ],
        postDuelDialogue: [
          { speakerId: 'kite', text: 'Impresivno... Dostojan si moći Galaksije.' },
          { speakerId: 'yudias', text: 'Hvala na veličanstvenoj borbi, Kite!' },
        ],
        rewards: { gold: 2100, gems: 280, xp: 640 },
      },
      {
        id: 'rush_4_playmaker_revolver',
        chapterId: 'rush_goha',
        order: 24,
        episodeLabel: 'RUSH 04 · Finale Rivala',
        title: 'Decode Talker vs Borreload Dragon',
        subtitle: 'Playmaker vs Revolver (Varis)',
        formatId: 'CLASSIC_DM',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yusaku',
        canonPlayerSkillId: 'storm_access',
        opponentCharacterId: 'revolver',
        opponentSkillId: 'rokket_launch',
        preDuelDialogue: [
          { speakerId: 'revolver', text: 'Playmaker! Moj Link-4 Borreload Dragon staviće tačku na tvoju mrežu!' },
          { speakerId: 'yusaku', text: 'Neću dozvoliti da Hanoi pobedi. Into the VRAINS!' },
        ],
        postDuelDialogue: [
          { speakerId: 'revolver', text: 'Izvanredno, Playmaker... Zaista si najjači duelist ove arene.' },
          { speakerId: 'yusaku', text: 'Svi svetovi i rivali su pobeđeni. Duel Arena je naša!' },
        ],
        rewards: { gold: 2500, gems: 400, xp: 850 },
      },
    ],
  },
];

export const ALL_CAMPAIGN_STAGES: CampaignStage[] = CAMPAIGN_CHAPTERS.flatMap(
  (c) => c.stages,
);

export function getCampaignStage(stageId: string): CampaignStage | undefined {
  return ALL_CAMPAIGN_STAGES.find((s) => s.id === stageId);
}
