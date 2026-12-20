import { PrismaService } from '../../prisma/prisma.service.js';
import { LevelsService } from '../levels/levels.service.js';
export declare class ConnectionsService {
    private readonly prisma;
    private readonly levelsService;
    constructor(prisma: PrismaService, levelsService: LevelsService);
    assertCanCommunicate(firstUserId: string, secondUserId: string): Promise<void>;
    getReceivedRequests(userId: string): Promise<{
        success: boolean;
        message: string;
        data: {
            requester: Omit<{
                id: string;
                name: string;
                image: string | null;
                bio: string | null;
                field: string | null;
                role: string | null;
                location: string | null;
                locationVisible: boolean;
                avatarUrl: string | null;
                profileVisibility: import("@prisma/client").$Enums.Visibility;
            }, "bio" | "field" | "role" | "location" | "locationVisible" | "profileVisibility"> & {
                location?: string | null | undefined;
                role?: string | null | undefined;
                field?: string | null | undefined;
                bio?: string | null | undefined;
            };
            id: string;
            createdAt: Date;
            status: import("@prisma/client").$Enums.ConnectionStatus;
            requesterId: string;
            recipientId: string;
            respondedAt: Date | null;
        }[];
    }>;
    getSentRequests(userId: string): Promise<{
        success: boolean;
        message: string;
        data: {
            recipient: Omit<{
                id: string;
                name: string;
                image: string | null;
                bio: string | null;
                field: string | null;
                role: string | null;
                location: string | null;
                locationVisible: boolean;
                avatarUrl: string | null;
                profileVisibility: import("@prisma/client").$Enums.Visibility;
            }, "bio" | "field" | "role" | "location" | "locationVisible" | "profileVisibility"> & {
                location?: string | null | undefined;
                role?: string | null | undefined;
                field?: string | null | undefined;
                bio?: string | null | undefined;
            };
            id: string;
            createdAt: Date;
            status: import("@prisma/client").$Enums.ConnectionStatus;
            requesterId: string;
            recipientId: string;
            respondedAt: Date | null;
        }[];
    }>;
    getAcceptedRequests(userId: string): Promise<{
        success: boolean;
        message: string;
        data: {
            requester: Omit<{
                id: string;
                name: string;
                image: string | null;
                bio: string | null;
                field: string | null;
                role: string | null;
                location: string | null;
                locationVisible: boolean;
                avatarUrl: string | null;
                profileVisibility: import("@prisma/client").$Enums.Visibility;
            }, "bio" | "field" | "role" | "location" | "locationVisible" | "profileVisibility"> & {
                location?: string | null | undefined;
                role?: string | null | undefined;
                field?: string | null | undefined;
                bio?: string | null | undefined;
            };
            recipient: Omit<{
                id: string;
                name: string;
                image: string | null;
                bio: string | null;
                field: string | null;
                role: string | null;
                location: string | null;
                locationVisible: boolean;
                avatarUrl: string | null;
                profileVisibility: import("@prisma/client").$Enums.Visibility;
            }, "bio" | "field" | "role" | "location" | "locationVisible" | "profileVisibility"> & {
                location?: string | null | undefined;
                role?: string | null | undefined;
                field?: string | null | undefined;
                bio?: string | null | undefined;
            };
            id: string;
            createdAt: Date;
            status: import("@prisma/client").$Enums.ConnectionStatus;
            requesterId: string;
            recipientId: string;
            respondedAt: Date | null;
        }[];
    }>;
    private serializeProfile;
    acceptRequest(connectionId: string, userId: string): Promise<{
        success: boolean;
        message: string;
        data: {
            id: string;
            createdAt: Date;
            status: import("@prisma/client").$Enums.ConnectionStatus;
            requesterId: string;
            recipientId: string;
            respondedAt: Date | null;
        };
    }>;
    rejectRequest(connectionId: string, userId: string): Promise<{
        success: boolean;
        message: string;
        data: {
            id: string;
            createdAt: Date;
            status: import("@prisma/client").$Enums.ConnectionStatus;
            requesterId: string;
            recipientId: string;
            respondedAt: Date | null;
        };
    }>;
    sendRequest(requesterId: string, recipientId: string): Promise<{
        success: boolean;
        message: string;
        data: {
            id: string;
            requesterId: string;
            recipientId: string;
            status: import("@prisma/client").$Enums.ConnectionStatus;
            createdAt: Date;
        };
    }>;
    private assertCanRespond;
}
