import { create } from 'zustand';

export interface ReplayMoveEntry {
  turn: number;
  text: string;
}

export interface DuelReplayRecord {
  id: string;
  timestamp: number;
  mode: string;
  formatId: string;
  p1Name: string;
  p2Name: string;
  p1CharacterId?: string;
  p2CharacterId?: string;
  p1Lp: number;
  p2Lp: number;
  winnerName: string;
  winReason: string;
  turns: number;
  maxHit: number;
  summons: number;
  spellTraps: number;
  moves: ReplayMoveEntry[];
}

const REPLAY_STORAGE_KEY = 'yugioh_duel_replays_v1';

function loadReplays(): DuelReplayRecord[] {
  try {
    const raw = localStorage.getItem(REPLAY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
  } catch {
    return [];
  }
}

function saveReplays(replays: DuelReplayRecord[]): void {
  try {
    localStorage.setItem(REPLAY_STORAGE_KEY, JSON.stringify(replays.slice(0, 10)));
  } catch {
    // ignore quota errors
  }
}

interface ReplayStore {
  replays: DuelReplayRecord[];
  saveReplay: (record: Omit<DuelReplayRecord, 'id' | 'timestamp'>) => void;
  deleteReplay: (id: string) => void;
  clearReplays: () => void;
}

export const useReplayStore = create<ReplayStore>((set, get) => ({
  replays: loadReplays(),

  saveReplay: (record) => {
    const entry: DuelReplayRecord = {
      ...record,
      id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
    };
    const next = [entry, ...get().replays].slice(0, 10);
    saveReplays(next);
    set({ replays: next });
  },

  deleteReplay: (id) => {
    const next = get().replays.filter((r) => r.id !== id);
    saveReplays(next);
    set({ replays: next });
  },

  clearReplays: () => {
    saveReplays([]);
    set({ replays: [] });
  },
}));
