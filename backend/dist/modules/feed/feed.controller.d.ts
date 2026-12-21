import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { FeedService } from './feed.service.js';
export declare class FeedController {
    private readonly feedService;
    constructor(feedService: FeedService);
    getFeed(request: AuthenticatedRequest, scope?: string, type?: string, cursor?: string, limit?: string): Promise<{
        items: {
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
        }[];
        nextCursor: string | null;
    }>;
}
