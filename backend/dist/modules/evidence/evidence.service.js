var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BadRequestException, ForbiddenException, Injectable, NotFoundException, } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { LevelsService } from '../levels/levels.service.js';
import { deleteEvidenceFile, getEvidenceFileAccessUrl, uploadEvidenceFile, } from '../../utils/cloudinary/cloudinary.utility.js';
const evidenceInclude = {
    user: {
        select: {
            id: true,
            name: true,
            avatarUrl: true,
            role: true,
            field: true,
            levelNumber: true,
            profileVisibility: true,
        },
    },
    userSkill: {
        include: { skill: true },
    },
};
let EvidenceService = class EvidenceService {
    prisma;
    levelsService;
    constructor(prisma, levelsService) {
        this.prisma = prisma;
        this.levelsService = levelsService;
    }
    async create(ownerId, dto, file) {
        const userSkill = await this.prisma.userSkill.findFirst({
            where: {
                id: dto.userSkillId,
                userId: ownerId,
            },
            select: { id: true },
        });
        if (!userSkill) {
            throw new BadRequestException('The selected skill does not belong to this user');
        }
        if (dto.startDate &&
            dto.endDate &&
            new Date(dto.endDate) < new Date(dto.startDate)) {
            throw new BadRequestException('endDate cannot be earlier than startDate');
        }
        const uploadedFile = file ? await uploadEvidenceFile(file) : undefined;
        let evidence;
        try {
            evidence = await this.prisma.$transaction(async (transaction) => {
                const created = await transaction.evidence.create({
                    data: {
                        userId: ownerId,
                        userSkillId: userSkill.id,
                        type: dto.type,
                        title: dto.title.trim(),
                        description: dto.description?.trim() || null,
                        url: dto.url?.trim() || null,
                        fileUrl: uploadedFile?.url,
                        organization: dto.organization?.trim() || null,
                        startDate: dto.startDate ? new Date(dto.startDate) : null,
                        endDate: dto.endDate ? new Date(dto.endDate) : null,
                        visibility: dto.visibility ?? 'PUBLIC',
                        allowAcknowledgements: dto.allowAcknowledgements ?? true,
                        verificationStatus: 'UNVERIFIED',
                    },
                    include: evidenceInclude,
                });
                await transaction.userSkill.update({
                    where: { id: userSkill.id },
                    data: {
                        evidenceCount: { increment: 1 },
                        status: 'EVIDENCED',
                    },
                });
                return created;
            });
        }
        catch (error) {
            if (uploadedFile) {
                await deleteEvidenceFile(uploadedFile.publicId, uploadedFile.resourceType);
            }
            throw error;
        }
        const levelResult = await this.levelsService.recalculateUserLevel(ownerId);
        return {
            message: 'Evidence created successfully',
            evidence: this.serializeEvidence(evidence),
            level: levelResult,
        };
    }
    async findByUser(userId, viewerId) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, profileVisibility: true },
        });
        if (!user) {
            throw new NotFoundException('User not found');
        }
        await this.assertProfileVisible(userId, user.profileVisibility, viewerId);
        const isConnected = userId === viewerId
            ? true
            : await this.areConnected(userId, viewerId);
        const evidence = await this.prisma.evidence.findMany({
            where: {
                userId,
                ...(userId !== viewerId
                    ? {
                        visibility: isConnected
                            ? { in: ['PUBLIC', 'CONNECTIONS_ONLY'] }
                            : 'PUBLIC',
                    }
                    : {}),
            },
            include: evidenceInclude,
            orderBy: { createdAt: 'desc' },
        });
        return evidence.map((item) => this.serializeEvidence(item));
    }
    async findOne(id, viewerId) {
        return this.getAccessibleEvidence(id, viewerId);
    }
    async getAccessibleEvidence(id, viewerId) {
        const evidence = await this.prisma.evidence.findUnique({
            where: { id },
            include: evidenceInclude,
        });
        if (!evidence) {
            throw new NotFoundException('Evidence not found');
        }
        await this.assertEvidenceVisible(evidence, viewerId);
        return this.serializeEvidence(evidence);
    }
    async findDiscover(viewerId) {
        const connections = await this.prisma.connection.findMany({
            where: {
                status: 'ACCEPTED',
                OR: [
                    { requesterId: viewerId },
                    { recipientId: viewerId },
                ],
            },
            select: { requesterId: true, recipientId: true },
        });
        const connectedUserIds = connections.map((connection) => connection.requesterId === viewerId
            ? connection.recipientId
            : connection.requesterId);
        const evidence = await this.prisma.evidence.findMany({
            where: {
                userId: { not: viewerId },
                OR: [
                    {
                        visibility: 'PUBLIC',
                        user: { profileVisibility: 'PUBLIC' },
                    },
                    {
                        userId: { in: connectedUserIds },
                        visibility: { in: ['PUBLIC', 'CONNECTIONS_ONLY'] },
                        user: { profileVisibility: 'CONNECTIONS_ONLY' },
                    },
                    {
                        userId: { in: connectedUserIds },
                        visibility: 'CONNECTIONS_ONLY',
                        user: { profileVisibility: 'PUBLIC' },
                    },
                ],
            },
            include: evidenceInclude,
            orderBy: { createdAt: 'desc' },
        });
        return evidence.map((item) => this.serializeEvidence(item));
    }
    serializeEvidence(evidence) {
        return {
            ...evidence,
            fileUrl: evidence.fileUrl
                ? getEvidenceFileAccessUrl(evidence.fileUrl)
                : null,
        };
    }
    async assertEvidenceVisible(evidence, viewerId) {
        const isOwner = evidence.userId === viewerId;
        if (isOwner)
            return;
        if (evidence.visibility === 'PRIVATE' ||
            evidence.user.profileVisibility === 'PRIVATE') {
            throw new ForbiddenException('This evidence is private');
        }
        if (evidence.visibility === 'CONNECTIONS_ONLY' ||
            evidence.user.profileVisibility === 'CONNECTIONS_ONLY') {
            const connected = await this.areConnected(evidence.userId, viewerId);
            if (!connected) {
                throw new ForbiddenException('This evidence is visible to connections only');
            }
        }
    }
    async assertProfileVisible(ownerId, visibility, viewerId) {
        if (ownerId === viewerId)
            return;
        if (visibility === 'PRIVATE') {
            throw new ForbiddenException('This profile is private');
        }
        if (visibility === 'CONNECTIONS_ONLY') {
            const connected = await this.areConnected(ownerId, viewerId);
            if (!connected) {
                throw new ForbiddenException('This profile is visible to connections only');
            }
        }
    }
    async areConnected(userId, viewerId) {
        const connection = await this.prisma.connection.findFirst({
            where: {
                status: 'ACCEPTED',
                OR: [
                    { requesterId: userId, recipientId: viewerId },
                    { requesterId: viewerId, recipientId: userId },
                ],
            },
            select: { id: true },
        });
        return Boolean(connection);
    }
};
EvidenceService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        LevelsService])
], EvidenceService);
export { EvidenceService };
//# sourceMappingURL=evidence.service.js.map