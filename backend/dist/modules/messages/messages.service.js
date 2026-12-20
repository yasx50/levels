var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var MessagesService_1;
import { BadRequestException, ConflictException, ForbiddenException, HttpException, HttpStatus, Injectable, Logger, NotFoundException, } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Prisma, Visibility } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ConnectionsService } from '../connections/connections.service.js';
import { LevelsService } from '../levels/levels.service.js';
import { deleteChatImage, getChatImageAccessUrl, MAX_CHAT_IMAGES, uploadChatImage, validateChatImageFile, } from '../../utils/cloudinary/cloudinary.utility.js';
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
            image: true,
        },
    },
    sharedProfile: {
        select: {
            id: true,
            name: true,
            avatarUrl: true,
            image: true,
            role: true,
            profileVisibility: true,
        },
    },
    attachments: {
        select: {
            id: true,
            fileUrl: true,
            fileType: true,
            publicId: true,
            fileName: true,
            fileSize: true,
            createdAt: true,
        },
    },
};
let MessagesService = MessagesService_1 = class MessagesService {
    prisma;
    connections;
    events;
    levelsService;
    logger = new Logger(MessagesService_1.name);
    uploadAttempts = new Map();
    uploadRateLimitOperations = 0;
    cleanupTimer;
    constructor(prisma, connections, events, levelsService) {
        this.prisma = prisma;
        this.connections = connections;
        this.events = events;
        this.levelsService = levelsService;
    }
    onModuleInit() {
        void this.cleanupExpiredChatImages();
        this.cleanupTimer = setInterval(() => void this.cleanupExpiredChatImages(), 60 * 60 * 1000);
        this.cleanupTimer.unref();
    }
    onModuleDestroy() {
        if (this.cleanupTimer) {
            clearInterval(this.cleanupTimer);
        }
    }
    async sendMessage(authenticatedUserId, conversationId, dto, clientMessageId) {
        const content = typeof dto.content === 'string' ? dto.content.trim() : undefined;
        const attachmentIds = dto.attachmentIds ?? [];
        if (!content && !dto.sharedProfileId && attachmentIds.length === 0) {
            throw new BadRequestException('Message content, an image, or a shared profile is required');
        }
        if (content && content.length > 5000) {
            throw new BadRequestException('Message is too long');
        }
        if (attachmentIds.length > MAX_CHAT_IMAGES ||
            new Set(attachmentIds).size !== attachmentIds.length) {
            throw new BadRequestException('Invalid image attachments');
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
        let message;
        let created = false;
        try {
            message = await this.prisma.$transaction(async (transaction) => {
                if (attachmentIds.length > 0) {
                    const eligibleAttachments = await transaction.messageAttachment.findMany({
                        where: {
                            id: { in: attachmentIds },
                            conversationId,
                            uploadedById: authenticatedUserId,
                            messageId: null,
                            cleanupToken: null,
                            createdAt: { gte: this.getUploadExpiryCutoff() },
                        },
                        select: { id: true },
                    });
                    if (eligibleAttachments.length !== attachmentIds.length) {
                        throw new BadRequestException('One or more image attachments are unavailable');
                    }
                }
                const createdMessage = await transaction.message.create({
                    data: {
                        ...(clientMessageId ? { id: clientMessageId } : {}),
                        conversationId,
                        senderId: authenticatedUserId,
                        content: content || null,
                        sharedProfileId: dto.sharedProfileId ?? null,
                    },
                    select: messageSelect,
                });
                if (attachmentIds.length === 0) {
                    return createdMessage;
                }
                const linkedAttachments = await transaction.messageAttachment.updateMany({
                    where: {
                        id: { in: attachmentIds },
                        conversationId,
                        uploadedById: authenticatedUserId,
                        messageId: null,
                        cleanupToken: null,
                    },
                    data: { messageId: createdMessage.id },
                });
                if (linkedAttachments.count !== attachmentIds.length) {
                    throw new ConflictException('One or more image attachments are no longer available');
                }
                const savedMessage = await transaction.message.findUnique({
                    where: { id: createdMessage.id },
                    select: messageSelect,
                });
                if (!savedMessage) {
                    throw new NotFoundException('The message could not be retrieved');
                }
                return savedMessage;
            });
            created = true;
        }
        catch (error) {
            const isDuplicateClientId = error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002';
            if (!clientMessageId ||
                (!isDuplicateClientId && attachmentIds.length === 0)) {
                throw error;
            }
            const existing = await this.prisma.message.findUnique({
                where: { id: clientMessageId },
                select: messageSelect,
            });
            if (existing &&
                this.matchesMessageRetry(existing, {
                    authenticatedUserId,
                    conversationId,
                    content: content || null,
                    sharedProfileId: dto.sharedProfileId ?? null,
                    attachmentIds,
                })) {
                message = existing;
            }
            else if (isDuplicateClientId) {
                throw new ConflictException('This client message ID has already been used');
            }
            else {
                throw error;
            }
        }
        const serialized = this.serializeMessage(message);
        if (created) {
            this.events.emit('message.created', serialized);
            await Promise.all([
                this.levelsService.recalculateUserLevel(conversation.userAId),
                this.levelsService.recalculateUserLevel(conversation.userBId),
            ]);
        }
        return {
            success: true,
            message: 'Message sent successfully',
            data: serialized,
        };
    }
    async uploadAttachments(authenticatedUserId, conversationId, files) {
        if (!files?.length) {
            throw new BadRequestException('At least one image is required');
        }
        if (files.length > MAX_CHAT_IMAGES) {
            throw new BadRequestException(`A message can contain at most ${MAX_CHAT_IMAGES} images`);
        }
        files.forEach(validateChatImageFile);
        const conversation = await this.prisma.conversation.findUnique({
            where: { id: conversationId },
            select: { id: true, userAId: true, userBId: true },
        });
        if (!conversation) {
            throw new NotFoundException('Conversation not found');
        }
        if (conversation.userAId !== authenticatedUserId &&
            conversation.userBId !== authenticatedUserId) {
            throw new ForbiddenException('You are not allowed to upload images to this conversation');
        }
        await this.connections.assertCanCommunicate(conversation.userAId, conversation.userBId);
        await this.cleanupExpiredChatImages();
        const uploaded = [];
        try {
            for (const file of files) {
                uploaded.push(await uploadChatImage(file));
            }
            const attachments = await this.prisma.$transaction(async (transaction) => {
                await transaction.messageAttachment.createMany({
                    data: uploaded.map((image, index) => ({
                        conversationId,
                        uploadedById: authenticatedUserId,
                        fileUrl: image.url,
                        publicId: image.publicId,
                        fileType: files[index].mimetype,
                        fileName: this.getSafeFileName(files[index].originalname),
                        fileSize: files[index].size,
                    })),
                });
                return transaction.messageAttachment.findMany({
                    where: {
                        publicId: { in: uploaded.map((image) => image.publicId) },
                        conversationId,
                        uploadedById: authenticatedUserId,
                        messageId: null,
                    },
                    select: {
                        id: true,
                        fileUrl: true,
                        publicId: true,
                        fileType: true,
                        fileName: true,
                        fileSize: true,
                        createdAt: true,
                    },
                });
            });
            if (attachments.length !== uploaded.length) {
                throw new Error('Uploaded image metadata could not be saved');
            }
            return {
                attachments: attachments.map((attachment) => this.serializeAttachment(attachment)),
            };
        }
        catch (error) {
            let stagedPublicIds = new Set();
            if (uploaded.length > 0) {
                try {
                    const staged = await this.prisma.messageAttachment.findMany({
                        where: {
                            publicId: { in: uploaded.map((image) => image.publicId) },
                            uploadedById: authenticatedUserId,
                            conversationId,
                            messageId: null,
                            cleanupToken: null,
                        },
                        select: { id: true, publicId: true },
                    });
                    stagedPublicIds = new Set(staged.flatMap((attachment) => attachment.publicId ? [attachment.publicId] : []));
                    await this.cleanupPendingChatImages(staged.map((attachment) => attachment.id));
                }
                catch {
                    this.logger.error('Failed to clean staged chat image uploads');
                }
            }
            await this.deleteUploadedChatImages(uploaded.filter((image) => !stagedPublicIds.has(image.publicId)));
            throw error;
        }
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
    async markMessagesRead(authenticatedUserId, conversationId, messageIds) {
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
        const uniqueMessageIds = [...new Set(messageIds)];
        if (uniqueMessageIds.length === 0 ||
            uniqueMessageIds.length !== messageIds.length) {
            throw new BadRequestException('Invalid message IDs');
        }
        const messages = await this.prisma.$transaction(async (transaction) => {
            const requestedMessages = await transaction.message.findMany({
                where: {
                    id: { in: uniqueMessageIds },
                    conversationId,
                },
                select: { id: true, senderId: true },
            });
            if (requestedMessages.length !== uniqueMessageIds.length) {
                throw new BadRequestException('Messages must belong to this conversation');
            }
            if (requestedMessages.some((message) => message.senderId === authenticatedUserId)) {
                throw new BadRequestException('You cannot mark your own messages as read');
            }
            const readAt = new Date();
            await transaction.message.updateMany({
                where: {
                    id: { in: uniqueMessageIds },
                    conversationId,
                    senderId: { not: authenticatedUserId },
                    readAt: null,
                },
                data: { readAt },
            });
            return transaction.message.findMany({
                where: {
                    id: { in: uniqueMessageIds },
                    conversationId,
                    senderId: { not: authenticatedUserId },
                    readAt: { not: null },
                },
                select: { id: true, readAt: true },
                orderBy: { sentAt: 'asc' },
            });
        });
        return {
            conversationId,
            messages,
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
            sender: {
                id: message.sender.id,
                name: message.sender.name,
                avatarUrl: message.sender.avatarUrl ?? message.sender.image,
            },
            sharedProfile: message.sharedProfile &&
                message.sharedProfile.profileVisibility !== Visibility.PRIVATE
                ? {
                    id: message.sharedProfile.id,
                    name: message.sharedProfile.name,
                    avatarUrl: message.sharedProfile.avatarUrl ?? message.sharedProfile.image,
                    role: message.sharedProfile.role,
                }
                : null,
            attachments: message.attachments.map((attachment) => this.serializeAttachment(attachment)),
        };
    }
    serializeAttachment(attachment) {
        return {
            id: attachment.id,
            fileUrl: attachment.publicId
                ? getChatImageAccessUrl(attachment.publicId, attachment.fileType)
                : attachment.fileUrl,
            fileType: attachment.fileType,
            fileName: attachment.fileName,
            fileSize: attachment.fileSize,
            createdAt: attachment.createdAt,
        };
    }
    matchesMessageRetry(message, request) {
        return Boolean(message &&
            message.senderId === request.authenticatedUserId &&
            message.conversationId === request.conversationId &&
            message.content === request.content &&
            message.sharedProfileId === request.sharedProfileId &&
            message.attachments
                .map((attachment) => attachment.id)
                .sort()
                .join(',') === [...request.attachmentIds].sort().join(','));
    }
    getSafeFileName(fileName) {
        const leafName = fileName.split(/[\\/]/).pop() ?? '';
        const sanitized = [...leafName]
            .filter((character) => {
            const code = character.charCodeAt(0);
            return code >= 32 && code !== 127;
        })
            .join('')
            .trim();
        return sanitized.slice(0, 255) || 'image';
    }
    assertUploadRateLimit(userId) {
        this.consumeUploadRateLimit(userId);
    }
    consumeUploadRateLimit(userId) {
        const windowMs = 60_000;
        const limit = 10;
        const now = Date.now();
        let bucket = this.uploadAttempts.get(userId);
        if (!bucket || now - bucket.windowStart >= windowMs) {
            bucket = { windowStart: now, count: 0 };
            this.uploadAttempts.set(userId, bucket);
        }
        if (bucket.count >= limit) {
            throw new HttpException('Too many image uploads. Try again shortly.', HttpStatus.TOO_MANY_REQUESTS);
        }
        bucket.count += 1;
        this.uploadRateLimitOperations += 1;
        if (this.uploadRateLimitOperations % 256 === 0) {
            for (const [key, entry] of this.uploadAttempts) {
                if (now - entry.windowStart >= windowMs) {
                    this.uploadAttempts.delete(key);
                }
            }
        }
    }
    getUploadExpiryCutoff() {
        return new Date(Date.now() - 24 * 60 * 60 * 1000);
    }
    async cleanupExpiredChatImages() {
        try {
            const expired = await this.prisma.messageAttachment.findMany({
                where: {
                    messageId: null,
                    publicId: { not: null },
                    createdAt: { lt: this.getUploadExpiryCutoff() },
                    OR: [
                        { cleanupToken: null },
                        { cleanupStartedAt: null },
                        {
                            cleanupStartedAt: {
                                lt: new Date(Date.now() - 10 * 60 * 1000),
                            },
                        },
                    ],
                },
                select: { id: true, cleanupToken: true },
                take: 25,
            });
            const cleanupIds = [];
            for (const attachment of expired) {
                if (!attachment.cleanupToken) {
                    cleanupIds.push(attachment.id);
                    continue;
                }
                const released = await this.prisma.messageAttachment.updateMany({
                    where: {
                        id: attachment.id,
                        messageId: null,
                        cleanupToken: attachment.cleanupToken,
                    },
                    data: { cleanupToken: null, cleanupStartedAt: null },
                });
                if (released.count === 1) {
                    cleanupIds.push(attachment.id);
                }
            }
            if (cleanupIds.length > 0) {
                await this.cleanupPendingChatImages(cleanupIds);
            }
        }
        catch {
            this.logger.error('Failed to find expired chat image uploads');
        }
    }
    async cleanupPendingChatImages(attachmentIds) {
        if (attachmentIds.length === 0) {
            return;
        }
        const cleanupToken = randomUUID();
        let claimed;
        try {
            claimed = await this.prisma.$transaction(async (transaction) => {
                await transaction.messageAttachment.updateMany({
                    where: {
                        id: { in: attachmentIds },
                        messageId: null,
                        cleanupToken: null,
                    },
                    data: { cleanupToken, cleanupStartedAt: new Date() },
                });
                return transaction.messageAttachment.findMany({
                    where: { cleanupToken },
                    select: { id: true, publicId: true },
                });
            });
        }
        catch {
            this.logger.error('Failed to claim chat image uploads for cleanup');
            return;
        }
        for (const attachment of claimed) {
            try {
                if (attachment.publicId) {
                    await deleteChatImage(attachment.publicId);
                }
                await this.prisma.messageAttachment.deleteMany({
                    where: {
                        id: attachment.id,
                        cleanupToken,
                        messageId: null,
                    },
                });
            }
            catch {
                try {
                    await this.prisma.messageAttachment.updateMany({
                        where: { id: attachment.id, cleanupToken, messageId: null },
                        data: { cleanupToken: null, cleanupStartedAt: null },
                    });
                }
                catch {
                    this.logger.error('Failed to release a chat image cleanup claim');
                }
                this.logger.error('Failed to remove an orphaned chat image');
            }
        }
    }
    async deleteUploadedChatImages(images) {
        for (const image of images) {
            try {
                await deleteChatImage(image.publicId);
            }
            catch {
                this.logger.error('Failed to remove a newly uploaded chat image');
            }
        }
    }
};
MessagesService = MessagesService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        ConnectionsService,
        EventEmitter2,
        LevelsService])
], MessagesService);
export { MessagesService };
//# sourceMappingURL=messages.service.js.map