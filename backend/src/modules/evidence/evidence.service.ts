
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service.js';
import { LevelsService } from '../levels/levels.service.js';
import { CreateEvidenceDto } from './dto/create-evidence.dto.js';
import {
  deleteEvidenceFile,
  getEvidenceFileAccessUrl,
  type EvidenceUploadFile,
  uploadEvidenceFile,
} from '../../utils/cloudinary/cloudinary.utility.js';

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
} satisfies Prisma.EvidenceInclude;

type EvidenceWithRelations = Prisma.EvidenceGetPayload<{
  include: typeof evidenceInclude;
}>;

@Injectable()
export class EvidenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly levelsService: LevelsService,
  ) {}

  async create(
    ownerId: string,
    dto: CreateEvidenceDto,
    file?: EvidenceUploadFile,
  ) {
    const userSkill = await this.prisma.userSkill.findFirst({
      where: {
        id: dto.userSkillId,
        userId: ownerId,
      },
      select: { id: true },
    });

    if (!userSkill) {
      throw new BadRequestException(
        'The selected skill does not belong to this user',
      );
    }

    if (
      dto.startDate &&
      dto.endDate &&
      new Date(dto.endDate) < new Date(dto.startDate)
    ) {
      throw new BadRequestException(
        'endDate cannot be earlier than startDate',
      );
    }

    const uploadedFile = file ? await uploadEvidenceFile(file) : undefined;
    let evidence: Prisma.EvidenceGetPayload<{ include: typeof evidenceInclude }>;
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
    } catch (error) {
      if (uploadedFile) {
        await deleteEvidenceFile(
          uploadedFile.publicId,
          uploadedFile.resourceType,
        );
      }
      throw error;
    }

    const levelResult =
      await this.levelsService.recalculateUserLevel(ownerId);

    return {
      message: 'Evidence created successfully',
      evidence: this.serializeEvidence(evidence),
      level: levelResult,
    };
  }

  async findByUser(userId: string, viewerId: string) {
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
                ? { in: ['PUBLIC', 'CONNECTIONS_ONLY'] as const }
                : 'PUBLIC',
            }
          : {}),
      },
      include: evidenceInclude,
      orderBy: { createdAt: 'desc' },
    });
    return evidence.map((item) => this.serializeEvidence(item));
  }

  async findOne(id: string, viewerId: string) {
    return this.getAccessibleEvidence(id, viewerId);
  }

  async getAccessibleEvidence(id: string, viewerId: string) {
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

  async findDiscover(viewerId: string) {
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
    const connectedUserIds = connections.map((connection) =>
      connection.requesterId === viewerId
        ? connection.recipientId
        : connection.requesterId,
    );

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

  private serializeEvidence<T extends { fileUrl: string | null }>(evidence: T) {
    return {
      ...evidence,
      fileUrl: evidence.fileUrl
        ? getEvidenceFileAccessUrl(evidence.fileUrl)
        : null,
    };
  }

  private async assertEvidenceVisible(
    evidence: EvidenceWithRelations,
    viewerId: string,
  ) {
    const isOwner = evidence.userId === viewerId;
    if (isOwner) return;

    if (
      evidence.visibility === 'PRIVATE' ||
      evidence.user.profileVisibility === 'PRIVATE'
    ) {
      throw new ForbiddenException('This evidence is private');
    }

    if (
      evidence.visibility === 'CONNECTIONS_ONLY' ||
      evidence.user.profileVisibility === 'CONNECTIONS_ONLY'
    ) {
      const connected = await this.areConnected(evidence.userId, viewerId);
      if (!connected) {
        throw new ForbiddenException(
          'This evidence is visible to connections only',
        );
      }
    }
  }

  private async assertProfileVisible(
    ownerId: string,
    visibility: string,
    viewerId: string,
  ) {
    if (ownerId === viewerId) return;
    if (visibility === 'PRIVATE') {
      throw new ForbiddenException('This profile is private');
    }
    if (visibility === 'CONNECTIONS_ONLY') {
      const connected = await this.areConnected(ownerId, viewerId);
      if (!connected) {
        throw new ForbiddenException(
          'This profile is visible to connections only',
        );
      }
    }
  }

  private async areConnected(userId: string, viewerId: string) {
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
}
