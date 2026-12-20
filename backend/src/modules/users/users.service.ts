import {
  BadRequestException,
  Injectable,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { uploadAvatar } from '../../utils/cloudinary/cloudinary.utility.js';
import {
  getEvidenceFileAccessUrl,
  type AvatarFile,
} from '../../utils/cloudinary/cloudinary.utility.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { UpdateBioDto } from './dto/update-bio.dto.js';
import { UpdateLocationDto } from './dto/update-location.dto.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';
import { UpdateProfessionalInfoDto } from './dto/update-professional-info.dto.js';
import * as bcrypt from 'bcrypt';
import { Prisma, Visibility } from '@prisma/client';
import { LevelsService } from '../levels/levels.service.js';

const completeProfileInclude = {
  level: true,
  skills: {
    include: { skill: true },
    orderBy: { createdAt: 'asc' as const },
  },
  evidence: {
    include: { userSkill: { include: { skill: true } } },
    orderBy: { createdAt: 'desc' as const },
  },
} satisfies Prisma.UserInclude;

type CompleteProfile = Prisma.UserGetPayload<{
  include: typeof completeProfileInclude;
}>;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly levelsService: LevelsService,
  ) {}

  async create(dto: CreateUserDto, image?: AvatarFile) {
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
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email or phone number already exists');
      }

      throw error;
    }
  }

  async update(id: string, dto: UpdateUserDto, image?: AvatarFile) {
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
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Email or phone number already exists');
      }

      throw error;
    }
  }

  async getMyProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: completeProfileInclude,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.serializeCompleteProfile(user);
  }

  async updateMyProfile(
    userId: string,
    dto: UpdateProfileDto,
    image?: AvatarFile,
  ) {
    if (Object.keys(dto).length === 0 && !image) {
      throw new BadRequestException('At least one profile field is required');
    }

    const data: Record<string, unknown> = {};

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
    ] as const) {
      if (Object.prototype.hasOwnProperty.call(dto, field)) {
        const value = dto[field];
        if (value === null) {
          data[field] = null;
        } else if (typeof value === 'string') {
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
      } else {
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

  async updateMyBio(userId: string, dto: UpdateBioDto) {
    if (!Object.prototype.hasOwnProperty.call(dto, 'bio')) {
      throw new BadRequestException('Bio field is required');
    }
    const bio =
      dto.bio === null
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

  async updateMyProfileVisibility(
    userId: string,
    profileVisibility: Visibility,
  ) {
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

  async updateMyLocation(userId: string, dto: UpdateLocationDto) {
    if (
      !Object.prototype.hasOwnProperty.call(dto, 'location') &&
      !Object.prototype.hasOwnProperty.call(dto, 'locationVisible')
    ) {
      throw new BadRequestException(
        'Location or locationVisible field is required',
      );
    }

    const data: Record<string, unknown> = {};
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

  async updateMyAvailability(
    userId: string,
    dto: UpdateAvailabilityDto,
  ) {
    if (!Object.prototype.hasOwnProperty.call(dto, 'availability')) {
      throw new BadRequestException('Availability field is required');
    }

    const availability =
      dto.availability === null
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

  async updateMyProfessionalInfo(
    userId: string,
    dto: UpdateProfessionalInfoDto,
  ) {
    if (
      !Object.prototype.hasOwnProperty.call(dto, 'role') &&
      !Object.prototype.hasOwnProperty.call(dto, 'field')
    ) {
      throw new BadRequestException(
        'Role or field field is required',
      );
    }

    const data: Record<string, unknown> = {};
    for (const field of ['role', 'field'] as const) {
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

  private serializeCompleteProfile(user: CompleteProfile) {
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

  async findAll(viewerId: string) {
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
      location:
        user.id === viewerId || user.locationVisible ? user.location : null,
    }));
  }

  async findPublicProfile(id: string, viewerId: string) {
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

    let connectionStatus: 'none' | 'sent' | 'received' | 'accepted' | 'blocked' = 'none';
    let connectionId: string | null = null;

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

      if (relation?.status === 'ACCEPTED') connectionStatus = 'accepted';
      if (relation?.status === 'BLOCKED') connectionStatus = 'blocked';
      if (relation?.status === 'PENDING') {
        connectionStatus = connection ? 'sent' : 'received';
      }

      if (
        user.profileVisibility === 'CONNECTIONS_ONLY' &&
        connectionStatus !== 'accepted'
      ) {
        throw new ForbiddenException(
          'This profile is visible to connections only',
        );
      }
    }

    const visibleEvidence = user.evidence.filter(
      (item) =>
        item.visibility === 'PUBLIC' ||
        (item.visibility === 'CONNECTIONS_ONLY' &&
          connectionStatus === 'accepted'),
    );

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
      location:
        id === viewerId || user.locationVisible ? user.location : null,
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
        projects: visibleEvidence.filter((item) =>
          ['PROJECT', 'PORTFOLIO'].includes(item.type),
        ).length,
        level: user.levelNumber,
      },
      connection: {
        status: connectionStatus,
        id: connectionId,
      },
    };
  }

  private formatUserType(userType: string) {
    return userType
      .toLowerCase()
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }
}
