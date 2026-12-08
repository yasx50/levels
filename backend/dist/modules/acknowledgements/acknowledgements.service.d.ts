import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { LevelsService } from '../levels/levels.service.js';
import { EvidenceService } from '../evidence/evidence.service.js';
import { CreateAcknowledgementDto } from './dto/create-acknowledgement.dto.js';
export declare class AcknowledgementsService {
    private readonly prisma;
    private readonly levelsService;
    private readonly evidenceService;
    constructor(prisma: PrismaService, levelsService: LevelsService, evidenceService: EvidenceService);
    create(fromUserId: string, dto: CreateAcknowledgementDto): Promise<{
        message: string;
        acknowledgement: {
            evidence: {
                id: string;
                createdAt: Date;
                userId: string;
                userSkillId: string | null;
                type: import("@prisma/client").$Enums.EvidenceType;
                title: string;
                description: string | null;
                url: string | null;
                fileUrl: string | null;
                organization: string | null;
                startDate: Date | null;
                endDate: Date | null;
                visibility: import("@prisma/client").$Enums.Visibility;
                allowAcknowledgements: boolean;
                verificationStatus: import("@prisma/client").$Enums.VerificationStatus;
            } | null;
            skill: {
                id: string;
                name: string;
                createdAt: Date;
                category: string | null;
            };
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
            skillId: string;
            fromUserId: string;
            toUserId: string;
            evidenceId: string | null;
            reason: string | null;
            weight: Prisma.Decimal;
        };
        level: {
            userId: string;
            score: number;
            previousLevel: number;
            currentLevel: number;
            levelName: string;
            levelChanged: boolean;
            breakdown: {
                evidence: number;
                projectsAndWork: number;
                recognition: number;
                experience: number;
                trustAndActivity: number;
            };
        };
    }>;
    findByEvidence(evidenceId: string, viewerId: string): Promise<{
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
            skillId: string;
            fromUserId: string;
            toUserId: string;
            evidenceId: string | null;
            reason: string | null;
            weight: Prisma.Decimal;
        })[];
    }>;
    findReceived(userId: string): Promise<({
        evidence: {
            id: string;
            createdAt: Date;
            userId: string;
            userSkillId: string | null;
            type: import("@prisma/client").$Enums.EvidenceType;
            title: string;
            description: string | null;
            url: string | null;
            fileUrl: string | null;
            organization: string | null;
            startDate: Date | null;
            endDate: Date | null;
            visibility: import("@prisma/client").$Enums.Visibility;
            allowAcknowledgements: boolean;
            verificationStatus: import("@prisma/client").$Enums.VerificationStatus;
        } | null;
        skill: {
            id: string;
            name: string;
            createdAt: Date;
            category: string | null;
        };
    } & {
        id: string;
        createdAt: Date;
        skillId: string;
        fromUserId: string;
        toUserId: string;
        evidenceId: string | null;
        reason: string | null;
        weight: Prisma.Decimal;
    })[]>;
    findGiven(userId: string): Promise<({
        evidence: {
            id: string;
            createdAt: Date;
            userId: string;
            userSkillId: string | null;
            type: import("@prisma/client").$Enums.EvidenceType;
            title: string;
            description: string | null;
            url: string | null;
            fileUrl: string | null;
            organization: string | null;
            startDate: Date | null;
            endDate: Date | null;
            visibility: import("@prisma/client").$Enums.Visibility;
            allowAcknowledgements: boolean;
            verificationStatus: import("@prisma/client").$Enums.VerificationStatus;
        } | null;
        skill: {
            id: string;
            name: string;
            createdAt: Date;
            category: string | null;
        };
    } & {
        id: string;
        createdAt: Date;
        skillId: string;
        fromUserId: string;
        toUserId: string;
        evidenceId: string | null;
        reason: string | null;
        weight: Prisma.Decimal;
    })[]>;
}
