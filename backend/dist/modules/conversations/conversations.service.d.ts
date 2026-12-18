import { PrismaService } from '../../prisma/prisma.service.js';
import { ConnectionsService } from '../connections/connections.service.js';
export declare class ConversationsService {
    private readonly prisma;
    private readonly connections;
    constructor(prisma: PrismaService, connections: ConnectionsService);
    createOrGetConversation(authenticatedUserId: string, recipientId: string): Promise<{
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
    getConversations(authenticatedUserId: string): Promise<{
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
    getConversation(authenticatedUserId: string, conversationId: string): Promise<{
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
    private conversationInclude;
    private serializeConversation;
}
