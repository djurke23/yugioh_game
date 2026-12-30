import type { FormatId } from '../types/formats.js';
import type { CharacterId, SkillId } from './characters.js';

export interface DialogueLine {
  speakerId: CharacterId;
  text: string;
}

export interface CampaignStage {
  id: string;
  chapterId: 'duelist_kingdom' | 'battle_city' | 'gx_academy';
  order: number;
  title: string;
  subtitle: string;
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
  id: 'duelist_kingdom' | 'battle_city' | 'gx_academy';
  title: string;
  era: 'DM' | 'GX';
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
      'Ostrvo Maximilliona Pegasusa — osvoji zvezdane čipove, savladaj rivale i uđi u Dvorac Iluzija.',
    accentColor: '#f59e0b',
    stages: [
      {
        id: 'dk_1_joey',
        chapterId: 'duelist_kingdom',
        order: 1,
        title: 'Prijateljski obračun',
        subtitle: 'Yugi vs Joey Wheeler',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'NORMAL',
        canonPlayerCharacterId: 'yugi',
        canonPlayerSkillId: 'destiny_draw',
        opponentCharacterId: 'joey',
        opponentSkillId: 'field_of_warriors',
        preDuelDialogue: [
          {
            speakerId: 'joey',
            text: 'Hej Yugi! Pre nego što krenemo u lov na zvezdane čipove, hajde da zagrejemo špilove jednim pravim duelom!',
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
        id: 'dk_2_mai',
        chapterId: 'duelist_kingdom',
        order: 2,
        title: 'Olujna kraljica',
        subtitle: 'Joey vs Mai Valentine',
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
            text: 'Nemoj da me potcenjuješ, Mai! Imam par kečeva u rukavu — vreme je za duel!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'mai',
            text: 'Moram priznati... imaš više sreće i hrabrosti nego što sam očekivala.',
          },
          {
            speakerId: 'joey',
            text: 'Nije to samo sreća, to je srce pravog duelistu!',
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
        id: 'dk_3_pegasus',
        chapterId: 'duelist_kingdom',
        order: 3,
        title: 'Finale Dvorca Iluzija',
        subtitle: 'Yugi vs Maximillion Pegasus',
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
          gold: 700,
          gems: 90,
          xp: 240,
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
      'Turnir Seta Kaibe na ulicama Domino City-ja — sudar titana i konačni obračun protiv Marika i Igre Senki.',
    accentColor: '#0ea5e9',
    stages: [
      {
        id: 'bc_1_kaiba',
        chapterId: 'battle_city',
        order: 4,
        title: 'Sudar Titana',
        subtitle: 'Yugi vs Seto Kaiba',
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
          gold: 650,
          gems: 80,
          xp: 220,
        },
      },
      {
        id: 'bc_2_marik_kaiba',
        chapterId: 'battle_city',
        order: 5,
        title: 'Senka nad Dominom',
        subtitle: 'Kaiba vs Marik Ishtar',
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
            text: 'Hehehe... Ovo je bio samo uvod za pravi pakao!',
          },
        ],
        rewards: {
          gold: 750,
          gems: 95,
          xp: 260,
        },
      },
      {
        id: 'bc_3_marik_final',
        chapterId: 'battle_city',
        order: 6,
        title: 'Finale Battle City-ja',
        subtitle: 'Yugi vs Marik Ishtar',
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
      'Nova era počinje! Elemental HERO fuzije i Skyscraper strategija na Duel Akademiji protiv Jadena Yukija.',
    accentColor: '#ef4444',
    stages: [
      {
        id: 'gx_1_jaden',
        chapterId: 'gx_academy',
        order: 7,
        title: 'Get Your Game On!',
        subtitle: 'Yugi vs Jaden Yuki (GX Crossover)',
        formatId: 'SPEED_DUEL',
        aiDifficulty: 'PRO',
        canonPlayerCharacterId: 'yugi',
        canonPlayerSkillId: 'destiny_draw',
        opponentCharacterId: 'jaden',
        opponentSkillId: 'hero_skyscraper',
        preDuelDialogue: [
          {
            speakerId: 'jaden',
            text: 'Hej, ti si Kralj Igara — Yugi Muto! Moji Elemental HERO-i jedva čekaju ovaj duel! Get your game on!',
          },
          {
            speakerId: 'yugi',
            text: 'Osećam snažnu vezu između tebe i tvog špila, Jaden! Pokaži mi moć nove generacije!',
          },
        ],
        postDuelDialogue: [
          {
            speakerId: 'jaden',
            text: 'Vau, to je bio najluđi duel mog života! Jedva čekam revanš!',
          },
          {
            speakerId: 'yugi',
            text: 'Budućnost Duel Monsters-a je u sigurnim rukama, Jaden!',
          },
        ],
        rewards: {
          gold: 900,
          gems: 120,
          xp: 320,
        },
      },
    ],
  },
];

export const ALL_CAMPAIGN_STAGES: CampaignStage[] = CAMPAIGN_CHAPTERS.flatMap(
  (c) => c.stages,
);

export function getCampaignStage(id: string): CampaignStage | undefined {
  return ALL_CAMPAIGN_STAGES.find((s) => s.id === id);
}
