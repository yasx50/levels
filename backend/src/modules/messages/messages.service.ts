import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Visibility } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ConnectionsService } from '../connections/connections.service.js';
import { GetMessagesDto } from './dto/get-messages.dto.js';
import { SendMessageDto } from './dto/send-message.dto.js';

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
} satisfies Prisma.MessageSelect;

@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly connections: ConnectionsService,
  ) {}

  async sendMessage(
    authenticatedUserId: string,
    conversationId: string,
    dto: SendMessageDto,
  ) {
    const content =
      typeof dto.content === 'string' ? dto.content.trim() : undefined;

    if (!content && !dto.sharedProfileId) {
      throw new BadRequestException(
        'Message content or a shared profile is required',
      );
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

    if (
      conversation.userAId !== authenticatedUserId &&
      conversation.userBId !== authenticatedUserId
    ) {
      throw new ForbiddenException(
        'You are not allowed to send messages in this conversation',
      );
    }

    await this.connections.assertCanCommunicate(
      conversation.userAId,
      conversation.userBId,
    );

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

  async getMessages(
    authenticatedUserId: string,
    conversationId: string,
    dto: GetMessagesDto,
  ) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { id: true, userAId: true, userBId: true },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (
      conversation.userAId !== authenticatedUserId &&
      conversation.userBId !== authenticatedUserId
    ) {
      throw new ForbiddenException(
        'You are not allowed to access this conversation',
      );
    }

    await this.connections.assertCanCommunicate(
      conversation.userAId,
      conversation.userBId,
    );

    const limit = dto.limit ?? 20;
    let cursorWhere: Prisma.MessageWhereInput | undefined;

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

  private serializeMessage(message: {
    id: string;
    conversationId: string;
    senderId: string;
    content: string | null;
    sharedProfileId: string | null;
    sentAt: Date;
    readAt: Date | null;
    sender: { id: string; name: string; avatarUrl: string | null };
    sharedProfile: {
      id: string;
      name: string;
      avatarUrl: string | null;
      role: string | null;
      profileVisibility: Visibility;
    } | null;
    attachments: {
      id: string;
      fileUrl: string;
      fileType: string | null;
    }[];
  }) {
    return {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      content: message.content,
      sharedProfileId: message.sharedProfileId,
      sentAt: message.sentAt,
      readAt: message.readAt,
      sender: message.sender,
      sharedProfile:
        message.sharedProfile &&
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
}
