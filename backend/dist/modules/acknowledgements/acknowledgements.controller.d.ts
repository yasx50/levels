import { AcknowledgementsService } from './acknowledgements.service.js';
import { CreateAcknowledgementDto } from './dto/create-acknowledgement.dto.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
export declare class AcknowledgementsController {
    private readonly acknowledgementsService;
    constructor(acknowledgementsService: AcknowledgementsService);
    create(dto: CreateAcknowledgementDto, request: AuthenticatedRequest): Promise<{
        message: string;
        acknowledgement: {
            skill: {
                id: string;
                createdAt: Date;
                name: string;
                category: string | null;
            };
            evidence: {
                url: string | null;
                id: string;
                createdAt: Date;
                userId: string;
                type: import("@prisma/client").$Enums.EvidenceType;
                description: string | null;
                userSkillId: string | null;
                title: string;
                fileUrl: string | null;
                organization: string | null;
                startDate: Date | null;
                endDate: Date | null;
                visibility: import("@prisma/client").$Enums.Visibility;
                allowAcknowledgements: boolean;
                verificationStatus: import("@prisma/client").$Enums.VerificationStatus;
            } | null;
            fromUser: {
                id: string;
                name: string;
                field: string | null;
                role: string | null;
                avatarUrl: string | null;
                levelNumber: number;
            };
        } & {
            id: string;
            createdAt: Date;
            reason: string | null;
            skillId: string;
            fromUserId: string;
            toUserId: string;
            evidenceId: string | null;
            weight: import("@prisma/client/runtime/library").Decimal;
        };
        level: {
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
        };
    }>;
    findByEvidence(evidenceId: string, request: AuthenticatedRequest): Promise<{
        count: number;
        acknowledgedByCurrentUser: boolean;
        eligible: boolean;
        acknowledgements: ({
            fromUser: {
                id: string;
                name: string;
                field: string | null;
                role: string | null;
                avatarUrl: string | null;
                levelNumber: number;
            };
        } & {
            id: string;
            createdAt: Date;
            reason: string | null;
            skillId: string;
            fromUserId: string;
            toUserId: string;
            evidenceId: string | null;
            weight: import("@prisma/client/runtime/library").Decimal;
        })[];
    }>;
    findReceived(userId: string): Promise<({
        skill: {
            id: string;
            createdAt: Date;
            name: string;
            category: string | null;
        };
        evidence: {
            url: string | null;
            id: string;
            createdAt: Date;
            userId: string;
            type: import("@prisma/client").$Enums.EvidenceType;
            description: string | null;
            userSkillId: string | null;
            title: string;
            fileUrl: string | null;
            organization: string | null;
            startDate: Date | null;
            endDate: Date | null;
            visibility: import("@prisma/client").$Enums.Visibility;
            allowAcknowledgements: boolean;
            verificationStatus: import("@prisma/client").$Enums.VerificationStatus;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        reason: string | null;
        skillId: string;
        fromUserId: string;
        toUserId: string;
        evidenceId: string | null;
        weight: import("@prisma/client/runtime/library").Decimal;
    })[]>;
    findGiven(userId: string): Promise<({
        skill: {
            id: string;
            createdAt: Date;
            name: string;
            category: string | null;
        };
        evidence: {
            url: string | null;
            id: string;
            createdAt: Date;
            userId: string;
            type: import("@prisma/client").$Enums.EvidenceType;
            description: string | null;
            userSkillId: string | null;
            title: string;
            fileUrl: string | null;
            organization: string | null;
            startDate: Date | null;
            endDate: Date | null;
            visibility: import("@prisma/client").$Enums.Visibility;
            allowAcknowledgements: boolean;
            verificationStatus: import("@prisma/client").$Enums.VerificationStatus;
        } | null;
    } & {
        id: string;
        createdAt: Date;
        reason: string | null;
        skillId: string;
        fromUserId: string;
        toUserId: string;
        evidenceId: string | null;
        weight: import("@prisma/client/runtime/library").Decimal;
    })[]>;
}
