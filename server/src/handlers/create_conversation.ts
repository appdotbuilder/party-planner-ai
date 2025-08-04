
import { db } from '../db';
import { conversationsTable } from '../db/schema';
import { type CreateConversationInput, type Conversation } from '../schema';

export const createConversation = async (input: CreateConversationInput): Promise<Conversation> => {
  try {
    // Insert conversation record
    const result = await db.insert(conversationsTable)
      .values({
        party_type: input.party_type || null,
        destination: input.destination || null,
        status: 'active'
      })
      .returning()
      .execute();

    // Convert numeric and JSONB fields to match schema expectations
    const conversation = result[0];
    return {
      ...conversation,
      budget: conversation.budget ? parseFloat(conversation.budget) : null,
      preferences: conversation.preferences as Record<string, any> | null
    };
  } catch (error) {
    console.error('Conversation creation failed:', error);
    throw error;
  }
};
