import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { MessagesService } from './messages.service.js';
import { SendMessageDto } from './dto/send-message.dto.js';
import { GetMessagesDto } from './dto/get-messages.dto.js';
export declare class MessagesController {
    private readonly messagesService;
    constructor(messagesService: MessagesService);
    sendMessage(conversationId: string, dto: SendMessageDto, request: AuthenticatedRequest): Promise<{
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
    getMessages(conversationId: string, dto: GetMessagesDto, request: AuthenticatedRequest): Promise<{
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
}
