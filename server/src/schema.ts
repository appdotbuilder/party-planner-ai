
import { z } from 'zod';

// Enums
export const partyTypeSchema = z.enum(['bachelor', 'bachelorette']);
export const destinationSchema = z.enum(['bangkok', 'pattaya', 'phuket']);
export const conversationStatusSchema = z.enum(['active', 'completed', 'abandoned']);
export const messageRoleSchema = z.enum(['user', 'assistant', 'system']);

export type PartyType = z.infer<typeof partyTypeSchema>;
export type Destination = z.infer<typeof destinationSchema>;
export type ConversationStatus = z.infer<typeof conversationStatusSchema>;
export type MessageRole = z.infer<typeof messageRoleSchema>;

// Conversation schema
export const conversationSchema = z.object({
  id: z.number(),
  party_type: partyTypeSchema.nullable(),
  destination: destinationSchema.nullable(),
  party_name: z.string().nullable(),
  party_date: z.coerce.date().nullable(),
  end_date: z.coerce.date().nullable(),
  guest_count: z.number().int().nullable(),
  budget: z.number().nullable(),
  theme: z.string().nullable(),
  preferences: z.record(z.any()).nullable(), // JSON object for dynamic preferences
  status: conversationStatusSchema,
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Conversation = z.infer<typeof conversationSchema>;

// Message schema
export const messageSchema = z.object({
  id: z.number(),
  conversation_id: z.number(),
  role: messageRoleSchema,
  content: z.string(),
  metadata: z.record(z.any()).nullable(), // JSON for rich content, typing effects, etc.
  created_at: z.coerce.date()
});

export type Message = z.infer<typeof messageSchema>;

// Itinerary schema
export const itinerarySchema = z.object({
  id: z.number(),
  conversation_id: z.number(),
  title: z.string(),
  description: z.string().nullable(),
  day_number: z.number().int(),
  activities: z.array(z.record(z.any())), // JSON array for activity details with images, etc.
  estimated_cost: z.number().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Itinerary = z.infer<typeof itinerarySchema>;

// Input schemas for creating/updating
export const createConversationInputSchema = z.object({
  party_type: partyTypeSchema.optional(),
  destination: destinationSchema.optional()
});

export type CreateConversationInput = z.infer<typeof createConversationInputSchema>;

export const updateConversationInputSchema = z.object({
  id: z.number(),
  party_type: partyTypeSchema.optional(),
  destination: destinationSchema.optional(),
  party_name: z.string().optional(),
  party_date: z.coerce.date().optional(),
  end_date: z.coerce.date().optional(),
  guest_count: z.number().int().nonnegative().optional(),
  budget: z.number().positive().optional(),
  theme: z.string().optional(),
  preferences: z.record(z.any()).optional(),
  status: conversationStatusSchema.optional()
});

export type UpdateConversationInput = z.infer<typeof updateConversationInputSchema>;

export const createMessageInputSchema = z.object({
  conversation_id: z.number(),
  role: messageRoleSchema,
  content: z.string(),
  metadata: z.record(z.any()).optional()
});

export type CreateMessageInput = z.infer<typeof createMessageInputSchema>;

export const createItineraryInputSchema = z.object({
  conversation_id: z.number(),
  title: z.string(),
  description: z.string().optional(),
  day_number: z.number().int().positive(),
  activities: z.array(z.record(z.any())),
  estimated_cost: z.number().positive().optional()
});

export type CreateItineraryInput = z.infer<typeof createItineraryInputSchema>;

// Query schemas
export const getConversationInputSchema = z.object({
  id: z.number()
});

export type GetConversationInput = z.infer<typeof getConversationInputSchema>;

export const getMessagesInputSchema = z.object({
  conversation_id: z.number(),
  limit: z.number().int().positive().optional(),
  offset: z.number().int().nonnegative().optional()
});

export type GetMessagesInput = z.infer<typeof getMessagesInputSchema>;

export const getItinerariesInputSchema = z.object({
  conversation_id: z.number()
});

export type GetItinerariesInput = z.infer<typeof getItinerariesInputSchema>;
