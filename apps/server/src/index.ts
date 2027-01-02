import { createServer } from 'node:http';
import { Server } from 'socket.io';
import type { GameAction } from '@yugioh/engine';
import {
  CreateRoomSchema,
  JoinRoomSchema,
  QuickMatchSchema,
  ReconnectRoomSchema,
  SpectateRoomSchema,
  SwapSideDeckSchema,
  UpdateLoadoutSchema,
} from '@yugioh/shared';
import { RoomManager } from './roomManager.js';

const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? '0.0.0.0';

const httpServer = createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: true,
        service: 'yugioh-duel-arena-pvp',
        reconnectGraceSeconds: 90,
        timestamp: Date.now(),
      }),
    );
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Yu-Gi-Oh! Duel Arena Authoritative PvP Server is running.');
});

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingInterval: 10000,
  pingTimeout: 20000,
});

const manager = new RoomManager();

function emitBroadcasts(
  broadcasts?: ReturnType<RoomManager['applyDuelAction']>['broadcasts'],
) {
  if (!broadcasts) return;
  for (const b of broadcasts) {
    io.to(b.socketId).emit('duel:state', {
      state: b.state,
      events: b.events,
      yourPlayerId: b.playerId,
      isSpectator: Boolean(b.isSpectator),
      turnTimeLeft: b.turnTimeLeft,
    });
  }
}

