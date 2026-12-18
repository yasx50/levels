import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { ConversationsService } from './conversations.service.js';
import { CreateConversationDto } from './dto/create-conversation.dto.js';
export declare class ConversationsController {
    private readonly conversationsService;
    constructor(conversationsService: ConversationsService);
    createOrGet(dto: CreateConversationDto, request: AuthenticatedRequest): Promise<{
        success: boolean;
        message: string;
        data: {
            id: string;
            pairKey: string | undefined;
            otherParticipant: {
                id: string;
                name: string | null;
                avatarUrl: string | null;
                role: string | null;
                field: string | null;
                bio: string | null;
                location: string | null;
                availability: string | null;
                level: {
                    number: number;
                    name: string;
                } | null;
            };
            createdAt: Date;
        };
    }>;
    getMyConversations(request: AuthenticatedRequest): Promise<{
        success: boolean;
        message: string;
        data: {
            latestMessage: string | null;
            latestMessageTimestamp: Date;
            unreadCount: number;
            id: string;
            pairKey: string | undefined;
            otherParticipant: {
                id: string;
                name: string | null;
                avatarUrl: string | null;
                role: string | null;
                field: string | null;
                bio: string | null;
                location: string | null;
                availability: string | null;
                level: {
                    number: number;
                    name: string;
                } | null;
            };
            createdAt: Date;
        }[];
    }>;
    getConversation(id: string, request: AuthenticatedRequest): Promise<{
        success: boolean;
        message: string;
        data: {
            id: string;
            pairKey: string | undefined;
            otherParticipant: {
                id: string;
                name: string | null;
                avatarUrl: string | null;
                role: string | null;
                field: string | null;
                bio: string | null;
                location: string | null;
                availability: string | null;
                level: {
                    number: number;
                    name: string;
                } | null;
            };
            createdAt: Date;
        };
    }>;
}
