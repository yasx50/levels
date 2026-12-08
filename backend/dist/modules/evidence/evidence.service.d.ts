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
                profileVisibility: import("@prisma/client").$Enums.Visibility;
                levelNumber: number;
            };
            userSkill: ({
                skill: {
                    id: string;
                    name: string;
                    createdAt: Date;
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
        } & {
            fileUrl: string | null;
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
    findByUser(userId: string, viewerId: string): Promise<({
        user: {
            id: string;
            name: string;
            field: string | null;
            role: string | null;
            avatarUrl: string | null;
            profileVisibility: import("@prisma/client").$Enums.Visibility;
            levelNumber: number;
        };
        userSkill: ({
            skill: {
                id: string;
                name: string;
                createdAt: Date;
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
            profileVisibility: import("@prisma/client").$Enums.Visibility;
            levelNumber: number;
        };
        userSkill: ({
            skill: {
                id: string;
                name: string;
                createdAt: Date;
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
            profileVisibility: import("@prisma/client").$Enums.Visibility;
            levelNumber: number;
        };
        userSkill: ({
            skill: {
                id: string;
                name: string;
                createdAt: Date;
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
            profileVisibility: import("@prisma/client").$Enums.Visibility;
            levelNumber: number;
        };
        userSkill: ({
            skill: {
                id: string;
                name: string;
                createdAt: Date;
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
    } & {
        fileUrl: string | null;
    })[]>;
    private serializeEvidence;
    private assertEvidenceVisible;
    private assertProfileVisible;
    private areConnected;
}
