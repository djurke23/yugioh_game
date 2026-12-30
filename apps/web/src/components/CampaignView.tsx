import { useState } from 'react';
import {
  CAMPAIGN_CHAPTERS,
  CHARACTER_LIST,
  getCharacter,
  validateDeck,
  type CampaignStage,
  type CharacterId,
  type SkillId,
} from '@yugioh/shared';
import {
  BookOpen,
  CheckCircle2,
  Coins,
  Gem,
  Lock,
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
import { playSfx } from '../utils/soundFx';
import { DialogueModal } from './DialogueModal';

type CampaignMode = 'ANIME_STORY' | 'CONQUEST';

export function CampaignView() {
  const startDuel = useDuelStore((s) => s.startDuel);
  const customDecks = useDeckStore((s) => s.decks);
  const unlockedCharacters = useProgressionStore((s) => s.unlockedCharacters);
  const characterXp = useProgressionStore((s) => s.characterXp);
  const clearedStory = useProgressionStore((s) => s.clearedStoryStages);
  const clearedConquest = useProgressionStore((s) => s.clearedConquestStages);

  const [mode, setMode] = useState<CampaignMode>('ANIME_STORY');
  const [conquestCharId, setConquestCharId] = useState<CharacterId>('yugi');
  const [conquestSkillId, setConquestSkillId] = useState<SkillId>('destiny_draw');
  const [conquestDeckId, setConquestDeckId] = useState<string>('');
  const [pendingDialogueStage, setPendingDialogueStage] =
    useState<CampaignStage | null>(null);

  const selectedChar = getCharacter(conquestCharId);
  const selectedLevel = getCharacterLevel(characterXp[conquestCharId] ?? 0).level;

  const launchStage = (stage: CampaignStage) => {
    const opp = getCharacter(stage.opponentCharacterId);

    if (mode === 'ANIME_STORY') {
      const canonPlayer = getCharacter(stage.canonPlayerCharacterId);
      startDuel({
        formatId: stage.formatId,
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
            d.formatId === stage.formatId &&
            validateDeck(d.mainDeck, d.extraDeck, d.formatId).valid,
        ) ?? null;

      startDuel({
        formatId: stage.formatId,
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
    playSfx('click');
    if (mode === 'ANIME_STORY' && stage.preDuelDialogue.length > 0) {
      setPendingDialogueStage(stage);
    } else {
      launchStage(stage);
    }
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Header & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            Kampanja — Duel Monsters Era
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Osvoji Duelist Kingdom i Battle City, zarađuj Gold/Gems/XP i otključaj sve likove!
          </p>
        </div>

        <div className="inline-flex rounded-2xl bg-slate-900 border border-white/10 p-1">
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setMode('ANIME_STORY');
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              mode === 'ANIME_STORY'
                ? 'bg-amber-400 text-slate-950 shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Anime Story (Canon)
          </button>
          <button
            type="button"
            onClick={() => {
              playSfx('click');
              setMode('CONQUEST');
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              mode === 'CONQUEST'
                ? 'bg-indigo-500 text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            Conquest (Tvoj Špil)
          </button>
        </div>
      </div>

      {/* Conquest Loadout Selector */}
      {mode === 'CONQUEST' && (
        <div className="rounded-2xl border border-indigo-400/35 bg-indigo-950/30 p-4 space-y-3">
          <div className="text-xs uppercase tracking-widest text-indigo-300 font-bold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Conquest Loadout — Izaberi svog lika, Skill i špil
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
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
                  className={`rounded-xl border px-3 py-2 flex items-center gap-2 shrink-0 transition ${
                    !unlocked
                      ? 'border-white/5 bg-slate-950/50 opacity-45 cursor-not-allowed'
                      : active
                        ? 'border-amber-400 bg-amber-400/15 cursor-pointer'
                        : 'border-white/10 bg-slate-900/80 hover:border-white/25 cursor-pointer'
                  }`}
                >
                  <img
                    src={ch.portraitUrl}
                    alt={ch.name}
                    className="w-8 h-8 rounded-full object-cover border border-white/20"
                  />
                  <div className="text-left">
                    <div className="text-xs font-bold text-white flex items-center gap-1">
                      {ch.name.split(' ')[0]}
                      {!unlocked && <Lock className="w-3 h-3 text-slate-400" />}
                    </div>
                    <div className="text-[10px] text-amber-300 font-mono">
                      Lv.{lv}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={conquestSkillId}
              onChange={(e) => setConquestSkillId(e.target.value as SkillId)}
              className="rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs font-bold text-amber-200"
            >
              {selectedChar.skills.map((sk) => {
                const locked = selectedLevel < sk.unlockLevel;
                return (
                  <option key={sk.id} value={sk.id} disabled={locked}>
                    {sk.name} {locked ? `(Otključava se na Lv.${sk.unlockLevel})` : ''}
                  </option>
                );
              })}
            </select>

            <select
              value={conquestDeckId}
              onChange={(e) => setConquestDeckId(e.target.value)}
              className="rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-xs font-bold text-slate-200"
            >
              <option value="">
                Starter špil ({selectedChar.name})
              </option>
              {customDecks.map((d) => (
                <option key={d.id} value={d.id}>
                  ★ {d.name} ({d.formatId === 'CLASSIC_DM' ? 'Classic' : 'Speed'})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Chapters & Stages */}
      <div className="space-y-5">
        {CAMPAIGN_CHAPTERS.map((chapter) => (
          <section
            key={chapter.id}
            className="rounded-3xl border border-white/10 bg-slate-900/75 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-white/10 bg-gradient-to-r from-slate-950 via-indigo-950/50 to-slate-900">
              <h3
                className="text-base sm:text-lg font-black"
                style={{ color: chapter.accentColor }}
              >
                {chapter.title}
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {chapter.description}
              </p>
            </div>

            <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
              {chapter.stages.map((stage) => {
                const opp = getCharacter(stage.opponentCharacterId);
                const canonPlayer = getCharacter(stage.canonPlayerCharacterId);
                const isCleared =
                  mode === 'ANIME_STORY'
                    ? clearedStory.includes(stage.id)
                    : clearedConquest.includes(stage.id);

                return (
                  <div
                    key={stage.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                      isCleared
                        ? 'border-emerald-400/35 bg-emerald-950/15'
                        : 'border-white/10 bg-slate-950/70 hover:border-amber-400/40'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                          {stage.formatId === 'CLASSIC_DM'
                            ? 'Classic 8000'
                            : 'Speed 4000'}
                        </span>
                        {isCleared && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Pobeđeno
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3">
                        <img
                          src={opp.portraitUrl}
                          alt={opp.name}
                          className="w-14 h-14 rounded-2xl object-cover border-2 shrink-0"
                          style={{ borderColor: opp.accentColor }}
                        />
                        <div className="min-w-0">
                          <div className="font-black text-sm text-white leading-tight">
                            {stage.title}
                          </div>
                          <div className="text-xs text-slate-300 mt-0.5">
                            {mode === 'ANIME_STORY'
                              ? `${canonPlayer.name.split(' ')[0]} vs ${opp.name}`
                              : `Ti vs ${opp.name}`}
                          </div>
                          <div className="text-[10px] text-amber-300/80 mt-0.5">
                            Skill protivnika:{' '}
                            {opp.skills.find((s) => s.id === stage.opponentSkillId)?.name}
                          </div>
                        </div>
                      </div>

                      {/* Rewards */}
                      <div className="flex flex-wrap gap-1.5 text-[10px] font-bold pt-1">
                        <span className="inline-flex items-center gap-1 rounded bg-amber-400/15 px-2 py-0.5 text-amber-300">
                          <Coins className="w-3 h-3" />+{stage.rewards.gold}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded bg-sky-400/15 px-2 py-0.5 text-sky-300">
                          <Gem className="w-3 h-3" />+{stage.rewards.gems}
                        </span>
                        <span className="rounded bg-violet-400/15 px-2 py-0.5 text-violet-200">
                          +{stage.rewards.xp} XP
                        </span>
                        {stage.rewards.unlockCharacterId && (
                          <span className="rounded bg-emerald-400/20 px-2 py-0.5 text-emerald-300">
                            Otključava:{' '}
                            {getCharacter(stage.rewards.unlockCharacterId).name.split(' ')[0]}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleStageClick(stage)}
                      className="w-full rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:brightness-110 py-2.5 text-xs font-black text-slate-950 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-slate-950" />
                      {mode === 'ANIME_STORY' ? 'Pokreni Epizodu' : 'Započni Duel'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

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
