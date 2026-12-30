import { create } from 'zustand';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { CharacterId, CustomDeck } from '@yugioh/shared';
import { useDeckStore } from './deckStore';
import { useProgressionStore } from './progressionStore';

const CFG_KEY = 'yugioh_dm_supabase_cfg_v1';

interface SupabaseCfg {
  url: string;
  anonKey: string;
}

function loadConfig(): SupabaseCfg {
  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (envUrl && envKey) return { url: envUrl, anonKey: envKey };
  try {
    const raw = localStorage.getItem(CFG_KEY);
    if (raw) return JSON.parse(raw) as SupabaseCfg;
  } catch {
    // ignore
  }
  return { url: '', anonKey: '' };
}

let client: SupabaseClient | null = null;

function getSupabaseClient(cfg: SupabaseCfg): SupabaseClient | null {
  if (!cfg.url.trim() || !cfg.anonKey.trim()) return null;
  if (!client) {
    client = createClient(cfg.url.trim(), cfg.anonKey.trim());
  }
  return client;
}

interface CloudSyncStore {
  supabaseUrl: string;
  supabaseAnonKey: string;
  user: User | null;
  syncing: boolean;
  lastSyncedAt: number | null;
  statusMessage: string | null;

  configure: (url: string, anonKey: string) => void;
  signUp: (email: string, password: string, username?: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  pushToCloud: () => Promise<void>;
  pullFromCloud: () => Promise<void>;
}

const initialCfg = loadConfig();

export const useCloudSyncStore = create<CloudSyncStore>((set, get) => ({
  supabaseUrl: initialCfg.url,
  supabaseAnonKey: initialCfg.anonKey,
  user: null,
  syncing: false,
  lastSyncedAt: null,
  statusMessage: null,

  configure: (url, anonKey) => {
    client = null;
    try {
      localStorage.setItem(CFG_KEY, JSON.stringify({ url, anonKey }));
    } catch {
      // ignore
    }
    set({
      supabaseUrl: url,
      supabaseAnonKey: anonKey,
      statusMessage: 'Supabase konfiguracija sačuvana.',
    });
  },

  signUp: async (email, password, username = 'Duelista') => {
    const sb = getSupabaseClient({
      url: get().supabaseUrl,
      anonKey: get().supabaseAnonKey,
    });
    if (!sb) {
      set({ statusMessage: 'Unesi Supabase URL i Anon Key pre prijave.' });
      return;
    }
    set({ syncing: true, statusMessage: null });
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });
    if (error) {
      set({ syncing: false, statusMessage: `Greška: ${error.message}` });
      return;
    }
    set({
      user: data.user,
      syncing: false,
      statusMessage: 'Nalog kreiran! Sinhronizujem napredak...',
    });
    if (data.user) {
      await get().pushToCloud();
    }
  },

  signIn: async (email, password) => {
    const sb = getSupabaseClient({
      url: get().supabaseUrl,
      anonKey: get().supabaseAnonKey,
    });
    if (!sb) {
      set({ statusMessage: 'Unesi Supabase URL i Anon Key pre prijave.' });
      return;
    }
    set({ syncing: true, statusMessage: null });
    const { data, error } = await sb.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      set({ syncing: false, statusMessage: `Greška: ${error.message}` });
      return;
    }
    set({ user: data.user, syncing: false, statusMessage: 'Uspešno prijavljen!' });
    if (data.user) {
      await get().pullFromCloud();
    }
  },

  signOut: async () => {
    const sb = getSupabaseClient({
      url: get().supabaseUrl,
      anonKey: get().supabaseAnonKey,
    });
    await sb?.auth.signOut();
    set({ user: null, statusMessage: 'Odjavljen sa Cloud naloga.' });
  },

  pushToCloud: async () => {
    const sb = getSupabaseClient({
      url: get().supabaseUrl,
      anonKey: get().supabaseAnonKey,
    });
    const user = get().user;
    if (!sb || !user) return;

    set({ syncing: true });
    const prog = useProgressionStore.getState();
    const decks = useDeckStore.getState().decks;

    const { error } = await sb.from('player_profiles').upsert({
      user_id: user.id,
      username: (user.user_metadata?.username as string) ?? user.email ?? 'Duelista',
      gold: prog.gold,
      gems: prog.gems,
      unlocked_characters: prog.unlockedCharacters,
      character_xp: prog.characterXp,
      cleared_story_stages: prog.clearedStoryStages,
      cleared_conquest_stages: prog.clearedConquestStages,
      owned_cards: prog.ownedCards,
      packs_opened: prog.packsOpened,
      custom_decks: decks,
      wins: prog.wins,
      losses: prog.losses,
      updated_at: new Date().toISOString(),
    });

    set({
      syncing: false,
      lastSyncedAt: error ? get().lastSyncedAt : Date.now(),
      statusMessage: error
        ? `Cloud sync greška: ${error.message}`
        : 'Napredak i špilovi sačuvani u Cloud! ✓',
    });
  },

  pullFromCloud: async () => {
    const sb = getSupabaseClient({
      url: get().supabaseUrl,
      anonKey: get().supabaseAnonKey,
    });
    const user = get().user;
    if (!sb || !user) return;

    set({ syncing: true });
    const { data, error } = await sb
      .from('player_profiles')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      set({ syncing: false, statusMessage: `Cloud greška: ${error.message}` });
      return;
    }

    if (!data) {
      set({ syncing: false });
      await get().pushToCloud();
      return;
    }

    useProgressionStore.getState().hydrateFromCloud({
      gold: data.gold,
      gems: data.gems,
      unlockedCharacters: data.unlocked_characters as CharacterId[],
      characterXp: data.character_xp,
      clearedStoryStages: data.cleared_story_stages,
      clearedConquestStages: data.cleared_conquest_stages,
      ownedCards: data.owned_cards,
      packsOpened: data.packs_opened,
      wins: data.wins ?? 0,
      losses: data.losses ?? 0,
    });

    if (Array.isArray(data.custom_decks)) {
      useDeckStore.getState().replaceAllDecks(data.custom_decks as CustomDeck[]);
    }

    set({
      syncing: false,
      lastSyncedAt: Date.now(),
      statusMessage: 'Cloud podaci učitani na uređaj! ✓',
    });
  },
}));
