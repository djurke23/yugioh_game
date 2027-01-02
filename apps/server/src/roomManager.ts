import { randomUUID } from 'node:crypto';
import {
  createGame,
  dispatchAction,
  getOpponent,
  projectStateForPlayer,
  type GameAction,
  type GameEvent,
  type GameState,
  type PlayerId,
  type ProjectedGameState,
} from '@yugioh/engine';
import {
  getCharacter,
  validateDeck,
  type CreateRoomPayload,
  type FormatId,
  type JoinRoomPayload,
  type MatchType,
  type QuickMatchPayload,
  type ReconnectRoomPayload,
  type RoomPlayerInfo,
  type RoomStateDTO,
  type RoomStatus,
  type SpectateRoomPayload,
  type SwapSideDeckPayload,
  type UpdateLoadoutPayload,
} from '@yugioh/shared';

interface InternalRoomPlayer extends RoomPlayerInfo {
  sessionToken: string;
  mainDeck: number[];
  extraDeck: number[];
  sideDeck: number[];
  disconnectDeadline: number | null;
}

interface InternalSpectator {
  socketId: string;
  name: string;
}

export interface RoomRecord {
  code: string;
  formatId: FormatId;
  matchType: MatchType;
  matchScore: { P1: number; P2: number };
  currentGameNumber: number;
  status: RoomStatus;
  hostSocketId: string;
  turnTimerSeconds: number;
  turnTimeLeft: number;
  lastTimerOwner: PlayerId;
  players: InternalRoomPlayer[];
  spectators: InternalSpectator[];
  gameState: GameState | null;
}

export interface ProjectedBroadcast {
  socketId: string;
  playerId: PlayerId;
  isSpectator?: boolean;
  state: ProjectedGameState;
  events: GameEvent[];
  turnTimeLeft: number;
}

interface QueueEntry {
  socketId: string;
  payload: QuickMatchPayload;
  sessionToken: string;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const RECONNECT_GRACE_MS = 90_000;

function generateRoomCode(existing: Map<string, RoomRecord>): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    if (!existing.has(code)) return code;
  }
  return `DM${Date.now().toString().slice(-4)}`;
}

function sanitizeEventForPlayer(ev: GameEvent, viewerId: PlayerId): GameEvent {
  if (ev.type === 'CARD_DRAWN' && ev.playerId !== viewerId) {
    return { ...ev, cardId: 0 };
  }
  return ev;
}

export class RoomManager {
  private rooms = new Map<string, RoomRecord>();
  private socketToRoom = new Map<string, string>();
  private quickQueue: Record<FormatId, QueueEntry[]> = {
    CLASSIC_DM: [],
    SPEED_DUEL: [],
    RUSH_DUEL: [],
  };

  getRoomByCode(code: string): RoomRecord | undefined {
    return this.rooms.get(code.trim().toUpperCase());
  }

  getRoomBySocket(socketId: string): RoomRecord | undefined {
    const code = this.socketToRoom.get(socketId);
    return code ? this.rooms.get(code) : undefined;
  }

  toDTO(room: RoomRecord, now = Date.now()): RoomStateDTO {
    return {
      code: room.code,
      formatId: room.formatId,
      matchType: room.matchType,
      matchScore: { ...room.matchScore },
      currentGameNumber: room.currentGameNumber,
      spectatorCount: room.spectators.length,
      status: room.status,
      hostSocketId: room.hostSocketId,
      turnTimerSeconds: room.turnTimerSeconds,
      players: room.players.map((p) => ({
        socketId: p.socketId,
        playerId: p.playerId,
        name: p.name,
        characterId: p.characterId,
        skillId: p.skillId,
        deckName: p.deckName,
        mainDeckCount: p.mainDeck.length,
        extraDeckCount: p.extraDeck.length,
        sideDeckCount: p.sideDeck.length,
        ready: p.ready,
        connected: p.connected,
        disconnectSecondsLeft:
          !p.connected && p.disconnectDeadline
            ? Math.max(0, Math.ceil((p.disconnectDeadline - now) / 1000))
            : undefined,
      })),
    };
  }

