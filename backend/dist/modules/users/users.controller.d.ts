import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import type { AvatarFile } from '../../utils/cloudinary/cloudinary.utility.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UpdateBioDto } from './dto/update-bio.dto.js';
import { UpdateProfileVisibilityDto } from './dto/update-profile-visibility.dto.js';
import { UpdateLocationDto } from './dto/update-location.dto.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';
import { UpdateProfessionalInfoDto } from './dto/update-professional-info.dto.js';
export declare class UsersController {
    private readonly usersService;
    constructor(usersService: UsersService);
    getMyProfile(request: AuthenticatedRequest): Promise<{
        id: string;
        name: string;
        email: string | null;
        image: string | null;
        avatarUrl: string | null;
        userType: import("@prisma/client").$Enums.UserType;
        bio: string | null;
        field: string | null;
        role: string | null;
        location: string | null;
        locationVisible: boolean;
        availability: string | null;
        profileVisibility: import("@prisma/client").$Enums.Visibility;
        levelNumber: number;
        level: {
            number: number;
            name: string;
            description: string | null;
            scoreThreshold: number;
            themeConfig: import("@prisma/client/runtime/library").JsonValue;
        };
        score: number;
        trustScore: number;
        createdAt: Date;
        updatedAt: Date;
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
            visibility: import("@prisma/client").$Enums.Visibility;
            allowAcknowledgements: boolean;
            verificationStatus: import("@prisma/client").$Enums.VerificationStatus;
            createdAt: Date;
            skill: {
                id: string;
                createdAt: Date;
                name: string;
                category: string | null;
            } | null;
        }[];
    }>;
    updateMyProfile(request: AuthenticatedRequest, dto: UpdateProfileDto, image?: AvatarFile): Promise<{
        id: string;
        name: string;
        email: string | null;
        image: string | null;
        avatarUrl: string | null;
        userType: import("@prisma/client").$Enums.UserType;
        bio: string | null;
        field: string | null;
        role: string | null;
        location: string | null;
        locationVisible: boolean;
        availability: string | null;
        profileVisibility: import("@prisma/client").$Enums.Visibility;
        levelNumber: number;
        level: {
            number: number;
            name: string;
            description: string | null;
            scoreThreshold: number;
            themeConfig: import("@prisma/client/runtime/library").JsonValue;
        };
        score: number;
        trustScore: number;
        createdAt: Date;
        updatedAt: Date;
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
            visibility: import("@prisma/client").$Enums.Visibility;
            allowAcknowledgements: boolean;
            verificationStatus: import("@prisma/client").$Enums.VerificationStatus;
            createdAt: Date;
            skill: {
                id: string;
                createdAt: Date;
                name: string;
                category: string | null;
            } | null;
        }[];
    }>;
    updateMyBio(request: AuthenticatedRequest, dto: UpdateBioDto): Promise<{
        id: string;
        updatedAt: Date;
        name: string;
        bio: string | null;
    }>;
    updateMyProfileVisibility(request: AuthenticatedRequest, dto: UpdateProfileVisibilityDto): Promise<{
        id: string;
        updatedAt: Date;
        profileVisibility: import("@prisma/client").$Enums.Visibility;
    }>;
    updateMyLocation(request: AuthenticatedRequest, dto: UpdateLocationDto): Promise<{
        id: string;
        updatedAt: Date;
        location: string | null;
        locationVisible: boolean;
    }>;
    updateMyAvailability(request: AuthenticatedRequest, dto: UpdateAvailabilityDto): Promise<{
        id: string;
        updatedAt: Date;
        availability: string | null;
    }>;
    updateMyProfessionalInfo(request: AuthenticatedRequest, dto: UpdateProfessionalInfoDto): Promise<{
        id: string;
        updatedAt: Date;
        field: string | null;
        role: string | null;
    }>;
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
        bio: string | null;
        field: string | null;
        role: string | null;
        location: string | null;
        locationVisible: boolean;
        userType: import("@prisma/client").$Enums.UserType;
        avatarUrl: string | null;
        profileVisibility: import("@prisma/client").$Enums.Visibility;
        levelNumber: number;
    }[]>;
    findPublicProfile(id: string, request: AuthenticatedRequest): Promise<{
        id: string;
        name: string;
        image: string | null;
        avatarUrl: string | null;
        userType: import("@prisma/client").$Enums.UserType;
        role: string | null;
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
        trustScore: number;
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
            visibility: import("@prisma/client").$Enums.Visibility;
            allowAcknowledgements: boolean;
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
    findPublicProfileById(id: string, request: AuthenticatedRequest): Promise<{
        id: string;
        name: string;
        image: string | null;
        avatarUrl: string | null;
        userType: import("@prisma/client").$Enums.UserType;
        role: string | null;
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
        trustScore: number;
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
            visibility: import("@prisma/client").$Enums.Visibility;
            allowAcknowledgements: boolean;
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
