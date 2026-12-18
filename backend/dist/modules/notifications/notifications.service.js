var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
let NotificationsService = class NotificationsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getNotifications(userId) {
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
                    role: actor.profileVisibility === 'PUBLIC' ? actor.role : null,
                    field: actor.profileVisibility === 'PUBLIC' ? actor.field : null,
                    bio: actor.profileVisibility === 'PUBLIC' ? actor.bio : null,
                    location: actor.profileVisibility === 'PUBLIC' && actor.locationVisible
                        ? actor.location
                        : null,
                }
                : null,
        }));
    }
};
NotificationsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService])
], NotificationsService);
export { NotificationsService };
//# sourceMappingURL=notifications.service.js.map