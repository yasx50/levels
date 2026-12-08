import { UserSkillsService } from './user-skills.service.js';
import { AssignSkillDto } from './dto/assign-skill.dto.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
export declare class UserSkillsController {
    private readonly userSkillsService;
    constructor(userSkillsService: UserSkillsService);
    assignSkill(dto: AssignSkillDto): Promise<{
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
        yearsExperience: import("@prisma/client/runtime/library").Decimal | null;
    }>;
    findUserSkills(userId: string): import("@prisma/client").Prisma.PrismaPromise<({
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
        yearsExperience: import("@prisma/client/runtime/library").Decimal | null;
    })[]>;
    findUserSkill(userId: string, skillId: string, request: AuthenticatedRequest): Promise<{
        user: {
            id: string;
            name: string;
            field: string | null;
            role: string | null;
            userType: import("@prisma/client").$Enums.UserType;
            avatarUrl: string | null;
            profileVisibility: import("@prisma/client").$Enums.Visibility;
            levelNumber: number;
        };
        userSkill: {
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
            yearsExperience: import("@prisma/client/runtime/library").Decimal | null;
        };
        evidence: {
            id: string;
            title: string;
            description: string | null;
            type: import("@prisma/client").$Enums.EvidenceType;
            organization: string | null;
            url: string | null;
            fileUrl: string | null;
            startDate: Date | null;
            endDate: Date | null;
            visibility: import("@prisma/client").$Enums.Visibility;
            verificationStatus: import("@prisma/client").$Enums.VerificationStatus;
            dateAdded: Date;
        }[];
        acknowledgements: {
            id: string;
            reason: string | null;
            weight: number;
            dateAdded: Date;
            fromUser: {
                id: string;
                name: string;
                field: string | null;
                role: string | null;
                avatarUrl: string | null;
                levelNumber: number;
            };
        }[];
        stats: {
            acknowledgements: number;
            evidenceItems: number;
            experienceYears: number | null;
        };
        isOwnSkill: boolean;
    }>;
    removeSkill(userId: string, skillId: string): Promise<{
        id: string;
        createdAt: Date;
        userId: string;
        skillId: string;
        status: import("@prisma/client").$Enums.UserSkillStatus;
        acknowledgementCount: number;
        evidenceCount: number;
        yearsExperience: import("@prisma/client/runtime/library").Decimal | null;
    }>;
}
