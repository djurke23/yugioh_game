import { getCardDefinition } from '@yugioh/shared';
import { getCardsInZone } from '@yugioh/engine';
import { X } from 'lucide-react';
import { useDuelStore } from '../stores/duelStore';
import { YugiohCard } from './YugiohCard';

export function ZoneModal() {
  const gameState = useDuelStore((s) => s.gameState);
  const zoneViewer = useDuelStore((s) => s.zoneViewer);
  const openZoneViewer = useDuelStore((s) => s.openZoneViewer);
  const inspectCard = useDuelStore((s) => s.inspectCard);

  if (!gameState || !zoneViewer) return null;

  const player = gameState.players[zoneViewer.playerId];
  const cards =
    zoneViewer.zone === 'GY'
      ? [...gameState.gyOrder[zoneViewer.playerId]]
          .reverse()
          .map((id) => gameState.cards[id])
          .filter(Boolean)
      : zoneViewer.zone === 'BANISHED'
        ? getCardsInZone(gameState, zoneViewer.playerId, 'BANISHED')
        : getCardsInZone(gameState, zoneViewer.playerId, 'EXTRA');

  const zoneTitle =
    zoneViewer.zone === 'GY'
      ? 'Graveyard (Groblje)'
      : zoneViewer.zone === 'BANISHED'
        ? 'Banished (Uklonjene karte)'
        : 'Extra Deck (Fusion / Synchro)';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      onClick={() => openZoneViewer(null)}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-white/15 bg-slate-900/95 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-slate-950/60">
          <div>
            <h3 className="font-bold text-sm text-amber-300">
              {zoneTitle} — {player.name}
            </h3>
            <p className="text-xs text-slate-400">{cards.length} karata</p>
          </div>
          <button
            type="button"
            onClick={() => openZoneViewer(null)}
            className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[65vh] overflow-y-auto">
          {cards.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-8">
              Ova zona je trenutno prazna.
            </p>
          ) : (
            <div className="flex flex-wrap gap-4 justify-center">
              {cards.map((c) => {
                const def = getCardDefinition(c.cardId);
                return (
                  <div
                    key={c.instanceId}
                    className="flex flex-col items-center gap-1.5 w-24"
                  >
                    <YugiohCard
                      cardId={c.cardId}
                      size="md"
                      onHover={() => inspectCard(c.cardId)}
                      onClick={() => inspectCard(c.cardId)}
                    />
                    <span className="text-[11px] text-center text-slate-200 leading-tight line-clamp-2">
                      {def.name}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
