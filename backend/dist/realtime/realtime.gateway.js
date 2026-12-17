var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var RealtimeGateway_1;
import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, Logger, NotFoundException, } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ConnectedSocket, MessageBody, SubscribeMessage, WebSocketGateway, } from '@nestjs/websockets';
import { ConnectionStatus, Visibility } from '@prisma/client';
import { OnEvent } from '@nestjs/event-emitter';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { fromNodeHeaders } from 'better-auth/node';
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
const userRoom = (userId) => `user:${userId}`;
const conversationRoom = (conversationId) => `conversation:${conversationId}`;
class RealtimeEventError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.code = code;
    }
}
let RealtimeGateway = RealtimeGateway_1 = class RealtimeGateway {
    config;
    prisma;
    conversations;
    messages;
    presence;
    rateLimiter;
    logger = new Logger(RealtimeGateway_1.name);
    typingStates = new Map();
    server;
    constructor(config, prisma, conversations, messages, presence, rateLimiter) {
        this.config = config;
        this.prisma = prisma;
        this.conversations = conversations;
        this.messages = messages;
        this.presence = presence;
        this.rateLimiter = rateLimiter;
    }
    afterInit(server) {
        this.server = server;
        server.use((client, next) => {
            void this.authenticate(client, next);
        });
    }
    async handleConnection(client) {
        const identity = client.data.authenticated;
        if (!identity) {
            client.disconnect(true);
            return;
        }
        const revalidationMs = this.config.get('app.realtime')?.sessionRevalidationMs ??
            60_000;
        identity.revalidationTimer = setInterval(() => {
            void this.revalidateSocket(client);
        }, revalidationMs);
        identity.revalidationTimer.unref();
        await client.join(userRoom(identity.userId));
        if (this.presence.addSocket(identity.userId, client.id)) {
            try {
                await this.publishPresence(identity.userId, 'online');
            }
            catch {
                this.logger.error('Failed to publish online presence');
            }
        }
    }
    async handleDisconnect(client) {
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
            }
            catch {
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
    joinConversation(client, payload) {
        return this.execute(client, async (userId) => {
            this.consumeRateLimit(userId, 'join');
            const request = await this.parsePayload(ConversationRoomDto, payload);
            await this.conversations.getConversation(userId, request.conversationId);
            await client.join(conversationRoom(request.conversationId));
            return { conversationId: request.conversationId, joined: true };
        });
    }
    leaveConversation(client, payload) {
        return this.execute(client, async (userId) => {
            const request = await this.parsePayload(ConversationRoomDto, payload);
            this.stopTyping(client, request.conversationId, userId);
            await client.leave(conversationRoom(request.conversationId));
            return { conversationId: request.conversationId, left: true };
        });
    }
    sendMessage(client, payload) {
        return this.execute(client, async (userId) => {
            this.consumeRateLimit(userId, 'message');
            const request = await this.parsePayload(RealtimeSendMessageDto, payload);
            const maxMessageLength = this.config.get('app.realtime')?.maxMessageLength ??
                5000;
            if (request.content && request.content.trim().length > maxMessageLength) {
                throw new RealtimeEventError('MESSAGE_TOO_LONG', 'Message exceeds the maximum length.');
            }
            const result = await this.messages.sendMessage(userId, request.conversationId, {
                content: request.content,
                sharedProfileId: request.sharedProfileId,
                attachmentIds: request.attachmentIds,
            }, request.clientMessageId);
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
    publishSavedMessage(message) {
        this.server
            ?.to(conversationRoom(message.conversationId))
            .emit('message:new', message);
    }
    startTyping(client, payload) {
        return this.execute(client, async (userId) => {
            this.consumeRateLimit(userId, 'typing');
            const request = await this.parsePayload(ConversationRoomDto, payload);
            await this.assertJoinedConversation(client, userId, request.conversationId);
            this.startTypingState(client, request.conversationId, userId);
            return { conversationId: request.conversationId, isTyping: true };
        });
    }
    stopTypingEvent(client, payload) {
        return this.execute(client, async (userId) => {
            this.consumeRateLimit(userId, 'typing');
            const request = await this.parsePayload(ConversationRoomDto, payload);
            await this.assertJoinedConversation(client, userId, request.conversationId);
            this.stopTyping(client, request.conversationId, userId);
            return { conversationId: request.conversationId, isTyping: false };
        });
    }
    markMessagesRead(client, payload) {
        return this.execute(client, async (userId) => {
            this.consumeRateLimit(userId, 'read');
            const request = await this.parsePayload(ReadMessagesDto, payload);
            const result = await this.messages.markMessagesRead(userId, request.conversationId, request.messageIds);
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
    queryPresence(client, payload) {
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
    async authenticate(client, next) {
        try {
            const headers = fromNodeHeaders(client.handshake.headers);
            const token = client.handshake.auth?.token;
            if (token !== undefined) {
                if (typeof token !== 'string' ||
                    token.length === 0 ||
                    token.length > 8192) {
                    next(new Error('Authentication required.'));
                    return;
                }
                headers.set('authorization', token.startsWith('Bearer ') ? token : `Bearer ${token}`);
            }
            const session = await auth.api.getSession({ headers });
            const sessionExpiresAt = session
                ? new Date(session.session.expiresAt).getTime()
                : Number.NaN;
            if (!session?.user.id ||
                !Number.isFinite(sessionExpiresAt) ||
                sessionExpiresAt <= Date.now()) {
                next(new Error('Authentication required.'));
                return;
            }
            const identity = {
                userId: session.user.id,
                sessionExpiresAt,
                sessionHeaders: headers,
            };
            client.data.authenticated = identity;
            next();
        }
        catch {
            this.logger.warn('Socket session validation failed');
            next(new Error('Authentication required.'));
        }
    }
    async revalidateSocket(client) {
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
            if (!session?.user.id ||
                session.user.id !== identity.userId ||
                !Number.isFinite(expiresAt) ||
                expiresAt <= Date.now()) {
                client.emit('message:error', {
                    code: 'UNAUTHORIZED',
                    message: 'Your session is no longer valid.',
                });
                client.disconnect(true);
                return;
            }
            identity.sessionExpiresAt = expiresAt;
            await this.revalidateConversationRooms(client);
        }
        catch {
            this.logger.warn('Socket session revalidation failed');
            client.emit('message:error', {
                code: 'UNAUTHORIZED',
                message: 'Your session could not be verified.',
            });
            client.disconnect(true);
        }
        finally {
            identity.isRevalidating = false;
        }
    }
    async revalidateConversationRooms(client) {
        const identity = client.data.authenticated;
        if (!identity) {
            return;
        }
        const conversationRooms = Array.from(client.rooms).filter((room) => room.startsWith('conversation:'));
        for (const room of conversationRooms) {
            const conversationId = room.slice('conversation:'.length);
            try {
                await this.conversations.getConversation(identity.userId, conversationId);
            }
            catch {
                await client.leave(room);
                client.emit('message:error', {
                    code: 'FORBIDDEN',
                    message: 'Conversation access is no longer allowed.',
                });
            }
        }
    }
    async execute(client, action) {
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
        }
        catch (error) {
            const response = this.toSocketError(error);
            if (response.code === 'INTERNAL_ERROR') {
                this.logger.error('Realtime event failed');
            }
            client.emit('message:error', response);
            return undefined;
        }
    }
    async parsePayload(dtoClass, payload) {
        if (payload === null ||
            typeof payload !== 'object' ||
            Array.isArray(payload)) {
            throw new RealtimeEventError('INVALID_PAYLOAD', 'The event payload is invalid.');
        }
        const dto = plainToInstance(dtoClass, payload);
        const errors = await validate(dto, {
            whitelist: true,
            forbidNonWhitelisted: true,
            forbidUnknownValues: true,
        });
        if (errors.length > 0) {
            throw new RealtimeEventError('INVALID_PAYLOAD', 'The event payload is invalid.');
        }
        return dto;
    }
    consumeRateLimit(userId, name) {
        if (!this.rateLimiter.consume(userId, name)) {
            throw new RealtimeEventError('RATE_LIMIT_EXCEEDED', 'Too many requests. Try again shortly.');
        }
    }
    async assertJoinedConversation(client, userId, conversationId) {
        await this.conversations.getConversation(userId, conversationId);
        if (!client.rooms.has(conversationRoom(conversationId))) {
            throw new ForbiddenException('Join the conversation before sending typing updates');
        }
    }
    startTypingState(client, conversationId, userId) {
        const key = `${conversationId}:${userId}`;
        const current = this.typingStates.get(key);
        if (current) {
            current.socketIds.add(client.id);
            clearTimeout(current.timer);
            current.timer = this.createTypingTimeout(key, conversationId, userId);
            return;
        }
        const state = {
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
    createTypingTimeout(key, conversationId, userId) {
        const expiration = this.config.get('app.realtime')?.typingExpirationMs ??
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
    stopTyping(client, conversationId, userId) {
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
    clearTypingForSocket(client) {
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
    async publishPresence(userId, status) {
        const peers = await this.getVisibleConnectionIds(userId);
        for (const peerId of peers) {
            this.server?.to(userRoom(peerId)).emit(`presence:${status}`, {
                userId,
                status,
            });
        }
    }
    async getVisibleConnectionIds(userId) {
        const connections = await this.prisma.connection.findMany({
            where: {
                status: ConnectionStatus.ACCEPTED,
                OR: [{ requesterId: userId }, { recipientId: userId }],
            },
            select: { requesterId: true, recipientId: true },
        });
        const peerIds = [
            ...new Set(connections.map((connection) => connection.requesterId === userId
                ? connection.recipientId
                : connection.requesterId)),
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
    toSocketError(error) {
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
    httpExceptionMessage(error) {
        const response = error.getResponse();
        if (typeof response === 'string') {
            return response;
        }
        if (typeof response === 'object' &&
            response !== null &&
            'message' in response) {
            const message = response.message;
            return Array.isArray(message) ? message.join(' ') : String(message);
        }
        return '';
    }
};
__decorate([
    SubscribeMessage('conversation:join'),
    __param(0, ConnectedSocket()),
    __param(1, MessageBody()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], RealtimeGateway.prototype, "joinConversation", null);
__decorate([
    SubscribeMessage('conversation:leave'),
    __param(0, ConnectedSocket()),
    __param(1, MessageBody()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], RealtimeGateway.prototype, "leaveConversation", null);
__decorate([
    SubscribeMessage('message:send'),
    __param(0, ConnectedSocket()),
    __param(1, MessageBody()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], RealtimeGateway.prototype, "sendMessage", null);
__decorate([
    OnEvent('message.created'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], RealtimeGateway.prototype, "publishSavedMessage", null);
__decorate([
    SubscribeMessage('typing:start'),
    __param(0, ConnectedSocket()),
    __param(1, MessageBody()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], RealtimeGateway.prototype, "startTyping", null);
__decorate([
    SubscribeMessage('typing:stop'),
    __param(0, ConnectedSocket()),
    __param(1, MessageBody()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], RealtimeGateway.prototype, "stopTypingEvent", null);
__decorate([
    SubscribeMessage('message:read'),
    __param(0, ConnectedSocket()),
    __param(1, MessageBody()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], RealtimeGateway.prototype, "markMessagesRead", null);
__decorate([
    SubscribeMessage('presence:query'),
    __param(0, ConnectedSocket()),
    __param(1, MessageBody()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], RealtimeGateway.prototype, "queryPresence", null);
RealtimeGateway = RealtimeGateway_1 = __decorate([
    Injectable(),
    WebSocketGateway({ transports: ['websocket', 'polling'] }),
    __metadata("design:paramtypes", [ConfigService,
        PrismaService,
        ConversationsService,
        MessagesService,
        RealtimePresenceService,
        RealtimeRateLimiterService])
], RealtimeGateway);
export { RealtimeGateway };
//# sourceMappingURL=realtime.gateway.js.map