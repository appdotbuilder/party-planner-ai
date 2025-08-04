
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { itinerariesTable, conversationsTable } from '../db/schema';
import { type CreateItineraryInput } from '../schema';
import { createItinerary } from '../handlers/create_itinerary';
import { eq } from 'drizzle-orm';

describe('createItinerary', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let conversationId: number;

  beforeEach(async () => {
    // Create prerequisite conversation
    const conversation = await db.insert(conversationsTable)
      .values({
        status: 'active'
      })
      .returning()
      .execute();
    
    conversationId = conversation[0].id;
  });

  const testInput = {
    conversation_id: 0, // Will be set in each test
    title: 'Day 1: Arrival in Bangkok',
    description: 'Explore the vibrant streets and temples',
    day_number: 1,
    activities: [
      {
        name: 'Visit Grand Palace',
        description: 'Explore the historic royal palace complex',
        image_url: 'https://example.com/grand-palace.jpg',
        duration: '3 hours',
        cost: 500
      },
      {
        name: 'Khao San Road Night Market',
        description: 'Experience Bangkok nightlife and street food',
        image_url: 'https://example.com/khao-san.jpg',
        duration: '2 hours',
        cost: 1000
      }
    ],
    estimated_cost: 2500.50
  } satisfies CreateItineraryInput;

  it('should create an itinerary', async () => {
    const input = { ...testInput, conversation_id: conversationId };
    const result = await createItinerary(input);

    // Basic field validation
    expect(result.conversation_id).toEqual(conversationId);
    expect(result.title).toEqual('Day 1: Arrival in Bangkok');
    expect(result.description).toEqual('Explore the vibrant streets and temples');
    expect(result.day_number).toEqual(1);
    expect(result.activities).toEqual(testInput.activities);
    expect(result.estimated_cost).toEqual(2500.50);
    expect(typeof result.estimated_cost).toEqual('number');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save itinerary to database', async () => {
    const input = { ...testInput, conversation_id: conversationId };
    const result = await createItinerary(input);

    // Query database to verify storage
    const itineraries = await db.select()
      .from(itinerariesTable)
      .where(eq(itinerariesTable.id, result.id))
      .execute();

    expect(itineraries).toHaveLength(1);
    const savedItinerary = itineraries[0];
    expect(savedItinerary.conversation_id).toEqual(conversationId);
    expect(savedItinerary.title).toEqual('Day 1: Arrival in Bangkok');
    expect(savedItinerary.description).toEqual('Explore the vibrant streets and temples');
    expect(savedItinerary.day_number).toEqual(1);
    expect(savedItinerary.activities).toEqual(testInput.activities);
    expect(parseFloat(savedItinerary.estimated_cost!)).toEqual(2500.50);
    expect(savedItinerary.created_at).toBeInstanceOf(Date);
    expect(savedItinerary.updated_at).toBeInstanceOf(Date);
  });

  it('should handle optional fields correctly', async () => {
    const minimalInput = {
      conversation_id: conversationId,
      title: 'Simple Day Plan',
      day_number: 2,
      activities: [{ name: 'Free time', description: 'Relax at hotel' }]
    } satisfies CreateItineraryInput;

    const result = await createItinerary(minimalInput);

    expect(result.conversation_id).toEqual(conversationId);
    expect(result.title).toEqual('Simple Day Plan');
    expect(result.description).toBeNull();
    expect(result.day_number).toEqual(2);
    expect(result.activities).toEqual([{ name: 'Free time', description: 'Relax at hotel' }]);
    expect(result.estimated_cost).toBeNull();
  });

  it('should throw error when conversation does not exist', async () => {
    const input = { ...testInput, conversation_id: 99999 };

    await expect(createItinerary(input)).rejects.toThrow(/conversation.*not found/i);
  });

  it('should handle complex activity data structures', async () => {
    const complexInput = {
      conversation_id: conversationId,
      title: 'Adventure Day',
      day_number: 3,
      activities: [
        {
          name: 'Muay Thai Training',
          description: 'Learn authentic Thai boxing',
          location: {
            name: 'Rajadamnern Stadium',
            address: '1 Ratchadamnoen Nok Ave, Bangkok',
            coordinates: { lat: 13.7563, lng: 100.5018 }
          },
          pricing: {
            group_rate: 2000,
            individual_rate: 3000,
            includes: ['equipment', 'instructor', 'certificate']
          },
          images: [
            'https://example.com/training1.jpg',
            'https://example.com/training2.jpg'
          ],
          duration_minutes: 120,
          difficulty: 'beginner'
        }
      ],
      estimated_cost: 15000.75
    } satisfies CreateItineraryInput;

    const result = await createItinerary(complexInput);

    expect(result.activities).toEqual(complexInput.activities);
    expect(result.activities[0]['location']['coordinates']['lat']).toEqual(13.7563);
    expect(result.activities[0]['pricing']['includes']).toEqual(['equipment', 'instructor', 'certificate']);
    expect(result.estimated_cost).toEqual(15000.75);
  });
});
