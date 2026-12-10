import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ConnectionsService } from '../connections/connections.service.js';
import { MessagesService } from './messages.service.js';

describe('MessagesService', () => {
  const conversationFindUnique = vi.fn();
  const messageFindMany = vi.fn();
  const messageFindFirst = vi.fn();
  const messageCreate = vi.fn();
  const userFindUnique = vi.fn();
  const prisma = {
    conversation: { findUnique: conversationFindUnique },
    message: {
      findMany: messageFindMany,
      findFirst: messageFindFirst,
      create: messageCreate,
    },
    user: { findUnique: userFindUnique },
  } as unknown as PrismaService;
  const connections = {
    assertCanCommunicate: vi.fn(),
  } as unknown as ConnectionsService;
  const service = new MessagesService(prisma, connections);

  const conversation = {
    id: 'conversation-id',
    userAId: 'alex-id',
    userBId: 'yash-id',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    conversationFindUnique.mockResolvedValue(conversation);
  });

  it('rejects empty messages', async () => {
    await expect(
      service.sendMessage('alex-id', 'conversation-id', { content: '   ' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(messageCreate).not.toHaveBeenCalled();
  });

  it('prevents unrelated users from sending', async () => {
    await expect(
      service.sendMessage('outsider-id', 'conversation-id', {
        content: 'hello',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(messageCreate).not.toHaveBeenCalled();
  });

  it('returns chronological pages and a stable cursor', async () => {
    messageFindMany.mockResolvedValue([
      {
        id: 'message-2',
        conversationId: 'conversation-id',
        senderId: 'alex-id',
        content: 'second',
        sharedProfileId: null,
        sentAt: new Date('2026-12-10T10:02:00.000Z'),
        readAt: null,
        sender: { id: 'alex-id', name: 'Alex', avatarUrl: null },
        sharedProfile: null,
        attachments: [],
      },
      {
        id: 'message-1',
        conversationId: 'conversation-id',
        senderId: 'yash-id',
        content: 'first',
        sharedProfileId: null,
        sentAt: new Date('2026-12-10T10:01:00.000Z'),
        readAt: null,
        sender: { id: 'yash-id', name: 'Yash', avatarUrl: null },
        sharedProfile: null,
        attachments: [],
      },
    ]);

    const result = await service.getMessages('alex-id', 'conversation-id', {
      limit: 20,
    });

    expect(result.messages.map((message) => message.id)).toEqual([
      'message-1',
      'message-2',
    ]);
    expect(result.hasMore).toBe(false);
    expect(result.nextCursor).toBeNull();
  });

  it('rejects an invalid cursor', async () => {
    messageFindFirst.mockResolvedValue(null);
    await expect(
      service.getMessages('alex-id', 'conversation-id', {
        limit: 20,
        cursor: '7b7b7b7b-7b7b-4b7b-8b7b-7b7b7b7b7b7b',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
