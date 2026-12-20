import { OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { type LevelRequirementKey } from '../../config/levels.config.js';
import { PrismaService } from '../../prisma/prisma.service.js';
export declare const sat: (x: number, k: number) => number;
type PillarBreakdown = {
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
export declare class LevelsService implements OnModuleInit {
    private readonly prisma;
    constructor(prisma: PrismaService);
    onModuleInit(): Promise<void>;
    getAllLevels(): Promise<{
        name: string;
        levelNumber: number;
        scoreThreshold: Prisma.Decimal;
        themeConfig: Prisma.JsonValue | null;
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
        breakdown: PillarBreakdown;
        levelHistory: ({
            level: {
                name: string;
                levelNumber: number;
                scoreThreshold: Prisma.Decimal;
                themeConfig: Prisma.JsonValue | null;
                description: string | null;
            };
        } & {
            id: string;
            userId: string;
            levelNumber: number;
            previousLevelNumber: number | null;
            reason: string | null;
            scoreAtTime: Prisma.Decimal;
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
                key: LevelRequirementKey;
                label: string;
                estimatedRemaining: number | null;
            }[];
        };
        primaryMissingRequirement: string | null;
        breakdown: PillarBreakdown;
        levelHistory: ({
            level: {
                name: string;
                levelNumber: number;
                scoreThreshold: Prisma.Decimal;
                themeConfig: Prisma.JsonValue | null;
                description: string | null;
            };
        } & {
            id: string;
            userId: string;
            levelNumber: number;
            previousLevelNumber: number | null;
            reason: string | null;
            scoreAtTime: Prisma.Decimal;
            achievedAt: Date;
        })[];
    }>;
    getProgress(userId: string): Promise<{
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
        breakdown: PillarBreakdown;
        levelHistory: ({
            level: {
                name: string;
                levelNumber: number;
                scoreThreshold: Prisma.Decimal;
                themeConfig: Prisma.JsonValue | null;
                description: string | null;
            };
        } & {
            id: string;
            userId: string;
            levelNumber: number;
            previousLevelNumber: number | null;
            reason: string | null;
            scoreAtTime: Prisma.Decimal;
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
                key: LevelRequirementKey;
                label: string;
                estimatedRemaining: number | null;
            }[];
        };
        primaryMissingRequirement: string | null;
        breakdown: PillarBreakdown;
        levelHistory: ({
            level: {
                name: string;
                levelNumber: number;
                scoreThreshold: Prisma.Decimal;
                themeConfig: Prisma.JsonValue | null;
                description: string | null;
            };
        } & {
            id: string;
            userId: string;
            levelNumber: number;
            previousLevelNumber: number | null;
            reason: string | null;
            scoreAtTime: Prisma.Decimal;
            achievedAt: Date;
        })[];
    }>;
    getHistory(userId: string): Promise<({
        level: {
            name: string;
            levelNumber: number;
            scoreThreshold: Prisma.Decimal;
            themeConfig: Prisma.JsonValue | null;
            description: string | null;
        };
    } & {
        id: string;
        userId: string;
        levelNumber: number;
        previousLevelNumber: number | null;
        reason: string | null;
        scoreAtTime: Prisma.Decimal;
        achievedAt: Date;
    })[]>;
    getBreakdown(userId: string): Promise<{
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
    recalculateUserLevel(userId: string): Promise<{
        userId: string;
        score: number;
        previousLevel: number | undefined;
        currentLevel: number;
        levelName: string;
        levelChanged: boolean;
        breakdown: PillarBreakdown;
    }>;
    tryLevelUp(userId: string): Promise<{
        userId: string;
        score: number;
        previousLevel: number | undefined;
        currentLevel: number;
        levelName: string;
        levelChanged: boolean;
        breakdown: PillarBreakdown;
    }>;
    reviewForLevelOne(userId: string, adminId: string): Promise<{
        userId: string;
        levelReviewStatus: string;
    }>;
    approveLevelOne(userId: string, adminId: string): Promise<{
        userId: string;
        score: number;
        previousLevel: number | undefined;
        currentLevel: number;
        levelName: string;
        levelChanged: boolean;
        breakdown: PillarBreakdown;
    }>;
    revokeLevelOne(userId: string, adminId: string): Promise<{
        userId: string;
        levelReviewStatus: string;
    }>;
    fraudDemote(userId: string, adminId: string, reason: string): Promise<{
        userId: string;
        demoted: boolean;
        requiresManualAction: boolean;
    }>;
    private normalizeLegacyLevel;
    private getNextTarget;
    private calculatePillars;
    private calculateOverallScore;
    private checkRequirements;
    private requirementCheck;
    private getMostImportantMissing;
    private weekKey;
    private round;
    private buildRecalculationResult;
    private formatProgress;
}
export {};
