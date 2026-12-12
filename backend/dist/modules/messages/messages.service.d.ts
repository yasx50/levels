import { PrismaService } from '../../prisma/prisma.service.js';
import { ConnectionsService } from '../connections/connections.service.js';
import { GetMessagesDto } from './dto/get-messages.dto.js';
import { SendMessageDto } from './dto/send-message.dto.js';
export declare class MessagesService {
    private readonly prisma;
    private readonly connections;
    constructor(prisma: PrismaService, connections: ConnectionsService);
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
            }[];
        };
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
}
