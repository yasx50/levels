import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PrismaService } from '../../prisma/prisma.service.js';
import { LevelsService } from '../levels/levels.service.js';
import { EvidenceService } from './evidence.service.js';

describe('EvidenceService visibility', () => {
  const findUnique = vi.fn();
  const findFirstConnection = vi.fn();
  const prisma = {
    evidence: { findUnique },
    connection: { findFirst: findFirstConnection },
  } as unknown as PrismaService;
  const service = new EvidenceService(prisma, {} as LevelsService);

  beforeEach(() => {
    vi.clearAllMocks();
    findFirstConnection.mockResolvedValue(null);
  });

  it('rejects private evidence for other users', async () => {
    findUnique.mockResolvedValue({
      id: 'evidence-id',
      userId: 'owner-id',
      visibility: 'PRIVATE',
      user: { profileVisibility: 'PUBLIC' },
    });

    await expect(
      service.getAccessibleEvidence('evidence-id', 'viewer-id'),
    ).rejects.toThrow('This evidence is private');
    expect(findFirstConnection).not.toHaveBeenCalled();
  });

  it('allows connections-only evidence only for accepted connections', async () => {
    findUnique.mockResolvedValue({
      id: 'evidence-id',
      userId: 'owner-id',
      visibility: 'CONNECTIONS_ONLY',
      user: { profileVisibility: 'PUBLIC' },
    });
    findFirstConnection.mockResolvedValue({ id: 'connection-id' });

    await expect(
      service.getAccessibleEvidence('evidence-id', 'viewer-id'),
    ).resolves.toMatchObject({ id: 'evidence-id' });
    expect(findFirstConnection).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: 'ACCEPTED' }),
      }),
    );
  });
});
