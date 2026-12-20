import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ConnectionsService } from '../connections/connections.service.js';
import { LevelsService } from '../levels/levels.service.js';
import { GetMessagesDto } from './dto/get-messages.dto.js';
import { SendMessageDto } from './dto/send-message.dto.js';
import { type ChatImageUploadFile } from '../../utils/cloudinary/cloudinary.utility.js';
export declare class MessagesService implements OnModuleInit, OnModuleDestroy {
    private readonly prisma;
    private readonly connections;
    private readonly events;
    private readonly levelsService;
    private readonly logger;
    private readonly uploadAttempts;
    private uploadRateLimitOperations;
    private cleanupTimer?;
    constructor(prisma: PrismaService, connections: ConnectionsService, events: EventEmitter2, levelsService: LevelsService);
    onModuleInit(): void;
    onModuleDestroy(): void;
    sendMessage(authenticatedUserId: string, conversationId: string, dto: SendMessageDto, clientMessageId?: string): Promise<{
        success: boolean;
        message: string;
        data: {
            id: string;
            conversationId: string;
            senderId: string;
            content: string | null;
            sharedProfileId: string | null;
            sentAt: Date;
            readAt: Date | null;
            sender: {
                id: string;
                name: string;
                avatarUrl: string | null;
            };
            sharedProfile: {
                id: string;
                name: string;
                avatarUrl: string | null;
                role: string | null;
            } | null;
            attachments: {
                id: string;
                fileUrl: string;
                fileType: string | null;
                fileName: string | null;
                fileSize: number | null;
                createdAt: Date;
            }[];
        };
    }>;
    uploadAttachments(authenticatedUserId: string, conversationId: string, files: ChatImageUploadFile[]): Promise<{
        attachments: {
            id: string;
            fileUrl: string;
            fileType: string | null;
            fileName: string | null;
            fileSize: number | null;
            createdAt: Date;
        }[];
    }>;
    getMessages(authenticatedUserId: string, conversationId: string, dto: GetMessagesDto): Promise<{
        messages: {
            id: string;
            conversationId: string;
            senderId: string;
            content: string | null;
            sharedProfileId: string | null;
            sentAt: Date;
            readAt: Date | null;
            sender: {
                id: string;
                name: string;
                avatarUrl: string | null;
            };
            sharedProfile: {
                id: string;
                name: string;
                avatarUrl: string | null;
                role: string | null;
            } | null;
            attachments: {
                id: string;
                fileUrl: string;
                fileType: string | null;
                fileName: string | null;
                fileSize: number | null;
                createdAt: Date;
            }[];
        }[];
        nextCursor: string | null;
        hasMore: boolean;
    }>;
    markMessagesRead(authenticatedUserId: string, conversationId: string, messageIds: string[]): Promise<{
        conversationId: string;
        messages: {
            id: string;
            readAt: Date | null;
        }[];
    }>;
    private serializeMessage;
    private serializeAttachment;
    private matchesMessageRetry;
    private getSafeFileName;
    assertUploadRateLimit(userId: string): void;
    private consumeUploadRateLimit;
    private getUploadExpiryCutoff;
    private cleanupExpiredChatImages;
    private cleanupPendingChatImages;
    private deleteUploadedChatImages;
}
