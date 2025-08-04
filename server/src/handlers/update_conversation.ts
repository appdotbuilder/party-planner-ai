
import { db } from '../db';
import { conversationsTable } from '../db/schema';
import { type UpdateConversationInput, type Conversation } from '../schema';
import { eq } from 'drizzle-orm';

export const updateConversation = async (input: UpdateConversationInput): Promise<Conversation> => {
  try {
    // First verify the conversation exists
    const existingConversation = await db.select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, input.id))
      .execute();

    if (existingConversation.length === 0) {
      throw new Error(`Conversation with id ${input.id} not found`);
    }

    // Build update object with only provided fields
    const updateData: any = {
      updated_at: new Date()
    };

    if (input.party_type !== undefined) {
      updateData.party_type = input.party_type;
    }
    if (input.destination !== undefined) {
      updateData.destination = input.destination;
    }
    if (input.party_name !== undefined) {
      updateData.party_name = input.party_name;
    }
    if (input.party_date !== undefined) {
      updateData.party_date = input.party_date;
    }
    if (input.end_date !== undefined) {
      updateData.end_date = input.end_date;
    }
    if (input.guest_count !== undefined) {
      updateData.guest_count = input.guest_count;
    }
    if (input.budget !== undefined) {
      updateData.budget = input.budget.toString(); // Convert number to string for numeric column
    }
    if (input.theme !== undefined) {
      updateData.theme = input.theme;
    }
    if (input.preferences !== undefined) {
      updateData.preferences = input.preferences;
    }
    if (input.status !== undefined) {
      updateData.status = input.status;
    }

    // Update the conversation
    const result = await db.update(conversationsTable)
      .set(updateData)
      .where(eq(conversationsTable.id, input.id))
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const conversation = result[0];
    return {
      ...conversation,
      budget: conversation.budget ? parseFloat(conversation.budget) : null,
      preferences: conversation.preferences as Record<string, any> | null
    };
  } catch (error) {
    console.error('Conversation update failed:', error);
    throw error;
  }
};
