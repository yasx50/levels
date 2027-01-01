import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { LevelsService } from '../levels/levels.service.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

describe('UsersService profile management', () => {
  const userUpdate = vi.fn();
  const userFindUnique = vi.fn();
  const prisma = {
    user: {
      findUnique: userFindUnique,
      update: userUpdate,
    },
  } as unknown as PrismaService;
  const service = new UsersService(prisma, {} as LevelsService);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates only the provided bio field', async () => {
    userUpdate.mockResolvedValue({
      id: 'user-id',
      name: 'Test User',
      bio: 'Updated bio',
      updatedAt: new Date('2026-01-01'),
    });

    await service.updateMyBio('user-id', { bio: '  Updated bio  ' });

    expect(userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'user-id' },
        data: { bio: 'Updated bio' },
      }),
    );
  });

  it('clears the bio with a null or whitespace value', async () => {
    userUpdate.mockResolvedValue({
      id: 'user-id',
      name: 'Test User',
      bio: null,
      updatedAt: new Date('2026-01-01'),
    });

    await service.updateMyBio('user-id', { bio: '   ' });

    expect(userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { bio: null },
      }),
    );
  });

  it('updates location and hides it without deleting the stored value', async () => {
    userUpdate.mockResolvedValue({
      id: 'user-id',
      location: 'Mumbai',
      locationVisible: false,
      updatedAt: new Date('2026-01-01'),
    });

    await service.updateMyLocation('user-id', {
      location: '  Mumbai  ',
      locationVisible: false,
    });

    expect(userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          location: 'Mumbai',
          locationVisible: false,
        },
      }),
    );
  });

  it('rejects an empty dedicated profile update', async () => {
    await expect(
      service.updateMyProfile('user-id', {}),
    ).rejects.toThrow('At least one profile field is required');
  });

});
