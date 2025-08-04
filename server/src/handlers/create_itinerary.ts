
import { db } from '../db';
import { itinerariesTable, conversationsTable } from '../db/schema';
import { type CreateItineraryInput, type Itinerary } from '../schema';
import { eq } from 'drizzle-orm';

export const createItinerary = async (input: CreateItineraryInput): Promise<Itinerary> => {
  try {
    // Verify conversation exists to prevent foreign key constraint violation
    const conversation = await db.select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, input.conversation_id))
      .execute();

    if (conversation.length === 0) {
      throw new Error(`Conversation with id ${input.conversation_id} not found`);
    }

    // Insert itinerary record
    const result = await db.insert(itinerariesTable)
      .values({
        conversation_id: input.conversation_id,
        title: input.title,
        description: input.description || null,
        day_number: input.day_number,
        activities: input.activities,
        estimated_cost: input.estimated_cost ? input.estimated_cost.toString() : null
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers and ensure activities is properly typed
    const itinerary = result[0];
    return {
      ...itinerary,
      activities: itinerary.activities as Record<string, any>[],
      estimated_cost: itinerary.estimated_cost ? parseFloat(itinerary.estimated_cost) : null
    };
  } catch (error) {
    console.error('Itinerary creation failed:', error);
    throw error;
  }
};
