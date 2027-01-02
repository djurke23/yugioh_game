import {
  getCardDefinition,
  type DuelPuzzleDefinition,
} from '@yugioh/shared';
import type { GameState, PlayerId } from '@yugioh/engine';

export interface BeginnerLesson {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  plainExplanation: string;
  badge: string;
  rewardGold: number;
  rewardGems: number;
  kind: 'PUZZLE' | 'GUIDED_DUEL';
  puzzle?: DuelPuzzleDefinition;
}

export const BEGINNER_LESSONS: BeginnerLesson[] = [
  {
    id: 'beg_1_summon_attack',
    stepNumber: 1,
    title: 'Tvoje prvo Čudovište i Napad',
    subtitle: 'Nauči šta su LP (Životni poeni), ATK i kako da pobediš!',
    plainExplanation:
      'Cilj igre je spustiti protivnikov LP na 0. Čudovišta sa 1–4 zvezdice (★) prizivaš BESPLATNO u Main Fazi, a zatim u Battle Fazi napadaš!',
    badge: 'OSNOVA 1',
    rewardGold: 150,
    rewardGems: 25,
    kind: 'PUZZLE',
    puzzle: {
      id: 'beg_1_summon_attack',
      order: 101,
      title: 'Lekcija 1: Prizovi i Napadni!',
      formatBadge: 'DM Osnove',
      formatId: 'SPEED_DUEL',
      difficulty: 'LAKO',
      playerCharacterId: 'yugi',
      opponentCharacterId: 'joey',
      summary: 'Prizovi Celtic Guardian (1400 ATK) iz ruke i napadni direktno da pobediš!',
      objective: 'Prizovi čudovište → uđi u Battle → napadni direktno (1400 LP → 0)!',
      hint: '1) Dodirni Celtic Guardian u ruci → klikni Summon (ATK). 2) Klikni Battle. 3) Dodirni čudovište na tabli!',
      p1Lp: 4000,
      p2Lp: 1400,
      p1Hand: [91152256], // Celtic Guardian 1400 ATK
      p1FieldMonsters: [],
      p1SpellTraps: [],
      p1ExtraDeck: [],
      p1Gy: [],
      p2FieldMonsters: [],
      p2SpellTraps: [],
      p2Gy: [],
      rewards: { gold: 150, gems: 25 },
    },
  },
  {
    id: 'beg_2_spell_destroy',
    stepNumber: 2,
    title: 'Zelene Magije (Spell) protiv jačeg',
    subtitle: 'Šta kad protivnik ima jače čudovište od tvog?',
    plainExplanation:
      'Zelene karte su Magije (Spell) i rade ODMAH u tvom potezu! Ako je protivnik jači, prvo ga uništi Magijom (Raigeki), pa onda udari direktno!',
    badge: 'OSNOVA 2',
    rewardGold: 180,
    rewardGems: 30,
    kind: 'PUZZLE',
    puzzle: {
      id: 'beg_2_spell_destroy',
      order: 102,
      title: 'Lekcija 2: Magija čisti put!',
      formatBadge: 'DM Osnove',
      formatId: 'SPEED_DUEL',
      difficulty: 'LAKO',
      playerCharacterId: 'yugi',
      opponentCharacterId: 'kaiba',
      summary: 'Protivnik ima Blue-Eyes (3000 ATK)! Aktiviraj Raigeki da ga uništiš, pa napadni sa Battle Ox (1700 ATK).',
      objective: 'Uništi Blue-Eyes sa Raigeki i pobedi direktnim napadom!',
      hint: '1) Dodirni zelenu kartu Raigeki u ruci → Aktiviraj. 2) Prizovi Battle Ox. 3) Uđi u Battle i napadni!',
      p1Lp: 4000,
      p2Lp: 1700,
      p1Hand: [12580477, 5053103], // Raigeki + Battle Ox (1700)
      p1FieldMonsters: [],
      p1SpellTraps: [],
      p1ExtraDeck: [],
      p1Gy: [],
      p2FieldMonsters: [{ cardId: 89631139, position: 'ATK', faceUp: true }], // Blue-Eyes 3000
      p2SpellTraps: [],
      p2Gy: [],
      rewards: { gold: 180, gems: 30 },
    },
  },
  {
    id: 'beg_3_tribute',
    stepNumber: 3,
    title: 'Zvezdice ★ & Tribute Summon',
    subtitle: 'Kako se prizivaju moćni zmajevi i magovi (★5–8)?',
    plainExplanation:
      'Pravilo zvezdica: ★1–4 = bez žrtve. ★5–6 = žrtvuj 1 svoje čudovište sa table. ★7+ = žrtvuj 2. Žrtvuj slabog Kuriboha za moćnog Summoned Skull (2500 ATK)!',
    badge: 'OSNOVA 3',
    rewardGold: 200,
    rewardGems: 35,
    kind: 'PUZZLE',
    puzzle: {
      id: 'beg_3_tribute',
      order: 103,
      title: 'Lekcija 3: Žrtvuj za 2500 ATK!',
      formatBadge: 'DM Osnove',
      formatId: 'SPEED_DUEL',
      difficulty: 'LAKO',
      playerCharacterId: 'yugi',
      opponentCharacterId: 'kaiba',
      summary: 'Žrtvuj 1 čudovište na tabli da prizoveš Summoned Skull (★6, 2500 ATK) i probiješ La Jinn (1800 ATK)!',
      objective: 'Prizovi Summoned Skull i pobedi u Battle fazi!',
      hint: '1) Dodirni Summoned Skull u ruci → Tribute Summon → izaberi svoje čudovište za žrtvu. 2) Battle → napadni La Jinn!',
      p1Lp: 4000,
      p2Lp: 700,
      p1Hand: [70781052], // Summoned Skull 2500
      p1FieldMonsters: [{ cardId: 40640057, position: 'ATK', faceUp: true }], // Kuriboh 300
      p1SpellTraps: [],
      p1ExtraDeck: [],
      p1Gy: [],
      p2FieldMonsters: [{ cardId: 97590747, position: 'ATK', faceUp: true }], // La Jinn 1800 (2500-1800 = 700 lethal!)
      p2SpellTraps: [],
      p2Gy: [],
      rewards: { gold: 200, gems: 35 },
    },
  },
  {
    id: 'beg_4_equip_power',
    stepNumber: 4,
    title: 'Pojačanja, Oživljavanje & Kombo',
    subtitle: 'Vrati kartu iz Groblja (GY) i napravi pobednički kombo!',
    plainExplanation:
      'Uništene karte idu u Groblje (GY), ali nisu zauvek izgubljene! Sa "Monster Reborn" vrati Dark Magician (2500 ATK) na tablu i završi duel!',
    badge: 'OSNOVA 4',
    rewardGold: 220,
    rewardGems: 40,
    kind: 'PUZZLE',
    puzzle: {
      id: 'beg_4_equip_power',
      order: 104,
      title: 'Lekcija 4: Monster Reborn Kombo!',
      formatBadge: 'DM Osnove',
      formatId: 'SPEED_DUEL',
      difficulty: 'LAKO',
      playerCharacterId: 'yugi',
      opponentCharacterId: 'pegasus',
      summary: 'Aktiviraj Monster Reborn da vratiš Dark Magician (2500 ATK) iz Groblja, prizovi još 1 čudovište i završi duel!',
      objective: 'Spusti Pegasusa sa 3500 LP na 0 kombinovanim napadom!',
      hint: '1) Aktiviraj Monster Reborn → izaberi Dark Magician (2500). 2) Prizovi Celtic Guardian (1400). 3) Battle → napadni sa oba!',
      p1Lp: 4000,
      p2Lp: 3500,
      p1Hand: [83764718, 91152256], // Monster Reborn + Celtic Guardian 1400
      p1FieldMonsters: [],
      p1SpellTraps: [],
      p1ExtraDeck: [],
      p1Gy: [46986414], // Dark Magician 2500 in GY!
      p2FieldMonsters: [],
      p2SpellTraps: [],
      p2Gy: [],
      rewards: { gold: 220, gems: 40 },
    },
  },
  {
    id: 'beg_5_first_duel',
    stepNumber: 5,
    title: 'Tvoj prvi pravi Mini-Duel (Sa Trenerom!)',
    subtitle: 'Odigraj kompletan Speed Duel (4000 LP) dok te Yugi vodi korak po korak!',
    plainExplanation:
      'Sada znaš sve osnove! Odigraj pravi duel protiv Joey-a gde će ti Yugi Trener na vrhu ekrana u svakom trenutku šapnuti najbolji sledeći potez.',
    badge: 'FINALE',
    rewardGold: 350,
    rewardGems: 60,
    kind: 'GUIDED_DUEL',
  },
];

