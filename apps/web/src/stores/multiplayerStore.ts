import { create } from 'zustand';
import { io, type Socket } from 'socket.io-client';
import type {
  GameAction,
  GameEvent,
  GameState,
  PlayerId,
  ProjectedGameState,
} from '@yugioh/engine';
import type {
  CreateRoomPayload,
  JoinRoomPayload,
  QuickMatchPayload,
  RoomChatMessage,
  RoomStateDTO,
  SpectateRoomPayload,
  SwapSideDeckPayload,
  UpdateLoadoutPayload,
} from '@yugioh/shared';
import { useDuelStore } from './duelStore';

const SERVER_URL_KEY = 'yugioh_dm_pvp_server_url_v1';
const ACTIVE_SESSION_KEY = 'yugioh_dm_active_pvp_session_v1';

interface SavedSession {
  code: string;
  sessionToken: string;
}

function loadSavedSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    return raw ? (JSON.parse(raw) as SavedSession) : null;
  } catch {
    return null;
  }
}

function saveSession(session: SavedSession | null): void {
  try {
    if (!session) localStorage.removeItem(ACTIVE_SESSION_KEY);
    else localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore
  }
}

function getDefaultServerUrl(): string {
  const envUrl = import.meta.env.VITE_PVP_SERVER_URL as string | undefined;
  if (envUrl && envUrl.trim()) return envUrl.trim();
  try {
    const saved = localStorage.getItem(SERVER_URL_KEY);
    if (saved) return saved;
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined') {
    if (window.location.protocol === 'capacitor:') {
      return 'http://192.168.1.84:3001';
    }
    const host = window.location.hostname || 'localhost';
    return `http://${host}:3001`;
  }
  return 'http://localhost:3001';
}

export interface RoomEmote {
  id: string;
  senderName: string;
  characterId: string;
  text: string;
  timestamp: number;
}

interface MultiplayerStore {
  serverUrl: string;
  connected: boolean;
  connecting: boolean;
  searchingQueue: boolean;
  socketId: string | null;
  room: RoomStateDTO | null;
  yourPlayerId: PlayerId | null;
  isSpectator: boolean;
  turnTimeLeft: number | null;
  chat: RoomChatMessage[];
  activeEmote: RoomEmote | null;
  error: string | null;

  setServerUrl: (url: string) => void;
  connect: () => void;
  disconnect: () => void;
  createRoom: (payload: CreateRoomPayload) => void;
  joinRoom: (payload: JoinRoomPayload) => void;
  spectateRoom: (payload: SpectateRoomPayload) => void;
  swapSideDeck: (payload: SwapSideDeckPayload) => void;
  joinQuickMatch: (payload: QuickMatchPayload) => void;
  leaveQuickMatch: () => void;
  updateLoadout: (payload: UpdateLoadoutPayload) => void;
  setReady: (ready: boolean) => void;
  startMatch: () => void;
  requestRematch: () => void;
  sendDuelAction: (action: GameAction) => void;
  surrender: () => void;
  sendChat: (message: string) => void;
  sendEmote: (text: string) => void;
  leaveRoom: () => void;
  clearError: () => void;
}

let socket: Socket | null = null;

