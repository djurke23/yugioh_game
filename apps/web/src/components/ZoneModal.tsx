import { createPortal } from 'react-dom';
import { getCardDefinition } from '@yugioh/shared';
import { getCardsInZone } from '@yugioh/engine';
import { Layers, X } from 'lucide-react';
import { useDuelStore } from '../stores/duelStore';
import { YugiohCard } from './YugiohCard';

export function ZoneModal() {
  const gameState = useDuelStore((s) => s.gameState);
  const zoneViewer = useDuelStore((s) => s.zoneViewer);
  const openZoneViewer = useDuelStore((s) => s.openZoneViewer);
  const inspectCard = useDuelStore((s) => s.inspectCard);

  if (!gameState || !zoneViewer || typeof document === 'undefined') return null;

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
      ? 'GRAVEYARD (GROBLJE)'
      : zoneViewer.zone === 'BANISHED'
        ? 'BANISHED (UKLONJENE)'
        : 'EXTRA DECK (FUSION · SYNCHRO · XYZ · LINK)';

  return createPortal(
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4"
      onClick={() => openZoneViewer(null)}
    >
      <div
        className="w-full max-w-2xl md-panel-gold shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-amber-400/25 bg-slate-950/90">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-amber-400" />
            <div>
              <h3 className="font-display font-bold uppercase tracking-wider text-sm text-amber-300">
                {zoneTitle} — {player.name}
              </h3>
              <p className="text-[10px] font-hud text-slate-400">
                {cards.length} KARATA · ZADRŽI KARTU ZA 3D PREGLED
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openZoneViewer(null)}
            className="ygo-btn-metal border border-white/20 p-1.5 text-slate-200 cursor-pointer"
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
                    <span className="text-[11px] font-display font-bold text-center text-slate-200 leading-tight line-clamp-2">
                      {def.name}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