  createRoom(
    socketId: string,
    payload: CreateRoomPayload,
  ): { room?: RoomRecord; sessionToken?: string; error?: string } {
    this.leaveQueue(socketId);
    this.leaveRoom(socketId, true);

    const deckCheck = validateDeck(
      payload.mainDeck,
      payload.extraDeck,
      payload.formatId,
    );
    if (!deckCheck.valid) {
      return { error: `Nevalidan špil: ${deckCheck.errors[0]}` };
    }

    const code = generateRoomCode(this.rooms);
    const turnTimerSeconds = payload.turnTimerSeconds ?? 90;
    const sessionToken = payload.sessionToken ?? randomUUID();

    const room: RoomRecord = {
      code,
      formatId: payload.formatId,
      matchType: payload.matchType ?? 'BO1',
      matchScore: { P1: 0, P2: 0 },
      currentGameNumber: 1,
      status: 'LOBBY',
      hostSocketId: socketId,
      turnTimerSeconds,
      turnTimeLeft: turnTimerSeconds,
      lastTimerOwner: 'P1',
      players: [
        {
          socketId,
          sessionToken,
          playerId: 'P1',
          name: payload.playerName,
          characterId: payload.characterId,
          skillId: payload.skillId,
          deckName: payload.deckName,
          mainDeck: [...payload.mainDeck],
          extraDeck: [...payload.extraDeck],
          sideDeck: [...(payload.sideDeck ?? [])],
          mainDeckCount: payload.mainDeck.length,
          extraDeckCount: payload.extraDeck.length,
          sideDeckCount: (payload.sideDeck ?? []).length,
          ready: true,
          connected: true,
          disconnectDeadline: null,
        },
      ],
      spectators: [],
      gameState: null,
    };

    this.rooms.set(code, room);
    this.socketToRoom.set(socketId, code);
    return { room, sessionToken };
  }

  joinRoom(
    socketId: string,
    payload: JoinRoomPayload,
  ): { room?: RoomRecord; sessionToken?: string; error?: string } {
    this.leaveQueue(socketId);
    this.leaveRoom(socketId, true);

    const code = payload.code.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { error: `Soba "${code}" ne postoji.` };
    }
    if (room.status !== 'LOBBY') {
      return { error: 'Duel u ovoj sobi je već u toku.' };
    }
    if (room.players.length >= 2) {
      return { error: 'Soba je već puna (2/2 igrača).' };
    }

    const deckCheck = validateDeck(
      payload.mainDeck,
      payload.extraDeck,
      room.formatId,
    );
    if (!deckCheck.valid) {
      return {
        error: `Tvoj špil ne odgovara formatu sobe (${room.formatId === 'CLASSIC_DM' ? 'Classic 40-60' : 'Speed Duel 20-30'}): ${deckCheck.errors[0]}`,
      };
    }

    const sessionToken = payload.sessionToken ?? randomUUID();

    room.players.push({
      socketId,
      sessionToken,
      playerId: 'P2',
      name: payload.playerName,
      characterId: payload.characterId,
      skillId: payload.skillId,
      deckName: payload.deckName,
      mainDeck: [...payload.mainDeck],
      extraDeck: [...payload.extraDeck],
      sideDeck: [...(payload.sideDeck ?? [])],
      mainDeckCount: payload.mainDeck.length,
      extraDeckCount: payload.extraDeck.length,
      sideDeckCount: (payload.sideDeck ?? []).length,
      ready: false,
      connected: true,
      disconnectDeadline: null,
    });

