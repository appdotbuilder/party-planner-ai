
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { messagesTable, conversationsTable } from '../db/schema';
import { type CreateMessageInput } from '../schema';
import { createMessage } from '../handlers/create_message';
import { eq } from 'drizzle-orm';

describe('createMessage', () => {
  let conversationId: number;

  beforeEach(async () => {
    await createDB();
    
    // Create a test conversation first (required for foreign key)
    const conversation = await db.insert(conversationsTable)
      .values({
        status: 'active'
      })
      .returning()
      .execute();
    
    conversationId = conversation[0].id;
  });

  afterEach(resetDB);

  it('should create a user message', async () => {
    const testInput: CreateMessageInput = {
      conversation_id: conversationId,
      role: 'user',
      content: 'Hello, I need help planning a bachelor party',
      metadata: { source: 'web_chat' }
    };

    const result = await createMessage(testInput);

    // Basic field validation
    expect(result.conversation_id).toEqual(conversationId);
    expect(result.role).toEqual('user');
    expect(result.content).toEqual('Hello, I need help planning a bachelor party');
    expect(result.metadata).toEqual({ source: 'web_chat' });
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
  });

  it('should create an assistant message with rich metadata', async () => {
    const testInput: CreateMessageInput = {
      conversation_id: conversationId,
      role: 'assistant',
      content: 'I\'d be happy to help you plan an amazing bachelor party! Let me ask you a few questions.',
      metadata: {
        typing_effect: true,
        suggested_responses: ['Bangkok', 'Pattaya', 'Phuket'],
        response_time: 150
      }
    };

    const result = await createMessage(testInput);

    expect(result.role).toEqual('assistant');
    expect(result.content).toContain('bachelor party');
    expect(result.metadata).toEqual({
      typing_effect: true,
      suggested_responses: ['Bangkok', 'Pattaya', 'Phuket'],
      response_time: 150
    });
  });

  it('should create a system message without metadata', async () => {
    const testInput: CreateMessageInput = {
      conversation_id: conversationId,
      role: 'system',
      content: 'Conversation started'
    };

    const result = await createMessage(testInput);

    expect(result.role).toEqual('system');
    expect(result.content).toEqual('Conversation started');
    expect(result.metadata).toBeNull();
  });

  it('should save message to database', async () => {
    const testInput: CreateMessageInput = {
      conversation_id: conversationId,
      role: 'user',
      content: 'Test message content',
      metadata: { test: true }
    };

    const result = await createMessage(testInput);

    // Query database to verify message was saved
    const messages = await db.select()
      .from(messagesTable)
      .where(eq(messagesTable.id, result.id))
      .execute();

    expect(messages).toHaveLength(1);
    expect(messages[0].conversation_id).toEqual(conversationId);
    expect(messages[0].role).toEqual('user');
    expect(messages[0].content).toEqual('Test message content');
    expect(messages[0].metadata).toEqual({ test: true });
    expect(messages[0].created_at).toBeInstanceOf(Date);
  });

  it('should throw error when conversation does not exist', async () => {
    const testInput: CreateMessageInput = {
      conversation_id: 99999, // Non-existent conversation ID
      role: 'user',
      content: 'This should fail'
    };

    await expect(createMessage(testInput)).rejects.toThrow(/conversation.*not found/i);
  });

  it('should handle complex metadata structures', async () => {
    const complexMetadata = {
      ui_state: {
        show_typing: true,
        highlight_preferences: ['nightlife', 'adventure']
      },
      analytics: {
        session_id: 'sess_123',
        user_agent: 'Mozilla/5.0...',
        timestamp: '2024-01-15T10:30:00Z'
      },
      content_flags: {
        contains_images: false,
        requires_confirmation: true
      }
    };

    const testInput: CreateMessageInput = {
      conversation_id: conversationId,
      role: 'assistant',
      content: 'Here are some great options for your party!',
      metadata: complexMetadata
    };

    const result = await createMessage(testInput);

    expect(result.metadata).toEqual(complexMetadata);
    
    // Verify complex metadata is properly stored and retrievable
    const storedMessage = await db.select()
      .from(messagesTable)
      .where(eq(messagesTable.id, result.id))
      .execute();

    expect(storedMessage[0].metadata).toEqual(complexMetadata);
  });

  it('should create messages with chronological ordering', async () => {
    // Create multiple messages in sequence
    const message1 = await createMessage({
      conversation_id: conversationId,
      role: 'user',
      content: 'First message'
    });

    const message2 = await createMessage({
      conversation_id: conversationId,
      role: 'assistant',
      content: 'Second message'
    });

    const message3 = await createMessage({
      conversation_id: conversationId,
      role: 'user',
      content: 'Third message'
    });

    // Verify timestamps are in chronological order
    expect(message1.created_at <= message2.created_at).toBe(true);
    expect(message2.created_at <= message3.created_at).toBe(true);

    // Verify all messages belong to the same conversation
    expect(message1.conversation_id).toEqual(conversationId);
    expect(message2.conversation_id).toEqual(conversationId);
    expect(message3.conversation_id).toEqual(conversationId);
  });
});
