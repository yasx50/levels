
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service.js';
import { LevelsService } from '../levels/levels.service.js';
import { EvidenceService } from '../evidence/evidence.service.js';
import { CreateAcknowledgementDto } from './dto/create-acknowledgement.dto.js';

@Injectable()
export class AcknowledgementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly levelsService: LevelsService,
    private readonly evidenceService: EvidenceService,
  ) {}

  async create(fromUserId: string, dto: CreateAcknowledgementDto) {
    const evidence = await this.evidenceService.getAccessibleEvidence(
      dto.evidenceId,
      fromUserId,
    );

    if (evidence.userId === fromUserId) {
      throw new BadRequestException('You cannot acknowledge your own evidence');
    }
    if (!evidence.allowAcknowledgements) {
      throw new BadRequestException(
        'The owner has disabled acknowledgements for this evidence',
      );
    }
    const userSkill = evidence.userSkill;
    if (!userSkill) {
      throw new BadRequestException(
        'This evidence is not associated with a skill',
      );
    }

    const toUserId = evidence.userId;
    const skillId = userSkill.skillId;
    const existing = await this.prisma.acknowledgement.findUnique({
      where: {
        fromUserId_toUserId_skillId: {
          fromUserId,
          toUserId,
          skillId,
        },
      },
    });

    if (existing) {
      throw new ConflictException(
        'You have already acknowledged this skill',
      );
    }

    let acknowledgement;
    try {
      acknowledgement = await this.prisma.$transaction(
        async (tx) => {
          const created = await tx.acknowledgement.create({
            data: {
              fromUserId,
              toUserId,
              skillId,
              evidenceId: evidence.id,
              reason: dto.reason?.trim() || null,
              weight: 1,
            },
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
              evidence: true,
            },
          });

          await tx.userSkill.update({
            where: { id: userSkill.id },
            data: {
              acknowledgementCount: {
                increment: 1,
              },
            },
          });

          return created;
        },
      );
    } catch (error) {
      // The database unique constraint also protects against
      // two duplicate requests arriving simultaneously.
      if (
        error instanceof
          Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          'You have already acknowledged this skill',
        );
      }

      throw error;
    }

    const updatedLevel =
      await this.levelsService.recalculateUserLevel(toUserId);

    return {
      message: 'Acknowledgement created successfully',
      acknowledgement,
      level: updatedLevel,
    };
  }

  async findByEvidence(evidenceId: string, viewerId: string) {
    const evidence = await this.evidenceService.getAccessibleEvidence(
      evidenceId,
      viewerId,
    );
    const userSkill = evidence.userSkill;
    if (!userSkill) {
      return {
        count: 0,
        acknowledgedByCurrentUser: false,
        eligible: false,
        acknowledgements: [],
      };
    }

    const [acknowledgements, existing] = await Promise.all([
      this.prisma.acknowledgement.findMany({
        where: { evidenceId },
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
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.acknowledgement.findUnique({
        where: {
          fromUserId_toUserId_skillId: {
            fromUserId: viewerId,
            toUserId: evidence.userId,
            skillId: userSkill.skillId,
          },
        },
        select: { id: true },
      }),
    ]);

    return {
      count: acknowledgements.length,
      acknowledgedByCurrentUser: Boolean(existing),
      eligible:
        evidence.allowAcknowledgements &&
        evidence.userId !== viewerId &&
        !existing,
      acknowledgements,
    };
  }

  // Get acknowledgements received by a user.
  async findReceived(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.acknowledgement.findMany({
      where: { toUserId: userId },
      include: {
        skill: true,
        evidence: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Get acknowledgements given by a user.
  async findGiven(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.acknowledgement.findMany({
      where: { fromUserId: userId },
      include: {
        skill: true,
        evidence: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
