import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ConversationsModule } from '../conversations/conversations.module.js';
import { ConnectionsModule } from '../connections/connections.module.js';
import { MessagesController } from './messages.controller.js';
import { MessageAttachmentsController } from './message-attachments.controller.js';
import { ChatImageUploadRateLimitGuard } from './chat-image-upload-rate-limit.guard.js';
import { MessagesService } from './messages.service.js';
import { LevelsModule } from '../levels/levels.module.js';

@Module({
  imports: [AuthModule, ConversationsModule, ConnectionsModule, LevelsModule],
  controllers: [MessagesController, MessageAttachmentsController],
  providers: [MessagesService, ChatImageUploadRateLimitGuard],
  exports: [MessagesService],
})
export class MessagesModule {}
