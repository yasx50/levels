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
import { Visibility } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ConnectionsService } from '../connections/connections.service.js';
const messageSelect = {
    id: true,
    conversationId: true,
    senderId: true,
    content: true,
    sharedProfileId: true,
    sentAt: true,
    readAt: true,
    sender: {
        select: {
            id: true,
            name: true,
            avatarUrl: true,
        },
    },
    sharedProfile: {
        select: {
            id: true,
            name: true,
            avatarUrl: true,
            role: true,
            profileVisibility: true,
        },
    },
    attachments: {
        select: {
            id: true,
            fileUrl: true,
            fileType: true,
        },
    },
};
let MessagesService = class MessagesService {
    prisma;
    connections;
    constructor(prisma, connections) {
        this.prisma = prisma;
        this.connections = connections;
    }
    async sendMessage(authenticatedUserId, conversationId, dto) {
        const content = typeof dto.content === 'string' ? dto.content.trim() : undefined;
        if (!content && !dto.sharedProfileId) {
            throw new BadRequestException('Message content or a shared profile is required');
        }
        if (content && content.length > 5000) {
            throw new BadRequestException('Message is too long');
        }
        const conversation = await this.prisma.conversation.findUnique({
            where: { id: conversationId },
            select: { id: true, userAId: true, userBId: true },
        });
        if (!conversation) {
            throw new NotFoundException('Conversation not found');
        }
        if (conversation.userAId !== authenticatedUserId &&
            conversation.userBId !== authenticatedUserId) {
            throw new ForbiddenException('You are not allowed to send messages in this conversation');
        }
        await this.connections.assertCanCommunicate(conversation.userAId, conversation.userBId);
        if (dto.sharedProfileId) {
            const sharedProfile = await this.prisma.user.findUnique({
                where: { id: dto.sharedProfileId },
                select: { id: true },
            });
            if (!sharedProfile) {
                throw new NotFoundException('Shared profile not found');
            }
        }
        const message = await this.prisma.message.create({
            data: {
                conversationId,
                senderId: authenticatedUserId,
                content: content || null,
                sharedProfileId: dto.sharedProfileId ?? null,
            },
            select: messageSelect,
        });
        return {
            success: true,
            message: 'Message sent successfully',
            data: this.serializeMessage(message),
        };
    }
    async getMessages(authenticatedUserId, conversationId, dto) {
        const conversation = await this.prisma.conversation.findUnique({
            where: { id: conversationId },
            select: { id: true, userAId: true, userBId: true },
        });
        if (!conversation) {
            throw new NotFoundException('Conversation not found');
        }
        if (conversation.userAId !== authenticatedUserId &&
            conversation.userBId !== authenticatedUserId) {
            throw new ForbiddenException('You are not allowed to access this conversation');
        }
        await this.connections.assertCanCommunicate(conversation.userAId, conversation.userBId);
        const limit = dto.limit ?? 20;
        let cursorWhere;
        if (dto.cursor) {
            const cursor = await this.prisma.message.findFirst({
                where: { id: dto.cursor, conversationId },
                select: { id: true, sentAt: true },
            });
            if (!cursor) {
                throw new BadRequestException('Invalid message cursor');
            }
            cursorWhere = {
                OR: [
                    { sentAt: { lt: cursor.sentAt } },
                    { sentAt: cursor.sentAt, id: { lt: cursor.id } },
                ],
            };
        }
        const rows = await this.prisma.message.findMany({
            where: {
                conversationId,
                ...cursorWhere,
            },
            select: messageSelect,
            orderBy: [{ sentAt: 'desc' }, { id: 'desc' }],
            take: limit + 1,
        });
        const hasMore = rows.length > limit;
        const page = hasMore ? rows.slice(0, limit) : rows;
        const chronological = [...page].reverse();
        const nextCursor = hasMore ? page[page.length - 1].id : null;
        return {
            messages: chronological.map((message) => this.serializeMessage(message)),
            nextCursor,
            hasMore,
        };
    }
    serializeMessage(message) {
        return {
            id: message.id,
            conversationId: message.conversationId,
            senderId: message.senderId,
            content: message.content,
            sharedProfileId: message.sharedProfileId,
            sentAt: message.sentAt,
            readAt: message.readAt,
            sender: message.sender,
            sharedProfile: message.sharedProfile &&
                message.sharedProfile.profileVisibility !== Visibility.PRIVATE
                ? {
                    id: message.sharedProfile.id,
                    name: message.sharedProfile.name,
                    avatarUrl: message.sharedProfile.avatarUrl,
                    role: message.sharedProfile.role,
                }
                : null,
            attachments: message.attachments,
        };
    }
};
MessagesService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        ConnectionsService])
], MessagesService);
export { MessagesService };
//# sourceMappingURL=messages.service.js.map