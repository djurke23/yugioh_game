import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CHARACTER_LIST,
  getCardDefinition,
  getCharacter,
  getDuelPuzzle,
  type CharacterId,
} from '@yugioh/shared';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  Lock,
  Palette,
  Play,
  X,
} from 'lucide-react';
import {
  getCharactersForWorld,
  getDuelWorld,
  type DuelWorldId,
} from '../data/duelWorlds';
import { useCupStore } from '../stores/cupStore';
import { useDuelStore } from '../stores/duelStore';
import {
  getCharacterLevel,
  getRankInfo,
  useProgressionStore,
} from '../stores/progressionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { triggerGameHaptic, triggerHaptic } from '../utils/haptics';
import { playSfx } from '../utils/soundFx';
import { ThreeArenaCanvas } from './ThreeArenaCanvas';
import { ThreeSummonHologram } from './ThreeSummonHologram';
import { WorldSwitcherModal } from './WorldSwitcherModal';
import {
  CARD_SLEEVES,
  CardBackArtwork,
  DUEL_MAT_THEMES,
  DuelGemIcon,
  DuelGoldIcon,
  MillenniumPuzzleIcon,
  NavBoosterShopIcon,
  NavDeckBoxIcon,
  RankBadgeIcon,
  YgoAcademyCrestIcon,
  YgoCupTrophyIcon,
  YgoDuelBladeIcon,
  YgoEraCrest,
  YgoHintSparkIcon,
  YgoHologramCubeIcon,
  YgoMissionEmblemIcon,
  YgoPvpLinkIcon,
  YgoStoryScrollIcon,
  YgoWorldGateIcon,
  type CardSleeveId,
  type DuelMatThemeId,
} from './YgoIcons';

type HubZoneId = 'GATE' | 'PLAZA' | 'COLOSSEUM' | 'STUDIO';

const HUB_ZONES: { id: HubZoneId; label: string }[] = [
  { id: 'GATE', label: 'GATE' },
  { id: 'PLAZA', label: 'ULICA' },
  { id: 'COLOSSEUM', label: 'ARENA' },
  { id: 'STUDIO', label: 'STUDIO' },
];

interface HomeArenaStageProps {
  activeCharId: CharacterId;
  claimableMissions: number;
  onSelectCharacter: (id: CharacterId) => void;
  onOpenProfile: (id: CharacterId) => void;
  onOpenDuelHub: () => void;
  onOpenStory: () => void;
  onOpenPvp: () => void;
  onOpenMissions: () => void;
  onOpenAcademy: () => void;
  onOpenDeckBuilder?: () => void;
  onOpenShop?: () => void;
}

