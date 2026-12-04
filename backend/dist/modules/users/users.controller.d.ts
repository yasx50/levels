import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import type { AvatarFile } from '../../utils/cloudinary/cloudinary.utility.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    create(createUserDto: CreateUserDto, image?: AvatarFile): Promise<{
        email: string | null;
        id: string;
        createdAt: Date;
        name: string;
        phone: string | null;
        userType: import("@prisma/client").$Enums.UserType;
        avatarUrl: string | null;
    }>;
    findAll(): import("@prisma/client").Prisma.PrismaPromise<{
        level: {
            name: string;
            description: string | null;
        };
        id: string;
        createdAt: Date;
        name: string;
        userType: import("@prisma/client").$Enums.UserType;
        bio: string | null;
        field: string | null;
        role: string | null;
        location: string | null;
        locationVisible: boolean;
        avatarUrl: string | null;
        profileVisibility: import("@prisma/client").$Enums.Visibility;
        levelNumber: number;
    }[]>;
    findPublicProfile(id: string, request: AuthenticatedRequest): Promise<{
        id: string;
        name: string;
        avatarUrl: string | null;
        designation: string;
        field: string | null;
        bio: string | null;
        location: string | null;
        availability: string | null;
        profileVisibility: import("@prisma/client").$Enums.Visibility;
        level: {
            number: number;
            name: string;
            description: string | null;
            score: number;
            scoreThreshold: number;
            themeConfig: import("@prisma/client/runtime/library").JsonValue;
        };
        levelHistory: {
            levelNumber: number;
            levelName: string;
            scoreAtTime: number;
            achievedAt: Date;
        }[];
        skills: {
            id: string;
            status: import("@prisma/client").$Enums.UserSkillStatus;
            acknowledgementCount: number;
            evidenceCount: number;
            yearsExperience: number | null;
            skill: {
                id: string;
                createdAt: Date;
                name: string;
                category: string | null;
            };
        }[];
        evidence: {
            id: string;
            type: import("@prisma/client").$Enums.EvidenceType;
            title: string;
            description: string | null;
            url: string | null;
            fileUrl: string | null;
            organization: string | null;
            startDate: Date | null;
            endDate: Date | null;
            verificationStatus: import("@prisma/client").$Enums.VerificationStatus;
            createdAt: Date;
            skill: {
                id: string;
                createdAt: Date;
                name: string;
                category: string | null;
            } | null;
        }[];
        acknowledgements: {
            id: string;
            reason: string | null;
            weight: number;
            createdAt: Date;
            fromUser: {
                id: string;
                name: string;
                avatarUrl: string | null;
            };
            skill: {
                id: string;
                createdAt: Date;
                name: string;
                category: string | null;
            };
        }[];
        stats: {
            skills: number;
            acknowledgements: number;
            evidence: number;
            projects: number;
            level: number;
        };
        connection: {
            status: "none" | "sent" | "received" | "accepted" | "blocked";
            id: string | null;
        };
    }>;
    update(id: string, updateUserDto: UpdateUserDto, image?: AvatarFile): Promise<{
        email: string | null;
        id: string;
        createdAt: Date;
        name: string;
        phone: string | null;
        userType: import("@prisma/client").$Enums.UserType;
        avatarUrl: string | null;
    }>;
}
