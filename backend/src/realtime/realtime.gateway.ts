import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { ConnectionStatus, Visibility } from '@prisma/client';
import { OnEvent } from '@nestjs/event-emitter';
import { plainToInstance, type ClassConstructor } from 'class-transformer';
import { validate } from 'class-validator';
import { fromNodeHeaders } from 'better-auth/node';
import type { Server } from 'socket.io';
import { auth } from '../auth/auth.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ConversationsService } from '../modules/conversations/conversations.service.js';
import { MessagesService } from '../modules/messages/messages.service.js';
import { ConversationRoomDto } from './dto/conversation-room.dto.js';
import { PresenceQueryDto } from './dto/presence-query.dto.js';
import { ReadMessagesDto } from './dto/read-messages.dto.js';
import { RealtimeSendMessageDto } from './dto/send-message.dto.js';
import { RealtimePresenceService } from './realtime-presence.service.js';
import { RealtimeRateLimiterService } from './realtime-rate-limiter.service.js';
import type {
  AuthenticatedSocket,
  AuthenticatedSocketData,
  RealtimeConfig,
  RealtimeRateLimitName,
} from './realtime.types.js';

const userRoom = (userId: string) => `user:${userId}`;
const conversationRoom = (conversationId: string) =>
  `conversation:${conversationId}`;

interface TypingState {
  socketIds: Set<string>;
  timer: NodeJS.Timeout;
}

class RealtimeEventError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

