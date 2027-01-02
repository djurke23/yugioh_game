export type Era =
  | 'DM'
  | 'GX'
  | '5DS'
  | 'ZEXAL'
  | 'ARCV'
  | 'VRAINS'
  | 'SEVENS'
  | 'GORUSH';

export type CardType = 'MONSTER' | 'SPELL' | 'TRAP';

export type FrameType =
  | 'normal'
  | 'effect'
  | 'fusion'
  | 'ritual'
  | 'synchro'
  | 'xyz'
  | 'pendulum'
  | 'link'
  | 'spell'
  | 'trap';

export type Attribute =
  | 'DARK'
  | 'LIGHT'
  | 'EARTH'
  | 'WATER'
  | 'FIRE'
  | 'WIND'
  | 'DIVINE';

export type SpellSubType =
  | 'Normal'
  | 'Quick-Play'
  | 'Continuous'
  | 'Equip'
  | 'Field'
  | 'Ritual';

export type TrapSubType = 'Normal' | 'Continuous' | 'Counter';

export type MonsterSubType =
  | 'Normal'
  | 'Effect'
  | 'Flip'
  | 'Fusion'
  | 'Ritual'
  | 'Tuner'
  | 'Synchro'
  | 'Xyz'
  | 'Pendulum'
  | 'Link';

export interface CardDefinition {
  /** Official YGOPRODeck passcode */
  id: number;
  name: string;
  era: Era;
  cardType: CardType;
  frameType: FrameType;
  attribute?: Attribute;
  /** Monster Type (Spellcaster, Dragon...) or Spell/Trap subtype label */
  race: string;
  level?: number;
  atk?: number;
  def?: number;
  subtypes?: MonsterSubType[];
  spellType?: SpellSubType;
  trapType?: TrapSubType;
  /** For Fusion Monsters: required card IDs (exact materials) */
  fusionMaterials?: number[];
  /** Future eras: Arc-V / VRAINS */
  pendulumScale?: number;
  linkVal?: number;
  linkMarkers?: string[];
  description: string;
  imageUrl?: string;
  imageUrlFull?: string;
  accentColor?: string;
}

export type CardFinish = 'NORMAL' | 'GLOSSY' | 'ROYAL';

export interface CustomDeck {
  id: string;
  name: string;
  formatId: 'CLASSIC_DM' | 'SPEED_DUEL' | 'RUSH_DUEL';
  character: 'YUGI' | 'KAIBA';
  characterId?: string;
  coverCardId?: number;
  deckBoxColor?: string;
  mainDeck: number[];
  extraDeck: number[];
  sideDeck?: number[];
  updatedAt: number;
}
