import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Server } from 'socket.io';

import type { ConversationsService } from '../modules/conversations/conversations.service.js';
import type { MessagesService } from '../modules/messages/messages.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { RealtimePresenceService } from './realtime-presence.service.js';
import { RealtimeRateLimiterService } from './realtime-rate-limiter.service.js';
import { RealtimeGateway } from './realtime.gateway.js';
import type { AuthenticatedSocket, RealtimeConfig } from './realtime.types.js';

const { getSession } = vi.hoisted(() => ({ getSession: vi.fn() }));
vi.mock('../auth/auth.js', () => ({
  auth: { api: { getSession } },
}));

const realtimeConfig: RealtimeConfig = {
  corsOrigins: ['http://localhost:8081'],
  pingIntervalMs: 25_000,
  pingTimeoutMs: 20_000,
  connectTimeoutMs: 10_000,
  maxPayloadBytes: 100_000,
  sessionRevalidationMs: 60_000,
  typingExpirationMs: 5_000,
  maxMessageLength: 5000,
  rateLimits: {
    message: { count: 20, windowMs: 60_000 },
    typing: { count: 30, windowMs: 10_000 },
    join: { count: 60, windowMs: 60_000 },
    read: { count: 60, windowMs: 60_000 },
    presence: { count: 30, windowMs: 60_000 },
  },
};

interface TestSocket extends AuthenticatedSocket {
  emitted: ReturnType<typeof vi.fn>;
}

function createSocket(): TestSocket {
  const emitted = vi.fn();
  const socket = {
    id: 'socket-1',
    handshake: { headers: {}, auth: { token: 'valid-token' } },
    data: {},
    rooms: new Set<string>(['socket-1']),
    emit: emitted,
    join: vi.fn(async (room: string) => {
      socket.rooms.add(room);
    }),
    leave: vi.fn(async (room: string) => {
      socket.rooms.delete(room);
    }),
    disconnect: vi.fn(),
    emitted,
  };
  return socket as unknown as TestSocket;
}

