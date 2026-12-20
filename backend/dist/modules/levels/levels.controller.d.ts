import { type AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { LevelsService } from './levels.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
export declare class LevelsController {
    private readonly levelsService;
    private readonly prisma;
    constructor(levelsService: LevelsService, prisma: PrismaService);
    getAllLevels(): Promise<{
        name: string;
        levelNumber: number;
        scoreThreshold: import("@prisma/client/runtime/library").Decimal;
        themeConfig: import("@prisma/client/runtime/library").JsonValue | null;
        description: string | null;
    }[]>;
    getUserLevel(userId: string): Promise<{
        userId: string;
        currentLevel: number;
        currentLevelName: string;
        score: number;
        nextLevel: null;
        nextLevelName: null;
        targetScore: null;
        progress: number;
        scoreProgress: number;
        requirementsProgress: number;
        requirements: {
            completed: string[];
            missing: never[];
        };
        primaryMissingRequirement: null;
        breakdown: {
            projectDepthPts: number;
            weightedAcks: number;
            effectiveConnections: number;
            evidencePts: number;
            activityPts: number;
            pillars: {
                projects: number;
                acknowledgements: number;
                connections: number;
                evidence: number;
                activity: number;
            };
        };
        levelHistory: ({
            level: {
                name: string;
                levelNumber: number;
                scoreThreshold: import("@prisma/client/runtime/library").Decimal;
                themeConfig: import("@prisma/client/runtime/library").JsonValue | null;
                description: string | null;
            };
        } & {
            id: string;
            userId: string;
            levelNumber: number;
            previousLevelNumber: number | null;
            reason: string | null;
            scoreAtTime: import("@prisma/client/runtime/library").Decimal;
            achievedAt: Date;
        })[];
    } | {
        userId: string;
        currentLevel: number;
        currentLevelName: string;
        score: number;
        nextLevel: number;
        nextLevelName: string;
        targetScore: number;
        progress: number;
        scoreProgress: number;
        requirementsProgress: number;
        requirements: {
            completed: string[];
            missing: {
                key: import("../../config/levels.config.js").LevelRequirementKey;
                label: string;
                estimatedRemaining: number | null;
            }[];
        };
        primaryMissingRequirement: string | null;
        breakdown: {
            projectDepthPts: number;
            weightedAcks: number;
            effectiveConnections: number;
            evidencePts: number;
            activityPts: number;
            pillars: {
                projects: number;
                acknowledgements: number;
                connections: number;
                evidence: number;
                activity: number;
            };
        };
        levelHistory: ({
            level: {
                name: string;
                levelNumber: number;
                scoreThreshold: import("@prisma/client/runtime/library").Decimal;
                themeConfig: import("@prisma/client/runtime/library").JsonValue | null;
                description: string | null;
            };
        } & {
            id: string;
            userId: string;
            levelNumber: number;
            previousLevelNumber: number | null;
            reason: string | null;
            scoreAtTime: import("@prisma/client/runtime/library").Decimal;
            achievedAt: Date;
        })[];
    }>;
    getMyLevel(request: AuthenticatedRequest): Promise<{
        userId: string;
        currentLevel: number;
        currentLevelName: string;
        score: number;
        nextLevel: null;
        nextLevelName: null;
        targetScore: null;
        progress: number;
        scoreProgress: number;
        requirementsProgress: number;
        requirements: {
            completed: string[];
            missing: never[];
        };
        primaryMissingRequirement: null;
        breakdown: {
            projectDepthPts: number;
            weightedAcks: number;
            effectiveConnections: number;
            evidencePts: number;
            activityPts: number;
            pillars: {
                projects: number;
                acknowledgements: number;
                connections: number;
                evidence: number;
                activity: number;
            };
        };
        levelHistory: ({
            level: {
                name: string;
                levelNumber: number;
                scoreThreshold: import("@prisma/client/runtime/library").Decimal;
                themeConfig: import("@prisma/client/runtime/library").JsonValue | null;
                description: string | null;
            };
        } & {
            id: string;
            userId: string;
            levelNumber: number;
            previousLevelNumber: number | null;
            reason: string | null;
            scoreAtTime: import("@prisma/client/runtime/library").Decimal;
            achievedAt: Date;
        })[];
    } | {
        userId: string;
        currentLevel: number;
        currentLevelName: string;
        score: number;
        nextLevel: number;
        nextLevelName: string;
        targetScore: number;
        progress: number;
        scoreProgress: number;
        requirementsProgress: number;
        requirements: {
            completed: string[];
            missing: {
                key: import("../../config/levels.config.js").LevelRequirementKey;
                label: string;
                estimatedRemaining: number | null;
            }[];
        };
        primaryMissingRequirement: string | null;
        breakdown: {
            projectDepthPts: number;
            weightedAcks: number;
            effectiveConnections: number;
            evidencePts: number;
            activityPts: number;
            pillars: {
                projects: number;
                acknowledgements: number;
                connections: number;
                evidence: number;
                activity: number;
            };
        };
        levelHistory: ({
            level: {
                name: string;
                levelNumber: number;
                scoreThreshold: import("@prisma/client/runtime/library").Decimal;
                themeConfig: import("@prisma/client/runtime/library").JsonValue | null;
                description: string | null;
            };
        } & {
            id: string;
            userId: string;
            levelNumber: number;
            previousLevelNumber: number | null;
            reason: string | null;
            scoreAtTime: import("@prisma/client/runtime/library").Decimal;
            achievedAt: Date;
        })[];
    }>;
    getMyProgress(request: AuthenticatedRequest): Promise<{
        userId: string;
        currentLevel: number;
        currentLevelName: string;
        score: number;
        nextLevel: null;
        nextLevelName: null;
        targetScore: null;
        progress: number;
        scoreProgress: number;
        requirementsProgress: number;
        requirements: {
            completed: string[];
            missing: never[];
        };
        primaryMissingRequirement: null;
        breakdown: {
            projectDepthPts: number;
            weightedAcks: number;
            effectiveConnections: number;
            evidencePts: number;
            activityPts: number;
            pillars: {
                projects: number;
                acknowledgements: number;
                connections: number;
                evidence: number;
                activity: number;
            };
        };
        levelHistory: ({
            level: {
                name: string;
                levelNumber: number;
                scoreThreshold: import("@prisma/client/runtime/library").Decimal;
                themeConfig: import("@prisma/client/runtime/library").JsonValue | null;
                description: string | null;
            };
        } & {
            id: string;
            userId: string;
            levelNumber: number;
            previousLevelNumber: number | null;
            reason: string | null;
            scoreAtTime: import("@prisma/client/runtime/library").Decimal;
            achievedAt: Date;
        })[];
    } | {
        userId: string;
        currentLevel: number;
        currentLevelName: string;
        score: number;
        nextLevel: number;
        nextLevelName: string;
        targetScore: number;
        progress: number;
        scoreProgress: number;
        requirementsProgress: number;
        requirements: {
            completed: string[];
            missing: {
                key: import("../../config/levels.config.js").LevelRequirementKey;
                label: string;
                estimatedRemaining: number | null;
            }[];
        };
        primaryMissingRequirement: string | null;
        breakdown: {
            projectDepthPts: number;
            weightedAcks: number;
            effectiveConnections: number;
            evidencePts: number;
            activityPts: number;
            pillars: {
                projects: number;
                acknowledgements: number;
                connections: number;
                evidence: number;
                activity: number;
            };
        };
        levelHistory: ({
            level: {
                name: string;
                levelNumber: number;
                scoreThreshold: import("@prisma/client/runtime/library").Decimal;
                themeConfig: import("@prisma/client/runtime/library").JsonValue | null;
                description: string | null;
            };
        } & {
            id: string;
            userId: string;
            levelNumber: number;
            previousLevelNumber: number | null;
            reason: string | null;
            scoreAtTime: import("@prisma/client/runtime/library").Decimal;
            achievedAt: Date;
        })[];
    }>;
    getMyHistory(request: AuthenticatedRequest): Promise<({
        level: {
            name: string;
            levelNumber: number;
            scoreThreshold: import("@prisma/client/runtime/library").Decimal;
            themeConfig: import("@prisma/client/runtime/library").JsonValue | null;
            description: string | null;
        };
    } & {
        id: string;
        userId: string;
        levelNumber: number;
        previousLevelNumber: number | null;
        reason: string | null;
        scoreAtTime: import("@prisma/client/runtime/library").Decimal;
        achievedAt: Date;
    })[]>;
    getMyBreakdown(request: AuthenticatedRequest): Promise<{
        score: number;
        projectDepthPts: number;
        weightedAcks: number;
        effectiveConnections: number;
        evidencePts: number;
        activityPts: number;
        pillars: {
            projects: number;
            acknowledgements: number;
            connections: number;
            evidence: number;
            activity: number;
        };
    }>;
    review(userId: string, request: AuthenticatedRequest): Promise<{
        userId: string;
        levelReviewStatus: string;
    }>;
    approve(userId: string, request: AuthenticatedRequest): Promise<{
        userId: string;
        score: number;
        previousLevel: number | undefined;
        currentLevel: number;
        levelName: string;
        levelChanged: boolean;
        breakdown: {
            projectDepthPts: number;
            weightedAcks: number;
            effectiveConnections: number;
            evidencePts: number;
            activityPts: number;
            pillars: {
                projects: number;
                acknowledgements: number;
                connections: number;
                evidence: number;
                activity: number;
            };
        };
    }>;
    revoke(userId: string, request: AuthenticatedRequest): Promise<{
        userId: string;
        levelReviewStatus: string;
    }>;
    demote(userId: string, request: AuthenticatedRequest, body: {
        reason?: string;
    }): Promise<{
        userId: string;
        demoted: boolean;
        requiresManualAction: boolean;
    }>;
    private assertAdmin;
}
