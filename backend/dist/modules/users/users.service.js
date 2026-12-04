var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable, ConflictException, ForbiddenException, NotFoundException, } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { uploadAvatar } from '../../utils/cloudinary/cloudinary.utility.js';
import * as bcrypt from 'bcrypt';
let UsersService = class UsersService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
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
    findAll() {
        return this.prisma.user.findMany({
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
                        visibility: 'PUBLIC',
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
        return {
            id: user.id,
            name: user.name,
            avatarUrl: user.avatarUrl,
            designation: user.role || user.field || this.formatUserType(user.userType),
            field: user.field,
            bio: user.bio,
            location: user.locationVisible ? user.location : null,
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
            evidence: user.evidence.map((item) => ({
                id: item.id,
                type: item.type,
                title: item.title,
                description: item.description,
                url: item.url,
                fileUrl: item.fileUrl,
                organization: item.organization,
                startDate: item.startDate,
                endDate: item.endDate,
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
                evidence: user.evidence.length,
                projects: user.evidence.filter((item) => ['PROJECT', 'PORTFOLIO'].includes(item.type)).length,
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
    __metadata("design:paramtypes", [PrismaService])
], UsersService);
export { UsersService };
//# sourceMappingURL=users.service.js.map