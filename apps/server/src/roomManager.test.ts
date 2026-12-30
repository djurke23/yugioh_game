import { describe, expect, it } from 'vitest';
import { getCharacter } from '@yugioh/shared';
import { RoomManager } from './roomManager.js';

describe('Phase 4: Authoritative Multiplayer RoomManager', () => {
  it('creates room, joins via code, starts match, projects hidden info, and blocks spoofed actions', () => {
    const mgr = new RoomManager();
    const yugi = getCharacter('yugi');
    const kaiba = getCharacter('kaiba');

    // 1. Host creates Speed Duel room
    const created = mgr.createRoom('sock_1', {
      playerName: 'Luka',
      formatId: 'SPEED_DUEL',
      characterId: 'yugi',
      skillId: 'destiny_draw',
      deckName: 'Yugi Speed',
      mainDeck: yugi.decks.SPEED_DUEL.mainDeck,
      extraDeck: yugi.decks.SPEED_DUEL.extraDeck,
      turnTimerSeconds: 60,
    });
    expect(created.error).toBeUndefined();
    expect(created.room?.code).toHaveLength(6);

    // 2. Friend joins via room code
    const joined = mgr.joinRoom('sock_2', {
      code: created.room!.code,
      playerName: 'Marko',
      characterId: 'kaiba',
      skillId: 'peak_performance',
      deckName: 'Kaiba Speed',
      mainDeck: kaiba.decks.SPEED_DUEL.mainDeck,
      extraDeck: kaiba.decks.SPEED_DUEL.extraDeck,
    });
    expect(joined.error).toBeUndefined();
    expect(joined.room?.players).toHaveLength(2);

    // 3. Cannot start before P2 is ready
    expect(mgr.startMatch('sock_1').error).toBeDefined();

    // 4. P2 marks ready -> Host starts match
    mgr.setReady('sock_2', true);
    const started = mgr.startMatch('sock_1');
    expect(started.error).toBeUndefined();
    expect(started.broadcasts).toHaveLength(2);

    // 5. Anti-cheat verification: P1's projected state hides ALL of P2's hand cards!
    const p1View = started.broadcasts!.find((b) => b.playerId === 'P1')!.state;
    const p2HandSeenByP1 = Object.values(p1View.cards).filter(
      (c) => c.controllerId === 'P2' && c.zone === 'HAND',
    );
    expect(p2HandSeenByP1).toHaveLength(4);
    expect(p2HandSeenByP1.every((c) => c.hidden && c.cardId === null)).toBe(true);

    // 6. Anti-cheat verification: P2 CANNOT spoof a P1 action!
    const spoofed = mgr.applyDuelAction('sock_2', {
      type: 'CHANGE_PHASE',
      playerId: 'P1',
      nextPhase: 'END',
    });
    expect(spoofed.error).toContain('Zabranjeno');

    // 7. Legitimate P1 END phase advances turn to P2
    const ended = mgr.applyDuelAction('sock_1', {
      type: 'CHANGE_PHASE',
      playerId: 'P1',
      nextPhase: 'END',
    });
    expect(ended.error).toBeUndefined();
    expect(ended.room?.gameState?.activePlayerId).toBe('P2');

    // 8. Surrender declares opponent winner
    const surr = mgr.surrender('sock_2');
    expect(surr.room?.status).toBe('FINISHED');
    expect(surr.room?.gameState?.winnerId).toBe('P1');
  });
});
