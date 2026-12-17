import { OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit } from '@nestjs/websockets';
import type { Server } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service.js';
import { ConversationsService } from '../modules/conversations/conversations.service.js';
import { MessagesService } from '../modules/messages/messages.service.js';
import { RealtimePresenceService } from './realtime-presence.service.js';
import { RealtimeRateLimiterService } from './realtime-rate-limiter.service.js';
import type { AuthenticatedSocket } from './realtime.types.js';
export declare class RealtimeGateway implements OnGatewayInit<Server>, OnGatewayConnection<AuthenticatedSocket>, OnGatewayDisconnect<AuthenticatedSocket>, OnModuleDestroy {
    private readonly config;
    private readonly prisma;
    private readonly conversations;
    private readonly messages;
    private readonly presence;
    private readonly rateLimiter;
    private readonly logger;
    private readonly typingStates;
    private server?;
    constructor(config: ConfigService, prisma: PrismaService, conversations: ConversationsService, messages: MessagesService, presence: RealtimePresenceService, rateLimiter: RealtimeRateLimiterService);
    afterInit(server: Server): void;
    handleConnection(client: AuthenticatedSocket): Promise<void>;
    handleDisconnect(client: AuthenticatedSocket): Promise<void>;
    onModuleDestroy(): void;
    joinConversation(client: AuthenticatedSocket, payload: unknown): Promise<{
        conversationId: string;
        joined: boolean;
    } | undefined>;
    leaveConversation(client: AuthenticatedSocket, payload: unknown): Promise<{
        conversationId: string;
        left: boolean;
    } | undefined>;
    sendMessage(client: AuthenticatedSocket, payload: unknown): Promise<{
        conversationId: string;
        messageId: string;
        sentAt: Date;
    } | undefined>;
    publishSavedMessage(message: {
        conversationId: string;
    }): void;
    startTyping(client: AuthenticatedSocket, payload: unknown): Promise<{
        conversationId: string;
        isTyping: boolean;
    } | undefined>;
    stopTypingEvent(client: AuthenticatedSocket, payload: unknown): Promise<{
        conversationId: string;
        isTyping: boolean;
    } | undefined>;
    markMessagesRead(client: AuthenticatedSocket, payload: unknown): Promise<{
        conversationId: string;
        messages: {
            id: string;
            readAt: Date | null;
        }[];
    } | undefined>;
    queryPresence(client: AuthenticatedSocket, payload: unknown): Promise<{
        users: {
            userId: string;
            status: string;
        }[];
    } | undefined>;
    private authenticate;
    private revalidateSocket;
    private revalidateConversationRooms;
    private execute;
    private parsePayload;
    private consumeRateLimit;
    private assertJoinedConversation;
    private startTypingState;
    private createTypingTimeout;
    private stopTyping;
    private clearTypingForSocket;
    private publishPresence;
    private getVisibleConnectionIds;
    private toSocketError;
    private httpExceptionMessage;
}
