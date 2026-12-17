var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Controller, Param, ParseUUIDPipe, Post, Req, UploadedFiles, UseGuards, UseInterceptors, } from '@nestjs/common';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiParam, ApiTags, } from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import { MAX_CHAT_IMAGES, MAX_CHAT_IMAGE_SIZE, } from '../../utils/cloudinary/cloudinary.utility.js';
import { ChatImageUploadRateLimitGuard } from './chat-image-upload-rate-limit.guard.js';
import { MessagesService } from './messages.service.js';
let MessageAttachmentsController = class MessageAttachmentsController {
    messagesService;
    constructor(messagesService) {
        this.messagesService = messagesService;
    }
    upload(conversationId, files, request) {
        return this.messagesService.uploadAttachments(request.authUser.id, conversationId, files);
    }
};
__decorate([
    Post(),
    UseInterceptors(FilesInterceptor('files', MAX_CHAT_IMAGES, {
        limits: {
            fileSize: MAX_CHAT_IMAGE_SIZE,
            files: MAX_CHAT_IMAGES,
        },
    })),
    ApiConsumes('multipart/form-data'),
    ApiOperation({ summary: 'Upload images for a conversation message' }),
    ApiParam({ name: 'conversationId', format: 'uuid' }),
    __param(0, Param('conversationId', ParseUUIDPipe)),
    __param(1, UploadedFiles()),
    __param(2, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Array, Object]),
    __metadata("design:returntype", void 0)
], MessageAttachmentsController.prototype, "upload", null);
MessageAttachmentsController = __decorate([
    ApiTags('Messages'),
    ApiBearerAuth(),
    Controller('conversations/:conversationId/attachments'),
    UseGuards(BetterAuthGuard, ChatImageUploadRateLimitGuard),
    __metadata("design:paramtypes", [MessagesService])
], MessageAttachmentsController);
export { MessageAttachmentsController };
//# sourceMappingURL=message-attachments.controller.js.map