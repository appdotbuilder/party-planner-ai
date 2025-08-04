
import { db } from '../db';
import { messagesTable } from '../db/schema';
import { type GetMessagesInput, type Message } from '../schema';
import { eq, desc } from 'drizzle-orm';

export async function getMessages(input: GetMessagesInput): Promise<Message[]> {
  try {
    // Build the complete query in one chain to avoid TypeScript issues with conditional query building
    const baseQuery = db.select()
      .from(messagesTable)
      .where(eq(messagesTable.conversation_id, input.conversation_id))
      .orderBy(desc(messagesTable.created_at));

    // Apply pagination by creating a new query chain
    const finalQuery = input.limit !== undefined && input.offset !== undefined
      ? baseQuery.limit(input.limit).offset(input.offset)
      : input.limit !== undefined
      ? baseQuery.limit(input.limit)
      : input.offset !== undefined
      ? baseQuery.offset(input.offset)
      : baseQuery;

    const results = await finalQuery.execute();

    // Return messages with proper type conversion for metadata
    return results.map(message => ({
      ...message,
      metadata: message.metadata as Record<string, any> | null,
      created_at: message.created_at // Already a Date object
    }));
  } catch (error) {
    console.error('Failed to fetch messages:', error);
    throw error;
  }
}
