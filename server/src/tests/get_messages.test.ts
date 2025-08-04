
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { conversationsTable, messagesTable } from '../db/schema';
import { type GetMessagesInput, type CreateConversationInput, type CreateMessageInput } from '../schema';
import { getMessages } from '../handlers/get_messages';
import { eq } from 'drizzle-orm';

// Helper to create a test conversation
const createTestConversation = async (): Promise<number> => {
  const result = await db.insert(conversationsTable)
    .values({
      status: 'active'
    })
    .returning()
    .execute();
  
  return result[0].id;
};

// Helper to create a test message
const createTestMessage = async (conversationId: number, content: string, role: 'user' | 'assistant' | 'system' = 'user'): Promise<void> => {
  await db.insert(messagesTable)
    .values({
      conversation_id: conversationId,
      role: role,
      content: content
    })
    .execute();
};

describe('getMessages', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return messages for a conversation', async () => {
    const conversationId = await createTestConversation();
    await createTestMessage(conversationId, 'Hello world!', 'user');
    await createTestMessage(conversationId, 'Hi there!', 'assistant');

    const input: GetMessagesInput = {
      conversation_id: conversationId
    };

    const result = await getMessages(input);

    expect(result).toHaveLength(2);
    expect(result[0].conversation_id).toEqual(conversationId);
    expect(result[0].content).toBeDefined();
    expect(result[0].role).toBeDefined();
    expect(result[0].created_at).toBeInstanceOf(Date);
    expect(result[0].id).toBeDefined();
  });

  it('should return messages in descending order by created_at', async () => {
    const conversationId = await createTestConversation();
    
    // Create messages with small delay to ensure different timestamps
    await createTestMessage(conversationId, 'First message', 'user');
    await new Promise(resolve => setTimeout(resolve, 10));
    await createTestMessage(conversationId, 'Second message', 'assistant');
    await new Promise(resolve => setTimeout(resolve, 10));
    await createTestMessage(conversationId, 'Third message', 'user');

    const input: GetMessagesInput = {
      conversation_id: conversationId
    };

    const result = await getMessages(input);

    expect(result).toHaveLength(3);
    expect(result[0].content).toEqual('Third message'); // Most recent first
    expect(result[1].content).toEqual('Second message');
    expect(result[2].content).toEqual('First message'); // Oldest last
    
    // Verify timestamps are in descending order
    expect(result[0].created_at >= result[1].created_at).toBe(true);
    expect(result[1].created_at >= result[2].created_at).toBe(true);
  });

  it('should apply limit when provided', async () => {
    const conversationId = await createTestConversation();
    
    // Create 5 messages
    for (let i = 1; i <= 5; i++) {
      await createTestMessage(conversationId, `Message ${i}`, 'user');
    }

    const input: GetMessagesInput = {
      conversation_id: conversationId,
      limit: 3
    };

    const result = await getMessages(input);

    expect(result).toHaveLength(3);
  });

  it('should apply offset when provided', async () => {
    const conversationId = await createTestConversation();
    
    // Create messages with identifiable content
    await createTestMessage(conversationId, 'Message A', 'user');
    await new Promise(resolve => setTimeout(resolve, 10));
    await createTestMessage(conversationId, 'Message B', 'user');
    await new Promise(resolve => setTimeout(resolve, 10));
    await createTestMessage(conversationId, 'Message C', 'user');

    const input: GetMessagesInput = {
      conversation_id: conversationId,
      offset: 1
    };

    const result = await getMessages(input);

    expect(result).toHaveLength(2);
    // With offset 1, we should skip the most recent message (Message C)
    expect(result[0].content).toEqual('Message B');
    expect(result[1].content).toEqual('Message A');
  });

  it('should apply both limit and offset', async () => {
    const conversationId = await createTestConversation();
    
    // Create 5 messages
    for (let i = 1; i <= 5; i++) {
      await createTestMessage(conversationId, `Message ${i}`, 'user');
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    const input: GetMessagesInput = {
      conversation_id: conversationId,
      limit: 2,
      offset: 1
    };

    const result = await getMessages(input);

    expect(result).toHaveLength(2);
  });

  it('should return empty array for non-existent conversation', async () => {
    const input: GetMessagesInput = {
      conversation_id: 99999 // Non-existent ID
    };

    const result = await getMessages(input);

    expect(result).toHaveLength(0);
  });

  it('should only return messages for the specified conversation', async () => {
    const conversationId1 = await createTestConversation();
    const conversationId2 = await createTestConversation();
    
    await createTestMessage(conversationId1, 'Conversation 1 message', 'user');
    await createTestMessage(conversationId2, 'Conversation 2 message', 'user');

    const input: GetMessagesInput = {
      conversation_id: conversationId1
    };

    const result = await getMessages(input);

    expect(result).toHaveLength(1);
    expect(result[0].content).toEqual('Conversation 1 message');
    expect(result[0].conversation_id).toEqual(conversationId1);
  });

  it('should handle messages with metadata', async () => {
    const conversationId = await createTestConversation();
    
    // Create message with metadata
    await db.insert(messagesTable)
      .values({
        conversation_id: conversationId,
        role: 'assistant',
        content: 'Message with metadata',
        metadata: { typing_effect: true, delay: 500 }
      })
      .execute();

    const input: GetMessagesInput = {
      conversation_id: conversationId
    };

    const result = await getMessages(input);

    expect(result).toHaveLength(1);
    expect(result[0].metadata).toEqual({ typing_effect: true, delay: 500 });
  });
});
