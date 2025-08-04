
import { type GetItinerariesInput, type Itinerary } from '../schema';

export async function getItineraries(input: GetItinerariesInput): Promise<Itinerary[]> {
    // This is a placeholder declaration! Real code should be implemented here.
    // The goal of this handler is fetching all itinerary suggestions for a conversation
    // ordered by day_number for displaying rich content cards in the chat UI.
    return Promise.resolve([]);
}
