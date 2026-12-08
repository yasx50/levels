import { EvidenceService } from './evidence.service.js';
import { CreateEvidenceDto } from './dto/create-evidence.dto.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { type EvidenceUploadFile } from '../../utils/cloudinary/cloudinary.utility.js';
export declare class EvidenceController {
    private readonly evidenceService;
    constructor(evidenceService: EvidenceService);
    create(request: AuthenticatedRequest, dto: CreateEvidenceDto, file?: EvidenceUploadFile): Promise<{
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
                yearsExperience: import("@prisma/client/runtime/library").Decimal | null;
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
    findDiscover(request: AuthenticatedRequest): Promise<({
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
            yearsExperience: import("@prisma/client/runtime/library").Decimal | null;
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
    findByUser(userId: string, request: AuthenticatedRequest): Promise<({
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
            yearsExperience: import("@prisma/client/runtime/library").Decimal | null;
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
    findOne(id: string, request: AuthenticatedRequest): Promise<{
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
            yearsExperience: import("@prisma/client/runtime/library").Decimal | null;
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
}
