import type { GameEvent, GameState, PlayerId, SpellSpeed } from '../types.js';

export type EffectKind =
  | 'ACTIVATION'
  | 'TRIGGER'
  | 'QUICK'
  | 'FLIP'
  | 'CONTINUOUS';

export interface EffectContext {
  state: GameState;
  playerId: PlayerId;
  sourceId: string;
  triggerEvent?: GameEvent;
}

export interface CostSpec {
  type: 'PAY_LP' | 'DISCARD_HAND';
  amount: number;
  title?: string;
  description?: string;
  validCardIds?: string[];
}

export interface TargetSpec {
  min: number;
  max: number;
  title: string;
  description?: string;
  validCardIds: string[];
  /** Auto-select without prompting if true (e.g. Trap Hole auto-targets the summoned monster) */
  autoTargets?: string[];
}

export interface ResolveContext extends EffectContext {
  targetIds: string[];
  extraData?: Record<string, unknown>;
  events: GameEvent[];
}

export interface CardEffectDefinition {
  id: string;
  label: string;
  kind: EffectKind;
  spellSpeed: SpellSpeed;
  /** Event types that can trigger this effect (for Traps / Trigger effects) */
  triggers?: GameEvent['type'][];
  /** Whether the card stays face-up on field after resolution (Field, Equip, Continuous) */
  staysOnField?: boolean;
  /** Stage 1: Check activation legality */
  canActivate: (ctx: EffectContext) => boolean;
  /** Stage 2 (Optional): Pay cost at activation before chaining */
  payCost?: (ctx: EffectContext) => CostSpec | null;
  /** Stage 3 (Optional): Select targets at activation before opponent chains */
  selectTargets?: (ctx: EffectContext) => TargetSpec | null;
  /** Stage 4: Execute effect during LIFO chain resolution */
  resolve: (ctx: ResolveContext) => void;
}

export interface CardScript {
  cardId: number;
  effects: CardEffectDefinition[];
}

const registry = new Map<number, CardScript>();

export function registerCardScript(cardId: number, script: Omit<CardScript, 'cardId'>): void {
  registry.set(cardId, { cardId, ...script });
}

export function getCardScript(cardId: number): CardScript | undefined {
  return registry.get(cardId);
}

export function getCardEffect(
  cardId: number,
  effectId: string,
): CardEffectDefinition | undefined {
  const script = registry.get(cardId);
  if (!script) return undefined;
  return script.effects.find((e) => e.id === effectId);
}

export function getRegisteredCardIds(): number[] {
  return Array.from(registry.keys());
}
