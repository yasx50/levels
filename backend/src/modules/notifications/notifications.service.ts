import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  async getNotifications(userId: string) {
    const notifications = await this.prisma.notification.findMany({
      where: { recipientId: userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 50,
      select: {
        id: true,
        type: true,
        objectType: true,
        objectId: true,
        isRead: true,
        createdAt: true,
        actor: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            image: true,
            role: true,
            field: true,
            bio: true,
            location: true,
            locationVisible: true,
            profileVisibility: true,
          },
        },
      },
    });

    return notifications.map(({ actor, ...notification }) => ({
      ...notification,
      actor: actor
        ? {
            id: actor.id,
            name: actor.name,
            avatarUrl: actor.avatarUrl ?? actor.image,
            role:
              actor.profileVisibility === 'PUBLIC' ? actor.role : null,
            field:
              actor.profileVisibility === 'PUBLIC' ? actor.field : null,
            bio: actor.profileVisibility === 'PUBLIC' ? actor.bio : null,
            location:
              actor.profileVisibility === 'PUBLIC' && actor.locationVisible
                ? actor.location
                : null,
          }
        : null,
    }));
  }
}
