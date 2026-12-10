import { BadRequestException, NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Visibility } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ConnectionsService } from '../connections/connections.service.js';
import { ConversationsService } from './conversations.service.js';

describe('ConversationsService', () => {
  const findUser = vi.fn();
  const findConversation = vi.fn();
  const createConversation = vi.fn();
  const prisma = {
    user: { findUnique: findUser },
    conversation: {
      findUnique: findConversation,
      create: createConversation,
      findMany: vi.fn(),
    },
    message: { groupBy: vi.fn() },
  } as unknown as PrismaService;
  const connections = {
    assertCanCommunicate: vi.fn(),
  } as unknown as ConnectionsService;
  const service = new ConversationsService(prisma, connections);

  const conversation = {
    id: 'conversation-id',
    pairKey: 'alex-id:yash-id',
    userAId: 'alex-id',
    userBId: 'yash-id',
    createdAt: new Date('2026-12-10T10:00:00.000Z'),
    userA: {
      id: 'alex-id',
      name: 'Alex',
      avatarUrl: null,
      role: 'Engineer',
      profileVisibility: Visibility.PUBLIC,
      levelNumber: 14,
      level: { name: 'Builder' },
    },
    userB: {
      id: 'yash-id',
      name: 'Yash',
      avatarUrl: null,
      role: 'Designer',
      profileVisibility: Visibility.PUBLIC,
      levelNumber: 14,
      level: { name: 'Builder' },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
    findUser.mockResolvedValue({ id: 'yash-id' });
    findConversation.mockResolvedValue(conversation);
  });

  it('rejects creating a conversation with oneself', async () => {
    await expect(
      service.createOrGetConversation('alex-id', 'alex-id'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(findUser).not.toHaveBeenCalled();
  });

  it('rejects a nonexistent recipient', async () => {
    findUser.mockResolvedValue(null);
    await expect(
      service.createOrGetConversation('alex-id', 'missing-id'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns the same deterministic conversation for either participant', async () => {
    const alexResult = await service.createOrGetConversation(
      'alex-id',
      'yash-id',
    );
    findConversation.mockResolvedValue(conversation);
    const yashResult = await service.createOrGetConversation(
      'yash-id',
      'alex-id',
    );

    expect(alexResult.data.id).toBe('conversation-id');
    expect(yashResult.data.id).toBe('conversation-id');
    expect(connections.assertCanCommunicate).toHaveBeenCalledWith(
      'alex-id',
      'yash-id',
    );
  });

  it('creates a conversation with a sorted pairKey', async () => {
    findConversation.mockResolvedValueOnce(null);
    createConversation.mockResolvedValue(conversation);

    await service.createOrGetConversation('yash-id', 'alex-id');

    expect(createConversation).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          pairKey: 'alex-id:yash-id',
          userAId: 'alex-id',
          userBId: 'yash-id',
        },
      }),
    );
  });
});
