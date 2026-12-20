import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { type AvatarFile } from '../../utils/cloudinary/cloudinary.utility.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UpdateBioDto } from './dto/update-bio.dto.js';
import { UpdateLocationDto } from './dto/update-location.dto.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';
import { UpdateProfessionalInfoDto } from './dto/update-professional-info.dto.js';
import { Prisma, Visibility } from '@prisma/client';
import { LevelsService } from '../levels/levels.service.js';
export declare class UsersService {
    private readonly prisma;
    private readonly levelsService;
    constructor(prisma: PrismaService, levelsService: LevelsService);
    create(dto: CreateUserDto, image?: AvatarFile): Promise<{
        email: string | null;
        id: string;
        createdAt: Date;
        name: string;
        phone: string | null;
        userType: import("@prisma/client").$Enums.UserType;
        avatarUrl: string | null;
    }>;
    update(id: string, dto: UpdateUserDto, image?: AvatarFile): Promise<{
        email: string | null;
        id: string;
        createdAt: Date;
        name: string;
        phone: string | null;
        userType: import("@prisma/client").$Enums.UserType;
        avatarUrl: string | null;
    }>;
    getMyProfile(userId: string): Promise<{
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
            themeConfig: Prisma.JsonValue;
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
    updateMyProfile(userId: string, dto: UpdateProfileDto, image?: AvatarFile): Promise<{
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
            themeConfig: Prisma.JsonValue;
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
    updateMyBio(userId: string, dto: UpdateBioDto): Promise<{
        id: string;
        updatedAt: Date;
        name: string;
        bio: string | null;
    }>;
    updateMyProfileVisibility(userId: string, profileVisibility: Visibility): Promise<{
        id: string;
        updatedAt: Date;
        profileVisibility: import("@prisma/client").$Enums.Visibility;
    }>;
    updateMyLocation(userId: string, dto: UpdateLocationDto): Promise<{
        id: string;
        updatedAt: Date;
        location: string | null;
        locationVisible: boolean;
    }>;
    updateMyAvailability(userId: string, dto: UpdateAvailabilityDto): Promise<{
        id: string;
        updatedAt: Date;
        availability: string | null;
    }>;
    updateMyProfessionalInfo(userId: string, dto: UpdateProfessionalInfoDto): Promise<{
        id: string;
        updatedAt: Date;
        field: string | null;
        role: string | null;
    }>;
    private serializeCompleteProfile;
    findAll(viewerId: string): Promise<{
        avatarUrl: string | null;
        location: string | null;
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
        locationVisible: boolean;
        userType: import("@prisma/client").$Enums.UserType;
        levelNumber: number;
        profileVisibility: import("@prisma/client").$Enums.Visibility;
    }[]>;
    findPublicProfile(id: string, viewerId: string): Promise<{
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
            themeConfig: Prisma.JsonValue;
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
    private formatUserType;
}
