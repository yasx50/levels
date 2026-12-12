import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import { MessagesService } from './messages.service.js';
import { SendMessageDto } from './dto/send-message.dto.js';
import { GetMessagesDto } from './dto/get-messages.dto.js';

@ApiTags('Messages')
@ApiBearerAuth()
@Controller('conversations/:conversationId/messages')
@UseGuards(BetterAuthGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @ApiOperation({ summary: 'Send a message in a conversation' })
  @ApiParam({ name: 'conversationId', format: 'uuid' })
  @ApiResponse({ status: 400, description: 'Invalid message' })
  @ApiResponse({ status: 403, description: 'Conversation access denied' })
  @ApiResponse({ status: 404, description: 'Conversation not found' })
  sendMessage(
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Body() dto: SendMessageDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.messagesService.sendMessage(
      request.authUser.id,
      conversationId,
      dto,
      dto.clientMessageId,
    );
  }

  @Get()
  @ApiOperation({ summary: 'Retrieve messages with cursor pagination' })
  @ApiParam({ name: 'conversationId', format: 'uuid' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'cursor', required: false, type: String })
  getMessages(
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @Query() dto: GetMessagesDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.messagesService.getMessages(
      request.authUser.id,
      conversationId,
      dto,
    );
  }
}
