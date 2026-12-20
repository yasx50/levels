var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ConversationsModule } from '../conversations/conversations.module.js';
import { ConnectionsModule } from '../connections/connections.module.js';
import { MessagesController } from './messages.controller.js';
import { MessageAttachmentsController } from './message-attachments.controller.js';
import { ChatImageUploadRateLimitGuard } from './chat-image-upload-rate-limit.guard.js';
import { MessagesService } from './messages.service.js';
import { LevelsModule } from '../levels/levels.module.js';
let MessagesModule = class MessagesModule {
};
MessagesModule = __decorate([
    Module({
        imports: [AuthModule, ConversationsModule, ConnectionsModule, LevelsModule],
        controllers: [MessagesController, MessageAttachmentsController],
        providers: [MessagesService, ChatImageUploadRateLimitGuard],
        exports: [MessagesService],
    })
], MessagesModule);
export { MessagesModule };
//# sourceMappingURL=messages.module.js.map