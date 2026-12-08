import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../../prisma/prisma.service.js';
import { LevelsService } from '../levels/levels.service.js';
import { EvidenceService } from '../evidence/evidence.service.js';
import { AcknowledgementsService } from './acknowledgements.service.js';

describe('AcknowledgementsService', () => {
  const findExisting = vi.fn();
  const createAcknowledgement = vi.fn();
  const updateUserSkill = vi.fn();
  const createdAcknowledgement = { id: 'acknowledgement-id' };
  const transaction = {
    acknowledgement: { create: createAcknowledgement },
    userSkill: { update: updateUserSkill },
  };
  const runTransaction = vi.fn(
    (callback: (client: typeof transaction) => Promise<unknown>) =>
      callback(transaction),
  );
  const prisma = {
    acknowledgement: { findUnique: findExisting },
    $transaction: runTransaction,
  } as unknown as PrismaService;
  const getAccessibleEvidence = vi.fn();
  const evidenceService = {
    getAccessibleEvidence,
  } as unknown as EvidenceService;
  const recalculateUserLevel = vi.fn();
  const levelsService = {
    recalculateUserLevel,
  } as unknown as LevelsService;
  const service = new AcknowledgementsService(
    prisma,
    levelsService,
    evidenceService,
  );

  beforeEach(() => {
    vi.clearAllMocks();
    findExisting.mockResolvedValue(null);
    createAcknowledgement.mockResolvedValue(createdAcknowledgement);
    updateUserSkill.mockResolvedValue({});
    recalculateUserLevel.mockResolvedValue({});
    getAccessibleEvidence.mockResolvedValue({
      id: 'evidence-id',
      userId: 'owner-id',
      allowAcknowledgements: true,
      userSkill: { id: 'owner-skill-id', skillId: 'skill-id' },
    });
  });

  it('derives acknowledgement owner and skill from accessible evidence', async () => {
    await service.create('witness-id', {
      evidenceId: 'evidence-id',
      reason: 'I worked on this project',
    });

    expect(createAcknowledgement).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          fromUserId: 'witness-id',
          toUserId: 'owner-id',
          skillId: 'skill-id',
          evidenceId: 'evidence-id',
          reason: 'I worked on this project',
          weight: 1,
        },
      }),
    );
    expect(updateUserSkill).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'owner-skill-id' } }),
    );
  });

  it('does not allow users to acknowledge their own evidence', async () => {
    getAccessibleEvidence.mockResolvedValue({
      id: 'evidence-id',
      userId: 'witness-id',
      allowAcknowledgements: true,
      userSkill: { id: 'owner-skill-id', skillId: 'skill-id' },
    });

    await expect(
      service.create('witness-id', { evidenceId: 'evidence-id' }),
    ).rejects.toThrow('You cannot acknowledge your own evidence');
    expect(runTransaction).not.toHaveBeenCalled();
  });
});
