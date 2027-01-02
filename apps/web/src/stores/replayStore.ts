import { create } from 'zustand';
import type { CreateGameOptions, GameAction } from '@yugioh/engine';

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
  /** Deterministic engine replay payload for live visual Replay Theater playback! */
  initOptions?: CreateGameOptions;
  actions?: GameAction[];
}

const REPLAY_STORAGE_KEY = 'yugioh_duel_replays_v1';

function loadReplays(): DuelReplayRecord[] {
  try {
    const raw = localStorage.getItem(REPLAY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

function saveReplays(replays: DuelReplayRecord[]): void {
  try {
    localStorage.setItem(REPLAY_STORAGE_KEY, JSON.stringify(replays.slice(0, 12)));
  } catch {
    // Fallback without full actions if localStorage quota is tight
    try {
      const slim = replays.slice(0, 8).map((r, i) =>
        i < 4 ? r : { ...r, initOptions: undefined, actions: undefined },
      );
      localStorage.setItem(REPLAY_STORAGE_KEY, JSON.stringify(slim));
    } catch {
      // ignore
    }
  }
}

export function exportReplayCode(record: DuelReplayRecord): string {
  const payload = {
    v: 1,
    mode: record.mode,
    formatId: record.formatId,
    p1Name: record.p1Name,
    p2Name: record.p2Name,
    p1CharacterId: record.p1CharacterId,
    p2CharacterId: record.p2CharacterId,
    p1Lp: record.p1Lp,
    p2Lp: record.p2Lp,
    winnerName: record.winnerName,
    winReason: record.winReason,
    turns: record.turns,
    maxHit: record.maxHit,
    summons: record.summons,
    spellTraps: record.spellTraps,
    moves: record.moves.slice(0, 50),
    initOptions: record.initOptions,
    actions: record.actions,
  };
  return `YGO-REPLAY:${btoa(unescape(encodeURIComponent(JSON.stringify(payload))))}`;
}

export function parseReplayCode(code: string): Omit<DuelReplayRecord, 'id' | 'timestamp'> | null {
  try {
    const clean = code.trim().replace(/^YGO-REPLAY:/, '');
    const decoded = decodeURIComponent(escape(atob(clean)));
    const data = JSON.parse(decoded);
    if (!data || !data.p1Name || !data.p2Name) return null;
    return {
      mode: data.mode ?? 'REPLAY',
      formatId: data.formatId ?? 'CLASSIC_DM',
      p1Name: data.p1Name,
      p2Name: data.p2Name,
      p1CharacterId: data.p1CharacterId,
      p2CharacterId: data.p2CharacterId,
      p1Lp: data.p1Lp ?? 0,
      p2Lp: data.p2Lp ?? 0,
      winnerName: data.winnerName ?? data.p1Name,
      winReason: data.winReason ?? 'Uvezena repriza',
      turns: data.turns ?? 1,
      maxHit: data.maxHit ?? 0,
      summons: data.summons ?? 0,
      spellTraps: data.spellTraps ?? 0,
      moves: Array.isArray(data.moves) ? data.moves : [],
      initOptions: data.initOptions,
      actions: Array.isArray(data.actions) ? data.actions : undefined,
    };
  } catch {
    return null;
  }
}

interface ReplayStore {
  replays: DuelReplayRecord[];
  saveReplay: (record: Omit<DuelReplayRecord, 'id' | 'timestamp'>) => void;
  importReplayCode: (code: string) => DuelReplayRecord | null;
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
    const next = [entry, ...get().replays].slice(0, 12);
    saveReplays(next);
    set({ replays: next });
  },

  importReplayCode: (code) => {
    const parsed = parseReplayCode(code);
    if (!parsed) return null;
    const entry: DuelReplayRecord = {
      ...parsed,
      id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
    };
    const next = [entry, ...get().replays].slice(0, 12);
    saveReplays(next);
    set({ replays: next });
    return entry;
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
