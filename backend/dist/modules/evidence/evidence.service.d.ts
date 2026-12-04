import { PrismaService } from '../../prisma/prisma.service.js';
import { LevelsService } from '../levels/levels.service.js';
import { CreateEvidenceDto } from './dto/create-evidence.dto.js';
export declare class EvidenceService {
    private readonly prisma;
    private readonly levelsService;
    constructor(prisma: PrismaService, levelsService: LevelsService);
    create(dto: CreateEvidenceDto): Promise<{
        message: string;
        evidence: {
            url: string | null;
            id: string;
            createdAt: Date;
            userId: string;
            type: import("@prisma/client").$Enums.EvidenceType;
            description: string | null;
            visibility: import("@prisma/client").$Enums.Visibility;
            userSkillId: string | null;
            title: string;
            fileUrl: string | null;
            organization: string | null;
            startDate: Date | null;
            endDate: Date | null;
            verificationStatus: import("@prisma/client").$Enums.VerificationStatus;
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
    findByUser(userId: string): Promise<({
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
            status: import("@prisma/client").$Enums.UserSkillStatus;
            skillId: string;
            acknowledgementCount: number;
            evidenceCount: number;
            yearsExperience: import("@prisma/client/runtime/library").Decimal | null;
        }) | null;
    } & {
        url: string | null;
        id: string;
        createdAt: Date;
        userId: string;
        type: import("@prisma/client").$Enums.EvidenceType;
        description: string | null;
        visibility: import("@prisma/client").$Enums.Visibility;
        userSkillId: string | null;
        title: string;
        fileUrl: string | null;
        organization: string | null;
        startDate: Date | null;
        endDate: Date | null;
        verificationStatus: import("@prisma/client").$Enums.VerificationStatus;
    })[]>;
    findOne(id: string): Promise<{
        user: {
            id: string;
            score: import("@prisma/client/runtime/library").Decimal;
            levelNumber: number;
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
            status: import("@prisma/client").$Enums.UserSkillStatus;
            skillId: string;
            acknowledgementCount: number;
            evidenceCount: number;
            yearsExperience: import("@prisma/client/runtime/library").Decimal | null;
        }) | null;
    } & {
        url: string | null;
        id: string;
        createdAt: Date;
        userId: string;
        type: import("@prisma/client").$Enums.EvidenceType;
        description: string | null;
        visibility: import("@prisma/client").$Enums.Visibility;
        userSkillId: string | null;
        title: string;
        fileUrl: string | null;
        organization: string | null;
        startDate: Date | null;
        endDate: Date | null;
        verificationStatus: import("@prisma/client").$Enums.VerificationStatus;
    }>;
}