@Injectable()
@WebSocketGateway({ transports: ['websocket', 'polling'] })
export class RealtimeGateway
  implements
    OnGatewayInit<Server>,
    OnGatewayConnection<AuthenticatedSocket>,
    OnGatewayDisconnect<AuthenticatedSocket>,
    OnModuleDestroy
{
  private readonly logger = new Logger(RealtimeGateway.name);
  private readonly typingStates = new Map<string, TypingState>();
  private server?: Server;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly conversations: ConversationsService,
    private readonly messages: MessagesService,
    private readonly presence: RealtimePresenceService,
    private readonly rateLimiter: RealtimeRateLimiterService,
  ) {}

  afterInit(server: Server) {
    this.server = server;
    server.use((client, next) => {
      void this.authenticate(client as AuthenticatedSocket, next);
    });
  }

  async handleConnection(client: AuthenticatedSocket) {
    const identity = client.data.authenticated;
    if (!identity) {
      client.disconnect(true);
      return;
    }

    const revalidationMs =
      this.config.get<RealtimeConfig>('app.realtime')?.sessionRevalidationMs ??
      60_000;
    identity.revalidationTimer = setInterval(() => {
      void this.revalidateSocket(client);
    }, revalidationMs);
    identity.revalidationTimer.unref();

    await client.join(userRoom(identity.userId));

    if (this.presence.addSocket(identity.userId, client.id)) {
      try {
        await this.publishPresence(identity.userId, 'online');
      } catch {
        this.logger.error('Failed to publish online presence');
      }
    }
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    const identity = client.data.authenticated;
    if (!identity) {
      return;
    }

    if (identity.revalidationTimer) {
      clearInterval(identity.revalidationTimer);
    }

    this.clearTypingForSocket(client);

    if (this.presence.removeSocket(identity.userId, client.id)) {
      try {
        await this.publishPresence(identity.userId, 'offline');
      } catch {
        this.logger.error('Failed to publish offline presence');
      }
    }
  }

  onModuleDestroy() {
    for (const state of this.typingStates.values()) {
      clearTimeout(state.timer);
    }
    this.typingStates.clear();
  }

  @SubscribeMessage('conversation:join')
  joinConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    return this.execute(client, async (userId) => {
      this.consumeRateLimit(userId, 'join');
      const request = await this.parsePayload(ConversationRoomDto, payload);
      await this.conversations.getConversation(userId, request.conversationId);
      await client.join(conversationRoom(request.conversationId));
      return { conversationId: request.conversationId, joined: true };
    });
  }

  @SubscribeMessage('conversation:leave')
  leaveConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    return this.execute(client, async (userId) => {
      const request = await this.parsePayload(ConversationRoomDto, payload);
      this.stopTyping(client, request.conversationId, userId);
      await client.leave(conversationRoom(request.conversationId));
      return { conversationId: request.conversationId, left: true };
    });
  }

  @SubscribeMessage('message:send')
  sendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    return this.execute(client, async (userId) => {
      this.consumeRateLimit(userId, 'message');
      const request = await this.parsePayload(RealtimeSendMessageDto, payload);
      const maxMessageLength =
        this.config.get<RealtimeConfig>('app.realtime')?.maxMessageLength ??
        5000;
      if (request.content && request.content.trim().length > maxMessageLength) {
        throw new RealtimeEventError(
          'MESSAGE_TOO_LONG',
          'Message exceeds the maximum length.',
        );
      }

      const result = await this.messages.sendMessage(
        userId,
        request.conversationId,
        {
          content: request.content,
          sharedProfileId: request.sharedProfileId,
          attachmentIds: request.attachmentIds,
        },
        request.clientMessageId,
      );

      client.emit('message:ack', {
        conversationId: request.conversationId,
        messageId: result.data.id,
        sentAt: result.data.sentAt,
      });

      return {
        conversationId: request.conversationId,
        messageId: result.data.id,
        sentAt: result.data.sentAt,
      };
    });
  }

  @OnEvent('message.created')
  publishSavedMessage(message: { conversationId: string }) {
    this.server
      ?.to(conversationRoom(message.conversationId))
      .emit('message:new', message);
  }

  @SubscribeMessage('typing:start')
  startTyping(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    return this.execute(client, async (userId) => {
      this.consumeRateLimit(userId, 'typing');
      const request = await this.parsePayload(ConversationRoomDto, payload);
      await this.assertJoinedConversation(
        client,
        userId,
        request.conversationId,
      );
      this.startTypingState(client, request.conversationId, userId);
      return { conversationId: request.conversationId, isTyping: true };
    });
  }

  @SubscribeMessage('typing:stop')
  stopTypingEvent(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    return this.execute(client, async (userId) => {
      this.consumeRateLimit(userId, 'typing');
      const request = await this.parsePayload(ConversationRoomDto, payload);
      await this.assertJoinedConversation(
        client,
        userId,
        request.conversationId,
      );
      this.stopTyping(client, request.conversationId, userId);
      return { conversationId: request.conversationId, isTyping: false };
    });
  }

  @SubscribeMessage('message:read')
  markMessagesRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    return this.execute(client, async (userId) => {
      this.consumeRateLimit(userId, 'read');
      const request = await this.parsePayload(ReadMessagesDto, payload);
      const result = await this.messages.markMessagesRead(
        userId,
        request.conversationId,
        request.messageIds,
      );

      this.server
        ?.to(conversationRoom(request.conversationId))
        .except(userRoom(userId))
        .emit('message:read:ack', {
          conversationId: result.conversationId,
          readerId: userId,
          messages: result.messages,
        });

      return result;
    });
  }

  @SubscribeMessage('presence:query')
  queryPresence(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: unknown,
  ) {
    return this.execute(client, async (userId) => {
      this.consumeRateLimit(userId, 'presence');
      const request = await this.parsePayload(PresenceQueryDto, payload);
      const peers = await this.getVisibleConnectionIds(userId);
      const authorizedIds = new Set([userId, ...peers]);
      const users = request.userIds
        .filter((requestedId) => authorizedIds.has(requestedId))
        .map((requestedId) => ({
          userId: requestedId,
          status: this.presence.isOnline(requestedId) ? 'online' : 'offline',
        }));
      const result = { users };
      client.emit('presence:status', result);
      return result;
    });
  }

  private async authenticate(
    client: AuthenticatedSocket,
    next: (error?: Error) => void,
  ) {
    try {
      const headers = fromNodeHeaders(client.handshake.headers);
      const token = client.handshake.auth?.token;
      if (token !== undefined) {
        if (
          typeof token !== 'string' ||
          token.length === 0 ||
          token.length > 8192
        ) {
          next(new Error('Authentication required.'));
          return;
        }
        headers.set(
          'authorization',
          token.startsWith('Bearer ') ? token : `Bearer ${token}`,
        );
      }

      const session = await auth.api.getSession({ headers });
      const sessionExpiresAt = session
        ? new Date(session.session.expiresAt).getTime()
        : Number.NaN;
      if (
        !session?.user.id ||
        session.user.accountStatus === 'SUSPENDED' ||
        !Number.isFinite(sessionExpiresAt) ||
        sessionExpiresAt <= Date.now()
      ) {
        next(new Error('Authentication required.'));
        return;
      }

      const identity: AuthenticatedSocketData = {
        userId: session.user.id,
        sessionExpiresAt,
        sessionHeaders: headers,
      };
      client.data.authenticated = identity;
      next();
    } catch {
      this.logger.warn('Socket session validation failed');
      next(new Error('Authentication required.'));
    }
  }

  private async revalidateSocket(client: AuthenticatedSocket) {
    const identity = client.data.authenticated;
    if (!identity || identity.isRevalidating) {
      return;
    }

    identity.isRevalidating = true;
    try {
      const session = await auth.api.getSession({
        headers: identity.sessionHeaders,
      });
      const expiresAt = session
        ? new Date(session.session.expiresAt).getTime()
        : Number.NaN;
      if (
        !session?.user.id ||
        session.user.id !== identity.userId ||
        session.user.accountStatus === 'SUSPENDED' ||
        !Number.isFinite(expiresAt) ||
        expiresAt <= Date.now()
      ) {
        client.emit('message:error', {
          code: 'UNAUTHORIZED',
          message: 'Your session is no longer valid.',
        });
        client.disconnect(true);
        return;
      }

      identity.sessionExpiresAt = expiresAt;
      await this.revalidateConversationRooms(client);
    } catch {
      this.logger.warn('Socket session revalidation failed');
      client.emit('message:error', {
        code: 'UNAUTHORIZED',
        message: 'Your session could not be verified.',
      });
      client.disconnect(true);
    } finally {
      identity.isRevalidating = false;
    }
  }

  private async revalidateConversationRooms(client: AuthenticatedSocket) {
    const identity = client.data.authenticated;
    if (!identity) {
      return;
    }

    const conversationRooms = Array.from(client.rooms).filter((room) =>
      room.startsWith('conversation:'),
    );
    for (const room of conversationRooms) {
      const conversationId = room.slice('conversation:'.length);
      try {
        await this.conversations.getConversation(
          identity.userId,
          conversationId,
        );
      } catch {
        await client.leave(room);
        client.emit('message:error', {
          code: 'FORBIDDEN',
          message: 'Conversation access is no longer allowed.',
        });
      }
    }
  }

  private async execute<T>(
    client: AuthenticatedSocket,
    action: (userId: string) => Promise<T>,
  ): Promise<T | undefined> {
    const identity = client.data.authenticated;
    if (!identity || identity.sessionExpiresAt <= Date.now()) {
      client.emit('message:error', {
        code: 'UNAUTHORIZED',
        message: 'Authentication required.',
      });
      client.disconnect(true);
      return undefined;
    }

    try {
      return await action(identity.userId);
    } catch (error) {
      const response = this.toSocketError(error);
      if (response.code === 'INTERNAL_ERROR') {
        this.logger.error('Realtime event failed');
      }
      client.emit('message:error', response);
      return undefined;
    }
  }

  private async parsePayload<T extends object>(
    dtoClass: ClassConstructor<T>,
    payload: unknown,
  ): Promise<T> {
    if (
      payload === null ||
      typeof payload !== 'object' ||
      Array.isArray(payload)
    ) {
      throw new RealtimeEventError(
        'INVALID_PAYLOAD',
        'The event payload is invalid.',
      );
    }

    const dto = plainToInstance(dtoClass, payload);
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
      forbidUnknownValues: true,
    });
    if (errors.length > 0) {
      throw new RealtimeEventError(
        'INVALID_PAYLOAD',
        'The event payload is invalid.',
      );
    }
    return dto;
  }

  private consumeRateLimit(userId: string, name: RealtimeRateLimitName) {
    if (!this.rateLimiter.consume(userId, name)) {
      throw new RealtimeEventError(
        'RATE_LIMIT_EXCEEDED',
        'Too many requests. Try again shortly.',
      );
    }
  }

  private async assertJoinedConversation(
    client: AuthenticatedSocket,
    userId: string,
    conversationId: string,
  ) {
    await this.conversations.getConversation(userId, conversationId);
    if (!client.rooms.has(conversationRoom(conversationId))) {
      throw new ForbiddenException(
        'Join the conversation before sending typing updates',
      );
    }
  }

  private startTypingState(
    client: AuthenticatedSocket,
    conversationId: string,
    userId: string,
  ) {
    const key = `${conversationId}:${userId}`;
    const current = this.typingStates.get(key);
    if (current) {
      current.socketIds.add(client.id);
      clearTimeout(current.timer);
      current.timer = this.createTypingTimeout(key, conversationId, userId);
      return;
    }

    const state: TypingState = {
      socketIds: new Set([client.id]),
      timer: this.createTypingTimeout(key, conversationId, userId),
    };
    this.typingStates.set(key, state);
    this.server
      ?.to(conversationRoom(conversationId))
      .except(client.id)
      .emit('typing:update', {
        conversationId,
        userId,
        isTyping: true,
      });
  }

  private createTypingTimeout(
    key: string,
    conversationId: string,
    userId: string,
  ) {
    const expiration =
      this.config.get<RealtimeConfig>('app.realtime')?.typingExpirationMs ??
      5000;
    const timer = setTimeout(() => {
      const state = this.typingStates.get(key);
      if (!state) {
        return;
      }
      this.typingStates.delete(key);
      this.server
        ?.to(conversationRoom(conversationId))
        .except([...state.socketIds])
        .emit('typing:update', {
          conversationId,
          userId,
          isTyping: false,
        });
    }, expiration);
    timer.unref();
    return timer;
  }

  private stopTyping(
    client: AuthenticatedSocket,
    conversationId: string,
    userId: string,
  ) {
    const key = `${conversationId}:${userId}`;
    const state = this.typingStates.get(key);
    if (!state || !state.socketIds.delete(client.id)) {
      return;
    }

    if (state.socketIds.size > 0) {
      return;
    }

    clearTimeout(state.timer);
    this.typingStates.delete(key);
    this.server
      ?.to(conversationRoom(conversationId))
      .except(client.id)
      .emit('typing:update', {
        conversationId,
        userId,
        isTyping: false,
      });
  }

  private clearTypingForSocket(client: AuthenticatedSocket) {
    const identity = client.data.authenticated;
    if (!identity) {
      return;
    }

    for (const [key, state] of this.typingStates) {
      if (!state.socketIds.delete(client.id)) {
        continue;
      }
      if (state.socketIds.size > 0) {
        continue;
      }

      clearTimeout(state.timer);
      this.typingStates.delete(key);
      const separator = key.indexOf(':');
      const conversationId = key.slice(0, separator);
      this.server
        ?.to(conversationRoom(conversationId))
        .except(client.id)
        .emit('typing:update', {
          conversationId,
          userId: identity.userId,
          isTyping: false,
        });
    }
  }

  private async publishPresence(userId: string, status: 'online' | 'offline') {
    const peers = await this.getVisibleConnectionIds(userId);
    for (const peerId of peers) {
      this.server?.to(userRoom(peerId)).emit(`presence:${status}`, {
        userId,
        status,
      });
    }
  }

  private async getVisibleConnectionIds(userId: string): Promise<string[]> {
    const connections = await this.prisma.connection.findMany({
      where: {
        status: ConnectionStatus.ACCEPTED,
        OR: [{ requesterId: userId }, { recipientId: userId }],
      },
      select: { requesterId: true, recipientId: true },
    });
    const peerIds = [
      ...new Set(
        connections.map((connection) =>
          connection.requesterId === userId
            ? connection.recipientId
            : connection.requesterId,
        ),
      ),
    ];
    if (peerIds.length === 0) {
      return [];
    }

    const visibleUsers = await this.prisma.user.findMany({
      where: {
        id: { in: peerIds },
        profileVisibility: { not: Visibility.PRIVATE },
      },
      select: { id: true },
    });
    return visibleUsers.map((user) => user.id);
  }

  private toSocketError(error: unknown): {
    code: string;
    message: string;
  } {
    if (error instanceof RealtimeEventError) {
      return { code: error.code, message: error.message };
    }

    if (error instanceof ForbiddenException) {
      const detail = this.httpExceptionMessage(error).toLowerCase();
      if (detail.includes('blocked')) {
        return {
          code: 'USER_BLOCKED',
          message: 'Messaging is not allowed for this connection.',
        };
      }
      if (detail.includes('accepted connection')) {
        return {
          code: 'NOT_CONNECTED',
          message: 'Messaging requires an accepted connection.',
        };
      }
      if (detail.includes('join the conversation')) {
        return { code: 'FORBIDDEN', message: 'Join the conversation first.' };
      }
      return {
        code: 'CONVERSATION_NOT_FOUND',
        message: 'The requested conversation is unavailable.',
      };
    }

    if (error instanceof NotFoundException) {
      const isConversation = this.httpExceptionMessage(error)
        .toLowerCase()
        .includes('conversation');
      return {
        code: isConversation ? 'CONVERSATION_NOT_FOUND' : 'NOT_FOUND',
        message: isConversation
          ? 'The requested conversation is unavailable.'
          : 'The requested resource is unavailable.',
      };
    }

    if (error instanceof ConflictException) {
      return {
        code: 'CONFLICT',
        message: 'The client message ID has already been used.',
      };
    }

    if (error instanceof BadRequestException) {
      const detail = this.httpExceptionMessage(error).toLowerCase();
      return detail.includes('too long')
        ? {
            code: 'MESSAGE_TOO_LONG',
            message: 'Message exceeds the maximum length.',
          }
        : { code: 'INVALID_PAYLOAD', message: 'The event payload is invalid.' };
    }

    if (error instanceof HttpException && error.getStatus() === 401) {
      return { code: 'UNAUTHORIZED', message: 'Authentication required.' };
    }

    return {
      code: 'INTERNAL_ERROR',
      message: 'The request could not be completed.',
    };
  }

  private httpExceptionMessage(error: HttpException): string {
    const response = error.getResponse();
    if (typeof response === 'string') {
      return response;
    }
    if (
      typeof response === 'object' &&
      response !== null &&
      'message' in response
    ) {
      const message = response.message;
      return Array.isArray(message) ? message.join(' ') : String(message);
    }
    return '';
  }
}
