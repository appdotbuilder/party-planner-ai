
import { db } from '../db';
import { messagesTable, conversationsTable } from '../db/schema';
import { type CreateMessageInput, type Message } from '../schema';
import { eq } from 'drizzle-orm';

export const createMessage = async (input: CreateMessageInput): Promise<Message> => {
  try {
    // Verify conversation exists to prevent foreign key constraint violations
    const conversation = await db.select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, input.conversation_id))
      .execute();

    if (conversation.length === 0) {
      throw new Error(`Conversation with id ${input.conversation_id} not found`);
    }

    // Insert message record
    const result = await db.insert(messagesTable)
      .values({
        conversation_id: input.conversation_id,
        role: input.role,
        content: input.content,
        metadata: input.metadata || null
      })
      .returning()
      .execute();

    // Cast metadata to match expected type
    const message = result[0];
    return {
      ...message,
      metadata: message.metadata as Record<string, any> | null
    };
  } catch (error) {
    console.error('Message creation failed:', error);
    throw error;
  }
};