describe('RealtimeGateway', () => {
  const getConversation = vi.fn();
  const sendMessage = vi.fn();
  const markMessagesRead = vi.fn();
  const connectionFindMany = vi.fn();
  const userFindMany = vi.fn();
  const timeline: string[] = [];
  const roomEmit = vi.fn((event: string) => {
    timeline.push(event);
  });
  const roomExcept = vi.fn(() => ({ emit: roomEmit }));
  const server = {
    use: vi.fn(),
    to: vi.fn(() => ({ emit: roomEmit, except: roomExcept })),
  };
  const config = {
    get: vi.fn(() => realtimeConfig),
  } as unknown as ConfigService;
  const conversations = {
    getConversation,
  } as unknown as ConversationsService;
  const messages = {
    sendMessage,
    markMessagesRead,
  } as unknown as MessagesService;
  const prisma = {
    connection: { findMany: connectionFindMany },
    user: { findMany: userFindMany },
  } as unknown as PrismaService;
  const presence = new RealtimePresenceService();
  const rateLimiter = new RealtimeRateLimiterService(config);
  const gateway = new RealtimeGateway(
    config,
    prisma,
    conversations,
    messages,
    presence,
    rateLimiter,
  );

  async function authenticate(socket: AuthenticatedSocket) {
    gateway.afterInit(server as unknown as Server);
    const middleware = server.use.mock.calls.at(-1)?.[0];
    if (!middleware) {
      throw new Error('Socket authentication middleware was not registered');
    }

    return new Promise<Error | undefined>((resolve) => {
      middleware(socket, resolve);
    });
  }

  beforeEach(() => {
    vi.clearAllMocks();
    timeline.length = 0;
    getSession.mockResolvedValue({
      session: { expiresAt: new Date(Date.now() + 60_000) },
      user: { id: 'alex-id' },
    });
    getConversation.mockResolvedValue({ data: { id: 'conversation-id' } });
    connectionFindMany.mockResolvedValue([]);
    userFindMany.mockResolvedValue([]);
  });

  it('authenticates the handshake with the Better Auth bearer session', async () => {
    const socket = createSocket();

    const error = await authenticate(socket);

    expect(error).toBeUndefined();
    expect(getSession).toHaveBeenCalledOnce();
    expect(socket.data.authenticated?.userId).toBe('alex-id');
  });

  it('rejects a missing or expired Better Auth session', async () => {
    getSession.mockResolvedValueOnce(null);
    const socket = createSocket();

    const error = await authenticate(socket);

    expect(error).toBeInstanceOf(Error);
    expect(socket.data.authenticated).toBeUndefined();

    getSession.mockResolvedValueOnce({
      session: { expiresAt: new Date(Date.now() - 1000) },
      user: { id: 'alex-id' },
    });
    const expiredSocket = createSocket();
    const expiredError = await authenticate(expiredSocket);

    expect(expiredError).toBeInstanceOf(Error);
    expect(expiredSocket.data.authenticated).toBeUndefined();
  });

  it('disconnects when the Better Auth session is no longer valid', async () => {
    vi.useFakeTimers();
    const socket = createSocket();
    getSession
      .mockResolvedValueOnce({
        session: { expiresAt: new Date(Date.now() + 120_000) },
        user: { id: 'alex-id' },
      })
      .mockResolvedValueOnce(null);

    try {
      await authenticate(socket);
      await gateway.handleConnection(socket);
      await vi.advanceTimersByTimeAsync(60_000);

      expect(socket.disconnect).toHaveBeenCalledWith(true);
      expect(socket.emit).toHaveBeenCalledWith(
        'message:error',
        expect.objectContaining({ code: 'UNAUTHORIZED' }),
      );
      await gateway.handleDisconnect(socket);
    } finally {
      gateway.onModuleDestroy();
      vi.useRealTimers();
    }
  });

  it('does not let a client-supplied userId authorize a conversation join', async () => {
    const socket = createSocket();
    await authenticate(socket);
    getConversation.mockRejectedValue(
      new ForbiddenException('You are not allowed to access this conversation'),
    );

    await gateway.joinConversation(socket, {
      conversationId: '00000000-0000-4000-8000-000000000001',
      userId: 'alex-id',
    });

    expect(socket.join).not.toHaveBeenCalled();
    expect(socket.emit).toHaveBeenCalledWith(
      'message:error',
      expect.objectContaining({ code: 'INVALID_PAYLOAD' }),
    );
  });

  it('rejects a validly shaped join request when the service denies access', async () => {
    const socket = createSocket();
    await authenticate(socket);
    getConversation.mockRejectedValue(
      new ForbiddenException('You are not allowed to access this conversation'),
    );

    await gateway.joinConversation(socket, {
      conversationId: '00000000-0000-4000-8000-000000000001',
    });

    expect(socket.join).not.toHaveBeenCalled();
    expect(socket.emit).toHaveBeenCalledWith(
      'message:error',
      expect.objectContaining({ code: 'CONVERSATION_NOT_FOUND' }),
    );
  });

  it('does not disclose whether a guessed conversation ID exists', async () => {
    const conversationId = '00000000-0000-4000-8000-000000000001';
    const missingSocket = createSocket();
    await authenticate(missingSocket);
    getConversation.mockRejectedValueOnce(
      new NotFoundException('Conversation not found'),
    );
    await gateway.joinConversation(missingSocket, { conversationId });

    const forbiddenSocket = createSocket();
    await authenticate(forbiddenSocket);
    getConversation.mockRejectedValueOnce(
      new ForbiddenException('You are not allowed to access this conversation'),
    );
    await gateway.joinConversation(forbiddenSocket, { conversationId });

    const missingError = missingSocket.emitted.mock.calls.find(
      ([event]) => event === 'message:error',
    )?.[1];
    const forbiddenError = forbiddenSocket.emitted.mock.calls.find(
      ([event]) => event === 'message:error',
    )?.[1];
    expect(forbiddenError).toEqual(missingError);
  });

  it('sends and stops typing updates only after conversation authorization', async () => {
    const socket = createSocket();
    const conversationId = '00000000-0000-4000-8000-000000000001';
    socket.rooms.add(`conversation:${conversationId}`);
    await authenticate(socket);

    await gateway.startTyping(socket, { conversationId });
    await gateway.stopTypingEvent(socket, { conversationId });

    expect(getConversation).toHaveBeenCalledWith('alex-id', conversationId);
    expect(roomEmit).toHaveBeenNthCalledWith(
      1,
      'typing:update',
      expect.objectContaining({ userId: 'alex-id', isTyping: true }),
    );
    expect(roomEmit).toHaveBeenNthCalledWith(
      2,
      'typing:update',
      expect.objectContaining({ userId: 'alex-id', isTyping: false }),
    );
  });

  it('expires stale typing state', async () => {
    vi.useFakeTimers();
    const socket = createSocket();
    const conversationId = '00000000-0000-4000-8000-000000000001';
    socket.rooms.add(`conversation:${conversationId}`);

    try {
      await authenticate(socket);
      await gateway.startTyping(socket, { conversationId });
      await vi.advanceTimersByTimeAsync(5000);

      expect(roomEmit).toHaveBeenLastCalledWith(
        'typing:update',
        expect.objectContaining({ userId: 'alex-id', isTyping: false }),
      );
    } finally {
      gateway.onModuleDestroy();
      vi.useRealTimers();
    }
  });

  it('sends read receipts to other sockets in the authorized conversation', async () => {
    const socket = createSocket();
    await authenticate(socket);
    const incomingId = '00000000-0000-4000-8000-000000000003';
    const readResult = {
      conversationId: '00000000-0000-4000-8000-000000000001',
      messages: [{ id: incomingId, readAt: new Date() }],
    };
    markMessagesRead.mockResolvedValue(readResult);

    await gateway.markMessagesRead(socket, {
      conversationId: readResult.conversationId,
      messageIds: [incomingId],
    });

    expect(markMessagesRead).toHaveBeenCalledWith(
      'alex-id',
      readResult.conversationId,
      [incomingId],
    );
    expect(roomExcept).toHaveBeenCalledWith('user:alex-id');
    expect(roomEmit).toHaveBeenCalledWith(
      'message:read:ack',
      expect.objectContaining({
        conversationId: readResult.conversationId,
        readerId: 'alex-id',
      }),
    );
  });

  it('returns presence only for visible accepted connections', async () => {
    const socket = createSocket();
    await authenticate(socket);
    const yashId = '00000000-0000-4000-8000-000000000004';
    connectionFindMany.mockResolvedValue([
      { requesterId: 'alex-id', recipientId: yashId },
    ]);
    userFindMany.mockResolvedValue([{ id: yashId }]);
    presence.addSocket(yashId, 'yash-socket');

    const result = await gateway.queryPresence(socket, {
      userIds: [yashId, '00000000-0000-4000-8000-000000000005'],
    });

    expect(result).toEqual({ users: [{ userId: yashId, status: 'online' }] });
    expect(socket.emit).toHaveBeenCalledWith('presence:status', result);
  });

  it('persists messages before broadcasting and acknowledges the verified sender', async () => {
    const socket = createSocket();
    await authenticate(socket);
    const sentAt = new Date();
    sendMessage.mockImplementation(async (userId: string) => {
      timeline.push(`persist:${userId}`);
      const savedMessage = {
        id: 'message-id',
        conversationId: '00000000-0000-4000-8000-000000000001',
        sentAt,
        attachments: [{ id: 'attachment-id', fileUrl: 'signed-url' }],
      };
      gateway.publishSavedMessage(savedMessage);
      return { data: savedMessage };
    });

    await gateway.sendMessage(socket, {
      conversationId: '00000000-0000-4000-8000-000000000001',
      clientMessageId: '00000000-0000-4000-8000-000000000002',
      content: 'hello',
    });

    expect(sendMessage).toHaveBeenCalledWith(
      'alex-id',
      '00000000-0000-4000-8000-000000000001',
      {
        content: 'hello',
        sharedProfileId: undefined,
        attachmentIds: undefined,
      },
      '00000000-0000-4000-8000-000000000002',
    );
    expect(timeline).toEqual(['persist:alex-id', 'message:new']);
    expect(socket.emit).toHaveBeenCalledWith('message:ack', {
      conversationId: '00000000-0000-4000-8000-000000000001',
      messageId: 'message-id',
      sentAt,
    });
  });
});
