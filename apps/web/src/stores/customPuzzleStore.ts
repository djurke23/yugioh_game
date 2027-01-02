import { create } from 'zustand';
import type { DuelPuzzleDefinition } from '@yugioh/shared';

const STORAGE_KEY = 'yugioh_custom_puzzles_v1';

function loadCustomPuzzles(): DuelPuzzleDefinition[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCustomPuzzles(list: DuelPuzzleDefinition[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 30)));
  } catch {
    // ignore
  }
}

export function exportPuzzleCode(puzzle: DuelPuzzleDefinition): string {
  return `YGO-PUZZLE:${btoa(unescape(encodeURIComponent(JSON.stringify(puzzle))))}`;
}

export function parsePuzzleCode(code: string): DuelPuzzleDefinition | null {
  try {
    const clean = code.trim().replace(/^YGO-PUZZLE:/, '');
    const data = JSON.parse(decodeURIComponent(escape(atob(clean))));
    if (!data || typeof data.title !== 'string' || !Array.isArray(data.p1Hand)) {
      return null;
    }
    return {
      ...data,
      id: `custom_pz_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      order: 99,
      formatBadge: data.formatBadge ?? 'Master',
      difficulty: data.difficulty ?? 'SREDNJE',
      playerCharacterId: data.playerCharacterId ?? 'yugi',
      opponentCharacterId: data.opponentCharacterId ?? 'kaiba',
      summary: data.summary ?? 'Community Duel Puzzle',
      objective: data.objective ?? 'Pobedi protivnika u 1 potezu!',
      hint: data.hint ?? 'Iskoristi sve resurse iz ruke i Extra Deck-a.',
      p1Lp: Number(data.p1Lp) || 4000,
      p2Lp: Number(data.p2Lp) || 3000,
      p1Hand: Array.isArray(data.p1Hand) ? data.p1Hand : [],
      p1FieldMonsters: Array.isArray(data.p1FieldMonsters) ? data.p1FieldMonsters : [],
      p1SpellTraps: Array.isArray(data.p1SpellTraps) ? data.p1SpellTraps : [],
      p1ExtraDeck: Array.isArray(data.p1ExtraDeck) ? data.p1ExtraDeck : [],
      p1Gy: Array.isArray(data.p1Gy) ? data.p1Gy : [],
      p2FieldMonsters: Array.isArray(data.p2FieldMonsters) ? data.p2FieldMonsters : [],
      p2SpellTraps: Array.isArray(data.p2SpellTraps) ? data.p2SpellTraps : [],
      p2Gy: Array.isArray(data.p2Gy) ? data.p2Gy : [],
      rewards: { gold: 150, gems: 15 },
    };
  } catch {
    return null;
  }
}

interface CustomPuzzleStore {
  puzzles: DuelPuzzleDefinition[];
  addPuzzle: (puzzle: DuelPuzzleDefinition) => void;
  importPuzzleCode: (code: string) => DuelPuzzleDefinition | null;
  deletePuzzle: (id: string) => void;
}

export const useCustomPuzzleStore = create<CustomPuzzleStore>((set, get) => ({
  puzzles: loadCustomPuzzles(),

  addPuzzle: (puzzle) => {
    const next = [puzzle, ...get().puzzles.filter((p) => p.id !== puzzle.id)].slice(0, 30);
    saveCustomPuzzles(next);
    set({ puzzles: next });
  },

  importPuzzleCode: (code) => {
    const parsed = parsePuzzleCode(code);
    if (!parsed) return null;
    const next = [parsed, ...get().puzzles].slice(0, 30);
    saveCustomPuzzles(next);
    set({ puzzles: next });
    return parsed;
  },

  deletePuzzle: (id) => {
    const next = get().puzzles.filter((p) => p.id !== id);
    saveCustomPuzzles(next);
    set({ puzzles: next });
  },
}));
