import { PrismaService } from '../../prisma/prisma.service.js';
export declare class NotificationsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getNotifications(userId: string): Promise<{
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
