import {
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/better-auth.guard.js';
import {
  MAX_CHAT_IMAGES,
  MAX_CHAT_IMAGE_SIZE,
  type ChatImageUploadFile,
} from '../../utils/cloudinary/cloudinary.utility.js';
import { ChatImageUploadRateLimitGuard } from './chat-image-upload-rate-limit.guard.js';
import { MessagesService } from './messages.service.js';

@ApiTags('Messages')
@ApiBearerAuth()
@Controller('conversations/:conversationId/attachments')
@UseGuards(BetterAuthGuard, ChatImageUploadRateLimitGuard)
export class MessageAttachmentsController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  @UseInterceptors(
    FilesInterceptor('files', MAX_CHAT_IMAGES, {
      limits: {
        fileSize: MAX_CHAT_IMAGE_SIZE,
        files: MAX_CHAT_IMAGES,
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload images for a conversation message' })
  @ApiParam({ name: 'conversationId', format: 'uuid' })
  upload(
    @Param('conversationId', ParseUUIDPipe) conversationId: string,
    @UploadedFiles() files: ChatImageUploadFile[],
    @Req() request: AuthenticatedRequest,
  ) {
    return this.messagesService.uploadAttachments(
      request.authUser.id,
      conversationId,
      files,
    );
  }
}
