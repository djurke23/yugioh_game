import { describe, expect, it } from 'vitest';
import { getCharacter } from '@yugioh/shared';
import { RECONNECT_GRACE_MS, RoomManager } from './roomManager.js';

describe('Phase 4: Authoritative Multiplayer RoomManager + Reconnect + Quick Match', () => {
  it('creates room, joins via code, protects hidden info, blocks spoofing, and handles 90s reconnect', () => {
    const mgr = new RoomManager();
    const yugi = getCharacter('yugi');
    const kaiba = getCharacter('kaiba');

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
    const code = created.room!.code;

    const joined = mgr.joinRoom('sock_2', {
      code,
      playerName: 'Marko',
      characterId: 'kaiba',
      skillId: 'peak_performance',
      deckName: 'Kaiba Speed',
      mainDeck: kaiba.decks.SPEED_DUEL.mainDeck,
      extraDeck: kaiba.decks.SPEED_DUEL.extraDeck,
    });
    expect(joined.error).toBeUndefined();
    const p2Token = joined.sessionToken!;

    mgr.setReady('sock_2', true);
    const started = mgr.startMatch('sock_1');
    expect(started.error).toBeUndefined();

    // Anti-cheat: P1 cannot see P2's hand
    const p1View = started.broadcasts!.find((b) => b.playerId === 'P1')!.state;
    const p2Hand = Object.values(p1View.cards).filter(
      (c) => c.controllerId === 'P2' && c.zone === 'HAND',
    );
    expect(p2Hand.every((c) => c.hidden && c.cardId === null)).toBe(true);

    // Anti-cheat: P2 cannot spoof P1 action
    expect(
      mgr.applyDuelAction('sock_2', {
        type: 'CHANGE_PHASE',
        playerId: 'P1',
        nextPhase: 'END',
      }).error,
    ).toContain('Zabranjeno');

    // Simulate mobile lock-screen disconnect for P2 -> room stays IN_DUEL for 90s!
    const t0 = 1_000_000;
    const dropped = mgr.leaveRoom('sock_2', false, t0);
    expect(dropped.room?.status).toBe('IN_DUEL');
    expect(dropped.room?.players.find((p) => p.playerId === 'P2')?.connected).toBe(false);

    // Reconnect P2 with a brand-new socketId within 90s!
    const recon = mgr.reconnectPlayer('sock_2_new', { code, sessionToken: p2Token });
    expect(recon.error).toBeUndefined();
    expect(recon.room?.players.find((p) => p.playerId === 'P2')?.connected).toBe(true);
    expect(recon.broadcasts).toHaveLength(2);

    // Now drop again and advance time past 90s -> P1 wins by disconnect timeout!
    mgr.leaveRoom('sock_2_new', false, t0);
    const expired = mgr.tickTimers(t0 + RECONNECT_GRACE_MS + 1000);
    expect(expired[0]?.room.status).toBe('FINISHED');
    expect(expired[0]?.room.gameState?.winnerId).toBe('P1');
  });

  it('pairs two players automatically via Quick Match queue', () => {
    const mgr = new RoomManager();
    const yugi = getCharacter('yugi');
    const jaden = getCharacter('jaden');

    const q1 = mgr.joinQuickMatch('q_sock_1', {
      playerName: 'YugiFan',
      formatId: 'SPEED_DUEL',
      characterId: 'yugi',
      skillId: 'destiny_draw',
      deckName: 'Yugi',
      mainDeck: yugi.decks.SPEED_DUEL.mainDeck,
      extraDeck: yugi.decks.SPEED_DUEL.extraDeck,
    });
    expect(q1.queued).toBe(true);

    const q2 = mgr.joinQuickMatch('q_sock_2', {
      playerName: 'JadenGX',
      formatId: 'SPEED_DUEL',
      characterId: 'jaden',
      skillId: 'hero_skyscraper',
      deckName: 'Jaden GX',
      mainDeck: jaden.decks.SPEED_DUEL.mainDeck,
      extraDeck: jaden.decks.SPEED_DUEL.extraDeck,
    });
    expect(q2.room?.status).toBe('IN_DUEL');
    expect(q2.broadcasts).toHaveLength(2);
  });

  it('supports Spectator Mode, Best-of-3 match scoring, and Side Deck swaps between games', () => {
    const mgr = new RoomManager();
    const yugi = getCharacter('yugi');
    const kaiba = getCharacter('kaiba');

    const created = mgr.createRoom('p1_s', {
      playerName: 'Yugi',
      formatId: 'SPEED_DUEL',
      matchType: 'BO3',
      characterId: 'yugi',
      skillId: 'destiny_draw',
      deckName: 'Yugi BO3',
      mainDeck: yugi.decks.SPEED_DUEL.mainDeck,
      extraDeck: yugi.decks.SPEED_DUEL.extraDeck,
      sideDeck: [12580477, 44095762],
    });
    const code = created.room!.code;

    mgr.joinRoom('p2_s', {
      code,
      playerName: 'Kaiba',
      characterId: 'kaiba',
      skillId: 'peak_performance',
      deckName: 'Kaiba BO3',
      mainDeck: kaiba.decks.SPEED_DUEL.mainDeck,
      extraDeck: kaiba.decks.SPEED_DUEL.extraDeck,
      sideDeck: [5318639],
    });
    mgr.setReady('p2_s', true);
    mgr.startMatch('p1_s');

    // Spectator joins active match and receives live broadcast
    const spec = mgr.spectateRoom('spec_1', { code, spectatorName: 'JoeyWatch' });
    expect(spec.error).toBeUndefined();
    expect(spec.broadcasts).toHaveLength(1);
    expect(spec.broadcasts![0].isSpectator).toBe(true);
    expect(mgr.toDTO(spec.room!).spectatorCount).toBe(1);

    // Spectator cannot perform duel actions
    expect(
      mgr.applyDuelAction('spec_1', {
        type: 'CHANGE_PHASE',
        playerId: 'P1',
        nextPhase: 'END',
      }).error,
    ).toBeDefined();

    // P2 surrenders Game 1 -> BO3 score becomes 1-0 for P1
    const surr = mgr.surrender('p2_s');
    expect(surr.room?.matchScore).toEqual({ P1: 1, P2: 0 });
    expect(surr.broadcasts).toHaveLength(3); // P1 + P2 + Spectator!

    // Side Deck swap between BO3 games!
    const swap = mgr.swapSideDeck('p2_s', {
      mainDeck: kaiba.decks.SPEED_DUEL.mainDeck,
      extraDeck: kaiba.decks.SPEED_DUEL.extraDeck,
      sideDeck: [5318639, 14558127],
    });
    expect(swap.error).toBeUndefined();

    // Rematch advances to Game 2 preserving BO3 score 1-0
    const g2 = mgr.rematch('p1_s');
    expect(g2.error).toBeUndefined();
    expect(g2.room?.currentGameNumber).toBe(2);
    expect(g2.room?.matchScore).toEqual({ P1: 1, P2: 0 });

    // Spectator leaving does not end the match
    mgr.leaveRoom('spec_1', true);
    expect(mgr.getRoomByCode(code)?.status).toBe('IN_DUEL');
    expect(mgr.getRoomByCode(code)?.spectators).toHaveLength(0);
  });
});
