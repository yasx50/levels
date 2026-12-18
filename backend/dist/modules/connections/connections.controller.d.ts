import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { ConnectionsService } from './connections.service.js';
export declare class ConnectionsController {
    private readonly connectionsService;
    constructor(connectionsService: ConnectionsService);
    sendRequest(recipientId: string, request: AuthenticatedRequest): Promise<{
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
    getReceivedRequests(request: AuthenticatedRequest): Promise<{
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
            recipientId: string;
            requesterId: string;
            respondedAt: Date | null;
        }[];
    }>;
    getSentRequests(request: AuthenticatedRequest): Promise<{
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
            recipientId: string;
            requesterId: string;
            respondedAt: Date | null;
        }[];
    }>;
    getAcceptedRequests(request: AuthenticatedRequest): Promise<{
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
            recipientId: string;
            requesterId: string;
            respondedAt: Date | null;
        }[];
    }>;
    acceptRequest(id: string, request: AuthenticatedRequest): Promise<{
        success: boolean;
        message: string;
        data: {
            id: string;
            createdAt: Date;
            status: import("@prisma/client").$Enums.ConnectionStatus;
            recipientId: string;
            requesterId: string;
            respondedAt: Date | null;
        };
    }>;
    rejectRequest(id: string, request: AuthenticatedRequest): Promise<{
        success: boolean;
        message: string;
        data: {
            id: string;
            createdAt: Date;
            status: import("@prisma/client").$Enums.ConnectionStatus;
            recipientId: string;
            requesterId: string;
            respondedAt: Date | null;
        };
    }>;
}
