var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BadRequestException, ForbiddenException, Injectable, NotFoundException, } from '@nestjs/common';
import { Prisma, Visibility } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ConnectionsService } from '../connections/connections.service.js';
const participantSelect = {
    id: true,
    name: true,
    avatarUrl: true,
    image: true,
    role: true,
    field: true,
    bio: true,
    location: true,
    locationVisible: true,
    availability: true,
    profileVisibility: true,
    levelNumber: true,
    level: { select: { name: true } },
};
let ConversationsService = class ConversationsService {
    prisma;
    connections;
    constructor(prisma, connections) {
        this.prisma = prisma;
        this.connections = connections;
    }
    async createOrGetConversation(authenticatedUserId, recipientId) {
        if (authenticatedUserId === recipientId) {
            throw new BadRequestException('You cannot create a conversation with yourself');
        }
        const recipient = await this.prisma.user.findUnique({
            where: { id: recipientId },
            select: { id: true },
        });
        if (!recipient) {
            throw new NotFoundException('Recipient not found');
        }
        await this.connections.assertCanCommunicate(authenticatedUserId, recipientId);
        const pairKey = [authenticatedUserId, recipientId].sort().join(':');
        const [userAId, userBId] = [authenticatedUserId, recipientId].sort();
        let conversation = await this.prisma.conversation.findUnique({
            where: { pairKey },
            include: this.conversationInclude(),
        });
        if (!conversation) {
            try {
                conversation = await this.prisma.conversation.create({
                    data: { pairKey, userAId, userBId },
                    include: this.conversationInclude(),
                });
            }
            catch (error) {
                if (error instanceof Prisma.PrismaClientKnownRequestError &&
                    error.code === 'P2002') {
                    conversation = await this.prisma.conversation.findUnique({
                        where: { pairKey },
                        include: this.conversationInclude(),
                    });
                }
                else {
                    throw error;
                }
            }
        }
        if (!conversation) {
            throw new NotFoundException('Conversation could not be created');
        }
        return {
            success: true,
            message: 'Conversation retrieved successfully',
            data: this.serializeConversation(conversation, authenticatedUserId),
        };
    }
    async getConversations(authenticatedUserId) {
        const conversations = await this.prisma.conversation.findMany({
            where: {
                OR: [
                    { userAId: authenticatedUserId },
                    { userBId: authenticatedUserId },
                ],
            },
            include: {
                userA: { select: participantSelect },
                userB: { select: participantSelect },
                messages: {
                    orderBy: [{ sentAt: 'desc' }, { id: 'desc' }],
                    take: 1,
                },
            },
        });
        const items = conversations
            .map((conversation) => {
            const data = this.serializeConversation(conversation, authenticatedUserId);
            const latest = conversation.messages[0] ?? null;
            return {
                ...data,
                latestMessage: latest?.content ?? null,
                latestMessageTimestamp: latest?.sentAt ?? null,
                unreadCount: conversation.messages.length ? 0 : 0,
            };
        })
            .sort((left, right) => {
            const leftTime = left.latestMessageTimestamp?.getTime() ?? left.createdAt.getTime();
            const rightTime = right.latestMessageTimestamp?.getTime() ?? right.createdAt.getTime();
            return rightTime - leftTime;
        });
        if (items.length > 0) {
            const unreadCounts = await this.prisma.message.groupBy({
                by: ['conversationId'],
                where: {
                    conversationId: { in: conversations.map((item) => item.id) },
                    senderId: { not: authenticatedUserId },
                    readAt: null,
                },
                _count: { _all: true },
            });
            const counts = new Map(unreadCounts.map((item) => [item.conversationId, item._count._all]));
            for (const item of items) {
                item.unreadCount = counts.get(item.id) ?? 0;
            }
        }
        return {
            success: true,
            message: 'Conversations retrieved successfully',
            data: items,
        };
    }
    async getConversation(authenticatedUserId, conversationId) {
        const conversation = await this.prisma.conversation.findUnique({
            where: { id: conversationId },
            include: this.conversationInclude(),
        });
        if (!conversation) {
            throw new NotFoundException('Conversation not found');
        }
        if (conversation.userAId !== authenticatedUserId &&
            conversation.userBId !== authenticatedUserId) {
            throw new ForbiddenException('You are not allowed to access this conversation');
        }
        await this.connections.assertCanCommunicate(conversation.userAId, conversation.userBId);
        return {
            success: true,
            message: 'Conversation retrieved successfully',
            data: this.serializeConversation(conversation, authenticatedUserId),
        };
    }
    conversationInclude() {
        return {
            userA: { select: participantSelect },
            userB: { select: participantSelect },
        };
    }
    serializeConversation(conversation, authenticatedUserId) {
        const participant = conversation.userAId === authenticatedUserId
            ? conversation.userB
            : conversation.userA;
        const visible = participant.profileVisibility !== Visibility.PRIVATE;
        return {
            id: conversation.id,
            pairKey: 'pairKey' in conversation
                ? conversation.pairKey
                : undefined,
            otherParticipant: {
                id: participant.id,
                name: visible ? participant.name : null,
                avatarUrl: visible
                    ? participant.avatarUrl ?? participant.image
                    : null,
                role: visible ? participant.role : null,
                field: visible ? participant.field : null,
                bio: visible ? participant.bio : null,
                location: visible && participant.locationVisible ? participant.location : null,
                availability: visible ? participant.availability : null,
                level: visible
                    ? {
                        number: participant.levelNumber,
                        name: participant.level.name,
                    }
                    : null,
            },
            createdAt: conversation.createdAt,
        };
    }
};
ConversationsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        ConnectionsService])
], ConversationsService);
export { ConversationsService };
//# sourceMappingURL=conversations.service.js.map