import { create } from 'zustand';
import type { EffectiveStats } from '@yugioh/engine';

interface CardZoomState {
  cardId: number | null;
  stats?: EffectiveStats;
  openZoom: (cardId: number, stats?: EffectiveStats) => void;
  closeZoom: () => void;
}

export const useCardZoomStore = create<CardZoomState>((set) => ({
  cardId: null,
  stats: undefined,
  openZoom: (cardId, stats) => set({ cardId, stats }),
  closeZoom: () => set({ cardId: null, stats: undefined }),
}));
