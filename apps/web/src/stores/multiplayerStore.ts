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
  RoomChatMessage,
  RoomStateDTO,
  UpdateLoadoutPayload,
} from '@yugioh/shared';
import { useDuelStore } from './duelStore';

const SERVER_URL_KEY = 'yugioh_dm_pvp_server_url_v1';

function getDefaultServerUrl(): string {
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

interface MultiplayerStore {
  serverUrl: string;
  connected: boolean;
  connecting: boolean;
  socketId: string | null;
  room: RoomStateDTO | null;
  yourPlayerId: PlayerId | null;
  turnTimeLeft: number | null;
  chat: RoomChatMessage[];
  error: string | null;

  setServerUrl: (url: string) => void;
  connect: () => void;
  disconnect: () => void;
  createRoom: (payload: CreateRoomPayload) => void;
  joinRoom: (payload: JoinRoomPayload) => void;
  updateLoadout: (payload: UpdateLoadoutPayload) => void;
  setReady: (ready: boolean) => void;
  startMatch: () => void;
  sendDuelAction: (action: GameAction) => void;
  surrender: () => void;
  sendChat: (message: string) => void;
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
      reconnectionAttempts: 5,
      timeout: 6000,
    });

    s.on('connect', () => {
      set({ connected: true, connecting: false, socketId: s.id ?? null, error: null });
    });

    s.on('disconnect', () => {
      set({ connected: false, connecting: false, socketId: null });
    });

    s.on('connect_error', () => {
      set({
        connected: false,
        connecting: false,
        error: `Nije moguće povezati se na PvP server (${url}). Proveri da li server radi i da ste na istoj mreži.`,
      });
    });

    s.on('room:state', (room: RoomStateDTO) => {
      const me = room.players.find((p) => p.socketId === s.id);
      set({
        room,
        yourPlayerId: me?.playerId ?? get().yourPlayerId,
        error: null,
      });
    });

    s.on('room:error', ({ message }: { message: string }) => {
      set({ error: message });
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

    s.on(
      'duel:state',
      (payload: {
        state: ProjectedGameState;
        events: GameEvent[];
        yourPlayerId: PlayerId;
        turnTimeLeft: number;
      }) => {
        set({
          yourPlayerId: payload.yourPlayerId,
          turnTimeLeft: payload.turnTimeLeft,
        });
        // Feed server-authoritative projected state straight into DuelStore!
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

  return {
    serverUrl: getDefaultServerUrl(),
    connected: false,
    connecting: false,
    socketId: null,
    room: null,
    yourPlayerId: null,
    turnTimeLeft: null,
    chat: [],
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
      if (socket) {
        socket.disconnect();
        socket = null;
      }
      set({
        connected: false,
        connecting: false,
        socketId: null,
        room: null,
        yourPlayerId: null,
        turnTimeLeft: null,
        chat: [],
      });
    },

    createRoom: (payload) => {
      const s = ensureSocket();
      set({ chat: [], error: null });
      if (s.connected) {
        s.emit('room:create', payload);
      } else {
        s.once('connect', () => s.emit('room:create', payload));
      }
    },

    joinRoom: (payload) => {
      const s = ensureSocket();
      set({ chat: [], error: null });
      if (s.connected) {
        s.emit('room:join', payload);
      } else {
        s.once('connect', () => s.emit('room:join', payload));
      }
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

    sendDuelAction: (action) => {
      socket?.emit('duel:action', { action });
    },

    surrender: () => {
      socket?.emit('duel:surrender');
    },

    sendChat: (message) => {
      socket?.emit('room:chat', { message });
    },

    leaveRoom: () => {
      socket?.emit('room:leave');
      set({ room: null, yourPlayerId: null, turnTimeLeft: null, chat: [] });
    },

    clearError: () => set({ error: null }),
  };
});
