
import { serial, text, pgTable, timestamp, numeric, integer, jsonb, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Enums
export const partyTypeEnum = pgEnum('party_type', ['bachelor', 'bachelorette']);
export const destinationEnum = pgEnum('destination', ['bangkok', 'pattaya', 'phuket']);
export const conversationStatusEnum = pgEnum('conversation_status', ['active', 'completed', 'abandoned']);
export const messageRoleEnum = pgEnum('message_role', ['user', 'assistant', 'system']);

// Conversations table
export const conversationsTable = pgTable('conversations', {
  id: serial('id').primaryKey(),
  party_type: partyTypeEnum('party_type'),
  destination: destinationEnum('destination'),
  party_name: text('party_name'),
  party_date: timestamp('party_date'),
  end_date: timestamp('end_date'),
  guest_count: integer('guest_count'),
  budget: numeric('budget', { precision: 10, scale: 2 }),
  theme: text('theme'),
  preferences: jsonb('preferences'), // JSON object for dynamic preferences
  status: conversationStatusEnum('status').notNull().default('active'),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Messages table
export const messagesTable = pgTable('messages', {
  id: serial('id').primaryKey(),
  conversation_id: integer('conversation_id').notNull().references(() => conversationsTable.id, { onDelete: 'cascade' }),
  role: messageRoleEnum('role').notNull(),
  content: text('content').notNull(),
  metadata: jsonb('metadata'), // JSON for rich content, typing effects, etc.
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Itineraries table
export const itinerariesTable = pgTable('itineraries', {
  id: serial('id').primaryKey(),
  conversation_id: integer('conversation_id').notNull().references(() => conversationsTable.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  description: text('description'),
  day_number: integer('day_number').notNull(),
  activities: jsonb('activities').notNull(), // JSON array for activity details with images, etc.
  estimated_cost: numeric('estimated_cost', { precision: 10, scale: 2 }),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Relations
export const conversationsRelations = relations(conversationsTable, ({ many }) => ({
  messages: many(messagesTable),
  itineraries: many(itinerariesTable)
}));

export const messagesRelations = relations(messagesTable, ({ one }) => ({
  conversation: one(conversationsTable, {
    fields: [messagesTable.conversation_id],
    references: [conversationsTable.id]
  })
}));

export const itinerariesRelations = relations(itinerariesTable, ({ one }) => ({
  conversation: one(conversationsTable, {
    fields: [itinerariesTable.conversation_id],
    references: [conversationsTable.id]
  })
}));

// TypeScript types for the table schemas
export type Conversation = typeof conversationsTable.$inferSelect;
export type NewConversation = typeof conversationsTable.$inferInsert;
export type Message = typeof messagesTable.$inferSelect;
export type NewMessage = typeof messagesTable.$inferInsert;
export type Itinerary = typeof itinerariesTable.$inferSelect;
export type NewItinerary = typeof itinerariesTable.$inferInsert;

// Export all tables and relations for proper query building
export const tables = { 
  conversations: conversationsTable, 
  messages: messagesTable, 
  itineraries: itinerariesTable 
};
