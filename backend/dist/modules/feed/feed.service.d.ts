import { PrismaService } from '../../prisma/prisma.service.js';
type FeedItem = {
    id: string;
    activityType: string;
    actor: {
        id: string;
        name: string;
        avatarUrl: string | null;
        levelNumber: number;
        levelName: string | null;
    };
    actionText: string;
    sourceType: string;
    sourceId: string;
    createdAt: string;
    mutualConnections: number;
    mutualSkills: number;
    connectedWithViewer: boolean;
    content: Record<string, unknown>;
    secondaryActor?: {
        id: string;
        name: string;
        avatarUrl: string | null;
    };
};
export declare class FeedService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getFeed(viewerId: string, scope?: string, type?: string, cursorValue?: string, limit?: number): Promise<{
        items: FeedItem[];
        nextCursor: string | null;
    }>;
    private encodeCursor;
    private decodeCursor;
}
export {};
