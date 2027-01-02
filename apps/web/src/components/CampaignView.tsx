import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CAMPAIGN_CHAPTERS,
  CHARACTER_LIST,
  getCharacter,
  getDuelPuzzle,
  validateDeck,
  type CampaignStage,
  type CharacterId,
  type SkillId,
} from '@yugioh/shared';
import {
  BookOpen,
  CheckCircle2,
  Crown,
  GraduationCap,
  Lock,
  MapPin,
  Play,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { useDeckStore } from '../stores/deckStore';
import { useDuelStore } from '../stores/duelStore';
import {
  getCharacterLevel,
  useProgressionStore,
} from '../stores/progressionStore';
import { triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import { DialogueModal } from './DialogueModal';
import { DuelGemIcon, DuelGoldIcon } from './YgoIcons';

type CampaignMode = 'ANIME_STORY' | 'CONQUEST';
type FormatChoice = 'EPISODE_DEFAULT' | 'CLASSIC_DM' | 'SPEED_DUEL' | 'RUSH_DUEL';

interface WorldVisualMeta {
  shortName: string;
  eraTag: string;
  backdropImage: string;
  tutorialPuzzleId: string;
  tutorialTitle: string;
  tutorialSubtitle: string;
  learnBullets: string[];
}

const WORLD_META: Record<string, WorldVisualMeta> = {
  duelist_kingdom: {
    shortName: 'Duelist Kingdom',
    eraTag: 'DM · Era 1',
    backdropImage: '/assets/worlds/duelist_kingdom.jpg',
    tutorialPuzzleId: 'puzzle_dm_tribute',
    tutorialTitle: 'Tutorijal Sveta: Osnove & Tribute Summon',
    tutorialSubtitle: 'Nauči faze poteza, Raigeki čišćenje i Tribute Summon (★5–6 = 1 žrtva)!',
    learnBullets: [
      'Čudovišta ★1–4 prizivaš odmah bez žrtve (1 Normal Summon po potezu).',
      'Čudovišta ★5–6 (npr. Summoned Skull) zahtevaju 1 žrtvu; ★7+ (Dark Magician, Blue-Eyes) 2 žrtve.',
      'U Battle Fazi dodirni spremno čudovište u ATK da odmah napadneš protivnika!',
    ],
  },
  battle_city: {
    shortName: 'Battle City',
    eraTag: 'DM · Bogovi',
    backdropImage: '/assets/worlds/battle_city.jpg',
    tutorialPuzzleId: 'puzzle_goat_control',
    tutorialTitle: 'Tutorijal Sveta: Magije, Zamke & Chain',
    tutorialSubtitle: 'Očisti protivničku zamku sa MST, preuzmi Blue-Eyes i upoznaj Egipatske Bogove!',
    learnBullets: [
      'Uvek očisti sumnjivu setovanu zamku (Mirror Force!) pomoću Mystical Space Typhoon pre napada.',
      'Chain radi po LIFO pravilu — poslednja aktivirana karta u lancu rešava se PRVA!',
      'Egipatski Bogovi (Slifer, Obelisk, Ra) zahtevaju 3 žrtve i donose razorne efekte.',
    ],
  },
  gx_academy: {
    shortName: 'Duel Academy',
    eraTag: 'GX · Fusion',
    backdropImage: '/assets/worlds/gx_academy.jpg',
    tutorialPuzzleId: 'puzzle_gx_fusion',
    tutorialTitle: 'Tutorijal Sveta: Fusion Summon',
    tutorialSubtitle: 'Spoji Elemental HERO materijale sa Polymerization za Flame Wingman kombo!',
    learnBullets: [
      'Aktiviraj Polymerization (ili Power Bond) kad imaš tražene materijale u ruci ili na tabli.',
      'Fusion čudovišta se čuvaju u Extra Deck-u i ne zauzimaju mesto u Main Deck-u.',
      'Flame Wingman nanosi dodatnu Burn štetu jednaku ATK uništenog čudovišta!',
    ],
  },
  five_ds_neo_domino: {
    shortName: 'Neo Domino',
    eraTag: "5D's · Synchro",
    backdropImage: '/assets/worlds/five_ds_neo_domino.jpg',
    tutorialPuzzleId: 'puzzle_edison_synchro',
    tutorialTitle: 'Tutorijal Sveta: Synchro Summon',
    tutorialSubtitle: 'Saberi nivo Tuner (★3) + non-Tuner (★2) čudovišta za ★5 Synchro Summon!',
    learnBullets: [
      'Potreban ti je bar 1 Tuner (npr. Junk Synchron ★3) + non-Tuner čudovište na tabli.',
      'Zbir njihovih nivoa mora tačno odgovarati nivou Synchro čudovišta u Extra Deck-u (3 + 2 = 5).',
      'Čim uslovi postoje, na srednjoj traci table zasvetli dugme "Synchro" za 1-tap prizivanje!',
    ],
  },
  zexal_heartland: {
    shortName: 'Heartland City',
    eraTag: 'ZEXAL · Xyz',
    backdropImage: '/assets/worlds/zexal_heartland.jpg',
    tutorialPuzzleId: 'puzzle_zexal_xyz',
    tutorialTitle: 'Tutorijal Sveta: Xyz Overlay Summon',
    tutorialSubtitle: 'Preklopi 2 čudovišta istog Nivoa (2× ★4) u Rank 4 Xyz sa Overlay jedinicama!',
    learnBullets: [
      'Postavi 2 čudovišta istog Nivoa (npr. dva ★4 čudovišta) na svoju tablu.',
      'Klikni crno-zlatno dugme "XYZ" — materijali postaju Overlay Units (OU:2) ispod Xyz čudovišta.',
      'Odvajanjem Overlay jedinica aktiviraš specijalne efekte (Utopia poništava napad, Gagaga Cowboy radi 800 Burn!).',
    ],
  },
  arcv_miami: {
    shortName: 'Maiami City',
    eraTag: 'ARC-V · Pendulum',
    backdropImage: '/assets/worlds/arcv_miami.jpg',
    tutorialPuzzleId: 'puzzle_arcv_pendulum',
    tutorialTitle: 'Tutorijal Sveta: Pendulum Summon',
    tutorialSubtitle: 'Aktiviraj Pendulum Call da prizoveš Odd-Eyes Pendulum Dragon (2500 ATK) bez žrtvovanja!',
    learnBullets: [
      'Pendulum čudovišta (Odd-Eyes, Skullcrobat Joker, Stargazer & Timegazer) imaju specijalnu Pendulum energiju.',
      'Pendulum Call direktno specijalno priziva najjače Pendulum čudovište iz ruke ili špila!',
      'Yuyina veština Pendulum Showtime daje +300 ATK i dodaje Pendulum Call u ruku.',
    ],
  },
  vrains_nexus: {
    shortName: 'LINK VRAINS',
    eraTag: 'VRAINS · Link',
    backdropImage: '/assets/worlds/vrains_nexus.jpg',
    tutorialPuzzleId: 'puzzle_vrains_link',
    tutorialTitle: 'Tutorijal Sveta: Link Summon Mreža',
    tutorialSubtitle: 'Poveži 3 čudovišta u LINK-3 Decode Talker (+500 ATK za svako povezano čudovište)!',
    learnBullets: [
      'Link čudovišta (plavi okvir u Extra Deck-u) nemaju DEF i uvek su u ATK poziciji.',
      'Kada imaš dovoljno čudovišta na tabli (npr. 3 za LINK-3), na sredini table zasvetli plavo dugme "LINK"!',
      'Decode Talker dobija +500 ATK za svako drugo čudovište na tvojoj tabli (2300 → 2800+ ATK)!',
    ],
  },
  rush_goha: {
    shortName: 'Goha Rush Arena',
    eraTag: 'RUSH ∞ · Rivali',
    backdropImage: '/assets/worlds/rush_goha.jpg',
    tutorialPuzzleId: 'puzzle_rush_blitz',
    tutorialTitle: 'Tutorijal Sveta: RUSH DUEL (∞ Summons & Draw-to-5!)',
    tutorialSubtitle: 'Prizovi SVA 3 čudovišta u istom potezu bez limita i savladaj 4 legendarna rivala!',
    learnBullets: [
      'U RUSH DUEL formatu NEMA limita od 1 Normal Summon-a po potezu — možeš prizvati i žrtvovati koliko god puta želiš!',
      'Svakog poteza u Draw Fazi vučeš karte dok ponovo nemaš punih 5 karata u ruci!',
      'Ovde te čekaju 4 legendarna rivala: Yami Bakura, Jack Atlas, Kite Tenjo i Revolver!',
    ],
  },
};

interface CampaignViewProps {
  initialMode?: CampaignMode;
}

export function CampaignView({ initialMode = 'ANIME_STORY' }: CampaignViewProps) {
  const startDuel = useDuelStore((s) => s.startDuel);
  const startPuzzle = useDuelStore((s) => s.startPuzzle);
  const customDecks = useDeckStore((s) => s.decks);
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const characterXp = useProgressionStore((s) => s.characterXp);
  const clearedStory = useProgressionStore((s) => s.clearedStoryStages);
  const clearedConquest = useProgressionStore((s) => s.clearedConquestStages);
  const clearedPuzzles = useProgressionStore((s) => s.clearedPuzzles);

  const [mode, setMode] = useState<CampaignMode>(initialMode);
  const [formatChoice, setFormatChoice] =
    useState<FormatChoice>('EPISODE_DEFAULT');
  const [activeWorldId, setActiveWorldId] = useState<string>(
    CAMPAIGN_CHAPTERS[0]?.id ?? 'duelist_kingdom',
  );
  /** 'TUTORIAL' or a CampaignStage.id */
  const [selectedNodeId, setSelectedNodeId] = useState<string>('TUTORIAL');

  const [conquestCharId, setConquestCharId] = useState<CharacterId>('yugi');
  const [conquestSkillId, setConquestSkillId] = useState<SkillId>('destiny_draw');
  const [conquestDeckId, setConquestDeckId] = useState<string>('');
  const [pendingDialogueStage, setPendingDialogueStage] =
    useState<CampaignStage | null>(null);

  const activeChapter =
    CAMPAIGN_CHAPTERS.find((c) => c.id === activeWorldId) ?? CAMPAIGN_CHAPTERS[0];
  const worldMeta = WORLD_META[activeChapter.id] ?? WORLD_META.duelist_kingdom;
  const tutorialPuzzle = getDuelPuzzle(worldMeta.tutorialPuzzleId);
  const tutorialCleared = clearedPuzzles.includes(worldMeta.tutorialPuzzleId);

  // Auto-select first uncleared stage (or tutorial if not yet cleared) when changing worlds
  useEffect(() => {
    const meta = WORLD_META[activeChapter.id] ?? WORLD_META.duelist_kingdom;
    const tutDone = clearedPuzzles.includes(meta.tutorialPuzzleId);
    if (!tutDone) {
      setSelectedNodeId('TUTORIAL');
      return;
    }
    const clearedSet = mode === 'ANIME_STORY' ? clearedStory : clearedConquest;
    const nextStage =
      activeChapter.stages.find((s) => !clearedSet.includes(s.id)) ??
      activeChapter.stages[0];
    setSelectedNodeId(nextStage?.id ?? 'TUTORIAL');
  }, [activeChapter.id, mode]);

  const selectedChar = getCharacter(conquestCharId);
  const selectedLevel = getCharacterLevel(characterXp[conquestCharId] ?? 0).level;

  const resolveFormat = (stage: CampaignStage) =>
    formatChoice === 'EPISODE_DEFAULT' ? stage.formatId : formatChoice;

  const launchStage = (stage: CampaignStage) => {
    const opp = getCharacter(stage.opponentCharacterId);
    const activeFormat = resolveFormat(stage);

    if (mode === 'ANIME_STORY') {
      const canonPlayer = getCharacter(stage.canonPlayerCharacterId);
      startDuel({
        formatId: activeFormat,
        mode: 'VS_AI',
        aiDifficulty: stage.aiDifficulty,
        p1CharacterId: canonPlayer.id,
        p1SkillId: stage.canonPlayerSkillId,
        p2CharacterId: opp.id,
        p2SkillId: stage.opponentSkillId,
        campaignContext: {
          stageId: stage.id,
          mode: 'ANIME_STORY',
          playerCharacterId: canonPlayer.id,
        },
      });
    } else {
      const chosenDeck =
        customDecks.find(
          (d) =>
            d.id === conquestDeckId &&
            d.formatId === activeFormat &&
            validateDeck(d.mainDeck, d.extraDeck, d.formatId).valid,
        ) ?? null;

      startDuel({
        formatId: activeFormat,
        mode: 'VS_AI',
        aiDifficulty: stage.aiDifficulty,
        p1CharacterId: conquestCharId,
        p1SkillId: conquestSkillId,
        p2CharacterId: opp.id,
        p2SkillId: stage.opponentSkillId,
        customDeck: chosenDeck,
        campaignContext: {
          stageId: stage.id,
          mode: 'CONQUEST',
          playerCharacterId: conquestCharId,
        },
      });
    }
  };

  const handleStageClick = (stage: CampaignStage) => {
    playSfx('ace_summon');
    triggerHaptic('medium');
    if (mode === 'ANIME_STORY' && stage.preDuelDialogue.length > 0) {
      setPendingDialogueStage(stage);
    } else {
      launchStage(stage);
    }
  };

  // Build ordered Map Nodes: [TUTORIAL (Nivo 0), ...chapter.stages (Nivo 1..N)]
  const mapNodes: {
    id: string;
    kind: 'TUTORIAL' | 'STAGE';
    label: string;
    isBoss: boolean;
    cleared: boolean;
    stage?: CampaignStage;
  }[] = [
    {
      id: 'TUTORIAL',
      kind: 'TUTORIAL',
      label: 'TUTORIJAL',
      isBoss: false,
      cleared: tutorialCleared,
    },
    ...activeChapter.stages.map((st, idx) => ({
      id: st.id,
      kind: 'STAGE' as const,
      label:
        idx === activeChapter.stages.length - 1
          ? 'BOSS'
          : `NIVO ${idx + 1}`,
      isBoss: idx === activeChapter.stages.length - 1,
      cleared:
        mode === 'ANIME_STORY'
          ? clearedStory.includes(st.id)
          : clearedConquest.includes(st.id),
      stage: st,
    })),
  ];

  // Compute clean winding S-curve node coordinates (percentage X, Y) for the visual map!
  const nodeCoords = mapNodes.map((_, i) => {
    const count = mapNodes.length;
    const xPct = count === 1 ? 50 : 12 + (i / (count - 1)) * 76;
    const yWave = i % 2 === 0 ? 64 : 34;
    return { x: xPct, y: yWave };
  });

  const selectedStage =
    selectedNodeId !== 'TUTORIAL'
      ? activeChapter.stages.find((s) => s.id === selectedNodeId) ?? null
      : null;

  return (
    <div className="space-y-2.5 pb-2">
      {/* Compact Header & Mode Switcher (Zero-Scroll iPhone Layout) */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-display font-bold uppercase tracking-wider text-white flex items-center gap-1.5 leading-none">
            <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="truncate">Duel World · {CAMPAIGN_CHAPTERS.length} Svetova</span>
          </h2>
        </div>

        <div className="inline-flex md-panel p-0.5 gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setMode('ANIME_STORY');
            }}
            className={`px-2.5 py-1 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1 transition cursor-pointer ${
              mode === 'ANIME_STORY'
                ? 'ygo-btn-gold text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-3 h-3" />
            Story
          </button>
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setMode('CONQUEST');
            }}
            className={`px-2.5 py-1 text-[11px] font-display font-bold uppercase tracking-wider flex items-center gap-1 transition cursor-pointer ${
              mode === 'CONQUEST'
                ? 'ygo-btn-cyan text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Swords className="w-3 h-3" />
            Conquest
          </button>
        </div>
      </div>

      {/* Compact World Selector Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {CAMPAIGN_CHAPTERS.map((ch, idx) => {
          const meta = WORLD_META[ch.id] ?? WORLD_META.duelist_kingdom;
          const active = ch.id === activeChapter.id;
          const clearedList = mode === 'ANIME_STORY' ? clearedStory : clearedConquest;
          const clearedCount = ch.stages.filter((s) => clearedList.includes(s.id)).length;
          return (
            <motion.button
              key={ch.id}
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                playSfx('click');
                triggerHaptic('light');
                setActiveWorldId(ch.id);
              }}
              className={`relative w-36 h-11 shrink-0 transition cursor-pointer overflow-hidden border text-left ${
                active
                  ? 'border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.45)]'
                  : 'border-white/15 opacity-75 hover:opacity-100'
              }`}
              style={{
                clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
              }}
            >
              <img
                src={meta.backdropImage}
                alt={meta.shortName}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/70 to-transparent" />
              <div className="relative z-10 h-full px-2 py-1 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-1 text-[8px] font-hud font-bold uppercase text-amber-300 leading-none">
                  <span>W{idx + 1} · {meta.eraTag.split(' ')[0]}</span>
                  <span className="text-emerald-300">{clearedCount}/{ch.stages.length}</span>
                </div>
                <div className="text-[11px] font-display font-bold uppercase tracking-wide text-white leading-none truncate">
                  {meta.shortName}
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* ========================================================
          COMPACT INTERACTIVE WINDING WORLD MAP (FITS ABOVE FOLD!)
         ======================================================== */}
      <div className="relative md-panel-gold overflow-hidden shadow-2xl">
        {/* Compact Hero Banner Top Strip */}
        <div className="relative h-14 sm:h-16 w-full overflow-hidden border-b border-amber-400/35">
          <img
            src={worldMeta.backdropImage}
            alt={activeChapter.title}
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/94 via-slate-950/68 to-slate-950/45" />
          <div className="relative z-10 h-full px-3 py-1.5 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[8.5px] font-hud font-bold uppercase tracking-[0.18em] text-amber-300 leading-none">
                {worldMeta.eraTag}
              </div>
              <div
                className="text-sm sm:text-base font-display font-bold uppercase tracking-wider leading-tight truncate drop-shadow"
                style={{ color: activeChapter.accentColor }}
              >
                {activeChapter.title}
              </div>
            </div>
            <div className="inline-flex md-panel p-0.5 shrink-0">
              {(
                [
                  ['EPISODE_DEFAULT', 'Auto'],
                  ['CLASSIC_DM', '8000'],
                  ['SPEED_DUEL', '4000'],
                  ['RUSH_DUEL', 'RUSH'],
                ] as [FormatChoice, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setFormatChoice(id);
                  }}
                  className={`px-1.5 py-0.5 text-[9px] font-hud font-bold cursor-pointer ${
                    formatChoice === id
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Visual Interactive Winding Level Trail (Compact Height) */}
        <div className="relative z-10 h-32 sm:h-40 w-full select-none">
          {/* Glowing SVG Connecting Path */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {nodeCoords.map((pt, i) => {
              if (i === nodeCoords.length - 1) return null;
              const next = nodeCoords[i + 1];
              const lit = mapNodes[i].cleared;
              const midX = (pt.x + next.x) / 2;
              return (
                <path
                  key={i}
                  d={`M ${pt.x} ${pt.y} C ${midX} ${pt.y}, ${midX} ${next.y}, ${next.x} ${next.y}`}
                  fill="none"
                  stroke={lit ? '#fbbf24' : 'rgba(148, 163, 184, 0.35)'}
                  strokeWidth={lit ? '1.8' : '1.3'}
                  strokeDasharray={lit ? undefined : '2.2 2'}
                />
              );
            })}
          </svg>

          {/* Clickable Map Level Nodes */}
          {mapNodes.map((node, i) => {
            const pt = nodeCoords[i];
            const isSelected = selectedNodeId === node.id;
            const oppChar = node.stage
              ? getCharacter(node.stage.opponentCharacterId)
              : null;

            return (
              <motion.button
                key={node.id}
                type="button"
                whileTap={{ scale: 0.9 }}
                onClick={() => {
                  if (isSelected) {
                    if (node.kind === 'TUTORIAL' && tutorialPuzzle) {
                      playSfx('ace_summon');
                      triggerHaptic('heavy');
                      startPuzzle(tutorialPuzzle.id);
                    } else if (node.stage) {
                      handleStageClick(node.stage);
                    }
                    return;
                  }
                  playSfx('click');
                  triggerHaptic('light');
                  setSelectedNodeId(node.id);
                }}
                style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 cursor-pointer group"
              >
                <div
                  className={`relative rounded-full p-[2.5px] transition ${
                    isSelected
                      ? 'scale-115 bg-gradient-to-b from-amber-200 via-amber-400 to-orange-500 shadow-[0_0_24px_rgba(251,191,36,0.9)]'
                      : node.cleared
                        ? 'bg-emerald-400 shadow-[0_0_14px_rgba(52,211,153,0.5)]'
                        : node.kind === 'TUTORIAL'
                          ? 'bg-gradient-to-b from-sky-300 to-violet-500 shadow-[0_0_16px_rgba(139,92,246,0.6)]'
                          : 'bg-white/25'
                  }`}
                >
                  {node.kind === 'TUTORIAL' ? (
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-indigo-900 via-violet-950 to-slate-950 flex items-center justify-center">
                      <GraduationCap className="w-5 h-5 text-sky-300" />
                    </div>
                  ) : (
                    <img
                      src={oppChar?.portraitUrl}
                      alt={oppChar?.name}
                      className="w-10 h-10 sm:w-12 sm:h-12 rounded-full object-cover object-top bg-slate-950"
                    />
                  )}

                  {node.isBoss && (
                    <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-amber-400 p-0.5 shadow-md">
                      <Crown className="w-3.5 h-3.5 text-slate-950" />
                    </span>
                  )}

                  {node.cleared && (
                    <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-slate-950 p-0.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </span>
                  )}
                </div>

                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-black tracking-wide shadow ${
                    isSelected
                      ? 'bg-amber-400 text-slate-950'
                      : node.kind === 'TUTORIAL'
                        ? 'bg-violet-950/90 border border-violet-400/50 text-violet-200'
                        : 'bg-slate-950/90 border border-white/15 text-slate-200'
                  }`}
                >
                  {node.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Conquest Loadout Selector (when Conquest mode active) */}
      {mode === 'CONQUEST' && (
        <div className="rounded-2xl border border-indigo-400/35 bg-indigo-950/30 p-3.5 space-y-2.5">
          <div className="text-[11px] uppercase tracking-widest text-indigo-300 font-bold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Conquest Loadout — Tvoj lik, Skill &amp; špil
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {CHARACTER_LIST.map((ch) => {
              const unlocked = unlockedCharacters.includes(ch.id);
              const active = conquestCharId === ch.id;
              const lv = getCharacterLevel(characterXp[ch.id] ?? 0).level;
              return (
                <button
                  key={ch.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    playSfx('click');
                    setConquestCharId(ch.id);
                    setConquestSkillId(ch.skills[0].id);
                  }}
                  className={`rounded-xl border px-2.5 py-1.5 flex items-center gap-2 shrink-0 transition ${
                    !unlocked
                      ? 'border-white/5 bg-slate-950/50 opacity-45 cursor-not-allowed'
                      : active
                        ? 'border-amber-400 bg-amber-400/15 cursor-pointer'
                        : 'border-white/10 bg-slate-900/80 cursor-pointer'
                  }`}
                >
                  <img
                    src={ch.portraitUrl}
                    alt={ch.name}
                    className="w-7 h-7 rounded-full object-cover object-top border border-white/20"
                  />
                  <div className="text-left">
                    <div className="text-[11px] font-bold text-white flex items-center gap-1">
                      {ch.name.split(' ')[0]}
                      {!unlocked && <Lock className="w-3 h-3 text-slate-400" />}
                    </div>
                    <div className="text-[9px] text-amber-300 font-mono">
                      Lv.{lv}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={conquestSkillId}
              onChange={(e) => setConquestSkillId(e.target.value as SkillId)}
              className="rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs font-bold text-amber-200"
            >
              {selectedChar.skills.map((sk) => {
                const locked = selectedLevel < sk.unlockLevel;
                return (
                  <option key={sk.id} value={sk.id} disabled={locked}>
                    {sk.name} {locked ? `(Lv.${sk.unlockLevel})` : ''}
                  </option>
                );
              })}
            </select>
            <select
              value={conquestDeckId}
              onChange={(e) => setConquestDeckId(e.target.value)}
              className="rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs font-bold text-slate-200"
            >
              <option value="">Starter špil ({selectedChar.name})</option>
              {customDecks.map((d) => (
                <option key={d.id} value={d.id}>
                  ★ {d.name} ({d.formatId === 'CLASSIC_DM' ? 'Classic' : 'Speed'})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* ========================================================
          SELECTED NODE LAUNCH CARD (ZERO-SCROLL ABOVE-THE-FOLD!)
         ======================================================== */}
      {selectedNodeId === 'TUTORIAL' ? (
        <motion.div
          key={`tut_${activeChapter.id}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border-2 border-violet-400/50 bg-gradient-to-br from-indigo-950/90 via-slate-900/95 to-slate-950 p-3 sm:p-4 space-y-2.5 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 rounded-full bg-violet-500/20 border border-violet-400/50 px-2 py-0.5 text-[9.5px] font-black text-violet-200">
                <GraduationCap className="w-3 h-3" />
                NIVO 0 · TUTORIJAL ({worldMeta.shortName})
              </div>
              <h3 className="text-sm sm:text-base font-black text-white mt-1 leading-tight">
                {worldMeta.tutorialTitle}
              </h3>
              <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2">
                {worldMeta.tutorialSubtitle}
              </p>
            </div>
            {tutorialCleared && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/50 px-2 py-0.5 text-[9.5px] font-black text-emerald-300 shrink-0">
                <CheckCircle2 className="w-3 h-3" /> Naučeno
              </span>
            )}
          </div>

          {tutorialPuzzle && (
            <div className="sticky bottom-0 z-20 flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1.5 text-[11px] font-mono font-black shrink-0">
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/15 px-2 py-1 text-amber-300">
                  <DuelGoldIcon className="w-3.5 h-3.5" />+{tutorialPuzzle.rewards.gold}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-sky-400/15 px-2 py-1 text-sky-300">
                  <DuelGemIcon className="w-3.5 h-3.5" />+{tutorialPuzzle.rewards.gems}
                </span>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  playSfx('ace_summon');
                  triggerHaptic('heavy');
                  startPuzzle(tutorialPuzzle.id);
                }}
                className="flex-1 ygo-btn-gold px-4 py-2.5 text-xs sm:text-sm font-black text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <GraduationCap className="w-4 h-4" />
                POKRENI TUTORIJAL!
              </motion.button>
            </div>
          )}

          <div className="rounded-xl border border-white/10 bg-slate-950/75 p-2.5 space-y-1 text-[11px] text-slate-300">
            {worldMeta.learnBullets.slice(0, 2).map((b, idx) => (
              <div key={idx} className="flex items-start gap-1.5 leading-snug">
                <span className="text-amber-400 font-black">★</span>
                <span>{b}</span>
              </div>
            ))}
          </div>
        </motion.div>
      ) : selectedStage ? (
        (() => {
          const opp = getCharacter(selectedStage.opponentCharacterId);
          const canonPlayer = getCharacter(selectedStage.canonPlayerCharacterId);
          const playerChar = mode === 'ANIME_STORY' ? canonPlayer : selectedChar;
          const isCleared =
            mode === 'ANIME_STORY'
              ? clearedStory.includes(selectedStage.id)
              : clearedConquest.includes(selectedStage.id);

          return (
            <motion.div
              key={selectedStage.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border-2 border-amber-400/50 bg-gradient-to-br from-slate-900/95 via-slate-950 to-indigo-950/80 p-3 sm:p-4 space-y-2.5 shadow-2xl"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="rounded-md bg-amber-400/20 border border-amber-400/40 px-1.5 py-0.5 text-[9.5px] font-black text-amber-300 shrink-0">
                    {selectedStage.episodeLabel}
                  </span>
                  <h3 className="font-black text-xs sm:text-sm text-white truncate">
                    {selectedStage.title}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="rounded-md bg-slate-900 border border-white/10 px-1.5 py-0.5 text-[9px] font-bold text-slate-300">
                    {resolveFormat(selectedStage) === 'CLASSIC_DM'
                      ? '8000 LP'
                      : resolveFormat(selectedStage) === 'RUSH_DUEL'
                        ? 'RUSH ∞'
                        : '4000 LP'}
                  </span>
                  {isCleared && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  )}
                </div>
              </div>

              {/* Compact Face-to-Face Anime Matchup Visual */}
              <div
                className="rounded-xl border border-white/10 p-2 flex items-center justify-between gap-2"
                style={{
                  background: `linear-gradient(90deg, ${playerChar.accentColor}30 0%, rgba(15,23,42,0.88) 50%, ${opp.accentColor}30 100%)`,
                }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={playerChar.portraitUrl}
                    alt={playerChar.name}
                    className="w-10 h-10 rounded-xl object-cover object-top border-2 shrink-0 shadow"
                    style={{ borderColor: playerChar.accentColor }}
                  />
                  <div className="min-w-0">
                    <div className="text-[8.5px] uppercase font-black text-emerald-300 leading-none">
                      Ti igraš
                    </div>
                    <div className="text-xs font-black text-white truncate">
                      {playerChar.name}
                    </div>
                  </div>
                </div>

                <span className="text-xs font-black italic text-amber-400 px-1 shrink-0">
                  VS
                </span>

                <div className="flex items-center gap-2 min-w-0 flex-row-reverse text-right">
                  <img
                    src={opp.portraitUrl}
                    alt={opp.name}
                    className="w-10 h-10 rounded-xl object-cover object-top border-2 shrink-0 shadow"
                    style={{ borderColor: opp.accentColor }}
                  />
                  <div className="min-w-0">
                    <div className="text-[8.5px] uppercase font-black text-rose-300 leading-none">
                      Rival
                    </div>
                    <div className="text-xs font-black text-white truncate">
                      {opp.name}
                    </div>
                  </div>
                </div>
              </div>

              {/* Rewards + Full-Width Instant Launch Button (ZERO SCROLL!) */}
              <div className="sticky bottom-0 z-20 flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div className="flex flex-wrap gap-1 text-[10px] font-bold">
                  <span className="inline-flex items-center gap-0.5 rounded-lg bg-amber-400/15 px-2 py-1 text-amber-300">
                    <DuelGoldIcon className="w-3.5 h-3.5" />+{selectedStage.rewards.gold}
                  </span>
                  <span className="inline-flex items-center gap-0.5 rounded-lg bg-sky-400/15 px-2 py-1 text-sky-300">
                    <DuelGemIcon className="w-3.5 h-3.5" />+{selectedStage.rewards.gems}
                  </span>
                  <span className="rounded-lg bg-violet-400/15 px-2 py-1 text-violet-200">
                    +{selectedStage.rewards.xp} XP
                  </span>
                  {selectedStage.rewards.unlockCharacterId && (
                    <span className="rounded-lg bg-emerald-400/20 px-2 py-1 text-emerald-300">
                      <Trophy className="w-3 h-3 inline mr-0.5" />
                      {getCharacter(selectedStage.rewards.unlockCharacterId).name.split(' ')[0]}
                    </span>
                  )}
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleStageClick(selectedStage)}
                  className="w-full sm:w-auto ygo-btn-gold px-6 py-2.5 text-sm font-black text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_0_24px_rgba(251,191,36,0.45)]"
                >
                  <Play className="w-4 h-4 fill-slate-950" />
                  {mode === 'ANIME_STORY' ? 'POKRENI DUEL!' : 'NAPADNI NIVO!'}
                </motion.button>
              </div>
            </motion.div>
          );
        })()
      ) : null}

      {/* Pre-Duel Anime Story Dialogue */}
      {pendingDialogueStage && (
        <DialogueModal
          title={`${pendingDialogueStage.title} — Uvod`}
          lines={pendingDialogueStage.preDuelDialogue}
          ctaLabel="IT'S TIME TO DUEL!"
          onFinish={() => {
            const st = pendingDialogueStage;
            setPendingDialogueStage(null);
            launchStage(st);
          }}
        />
      )}
    </div>
  );
}
