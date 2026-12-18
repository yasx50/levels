import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { NotificationsService } from './notifications.service.js';
export declare class NotificationsController {
    private readonly notifications;
    constructor(notifications: NotificationsService);
    getNotifications(request: AuthenticatedRequest): Promise<{
        actor: {
            id: string;
            name: string;
            avatarUrl: string | null;
            role: string | null;
            field: string | null;
            bio: string | null;
            location: string | null;
        } | null;
        id: string;
        createdAt: Date;
        type: import("@prisma/client").$Enums.NotificationType;
        objectType: string | null;
        objectId: string | null;
        isRead: boolean;
    }[]>;
}