export const useMultiplayerStore = create<MultiplayerStore>((set, get) => {
  const ensureSocket = (): Socket => {
    if (socket && socket.connected) return socket;
    if (socket) {
      socket.disconnect();
      socket = null;
    }

    const url = get().serverUrl.trim();
    set({ connecting: true, error: null });

    const s = io(url, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1200,
      timeout: 7000,
    });

    s.on('connect', () => {
      set({
        connected: true,
        connecting: false,
        socketId: s.id ?? null,
        error: null,
      });

      // Automatic 90s mobile reconnect if user locked screen or switched apps!
      const saved = loadSavedSession();
      if (saved) {
        s.emit('room:reconnect', saved);
      }
    });

    s.on('disconnect', () => {
      set({ connected: false, connecting: false, socketId: null });
    });

    s.on('connect_error', () => {
      set({
        connected: false,
        connecting: false,
        searchingQueue: false,
        error: `Nije moguće povezati se na PvP server (${url}). Proveri URL ili mrežu.`,
      });
    });

    s.on('room:session', (session: SavedSession) => {
      saveSession(session);
    });

    s.on('room:reconnect_failed', () => {
      saveSession(null);
    });

    s.on('queue:status', ({ searching }: { searching: boolean }) => {
      set({ searchingQueue: searching });
    });

    s.on('room:state', (room: RoomStateDTO) => {
      const me = room.players.find((p) => p.socketId === s.id);
      if (room.status === 'FINISHED') {
        saveSession(null);
      }
      set({
        room,
        searchingQueue: false,
        yourPlayerId: me?.playerId ?? get().yourPlayerId,
        error: null,
      });
    });

    s.on('room:error', ({ message }: { message: string }) => {
      set({ error: message, searchingQueue: false });
      useDuelStore.setState({ lastError: message });
      setTimeout(() => {
        if (useDuelStore.getState().lastError === message) {
          useDuelStore.setState({ lastError: null });
        }
      }, 3000);
    });

    s.on('room:chat', (msg: RoomChatMessage) => {
      set((st) => ({ chat: [...st.chat, msg].slice(-40) }));
    });

    s.on('room:emote', (emote: RoomEmote) => {
      set({ activeEmote: emote });
      setTimeout(() => {
        if (get().activeEmote?.id === emote.id) {
          set({ activeEmote: null });
        }
      }, 3200);
    });

    s.on(
      'duel:state',
      (payload: {
        state: ProjectedGameState;
        events: GameEvent[];
        yourPlayerId: PlayerId;
        isSpectator?: boolean;
        turnTimeLeft: number;
      }) => {
        set({
          yourPlayerId: payload.yourPlayerId,
          isSpectator: Boolean(payload.isSpectator),
          turnTimeLeft: payload.turnTimeLeft,
        });
        useDuelStore
          .getState()
          .syncOnlineState(
            payload.state as unknown as GameState,
            payload.events,
            payload.yourPlayerId,
            payload.turnTimeLeft,
          );
      },
    );

    s.on('duel:timer', ({ turnTimeLeft }: { turnTimeLeft: number }) => {
      set({ turnTimeLeft });
      useDuelStore.setState({ onlineTurnTimeLeft: turnTimeLeft });
    });

    socket = s;
    return s;
  };

  // On mobile visibility restore (returning from messages / unlock), auto-reconnect if we had an active duel!
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && loadSavedSession()) {
        const s = socket;
        if (!s || !s.connected) {
          ensureSocket();
        } else {
          s.emit('room:reconnect', loadSavedSession());
        }
      }
    });
  }

  return {
    serverUrl: getDefaultServerUrl(),
    connected: false,
    connecting: false,
    searchingQueue: false,
    socketId: null,
    room: null,
    yourPlayerId: null,
    isSpectator: false,
    turnTimeLeft: null,
    chat: [],
    activeEmote: null,
    error: null,

    setServerUrl: (url) => {
      set({ serverUrl: url });
      try {
        localStorage.setItem(SERVER_URL_KEY, url);
      } catch {
        // ignore
      }
    },

    connect: () => {
      ensureSocket();
    },

    disconnect: () => {
      saveSession(null);
      if (socket) {
        socket.disconnect();
        socket = null;
      }
      set({
        connected: false,
        connecting: false,
        searchingQueue: false,
        socketId: null,
        room: null,
        yourPlayerId: null,
        turnTimeLeft: null,
        chat: [],
      });
    },

    createRoom: (payload) => {
      const s = ensureSocket();
      set({ chat: [], error: null, searchingQueue: false });
      if (s.connected) s.emit('room:create', payload);
      else s.once('connect', () => s.emit('room:create', payload));
    },

    joinRoom: (payload) => {
      const s = ensureSocket();
      set({ chat: [], error: null, searchingQueue: false, isSpectator: false });
      if (s.connected) s.emit('room:join', payload);
      else s.once('connect', () => s.emit('room:join', payload));
    },

    spectateRoom: (payload) => {
      const s = ensureSocket();
      set({ chat: [], error: null, searchingQueue: false, isSpectator: true });
      if (s.connected) s.emit('room:spectate', payload);
      else s.once('connect', () => s.emit('room:spectate', payload));
    },

    swapSideDeck: (payload) => {
      socket?.emit('room:side_deck', payload);
    },

    joinQuickMatch: (payload) => {
      const s = ensureSocket();
      set({ chat: [], error: null, searchingQueue: true });
      if (s.connected) s.emit('queue:join', payload);
      else s.once('connect', () => s.emit('queue:join', payload));
    },

    leaveQuickMatch: () => {
      socket?.emit('queue:leave');
      set({ searchingQueue: false });
    },

    updateLoadout: (payload) => {
      socket?.emit('room:update_loadout', payload);
    },

    setReady: (ready) => {
      socket?.emit('room:set_ready', { ready });
    },

    startMatch: () => {
      socket?.emit('room:start');
    },

    requestRematch: () => {
      socket?.emit('room:rematch');
    },

    sendDuelAction: (action) => {
      socket?.emit('duel:action', { action });
    },

    surrender: () => {
      saveSession(null);
      socket?.emit('duel:surrender');
    },

    sendChat: (message) => {
      socket?.emit('room:chat', { message });
    },

    sendEmote: (text) => {
      socket?.emit('room:emote', { text });
    },

    leaveRoom: () => {
      saveSession(null);
      socket?.emit('room:leave');
      set({
        room: null,
        yourPlayerId: null,
        isSpectator: false,
        turnTimeLeft: null,
        searchingQueue: false,
        chat: [],
      });
    },

    clearError: () => set({ error: null }),
  };
});
