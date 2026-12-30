import { AnimatePresence, motion } from 'framer-motion';
import {
  getCardActions,
  getCardsInZone,
  getEffectiveStats,
  getOpponent,
  projectStateForPlayer,
  type Phase,
  type PlayerId,
} from '@yugioh/engine';
import { getCardDefinition } from '@yugioh/shared';
import {
  ArrowRight,
  Crown,
  Eye,
  Home,
  Layers,
  Link2,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import { useDuelStore } from '../stores/duelStore';
import { CardInspector } from './CardInspector';
import { PromptModal } from './PromptModal';
import { YugiohCard } from './YugiohCard';
import { ZoneModal } from './ZoneModal';

const PHASE_LABELS: Record<Phase, string> = {
  DRAW: 'DP',
  STANDBY: 'SP',
  MAIN1: 'MP1',
  BATTLE: 'BP',
  MAIN2: 'MP2',
  END: 'EP',
};

export function DuelBoard() {
  const gameState = useDuelStore((s) => s.gameState);
  const mode = useDuelStore((s) => s.mode);
  const formatId = useDuelStore((s) => s.formatId);
  const humanSide = useDuelStore((s) => s.humanSide);
  const perspective = useDuelStore((s) => s.perspective);
  const selectedCardId = useDuelStore((s) => s.selectedCardId);
  const attackingCardId = useDuelStore((s) => s.attackingCardId);
  const activeBanner = useDuelStore((s) => s.activeBanner);
  const lastError = useDuelStore((s) => s.lastError);
  const aiThinking = useDuelStore((s) => s.aiThinking);

  const performAction = useDuelStore((s) => s.performAction);
  const selectCard = useDuelStore((s) => s.selectCard);
  const inspectCard = useDuelStore((s) => s.inspectCard);
  const startAttackSelection = useDuelStore((s) => s.startAttackSelection);
  const openZoneViewer = useDuelStore((s) => s.openZoneViewer);
  const startDuel = useDuelStore((s) => s.startDuel);
  const exitToMenu = useDuelStore((s) => s.exitToMenu);

  if (!gameState) return null;

  const projected = projectStateForPlayer(gameState, perspective);
  const viewerId: PlayerId = perspective;
  const oppId: PlayerId = getOpponent(viewerId);
  const viewer = gameState.players[viewerId];
  const opp = gameState.players[oppId];
  const slotCount = gameState.format.monsterZoneCount;
  const slots = Array.from({ length: slotCount }, (_, i) => i);

  const isViewerTurn =
    gameState.activePlayerId === viewerId && !gameState.pendingPrompt && !aiThinking;

  const viewerHand = getCardsInZone(gameState, viewerId, 'HAND');
  const oppHand = getCardsInZone(gameState, oppId, 'HAND');
  const oppMonsters = getCardsInZone(gameState, oppId, 'MONSTER');
  const viewerField = getCardsInZone(gameState, viewerId, 'FIELD')[0];
  const oppField = getCardsInZone(gameState, oppId, 'FIELD')[0];

  const getSlotCard = (
    pId: PlayerId,
    zone: 'MONSTER' | 'SPELL_TRAP',
    slot: number,
  ) =>
    Object.values(projected.cards).find(
      (c) => c.controllerId === pId && c.zone === zone && c.slotIndex === slot,
    );

  const selectedInstance = selectedCardId
    ? gameState.cards[selectedCardId]
    : null;
  const selectedActions =
    selectedInstance && isViewerTurn
      ? getCardActions(gameState, viewerId, selectedInstance.instanceId)
      : null;

  const canEnterBattle =
    isViewerTurn &&
    gameState.phase === 'MAIN1' &&
    !(gameState.turnNumber === 1 && !gameState.format.firstTurnCanAttack);
  const canEnterMain2 =
    isViewerTurn &&
    gameState.phase === 'BATTLE' &&
    gameState.format.hasMainPhase2;
  const canEndTurn =
    isViewerTurn &&
    (gameState.phase === 'MAIN1' ||
      gameState.phase === 'BATTLE' ||
      gameState.phase === 'MAIN2');

  const phasesToDisplay: Phase[] = gameState.format.hasMainPhase2
    ? ['DRAW', 'STANDBY', 'MAIN1', 'BATTLE', 'MAIN2', 'END']
    : ['DRAW', 'STANDBY', 'MAIN1', 'BATTLE', 'END'];

  const handleMonsterClick = (instanceId: string, ownerSide: 'VIEWER' | 'OPP') => {
    const projCard = projected.cards[instanceId];
    if (!projCard) return;

    // If attacking and clicked opponent monster -> declare attack!
    if (attackingCardId && ownerSide === 'OPP') {
      performAction({
        type: 'DECLARE_ATTACK',
        playerId: viewerId,
        attackerId: attackingCardId,
        targetId: instanceId,
      });
      return;
    }

    if (projCard.cardId !== null) {
      inspectCard(projCard.cardId);
    }

    if (ownerSide === 'VIEWER') {
      selectCard(selectedCardId === instanceId ? null : instanceId);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row bg-slate-950 text-slate-100">
      {/* Main Duel Arena Column */}
      <div className="flex-1 min-w-0 flex flex-col duel-mat-grid relative">
        {/* Top HUD Bar */}
        <header className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-amber-500/20 bg-slate-950/90 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exitToMenu}
              className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 p-1.5 text-slate-300 cursor-pointer"
              title="Nazad u meni"
            >
              <Home className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => startDuel({ formatId, mode, humanSide })}
              className="rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 p-1.5 text-slate-300 cursor-pointer"
              title="Restartuj duel"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <span className="rounded-md bg-amber-400/15 border border-amber-400/30 px-2 py-0.5 text-[11px] font-bold text-amber-300">
              {gameState.format.id === 'CLASSIC_DM' ? 'Classic 5+5' : 'Speed Duel 3+3'}
            </span>
            <span className="hidden sm:inline-block rounded-md bg-white/5 border border-white/10 px-2 py-0.5 text-[11px] text-slate-300">
              {mode === 'VS_AI' ? 'vs AI' : 'Hotseat 1v1'}
            </span>
          </div>

          {/* Turn & Phase Indicator */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-mono font-bold text-amber-300 mr-1">
              T{gameState.turnNumber}
            </span>
            {phasesToDisplay.map((ph) => {
              const active = gameState.phase === ph;
              return (
                <span
                  key={ph}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.6)]'
                      : 'bg-white/5 text-slate-500'
                  }`}
                >
                  {PHASE_LABELS[ph]}
                </span>
              );
            })}
          </div>

          {/* Active Player Status */}
          <div className="text-xs font-semibold flex items-center gap-2">
            {aiThinking ? (
              <span className="text-sky-300 animate-pulse">AI razmišlja...</span>
            ) : (
              <span className="text-slate-300">
                Potez:{' '}
                <strong className="text-white">
                  {gameState.players[gameState.activePlayerId].name}
                </strong>
              </span>
            )}
          </div>
        </header>

        {/* Opponent Life Bar & Hand */}
        <section className="px-3 pt-2 pb-1 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-3 max-w-4xl w-full mx-auto">
            <PlayerLpBar
              name={opp.name}
              lp={opp.lp}
              maxLp={gameState.format.startingLP}
              accent={opp.accentColor}
              isTurn={gameState.activePlayerId === oppId}
            />
            <div className="flex items-center gap-1 overflow-x-auto max-w-[48%] py-0.5">
              {oppHand.map((c) => (
                <div
                  key={c.instanceId}
                  className="w-7 h-10 sm:w-9 sm:h-12 rounded-[4px] card-back-pattern border border-amber-600/60 shrink-0 shadow"
                />
              ))}
              <span className="text-[11px] font-mono text-slate-400 ml-1 shrink-0">
                ({oppHand.length})
              </span>
            </div>
          </div>
        </section>

        {/* Arena Playmat */}
        <main className="flex-1 flex flex-col justify-center gap-2 px-2 sm:px-4 py-1 max-w-5xl w-full mx-auto">
          {/* OPPONENT SIDE (Spell/Trap Row on top, Monster Row below) */}
          <div className="rounded-2xl border border-sky-500/20 bg-slate-900/50 p-2 sm:p-3 space-y-2">
            {/* Opponent Spell/Trap + Deck/Extra */}
            <div className="flex items-center justify-between gap-1.5 sm:gap-2">
              <ZonePile
                label="EXTRA"
                count={getCardsInZone(gameState, oppId, 'EXTRA').length}
                onClick={() => openZoneViewer({ playerId: oppId, zone: 'EXTRA' })}
              />
              <div
                className="flex-1 grid gap-1.5 sm:gap-2 justify-items-center"
                style={{ gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))` }}
              >
                {slots.map((slot) => {
                  const card = getSlotCard(oppId, 'SPELL_TRAP', slot);
                  return (
                    <ZoneSlot key={slot} label="S/T">
                      {card && (
                        <YugiohCard
                          cardId={card.cardId}
                          faceDown={card.hidden || !card.faceUp}
                          size="sm"
                          onHover={() => card.cardId && inspectCard(card.cardId)}
                          onClick={() => card.cardId && inspectCard(card.cardId)}
                        />
                      )}
                    </ZoneSlot>
                  );
                })}
              </div>
              <ZonePile
                label="DECK"
                count={gameState.deckOrder[oppId].length}
                deck
              />
            </div>

            {/* Opponent Monster Row + GY + Field */}
            <div className="flex items-center justify-between gap-1.5 sm:gap-2">
              <ZonePile
                label="GY"
                count={gameState.gyOrder[oppId].length}
                topCardId={
                  gameState.gyOrder[oppId].length > 0
                    ? gameState.cards[
                        gameState.gyOrder[oppId][gameState.gyOrder[oppId].length - 1]
                      ]?.cardId
                    : undefined
                }
                onClick={() => openZoneViewer({ playerId: oppId, zone: 'GY' })}
              />

              <div
                className="flex-1 grid gap-1.5 sm:gap-2 justify-items-center"
                style={{ gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))` }}
              >
                {slots.map((slot) => {
                  const card = getSlotCard(oppId, 'MONSTER', slot);
                  return (
                    <ZoneSlot key={slot} label="MON">
                      {card && (
                        <YugiohCard
                          cardId={card.cardId}
                          faceDown={card.hidden || !card.faceUp}
                          position={card.position}
                          stats={
                            card.faceUp
                              ? getEffectiveStats(gameState, card.instanceId)
                              : undefined
                          }
                          size="sm"
                          highlighted={attackingCardId ? 'attack-target' : 'none'}
                          onHover={() => card.cardId && inspectCard(card.cardId)}
                          onClick={() => handleMonsterClick(card.instanceId, 'OPP')}
                        />
                      )}
                    </ZoneSlot>
                  );
                })}
              </div>

              <ZoneSlot label="FIELD" compact>
                {oppField && (
                  <YugiohCard
                    cardId={projected.cards[oppField.instanceId]?.cardId ?? null}
                    faceDown={!oppField.faceUp}
                    size="xs"
                    onHover={() => oppField.faceUp && inspectCard(oppField.cardId)}
                    onClick={() => oppField.faceUp && inspectCard(oppField.cardId)}
                  />
                )}
              </ZoneSlot>
            </div>
          </div>

          {/* CENTER ACTION / PHASE / DIRECT ATTACK STRIP */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border border-amber-400/25 bg-slate-900/90">
            <div className="flex items-center gap-2 text-xs">
              {attackingCardId ? (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-rose-300 font-bold flex items-center gap-1">
                    <Swords className="w-4 h-4" />
                    Izaberi metu napada
                  </span>
                  {oppMonsters.length === 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        performAction({
                          type: 'DECLARE_ATTACK',
                          playerId: viewerId,
                          attackerId: attackingCardId,
                          targetId: null,
                        })
                      }
                      className="rounded-lg bg-rose-500 hover:bg-rose-400 px-3 py-1 text-xs font-black text-white shadow-[0_0_16px_rgba(244,63,94,0.6)] cursor-pointer"
                    >
                      DIREKTAN NAPAD!
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startAttackSelection(null)}
                    className="rounded-lg bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs text-slate-300 cursor-pointer"
                  >
                    Otkaži
                  </button>
                </div>
              ) : gameState.chain.length > 0 ? (
                <span className="flex items-center gap-1.5 text-amber-300 font-bold">
                  <Link2 className="w-4 h-4" />
                  Chain aktivan ({gameState.chain.length} linkova)
                </span>
              ) : (
                <span className="text-slate-400">
                  {isViewerTurn
                    ? 'Izaberi kartu u ruci ili na tabli za akciju.'
                    : `Čeka se potez igrača ${gameState.players[gameState.activePlayerId].name}...`}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {canEnterBattle && (
                <button
                  type="button"
                  onClick={() =>
                    performAction({
                      type: 'CHANGE_PHASE',
                      playerId: viewerId,
                      nextPhase: 'BATTLE',
                    })
                  }
                  className="rounded-lg bg-rose-500/90 hover:bg-rose-400 px-3 py-1.5 text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
                >
                  <Swords className="w-3.5 h-3.5" />
                  Battle Phase
                </button>
              )}
              {canEnterMain2 && (
                <button
                  type="button"
                  onClick={() =>
                    performAction({
                      type: 'CHANGE_PHASE',
                      playerId: viewerId,
                      nextPhase: 'MAIN2',
                    })
                  }
                  className="rounded-lg bg-indigo-500/90 hover:bg-indigo-400 px-3 py-1.5 text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
                >
                  Main Phase 2
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
              {canEndTurn && (
                <button
                  type="button"
                  onClick={() =>
                    performAction({
                      type: 'CHANGE_PHASE',
                      playerId: viewerId,
                      nextPhase: 'END',
                    })
                  }
                  className="rounded-lg bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-black text-slate-950 flex items-center gap-1 cursor-pointer"
                >
                  End Turn
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* VIEWER SIDE (Monster Row on top, Spell/Trap Row below) */}
          <div className="rounded-2xl border border-amber-400/25 bg-slate-900/60 p-2 sm:p-3 space-y-2">
            {/* Viewer Monster Row + Field + GY */}
            <div className="flex items-center justify-between gap-1.5 sm:gap-2">
              <ZoneSlot label="FIELD" compact>
                {viewerField && (
                  <YugiohCard
                    cardId={viewerField.cardId}
                    faceDown={!viewerField.faceUp}
                    size="xs"
                    highlighted={
                      selectedCardId === viewerField.instanceId
                        ? 'selected'
                        : isViewerTurn &&
                            getCardActions(gameState, viewerId, viewerField.instanceId)
                              .canActivate
                          ? 'action'
                          : 'none'
                    }
                    onHover={() => inspectCard(viewerField.cardId)}
                    onClick={() => {
                      inspectCard(viewerField.cardId);
                      selectCard(
                        selectedCardId === viewerField.instanceId
                          ? null
                          : viewerField.instanceId,
                      );
                    }}
                  />
                )}
              </ZoneSlot>

              <div
                className="flex-1 grid gap-1.5 sm:gap-2 justify-items-center"
                style={{ gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))` }}
              >
                {slots.map((slot) => {
                  const card = getSlotCard(viewerId, 'MONSTER', slot);
                  const acts =
                    card && isViewerTurn
                      ? getCardActions(gameState, viewerId, card.instanceId)
                      : null;
                  const hasAction =
                    !!acts &&
                    (acts.canAttack || acts.canChangePosition || acts.canFlipSummon);
                  return (
                    <ZoneSlot key={slot} label="MON">
                      {card && (
                        <YugiohCard
                          cardId={card.cardId}
                          faceDown={!card.faceUp}
                          position={card.position}
                          stats={getEffectiveStats(gameState, card.instanceId)}
                          size="sm"
                          badge={!card.faceUp ? 'SET' : card.hasAttacked ? 'ATK✓' : undefined}
                          highlighted={
                            selectedCardId === card.instanceId ||
                            attackingCardId === card.instanceId
                              ? 'selected'
                              : hasAction
                                ? 'action'
                                : 'none'
                          }
                          onHover={() => card.cardId && inspectCard(card.cardId)}
                          onClick={() => handleMonsterClick(card.instanceId, 'VIEWER')}
                        />
                      )}
                    </ZoneSlot>
                  );
                })}
              </div>

              <ZonePile
                label="GY"
                count={gameState.gyOrder[viewerId].length}
                topCardId={
                  gameState.gyOrder[viewerId].length > 0
                    ? gameState.cards[
                        gameState.gyOrder[viewerId][
                          gameState.gyOrder[viewerId].length - 1
                        ]
                      ]?.cardId
                    : undefined
                }
                onClick={() => openZoneViewer({ playerId: viewerId, zone: 'GY' })}
              />
            </div>

            {/* Viewer Spell/Trap Row + Extra + Deck */}
            <div className="flex items-center justify-between gap-1.5 sm:gap-2">
              <ZonePile
                label="EXTRA"
                count={getCardsInZone(gameState, viewerId, 'EXTRA').length}
                onClick={() =>
                  openZoneViewer({ playerId: viewerId, zone: 'EXTRA' })
                }
              />

              <div
                className="flex-1 grid gap-1.5 sm:gap-2 justify-items-center"
                style={{ gridTemplateColumns: `repeat(${slotCount}, minmax(0, 1fr))` }}
              >
                {slots.map((slot) => {
                  const card = getSlotCard(viewerId, 'SPELL_TRAP', slot);
                  const acts =
                    card && isViewerTurn
                      ? getCardActions(gameState, viewerId, card.instanceId)
                      : null;
                  return (
                    <ZoneSlot key={slot} label="S/T">
                      {card && (
                        <YugiohCard
                          cardId={card.cardId}
                          faceDown={!card.faceUp}
                          size="sm"
                          badge={!card.faceUp ? 'SET' : undefined}
                          highlighted={
                            selectedCardId === card.instanceId
                              ? 'selected'
                              : acts?.canActivate
                                ? 'action'
                                : 'none'
                          }
                          onHover={() => card.cardId && inspectCard(card.cardId)}
                          onClick={() => {
                            if (card.cardId) inspectCard(card.cardId);
                            selectCard(
                              selectedCardId === card.instanceId
                                ? null
                                : card.instanceId,
                            );
                          }}
                        />
                      )}
                    </ZoneSlot>
                  );
                })}
              </div>

              <ZonePile
                label="DECK"
                count={gameState.deckOrder[viewerId].length}
                deck
              />
            </div>
          </div>
        </main>

        {/* Floating Card Action Menu (for clicked card in Hand or Field) */}
        <AnimatePresence>
          {selectedInstance && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mx-3 mb-2 max-w-4xl w-full self-center rounded-xl border border-amber-400/40 bg-slate-900/95 px-3.5 py-2.5 shadow-xl flex flex-wrap items-center justify-between gap-2"
            >
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-amber-300 truncate">
                  {getCardDefinition(selectedInstance.cardId).name}
                </div>
                <div className="text-[11px] text-slate-300 line-clamp-1">
                  {getCardDefinition(selectedInstance.cardId).description}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {selectedActions?.canNormalSummon && (
                  <button
                    type="button"
                    onClick={() =>
                      performAction({
                        type: 'NORMAL_SUMMON',
                        playerId: viewerId,
                        cardInstanceId: selectedInstance.instanceId,
                        position: 'ATK',
                        faceUp: true,
                      })
                    }
                    className="rounded-lg bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-black text-slate-950 cursor-pointer"
                  >
                    {selectedActions.tributesNeeded > 0
                      ? `Tribute Summon (${selectedActions.tributesNeeded}★)`
                      : 'Normal Summon'}
                  </button>
                )}

                {selectedActions?.canSetMonster && (
                  <button
                    type="button"
                    onClick={() =>
                      performAction({
                        type: 'NORMAL_SUMMON',
                        playerId: viewerId,
                        cardInstanceId: selectedInstance.instanceId,
                        position: 'DEF',
                        faceUp: false,
                      })
                    }
                    className="rounded-lg bg-slate-700 hover:bg-slate-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    {selectedActions.tributesNeeded > 0
                      ? `Tribute Set (${selectedActions.tributesNeeded}★)`
                      : 'Set (DEF)'}
                  </button>
                )}

                {selectedActions?.canFlipSummon && (
                  <button
                    type="button"
                    onClick={() =>
                      performAction({
                        type: 'FLIP_SUMMON',
                        playerId: viewerId,
                        cardInstanceId: selectedInstance.instanceId,
                      })
                    }
                    className="rounded-lg bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-black text-slate-950 flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Flip Summon
                  </button>
                )}

                {selectedActions?.canChangePosition && (
                  <button
                    type="button"
                    onClick={() =>
                      performAction({
                        type: 'CHANGE_POSITION',
                        playerId: viewerId,
                        cardInstanceId: selectedInstance.instanceId,
                      })
                    }
                    className="rounded-lg bg-indigo-500 hover:bg-indigo-400 px-3 py-1.5 text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    Promeni u {selectedInstance.position === 'ATK' ? 'DEF' : 'ATK'}
                  </button>
                )}

                {selectedActions?.canActivate && (
                  <button
                    type="button"
                    onClick={() =>
                      performAction({
                        type: 'ACTIVATE_CARD',
                        playerId: viewerId,
                        cardInstanceId: selectedInstance.instanceId,
                      })
                    }
                    className="rounded-lg bg-emerald-400 hover:bg-emerald-300 px-3 py-1.5 text-xs font-black text-slate-950 flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Aktiviraj
                  </button>
                )}

                {selectedActions?.canSetSpellTrap && (
                  <button
                    type="button"
                    onClick={() =>
                      performAction({
                        type: 'SET_SPELL_TRAP',
                        playerId: viewerId,
                        cardInstanceId: selectedInstance.instanceId,
                      })
                    }
                    className="rounded-lg bg-slate-700 hover:bg-slate-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Set
                  </button>
                )}

                {selectedActions?.canAttack && (
                  <button
                    type="button"
                    onClick={() =>
                      startAttackSelection(selectedInstance.instanceId)
                    }
                    className="rounded-lg bg-rose-500 hover:bg-rose-400 px-3 py-1.5 text-xs font-black text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    Napadni
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => selectCard(null)}
                  className="rounded-lg bg-white/5 hover:bg-white/10 px-2 py-1.5 text-xs text-slate-400 cursor-pointer"
                >
                  Zatvori
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Viewer Life Bar & Interactive Hand */}
        <footer className="border-t border-amber-500/20 bg-slate-950/90 backdrop-blur-md px-3 py-2.5">
          <div className="max-w-4xl mx-auto space-y-2">
            <PlayerLpBar
              name={viewer.name}
              lp={viewer.lp}
              maxLp={gameState.format.startingLP}
              accent={viewer.accentColor}
              isTurn={gameState.activePlayerId === viewerId}
            />

            <div className="flex items-center justify-center gap-1.5 sm:gap-2.5 overflow-x-auto pb-1 pt-1">
              {viewerHand.map((card) => {
                const acts = isViewerTurn
                  ? getCardActions(gameState, viewerId, card.instanceId)
                  : null;
                const playable =
                  !!acts &&
                  (acts.canNormalSummon ||
                    acts.canSetMonster ||
                    acts.canActivate ||
                    acts.canSetSpellTrap);
                return (
                  <YugiohCard
                    key={card.instanceId}
                    cardId={card.cardId}
                    size="md"
                    highlighted={
                      selectedCardId === card.instanceId
                        ? 'selected'
                        : playable
                          ? 'action'
                          : 'none'
                    }
                    onHover={() => inspectCard(card.cardId)}
                    onClick={() =>
                      selectCard(
                        selectedCardId === card.instanceId
                          ? null
                          : card.instanceId,
                      )
                    }
                  />
                );
              })}
              {viewerHand.length === 0 && (
                <span className="text-xs text-slate-500 py-4">Ruka je prazna</span>
              )}
            </div>
          </div>
        </footer>

        {/* Animated Event Cut-In Banner */}
        <AnimatePresence>
          {activeBanner && (
            <motion.div
              key={activeBanner.id}
              initial={{ opacity: 0, y: -24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -16, scale: 0.95 }}
              className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-40 px-5 py-2.5 rounded-2xl border border-amber-300/50 bg-slate-950/92 shadow-2xl text-center backdrop-blur-md"
            >
              <div className="text-sm sm:text-base font-black tracking-wide text-amber-300">
                {activeBanner.title}
              </div>
              {activeBanner.subtitle && (
                <div className="text-xs text-slate-200 mt-0.5">
                  {activeBanner.subtitle}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Toast */}
        <AnimatePresence>
          {lastError && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xl"
            >
              {lastError}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Victory Overlay */}
        {gameState.winnerId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4">
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-full max-w-md rounded-3xl border border-amber-400/50 bg-slate-900 p-7 text-center shadow-2xl"
            >
              <Crown className="w-12 h-12 text-amber-400 mx-auto mb-3" />
              <div className="text-xs uppercase tracking-widest text-amber-300 font-bold">
                DUEL ZAVRŠEN
              </div>
              <h2 className="text-2xl font-black text-white mt-1">
                {gameState.players[gameState.winnerId].name} je pobedio!
              </h2>
              <p className="text-sm text-slate-300 mt-2">{gameState.winReason}</p>

              <div className="mt-6 flex gap-3 justify-center">
                <button
                  type="button"
                  onClick={() => startDuel({ formatId, mode, humanSide })}
                  className="rounded-xl bg-amber-400 hover:bg-amber-300 px-5 py-2.5 text-sm font-black text-slate-950 cursor-pointer"
                >
                  Revanš
                </button>
                <button
                  type="button"
                  onClick={exitToMenu}
                  className="rounded-xl border border-white/15 bg-slate-800 hover:bg-slate-700 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
                >
                  Glavni meni
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </div>

      {/* Right Desktop Inspector & Log */}
      <CardInspector />

      {/* Modals */}
      <PromptModal />
      <ZoneModal />
    </div>
  );
}

function PlayerLpBar({
  name,
  lp,
  maxLp,
  accent,
  isTurn,
}: {
  name: string;
  lp: number;
  maxLp: number;
  accent: string;
  isTurn: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (lp / maxLp) * 100));
  return (
    <div className="flex-1 min-w-[160px] max-w-sm">
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="font-bold text-white flex items-center gap-1.5">
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: accent }}
          />
          {name}
          {isTurn && (
            <span className="rounded bg-amber-400/20 border border-amber-400/40 px-1.5 py-0.2 text-[9px] text-amber-300 uppercase">
              Turn
            </span>
          )}
        </span>
        <span className="font-mono font-black text-sm text-amber-300">
          {lp} <span className="text-[10px] text-slate-400">LP</span>
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-800 overflow-hidden border border-white/10">
        <motion.div
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.4 }}
          className="h-full rounded-full"
          style={{
            background:
              pct > 40
                ? 'linear-gradient(90deg, #10b981, #34d399)'
                : pct > 20
                  ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                  : 'linear-gradient(90deg, #e11d48, #fb7185)',
          }}
        />
      </div>
    </div>
  );
}

