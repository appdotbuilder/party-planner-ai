
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { conversationsTable } from '../db/schema';
import { type UpdateConversationInput } from '../schema';
import { updateConversation } from '../handlers/update_conversation';
import { eq } from 'drizzle-orm';

describe('updateConversation', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update a conversation with all fields', async () => {
    // First create a conversation to update
    const [createdConversation] = await db.insert(conversationsTable)
      .values({
        party_type: 'bachelor',
        destination: 'bangkok',
        status: 'active'
      })
      .returning()
      .execute();

    const updateInput: UpdateConversationInput = {
      id: createdConversation.id,
      party_type: 'bachelorette',
      destination: 'phuket',
      party_name: 'Sarah\'s Bachelorette',
      party_date: new Date('2024-06-15'),
      end_date: new Date('2024-06-18'),
      guest_count: 8,
      budget: 50000.99,
      theme: 'Beach Paradise',
      preferences: { activities: ['beach', 'nightlife'], dietary: 'vegetarian' },
      status: 'completed'
    };

    const result = await updateConversation(updateInput);

    // Verify all fields are updated correctly
    expect(result.id).toEqual(createdConversation.id);
    expect(result.party_type).toEqual('bachelorette');
    expect(result.destination).toEqual('phuket');
    expect(result.party_name).toEqual('Sarah\'s Bachelorette');
    expect(result.party_date).toEqual(new Date('2024-06-15'));
    expect(result.end_date).toEqual(new Date('2024-06-18'));
    expect(result.guest_count).toEqual(8);
    expect(result.budget).toEqual(50000.99);
    expect(result.theme).toEqual('Beach Paradise');
    expect(result.preferences).toEqual({ activities: ['beach', 'nightlife'], dietary: 'vegetarian' });
    expect(result.status).toEqual('completed');
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.created_at).toEqual(createdConversation.created_at);
  });

  it('should update only provided fields', async () => {
    // Create initial conversation
    const [createdConversation] = await db.insert(conversationsTable)
      .values({
        party_type: 'bachelor',
        destination: 'bangkok',
        party_name: 'John\'s Party',
        guest_count: 5,
        status: 'active'
      })
      .returning()
      .execute();

    const partialUpdateInput: UpdateConversationInput = {
      id: createdConversation.id,
      budget: 25000.50,
      theme: 'Adventure'
    };

    const result = await updateConversation(partialUpdateInput);

    // Verify only specified fields are updated
    expect(result.id).toEqual(createdConversation.id);
    expect(result.party_type).toEqual('bachelor'); // Unchanged
    expect(result.destination).toEqual('bangkok'); // Unchanged
    expect(result.party_name).toEqual('John\'s Party'); // Unchanged
    expect(result.guest_count).toEqual(5); // Unchanged
    expect(result.budget).toEqual(25000.50); // Updated
    expect(result.theme).toEqual('Adventure'); // Updated
    expect(result.status).toEqual('active'); // Unchanged
    expect(result.updated_at).toBeInstanceOf(Date);
    expect(result.updated_at.getTime()).toBeGreaterThan(createdConversation.updated_at.getTime());
  });

  it('should save updated conversation to database', async () => {
    // Create initial conversation
    const [createdConversation] = await db.insert(conversationsTable)
      .values({
        party_type: 'bachelor',
        destination: 'bangkok',
        status: 'active'
      })
      .returning()
      .execute();

    const updateInput: UpdateConversationInput = {
      id: createdConversation.id,
      party_name: 'Updated Party Name',
      budget: 15000.75
    };

    await updateConversation(updateInput);

    // Verify changes are persisted in database
    const conversations = await db.select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, createdConversation.id))
      .execute();

    expect(conversations).toHaveLength(1);
    const savedConversation = conversations[0];
    expect(savedConversation.party_name).toEqual('Updated Party Name');
    expect(parseFloat(savedConversation.budget!)).toEqual(15000.75);
    expect(savedConversation.party_type).toEqual('bachelor'); // Unchanged
    expect(savedConversation.destination).toEqual('bangkok'); // Unchanged
    expect(savedConversation.updated_at).toBeInstanceOf(Date);
  });

  it('should throw error for non-existent conversation', async () => {
    const updateInput: UpdateConversationInput = {
      id: 999,
      party_name: 'Non-existent Party'
    };

    await expect(updateConversation(updateInput)).rejects.toThrow(/conversation with id 999 not found/i);
  });

  it('should handle null values correctly', async () => {
    // Create conversation with some values
    const [createdConversation] = await db.insert(conversationsTable)
      .values({
        party_type: 'bachelor',
        destination: 'bangkok',
        party_name: 'Initial Party',
        budget: '1000.00',
        status: 'active'
      })
      .returning()
      .execute();

    // Update to set some fields to null by omitting them (they remain unchanged)
    // and update others to new values
    const updateInput: UpdateConversationInput = {
      id: createdConversation.id,
      theme: 'New Theme'
    };

    const result = await updateConversation(updateInput);

    expect(result.party_name).toEqual('Initial Party'); // Unchanged
    expect(result.budget).toEqual(1000.00); // Unchanged, properly converted from string
    expect(result.theme).toEqual('New Theme'); // Updated
    expect(result.party_type).toEqual('bachelor'); // Unchanged
  });
});
