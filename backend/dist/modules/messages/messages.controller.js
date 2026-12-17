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
import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req, UseGuards, } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags, } from '@nestjs/swagger';
import { BetterAuthGuard } from '../auth/better-auth.guard.js';
import { MessagesService } from './messages.service.js';
import { SendMessageDto } from './dto/send-message.dto.js';
import { GetMessagesDto } from './dto/get-messages.dto.js';
let MessagesController = class MessagesController {
    messagesService;
    constructor(messagesService) {
        this.messagesService = messagesService;
    }
    sendMessage(conversationId, dto, request) {
        return this.messagesService.sendMessage(request.authUser.id, conversationId, dto, dto.clientMessageId);
    }
    getMessages(conversationId, dto, request) {
        return this.messagesService.getMessages(request.authUser.id, conversationId, dto);
    }
};
__decorate([
    Post(),
    ApiOperation({ summary: 'Send a message in a conversation' }),
    ApiParam({ name: 'conversationId', format: 'uuid' }),
    ApiResponse({ status: 400, description: 'Invalid message' }),
    ApiResponse({ status: 403, description: 'Conversation access denied' }),
    ApiResponse({ status: 404, description: 'Conversation not found' }),
    __param(0, Param('conversationId', ParseUUIDPipe)),
    __param(1, Body()),
    __param(2, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, SendMessageDto, Object]),
    __metadata("design:returntype", void 0)
], MessagesController.prototype, "sendMessage", null);
__decorate([
    Get(),
    ApiOperation({ summary: 'Retrieve messages with cursor pagination' }),
    ApiParam({ name: 'conversationId', format: 'uuid' }),
    ApiQuery({ name: 'limit', required: false, type: Number }),
    ApiQuery({ name: 'cursor', required: false, type: String }),
    __param(0, Param('conversationId', ParseUUIDPipe)),
    __param(1, Query()),
    __param(2, Req()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, GetMessagesDto, Object]),
    __metadata("design:returntype", void 0)
], MessagesController.prototype, "getMessages", null);
MessagesController = __decorate([
    ApiTags('Messages'),
    ApiBearerAuth(),
    Controller('conversations/:conversationId/messages'),
    UseGuards(BetterAuthGuard),
    __metadata("design:paramtypes", [MessagesService])
], MessagesController);
export { MessagesController };
//# sourceMappingURL=messages.controller.js.map