import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { LevelsService } from '../levels/levels.service.js';
import { CreateEvidenceDto } from './dto/create-evidence.dto.js';
import { type EvidenceUploadFile } from '../../utils/cloudinary/cloudinary.utility.js';
export declare class EvidenceService {
    private readonly prisma;
    private readonly levelsService;
    constructor(prisma: PrismaService, levelsService: LevelsService);
    create(ownerId: string, dto: CreateEvidenceDto, file?: EvidenceUploadFile): Promise<{
        message: string;
        evidence: {
            user: {
                id: string;
                name: string;
                field: string | null;
                role: string | null;
                avatarUrl: string | null;
                levelNumber: number;
                profileVisibility: import("@prisma/client").$Enums.Visibility;
            };
            userSkill: ({
                skill: {
                    id: string;
                    createdAt: Date;
                    name: string;
                    category: string | null;
                };
            } & {
                id: string;
                createdAt: Date;
                userId: string;
                skillId: string;
                status: import("@prisma/client").$Enums.UserSkillStatus;
                acknowledgementCount: number;
                evidenceCount: number;
                yearsExperience: Prisma.Decimal | null;
            }) | null;
        } & {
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
        } & {
            fileUrl: string | null;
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
    findByUser(userId: string, viewerId: string): Promise<({
        user: {
            id: string;
            name: string;
            field: string | null;
            role: string | null;
            avatarUrl: string | null;
            levelNumber: number;
            profileVisibility: import("@prisma/client").$Enums.Visibility;
        };
        userSkill: ({
            skill: {
                id: string;
                createdAt: Date;
                name: string;
                category: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            userId: string;
            skillId: string;
            status: import("@prisma/client").$Enums.UserSkillStatus;
            acknowledgementCount: number;
            evidenceCount: number;
            yearsExperience: Prisma.Decimal | null;
        }) | null;
    } & {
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
    } & {
        fileUrl: string | null;
    })[]>;
    findOne(id: string, viewerId: string): Promise<{
        user: {
            id: string;
            name: string;
            field: string | null;
            role: string | null;
            avatarUrl: string | null;
            levelNumber: number;
            profileVisibility: import("@prisma/client").$Enums.Visibility;
        };
        userSkill: ({
            skill: {
                id: string;
                createdAt: Date;
                name: string;
                category: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            userId: string;
            skillId: string;
            status: import("@prisma/client").$Enums.UserSkillStatus;
            acknowledgementCount: number;
            evidenceCount: number;
            yearsExperience: Prisma.Decimal | null;
        }) | null;
    } & {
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
    } & {
        fileUrl: string | null;
    }>;
    getAccessibleEvidence(id: string, viewerId: string): Promise<{
        user: {
            id: string;
            name: string;
            field: string | null;
            role: string | null;
            avatarUrl: string | null;
            levelNumber: number;
            profileVisibility: import("@prisma/client").$Enums.Visibility;
        };
        userSkill: ({
            skill: {
                id: string;
                createdAt: Date;
                name: string;
                category: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            userId: string;
            skillId: string;
            status: import("@prisma/client").$Enums.UserSkillStatus;
            acknowledgementCount: number;
            evidenceCount: number;
            yearsExperience: Prisma.Decimal | null;
        }) | null;
    } & {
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
    } & {
        fileUrl: string | null;
    }>;
    findDiscover(viewerId: string): Promise<({
        user: {
            id: string;
            name: string;
            field: string | null;
            role: string | null;
            avatarUrl: string | null;
            levelNumber: number;
            profileVisibility: import("@prisma/client").$Enums.Visibility;
        };
        userSkill: ({
            skill: {
                id: string;
                createdAt: Date;
                name: string;
                category: string | null;
            };
        } & {
            id: string;
            createdAt: Date;
            userId: string;
            skillId: string;
            status: import("@prisma/client").$Enums.UserSkillStatus;
            acknowledgementCount: number;
            evidenceCount: number;
            yearsExperience: Prisma.Decimal | null;
        }) | null;
    } & {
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
    } & {
        fileUrl: string | null;
    })[]>;
    private serializeEvidence;
    private assertEvidenceVisible;
    private assertProfileVisible;
    private areConnected;
}
