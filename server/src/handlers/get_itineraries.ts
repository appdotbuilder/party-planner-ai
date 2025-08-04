
import { db } from '../db';
import { itinerariesTable } from '../db/schema';
import { type GetItinerariesInput, type Itinerary } from '../schema';
import { eq, asc } from 'drizzle-orm';

export const getItineraries = async (input: GetItinerariesInput): Promise<Itinerary[]> => {
  try {
    // Query itineraries for the conversation, ordered by day_number
    const results = await db.select()
      .from(itinerariesTable)
      .where(eq(itinerariesTable.conversation_id, input.conversation_id))
      .orderBy(asc(itinerariesTable.day_number))
      .execute();

    // Convert numeric fields back to numbers and ensure proper types before returning
    return results.map(itinerary => ({
      ...itinerary,
      estimated_cost: itinerary.estimated_cost ? parseFloat(itinerary.estimated_cost) : null,
      activities: itinerary.activities as Record<string, any>[]
    }));
  } catch (error) {
    console.error('Failed to fetch itineraries:', error);
    throw error;
  }
};
