import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getCharacter, type CharacterId } from '@yugioh/shared';
import {
  BookOpen,
  Coins,
  Gem,
  GraduationCap,
  Layers,
  Menu,
  Radio,
  Settings,
  ShoppingBag,
  Trophy,
} from 'lucide-react';
import { useMissionsStore } from '../stores/missionsStore';
import {
  getCharacterLevel,
  useProgressionStore,
} from '../stores/progressionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { playSfx } from '../utils/soundFx';
import { CampaignView } from './CampaignView';
import { CharacterProfileModal } from './CharacterProfileModal';
import { DeckBuilderView } from './DeckBuilderView';
import { EncyclopediaView } from './EncyclopediaView';
import { HomeArenaStage } from './HomeArenaStage';
import { MissionsModal } from './MissionsModal';
import { PlayModeHubModal } from './PlayModeHubModal';
import { PvpLobbyView } from './PvpLobbyView';
import { SettingsView } from './SettingsView';
import { ShopView } from './ShopView';
import { TutorialView } from './TutorialView';
import {
  DUEL_MAT_THEMES,
  DuelDiskIcon,
  MillenniumPuzzleIcon,
} from './YgoIcons';

type NavTab = 'ARENA' | 'PVP' | 'CAMPAIGN' | 'SHOP' | 'DECK_BUILDER' | 'MORE';
type MoreSubTab = 'ENCYCLOPEDIA' | 'TUTORIAL' | 'SETTINGS';

interface MainShellProps {
  onReplayOnboarding: () => void;
}