io.on('connection', (socket) => {
  socket.on('room:create', (rawPayload) => {
    const parsed = CreateRoomSchema.safeParse(rawPayload);
    if (!parsed.success) {
      socket.emit('room:error', {
        message: 'Neispravni podaci za kreiranje sobe.',
      });
      return;
    }
    const { room, sessionToken, error } = manager.createRoom(
      socket.id,
      parsed.data,
    );
    if (error || !room) {
      socket.emit('room:error', {
        message: error ?? 'Greška pri kreiranju sobe.',
      });
      return;
    }
    void socket.join(room.code);
    socket.emit('room:session', { code: room.code, sessionToken });
    io.to(room.code).emit('room:state', manager.toDTO(room));
  });

  socket.on('room:join', (rawPayload) => {
    const parsed = JoinRoomSchema.safeParse(rawPayload);
    if (!parsed.success) {
      socket.emit('room:error', { message: 'Neispravan kod sobe ili podaci.' });
      return;
    }
    const { room, sessionToken, error } = manager.joinRoom(
      socket.id,
      parsed.data,
    );
    if (error || !room) {
      socket.emit('room:error', {
        message: error ?? 'Ulazak u sobu nije uspeo.',
      });
      return;
    }
    void socket.join(room.code);
    socket.emit('room:session', { code: room.code, sessionToken });
    io.to(room.code).emit('room:state', manager.toDTO(room));
  });

  socket.on('room:spectate', (rawPayload) => {
    const parsed = SpectateRoomSchema.safeParse(rawPayload);
    if (!parsed.success) {
      socket.emit('room:error', { message: 'Neispravan kod sobe za gledanje.' });
      return;
    }
    const { room, broadcasts, error } = manager.spectateRoom(
      socket.id,
      parsed.data,
    );
    if (error || !room) {
      socket.emit('room:error', { message: error ?? 'Gledanje nije uspelo.' });
      return;
    }
    void socket.join(room.code);
    io.to(room.code).emit('room:state', manager.toDTO(room));
    emitBroadcasts(broadcasts);
  });

  socket.on('room:side_deck', (rawPayload) => {
    const parsed = SwapSideDeckSchema.safeParse(rawPayload);
    if (!parsed.success) {
      socket.emit('room:error', { message: 'Neispravan Side Deck zahtev.' });
      return;
    }
    const { room, error } = manager.swapSideDeck(socket.id, parsed.data);
    if (error || !room) {
      socket.emit('room:error', { message: error ?? 'Side Deck zamena nije uspela.' });
      return;
    }
    io.to(room.code).emit('room:state', manager.toDTO(room));
  });

  socket.on('room:reconnect', (rawPayload) => {
    const parsed = ReconnectRoomSchema.safeParse(rawPayload);
    if (!parsed.success) {
      socket.emit('room:reconnect_failed', { message: 'Nevažeća sesija.' });
      return;
    }
    const { room, broadcasts, error } = manager.reconnectPlayer(
      socket.id,
      parsed.data,
    );
    if (error || !room) {
      socket.emit('room:reconnect_failed', {
        message: error ?? 'Povratak u sobu nije uspeo.',
      });
      return;
    }
    void socket.join(room.code);
    io.to(room.code).emit('room:state', manager.toDTO(room));
    emitBroadcasts(broadcasts);
  });

  socket.on('queue:join', (rawPayload) => {
    const parsed = QuickMatchSchema.safeParse(rawPayload);
    if (!parsed.success) {
      socket.emit('room:error', { message: 'Neispravni podaci za Quick Match.' });
      return;
    }
    const res = manager.joinQuickMatch(socket.id, parsed.data);
    if (res.error) {
      socket.emit('room:error', { message: res.error });
      return;
    }
    if (res.queued) {
      socket.emit('queue:status', { searching: true, formatId: parsed.data.formatId });
      return;
    }
    if (res.room && res.tokens) {
      for (const t of res.tokens) {
        const s = io.sockets.sockets.get(t.socketId);
        if (s) {
          void s.join(res.room.code);
          s.emit('queue:status', { searching: false });
          s.emit('room:session', {
            code: res.room.code,
            sessionToken: t.sessionToken,
          });
        }
      }
      io.to(res.room.code).emit('room:state', manager.toDTO(res.room));
      emitBroadcasts(res.broadcasts);
    }
  });

  socket.on('queue:leave', () => {
    manager.leaveQueue(socket.id);
    socket.emit('queue:status', { searching: false });
  });

  socket.on('room:update_loadout', (rawPayload) => {
    const parsed = UpdateLoadoutSchema.safeParse(rawPayload);
    if (!parsed.success) {
      socket.emit('room:error', { message: 'Neispravan špil ili lik.' });
      return;
    }
    const { room, error } = manager.updateLoadout(socket.id, parsed.data);
    if (error || !room) {
      socket.emit('room:error', { message: error ?? 'Ažuriranje nije uspelo.' });
      return;
    }
    io.to(room.code).emit('room:state', manager.toDTO(room));
  });

  socket.on('room:set_ready', ({ ready }: { ready: boolean }) => {
    const { room, error } = manager.setReady(socket.id, Boolean(ready));
    if (error || !room) {
      socket.emit('room:error', { message: error ?? 'Greška.' });
      return;
    }
    io.to(room.code).emit('room:state', manager.toDTO(room));
  });

  socket.on('room:start', () => {
    const { room, broadcasts, error } = manager.startMatch(socket.id);
    if (error || !room) {
      socket.emit('room:error', { message: error ?? 'Duel ne može da počne.' });
      return;
    }
    io.to(room.code).emit('room:state', manager.toDTO(room));
    emitBroadcasts(broadcasts);
  });

  socket.on('room:rematch', () => {
    const { room, broadcasts, error } = manager.rematch(socket.id);
    if (error || !room) {
      socket.emit('room:error', { message: error ?? 'Revanš nije uspeo.' });
      return;
    }
    io.to(room.code).emit('room:state', manager.toDTO(room));
    emitBroadcasts(broadcasts);
  });

  socket.on('duel:action', ({ action }: { action: GameAction }) => {
    const { room, broadcasts, error } = manager.applyDuelAction(
      socket.id,
      action,
    );
    if (error) {
      socket.emit('room:error', { message: error });
      return;
    }
    emitBroadcasts(broadcasts);
    if (room && room.status === 'FINISHED') {
      io.to(room.code).emit('room:state', manager.toDTO(room));
    }
  });

  socket.on('duel:surrender', () => {
    const { room, broadcasts } = manager.surrender(socket.id);
    emitBroadcasts(broadcasts);
    if (room) {
      io.to(room.code).emit('room:state', manager.toDTO(room));
    }
  });

  socket.on('room:chat', ({ message }: { message: string }) => {
    const room = manager.getRoomBySocket(socket.id);
    if (!room) return;
    const player = room.players.find((p) => p.socketId === socket.id);
    const spectator = room.spectators.find((sp) => sp.socketId === socket.id);
    const senderName = player?.name ?? (spectator ? `👁️ ${spectator.name}` : null);
    const trimmed = String(message ?? '').trim().slice(0, 200);
    if (!senderName || !trimmed) return;
    io.to(room.code).emit('room:chat', {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sender: senderName,
      message: trimmed,
      timestamp: Date.now(),
    });
  });

  socket.on('room:emote', ({ text }: { text: string }) => {
    const room = manager.getRoomBySocket(socket.id);
    if (!room) return;
    const player = room.players.find((p) => p.socketId === socket.id);
    const trimmed = String(text ?? '').trim().slice(0, 80);
    if (!player || !trimmed) return;
    io.to(room.code).emit('room:emote', {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderName: player.name,
      characterId: player.characterId,
      text: trimmed,
      timestamp: Date.now(),
    });
  });

  socket.on('room:leave', () => {
    const prevRoom = manager.getRoomBySocket(socket.id);
    const { room, broadcasts } = manager.leaveRoom(socket.id, true);
    if (prevRoom) void socket.leave(prevRoom.code);
    emitBroadcasts(broadcasts);
    if (room) {
      io.to(room.code).emit('room:state', manager.toDTO(room));
    }
  });

  socket.on('disconnect', () => {
    const { room, broadcasts } = manager.leaveRoom(socket.id, false);
    emitBroadcasts(broadcasts);
    if (room) {
      io.to(room.code).emit('room:state', manager.toDTO(room));
    }
  });
});

// 1-second authoritative turn, prompt, and 90s reconnect grace timer
setInterval(() => {
  const updates = manager.tickTimers();
  for (const upd of updates) {
    if (upd.roomStateChanged) {
      io.to(upd.room.code).emit('room:state', manager.toDTO(upd.room));
    }
    if (upd.broadcasts) {
      emitBroadcasts(upd.broadcasts);
    } else if (upd.timerUpdate) {
      io.to(upd.room.code).emit('duel:timer', upd.timerUpdate);
    }
  }
}, 1000);

httpServer.listen(PORT, HOST, () => {
  console.log(
    `[Yu-Gi-Oh! PvP Server] Listening on http://${HOST}:${PORT} (health: /health)`,
  );
});
