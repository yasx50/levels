import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForbiddenException } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service.js';
import { UserSkillsService } from './user-skills.service.js';

describe('UserSkillsService.findUserSkill', () => {
  const findUser = vi.fn();
  const findUserSkill = vi.fn();
  const findEvidence = vi.fn();
  const findAcknowledgements = vi.fn();
  const findConnection = vi.fn();
  const prisma = {
    user: { findUnique: findUser },
    userSkill: { findUnique: findUserSkill },
    evidence: { findMany: findEvidence },
    acknowledgement: { findMany: findAcknowledgements },
    connection: { findFirst: findConnection },
  } as unknown as PrismaService;
  const service = new UserSkillsService(prisma);

  beforeEach(() => {
    vi.clearAllMocks();
    findUser.mockResolvedValue({
      id: 'owner-id',
      name: 'Owner',
      profileVisibility: 'PUBLIC',
    });
    findUserSkill.mockResolvedValue({
      id: 'user-skill-id',
      userId: 'owner-id',
      skillId: 'global-skill-id',
      status: 'EVIDENCED',
      acknowledgementCount: 2,
      evidenceCount: 1,
      yearsExperience: '3.5',
      skill: { id: 'global-skill-id', name: 'React', category: 'Frontend' },
    });
    findEvidence.mockResolvedValue([{ id: 'public-evidence-id' }]);
    findAcknowledgements.mockResolvedValue([]);
    findConnection.mockResolvedValue(null);
  });

  it('looks up the owner relationship using the global skill ID', async () => {
    const result = await service.findUserSkill(
      'owner-id',
      'global-skill-id',
      'owner-id',
    );

    expect(findUserSkill).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId_skillId: {
            userId: 'owner-id',
            skillId: 'global-skill-id',
          },
        },
      }),
    );
    expect(findEvidence).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'owner-id',
          userSkillId: 'user-skill-id',
        },
      }),
    );
    expect(result).toMatchObject({
      userSkill: { id: 'user-skill-id', skillId: 'global-skill-id' },
      isOwnSkill: true,
    });
  });

  it('rejects private profiles for other viewers before reading evidence', async () => {
    findUser.mockResolvedValue({
      id: 'owner-id',
      profileVisibility: 'PRIVATE',
    });

    await expect(
      service.findUserSkill('owner-id', 'global-skill-id', 'viewer-id'),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(findEvidence).not.toHaveBeenCalled();
    expect(findAcknowledgements).not.toHaveBeenCalled();
  });

  it('limits another viewer to evidence they can access', async () => {
    findUser.mockResolvedValue({
      id: 'owner-id',
      profileVisibility: 'PUBLIC',
    });

    await service.findUserSkill('owner-id', 'global-skill-id', 'viewer-id');

    expect(findEvidence).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'owner-id',
          userSkillId: 'user-skill-id',
          visibility: 'PUBLIC',
        },
      }),
    );
    expect(findAcknowledgements).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          toUserId: 'owner-id',
          skillId: 'global-skill-id',
          evidenceId: { in: ['public-evidence-id'] },
        },
      }),
    );
  });

  it('allows connections to see connections-only skills and evidence', async () => {
    findUser.mockResolvedValue({
      id: 'owner-id',
      profileVisibility: 'CONNECTIONS_ONLY',
    });
    findConnection.mockResolvedValue({ id: 'accepted-connection-id' });

    await service.findUserSkill('owner-id', 'global-skill-id', 'viewer-id');

    expect(findConnection).toHaveBeenCalledOnce();
    expect(findEvidence).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'owner-id',
          userSkillId: 'user-skill-id',
          visibility: { in: ['PUBLIC', 'CONNECTIONS_ONLY'] },
        },
      }),
    );
  });

  it('does not treat a UserSkill ID as the global Skill ID', async () => {
    findUserSkill.mockResolvedValue(null);

    await expect(
      service.findUserSkill('owner-id', 'user-skill-id', 'owner-id'),
    ).rejects.toThrow('This skill is not assigned to the user');
    expect(findUserSkill).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId_skillId: {
            userId: 'owner-id',
            skillId: 'user-skill-id',
          },
        },
      }),
    );
  });
});