export function HomeArenaStage({
  activeCharId,
  claimableMissions,
  onSelectCharacter,
  onOpenProfile,
  onOpenDuelHub,
  onOpenStory,
  onOpenPvp,
  onOpenMissions,
  onOpenAcademy,
  onOpenDeckBuilder,
  onOpenShop,
}: HomeArenaStageProps) {
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const characterXp = useProgressionStore((s) => s.characterXp);
  const wins = useProgressionStore((s) => s.wins);
  const losses = useProgressionStore((s) => s.losses);
  const cupChampionships = useCupStore((s) => s.championships);
  const startDuel = useDuelStore((s) => s.startDuel);
  const startPuzzle = useDuelStore((s) => s.startPuzzle);

  const duelMatTheme = useSettingsStore((s) => s.duelMatTheme);
  const cardSleeve = useSettingsStore((s) => s.cardSleeve);
  const defaultFormat = useSettingsStore((s) => s.defaultFormat);
  const activeWorld = useSettingsStore((s) => s.activeWorld);
  const setDuelMatTheme = useSettingsStore((s) => s.setDuelMatTheme);
  const setCardSleeve = useSettingsStore((s) => s.setCardSleeve);
  const setDefaultFormat = useSettingsStore((s) => s.setDefaultFormat);
  const setActiveWorld = useSettingsStore((s) => s.setActiveWorld);

  const [hubZone, setHubZone] = useState<HubZoneId>('GATE');
  const [themeOpen, setThemeOpen] = useState(false);
  const [worldGateOpen, setWorldGateOpen] = useState(false);
  const [showAllRoster, setShowAllRoster] = useState(false);
  const [previewSummon, setPreviewSummon] = useState(false);
  const [quoteVisible, setQuoteVisible] = useState(false);
  const swipeStartX = useRef<number | null>(null);

  const activeWorldInfo = getDuelWorld(activeWorld);
  const worldRoster = getCharactersForWorld(activeWorld);
  const displayedRoster = showAllRoster ? CHARACTER_LIST : worldRoster;
  const worldTutorial = getDuelPuzzle(activeWorldInfo.tutorialPuzzleId);
  const rankInfo = getRankInfo(wins);

  // Pick 2 roaming Plaza NPC rivals from the active world (or cross-world rival fallback)
  const plazaRivals = (() => {
    const sameWorld = worldRoster.filter((c) => c.id !== activeCharId);
    const others = CHARACTER_LIST.filter(
      (c) => c.id !== activeCharId && !sameWorld.some((sw) => sw.id === c.id),
    );
    return [...sameWorld, ...others].slice(0, 2);
  })();

  const shiftHubZone = (delta: -1 | 1) => {
    const idx = HUB_ZONES.findIndex((z) => z.id === hubZone);
    const nextIdx = (idx + delta + HUB_ZONES.length) % HUB_ZONES.length;
    playSfx('click');
    triggerGameHaptic('card_snap');
    setHubZone(HUB_ZONES[nextIdx].id);
  };

  const launchStreetDuel = (oppCharId: CharacterId) => {
    playSfx('ace_summon');
    triggerGameHaptic('summon_slam');
    startDuel({
      formatId: activeWorldInfo.defaultFormat,
      mode: 'VS_AI',
      aiDifficulty: 'NORMAL',
      p1CharacterId: activeCharId,
      p2CharacterId: oppCharId,
    });
  };

  const activeChar = getCharacter(activeCharId);
  const lvInfo = getCharacterLevel(characterXp[activeCharId] ?? 0);
  const aceDef = getCardDefinition(activeChar.aceCardId);
  const activeMat =
    DUEL_MAT_THEMES[duelMatTheme] ?? DUEL_MAT_THEMES.millennium_gold;

  const handleSelectWorld = (worldId: DuelWorldId, explicitCharId?: CharacterId) => {
    setActiveWorld(worldId);
    setShowAllRoster(false);
    const wInfo = getDuelWorld(worldId);
    if (worldId === 'SEVENS' || worldId === 'GORUSH') {
      setDefaultFormat('RUSH_DUEL');
    } else if (defaultFormat === 'RUSH_DUEL') {
      setDefaultFormat(wInfo.defaultFormat);
    }
    if (explicitCharId && unlockedCharacters.includes(explicitCharId)) {
      onSelectCharacter(explicitCharId);
      return;
    }
    const roster = getCharactersForWorld(worldId);
    const firstUnlocked = roster.find((c) => unlockedCharacters.includes(c.id));
    if (firstUnlocked) {
      onSelectCharacter(firstUnlocked.id);
    }
  };

  const triggerCharacterQuote = () => {
    playSfx('click');
    triggerHaptic('light');
    setQuoteVisible(true);
    window.setTimeout(() => setQuoteVisible(false), 3200);
  };

  return (
    <div
      onPointerDown={(e) => {
        swipeStartX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (swipeStartX.current === null) return;
        const dx = e.clientX - swipeStartX.current;
        swipeStartX.current = null;
        if (Math.abs(dx) >= 62) {
          shiftHubZone(dx < 0 ? 1 : -1);
        }
      }}
      className="relative h-full w-full overflow-hidden flex flex-col justify-between bg-[#020614]"
    >
      {/* ========================================================
          ATMOSPHERIC WORLD + PLAYMAT BACKDROP & STEADY 3D ACE STAGE
         ======================================================== */}
      <img
        src={activeWorldInfo.bannerImage || activeMat.matImage}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-[0.22] scale-105 blur-[1px]"
      />
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 34%, ${activeChar.accentColor}36 0%, rgba(5,10,26,0.72) 56%, rgba(2,6,20,0.96) 100%)`,
        }}
      >
        <ThreeArenaCanvas
          aceCardId={activeChar.aceCardId}
          accentColor={activeChar.accentColor}
        />
      </div>

      {/* Top & bottom cinematic readability vignette */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#020614]/90 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-[#020614] via-[#020614]/92 to-transparent" />

      {/* ========================================================
          DUEL LINKS WORLD GATE BAR + TOP UTILITY STRIP
         ======================================================== */}
      <div className="relative z-10 px-3 pt-2 space-y-1.5 pointer-events-none">
        {/* Duel Links World Selector Pill */}
        <div className="flex items-center justify-between gap-2 pointer-events-auto max-w-xl mx-auto">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              triggerHaptic('medium');
              setWorldGateOpen(true);
            }}
            className="flex-1 md-panel-gold px-2.5 py-1.5 flex items-center justify-between gap-2 cursor-pointer active:scale-[0.98] transition"
            style={{
              borderColor: `${activeWorldInfo.accentColor}88`,
            }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div
                className="w-7 h-7 ygo-3d-medal flex items-center justify-center shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${activeWorldInfo.accentColor}, #0f172a)`,
                }}
              >
                <YgoEraCrest era={activeWorld} className="w-5 h-5" />
              </div>
              <div className="text-left min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-display font-bold uppercase tracking-wider text-white truncate">
                    {activeWorldInfo.name}
                  </span>
                  <span className="text-[8.5px] font-hud font-bold px-1 py-0.2 bg-white/10 text-amber-300 shrink-0">
                    {worldRoster.length} LIK.
                  </span>
                </div>
                <div className="text-[9.5px] text-slate-300 truncate">
                  {activeWorldInfo.location}
                </div>
              </div>
            </div>
            <div className="inline-flex items-center gap-1 ygo-btn-cyan px-2 py-1 text-[9.5px] font-hud font-black text-slate-950 shrink-0">
              <YgoWorldGateIcon className="w-3.5 h-3.5" />
              <span>SVETOVI</span>
              <ChevronDown className="w-3 h-3" />
            </div>
          </button>
        </div>

        {/* Utility Row: Misije, 3D Summon, Format, Podloga */}
        <div className="flex items-center justify-between gap-2 pointer-events-none max-w-xl mx-auto">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                onOpenMissions();
              }}
              className="ygo-btn-metal border border-emerald-400/50 px-2.5 py-1 text-[10px] font-display font-bold uppercase tracking-wider text-emerald-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <YgoMissionEmblemIcon className="w-3.5 h-3.5" />
              Misije
              {claimableMissions > 0 && (
                <span className="rounded-sm bg-rose-500 px-1 text-[9px] font-hud font-black text-white animate-pulse">
                  {claimableMissions}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                playSfx('ace_summon');
                triggerHaptic('medium');
                setPreviewSummon(true);
              }}
              className="ygo-btn-metal border border-amber-400/50 px-2.5 py-1 text-[10px] font-display font-bold uppercase tracking-wider text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
              title="Testiraj 3D Hologram Summon animaciju"
            >
              <YgoHologramCubeIcon className="w-3.5 h-3.5" />
              3D Summon
            </button>
          </div>

          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setDefaultFormat(
                  defaultFormat === 'CLASSIC_DM'
                    ? 'SPEED_DUEL'
                    : defaultFormat === 'SPEED_DUEL'
                      ? 'RUSH_DUEL'
                      : 'CLASSIC_DM',
                );
              }}
              className={`ygo-btn-metal border px-2.5 py-1 text-[10px] font-hud font-bold cursor-pointer ${
                defaultFormat === 'RUSH_DUEL'
                  ? 'border-amber-300 text-amber-300'
                  : 'border-sky-400/50 text-sky-200'
              }`}
            >
              {defaultFormat === 'CLASSIC_DM'
                ? '8000 LP'
                : defaultFormat === 'SPEED_DUEL'
                  ? '4000 LP'
                  : 'RUSH ∞'}
            </button>

            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setThemeOpen((v) => !v);
              }}
              className={`ygo-btn-metal border px-2.5 py-1 text-[10px] font-display font-bold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer transition ${
                themeOpen
                  ? 'border-amber-300 text-amber-200'
                  : 'border-white/25 text-slate-200'
              }`}
            >
              <Palette className="w-3.5 h-3.5 text-amber-300" />
              Podloga
            </button>
          </div>
        </div>

        {/* Duel Links 4-Zone Swipe Switcher Strip (GATE · ULICA · ARENA · STUDIO) */}
        <div className="flex items-center justify-center gap-1.5 pointer-events-auto max-w-xl mx-auto pt-0.5">
          <button
            type="button"
            onClick={() => shiftHubZone(-1)}
            className="ygo-btn-metal border border-white/15 p-1 text-slate-300 hover:text-amber-300 cursor-pointer"
            title="Prethodna zona"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <div className="flex items-center gap-1 md-panel px-1.5 py-0.5">
            {HUB_ZONES.map((z) => {
              const active = hubZone === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    triggerGameHaptic('card_snap');
                    setHubZone(z.id);
                  }}
                  className={`px-2.5 py-0.5 text-[9.5px] font-hud font-bold tracking-wider cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.65)]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {z.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => shiftHubZone(1)}
            className="ygo-btn-metal border border-white/15 p-1 text-slate-300 hover:text-amber-300 cursor-pointer"
            title="Sledeća zona"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Expandable Playmat & Sleeve Drawer */}
      <AnimatePresence>
        {themeOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="relative z-20 mx-3 mt-2 md-panel-gold p-3 space-y-2.5 shadow-2xl"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(Object.keys(DUEL_MAT_THEMES) as DuelMatThemeId[]).map((tid) => {
                const t = DUEL_MAT_THEMES[tid];
                const active = duelMatTheme === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setDuelMatTheme(tid);
                    }}
                    className={`border p-1.5 flex items-center gap-2 cursor-pointer transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/20'
                        : 'border-white/10 bg-slate-950/80'
                    }`}
                  >
                    <img
                      src={t.matImage}
                      alt={t.name}
                      className="w-8 h-8 border border-white/25 object-cover shrink-0"
                    />
                    <span className="text-[11px] font-display font-bold text-white truncate">
                      {t.name}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {(Object.keys(CARD_SLEEVES) as CardSleeveId[]).map((sid) => {
                const active = cardSleeve === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setCardSleeve(sid);
                    }}
                    className={`border p-1 shrink-0 cursor-pointer transition ${
                      active
                        ? 'border-amber-400 bg-amber-400/20 scale-105'
                        : 'border-white/10 bg-slate-950/70 opacity-75'
                    }`}
                  >
                    <div className="w-8 h-11 overflow-hidden">
                      <CardBackArtwork sleeve={sid} />
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Interactive Zone Area (GATE = 3D Ace Stage | PLAZA = Roaming NPC Duelists | COLOSSEUM = Ranked Hub | STUDIO = Academy & Pack Studio) */}
      <div
        className={`relative z-10 flex-1 flex flex-col justify-end pb-2 px-3 max-w-xl w-full mx-auto ${
          hubZone === 'GATE' ? 'pointer-events-none items-center' : ''
        }`}
      >
        {hubZone === 'GATE' && (
          <AnimatePresence>
            {quoteVisible && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                className="md-panel-cyan px-3.5 py-2 max-w-xs text-center shadow-2xl"
              >
                <div className="text-[10px] font-hud font-bold uppercase tracking-widest text-sky-300">
                  {activeChar.name}
                </div>
                <p className="text-xs italic text-white leading-snug mt-0.5">
                  &ldquo;{activeChar.aceDialogue}&rdquo;
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        )}

        {hubZone === 'PLAZA' && (
          <div className="space-y-2.5">
            <div className="text-center">
              <span className="inline-flex items-center gap-1.5 md-panel-gold px-3 py-1 text-[10px] font-hud font-bold uppercase tracking-widest text-amber-300">
                <YgoEraCrest era={activeWorld} className="w-3.5 h-3.5" />
                {activeWorldInfo.location} · DUELISTI NA ULICI
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {plazaRivals.map((rival, idx) => (
                <button
                  key={rival.id}
                  type="button"
                  onClick={() => launchStreetDuel(rival.id)}
                  className="ygo-mode-plaque-3d md-panel-gold p-3 text-left flex flex-col items-center gap-2 cursor-pointer group"
                >
                  <div className="w-full bg-slate-950/90 border border-sky-400/45 px-2 py-1 text-[10px] italic text-sky-100 text-center leading-tight">
                    &ldquo;
                    {idx === 0
                      ? 'Hajde na brzi ulični duel!'
                      : 'Pokaži snagu svog špila!'}
                    &rdquo;
                  </div>
                  <div
                    className="w-16 h-16 p-[2.5px] shadow-[0_0_20px_rgba(251,191,36,0.45)]"
                    style={{
                      clipPath:
                        'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
                      background: `linear-gradient(135deg, #fef08a, ${rival.accentColor})`,
                    }}
                  >
                    <img
                      src={rival.portraitUrl}
                      alt={rival.name}
                      className="w-full h-full object-cover object-top"
                      style={{
                        clipPath:
                          'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
                      }}
                    />
                  </div>
                  <div className="text-center">
                    <div className="text-xs font-display font-bold uppercase text-white">
                      {rival.name}
                    </div>
                    <div className="text-[9.5px] text-amber-300 font-hud flex items-center justify-center gap-1 mt-0.5">
                      <DuelGoldIcon className="w-3 h-3" />
                      <span>+150G</span>
                      <DuelGemIcon className="w-3 h-3 ml-1" />
                      <span>+25</span>
                    </div>
                  </div>
                  <span className="ygo-btn-gold w-full py-1 text-center text-[10px] font-hud font-black text-slate-950">
                    IZAZOVI!
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {hubZone === 'COLOSSEUM' && (
          <div className="md-panel-gold p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <RankBadgeIcon color={rankInfo.color} className="w-10 h-10 shrink-0" />
                <div>
                  <div className="text-[9.5px] font-hud uppercase tracking-widest text-amber-300">
                    PVP COLOSSEUM · RANKED
                  </div>
                  <div
                    className="text-lg font-display font-bold uppercase leading-none"
                    style={{ color: rankInfo.color }}
                  >
                    {rankInfo.label}
                  </div>
                  <div className="text-[10.5px] text-slate-300 mt-0.5">
                    Skor: <strong className="text-emerald-300">{wins}W</strong> /{' '}
                    <strong className="text-rose-300">{losses}L</strong> · Kupovi:{' '}
                    <strong className="text-amber-300">{cupChampionships}</strong>
                  </div>
                </div>
              </div>
              <YgoCupTrophyIcon className="w-10 h-10 shrink-0" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  triggerGameHaptic('card_snap');
                  onOpenPvp();
                }}
                className="ygo-btn-cyan ygo-mode-plaque-3d py-2.5 px-3 text-xs font-hud font-black text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <YgoPvpLinkIcon className="w-4 h-4" />
                ONLINE PVP
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  triggerGameHaptic('card_snap');
                  onOpenDuelHub();
                }}
                className="ygo-btn-gold ygo-mode-plaque-3d py-2.5 px-3 text-xs font-hud font-black text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <YgoCupTrophyIcon className="w-4 h-4" />
                KNOCKOUT KUP
              </button>
            </div>
          </div>
        )}

        {hubZone === 'STUDIO' && (
          <div className="md-panel-cyan p-3.5 space-y-2.5 shadow-2xl">
            <div className="text-[10px] font-hud font-bold uppercase tracking-widest text-sky-300 flex items-center gap-1.5">
              <YgoAcademyCrestIcon className="w-4 h-4" />
              CARD STUDIO &amp; AKADEMIJA · {activeWorldInfo.shortLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {worldTutorial && (
                <button
                  type="button"
                  onClick={() => {
                    playSfx('ace_summon');
                    triggerGameHaptic('summon_slam');
                    startPuzzle(worldTutorial.id);
                  }}
                  className="ygo-mode-plaque-3d border border-violet-400/60 bg-violet-950/75 p-2.5 text-left flex items-center gap-2 cursor-pointer"
                >
                  <YgoAcademyCrestIcon className="w-7 h-7 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-display font-bold text-white truncate">
                      Tutorijal Sveta
                    </div>
                    <div className="text-[9px] text-violet-200 truncate">
                      {worldTutorial.formatBadge}
                    </div>
                  </div>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  onOpenDeckBuilder?.();
                }}
                className="ygo-mode-plaque-3d border border-amber-400/55 bg-slate-950/85 p-2.5 text-left flex items-center gap-2 cursor-pointer"
              >
                <NavDeckBoxIcon className="w-6 h-6 text-amber-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-display font-bold text-white truncate">
                    Deck Studio
                  </div>
                  <div className="text-[9px] text-slate-300 truncate">
                    Sastavi špil
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  onOpenShop?.();
                }}
                className="ygo-mode-plaque-3d border border-sky-400/55 bg-slate-950/85 p-2.5 text-left flex items-center gap-2 cursor-pointer"
              >
                <NavBoosterShopIcon className="w-6 h-6 text-sky-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-display font-bold text-white truncate">
                    3D Booster Shop
                  </div>
                  <div className="text-[9px] text-slate-300 truncate">
                    Otvori paketiće
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  playSfx('click');
                  setThemeOpen((v) => !v);
                }}
                className="ygo-mode-plaque-3d border border-emerald-400/55 bg-slate-950/85 p-2.5 text-left flex items-center gap-2 cursor-pointer"
              >
                <Palette className="w-6 h-6 text-emerald-300 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-display font-bold text-white truncate">
                    Podloga &amp; Sleeve
                  </div>
                  <div className="text-[9px] text-slate-300 truncate">
                    {activeMat.name}
                  </div>
                </div>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================
          BOTTOM MASTER DUEL / DUEL LINKS ILLUSTRATED LOBBY CONSOLE
         ======================================================== */}
      <div className="relative z-10 px-3 pb-2.5 pt-1 space-y-2 max-w-xl w-full mx-auto ygo-3d-menu-stage">
        {/* Active Duelist Plate (Instant Swap — No Fade Lag) */}
        <div className="md-panel-gold px-3 py-2 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={triggerCharacterQuote}
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
            title="Tapni za citat dueliste"
          >
            <div
              className="w-11 h-11 p-[2px] shrink-0 shadow-[0_0_16px_rgba(251,191,36,0.45)] group-active:scale-95 transition"
              style={{
                clipPath: 'polygon(7px 0, 100% 0, 100% calc(100% - 7px), calc(100% - 7px) 100%, 0 100%, 0 7px)',
                background: `linear-gradient(135deg, #fef08a, ${activeChar.accentColor})`,
              }}
            >
              <img
                src={activeChar.portraitUrl}
                alt={activeChar.name}
                className="w-full h-full object-cover object-top"
                style={{
                  clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
                }}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-sm sm:text-base font-display font-bold uppercase tracking-wider text-white truncate">
                  {activeChar.name}
                </span>
                <span className="bg-amber-400/20 border border-amber-400/50 px-1.5 py-0.5 text-[9px] font-hud font-black text-amber-300">
                  LV.{lvInfo.level}
                </span>
              </div>
              <div className="text-[11px] text-sky-300 font-bold truncate flex items-center gap-1">
                <YgoHintSparkIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{aceDef.name}</span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              playSfx('click');
              onOpenProfile(activeChar.id);
            }}
            className="ygo-btn-metal border border-amber-400/45 px-3 py-1.5 text-[10px] font-display font-bold uppercase tracking-wider text-amber-200 flex items-center gap-1 shrink-0 active:scale-95 cursor-pointer"
          >
            <Info className="w-3.5 h-3.5 text-amber-300" />
            Veštine
          </button>
        </div>

        {/* World Duelist Roster Strip (Filtered by Active Duel Links World + Quick All-Worlds Toggle) */}
        <div className="flex items-center gap-2 overflow-x-auto py-0.5 px-1 no-scrollbar">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setShowAllRoster((v) => !v);
            }}
            className={`shrink-0 px-2 py-1.5 border text-[9px] font-hud font-bold uppercase tracking-wider cursor-pointer ${
              showAllRoster
                ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                : 'border-sky-400/40 bg-slate-950/85 text-sky-300'
            }`}
            style={{
              clipPath: 'polygon(5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%, 0 5px)',
            }}
            title="Prikaži likove ovog sveta ili sve likove"
          >
            {showAllRoster
              ? `SVI (${CHARACTER_LIST.length})`
              : `${activeWorldInfo.shortLabel} (${worldRoster.length})`}
          </button>

          {displayedRoster.map((ch) => {
            const unlocked = unlockedCharacters.includes(ch.id);
            const selected = activeCharId === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  playSfx('click');
                  triggerHaptic('light');
                  if (unlocked) {
                    if (ch.era !== activeWorld) setActiveWorld(ch.era);
                    onSelectCharacter(ch.id);
                  } else {
                    onOpenProfile(ch.id);
                  }
                }}
                className={`relative p-[2px] shrink-0 active:scale-90 cursor-pointer ${
                  selected
                    ? 'scale-110 shadow-[0_0_18px_rgba(251,191,36,0.85)]'
                    : unlocked
                      ? 'opacity-80 hover:opacity-100'
                      : 'opacity-40'
                }`}
                style={{
                  clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
                  background: selected
                    ? 'linear-gradient(135deg, #fef08a, #f59e0b)'
                    : ch.accentColor,
                }}
                title={ch.name}
              >
                <img
                  src={ch.portraitUrl}
                  alt={ch.name}
                  className="w-9 h-9 object-cover object-top block"
                  style={{
                    clipPath: 'polygon(5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%, 0 5px)',
                  }}
                />
                {!unlocked && (
                  <span className="absolute inset-0 bg-slate-950/70 flex items-center justify-center">
                    <Lock className="w-3.5 h-3.5 text-slate-300" />
                  </span>
                )}
                {showAllRoster && ch.era !== 'DM' && (
                  <span
                    className={`absolute top-0 right-0 px-1 text-[7px] font-hud font-black text-white shadow ${
                      ch.era === 'ZEXAL'
                        ? 'bg-violet-600'
                        : ch.era === '5DS'
                          ? 'bg-emerald-600'
                          : ch.era === 'ARCV'
                            ? 'bg-rose-600'
                            : ch.era === 'VRAINS'
                              ? 'bg-sky-600'
                              : ch.era === 'SEVENS'
                                ? 'bg-amber-600'
                                : ch.era === 'GORUSH'
                                  ? 'bg-cyan-600'
                                  : 'bg-red-600'
                    }`}
                  >
                    {ch.era === 'ZEXAL'
                      ? 'ZX'
                      : ch.era === '5DS'
                        ? '5D'
                        : ch.era === 'ARCV'
                          ? 'AV'
                          : ch.era === 'VRAINS'
                            ? 'VR'
                            : ch.era === 'SEVENS'
                              ? '7S'
                              : ch.era === 'GORUSH'
                                ? 'GR'
                                : 'GX'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* MASTER DUEL ILLUSTRATED MODE TILES + HUGE 3D GOLDEN DUEL! BUTTON */}
        <div className="space-y-2 ygo-3d-console">
          {/* Primary Full-Width Master Duel Launch Bar */}
          <button
            type="button"
            onClick={() => {
              playSfx('ace_summon');
              triggerHaptic('heavy');
              onOpenDuelHub();
            }}
            className="relative w-full overflow-hidden ygo-btn-gold ygo-mode-plaque-3d py-3 px-4 cursor-pointer holo-sheen flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 ygo-3d-medal bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 flex items-center justify-center shrink-0">
                <YgoDuelBladeIcon className="w-6 h-6" />
              </div>
              <div className="text-left">
                <div className="text-xl sm:text-2xl font-hud font-black tracking-[0.16em] text-slate-950 leading-none drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]">
                  DUEL!
                </div>
                <div className="text-[10px] font-display font-bold uppercase tracking-[0.14em] text-amber-950/95 mt-0.5">
                  Story · Kup · Casual · Rush · 1v1
                </div>
              </div>
            </div>
            <div className="inline-flex items-center gap-1 bg-slate-950/90 text-amber-300 px-3 py-1.5 text-[10px] font-hud font-bold tracking-wider border border-amber-300/40">
              <Play className="w-3.5 h-3.5 fill-amber-300" />
              IGRAJ
            </div>
          </button>

          {/* 3 Illustrated Master Duel Artwork Mode Tiles */}
          <div className="grid grid-cols-3 gap-2">
            {/* SOLO / STORY WORLD */}
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                triggerHaptic('light');
                onOpenStory();
              }}
              className="relative h-16 overflow-hidden border border-amber-400/55 bg-slate-950 text-left cursor-pointer active:scale-95 group"
              style={{
                clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
              }}
            >
              <img
                src={activeWorldInfo.bannerImage}
                alt="Story"
                className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:scale-105 transition duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-transparent" />
              <div className="relative z-10 h-full p-2 flex flex-col justify-end">
                <div className="text-[9px] font-hud font-bold text-amber-300 tracking-wider leading-none flex items-center gap-1">
                  <YgoStoryScrollIcon className="w-3 h-3" />
                  8 SVETOVA
                </div>
                <div className="text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-white leading-tight">
                  STORY SOLO
                </div>
              </div>
            </button>

            {/* DUEL ACADEMY */}
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                triggerHaptic('light');
                onOpenAcademy();
              }}
              className="relative h-16 overflow-hidden border border-violet-400/55 bg-slate-950 text-left cursor-pointer active:scale-95 group"
              style={{
                clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
              }}
            >
              <img
                src="/assets/art_dark_magic_circle.jpg"
                alt="Akademija"
                className="absolute inset-0 w-full h-full object-cover opacity-65 group-hover:scale-105 transition duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-transparent" />
              <div className="relative z-10 h-full p-2 flex flex-col justify-end">
                <div className="text-[9px] font-hud font-bold text-violet-300 tracking-wider leading-none flex items-center gap-1">
                  <YgoAcademyCrestIcon className="w-3 h-3" />
                  9 PUZZLE
                </div>
                <div className="text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-white leading-tight">
                  AKADEMIJA
                </div>
              </div>
            </button>

            {/* ONLINE PVP */}
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                triggerHaptic('light');
                onOpenPvp();
              }}
              className="relative h-16 overflow-hidden border border-emerald-400/55 bg-slate-950 text-left cursor-pointer active:scale-95 group"
              style={{
                clipPath: 'polygon(8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 0 8px)',
              }}
            >
              <img
                src="/assets/worlds/battle_city.jpg"
                alt="PvP"
                className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:scale-105 transition duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-transparent" />
              <div className="relative z-10 h-full p-2 flex flex-col justify-end">
                <div className="text-[9px] font-hud font-bold text-emerald-300 tracking-wider leading-none flex items-center gap-1">
                  <YgoPvpLinkIcon className="w-3 h-3" />
                  ONLINE
                </div>
                <div className="text-xs sm:text-sm font-display font-bold uppercase tracking-wider text-white leading-tight">
                  PVP ARENA
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Duel Links 8-World Switcher Portal */}
      <WorldSwitcherModal
        open={worldGateOpen}
        activeWorld={activeWorld}
        activeCharId={activeCharId}
        onClose={() => setWorldGateOpen(false)}
        onSelectWorld={handleSelectWorld}
        onOpenProfile={onOpenProfile}
      />

      {/* Fullscreen Interactive 3D Hologram Summon Preview Overlay (portaled to body) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {previewSummon && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setPreviewSummon(false)}
                className="fixed inset-0 z-[95] bg-slate-950/92 backdrop-blur-md flex flex-col justify-between"
              >
                <div className="absolute inset-0">
                  <ThreeSummonHologram cardId={activeChar.aceCardId} />
                </div>

                <div className="relative z-10 flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))]">
                  <div className="inline-flex items-center gap-2 md-panel-gold px-3 py-1 text-xs font-hud font-bold text-amber-300">
                    <MillenniumPuzzleIcon className="w-4 h-4" />
                    3D HOLOGRAM SUMMON
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewSummon(false)}
                    className="ygo-btn-metal border border-white/25 p-2 text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="relative z-10 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                  <div
                    className="max-w-lg mx-auto md-panel-gold p-3.5 flex items-center gap-3.5 shadow-2xl"
                    style={{
                      background: `linear-gradient(100deg, rgba(2,6,23,0.96) 0%, ${activeChar.accentColor}55 55%, rgba(2,6,23,0.96) 100%)`,
                    }}
                  >
                    <img
                      src={activeChar.portraitUrl}
                      alt={activeChar.name}
                      className="w-14 h-14 object-cover object-top border-2 border-amber-300 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] font-hud font-bold uppercase tracking-widest text-amber-300">
                        {activeChar.name}
                      </div>
                      <div className="text-base font-display font-bold uppercase text-white truncate">
                        {aceDef.name}
                      </div>
                      <p className="text-[11px] italic text-amber-100/90 line-clamp-2">
                        &ldquo;{activeChar.aceDialogue}&rdquo;
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
