var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BadRequestException, Injectable, ConflictException, ForbiddenException, NotFoundException, } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { uploadAvatar } from '../../utils/cloudinary/cloudinary.utility.js';
import { getEvidenceFileAccessUrl, } from '../../utils/cloudinary/cloudinary.utility.js';
import * as bcrypt from 'bcrypt';
import { LevelsService } from '../levels/levels.service.js';
const completeProfileInclude = {
    level: true,
    skills: {
        include: { skill: true },
        orderBy: { createdAt: 'asc' },
    },
    evidence: {
        include: { userSkill: { include: { skill: true } } },
        orderBy: { createdAt: 'desc' },
    },
};
let UsersService = class UsersService {
    prisma;
    levelsService;
    constructor(prisma, levelsService) {
        this.prisma = prisma;
        this.levelsService = levelsService;
    }
    async create(dto, image) {
        const passwordHash = await bcrypt.hash(dto.password, 12);
        const avatar = image ? await uploadAvatar(image) : undefined;
        try {
            return await this.prisma.$transaction(async (transaction) => {
                const user = await transaction.user.create({
                    data: {
                        name: dto.name,
                        email: dto.email?.trim().toLowerCase(),
                        phone: dto.phone,
                        passwordHash,
                        avatarUrl: avatar?.url,
                    },
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        phone: true,
                        userType: true,
                        avatarUrl: true,
                        createdAt: true,
                    },
                });
                if (user.email) {
                    await transaction.account.create({
                        data: {
                            accountId: user.id,
                            providerId: 'credential',
                            userId: user.id,
                            password: passwordHash,
                        },
                    });
                }
                return user;
            });
        }
        catch (error) {
            if (error &&
                typeof error === 'object' &&
                'code' in error &&
                error.code === 'P2002') {
                throw new ConflictException('Email or phone number already exists');
            }
            throw error;
        }
    }
    async update(id, dto, image) {
        const existingUser = await this.prisma.user.findUnique({
            where: { id },
            select: { id: true },
        });
        if (!existingUser) {
            throw new NotFoundException('User not found');
        }
        const avatar = image ? await uploadAvatar(image) : undefined;
        try {
            return await this.prisma.user.update({
                where: { id },
                data: {
                    name: dto.name,
                    email: dto.email?.trim().toLowerCase(),
                    phone: dto.phone,
                    ...(avatar ? { avatarUrl: avatar.url } : {}),
                },
                select: {
                    id: true,
                    name: true,
                    email: true,
                    phone: true,
                    userType: true,
                    avatarUrl: true,
                    createdAt: true,
                },
            });
        }
        catch (error) {
            if (error &&
                typeof error === 'object' &&
                'code' in error &&
                error.code === 'P2002') {
                throw new ConflictException('Email or phone number already exists');
            }
            throw error;
        }
    }
    async getMyProfile(userId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            include: completeProfileInclude,
        });
        if (!user) {
            throw new NotFoundException('User not found');
        }
        return this.serializeCompleteProfile(user);
    }
    async updateMyProfile(userId, dto, image) {
        if (Object.keys(dto).length === 0 && !image) {
            throw new BadRequestException('At least one profile field is required');
        }
        const data = {};
        if (Object.prototype.hasOwnProperty.call(dto, 'name')) {
            if (typeof dto.name !== 'string' || !dto.name.trim()) {
                throw new BadRequestException('Name cannot be empty');
            }
            data.name = dto.name.trim();
        }
        for (const field of [
            'bio',
            'field',
            'role',
            'location',
            'availability',
        ]) {
            if (Object.prototype.hasOwnProperty.call(dto, field)) {
                const value = dto[field];
                if (value === null) {
                    data[field] = null;
                }
                else if (typeof value === 'string') {
                    const trimmed = value.trim();
                    data[field] = trimmed ? trimmed : null;
                }
            }
        }
        if (Object.prototype.hasOwnProperty.call(dto, 'locationVisible')) {
            data.locationVisible = dto.locationVisible;
        }
        if (Object.prototype.hasOwnProperty.call(dto, 'userType')) {
            data.userType = dto.userType;
        }
        if (Object.prototype.hasOwnProperty.call(dto, 'avatarUrl')) {
            if (dto.avatarUrl !== null && typeof dto.avatarUrl === 'string') {
                data.avatarUrl = dto.avatarUrl.trim() || null;
            }
            else {
                data.avatarUrl = null;
            }
        }
        if (image) {
            const avatar = await uploadAvatar(image);
            data.avatarUrl = avatar.url;
        }
        const user = await this.prisma.user.update({
            where: { id: userId },
            data,
            include: completeProfileInclude,
        });
        await this.levelsService.recalculateUserLevel(userId);
        return this.serializeCompleteProfile(user);
    }
    async updateMyBio(userId, dto) {
        if (!Object.prototype.hasOwnProperty.call(dto, 'bio')) {
            throw new BadRequestException('Bio field is required');
        }
        const bio = dto.bio === null
            ? null
            : typeof dto.bio === 'string'
                ? dto.bio.trim() || null
                : null;
        const user = await this.prisma.user.update({
            where: { id: userId },
            data: { bio },
            select: {
                id: true,
                name: true,
                bio: true,
                updatedAt: true,
            },
        });
        return user;
    }
    async updateMyProfileVisibility(userId, profileVisibility) {
        return this.prisma.user.update({
            where: { id: userId },
            data: { profileVisibility },
            select: {
                id: true,
                profileVisibility: true,
                updatedAt: true,
            },
        });
    }
    async updateMyLocation(userId, dto) {
        if (!Object.prototype.hasOwnProperty.call(dto, 'location') &&
            !Object.prototype.hasOwnProperty.call(dto, 'locationVisible')) {
            throw new BadRequestException('Location or locationVisible field is required');
        }
        const data = {};
        if (Object.prototype.hasOwnProperty.call(dto, 'location')) {
            data.location =
                dto.location === null
                    ? null
                    : typeof dto.location === 'string'
                        ? dto.location.trim() || null
                        : null;
        }
        if (Object.prototype.hasOwnProperty.call(dto, 'locationVisible')) {
            data.locationVisible = dto.locationVisible;
        }
        return this.prisma.user.update({
            where: { id: userId },
            data,
            select: {
                id: true,
                location: true,
                locationVisible: true,
                updatedAt: true,
            },
        });
    }
    async updateMyAvailability(userId, dto) {
        if (!Object.prototype.hasOwnProperty.call(dto, 'availability')) {
            throw new BadRequestException('Availability field is required');
        }
        const availability = dto.availability === null
            ? null
            : typeof dto.availability === 'string'
                ? dto.availability.trim() || null
                : null;
        return this.prisma.user.update({
            where: { id: userId },
            data: { availability },
            select: {
                id: true,
                availability: true,
                updatedAt: true,
            },
        });
    }
    async updateMyProfessionalInfo(userId, dto) {
        if (!Object.prototype.hasOwnProperty.call(dto, 'role') &&
            !Object.prototype.hasOwnProperty.call(dto, 'field')) {
            throw new BadRequestException('Role or field field is required');
        }
        const data = {};
        for (const field of ['role', 'field']) {
            if (Object.prototype.hasOwnProperty.call(dto, field)) {
                const value = dto[field];
                data[field] =
                    value === null
                        ? null
                        : typeof value === 'string'
                            ? value.trim() || null
                            : null;
            }
        }
        return this.prisma.user.update({
            where: { id: userId },
            data,
            select: {
                id: true,
                role: true,
                field: true,
                updatedAt: true,
            },
        });
    }
    serializeCompleteProfile(user) {
        return {
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image,
            avatarUrl: user.avatarUrl,
            userType: user.userType,
            bio: user.bio,
            field: user.field,
            role: user.role,
            location: user.location,
            locationVisible: user.locationVisible,
            availability: user.availability,
            profileVisibility: user.profileVisibility,
            levelNumber: user.levelNumber,
            level: {
                number: user.level.levelNumber,
                name: user.level.name,
                description: user.level.description,
                scoreThreshold: Number(user.level.scoreThreshold),
                themeConfig: user.level.themeConfig,
            },
            score: Number(user.score),
            trustScore: Number(user.trustScore),
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
            skills: user.skills.map((userSkill) => ({
                id: userSkill.id,
                status: userSkill.status,
                acknowledgementCount: userSkill.acknowledgementCount,
                evidenceCount: userSkill.evidenceCount,
                yearsExperience: userSkill.yearsExperience
                    ? Number(userSkill.yearsExperience)
                    : null,
                skill: userSkill.skill,
            })),
            evidence: user.evidence.map((item) => ({
                id: item.id,
                type: item.type,
                title: item.title,
                description: item.description,
                url: item.url,
                fileUrl: item.fileUrl ? getEvidenceFileAccessUrl(item.fileUrl) : null,
                organization: item.organization,
                startDate: item.startDate,
                endDate: item.endDate,
                visibility: item.visibility,
                allowAcknowledgements: item.allowAcknowledgements,
                verificationStatus: item.verificationStatus,
                createdAt: item.createdAt,
                skill: item.userSkill?.skill ?? null,
            })),
        };
    }
    async findAll(viewerId) {
        const users = await this.prisma.user.findMany({
            where: {
                OR: [
                    {
                        OR: [
                            { id: viewerId },
                            {
                                AND: [
                                    {
                                        OR: [
                                            { profileVisibility: 'PUBLIC' },
                                            {
                                                profileVisibility: 'CONNECTIONS_ONLY',
                                                OR: [
                                                    {
                                                        connectionsSent: {
                                                            some: {
                                                                recipientId: viewerId,
                                                                status: 'ACCEPTED',
                                                            },
                                                        },
                                                    },
                                                    {
                                                        connectionsReceived: {
                                                            some: {
                                                                requesterId: viewerId,
                                                                status: 'ACCEPTED',
                                                            },
                                                        },
                                                    },
                                                ],
                                            },
                                        ],
                                    },
                                    {
                                        NOT: {
                                            OR: [
                                                {
                                                    connectionsSent: {
                                                        some: {
                                                            recipientId: viewerId,
                                                            status: 'BLOCKED',
                                                        },
                                                    },
                                                },
                                                {
                                                    connectionsReceived: {
                                                        some: {
                                                            requesterId: viewerId,
                                                            status: 'BLOCKED',
                                                        },
                                                    },
                                                },
                                            ],
                                        },
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
            select: {
                id: true,
                name: true,
                userType: true,
                bio: true,
                field: true,
                role: true,
                location: true,
                locationVisible: true,
                avatarUrl: true,
                image: true,
                profileVisibility: true,
                levelNumber: true,
                level: {
                    select: {
                        name: true,
                        description: true,
                    },
                },
                createdAt: true,
            },
        });
        return users.map(({ image, ...user }) => ({
            ...user,
            avatarUrl: user.avatarUrl ?? image,
            location: user.id === viewerId || user.locationVisible ? user.location : null,
        }));
    }
    async findPublicProfile(id, viewerId) {
        const user = await this.prisma.user.findUnique({
            where: { id },
            include: {
                level: true,
                skills: {
                    include: {
                        skill: true,
                    },
                    orderBy: { createdAt: 'asc' },
                },
                evidence: {
                    where: {
                        visibility: { in: ['PUBLIC', 'CONNECTIONS_ONLY'] },
                    },
                    include: {
                        userSkill: {
                            include: { skill: true },
                        },
                    },
                    orderBy: { createdAt: 'desc' },
                },
                acknowledgementsReceived: {
                    include: {
                        fromUser: {
                            select: { id: true, name: true, avatarUrl: true },
                        },
                        skill: true,
                    },
                    orderBy: { createdAt: 'desc' },
                },
                levelHistory: {
                    include: { level: true },
                    orderBy: { achievedAt: 'desc' },
                },
            },
        });
        if (!user) {
            throw new NotFoundException('User not found');
        }
        if (user.profileVisibility === 'PRIVATE' && id !== viewerId) {
            throw new ForbiddenException('This profile is private');
        }
        let connectionStatus = 'none';
        let connectionId = null;
        if (id !== viewerId) {
            const connection = await this.prisma.connection.findUnique({
                where: {
                    requesterId_recipientId: {
                        requesterId: viewerId,
                        recipientId: id,
                    },
                },
                select: { id: true, status: true },
            });
            const reverseConnection = connection
                ? null
                : await this.prisma.connection.findUnique({
                    where: {
                        requesterId_recipientId: {
                            requesterId: id,
                            recipientId: viewerId,
                        },
                    },
                    select: { id: true, status: true },
                });
            const relation = connection ?? reverseConnection;
            connectionId = relation?.id ?? null;
            if (relation?.status === 'ACCEPTED')
                connectionStatus = 'accepted';
            if (relation?.status === 'BLOCKED')
                connectionStatus = 'blocked';
            if (relation?.status === 'PENDING') {
                connectionStatus = connection ? 'sent' : 'received';
            }
            if (user.profileVisibility === 'CONNECTIONS_ONLY' &&
                connectionStatus !== 'accepted') {
                throw new ForbiddenException('This profile is visible to connections only');
            }
        }
        const visibleEvidence = user.evidence.filter((item) => item.visibility === 'PUBLIC' ||
            (item.visibility === 'CONNECTIONS_ONLY' &&
                connectionStatus === 'accepted'));
        return {
            id: user.id,
            name: user.name,
            image: user.image,
            avatarUrl: user.avatarUrl ?? user.image,
            userType: user.userType,
            role: user.role,
            designation: user.role || user.field || this.formatUserType(user.userType),
            field: user.field,
            bio: user.bio,
            location: id === viewerId || user.locationVisible ? user.location : null,
            availability: user.availability,
            profileVisibility: user.profileVisibility,
            level: {
                number: user.levelNumber,
                name: user.level.name,
                description: user.level.description,
                score: Number(user.score),
                scoreThreshold: Number(user.level.scoreThreshold),
                themeConfig: user.level.themeConfig,
            },
            trustScore: Number(user.trustScore),
            levelHistory: user.levelHistory.map((history) => ({
                levelNumber: history.levelNumber,
                levelName: history.level.name,
                scoreAtTime: Number(history.scoreAtTime),
                achievedAt: history.achievedAt,
            })),
            skills: user.skills.map((userSkill) => ({
                id: userSkill.id,
                status: userSkill.status,
                acknowledgementCount: userSkill.acknowledgementCount,
                evidenceCount: userSkill.evidenceCount,
                yearsExperience: userSkill.yearsExperience
                    ? Number(userSkill.yearsExperience)
                    : null,
                skill: userSkill.skill,
            })),
            evidence: visibleEvidence.map((item) => ({
                id: item.id,
                type: item.type,
                title: item.title,
                description: item.description,
                url: item.url,
                fileUrl: item.fileUrl ? getEvidenceFileAccessUrl(item.fileUrl) : null,
                organization: item.organization,
                startDate: item.startDate,
                endDate: item.endDate,
                visibility: item.visibility,
                allowAcknowledgements: item.allowAcknowledgements,
                verificationStatus: item.verificationStatus,
                createdAt: item.createdAt,
                skill: item.userSkill?.skill ?? null,
            })),
            acknowledgements: user.acknowledgementsReceived.map((acknowledgement) => ({
                id: acknowledgement.id,
                reason: acknowledgement.reason,
                weight: Number(acknowledgement.weight),
                createdAt: acknowledgement.createdAt,
                fromUser: acknowledgement.fromUser,
                skill: acknowledgement.skill,
            })),
            stats: {
                skills: user.skills.length,
                acknowledgements: user.acknowledgementsReceived.length,
                evidence: visibleEvidence.length,
                projects: visibleEvidence.filter((item) => ['PROJECT', 'PORTFOLIO'].includes(item.type)).length,
                level: user.levelNumber,
            },
            connection: {
                status: connectionStatus,
                id: connectionId,
            },
        };
    }
    formatUserType(userType) {
        return userType
            .toLowerCase()
            .split('_')
            .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
            .join(' ');
    }
};
UsersService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        LevelsService])
], UsersService);
export { UsersService };
//# sourceMappingURL=users.service.js.map