import { z } from 'zod';
import type { CharacterId, SkillId } from '../data/characters.js';
import type { FormatId } from '../types/formats.js';

export type RoomStatus = 'LOBBY' | 'IN_DUEL' | 'FINISHED';

export interface RoomPlayerInfo {
  socketId: string;
  playerId: 'P1' | 'P2';
  name: string;
  characterId: CharacterId;
  skillId: SkillId;
  deckName: string;
  mainDeckCount: number;
  extraDeckCount: number;
  ready: boolean;
}

export interface RoomStateDTO {
  code: string;
  formatId: FormatId;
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

export const CreateRoomSchema = z.object({
  playerName: z.string().trim().min(1).max(24),
  formatId: z.enum(['CLASSIC_DM', 'SPEED_DUEL']),
  characterId: z.enum(['yugi', 'kaiba', 'joey', 'mai', 'pegasus', 'marik']),
  skillId: z.enum([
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
  ]),
  deckName: z.string().trim().min(1).max(40),
  mainDeck: z.array(z.number().int()).min(20).max(60),
  extraDeck: z.array(z.number().int()).max(15),
  turnTimerSeconds: z.number().int().min(30).max(180).optional(),
});

export const JoinRoomSchema = CreateRoomSchema.omit({
  formatId: true,
  turnTimerSeconds: true,
}).extend({
  code: z.string().trim().min(4).max(12),
});

export const UpdateLoadoutSchema = CreateRoomSchema.omit({
  playerName: true,
  formatId: true,
  turnTimerSeconds: true,
});

export type CreateRoomPayload = z.infer<typeof CreateRoomSchema>;
export type JoinRoomPayload = z.infer<typeof JoinRoomSchema>;
export type UpdateLoadoutPayload = z.infer<typeof UpdateLoadoutSchema>;