export function MainShell({ onReplayOnboarding }: MainShellProps) {
  const preferredCharacter = useSettingsStore((s) => s.preferredCharacter);
  const duelistName = useSettingsStore((s) => s.duelistName);
  const duelMatTheme = useSettingsStore((s) => s.duelMatTheme);

  const gold = useProgressionStore((s) => s.gold);
  const gems = useProgressionStore((s) => s.gems);
  const wins = useProgressionStore((s) => s.wins);
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const characterXp = useProgressionStore((s) => s.characterXp);

  const [tab, setTab] = useState<NavTab>('ARENA');
  const [moreTab, setMoreTab] = useState<MoreSubTab>('ENCYCLOPEDIA');
  const [campaignInitialMode, setCampaignInitialMode] = useState<
    'ANIME_STORY' | 'CONQUEST'
  >('ANIME_STORY');
  const [campaignKey, setCampaignKey] = useState(0);

  const [p1CharId, setP1CharId] = useState<CharacterId>(
    unlockedCharacters.includes(preferredCharacter) ? preferredCharacter : 'yugi',
  );
  const [profileModalChar, setProfileModalChar] = useState<CharacterId | null>(
    null,
  );
  const [duelHubOpen, setDuelHubOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);

  const equippedTitle = useMissionsStore((s) => s.equippedTitle);
  const claimableMissions = useMissionsStore((s) => s.getClaimableCount());

  const activeTheme =
    DUEL_MAT_THEMES[duelMatTheme] ?? DUEL_MAT_THEMES.millennium_gold;
  const activeChar = getCharacter(p1CharId);
  const activeLevel = getCharacterLevel(characterXp[p1CharId] ?? 0).level;

  const desktopNavItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'ARENA', label: 'Home', icon: DuelDiskIcon },
    { id: 'CAMPAIGN', label: 'Story', icon: Trophy },
    { id: 'PVP', label: 'PvP', icon: Radio },
    { id: 'DECK_BUILDER', label: 'Špilovi', icon: Layers },
    { id: 'SHOP', label: 'Shop', icon: ShoppingBag },
    { id: 'MORE', label: 'Više', icon: Menu },
  ];

  // Clean 5-tab native mobile bottom dock (PvP is 1-tap on Home & DUEL Hub!)
  const mobileNavItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'ARENA', label: 'Home', icon: DuelDiskIcon },
    { id: 'CAMPAIGN', label: 'Story', icon: Trophy },
    { id: 'DECK_BUILDER', label: 'Špilovi', icon: Layers },
    { id: 'SHOP', label: 'Shop', icon: ShoppingBag },
    { id: 'MORE', label: 'Više', icon: Menu },
  ];

  const handleSelectCharacter = (id: CharacterId) => {
    if (!unlockedCharacters.includes(id)) return;
    playSfx('click');
    setP1CharId(id);
  };

  const openCampaignMode = (mode: 'ANIME_STORY' | 'CONQUEST') => {
    setCampaignInitialMode(mode);
    setCampaignKey((k) => k + 1);
    setTab('CAMPAIGN');
  };

  return (
    <div
      className={`min-h-dvh flex flex-col text-slate-100 transition-colors duration-300 ${activeTheme.cssClass}`}
    >
      {/* Top Mobile-Game HUD Header */}
      <header
        className={`sticky top-0 z-30 border-b ${activeTheme.borderClass} bg-slate-950/92 backdrop-blur-xl pt-[env(safe-area-inset-top)]`}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-2 flex items-center justify-between gap-2">
          {/* Left: Duelist Profile Chip */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setProfileModalChar(p1CharId);
              }}
              className="relative shrink-0 group cursor-pointer"
              title="Otvori profil Dueliste"
            >
              <img
                src={activeChar.portraitUrl}
                alt={activeChar.name}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border-2 shadow-lg transition group-hover:scale-105"
                style={{ borderColor: activeChar.accentColor }}
              />
              <span className="absolute -bottom-1 -right-1 rounded-md bg-slate-950 border border-amber-400/70 px-1 text-[8px] font-mono font-black text-amber-300">
                L{activeLevel}
              </span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <MillenniumPuzzleIcon className="w-4 h-4 shrink-0 hidden sm:block" />
                <div className="text-xs sm:text-sm font-black tracking-tight text-white leading-none truncate">
                  {duelistName}
                </div>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5 truncate flex items-center gap-1.5">
                <span className="text-amber-300/90 font-bold truncate">
                  {equippedTitle}
                </span>
                <span className="text-slate-600">·</span>
                <span className="font-mono text-emerald-300">{wins}W</span>
              </div>
            </div>
          </div>

          {/* Center: Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 rounded-2xl bg-slate-900/90 border border-white/10 p-1">
            {desktopNavItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playSfx('click');
                    setTab(item.id);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Gold + Gems + Quick Settings Gear */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setTab('SHOP');
              }}
              className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/12 px-2.5 py-1 text-[11px] font-mono font-black text-amber-300 cursor-pointer"
            >
              <Coins className="w-3.5 h-3.5" />
              {gold}
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setTab('SHOP');
              }}
              className="inline-flex items-center gap-1 rounded-full border border-sky-400/35 bg-sky-400/12 px-2.5 py-1 text-[11px] font-mono font-black text-sky-300 cursor-pointer"
            >
              <Gem className="w-3.5 h-3.5" />
              {gems}
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('click');
                setMoreTab('SETTINGS');
                setTab('MORE');
              }}
              className="rounded-xl border border-white/10 bg-white/5 hover:bg-white/12 p-1.5 text-slate-300 hover:text-amber-300 transition cursor-pointer"
              title="Podešavanja"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 py-3 pb-24 md:pb-6">
        <AnimatePresence mode="wait">
          {tab === 'ARENA' && (
            <motion.div
              key="arena"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
            >
              <HomeArenaStage
                activeCharId={p1CharId}
                claimableMissions={claimableMissions}
                onSelectCharacter={handleSelectCharacter}
                onOpenProfile={(id) => setProfileModalChar(id)}
                onOpenDuelHub={() => setDuelHubOpen(true)}
                onOpenStory={() => openCampaignMode('ANIME_STORY')}
                onOpenPvp={() => setTab('PVP')}
                onOpenMissions={() => setMissionsOpen(true)}
              />
            </motion.div>
          )}

          {tab === 'PVP' && (
            <motion.div
              key="pvp"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <PvpLobbyView />
            </motion.div>
          )}

          {tab === 'CAMPAIGN' && (
            <motion.div
              key={`campaign_${campaignKey}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <CampaignView initialMode={campaignInitialMode} />
            </motion.div>
          )}

          {tab === 'SHOP' && (
            <motion.div
              key="shop"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <ShopView />
            </motion.div>
          )}

          {tab === 'DECK_BUILDER' && (
            <motion.div
              key="deckbuilder"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <DeckBuilderView />
            </motion.div>
          )}

          {tab === 'MORE' && (
            <motion.div
              key="more"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              <div className="inline-flex rounded-2xl bg-slate-900 border border-white/10 p-1">
                {(
                  [
                    ['ENCYCLOPEDIA', 'Enciklopedija', BookOpen],
                    ['TUTORIAL', 'Tutorijal', GraduationCap],
                    ['SETTINGS', 'Podešavanja', Settings],
                  ] as [
                    MoreSubTab,
                    string,
                    React.ComponentType<{ className?: string }>,
                  ][]
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      playSfx('click');
                      setMoreTab(id);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      moreTab === id
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </button>
                ))}
              </div>

              {moreTab === 'ENCYCLOPEDIA' && <EncyclopediaView />}
              {moreTab === 'TUTORIAL' && (
                <TutorialView onReplayOnboarding={onReplayOnboarding} />
              )}
              {moreTab === 'SETTINGS' && (
                <SettingsView onReplayOnboarding={onReplayOnboarding} />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Play Mode Hub (Master Duel / Duel Links "DUEL Gate") */}
      <PlayModeHubModal
        open={duelHubOpen}
        initialCharId={p1CharId}
        onClose={() => setDuelHubOpen(false)}
        onGoStory={(mode) => openCampaignMode(mode)}
        onGoPvp={() => setTab('PVP')}
      />

      {/* Daily Missions, Achievements & Titles Modal */}
      <MissionsModal
        open={missionsOpen}
        onClose={() => setMissionsOpen(false)}
      />

      {/* Character Profile & Level Rewards Modal */}
      <CharacterProfileModal
        characterId={profileModalChar}
        onClose={() => setProfileModalChar(null)}
        onSelectCharacter={handleSelectCharacter}
      />

      {/* Clean 5-Tab Native Mobile Bottom Dock */}
      <nav
        className={`md:hidden fixed bottom-0 inset-x-0 z-30 border-t ${activeTheme.borderClass} bg-slate-950/96 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]`}
      >
        <div className="grid grid-cols-5 px-2 py-1.5 gap-1">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active =
              tab === item.id || (tab === 'PVP' && item.id === 'ARENA');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playSfx('click');
                  setTab(item.id);
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition cursor-pointer ${
                  active
                    ? 'text-amber-300 bg-amber-400/14'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-7 h-0.5 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)]" />
                )}
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