    this.socketToRoom.set(socketId, code);
    return { room, sessionToken };
  }

  /**
   * Spectator Mode: lets additional viewers join any room by code and watch live!
   */
  spectateRoom(
    socketId: string,
    payload: SpectateRoomPayload,
  ): {
    room?: RoomRecord;
    broadcasts?: ProjectedBroadcast[];
    error?: string;
  } {
    this.leaveQueue(socketId);
    this.leaveRoom(socketId, true);

    const code = payload.code.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { error: `Soba "${code}" ne postoji.` };
    }
    if (room.spectators.length >= 12) {
      return { error: 'Maksimalan broj gledalaca (12) je dostignut.' };
    }

    room.spectators.push({
      socketId,
      name: payload.spectatorName,
    });
    this.socketToRoom.set(socketId, code);

    const broadcasts = room.gameState
      ? [
          {
            socketId,
            playerId: 'P1' as PlayerId,
            isSpectator: true,
            state: projectStateForPlayer(room.gameState, 'P1'),
            events: [
              {
                type: 'LOG' as const,
                message: `👁️ Gledalac ${payload.spectatorName} se priključio prenosu uživo!`,
              },
            ],
            turnTimeLeft: room.turnTimeLeft,
          },
        ]
      : undefined;

    return { room, broadcasts };
  }

  /**
   * Best-of-3 Side Deck Swap between games (or in Lobby)!
   */
  swapSideDeck(
    socketId: string,
    payload: SwapSideDeckPayload,
  ): { room?: RoomRecord; error?: string } {
    const room = this.getRoomBySocket(socketId);
    if (!room) return { error: 'Nisi u sobi.' };
    if (room.status === 'IN_DUEL') {
      return { error: 'Side Deck zamena je moguća samo između partija ili u lobiju.' };
    }
    const player = room.players.find((p) => p.socketId === socketId);
    if (!player) return { error: 'Gledaoci ne mogu menjati špil.' };

    const check = validateDeck(payload.mainDeck, payload.extraDeck, room.formatId);
    if (!check.valid) {
      return { error: `Nevalidan špil nakon Side Deck zamene: ${check.errors[0]}` };
    }

    player.mainDeck = [...payload.mainDeck];
    player.extraDeck = [...payload.extraDeck];
    player.sideDeck = [...payload.sideDeck];
    player.mainDeckCount = payload.mainDeck.length;
    player.extraDeckCount = payload.extraDeck.length;
    player.sideDeckCount = payload.sideDeck.length;
    return { room };
  }

  /**
   * Reconnects a dropped mobile/web client back into their active room/duel
   * within the 90-second grace period using their persisted sessionToken!
   */
  reconnectPlayer(
    newSocketId: string,
    payload: ReconnectRoomPayload,
  ): {
    room?: RoomRecord;
    broadcasts?: ProjectedBroadcast[];
    reconnectedName?: string;
    error?: string;
  } {
    const code = payload.code.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { error: 'Soba više nije aktivna.' };
    }

    const player = room.players.find(
      (p) => p.sessionToken === payload.sessionToken,
    );
    if (!player) {
      return { error: 'Nevažeća sesija za ovu sobu.' };
    }

    // Rebind socket mapping
    this.socketToRoom.delete(player.socketId);
    if (room.hostSocketId === player.socketId) {
      room.hostSocketId = newSocketId;
    }
    player.socketId = newSocketId;
    player.connected = true;
    player.disconnectDeadline = null;
    this.socketToRoom.set(newSocketId, code);

    const broadcasts = room.gameState
      ? this.buildProjectedBroadcasts(room, [
          {
            type: 'LOG',
            message: `🔄 ${player.name} se ponovo povezao u duel!`,
          },
        ])
      : undefined;

    return { room, broadcasts, reconnectedName: player.name };
  }

  /**
   * Quick Matchmaking queue: pairs two players searching in the same format
   * into a room and auto-starts the duel immediately!
   */
  joinQuickMatch(
    socketId: string,
    payload: QuickMatchPayload,
  ): {
    queued?: boolean;
    room?: RoomRecord;
    broadcasts?: ProjectedBroadcast[];
    tokens?: { socketId: string; sessionToken: string }[];
    error?: string;
  } {
    this.leaveQueue(socketId);
    this.leaveRoom(socketId, true);

    const deckCheck = validateDeck(
      payload.mainDeck,
      payload.extraDeck,
      payload.formatId,
    );
    if (!deckCheck.valid) {
      return { error: `Nevalidan špil: ${deckCheck.errors[0]}` };
    }

    const sessionToken = payload.sessionToken ?? randomUUID();
    const queue = this.quickQueue[payload.formatId];
    const waiting = queue.shift();

    if (!waiting) {
      queue.push({ socketId, payload, sessionToken });
      return { queued: true };
    }

    // Pair waiting player (P1) + incoming player (P2) and auto-start!
    const created = this.createRoom(waiting.socketId, {
      ...waiting.payload,
      sessionToken: waiting.sessionToken,
    });
    if (created.error || !created.room) {
      return { error: created.error };
    }

    const joined = this.joinRoom(socketId, {
      code: created.room.code,
      ...payload,
      sessionToken,
    });
    if (joined.error || !joined.room) {
      return { error: joined.error };
    }

    this.setReady(socketId, true);
    const started = this.startMatch(waiting.socketId);
    return {
      room: started.room,
      broadcasts: started.broadcasts,
      tokens: [
        { socketId: waiting.socketId, sessionToken: waiting.sessionToken },
        { socketId, sessionToken },
      ],
      error: started.error,
    };
  }

  leaveQueue(socketId: string): void {
    this.quickQueue.CLASSIC_DM = this.quickQueue.CLASSIC_DM.filter(
      (q) => q.socketId !== socketId,
    );
    this.quickQueue.SPEED_DUEL = this.quickQueue.SPEED_DUEL.filter(
      (q) => q.socketId !== socketId,
    );
  }

  updateLoadout(
    socketId: string,
    payload: UpdateLoadoutPayload,
  ): { room?: RoomRecord; error?: string } {
    const room = this.getRoomBySocket(socketId);
    if (!room || room.status !== 'LOBBY') {
      return { error: 'Možeš menjati špil samo u lobiju.' };
    }
    const deckCheck = validateDeck(
      payload.mainDeck,
      payload.extraDeck,
      room.formatId,
    );
    if (!deckCheck.valid) {
      return { error: `Nevalidan špil: ${deckCheck.errors[0]}` };
    }
    const player = room.players.find((p) => p.socketId === socketId);
    if (!player) return { error: 'Nisi član ove sobe.' };

    player.characterId = payload.characterId;
    player.skillId = payload.skillId;
    player.deckName = payload.deckName;
    player.mainDeck = [...payload.mainDeck];
    player.extraDeck = [...payload.extraDeck];
    player.sideDeck = [...(payload.sideDeck ?? player.sideDeck)];
    player.mainDeckCount = payload.mainDeck.length;
    player.extraDeckCount = payload.extraDeck.length;
    player.sideDeckCount = player.sideDeck.length;
    return { room };
  }

  setReady(
    socketId: string,
    ready: boolean,
  ): { room?: RoomRecord; error?: string } {
    const room = this.getRoomBySocket(socketId);
    if (!room || room.status !== 'LOBBY') {
      return { error: 'Soba nije u lobiju.' };
    }
    const player = room.players.find((p) => p.socketId === socketId);
    if (!player) return { error: 'Nisi član ove sobe.' };
    player.ready = ready;
    return { room };
  }

  startMatch(socketId: string): {
    room?: RoomRecord;
    broadcasts?: ProjectedBroadcast[];
    error?: string;
  } {
    const room = this.getRoomBySocket(socketId);
    if (!room) return { error: 'Nisi u sobi.' };
    if (room.hostSocketId !== socketId) {
      return { error: 'Samo kreator sobe može da pokrene duel.' };
    }
    if (room.players.length < 2) {
      return { error: 'Čeka se drugi igrač da se pridruži sobi.' };
    }
    if (!room.players.every((p) => p.ready)) {
      return { error: 'Oba igrača moraju biti spremna (Ready).' };
    }

    const p1 = room.players.find((p) => p.playerId === 'P1')!;
    const p2 = room.players.find((p) => p.playerId === 'P2')!;
    const p1Char = getCharacter(p1.characterId);
    const p2Char = getCharacter(p2.characterId);

    const { state, events } = createGame({
      formatId: room.formatId,
      p1: {
        name: p1.name,
        mainDeck: p1.mainDeck,
        extraDeck: p1.extraDeck,
        accentColor: p1Char.accentColor,
        aceCardId: p1Char.aceCardId,
        portraitUrl: p1Char.portraitUrl,
        characterId: p1.characterId,
        skillId: p1.skillId,
      },
      p2: {
        name: p2.name,
        mainDeck: p2.mainDeck,
        extraDeck: p2.extraDeck,
        accentColor: p2Char.accentColor,
        aceCardId: p2Char.aceCardId,
        portraitUrl: p2Char.portraitUrl,
        characterId: p2.characterId,
        skillId: p2.skillId,
      },
    });

    room.status = 'IN_DUEL';
    room.gameState = state;
    room.turnTimeLeft = room.turnTimerSeconds;
    room.lastTimerOwner = state.activePlayerId;

    return {
      room,
      broadcasts: this.buildProjectedBroadcasts(room, events),
    };
  }

  /** Instant Rematch / Next Game in BO3 inside the same room without re-entering a code! */
  rematch(socketId: string): {
    room?: RoomRecord;
    broadcasts?: ProjectedBroadcast[];
    error?: string;
  } {
    const room = this.getRoomBySocket(socketId);
    if (!room) return { error: 'Nisi u sobi.' };
    if (room.players.length < 2) {
      return { error: 'Protivnik je napustio sobu.' };
    }
    if (room.status !== 'FINISHED') {
      return { error: 'Revanš je moguć tek kada se duel završi.' };
    }
    const bo3Finished =
      room.matchType === 'BO3' &&
      (room.matchScore.P1 >= 2 || room.matchScore.P2 >= 2);
    if (room.matchType === 'BO1' || bo3Finished) {
      room.matchScore = { P1: 0, P2: 0 };
      room.currentGameNumber = 1;
    } else {
      room.currentGameNumber += 1;
    }
    for (const p of room.players) p.ready = true;
    return this.startMatch(room.hostSocketId);
  }

  applyDuelAction(
    socketId: string,
    action: GameAction,
  ): {
    room?: RoomRecord;
    broadcasts?: ProjectedBroadcast[];
    error?: string;
  } {
    const room = this.getRoomBySocket(socketId);
    if (!room || !room.gameState || room.status !== 'IN_DUEL') {
      return { error: 'Nema aktivnog duela u ovoj sobi.' };
    }
    const player = room.players.find((p) => p.socketId === socketId);
    if (!player) return { error: 'Nisi učesnik ovog duela.' };

    if (action.playerId !== player.playerId) {
      return { error: 'Zabranjeno izvršavanje akcija u ime protivnika!' };
    }

    const result = dispatchAction(room.gameState, action);
    if (result.error) {
      return { error: result.error };
    }

    room.gameState = result.state;
    this.syncTurnTimerOwner(room);

    if (room.gameState.winnerId) {
      room.status = 'FINISHED';
      if (room.matchType === 'BO3') {
        room.matchScore[room.gameState.winnerId] += 1;
      }
    }

    return {
      room,
      broadcasts: this.buildProjectedBroadcasts(room, result.events),
    };
  }

  surrender(socketId: string): {
    room?: RoomRecord;
    broadcasts?: ProjectedBroadcast[];
  } {
    const room = this.getRoomBySocket(socketId);
    if (!room || !room.gameState || room.status !== 'IN_DUEL') return {};
    const player = room.players.find((p) => p.socketId === socketId);
    if (!player) return {};

    const winnerId = getOpponent(player.playerId);
    room.gameState.winnerId = winnerId;
    room.gameState.winReason = `${player.name} se predao (Surrender).`;
    room.status = 'FINISHED';
    if (room.matchType === 'BO3') {
      room.matchScore[winnerId] += 1;
    }

    return {
      room,
      broadcasts: this.buildProjectedBroadcasts(room, [
        {
          type: 'GAME_OVER',
          winnerId,
          reason: room.gameState.winReason,
        },
      ]),
    };
  }

  /**
   * Handles both unintentional disconnect (graceful 90s reconnect window in IN_DUEL!)
   * and explicit leave (immediate exit).
   */
  leaveRoom(
    socketId: string,
    explicitLeave = false,
    now = Date.now(),
  ): {
    room?: RoomRecord;
    broadcasts?: ProjectedBroadcast[];
    disconnectedName?: string;
  } {
    this.leaveQueue(socketId);

    const code = this.socketToRoom.get(socketId);
    if (!code) return {};

    const room = this.rooms.get(code);
    if (!room) {
      this.socketToRoom.delete(socketId);
      return {};
    }

    // If a spectator leaves, simply remove them without affecting the duel!
    if (room.spectators.some((sp) => sp.socketId === socketId)) {
      room.spectators = room.spectators.filter((sp) => sp.socketId !== socketId);
      this.socketToRoom.delete(socketId);
      return { room };
    }

    const leaving = room.players.find((p) => p.socketId === socketId);

    // Unintentional disconnect during active duel -> start 90s Reconnect Grace Window!
    if (
      !explicitLeave &&
      leaving &&
      room.status === 'IN_DUEL' &&
      room.gameState &&
      !room.gameState.winnerId
    ) {
      leaving.connected = false;
      leaving.disconnectDeadline = now + RECONNECT_GRACE_MS;
      this.socketToRoom.delete(socketId);

      const broadcasts = this.buildProjectedBroadcasts(room, [
        {
          type: 'LOG',
          message: `⚠️ ${leaving.name} je izgubio vezu — ima 90s za povratak u duel!`,
        },
      ]);
      return { room, broadcasts, disconnectedName: leaving.name };
    }

    this.socketToRoom.delete(socketId);

    let broadcasts: ProjectedBroadcast[] | undefined;
    if (leaving && room.status === 'IN_DUEL' && room.gameState && !room.gameState.winnerId) {
      const winnerId = getOpponent(leaving.playerId);
      room.gameState.winnerId = winnerId;
      room.gameState.winReason = `${leaving.name} je napustio duel.`;
      room.status = 'FINISHED';
      broadcasts = this.buildProjectedBroadcasts(room, [
        {
          type: 'GAME_OVER',
          winnerId,
          reason: room.gameState.winReason,
        },
      ]);
    }

    room.players = room.players.filter((p) => p.socketId !== socketId);

    if (room.players.length === 0) {
      this.rooms.delete(code);
      return {};
    }

    if (room.hostSocketId === socketId) {
      room.hostSocketId = room.players[0].socketId;
      room.players[0].playerId = 'P1';
    }

    return { room, broadcasts };
  }

  tickTimers(now = Date.now()): {
    room: RoomRecord;
    broadcasts?: ProjectedBroadcast[];
    timerUpdate?: { turnTimeLeft: number; activePlayerId: PlayerId };
    roomStateChanged?: boolean;
  }[] {
    const updates: {
      room: RoomRecord;
      broadcasts?: ProjectedBroadcast[];
      timerUpdate?: { turnTimeLeft: number; activePlayerId: PlayerId };
      roomStateChanged?: boolean;
    }[] = [];

    for (const [code, room] of this.rooms.entries()) {
      if (room.status !== 'IN_DUEL' || !room.gameState || room.gameState.winnerId) {
        continue;
      }

      // 1. Check 90s reconnect deadlines first
      const expiredPlayer = room.players.find(
        (p) => !p.connected && p.disconnectDeadline !== null && now >= p.disconnectDeadline,
      );
      if (expiredPlayer) {
        const allDisconnected = room.players.every((p) => !p.connected);
        if (allDisconnected) {
          this.rooms.delete(code);
          continue;
        }
        const winnerId = getOpponent(expiredPlayer.playerId);
        room.gameState.winnerId = winnerId;
        room.gameState.winReason = `${expiredPlayer.name} se nije vratio u duel u roku od 90s.`;
        room.status = 'FINISHED';
        updates.push({
          room,
          roomStateChanged: true,
          broadcasts: this.buildProjectedBroadcasts(room, [
            {
              type: 'GAME_OVER',
              winnerId,
              reason: room.gameState.winReason,
            },
          ]),
        });
        continue;
      }

      // Pause turn countdown while any player is temporarily reconnecting!
      const someoneReconnecting = room.players.some((p) => !p.connected);
      if (someoneReconnecting) {
        updates.push({ room, roomStateChanged: true });
        continue;
      }

      // 2. Normal turn/prompt timer countdown
      const owner = this.getDecisionOwner(room.gameState);
      room.turnTimeLeft = Math.max(0, room.turnTimeLeft - 1);

      if (room.turnTimeLeft > 0) {
        updates.push({
          room,
          timerUpdate: {
            turnTimeLeft: room.turnTimeLeft,
            activePlayerId: owner,
          },
        });
        continue;
      }

      const state = room.gameState;
      let autoAction: GameAction;

      if (state.pendingPrompt) {
        if (state.pendingPrompt.kind === 'CHAIN_RESPONSE') {
          autoAction = {
            type: 'SUBMIT_CHOICE',
            playerId: state.pendingPrompt.playerId,
            promptId: state.pendingPrompt.id,
            chainOptionIndex: null,
          };
        } else {
          const min = state.pendingPrompt.min ?? 1;
          autoAction = {
            type: 'SUBMIT_CHOICE',
            playerId: state.pendingPrompt.playerId,
            promptId: state.pendingPrompt.id,
            selectedCardIds: (state.pendingPrompt.validCardIds ?? []).slice(0, min),
          };
        }
      } else {
        autoAction = {
          type: 'CHANGE_PHASE',
          playerId: state.activePlayerId,
          nextPhase: 'END',
        };
      }

      const res = dispatchAction(state, autoAction);
      if (!res.error) {
        room.gameState = res.state;
        this.syncTurnTimerOwner(room, true);
        if (room.gameState.winnerId) room.status = 'FINISHED';
        updates.push({
          room,
          roomStateChanged: room.status === 'FINISHED',
          broadcasts: this.buildProjectedBroadcasts(room, [
            {
              type: 'LOG',
              message: `⏱ Vreme isteklo — automatski potez za ${state.players[owner].name}.`,
            },
            ...res.events,
          ]),
        });
      }
    }

    return updates;
  }

  private getDecisionOwner(state: GameState): PlayerId {
    return state.pendingPrompt ? state.pendingPrompt.playerId : state.activePlayerId;
  }

  private syncTurnTimerOwner(room: RoomRecord, forceReset = false): void {
    if (!room.gameState) return;
    const owner = this.getDecisionOwner(room.gameState);
    if (forceReset || owner !== room.lastTimerOwner) {
      room.lastTimerOwner = owner;
      room.turnTimeLeft = room.gameState.pendingPrompt
        ? Math.min(35, room.turnTimerSeconds)
        : room.turnTimerSeconds;
    }
  }

  private buildProjectedBroadcasts(
    room: RoomRecord,
    events: GameEvent[],
  ): ProjectedBroadcast[] {
    if (!room.gameState) return [];
    const playerBroadcasts: ProjectedBroadcast[] = room.players
      .filter((p) => p.connected)
      .map((p) => ({
        socketId: p.socketId,
        playerId: p.playerId,
        isSpectator: false,
        state: projectStateForPlayer(room.gameState!, p.playerId),
        events: events.map((ev) => sanitizeEventForPlayer(ev, p.playerId)),
        turnTimeLeft: room.turnTimeLeft,
      }));

    // Broadcast live sanitized state to all connected Spectators!
    const spectatorState = projectStateForPlayer(room.gameState, 'P1');
    const spectatorEvents = events.map((ev) => sanitizeEventForPlayer(ev, 'P1'));
    const spectatorBroadcasts: ProjectedBroadcast[] = room.spectators.map((sp) => ({
      socketId: sp.socketId,
      playerId: 'P1',
      isSpectator: true,
      state: spectatorState,
      events: spectatorEvents,
      turnTimeLeft: room.turnTimeLeft,
    }));

    return [...playerBroadcasts, ...spectatorBroadcasts];
  }
}
