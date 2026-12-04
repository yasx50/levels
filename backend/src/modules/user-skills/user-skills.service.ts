
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { AssignSkillDto } from './dto/assign-skill.dto.js';

@Injectable()
export class UserSkillsService {
  constructor(private readonly prisma: PrismaService) {}

  async assignSkill(dto: AssignSkillDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const skill = await this.prisma.skill.findUnique({
      where: { id: dto.skillId },
      select: { id: true },
    });

    if (!skill) {
      throw new NotFoundException('Skill not found');
    }

    const existing = await this.prisma.userSkill.findUnique({
      where: {
        userId_skillId: {
          userId: dto.userId,
          skillId: dto.skillId,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        'This skill is already assigned to the user',
      );
    }

    return this.prisma.userSkill.create({
      data: {
        userId: dto.userId,
        skillId: dto.skillId,
        yearsExperience: dto.yearsExperience,
      },
      include: {
        skill: true,
      },
    });
  }

  findUserSkills(userId: string) {
    return this.prisma.userSkill.findMany({
      where: { userId },
      include: {
        skill: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findUserSkill(userId: string, skillId: string, viewerId: string) {
    const [user, userSkill] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          userType: true,
          avatarUrl: true,
          role: true,
          field: true,
          profileVisibility: true,
          levelNumber: true,
        },
      }),
      this.prisma.userSkill.findUnique({
        where: {
          userId_skillId: { userId, skillId },
        },
        include: { skill: true },
      }),
    ]);

    if (!user) throw new NotFoundException('User not found');
    if (!userSkill) {
      throw new NotFoundException('This skill is not assigned to the user');
    }

    const canViewPrivate = userId === viewerId;
    const evidence = await this.prisma.evidence.findMany({
      where: {
        userId,
        userSkillId: userSkill.id,
        ...(canViewPrivate ? {} : { visibility: 'PUBLIC' }),
      },
      include: {
        userSkill: { include: { skill: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const acknowledgements = await this.prisma.acknowledgement.findMany({
      where: { toUserId: userId, skillId },
      include: {
        fromUser: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            role: true,
            field: true,
            levelNumber: true,
          },
        },
        skill: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      user,
      userSkill,
      evidence: evidence.map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description,
        type: item.type,
        organization: item.organization,
        url: item.url,
        fileUrl: item.fileUrl,
        startDate: item.startDate,
        endDate: item.endDate,
        visibility: item.visibility,
        verificationStatus: item.verificationStatus,
        dateAdded: item.createdAt,
      })),
      acknowledgements: acknowledgements.map((item) => ({
        id: item.id,
        reason: item.reason,
        weight: Number(item.weight),
        dateAdded: item.createdAt,
        fromUser: item.fromUser,
      })),
      stats: {
        acknowledgements: userSkill.acknowledgementCount,
        evidenceItems: evidence.length,
        experienceYears: userSkill.yearsExperience
          ? Number(userSkill.yearsExperience)
          : null,
      },
      isOwnSkill: userId === viewerId,
    };
  }

  async removeSkill(userId: string, skillId: string) {
    const assignment = await this.prisma.userSkill.findUnique({
      where: {
        userId_skillId: { userId, skillId },
      },
    });

    if (!assignment) {
      throw new NotFoundException(
        'This skill is not assigned to the user',
      );
    }

    return this.prisma.userSkill.delete({
      where: {
        userId_skillId: { userId, skillId },
      },
    });
  }
}
