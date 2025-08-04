
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { conversationsTable, itinerariesTable } from '../db/schema';
import { type GetItinerariesInput, type CreateConversationInput, type CreateItineraryInput } from '../schema';
import { getItineraries } from '../handlers/get_itineraries';

// Test conversation data
const testConversationInput: CreateConversationInput = {
  party_type: 'bachelor',
  destination: 'bangkok'
};

// Test itinerary data
const createTestItineraryInput = (conversationId: number, dayNumber: number): CreateItineraryInput => ({
  conversation_id: conversationId,
  title: `Day ${dayNumber} - Adventure`,
  description: `Activities for day ${dayNumber}`,
  day_number: dayNumber,
  activities: [
    { 
      name: `Activity ${dayNumber}`, 
      time: '10:00 AM', 
      location: `Location ${dayNumber}`,
      image_url: `https://example.com/image${dayNumber}.jpg`
    }
  ],
  estimated_cost: 100.50 + dayNumber
});

describe('getItineraries', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no itineraries exist', async () => {
    // Create conversation
    const conversation = await db.insert(conversationsTable)
      .values({
        party_type: 'bachelor',
        destination: 'bangkok',
        status: 'active'
      })
      .returning()
      .execute();

    const input: GetItinerariesInput = {
      conversation_id: conversation[0].id
    };

    const result = await getItineraries(input);

    expect(result).toEqual([]);
  });

  it('should return itineraries ordered by day_number', async () => {
    // Create conversation
    const conversation = await db.insert(conversationsTable)
      .values({
        party_type: 'bachelor',
        destination: 'bangkok',
        status: 'active'
      })
      .returning()
      .execute();

    const conversationId = conversation[0].id;

    // Create itineraries in random order (days 3, 1, 2)
    const itinerary3Input = createTestItineraryInput(conversationId, 3);
    const itinerary1Input = createTestItineraryInput(conversationId, 1);
    const itinerary2Input = createTestItineraryInput(conversationId, 2);

    await db.insert(itinerariesTable)
      .values([
        {
          conversation_id: conversationId,
          title: itinerary3Input.title,
          description: itinerary3Input.description,
          day_number: itinerary3Input.day_number,
          activities: itinerary3Input.activities,
          estimated_cost: itinerary3Input.estimated_cost?.toString()
        },
        {
          conversation_id: conversationId,
          title: itinerary1Input.title,
          description: itinerary1Input.description,
          day_number: itinerary1Input.day_number,
          activities: itinerary1Input.activities,
          estimated_cost: itinerary1Input.estimated_cost?.toString()
        },
        {
          conversation_id: conversationId,
          title: itinerary2Input.title,
          description: itinerary2Input.description,
          day_number: itinerary2Input.day_number,
          activities: itinerary2Input.activities,
          estimated_cost: itinerary2Input.estimated_cost?.toString()
        }
      ])
      .execute();

    const input: GetItinerariesInput = {
      conversation_id: conversationId
    };

    const result = await getItineraries(input);

    // Should return 3 itineraries ordered by day_number
    expect(result).toHaveLength(3);
    expect(result[0].day_number).toBe(1);
    expect(result[1].day_number).toBe(2);
    expect(result[2].day_number).toBe(3);

    // Verify field types and content
    expect(result[0].title).toBe('Day 1 - Adventure');
    expect(result[0].description).toBe('Activities for day 1');
    expect(typeof result[0].estimated_cost).toBe('number');
    expect(result[0].estimated_cost).toBe(101.50);
    expect(result[0].activities).toEqual([
      { 
        name: 'Activity 1', 
        time: '10:00 AM', 
        location: 'Location 1',
        image_url: 'https://example.com/image1.jpg'
      }
    ]);
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].updated_at).toBeInstanceOf(Date);
  });

  it('should handle itineraries with null estimated_cost', async () => {
    // Create conversation
    const conversation = await db.insert(conversationsTable)
      .values({
        party_type: 'bachelorette',
        destination: 'phuket',
        status: 'active'
      })
      .returning()
      .execute();

    const conversationId = conversation[0].id;

    // Create itinerary without estimated_cost
    await db.insert(itinerariesTable)
      .values({
        conversation_id: conversationId,
        title: 'Free Activities Day',
        description: 'Budget-friendly activities',
        day_number: 1,
        activities: [{ name: 'Beach walk', time: 'morning' }],
        estimated_cost: null
      })
      .execute();

    const input: GetItinerariesInput = {
      conversation_id: conversationId
    };

    const result = await getItineraries(input);

    expect(result).toHaveLength(1);
    expect(result[0].estimated_cost).toBeNull();
    expect(result[0].title).toBe('Free Activities Day');
  });

  it('should only return itineraries for specified conversation', async () => {
    // Create two conversations
    const conversation1 = await db.insert(conversationsTable)
      .values({
        party_type: 'bachelor',
        destination: 'bangkok',
        status: 'active'
      })
      .returning()
      .execute();

    const conversation2 = await db.insert(conversationsTable)
      .values({
        party_type: 'bachelorette',
        destination: 'pattaya',
        status: 'active'
      })
      .returning()
      .execute();

    // Create itineraries for both conversations
    await db.insert(itinerariesTable)
      .values([
        {
          conversation_id: conversation1[0].id,
          title: 'Conversation 1 Day 1',
          day_number: 1,
          activities: [{ name: 'Activity 1' }]
        },
        {
          conversation_id: conversation2[0].id,
          title: 'Conversation 2 Day 1',
          day_number: 1,
          activities: [{ name: 'Activity 2' }]
        }
      ])
      .execute();

    const input: GetItinerariesInput = {
      conversation_id: conversation1[0].id
    };

    const result = await getItineraries(input);

    // Should only return itinerary for conversation 1
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('Conversation 1 Day 1');
    expect(result[0].conversation_id).toBe(conversation1[0].id);
  });
});
