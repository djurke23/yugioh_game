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
  type RoomPlayerInfo,
  type RoomStateDTO,
  type RoomStatus,
  type UpdateLoadoutPayload,
} from '@yugioh/shared';

interface InternalRoomPlayer extends RoomPlayerInfo {
  mainDeck: number[];
  extraDeck: number[];
}

export interface RoomRecord {
  code: string;
  formatId: FormatId;
  status: RoomStatus;
  hostSocketId: string;
  turnTimerSeconds: number;
  turnTimeLeft: number;
  lastTimerOwner: PlayerId;
  players: InternalRoomPlayer[];
  gameState: GameState | null;
}

export interface ProjectedBroadcast {
  socketId: string;
  playerId: PlayerId;
  state: ProjectedGameState;
  events: GameEvent[];
  turnTimeLeft: number;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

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
  // Mask opponent drawn card ID so anti-cheat holds on events too!
  if (ev.type === 'CARD_DRAWN' && ev.playerId !== viewerId) {
    return { ...ev, cardId: 0 };
  }
  return ev;
}

export class RoomManager {
  private rooms = new Map<string, RoomRecord>();
  private socketToRoom = new Map<string, string>();

  getRoomByCode(code: string): RoomRecord | undefined {
    return this.rooms.get(code.trim().toUpperCase());
  }

  getRoomBySocket(socketId: string): RoomRecord | undefined {
    const code = this.socketToRoom.get(socketId);
    return code ? this.rooms.get(code) : undefined;
  }

  toDTO(room: RoomRecord): RoomStateDTO {
    return {
      code: room.code,
      formatId: room.formatId,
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
        ready: p.ready,
      })),
    };
  }

  createRoom(
    socketId: string,
    payload: CreateRoomPayload,
  ): { room?: RoomRecord; error?: string } {
    this.leaveRoom(socketId);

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

    const room: RoomRecord = {
      code,
      formatId: payload.formatId,
      status: 'LOBBY',
      hostSocketId: socketId,
      turnTimerSeconds,
      turnTimeLeft: turnTimerSeconds,
      lastTimerOwner: 'P1',
      players: [
        {
          socketId,
          playerId: 'P1',
          name: payload.playerName,
          characterId: payload.characterId,
          skillId: payload.skillId,
          deckName: payload.deckName,
          mainDeck: [...payload.mainDeck],
          extraDeck: [...payload.extraDeck],
          mainDeckCount: payload.mainDeck.length,
          extraDeckCount: payload.extraDeck.length,
          ready: true,
        },
      ],
      gameState: null,
    };

    this.rooms.set(code, room);
    this.socketToRoom.set(socketId, code);
    return { room };
  }

  joinRoom(
    socketId: string,
    payload: JoinRoomPayload,
  ): { room?: RoomRecord; error?: string } {
    this.leaveRoom(socketId);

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

    room.players.push({
      socketId,
      playerId: 'P2',
      name: payload.playerName,
      characterId: payload.characterId,
      skillId: payload.skillId,
      deckName: payload.deckName,
      mainDeck: [...payload.mainDeck],
      extraDeck: [...payload.extraDeck],
      mainDeckCount: payload.mainDeck.length,
      extraDeckCount: payload.extraDeck.length,
      ready: false,
    });

    this.socketToRoom.set(socketId, code);
    return { room };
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
    player.mainDeckCount = payload.mainDeck.length;
    player.extraDeckCount = payload.extraDeck.length;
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

    // Authoritative Anti-Cheat: enforce sender identity matches action.playerId!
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

    const events: GameEvent[] = [
      {
        type: 'GAME_OVER',
        winnerId,
        reason: room.gameState.winReason,
      },
    ];

    return {
      room,
      broadcasts: this.buildProjectedBroadcasts(room, events),
    };
  }

  leaveRoom(socketId: string): {
    room?: RoomRecord;
    broadcasts?: ProjectedBroadcast[];
  } {
    const code = this.socketToRoom.get(socketId);
    if (!code) return {};
    this.socketToRoom.delete(socketId);

    const room = this.rooms.get(code);
    if (!room) return {};

    const leaving = room.players.find((p) => p.socketId === socketId);
    let broadcasts: ProjectedBroadcast[] | undefined;

    // If disconnecting mid-duel, declare the remaining player winner!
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

  /**
   * Called every 1 second by the server interval to enforce turn/prompt timers.
   */
  tickTimers(): {
    room: RoomRecord;
    broadcasts?: ProjectedBroadcast[];
    timerUpdate?: { turnTimeLeft: number; activePlayerId: PlayerId };
  }[] {
    const updates: {
      room: RoomRecord;
      broadcasts?: ProjectedBroadcast[];
      timerUpdate?: { turnTimeLeft: number; activePlayerId: PlayerId };
    }[] = [];

    for (const room of this.rooms.values()) {
      if (room.status !== 'IN_DUEL' || !room.gameState || room.gameState.winnerId) {
        continue;
      }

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

      // Timeout reached -> auto-resolve cleanly!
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
    return room.players.map((p) => ({
      socketId: p.socketId,
      playerId: p.playerId,
      state: projectStateForPlayer(room.gameState!, p.playerId),
      events: events.map((ev) => sanitizeEventForPlayer(ev, p.playerId)),
      turnTimeLeft: room.turnTimeLeft,
    }));
  }
}
