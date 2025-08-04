
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { conversationsTable } from '../db/schema';
import { type GetConversationInput, type CreateConversationInput } from '../schema';
import { getConversation } from '../handlers/get_conversation';
import { eq } from 'drizzle-orm';

const testInput: GetConversationInput = {
  id: 1
};

describe('getConversation', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return null for non-existent conversation', async () => {
    const result = await getConversation({ id: 999 });
    expect(result).toBeNull();
  });

  it('should get a conversation by id', async () => {
    // Create a test conversation first
    const insertResult = await db.insert(conversationsTable)
      .values({
        party_type: 'bachelor',
        destination: 'bangkok',
        party_name: 'Test Party',
        guest_count: 10,
        budget: '5000.50',
        theme: 'Adventure',
        preferences: { music: 'rock', food: 'thai' },
        status: 'active'
      })
      .returning()
      .execute();

    const createdConversation = insertResult[0];
    const result = await getConversation({ id: createdConversation.id });

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdConversation.id);
    expect(result!.party_type).toEqual('bachelor');
    expect(result!.destination).toEqual('bangkok');
    expect(result!.party_name).toEqual('Test Party');
    expect(result!.guest_count).toEqual(10);
    expect(result!.budget).toEqual(5000.50);
    expect(typeof result!.budget).toBe('number');
    expect(result!.theme).toEqual('Adventure');
    expect(result!.preferences).toEqual({ music: 'rock', food: 'thai' });
    expect(result!.status).toEqual('active');
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should handle conversation with null values', async () => {
    // Create minimal conversation with mostly null values
    const insertResult = await db.insert(conversationsTable)
      .values({
        status: 'active'
      })
      .returning()
      .execute();

    const createdConversation = insertResult[0];
    const result = await getConversation({ id: createdConversation.id });

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(createdConversation.id);
    expect(result!.party_type).toBeNull();
    expect(result!.destination).toBeNull();
    expect(result!.party_name).toBeNull();
    expect(result!.party_date).toBeNull();
    expect(result!.end_date).toBeNull();
    expect(result!.guest_count).toBeNull();
    expect(result!.budget).toBeNull();
    expect(result!.theme).toBeNull();
    expect(result!.preferences).toBeNull();
    expect(result!.status).toEqual('active');
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should handle conversation with dates', async () => {
    const partyDate = new Date('2024-06-15');
    const endDate = new Date('2024-06-17');

    const insertResult = await db.insert(conversationsTable)
      .values({
        party_date: partyDate,
        end_date: endDate,
        status: 'active'
      })
      .returning()
      .execute();

    const createdConversation = insertResult[0];
    const result = await getConversation({ id: createdConversation.id });

    expect(result).not.toBeNull();
    expect(result!.party_date).toBeInstanceOf(Date);
    expect(result!.end_date).toBeInstanceOf(Date);
    expect(result!.party_date!.getTime()).toEqual(partyDate.getTime());
    expect(result!.end_date!.getTime()).toEqual(endDate.getTime());
  });

  it('should verify conversation exists in database after retrieval', async () => {
    // Create test conversation
    const insertResult = await db.insert(conversationsTable)
      .values({
        party_type: 'bachelorette',
        destination: 'phuket',
        status: 'completed'
      })
      .returning()
      .execute();

    const createdConversation = insertResult[0];
    const result = await getConversation({ id: createdConversation.id });

    // Verify the conversation exists in database
    const dbConversations = await db.select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, createdConversation.id))
      .execute();

    expect(dbConversations).toHaveLength(1);
    expect(dbConversations[0].id).toEqual(result!.id);
    expect(dbConversations[0].party_type).toEqual('bachelorette');
    expect(dbConversations[0].destination).toEqual('phuket');
    expect(dbConversations[0].status).toEqual('completed');
  });
});
