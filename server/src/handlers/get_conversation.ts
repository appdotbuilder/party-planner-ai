
import { db } from '../db';
import { conversationsTable } from '../db/schema';
import { type GetConversationInput, type Conversation } from '../schema';
import { eq } from 'drizzle-orm';

export const getConversation = async (input: GetConversationInput): Promise<Conversation | null> => {
  try {
    const result = await db.select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, input.id))
      .execute();

    if (result.length === 0) {
      return null;
    }

    const conversation = result[0];
    
    // Convert numeric fields back to numbers and handle type conversions
    return {
      ...conversation,
      budget: conversation.budget ? parseFloat(conversation.budget) : null,
      preferences: conversation.preferences as Record<string, any> | null
    };
  } catch (error) {
    console.error('Failed to get conversation:', error);
    throw error;
  }
};
