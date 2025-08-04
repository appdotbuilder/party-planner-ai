
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { conversationsTable } from '../db/schema';
import { type CreateConversationInput } from '../schema';
import { createConversation } from '../handlers/create_conversation';
import { eq } from 'drizzle-orm';

describe('createConversation', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a conversation with minimal input', async () => {
    const input: CreateConversationInput = {};
    const result = await createConversation(input);

    // Basic field validation
    expect(result.id).toBeDefined();
    expect(result.party_type).toBeNull();
    expect(result.destination).toBeNull();
    expect(result.party_name).toBeNull();
    expect(result.party_date).toBeNull();
    expect(result.end_date).toBeNull();
    expect(result.guest_count).toBeNull();
    expect(result.budget).toBeNull();
    expect(result.theme).toBeNull();
    expect(result.preferences).toBeNull();
    expect(result.status).toEqual('active');
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a conversation with party_type and destination', async () => {
    const input: CreateConversationInput = {
      party_type: 'bachelor',
      destination: 'bangkok'
    };
    const result = await createConversation(input);

    // Field validation with provided values
    expect(result.party_type).toEqual('bachelor');
    expect(result.destination).toEqual('bangkok');
    expect(result.status).toEqual('active');
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a conversation with only party_type', async () => {
    const input: CreateConversationInput = {
      party_type: 'bachelorette'
    };
    const result = await createConversation(input);

    expect(result.party_type).toEqual('bachelorette');
    expect(result.destination).toBeNull();
    expect(result.status).toEqual('active');
  });

  it('should create a conversation with only destination', async () => {
    const input: CreateConversationInput = {
      destination: 'phuket'
    };
    const result = await createConversation(input);

    expect(result.party_type).toBeNull();
    expect(result.destination).toEqual('phuket');
    expect(result.status).toEqual('active');
  });

  it('should save conversation to database', async () => {
    const input: CreateConversationInput = {
      party_type: 'bachelor',
      destination: 'pattaya'
    };
    const result = await createConversation(input);

    // Query using proper drizzle syntax
    const conversations = await db.select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, result.id))
      .execute();

    expect(conversations).toHaveLength(1);
    expect(conversations[0].party_type).toEqual('bachelor');
    expect(conversations[0].destination).toEqual('pattaya');
    expect(conversations[0].status).toEqual('active');
    expect(conversations[0].created_at).toBeInstanceOf(Date);
    expect(conversations[0].updated_at).toBeInstanceOf(Date);
  });

  it('should set default status to active', async () => {
    const input: CreateConversationInput = {};
    const result = await createConversation(input);

    expect(result.status).toEqual('active');

    // Verify in database
    const conversations = await db.select()
      .from(conversationsTable)
      .where(eq(conversationsTable.id, result.id))
      .execute();

    expect(conversations[0].status).toEqual('active');
  });
});
