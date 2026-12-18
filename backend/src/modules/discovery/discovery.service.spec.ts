import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DiscoveryService } from './discovery.service.js';

describe('DiscoveryService', () => {
  const queryRaw = vi.fn();
  const findSkills = vi.fn();
  const findConnections = vi.fn();
  const prisma = {
    $queryRaw: queryRaw,
    userSkill: { findMany: findSkills },
    connection: { findMany: findConnections },
  } as unknown as PrismaService;
  const service = new DiscoveryService(prisma);

  beforeEach(() => {
    vi.clearAllMocks();
    queryRaw.mockResolvedValue([
      {
        id: 'person-id',
        name: 'Jane Doe',
        userType: 'PROFESSIONAL',
        bio: 'Designer and researcher',
        field: 'Design',
        role: 'Product Designer',
        location: 'Toronto',
        avatarUrl: 'https://example.test/avatar.png',
        levelNumber: 8,
        levelName: 'Creator',
        score: 100,
        normalizedName: 'jane doe',
      },
    ]);
    findSkills.mockResolvedValue([
      {
        userId: 'person-id',
        yearsExperience: 3,
        skill: { id: 'skill-id', name: 'Research' },
      },
    ]);
    findConnections.mockResolvedValue([
      {
        requesterId: 'viewer-id',
        recipientId: 'person-id',
        status: 'PENDING',
      },
    ]);
  });

  it('returns a public profile summary and batch-loaded skill/connection data', async () => {
    await expect(
      service.searchPeople('viewer-id', { q: ' Jane   Doe ', limit: 20 }),
    ).resolves.toEqual({
      people: [
        {
          id: 'person-id',
          name: 'Jane Doe',
          designation: 'Product Designer',
          userType: 'PROFESSIONAL',
          description: 'Designer and researcher',
          avatarUrl: 'https://example.test/avatar.png',
          location: 'Toronto',
          level: 8,
          levelName: 'Creator',
          initials: 'JD',
          skillDetails: [
            { id: 'skill-id', name: 'Research', yearsExperience: 3 },
          ],
          skills: ['Research'],
          connectionStatus: 'sent',
        },
      ],
      nextCursor: null,
    });

    expect(queryRaw).toHaveBeenCalledOnce();
    expect(findSkills).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: { in: ['person-id'] } },
      }),
    );
    expect(findConnections).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { requesterId: 'viewer-id', recipientId: { in: ['person-id'] } },
            { recipientId: 'viewer-id', requesterId: { in: ['person-id'] } },
          ],
        },
      }),
    );
  });

  it('rejects malformed pagination cursors', async () => {
    await expect(
      service.searchPeople('viewer-id', { cursor: 'not-a-cursor' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(queryRaw).not.toHaveBeenCalled();
  });
});