function ZoneSlot({
  label,
  compact = false,
  children,
}: {
  label: string;
  compact?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`relative rounded-lg border border-dashed border-amber-400/20 bg-slate-950/55 flex items-center justify-center ${
        compact
          ? 'w-12 h-18 sm:w-14 sm:h-20'
          : 'w-15 h-21 sm:w-18 sm:h-25'
      }`}
    >
      {!children && (
        <span className="text-[9px] font-bold tracking-widest text-slate-600 select-none">
          {label}
        </span>
      )}
      {children}
    </div>
  );
}

function ZonePile({
  label,
  count,
  deck = false,
  topCardId,
  onClick,
}: {
  label: string;
  count: number;
  deck?: boolean;
  topCardId?: number;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`relative w-12 h-18 sm:w-14 sm:h-20 rounded-lg border flex flex-col items-center justify-center shrink-0 transition ${
        deck
          ? 'card-back-pattern border-amber-600/50 cursor-default'
          : 'border-white/15 bg-slate-950/75 hover:border-amber-400/50 cursor-pointer'
      }`}
    >
      {topCardId ? (
        <div className="absolute inset-0 opacity-65 overflow-hidden rounded-lg pointer-events-none">
          <YugiohCard cardId={topCardId} size="xs" disabled />
        </div>
      ) : null}
      <div className="relative z-10 flex flex-col items-center bg-slate-950/75 rounded px-1.5 py-0.5">
        <span className="text-[8px] font-bold tracking-wider text-slate-300 flex items-center gap-0.5">
          {!deck && <Layers className="w-2.5 h-2.5 text-amber-400" />}
          {label}
        </span>
        <span className="font-mono text-xs font-black text-amber-300">
          {count}
        </span>
      </div>
    </button>
  );
}