const STORAGE_KEY = 'yugioh_beginner_lessons_v1';

export interface BeginnerProgress {
  completedIds: string[];
  graduatedClaimed: boolean;
}

export function loadBeginnerProgress(): BeginnerProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { completedIds: [], graduatedClaimed: false };
    const parsed = JSON.parse(raw) as Partial<BeginnerProgress>;
    return {
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      graduatedClaimed: Boolean(parsed.graduatedClaimed),
    };
  } catch {
    return { completedIds: [], graduatedClaimed: false };
  }
}

export function markBeginnerLessonCompleted(lessonId: string): BeginnerProgress {
  const cur = loadBeginnerProgress();
  if (!cur.completedIds.includes(lessonId)) {
    cur.completedIds = [...cur.completedIds, lessonId];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cur));
    } catch {
      // ignore
    }
  }
  return cur;
}

export function claimBeginnerGraduation(): BeginnerProgress {
  const cur = loadBeginnerProgress();
  cur.graduatedClaimed = true;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cur));
  } catch {
    // ignore
  }
  return cur;
}

/**
 * Real-time plain-Serbian Beginner Coach analyzing the live GameState!
 * Tells complete beginners the exact next tap and explains WHY in friendly terms.
 */
export function getLiveCoachAdvice(
  state: GameState,
  viewerId: PlayerId,
  lessonId?: string | null,
): { emoji: string; title: string; detail: string } {
  if (state.winnerId) {
    return state.winnerId === viewerId
      ? {
          emoji: '🏆',
          title: 'BRAVO! Pobedio si!',
          detail: 'Odlično odigrano — spreman si za sledeću lekciju ili pravi duel!',
        }
      : {
          emoji: '💪',
          title: 'Nema predaje!',
          detail: 'Klikni Ponovo (Rematch) i probaj da prvo očistiš jače protivničke karte!',
        };
  }

  if (state.pendingPrompt) {
    if (state.pendingPrompt.playerId === viewerId) {
      return {
        emoji: '👇',
        title: 'Potrebna je tvoja odluka!',
        detail:
          state.pendingPrompt.description ||
          state.pendingPrompt.title ||
          'Izaberi opciju u iskačućem prozoru ispod.',
      };
    }
    return {
      emoji: '⏳',
      title: 'Protivnik razmišlja...',
      detail: 'Sačekaj sekundu dok protivnik odgovori na tvoj potez.',
    };
  }

  if (state.activePlayerId !== viewerId) {
    return {
      emoji: '👀',
      title: 'Potez protivnika',
      detail: 'Gledaj šta protivnik igra — ako imaš postavljenu roze Zamku (Trap), moći ćeš da ga zaustaviš!',
    };
  }

  const allCards = Object.values(state.cards);
  const myHand = allCards.filter((c) => c.controllerId === viewerId && c.zone === 'HAND');
  const myMonsters = allCards.filter((c) => c.controllerId === viewerId && c.zone === 'MONSTER');
  const oppMonsters = allCards.filter((c) => c.controllerId !== viewerId && c.zone === 'MONSTER');
  const me = state.players[viewerId];

  // Specific lesson hints first for crystal-clear guided learning
  if (lessonId === 'beg_2_spell_destroy') {
    const hasRaigeki = myHand.some((c) => c.cardId === 12580477);
    if (hasRaigeki && state.phase === 'MAIN1') {
      return {
        emoji: '⚡',
        title: 'Korak 1: Aktiviraj zelenu Magiju Raigeki!',
        detail: 'Dodirni zelenu kartu Raigeki u ruci i klikni "Activate" da uništiš protivničkog zmaja (3000 ATK)!',
      };
    }
  }
  if (lessonId === 'beg_4_equip_power') {
    const hasReborn = myHand.some((c) => c.cardId === 83764718);
    if (hasReborn && state.phase === 'MAIN1') {
      return {
        emoji: '✨',
        title: 'Korak 1: Aktiviraj Monster Reborn!',
        detail: 'Dodirni Monster Reborn u ruci i vrati Dark Magician-a (2500 ATK) iz Groblja na tablu!',
      };
    }
  }

  if (state.phase === 'MAIN1' || state.phase === 'MAIN2') {
    // 1. Check useful Spell in hand (Raigeki, Dark Hole, Monster Reborn, Pot of Greed)
    const powerSpell = myHand.find((c) => {
      const d = getCardDefinition(c.cardId);
      return d.cardType === 'SPELL' && [12580477, 83764718, 55144522, 53129443, 4031928].includes(d.id);
    });
    if (powerSpell) {
      const d = getCardDefinition(powerSpell.cardId);
      return {
        emoji: '🟢',
        title: `Aktiviraj Magiju: ${d.name}`,
        detail: 'Dodirni zelenu kartu u ruci i izaberi "Activate" za ogromnu prednost!',
      };
    }

    // 2. Check Normal / Tribute Summon available
    if (!me.normalSummonUsed && myMonsters.length < state.format.monsterZoneCount) {
      const lv4Monster = myHand
        .filter((c) => {
          const d = getCardDefinition(c.cardId);
          return d.cardType === 'MONSTER' && (d.level ?? 4) <= 4;
        })
        .sort((a, b) => (getCardDefinition(b.cardId).atk ?? 0) - (getCardDefinition(a.cardId).atk ?? 0))[0];

      const lv56Monster = myHand.find((c) => {
        const d = getCardDefinition(c.cardId);
        return d.cardType === 'MONSTER' && (d.level ?? 0) >= 5 && (d.level ?? 0) <= 6;
      });

      if (lv56Monster && myMonsters.length >= 1) {
        const d = getCardDefinition(lv56Monster.cardId);
        return {
          emoji: '⭐',
          title: `Tribute Summon: ${d.name} (${d.atk} ATK)!`,
          detail: `Dodirni ${d.name} u ruci → "Tribute Summon" i žrtvuj 1 slabije čudovište sa table!`,
        };
      }

      if (lv4Monster) {
        const d = getCardDefinition(lv4Monster.cardId);
        const oppMaxAtk = Math.max(0, ...oppMonsters.map((m) => getCardDefinition(m.cardId).atk ?? 0));
        if (oppMaxAtk > (d.atk ?? 0) && (d.def ?? 0) >= (d.atk ?? 0)) {
          return {
            emoji: '🛡️',
            title: `Postavi ${d.name} u Odbranu (Set DEF)`,
            detail: `Protivnik ima jače čudovište (${oppMaxAtk} ATK) — dodirni ${d.name} i izaberi "Set (DEF)" da zaštitiš LP!`,
          };
        }
        return {
          emoji: '👆',
          title: `Prizovi ${d.name} (${d.atk ?? 0} ATK)!`,
          detail: 'Dodirni kartu u ruci (ili je prevuci na prazno polje) i klikni "Summon (ATK)"!',
        };
      }
    }

    // 3. Check Trap cards to Set face-down
    const trapCard = myHand.find((c) => getCardDefinition(c.cardId).cardType === 'TRAP');
    const mySt = allCards.filter((c) => c.controllerId === viewerId && c.zone === 'SPELL_TRAP');
    if (trapCard && mySt.length < state.format.spellTrapZoneCount) {
      const d = getCardDefinition(trapCard.cardId);
      return {
        emoji: '🩷',
        title: `Postavi Zamku: ${d.name}`,
        detail: 'Roze karte (Trap) se prvo postavljaju licem nadole ("Set") i aktiviraju se kad te protivnik napadne!',
      };
    }

    // 4. Ready to enter Battle Phase?
    const canAttack =
      state.turnNumber > 1 &&
      state.phase === 'MAIN1' &&
      myMonsters.some((m) => m.faceUp && m.position === 'ATK' && !m.hasAttacked);
    if (canAttack) {
      return {
        emoji: '⚔️',
        title: 'Spremni za napad — klikni "Battle"!',
        detail: 'Dodirni dugme "Battle" (ili prevuci Phase traku nalevo) da napadneš protivnika!',
      };
    }

    return {
      emoji: '✅',
      title: 'Završi potez — klikni "End"!',
      detail: state.turnNumber === 1
        ? 'U 1. potezu igre niko ne može da napada. Klikni "End" da predaš potez protivniku!'
        : 'Odigrao si sve što možeš u ovom potezu — klikni "End"!',
    };
  }

  if (state.phase === 'BATTLE') {
    const readyAttacker = myMonsters.find(
      (m) => m.faceUp && m.position === 'ATK' && !m.hasAttacked,
    );
    if (readyAttacker) {
      const d = getCardDefinition(readyAttacker.cardId);
      return {
        emoji: '🔥',
        title: `Napadni sa ${d.name}!`,
        detail:
          oppMonsters.length === 0
            ? `Protivnik nema čudovišta! Dodirni ${d.name} na tabli za DIREKTAN udarac u LP!`
            : `Dodirni ${d.name} na tabli, pa izaberi protivničko čudovište sa manjim ATK!`,
      };
    }
    return {
      emoji: '✅',
      title: 'Svi napadi su završeni!',
      detail: 'Klikni "End" (ili "MP2") da završiš ovaj potez.',
    };
  }

  return {
    emoji: '✨',
    title: 'Prati tok duela',
    detail: 'Dodirni bilo koju kartu za detaljan opis njenog efekta.',
  };
}
