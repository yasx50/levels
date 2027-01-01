import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
} from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '@prisma/client';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ConnectionsService } from '../connections/connections.service.js';
import type { LevelsService } from '../levels/levels.service.js';
import { MessagesService } from './messages.service.js';

describe('MessagesService', () => {
  const conversationFindUnique = vi.fn();
  const messageFindMany = vi.fn();
  const messageFindFirst = vi.fn();
  const messageFindUnique = vi.fn();
  const messageCreate = vi.fn();
  const messageFindManyInTransaction = vi.fn();
  const messageAttachmentFindMany = vi.fn();
  const messageAttachmentCreateMany = vi.fn();
  const messageAttachmentUpdateMany = vi.fn();
  const messageAttachmentDeleteMany = vi.fn();
  const messageAttachmentUpdateManyPrisma = vi.fn();
  const messageUpdateMany = vi.fn();
  const userFindUnique = vi.fn();
  const transaction = {
    message: {
      create: messageCreate,
      findUnique: messageFindUnique,
      findMany: messageFindManyInTransaction,
      updateMany: messageUpdateMany,
    },
    messageAttachment: {
      createMany: messageAttachmentCreateMany,
      deleteMany: messageAttachmentDeleteMany,
      findMany: messageAttachmentFindMany,
      updateMany: messageAttachmentUpdateMany,
    },
  };
  const prisma = {
    conversation: { findUnique: conversationFindUnique },
    message: {
      findMany: messageFindMany,
      findFirst: messageFindFirst,
      findUnique: messageFindUnique,
      create: messageCreate,
    },
    messageAttachment: {
      deleteMany: messageAttachmentDeleteMany,
      findMany: messageAttachmentFindMany,
      updateMany: messageAttachmentUpdateManyPrisma,
    },
    user: { findUnique: userFindUnique },
    $transaction: vi.fn(async (callback: (tx: typeof transaction) => unknown) =>
      callback(transaction),
    ),
  } as unknown as PrismaService;
  const connections = {
    assertCanCommunicate: vi.fn(),
  } as unknown as ConnectionsService;
  const events = { emit: vi.fn() } as unknown as EventEmitter2;
  const levels = {
    recalculateUserLevel: vi.fn(),
  } as unknown as LevelsService;
  const service = new MessagesService(prisma, connections, events, levels);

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

  it('returns the original persisted message for a matching retry ID', async () => {
    const sentAt = new Date();
    const persistedMessage = {
      id: '00000000-0000-4000-8000-000000000001',
      conversationId: 'conversation-id',
      senderId: 'alex-id',
      content: 'hello',
      sharedProfileId: null,
      sentAt,
      readAt: null,
      sender: { id: 'alex-id', name: 'Alex', avatarUrl: null },
      sharedProfile: null,
      attachments: [],
    };
    messageCreate.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Duplicate ID', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );
    messageFindUnique.mockResolvedValue(persistedMessage);

    const result = await service.sendMessage(
      'alex-id',
      'conversation-id',
      { content: 'hello' },
      persistedMessage.id,
    );

    expect(result.data.id).toBe(persistedMessage.id);
    expect(messageFindUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: persistedMessage.id } }),
    );
  });

  it('rejects reusing a retry ID with different content', async () => {
    messageCreate.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Duplicate ID', {
        code: 'P2002',
        clientVersion: 'test',
      }),
    );
    messageFindUnique.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000001',
      conversationId: 'conversation-id',
      senderId: 'alex-id',
      content: 'original',
      sharedProfileId: null,
      attachments: [],
    });

    await expect(
      service.sendMessage(
        'alex-id',
        'conversation-id',
        { content: 'changed' },
        '00000000-0000-4000-8000-000000000001',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('prevents unrelated users from sending', async () => {
    await expect(
      service.sendMessage('outsider-id', 'conversation-id', {
        content: 'hello',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(messageCreate).not.toHaveBeenCalled();
  });

  it('creates image-only messages and emits the saved attachment payload', async () => {
    const attachmentId = '00000000-0000-4000-8000-000000000002';
    const savedMessage = {
      id: '00000000-0000-4000-8000-000000000003',
      conversationId: 'conversation-id',
      senderId: 'alex-id',
      content: null,
      sharedProfileId: null,
      sentAt: new Date(),
      readAt: null,
      sender: { id: 'alex-id', name: 'Alex', avatarUrl: null },
      sharedProfile: null,
      attachments: [
        {
          id: attachmentId,
          fileUrl: 'https://cloudinary.example/image.jpg',
          fileType: 'image/jpeg',
          publicId: null,
          fileName: 'photo.jpg',
          fileSize: 1024,
          createdAt: new Date(),
        },
      ],
    };
    messageAttachmentFindMany.mockResolvedValue([{ id: attachmentId }]);
    messageAttachmentUpdateMany.mockResolvedValue({ count: 1 });
    messageFindUnique.mockResolvedValue(savedMessage);
    messageCreate.mockResolvedValue({ ...savedMessage, attachments: [] });

    const result = await service.sendMessage('alex-id', 'conversation-id', {
      attachmentIds: [attachmentId],
    });

    expect(result.data.content).toBeNull();
    expect(result.data.attachments).toHaveLength(1);
    expect(messageAttachmentUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          uploadedById: 'alex-id',
          conversationId: 'conversation-id',
          messageId: null,
          cleanupToken: null,
        }),
        data: { messageId: savedMessage.id },
      }),
    );
    expect(events.emit).toHaveBeenCalledWith('message.created', result.data);
  });

  it('does not publish a message when attachment linking fails', async () => {
    const attachmentId = '00000000-0000-4000-8000-000000000007';
    messageAttachmentFindMany.mockResolvedValue([{ id: attachmentId }]);
    messageCreate.mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000008',
      conversationId: 'conversation-id',
      senderId: 'alex-id',
      content: null,
      sharedProfileId: null,
      sentAt: new Date(),
      readAt: null,
      sender: { id: 'alex-id', name: 'Alex', avatarUrl: null },
      sharedProfile: null,
      attachments: [],
    });
    messageAttachmentUpdateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.sendMessage('alex-id', 'conversation-id', {
        attachmentIds: [attachmentId],
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(events.emit).not.toHaveBeenCalled();
    expect(messageAttachmentDeleteMany).not.toHaveBeenCalled();
  });

  it('rejects attachments uploaded by another user or for another conversation', async () => {
    messageAttachmentFindMany.mockResolvedValue([]);

    await expect(
      service.sendMessage('alex-id', 'conversation-id', {
        content: 'image',
        attachmentIds: ['00000000-0000-4000-8000-000000000002'],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(messageCreate).not.toHaveBeenCalled();
    expect(messageAttachmentUpdateMany).not.toHaveBeenCalled();
    expect(events.emit).not.toHaveBeenCalled();
  });

  it('requires conversation access before starting an image upload', async () => {
    conversationFindUnique.mockResolvedValue({
      id: 'conversation-id',
      userAId: 'alex-id',
      userBId: 'yash-id',
    });
    const buffer = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    await expect(
      service.uploadAttachments('outsider-id', 'conversation-id', [
        {
          mimetype: 'image/png',
          originalname: 'photo.png',
          size: buffer.length,
          buffer,
        },
      ]),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('rate limits image upload requests by authenticated user', () => {
    const userId = 'rate-limited-user';
    for (let attempt = 0; attempt < 10; attempt += 1) {
      service.assertUploadRateLimit(userId);
    }

    let thrown: unknown;
    try {
      service.assertUploadRateLimit(userId);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(HttpException);
    expect((thrown as HttpException).getStatus()).toBe(429);
  });

  it('returns the saved message when an image message is retried', async () => {
    const attachmentId = '00000000-0000-4000-8000-000000000004';
    const existing = {
      id: '00000000-0000-4000-8000-000000000005',
      conversationId: 'conversation-id',
      senderId: 'alex-id',
      content: null,
      sharedProfileId: null,
      sentAt: new Date(),
      readAt: null,
      sender: { id: 'alex-id', name: 'Alex', avatarUrl: null },
      sharedProfile: null,
      attachments: [
        {
          id: attachmentId,
          fileUrl: 'https://cloudinary.example/image.jpg',
          fileType: 'image/jpeg',
          publicId: null,
          fileName: 'photo.jpg',
          fileSize: 1024,
          createdAt: new Date(),
        },
      ],
    };
    messageAttachmentFindMany.mockResolvedValue([]);
    messageFindUnique.mockResolvedValue(existing);

    const result = await service.sendMessage(
      'alex-id',
      'conversation-id',
      { attachmentIds: [attachmentId] },
      '00000000-0000-4000-8000-000000000006',
    );

    expect(result.data.id).toBe(existing.id);
    expect(messageCreate).not.toHaveBeenCalled();
    expect(events.emit).not.toHaveBeenCalled();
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

  it('marks only unread messages from the other participant as read', async () => {
    const readAt = new Date();
    messageFindManyInTransaction
      .mockResolvedValueOnce([{ id: 'incoming-id', senderId: 'yash-id' }])
      .mockResolvedValueOnce([{ id: 'incoming-id', readAt }]);

    const result = await service.markMessagesRead(
      'alex-id',
      'conversation-id',
      ['incoming-id'],
    );

    expect(messageUpdateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          senderId: { not: 'alex-id' },
          readAt: null,
        }),
        data: { readAt: expect.any(Date) },
      }),
    );
    expect(result.messages).toEqual([{ id: 'incoming-id', readAt }]);
  });

  it('rejects marking the authenticated user’s own message as read', async () => {
    messageFindManyInTransaction.mockResolvedValue([
      { id: 'own-id', senderId: 'alex-id' },
    ]);

    await expect(
      service.markMessagesRead('alex-id', 'conversation-id', ['own-id']),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(messageUpdateMany).not.toHaveBeenCalled();
  });

  it('rejects message IDs from a different conversation', async () => {
    messageFindManyInTransaction.mockResolvedValue([]);

    await expect(
      service.markMessagesRead('alex-id', 'conversation-id', ['other-id']),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(messageUpdateMany).not.toHaveBeenCalled();
  });
});
