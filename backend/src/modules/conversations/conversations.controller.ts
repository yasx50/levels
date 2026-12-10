import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { ConversationsService } from './conversations.service.js';
import { CreateConversationDto } from './dto/create-conversation.dto.js';

@ApiTags('Conversations')
@ApiBearerAuth()
@Controller('conversations')
@UseGuards(BetterAuthGuard)
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create or retrieve a conversation' })
  @ApiResponse({ status: 200, description: 'Conversation returned' })
  @ApiResponse({ status: 400, description: 'Invalid conversation request' })
  @ApiResponse({ status: 403, description: 'Messaging is not allowed' })
  @ApiResponse({ status: 404, description: 'Recipient not found' })
  createOrGet(
    @Body() dto: CreateConversationDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.conversationsService.createOrGetConversation(
      request.authUser.id,
      dto.recipientId,
    );
  }

  @Get()
  @ApiOperation({ summary: 'List my conversations' })
  getMyConversations(@Req() request: AuthenticatedRequest) {
    return this.conversationsService.getConversations(request.authUser.id);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Retrieve one conversation' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: 403, description: 'Conversation access denied' })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  getConversation(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.conversationsService.getConversation(request.authUser.id, id);
  }
}
