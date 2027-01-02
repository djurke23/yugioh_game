import { z } from 'zod';
import type { CharacterId, SkillId } from '../data/characters.js';
import type { FormatId } from '../types/formats.js';

export type RoomStatus = 'LOBBY' | 'IN_DUEL' | 'FINISHED';
export type MatchType = 'BO1' | 'BO3';

export interface RoomPlayerInfo {
  socketId: string;
  playerId: 'P1' | 'P2';
  name: string;
  characterId: CharacterId;
  skillId: SkillId;
  deckName: string;
  mainDeckCount: number;
  extraDeckCount: number;
  sideDeckCount?: number;
  ready: boolean;
  connected: boolean;
  disconnectSecondsLeft?: number;
}

export interface RoomStateDTO {
  code: string;
  formatId: FormatId;
  matchType: MatchType;
  matchScore: { P1: number; P2: number };
  currentGameNumber: number;
  spectatorCount: number;
  status: RoomStatus;
  hostSocketId: string;
  turnTimerSeconds: number;
  players: RoomPlayerInfo[];
}

export interface RoomChatMessage {
  id: string;
  sender: string;
  message: string;
  timestamp: number;
}

const CharacterEnum = z.enum([
  'yugi',
  'kaiba',
  'joey',
  'mai',
  'pegasus',
  'marik',
  'jaden',
  'zane',
  'yusei',
  'yuma',
  'yuya',
  'yusaku',
  'yuga',
  'yudias',
  'jack',
  'kite',
  'revolver',
  'bakura',
  'dartz',
  'ishizu',
  'jesse',
  'akiza',
  'tea',
  'weevil',
  'rex',
  'mako',
  'keith',
  'odion',
  'paradox',
  'mokuba',
  'espa',
  'tristan',
  'solomon',
  'duke',
  'bonz',
  'arkana',
  'lumis_umbra',
  'rebecca',
]);

const SkillEnum = z.enum([
  'destiny_draw',
  'power_of_dark',
  'peak_performance',
  'beatdown',
  'last_gamble',
  'field_of_warriors',
  'harpies_hunting_ground',
  'aroma_strategy',
  'creator',
  'draw_sense_spell',
  'shadow_game',
  'power_of_tributed',
  'hero_skyscraper',
  'miracle_draw',
  'cyber_style',
  'fusion_reserve_cyber',
  'mark_of_the_dragon',
  'tuning_accel',
  'zexal_weapon',
  'overlay_network',
  'pendulum_showtime',
  'swing_of_pendulum',
  'storm_access',
  'cynet_field',
  'sevens_road_rush',
  'rush_draw_spirit',
  'galactica_force',
  'velgear_photon_surge',
  'resonator_tuning',
  'king_crimson_burn',
  'photon_shift',
  'galaxy_photon_burst',
  'rokket_launch',
  'borrel_overclock',
  'destiny_board_curse',
  'dark_sanctuary_boost',
  'seal_of_orichalcos_skill',
  'orichalcos_wrath',
  'necrovalley_tomb',
  'millennium_foresight',
  'crystal_transcendence',
  'rainbow_overdrive',
  'black_rose_garden',
  'thorn_bloom_synchro',
  'holy_guard',
  'duel_standby',
  'parasite_infestation',
  'insect_uprising',
  'dinosaur_kingdom',
  'titan_showdown',
  'mythic_depths',
  'menace_from_the_deep',
  'switcheroo',
  'sleight_of_hand',
  'chain_reaction',
  'endless_trap_hell',
  'elements_unite',
  'labyrinth_builder',
  'see_you_later',
  'monstermorph_evolution',
  'cyber_energy_shock',
  'psychic_onslaught',
  'super_strength',
  'battleguard_echo',
  'grandpas_cards',
  'ancient_rules_skill',
  'dice_dimension',
  'summon_dice',
  'straight_to_the_grave',
  'posthumous_army',
  'trick_up_the_sleeve',
  'master_of_magicians',
  'light_and_dark',
  'masked_tribute',
  'child_prodigy',
  'emerald_cure',
]);

export const CreateRoomSchema = z.object({
  sessionToken: z.string().min(6).max(64).optional(),
  playerName: z.string().trim().min(1).max(24),
  formatId: z.enum(['CLASSIC_DM', 'SPEED_DUEL', 'RUSH_DUEL']),
  matchType: z.enum(['BO1', 'BO3']).optional(),
  characterId: CharacterEnum,
  skillId: SkillEnum,
  deckName: z.string().trim().min(1).max(40),
  mainDeck: z.array(z.number().int()).min(20).max(60),
  extraDeck: z.array(z.number().int()).max(15),
  sideDeck: z.array(z.number().int()).max(15).optional(),
  turnTimerSeconds: z.number().int().min(30).max(180).optional(),
});

export const JoinRoomSchema = CreateRoomSchema.omit({
  formatId: true,
  matchType: true,
  turnTimerSeconds: true,
}).extend({
  code: z.string().trim().min(4).max(12),
});

export const SpectateRoomSchema = z.object({
  code: z.string().trim().min(4).max(12),
  spectatorName: z.string().trim().min(1).max(24),
});

export const SwapSideDeckSchema = z.object({
  mainDeck: z.array(z.number().int()).min(20).max(60),
  extraDeck: z.array(z.number().int()).max(15),
  sideDeck: z.array(z.number().int()).max(15),
});

export const ReconnectRoomSchema = z.object({
  code: z.string().trim().min(4).max(12),
  sessionToken: z.string().min(6).max(64),
});

export const QuickMatchSchema = CreateRoomSchema;

export const UpdateLoadoutSchema = CreateRoomSchema.omit({
  sessionToken: true,
  playerName: true,
  formatId: true,
  matchType: true,
  turnTimerSeconds: true,
});

export type CreateRoomPayload = z.infer<typeof CreateRoomSchema>;
export type JoinRoomPayload = z.infer<typeof JoinRoomSchema>;
export type SpectateRoomPayload = z.infer<typeof SpectateRoomSchema>;
export type SwapSideDeckPayload = z.infer<typeof SwapSideDeckSchema>;
export type ReconnectRoomPayload = z.infer<typeof ReconnectRoomSchema>;
export type QuickMatchPayload = z.infer<typeof QuickMatchSchema>;
export type UpdateLoadoutPayload = z.infer<typeof UpdateLoadoutSchema>;
