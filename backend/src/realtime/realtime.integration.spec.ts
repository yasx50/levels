import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2, EventEmitterModule } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { io, type Socket } from 'socket.io-client';
import type { AddressInfo } from 'node:net';

import { ConversationsService } from '../modules/conversations/conversations.service.js';
import { MessagesService } from '../modules/messages/messages.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeGateway } from './realtime.gateway.js';
import { RealtimeIoAdapter } from './realtime-io.adapter.js';
import { RealtimePresenceService } from './realtime-presence.service.js';
import { RealtimeRateLimiterService } from './realtime-rate-limiter.service.js';
import type { RealtimeConfig } from './realtime.types.js';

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

function once<T>(socket: Socket, event: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timed out waiting for ${event}`)),
      5000,
    );
    socket.once(event, (value: T) => {
      clearTimeout(timer);
      resolve(value);
    });
  });
}

function connect(socket: Socket): Promise<void> {
  return new Promise((resolve, reject) => {
    socket.once('connect', resolve);
    socket.once('connect_error', reject);
    socket.connect();
  });
}

describe('RealtimeGateway Socket.IO integration', () => {
  const getConversation = vi.fn();
  const sendMessage = vi.fn();
  let app: INestApplication | undefined;
  let eventEmitter: EventEmitter2 | undefined;
  const clients: Socket[] = [];

  afterEach(async () => {
    for (const client of clients) {
      client.disconnect();
    }
    clients.length = 0;
    await app?.close();
    app = undefined;
    eventEmitter = undefined;
  });

  beforeEach(() => {
    vi.clearAllMocks();
    getSession.mockImplementation(async ({ headers }: { headers: Headers }) => {
      const token = headers.get('authorization');
      const userId = token === 'Bearer alex-token' ? 'alex-id' : 'yash-id';
      return {
        session: { expiresAt: new Date(Date.now() + 60_000) },
        user: { id: userId },
      };
    });
    getConversation.mockResolvedValue({ data: { id: 'conversation-id' } });
  });

  it('joins an authorized conversation and delivers a persisted message in real time', async () => {
    const prisma = {
      connection: { findMany: vi.fn().mockResolvedValue([]) },
      user: { findMany: vi.fn().mockResolvedValue([]) },
    };
    sendMessage.mockImplementation(
      async (
        senderId: string,
        conversationId: string,
        dto: { content?: string; attachmentIds?: string[] },
        clientMessageId: string,
      ) => {
        const message = {
          id: clientMessageId,
          conversationId,
          senderId,
          content: dto.content,
          attachments: [],
          sentAt: new Date(),
        };
        eventEmitter?.emit('message.created', message);
        return { data: message };
      },
    );

    const configService = {
      get: () => realtimeConfig,
    } as unknown as ConfigService;
    const moduleRef = await Test.createTestingModule({
      imports: [EventEmitterModule.forRoot()],
      providers: [
        RealtimeGateway,
        RealtimePresenceService,
        RealtimeRateLimiterService,
        { provide: ConfigService, useValue: configService },
        {
          provide: PrismaService,
          useValue: prisma as unknown as PrismaService,
        },
        {
          provide: ConversationsService,
          useValue: { getConversation },
        },
        { provide: MessagesService, useValue: { sendMessage } },
      ],
    }).compile();
    eventEmitter = moduleRef.get(EventEmitter2);

    app = moduleRef.createNestApplication();
    app.useWebSocketAdapter(new RealtimeIoAdapter(app, configService));
    await app.listen(0, '127.0.0.1');
    const address = app.getHttpServer().address() as AddressInfo;
    const origin = `http://127.0.0.1:${address.port}`;

    const alex = io(origin, {
      autoConnect: false,
      auth: { token: 'alex-token' },
      reconnection: false,
      transports: ['websocket'],
    });
    const yash = io(origin, {
      autoConnect: false,
      auth: { token: 'yash-token' },
      reconnection: false,
      transports: ['websocket'],
    });
    clients.push(alex, yash);

    await Promise.all([connect(alex), connect(yash)]);

    const conversationId = '00000000-0000-4000-8000-000000000001';
    const joined = new Promise<{ joined: boolean }>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Timed out waiting for conversation join ack')),
        5000,
      );
      yash.emit(
        'conversation:join',
        { conversationId },
        (ack: { joined: boolean }) => {
          clearTimeout(timer);
          resolve(ack);
        },
      );
    });
    await expect(joined).resolves.toEqual({
      conversationId,
      joined: true,
    });

    const newMessage = once<Record<string, unknown>>(yash, 'message:new');
    const messageAck = once<Record<string, unknown>>(alex, 'message:ack');
    alex.emit('message:send', {
      conversationId,
      clientMessageId: '00000000-0000-4000-8000-000000000002',
      content: 'hello from Alex',
    });

    const [delivered, acknowledged] = await Promise.all([
      newMessage,
      messageAck,
    ]);

    expect(sendMessage).toHaveBeenCalledWith(
      'alex-id',
      conversationId,
      {
        content: 'hello from Alex',
        sharedProfileId: undefined,
        attachmentIds: undefined,
      },
      '00000000-0000-4000-8000-000000000002',
    );
    expect(delivered).toMatchObject({
      id: '00000000-0000-4000-8000-000000000002',
      senderId: 'alex-id',
    });
    expect(acknowledged).toMatchObject({
      messageId: '00000000-0000-4000-8000-000000000002',
      conversationId,
    });

    for (const client of clients) {
      client.disconnect();
    }
    clients.length = 0;
    await app.close();
  });
});
